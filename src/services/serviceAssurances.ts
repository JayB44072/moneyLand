import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Assurance, TypeAssurance } from '../types';
import { assurancesApi } from './api/endpoints';
import { clientIdCourant } from './api/session';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_assurances';

export const TYPES_ASSURANCES: TypeAssurance[] = [
  'Automobile', 'Transport', 'Maladie', 'Vie', 'Retraite', 'Incendie',
  'Héritage', 'Voyage', 'Décès', 'Responsabilité Civile', 'Accident Individuel',
];

export function calculerPrimeMensuelle(montantCouverture: number): number {
  return Math.max(500, Math.round(montantCouverture * 0.024 / 12));
}

export async function obtenirAssurances(): Promise<Assurance[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await assurancesApi.mesSouscriptions(clientId);
    if (res.succes) {
      const assurances = res.donnees as Assurance[];
      await AsyncStorage.setItem(CLE, JSON.stringify(assurances));
      return assurances;
    }
  }
  const json = await AsyncStorage.getItem(CLE);
  return json ? (JSON.parse(json) as Assurance[]) : [];
}

export async function souscrireAssurance(params: {
  type: TypeAssurance;
  montantCouverture: number;
  compteId: string;
}): Promise<{ succes: boolean; numeroPolice: string }> {
  if (params.montantCouverture <= 0) throw new Error('Montant de couverture invalide');

  const existantes = await obtenirAssurances();
  if (existantes.some(a => a.type === params.type && a.statut === 'active')) {
    throw new Error(`Vous avez déjà une assurance ${params.type} active.`);
  }

  const res = await assurancesApi.souscrire({
    type: params.type,
    montantCouverture: params.montantCouverture,
    compteId: params.compteId,
  });

  if (!res.succes) throw new Error(res.erreur);

  const numeroPolice = (res.donnees as { numeroPolice: string }).numeroPolice;
  const primeMensuelle = calculerPrimeMensuelle(params.montantCouverture);

  await envoyerNotifLocale({
    titre: 'Assurance souscrite ✅',
    message: `Assurance ${params.type} activée — Prime de ${primeMensuelle.toLocaleString('fr-FR')} FCFA`,
    canal: 'general',
  });

  return { succes: true, numeroPolice };
}

export async function souscrireAssuranceFormule(params: {
  type: TypeAssurance;
  formule: string;
  primeMensuelle: number;
  compteId: string;
}): Promise<{ succes: boolean; numeroPolice: string }> {
  if (params.primeMensuelle <= 0) throw new Error('Prime invalide');

  const existantes = await obtenirAssurances();
  if (existantes.some(a => a.type === params.type && a.statut === 'active')) {
    throw new Error(`Vous avez déjà une assurance ${params.type} active.`);
  }

  const res = await assurancesApi.souscrire({
    type: params.type,
    montantCouverture: 0,
    compteId: params.compteId,
    formule: params.formule,
    primeMensuelle: params.primeMensuelle,
  });

  if (!res.succes) throw new Error(res.erreur);

  const numeroPolice = (res.donnees as { numeroPolice: string }).numeroPolice;

  await envoyerNotifLocale({
    titre: 'Assurance souscrite ✅',
    message: `Assurance ${params.type} (${params.formule}) activée`,
    canal: 'general',
  });

  return { succes: true, numeroPolice };
}
