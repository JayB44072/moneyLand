import { COMPTES_MOCK, TRANSACTIONS_MOCK } from './mockData';
import type { Compte, Transaction } from '../types';

export async function obtenirComptes(): Promise<Compte[]> {
  await new Promise(r => setTimeout(r, 300));
  return COMPTES_MOCK;
}

export async function obtenirTransactions(limite = 10): Promise<Transaction[]> {
  await new Promise(r => setTimeout(r, 300));
  return TRANSACTIONS_MOCK.slice(0, limite);
}

export async function obtenirTransactionsCompte(compteId: string): Promise<Transaction[]> {
  await new Promise(r => setTimeout(r, 300));
  return TRANSACTIONS_MOCK.filter(t => t.compteId === compteId);
}

export async function effectuerTransfert(params: {
  destinataire: string;
  montant: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  return {
    succes: true,
    reference: `TRF-${Date.now()}`,
  };
}

export async function effectuerDepotMobileMoney(params: {
  operateur: string;
  montant: number;
  telephone: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  return {
    succes: true,
    reference: `MM-${Date.now()}`,
  };
}
