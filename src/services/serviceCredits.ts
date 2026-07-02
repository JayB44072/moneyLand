import { CREDITS_MOCK } from './mockData';
import type { Credit, TypeCredit } from '../types';

export async function obtenirCredits(): Promise<Credit[]> {
  await new Promise(r => setTimeout(r, 300));
  return CREDITS_MOCK;
}

export async function demanderCredit(params: {
  type: TypeCredit;
  montant: number;
  dureesMois: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1200));
  return {
    succes: true,
    reference: `CRD-${Date.now()}`,
  };
}

export const TYPES_CREDITS: TypeCredit[] = [
  'Scolaire',
  'Agropastoral',
  'Commercial',
  'Moto-taxi',
  'Immobilier',
  'Divers',
];
