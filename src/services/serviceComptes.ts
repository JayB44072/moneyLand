import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Compte, Transaction } from '../types';
import { envoyerNotifLocale } from './serviceNotifications';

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
  const compte = comptes.find(c => c.id === compteId);
  if (!compte) throw new Error('Compte introuvable');
  const nouveauSolde = compte.solde + montant;
  if (nouveauSolde < 0) {
    throw new Error(`Solde insuffisant (disponible : ${compte.solde.toLocaleString('fr-FR')} FCFA)`);
  }
  const maj = comptes.map(c =>
    c.id === compteId ? { ...c, solde: nouveauSolde } : c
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

// Mouvement de compte atomique : met à jour le solde (échoue si insuffisant)
// puis enregistre la transaction. Utilisé par épargne, crédits et assurances.
export async function enregistrerMouvementCompte(params: {
  compteId: string;
  libelle: string;
  montant: number;
  sens: 'entrant' | 'sortant';
}): Promise<Transaction> {
  await mettreAJourSolde(params.compteId, params.sens === 'entrant' ? params.montant : -params.montant);
  return ajouterTransaction({
    libelle: params.libelle,
    montant: params.montant,
    sens: params.sens,
    compteId: params.compteId,
  });
}

/* ── Opérations ───────────────────────────────────────────── */

async function ajouterNotification(notif: { titre: string; message: string; icone: string; couleur: string }) {
  const json = await AsyncStorage.getItem('@ml_notifs');
  const notifs = json ? JSON.parse(json) : [];
  const nouvelle = { id: `notif-${Date.now()}`, ...notif, date: new Date().toISOString(), lu: false };
  await AsyncStorage.setItem('@ml_notifs', JSON.stringify([nouvelle, ...notifs]));
}

export async function effectuerDepot(params: {
  compteId: string;
  montant: number;
  operateur: string;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  const t = await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Dépôt Mobile Money ${params.operateur}`,
    montant: params.montant,
    sens: 'entrant',
  });
  await ajouterNotification({
    titre: 'Dépôt reçu',
    message: `Votre dépôt de ${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur} a été crédité. Réf: ${t.reference ?? ''}`,
    icone: 'arrow-down-circle-outline',
    couleur: '#2E7D32',
  });
  await envoyerNotifLocale({
    titre: 'Dépôt reçu ✅',
    message: `+${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur}`,
    canal: 'transactions',
  });
  return { succes: true, reference: t.reference ?? '' };
}

export async function effectuerRetrait(params: {
  compteId: string;
  montant: number;
  operateur: string;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  const t = await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Retrait Mobile Money ${params.operateur}`,
    montant: params.montant,
    sens: 'sortant',
  });
  await ajouterNotification({
    titre: 'Retrait effectué',
    message: `${params.montant.toLocaleString('fr-FR')} FCFA retirés via ${params.operateur} sur le ${params.telephone}. Réf: ${t.reference ?? ''}`,
    icone: 'arrow-up-circle-outline',
    couleur: '#E65100',
  });
  await envoyerNotifLocale({
    titre: 'Retrait effectué',
    message: `-${params.montant.toLocaleString('fr-FR')} FCFA via ${params.operateur}`,
    canal: 'transactions',
  });
  return { succes: true, reference: t.reference ?? '' };
}

export async function effectuerTransfertCompte(params: {
  compteId: string;
  destinataire: string;
  montant: number;
  frais: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  const total = params.montant + params.frais;
  const t = await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Transfert vers ${params.destinataire}${params.motif ? ' — ' + params.motif : ''}`,
    montant: total,
    sens: 'sortant',
  });
  await ajouterNotification({
    titre: 'Transfert effectué',
    message: `${params.montant.toLocaleString('fr-FR')} FCFA envoyés au ${params.destinataire}${params.motif ? ' — ' + params.motif : ''} (frais : ${params.frais.toLocaleString('fr-FR')} FCFA). Réf: ${t.reference ?? ''}`,
    icone: 'swap-horizontal-outline',
    couleur: '#FF6F00',
  });
  await envoyerNotifLocale({
    titre: 'Transfert effectué',
    message: `-${total.toLocaleString('fr-FR')} FCFA → ${params.destinataire}`,
    canal: 'transactions',
  });
  return { succes: true, reference: t.reference ?? '' };
}

export async function calculerSoldeTotal(): Promise<number> {
  const comptes = await obtenirComptes();
  return comptes.reduce((total, c) => total + c.solde, 0);
}
