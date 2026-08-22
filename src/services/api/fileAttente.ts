import AsyncStorage from '@react-native-async-storage/async-storage';
import { appelApi, serveurJoignable, nouvelleCleIdempotence } from './client';

/**
 * File d'attente locale des opérations effectuées hors ligne.
 *
 * Miroir côté téléphone du Transactional Outbox utilisé par les serveurs
 * d'agence : une opération saisie sans réseau est conservée ici, puis rejouée
 * dans l'ordre dès que la connexion revient. Rien n'est perdu.
 */

const CLE_FILE = '@mymofi_file_attente';
const TENTATIVES_MAX = 8;

export interface OperationEnAttente {
  id: string;
  chemin: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body: unknown;
  /** Libellé affiché à l'utilisateur : « Dépôt de 5 000 FCFA ». */
  libelle: string;
  /**
   * Clé d'idempotence, figée à la mise en file.
   *
   * C'est la pièce maîtresse de la reprise : elle est réémise à chaque essai,
   * donc une opération dont la réponse s'est perdue ne sera jamais comptée
   * deux fois, même après dix tentatives.
   */
  cleIdempotence: string;
  creeLe: string;
  tentatives: number;
  derniereErreur?: string;
}

/**
 * Opération telle qu'elle a pu être écrite par une version antérieure, qui
 * nommait les champs de la requête en français.
 */
type OperationHeritee = Omit<OperationEnAttente, 'method' | 'body'> & {
  method?: OperationEnAttente['method'];
  body?: unknown;
  methode?: OperationEnAttente['method'];
  corps?: unknown;
};

/**
 * Rétablit les noms actuels sur une opération écrite avant le renommage.
 *
 * Sans cela, une opération déjà en file repartirait sans méthode ni corps :
 * le serveur recevrait un GET vide et le dépôt serait perdu sans bruit.
 */
function migrer(op: OperationHeritee): OperationEnAttente {
  const { methode, corps, ...reste } = op;
  return {
    ...reste,
    method: reste.method ?? methode ?? 'POST',
    body: reste.body ?? corps,
  };
}

async function lireFile(): Promise<OperationEnAttente[]> {
  try {
    const brut = await AsyncStorage.getItem(CLE_FILE);
    if (!brut) return [];
    return (JSON.parse(brut) as OperationHeritee[]).map(migrer);
  } catch {
    return [];
  }
}

async function ecrireFile(file: OperationEnAttente[]): Promise<void> {
  await AsyncStorage.setItem(CLE_FILE, JSON.stringify(file));
}

/**
 * Ajoute une opération à rejouer plus tard.
 *
 * La clé d'idempotence est générée ici, une fois pour toutes. Si l'appelant en
 * fournit une (parce qu'une première tentative directe avait déjà échoué), on
 * la conserve : c'est la même intention d'opération.
 */
export async function empiler(
  operation: Omit<OperationEnAttente, 'id' | 'creeLe' | 'tentatives' | 'cleIdempotence'> &
    Partial<Pick<OperationEnAttente, 'cleIdempotence'>>,
): Promise<void> {
  const file = await lireFile();
  file.push({
    ...operation,
    cleIdempotence: operation.cleIdempotence ?? nouvelleCleIdempotence(),
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    creeLe: new Date().toISOString(),
    tentatives: 0,
  });
  await ecrireFile(file);
}

export async function operationsEnAttente(): Promise<OperationEnAttente[]> {
  return lireFile();
}

export async function nombreEnAttente(): Promise<number> {
  return (await lireFile()).length;
}

export interface ResultatVidage {
  envoyees: number;
  restantes: number;
  abandonnees: number;
}

/**
 * Rejoue les opérations en attente, dans l'ordre chronologique.
 *
 * S'arrête au premier échec réseau : si le serveur est injoignable, insister
 * sur les suivantes ne sert à rien. Une opération refusée par le serveur (et
 * non par le réseau) n'est pas retentée indéfiniment.
 */
export async function viderFile(): Promise<ResultatVidage> {
  const file = await lireFile();
  if (file.length === 0) return { envoyees: 0, restantes: 0, abandonnees: 0 };

  if (!(await serveurJoignable())) {
    return { envoyees: 0, restantes: file.length, abandonnees: 0 };
  }

  let envoyees = 0;
  let abandonnees = 0;
  const restantes: OperationEnAttente[] = [];

  for (let i = 0; i < file.length; i++) {
    const op = file[i];

    // La même clé est réémise à chaque tentative : c'est ce qui permet au
    // serveur de reconnaître une reprise et de renvoyer la réponse d'origine
    // au lieu de rejouer l'opération.
    const res = await appelApi(op.chemin, {
      method: op.method,
      body: op.body,
      cleIdempotence: op.cleIdempotence,
    });

    if (res.succes) {
      envoyees++;
      continue;
    }

    // Coupure réseau : on garde celle-ci et tout ce qui suit, sans les compter
    // comme des échecs.
    if (res.horsLigne) {
      restantes.push(op, ...file.slice(i + 1));
      break;
    }

    // Refus du serveur : on retente quelques fois, puis on abandonne pour ne
    // pas bloquer la file derrière une opération définitivement invalide.
    op.tentatives++;
    op.derniereErreur = res.erreur;

    if (op.tentatives >= TENTATIVES_MAX) {
      abandonnees++;
    } else {
      restantes.push(op);
    }
  }

  await ecrireFile(restantes);
  return { envoyees, restantes: restantes.length, abandonnees };
}

/** Retire une opération que l'utilisateur renonce à envoyer. */
export async function retirer(id: string): Promise<void> {
  const file = await lireFile();
  await ecrireFile(file.filter(op => op.id !== id));
}

/** Annule une demande d'ouverture encore locale, avant tout envoi au serveur. */
export async function retirerOuvertureCompte(typeCompte: string): Promise<void> {
  const file = await lireFile();
  await ecrireFile(file.filter(op => {
    if (op.chemin !== '/comptes/ouverture') return true;
    const corps = op.body as { typeCompte?: unknown } | null;
    return corps?.typeCompte !== typeCompte;
  }));
}

export async function viderTout(): Promise<void> {
  await AsyncStorage.removeItem(CLE_FILE);
}
