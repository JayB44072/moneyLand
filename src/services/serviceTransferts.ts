import type { Transaction } from '../types';
import { TRANSACTIONS_MOCK } from './mockData';

export async function obtenirHistoriqueTransferts(): Promise<Transaction[]> {
  await new Promise(r => setTimeout(r, 300));
  return TRANSACTIONS_MOCK;
}

export async function validerPIN(pin: string): Promise<boolean> {
  await new Promise(r => setTimeout(r, 500));
  // Mock : tout PIN de 6 chiffres est valide
  return pin.length === 6;
}
