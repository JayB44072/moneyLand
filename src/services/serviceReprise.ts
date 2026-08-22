import { AppState, type AppStateStatus } from 'react-native';
import { viderFile, nombreEnAttente, type ResultatVidage } from './api/fileAttente';

/**
 * Écoute du réseau, chargée seulement si le module natif est présent.
 *
 * NetInfo exige un module natif compilé dans le build. Un client de
 * développement fabriqué avant l'ajout de cette dépendance ne le contient
 * pas : l'importer en tête de fichier ferait échouer le module entier, et
 * l'application ne dépasserait pas l'écran de démarrage. On le charge donc à
 * la demande, et son absence dégrade la reprise au lieu de tout arrêter.
 */
function chargerNetInfo(): {
  addEventListener: (cb: (e: { isConnected: boolean | null; isInternetReachable: boolean | null }) => void) => () => void;
} | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require('@react-native-community/netinfo');
    const net = module?.default ?? module;
    return typeof net?.addEventListener === 'function' ? net : null;
  } catch {
    return null;
  }
}

/**
 * Reprise des opérations mises en attente hors ligne.
 *
 * La file locale ne sert à rien si personne ne la vide : une opération saisie
 * dans une zone sans réseau y resterait indéfiniment, et le sociétaire
 * croirait son dépôt enregistré. Ce service écoute le retour de la connexion
 * et rejoue ce qui attend.
 *
 * Trois déclencheurs, parce qu'aucun n'est suffisant seul :
 *  — le retour du réseau, signalé par le système ;
 *  — le retour au premier plan, car le téléphone a pu retrouver la connexion
 *    pendant que l'application dormait, sans qu'aucun événement ne soit reçu ;
 *  — un battement périodique, filet de sécurité quand le signal est présent
 *    mais que le serveur d'agence, lui, était injoignable.
 */

type Ecouteur = (etat: EtatReprise) => void;

export interface EtatReprise {
  enAttente: number;
  enCours: boolean;
  /** Résultat du dernier passage, pour l'afficher sans le recalculer. */
  dernierResultat?: ResultatVidage;
  derniereTentative?: string;
}

const INTERVALLE_BATTEMENT = 60_000;

let etat: EtatReprise = { enAttente: 0, enCours: false };
const ecouteurs = new Set<Ecouteur>();
let demarre = false;
let battement: ReturnType<typeof setInterval> | null = null;

function diffuser(maj: Partial<EtatReprise>): void {
  etat = { ...etat, ...maj };
  for (const e of ecouteurs) e(etat);
}

/** S'abonne aux changements. Renvoie la fonction de désabonnement. */
export function observerReprise(ecouteur: Ecouteur): () => void {
  ecouteurs.add(ecouteur);
  ecouteur(etat);
  return () => { ecouteurs.delete(ecouteur); };
}

export function etatReprise(): EtatReprise {
  return etat;
}

/** Recompte ce qui attend, sans rien envoyer. */
export async function rafraichirCompte(): Promise<number> {
  const n = await nombreEnAttente();
  diffuser({ enAttente: n });
  return n;
}

/**
 * Tente d'envoyer ce qui attend.
 *
 * Un seul passage à la fois : deux vidages concurrents rejoueraient les mêmes
 * opérations, et même si la clé d'idempotence empêche le double débit, cela
 * ferait deux appels réseau pour rien.
 */
export async function tenterReprise(): Promise<ResultatVidage> {
  if (etat.enCours) return etat.dernierResultat ?? { envoyees: 0, restantes: etat.enAttente, abandonnees: 0 };

  const enAttente = await nombreEnAttente();
  if (enAttente === 0) {
    diffuser({ enAttente: 0 });
    return { envoyees: 0, restantes: 0, abandonnees: 0 };
  }

  diffuser({ enCours: true });
  try {
    const resultat = await viderFile();
    diffuser({
      enCours: false,
      enAttente: resultat.restantes,
      dernierResultat: resultat,
      derniereTentative: new Date().toISOString(),
    });
    return resultat;
  } catch {
    // Une reprise qui échoue n'est pas une erreur à remonter : la file est
    // intacte et le prochain passage réessaiera.
    const restantes = await nombreEnAttente();
    diffuser({ enCours: false, enAttente: restantes, derniereTentative: new Date().toISOString() });
    return { envoyees: 0, restantes, abandonnees: 0 };
  }
}

/**
 * Met la reprise en route.
 *
 * À appeler depuis un effet, jamais au chargement du module : une erreur
 * survenue à l'import empêcherait React de rendre quoi que ce soit, et
 * l'application se refermerait sur son écran de démarrage. Ici, le pire qui
 * puisse arriver est une reprise moins réactive.
 */
export function demarrerReprise(): void {
  if (demarre) return;
  demarre = true;

  rafraichirCompte().catch(() => {});

  const net = chargerNetInfo();
  if (net) {
    try {
      net.addEventListener(reseau => {
        // isInternetReachable vaut null tant que le système n'a pas tranché :
        // on ne tente rien sur une information incertaine.
        if (reseau.isConnected && reseau.isInternetReachable !== false) {
          tenterReprise();
        }
      });
    } catch {
      // Module présent mais inutilisable : le battement suffira.
    }
  }

  try {
    AppState.addEventListener('change', (statut: AppStateStatus) => {
      if (statut === 'active') tenterReprise();
    });
  } catch {
    // Idem : on se rabat sur le battement périodique.
  }

  battement = setInterval(() => {
    if (etat.enAttente > 0) tenterReprise();
  }, INTERVALLE_BATTEMENT);
}

export function arreterReprise(): void {
  if (battement) clearInterval(battement);
  battement = null;
  demarre = false;
}
