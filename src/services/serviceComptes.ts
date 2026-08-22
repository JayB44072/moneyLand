import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Compte, Transaction } from '../types';
import { comptesApi, transactionsApi, type CompteApi, type TransactionApi } from './api/endpoints';
import { clientIdCourant } from './api/session';
import { retirerOuvertureCompte } from './api/fileAttente';
import { envoyerNotifLocale } from './serviceNotifications';

// ─── Cache local ─────────────────────────────────────────────

const CLE_COMPTES      = '@ml_comptes';
const CLE_TRANSACTIONS = '@ml_transactions';

function fromCompteApi(api: CompteApi): Compte {
  return {
    id: api.id,
    type: api.type,
    numero: api.numeroCompte,
    solde: api.solde,
    devise: 'FCFA',
    actif: api.statut === 'actif',
    statut: (api.statut ?? 'en_attente') as Compte['statut'],
    montantAPayer: api.montantAPayer ?? 0,
    paiementAvant: api.paiementAvant ?? null,
    motifRefus: api.motifRefus ?? null,
  };
}

function fromTransactionApi(api: TransactionApi): Transaction {
  return {
    id: api.id,
    libelle: api.description ?? api.type,
    montant: api.montant,
    sens: api.soldeApres >= api.soldeAvant ? 'entrant' : 'sortant',
    date: api.createdAt,
    compteId: api.compteId,
    // Un retrait gelé faute de liquidités n'a pas échoué : il attend. Le
    // ranger parmi les échecs ferait croire au client qu'il doit recommencer.
    statut: api.statut === 'confirme' || api.statut === 'effectuee' ? 'effectue'
          : api.statut === 'en_attente_validation' || api.statut === 'en_attente_fonds' ? 'en_attente'
          : 'echoue',
    reference: api.reference,
    type: api.type,
    canal: api.canal,
    operateurMobile: api.operateurMobile ?? undefined,
    telephoneMobile: api.telephoneMobile ?? undefined,
    referenceExterne: api.referenceExterne ?? undefined,
    compteDestinationId: api.compteDestinationId ?? undefined,
    soldeApres: api.soldeApres,
    frais: api.frais,
  };
}

async function lireCache<T>(cle: string): Promise<T[]> {
  try {
    const json = await AsyncStorage.getItem(cle);
    return json ? (JSON.parse(json) as T[]) : [];
  } catch {
    return [];
  }
}

async function ecrireCache<T>(cle: string, donnees: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(cle, JSON.stringify(donnees));
  } catch {}
}

// ─── Comptes ──────────────────────────────────────────────────

export async function obtenirComptes(): Promise<Compte[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await comptesApi.mesComptes(clientId);
    if (res.succes) {
      const comptes = res.donnees.map(fromCompteApi);
      const cache = await lireCache<Compte>(CLE_COMPTES);
      // La connexion peut revenir avant que la file d'écritures ait fini sa
      // reprise. On conserve alors le dossier provisoire, sans le dupliquer
      // dès que le serveur renvoie le vrai compte du même produit.
      const provisoires = cache.filter(compte =>
        compte.numero.startsWith('HORS-LIGNE-') && !comptes.some(reel => reel.type === compte.type),
      );
      const fusionnes = [...provisoires, ...comptes];
      await ecrireCache(CLE_COMPTES, fusionnes);
      return fusionnes;
    }
  }
  return lireCache<Compte>(CLE_COMPTES);
}

/**
 * Rend visible immédiatement une demande créée hors ligne. Elle sera remplacée
 * par le dossier réel dès que la file locale aura atteint le serveur.
 */
export async function ajouterDossierEnAttenteSynchronisation(type: string): Promise<void> {
  const cache = await lireCache<Compte>(CLE_COMPTES);
  if (cache.some(compte => compte.type === type && compte.numero.startsWith('HORS-LIGNE-'))) return;

  const dossier: Compte = {
    id: `compte-hors-${Date.now()}`,
    type,
    numero: `HORS-LIGNE-${Date.now()}`,
    solde: 0,
    devise: 'FCFA',
    actif: false,
    statut: 'en_attente',
    montantAPayer: 0,
    paiementAvant: null,
    motifRefus: null,
  };
  await ecrireCache(CLE_COMPTES, [dossier, ...cache]);
}

/** Annule un dossier qui n'a pas encore quitté le téléphone. */
export async function supprimerDossierEnAttenteSynchronisation(id: string, type: string): Promise<void> {
  await retirerOuvertureCompte(type);
  const cache = await lireCache<Compte>(CLE_COMPTES);
  await ecrireCache(CLE_COMPTES, cache.filter(compte => compte.id !== id));
}

export async function calculerSoldeTotal(): Promise<number> {
  const comptes = await obtenirComptes();
  return comptes.reduce((total, c) => total + c.solde, 0);
}

// ─── Transactions ─────────────────────────────────────────────

export async function obtenirTransactions(limite = 10): Promise<Transaction[]> {
  const res = await transactionsApi.historique(undefined, limite);
  if (res.succes) {
    const txns = res.donnees.map(fromTransactionApi);
    await ecrireCache(CLE_TRANSACTIONS, txns);
    return txns;
  }
  const cache = await lireCache<Transaction>(CLE_TRANSACTIONS);
  return cache.slice(0, limite);
}

export async function obtenirTransactionsCompte(compteId: string): Promise<Transaction[]> {
  const res = await transactionsApi.historique(compteId, 100);
  if (res.succes) return res.donnees.map(fromTransactionApi);
  const cache = await lireCache<Transaction>(CLE_TRANSACTIONS);
  return cache.filter(t => t.compteId === compteId);
}

