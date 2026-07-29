import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Assurance, TypeAssurance } from '../types';
import { enregistrerMouvementCompte } from './serviceComptes';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_assurances';

export const TYPES_ASSURANCES: TypeAssurance[] = [
  'Automobile', 'Transport', 'Maladie', 'Vie', 'Retraite', 'Incendie',
  'Héritage', 'Voyage', 'Décès', 'Responsabilité Civile', 'Accident Individuel',
];

// Prime annuelle : 2,4% de la couverture → prime mensuelle = 0,2% (minimum 500 FCFA)
export function calculerPrimeMensuelle(montantCouverture: number): number {
  return Math.max(500, Math.round(montantCouverture * 0.024 / 12));
}

export async function obtenirAssurances(): Promise<Assurance[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

// Souscription : la première prime mensuelle est débitée immédiatement du compte.
export async function souscrireAssurance(params: {
  type: TypeAssurance;
  montantCouverture: number;
  compteId: string;
}): Promise<{ succes: boolean; numeroPolice: string }> {
  await new Promise(r => setTimeout(r, 1000));

  if (params.montantCouverture <= 0) throw new Error('Montant de couverture invalide');

  const existantes = await obtenirAssurances();
  if (existantes.some(a => a.type === params.type && a.statut === 'active')) {
    throw new Error(`Vous avez déjà une assurance ${params.type} active.`);
  }

  const primeMensuelle = calculerPrimeMensuelle(params.montantCouverture);

  // Paiement de la première prime — échoue si solde insuffisant
  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Prime assurance ${params.type}`,
    montant: primeMensuelle,
    sens: 'sortant',
  });

  const maintenant = new Date();
  const dateFin = new Date(maintenant);
  dateFin.setFullYear(dateFin.getFullYear() + 1);

  const numeroPolice = `${params.type.substring(0, 3).toUpperCase()}-ML-${Date.now()}`;

  const nouvelle: Assurance = {
    id: numeroPolice,
    type: params.type,
    numeroPolice,
    montantCouverture: params.montantCouverture,
    primeMensuelle,
    dateDebut: maintenant.toISOString(),
    dateFin: dateFin.toISOString(),
    statut: 'active',
  };

  await AsyncStorage.setItem(CLE, JSON.stringify([...existantes, nouvelle]));

  await ajouterNotifAssurance(params.type, numeroPolice, primeMensuelle);
  return { succes: true, numeroPolice };
}

// Souscription à formule fixe (Basique/Standard/Premium) — débite réellement le compte.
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

  // Paiement de la première prime — échoue si solde insuffisant (propage l'erreur à l'appelant)
  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Prime assurance ${params.type} (${params.formule})`,
    montant: params.primeMensuelle,
    sens: 'sortant',
  });

  const maintenant = new Date();
  const dateFin = new Date(maintenant);
  dateFin.setFullYear(dateFin.getFullYear() + 1);

  const numeroPolice = `${params.type.substring(0, 3).toUpperCase()}-ML-${Date.now()}`;

  const nouvelle: Assurance = {
    id: numeroPolice,
    type: params.type,
    numeroPolice,
    montantCouverture: 0,
    primeMensuelle: params.primeMensuelle,
    dateDebut: maintenant.toISOString(),
    dateFin: dateFin.toISOString(),
    statut: 'active',
  };

  await AsyncStorage.setItem(CLE, JSON.stringify([...existantes, nouvelle]));

  await ajouterNotifAssurance(params.type, numeroPolice, params.primeMensuelle);
  return { succes: true, numeroPolice };
}

async function ajouterNotifAssurance(type: string, police: string, prime: number) {
  try {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const notifs = json ? JSON.parse(json) : [];
    notifs.unshift({
      id: `notif-${Date.now()}`,
      titre: 'Assurance souscrite',
      message: `Votre assurance ${type} est active. Première prime de ${prime.toLocaleString('fr-FR')} FCFA prélevée. N° de police : ${police}.`,
      date: new Date().toISOString(),
      lu: false,
      icone: 'shield-checkmark-outline',
      couleur: '#880E4F',
    });
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
    await envoyerNotifLocale({
      titre: 'Assurance souscrite ✅',
      message: `Assurance ${type} activée — Prime de ${prime.toLocaleString('fr-FR')} FCFA prélevée`,
      canal: 'general',
    });
  } catch {}
}
