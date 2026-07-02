import { ASSURANCES_MOCK } from './mockData';
import type { Assurance, TypeAssurance } from '../types';

export async function obtenirAssurances(): Promise<Assurance[]> {
  await new Promise(r => setTimeout(r, 300));
  return ASSURANCES_MOCK;
}

export async function souscrireAssurance(params: {
  type: TypeAssurance;
  montantCouverture: number;
}): Promise<{ succes: boolean; numeroPolice: string }> {
  await new Promise(r => setTimeout(r, 1200));
  return {
    succes: true,
    numeroPolice: `${params.type.substring(0, 3).toUpperCase()}-ML-${Date.now()}`,
  };
}

export const TYPES_ASSURANCES: TypeAssurance[] = [
  'Automobile',
  'Transport',
  'Maladie',
  'Vie',
  'Retraite',
  'Incendie',
  'Héritage',
  'Voyage',
  'Décès',
  'Responsabilité Civile',
  'Accident Individuel',
];
