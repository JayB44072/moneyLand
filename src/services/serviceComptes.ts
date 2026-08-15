import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Compte, Transaction } from '../types';
import { comptesApi, transactionsApi, type CompteApi, type TransactionApi } from './api/endpoints';
import { clientIdCourant } from './api/session';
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
    statut: api.statut === 'effectuee' ? 'effectue'
          : api.statut === 'en_attente_validation' ? 'en_attente'
          : 'echoue',
    reference: api.reference,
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
      await ecrireCache(CLE_COMPTES, comptes);
      return comptes;
    }
  }
  return lireCache<Compte>(CLE_COMPTES);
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
  });

  const reference = res.succes
    ? res.donnees.reference
    : `REF-HORS-${Date.now()}`;

  await envoyerNotifLocale({
    titre: 'Dépôt reçu ✅',
    message: `+${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur}`,
    canal: 'transactions',
  });

  if (!res.succes && !res.horsLigne) throw new Error(res.erreur);
  return { succes: true, reference };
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
  });

  const reference = res.succes
    ? res.donnees.reference
    : `REF-HORS-${Date.now()}`;

  await envoyerNotifLocale({
    titre: 'Retrait effectué',
    message: `-${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur}`,
    canal: 'transactions',
  });

  if (!res.succes && !res.horsLigne) throw new Error(res.erreur);
  return { succes: true, reference };
}

export async function effectuerTransfertCompte(params: {
  compteId: string;
  destinataire: string;
  montant: number;
  frais: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  // Le serveur gère les frais ; on envoie le montant net.
  const res = await transactionsApi.retrait({
    compteId: params.compteId,
    montant: params.montant + params.frais,
    description: `Transfert vers ${params.destinataire}${params.motif ? ' — ' + params.motif : ''}`,
  });

  const reference = res.succes
    ? res.donnees.reference
    : `REF-HORS-${Date.now()}`;

  await envoyerNotifLocale({
    titre: 'Transfert effectué',
    message: `-${(params.montant + params.frais).toLocaleString('fr-FR')} FCFA → ${params.destinataire}`,
    canal: 'transactions',
  });

  if (!res.succes && !res.horsLigne) throw new Error(res.erreur);
  return { succes: true, reference };
}
