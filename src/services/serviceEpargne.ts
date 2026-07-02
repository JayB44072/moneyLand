import { EPARGNES_MOCK } from './mockData';
import type { PlanEpargne } from '../types';

export async function obtenirEpargnes(): Promise<PlanEpargne[]> {
  await new Promise(r => setTimeout(r, 300));
  return EPARGNES_MOCK;
}

export async function effectuerDepotEpargne(params: {
  epargneId: string;
  montant: number;
}): Promise<{ succes: boolean }> {
  await new Promise(r => setTimeout(r, 800));
  return { succes: true };
}

export async function effectuerRetraitEpargne(params: {
  epargneId: string;
  montant: number;
}): Promise<{ succes: boolean }> {
  await new Promise(r => setTimeout(r, 800));
  return { succes: true };
}
