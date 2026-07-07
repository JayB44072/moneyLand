import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Compte, Transaction } from '../types';

const CLE_COMPTES      = '@ml_comptes';
const CLE_TRANSACTIONS = '@ml_transactions';

/* ── Comptes ──────────────────────────────────────────────── */

export async function obtenirComptes(): Promise<Compte[]> {
  const json = await AsyncStorage.getItem(CLE_COMPTES);
  return json ? JSON.parse(json) : [];
}

export async function creerCompte(type: string, label: string): Promise<Compte> {
  const comptes = await obtenirComptes();
  const numero = `${type.substring(0, 3).toUpperCase()}-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000) + 1000}`;
  const nouveau: Compte = {
    id: `cpt-${Date.now()}`,
    type: label,
    numero,
    solde: 0,
    devise: 'FCFA',
    actif: true,
  };
  await AsyncStorage.setItem(CLE_COMPTES, JSON.stringify([...comptes, nouveau]));
  return nouveau;
}

export async function mettreAJourSolde(compteId: string, montant: number): Promise<void> {
  const comptes = await obtenirComptes();
  const maj = comptes.map(c =>
    c.id === compteId ? { ...c, solde: Math.max(0, c.solde + montant) } : c
  );
  await AsyncStorage.setItem(CLE_COMPTES, JSON.stringify(maj));
}

/* ── Transactions ─────────────────────────────────────────── */

export async function obtenirTransactions(limite = 10): Promise<Transaction[]> {
  const json = await AsyncStorage.getItem(CLE_TRANSACTIONS);
  const toutes: Transaction[] = json ? JSON.parse(json) : [];
  return toutes.slice(0, limite);
}

export async function obtenirTransactionsCompte(compteId: string): Promise<Transaction[]> {
  const json = await AsyncStorage.getItem(CLE_TRANSACTIONS);
  const toutes: Transaction[] = json ? JSON.parse(json) : [];
  return toutes.filter(t => t.compteId === compteId);
}

async function ajouterTransaction(t: Omit<Transaction, 'id' | 'date' | 'statut' | 'reference'>): Promise<Transaction> {
  const json = await AsyncStorage.getItem(CLE_TRANSACTIONS);
  const toutes: Transaction[] = json ? JSON.parse(json) : [];
  const nouvelle: Transaction = {
    ...t,
    id: `txn-${Date.now()}`,
    date: new Date().toISOString().split('T')[0],
    statut: 'effectue',
    reference: `REF-${Date.now()}`,
  };
  await AsyncStorage.setItem(CLE_TRANSACTIONS, JSON.stringify([nouvelle, ...toutes]));
  return nouvelle;
}

/* ── Opérations ───────────────────────────────────────────── */

export async function effectuerDepot(params: {
  compteId: string;
  montant: number;
  operateur: string;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  await mettreAJourSolde(params.compteId, params.montant);
  const t = await ajouterTransaction({
    libelle: `Dépôt Mobile Money ${params.operateur}`,
    montant: params.montant,
    sens: 'entrant',
    compteId: params.compteId,
  });
  return { succes: true, reference: t.reference };
}

export async function effectuerTransfert(params: {
  compteId: string;
  destinataire: string;
  montant: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  await mettreAJourSolde(params.compteId, -params.montant);
  const t = await ajouterTransaction({
    libelle: `Transfert vers ${params.destinataire}${params.motif ? ' — ' + params.motif : ''}`,
    montant: params.montant,
    sens: 'sortant',
    compteId: params.compteId,
  });
  return { succes: true, reference: t.reference };
}

export async function effectuerDepotMobileMoney(params: {
  operateur: string;
  montant: number;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  // Ancienne signature sans compteId — dépôt sur le premier compte disponible
  const comptes = await obtenirComptes();
  const compteId = comptes[0]?.id ?? '';
  return effectuerDepot({ ...params, compteId });
}

export async function calculerSoldeTotal(): Promise<number> {
  const comptes = await obtenirComptes();
  return comptes.reduce((total, c) => total + c.solde, 0);
}