/**
 * Une transaction, par son identifiant.
 *
 * Le cache local sert de repli : le sociétaire qui consulte un reçu dans une
 * zone sans réseau doit retrouver au moins ce qu'il a déjà vu.
 */
export async function obtenirTransaction(id: string): Promise<Transaction | null> {
  const res = await transactionsApi.detail(id);
  if (res.succes) return fromTransactionApi(res.donnees);
  const cache = await lireCache<Transaction>(CLE_TRANSACTIONS);
  return cache.find(t => t.id === id) ?? null;
}

// ─── Écritures ────────────────────────────────────────────────

/**
 * Mouvement interne — utilisé par les services qui gèrent encore leur propre
 * logique locale (épargne classique, tontine). Dès que ces services migrent
 * vers leurs propres endpoints, cette fonction disparaît.
 */
export async function enregistrerMouvementCompte(params: {
  compteId: string;
  libelle: string;
  montant: number;
  sens: 'entrant' | 'sortant';
}): Promise<Transaction> {
  const charge = {
    compteId: params.compteId,
    montant: params.montant,
    description: params.libelle,
  };

  const res = params.sens === 'entrant'
    ? await transactionsApi.depot(charge)
    : await transactionsApi.retrait(charge);

  if (res.succes) return fromTransactionApi(res.donnees);

  if (!res.horsLigne) throw new Error(res.erreur);

  // Hors ligne — opération en file, on retourne un objet provisoire
  const provisoire: Transaction = {
    id: `txn-hors-${Date.now()}`,
    libelle: params.libelle,
    montant: params.montant,
    sens: params.sens,
    date: new Date().toISOString(),
    compteId: params.compteId,
    statut: 'en_attente',
    reference: `REF-HORS-${Date.now()}`,
  };
  const cache = await lireCache<Transaction>(CLE_TRANSACTIONS);
  await ecrireCache(CLE_TRANSACTIONS, [provisoire, ...cache]);
  return provisoire;
}

export async function mettreAJourSolde(compteId: string, montant: number): Promise<void> {
  // La mise à jour du solde est maintenant gérée côté serveur. Cette fonction
  // existe uniquement pour ne pas casser les appels existants dans les services
  // locaux en attente de migration. Elle n'a aucun effet local.
  void compteId;
  void montant;
}

// ─── Dépôt / Retrait / Transfert ─────────────────────────────

export async function effectuerDepot(params: {
  compteId: string;
  montant: number;
  operateur: string;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  const res = await transactionsApi.depot({
    compteId: params.compteId,
    montant: params.montant,
    description: `Dépôt Mobile Money ${params.operateur}`,
    operateurMobile: params.operateur,
    telephone: params.telephone,
  });

  // Le serveur a refusé (solde, agence, etc.) : aucune notification de succès
  // ne doit partir — l'opération n'a pas eu lieu.
  if (!res.succes && !res.horsLigne) throw new Error(res.erreur);

  if (res.succes) {
    await envoyerNotifLocale({
      titre: 'Dépôt reçu',
      message: `+${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur}`,
      canal: 'transactions',
    });
    return { succes: true, reference: res.donnees.reference };
  }

  // Hors ligne : l'opération est en file, elle sera créditée à la reconnexion.
  await envoyerNotifLocale({
    titre: 'Dépôt en attente',
    message: `+${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur} — sera crédité au retour du réseau`,
    canal: 'transactions',
  });
  return { succes: true, reference: `REF-HORS-${Date.now()}` };
}

export async function effectuerRetrait(params: {
  compteId: string;
  montant: number;
  operateur: string;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  const res = await transactionsApi.retrait({
    compteId: params.compteId,
    montant: params.montant,
    description: `Retrait Mobile Money ${params.operateur}`,
    operateurMobile: params.operateur,
    telephone: params.telephone,
  });

  if (!res.succes && !res.horsLigne) throw new Error(res.erreur);

  if (res.succes) {
    await envoyerNotifLocale({
      titre: 'Retrait effectué',
      message: `-${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur}`,
      canal: 'transactions',
    });
    return { succes: true, reference: res.donnees.reference };
  }

  await envoyerNotifLocale({
    titre: 'Retrait en attente',
    message: `-${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur} — sera débité au retour du réseau`,
    canal: 'transactions',
  });
  return { succes: true, reference: `REF-HORS-${Date.now()}` };
}

export async function effectuerTransfertCompte(params: {
  compteId: string;
  compteDestinationId: string;
  destinataire: string;
  montant: number;
  /**
   * Affiché à titre indicatif dans l'écran de transfert, mais non prélevé :
   * le service Transactions ne sait déplacer qu'un montant unique entre deux
   * comptes, sans mécanisme de collecte de frais. Prélever ce montant en plus
   * via un retrait séparé ferait disparaître la différence — c'est
   * exactement le bug que ce correctif supprime.
   */
  frais: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  const res = await transactionsApi.virement({
    compteSourceId: params.compteId,
    compteDestinationId: params.compteDestinationId,
    montant: params.montant,
    description: `Transfert vers ${params.destinataire}${params.motif ? ' — ' + params.motif : ''}`,
  });

  if (!res.succes && !res.horsLigne) throw new Error(res.erreur);

  if (res.succes) {
    await envoyerNotifLocale({
      titre: 'Transfert effectué',
      message: `-${params.montant.toLocaleString('fr-FR')} FCFA → ${params.destinataire}`,
      canal: 'transactions',
    });
    return { succes: true, reference: res.donnees.reference };
  }

  await envoyerNotifLocale({
    titre: 'Transfert en attente',
    message: `-${params.montant.toLocaleString('fr-FR')} FCFA → ${params.destinataire} — sera exécuté au retour du réseau`,
    canal: 'transactions',
  });
  return { succes: true, reference: `REF-HORS-${Date.now()}` };
}
