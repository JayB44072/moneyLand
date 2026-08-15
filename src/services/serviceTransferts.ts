import type { Transaction } from '../types';
import { transactionsApi } from './api/endpoints';
import { verifierPIN } from './serviceSecurite';

export async function obtenirHistoriqueTransferts(): Promise<Transaction[]> {
  const res = await transactionsApi.historique(undefined, 50);
  if (!res.succes) return [];
  return res.donnees
    .filter(t => t.type === 'virement')
    .map(t => ({
      id: t.id,
      libelle: t.description ?? 'Virement',
      montant: t.montant,
      sens: (t.soldeApres >= t.soldeAvant ? 'entrant' : 'sortant') as 'entrant' | 'sortant',
      date: t.createdAt,
      compteId: t.compteId,
      statut: (t.statut === 'effectuee' ? 'effectue' : 'en_attente') as Transaction['statut'],
      reference: t.reference,
    }));
}

export async function validerPIN(pin: string): Promise<boolean> {
  await new Promise(r => setTimeout(r, 200));
  return verifierPIN(pin);
}
