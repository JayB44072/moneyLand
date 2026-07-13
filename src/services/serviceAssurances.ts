import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Assurance, TypeAssurance } from '../types';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_assurances';

export const TYPES_ASSURANCES: TypeAssurance[] = [
  'Automobile', 'Transport', 'Maladie', 'Vie', 'Retraite', 'Incendie',
  'Héritage', 'Voyage', 'Décès', 'Responsabilité Civile', 'Accident Individuel',
];

export async function obtenirAssurances(): Promise<Assurance[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

export async function souscrireAssurance(params: {
  type: TypeAssurance;
  montantCouverture: number;
}): Promise<{ succes: boolean; numeroPolice: string }> {
  await new Promise(r => setTimeout(r, 1000));

  const maintenant = new Date();
  const dateFin = new Date(maintenant);
  dateFin.setFullYear(dateFin.getFullYear() + 1);

  const primeMensuelle = Math.round(params.montantCouverture * 0.02); // 2% par an / 12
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

  const existantes = await obtenirAssurances();
  await AsyncStorage.setItem(CLE, JSON.stringify([...existantes, nouvelle]));

  await ajouterNotifAssurance(params.type, numeroPolice);
  return { succes: true, numeroPolice };
}

async function ajouterNotifAssurance(type: string, police: string) {
  try {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const notifs = json ? JSON.parse(json) : [];
    notifs.unshift({
      id: `notif-${Date.now()}`,
      titre: 'Assurance souscrite',
      message: `Votre assurance ${type} est active. N° de police : ${police}.`,
      date: new Date().toISOString(),
      lu: false,
      icone: 'shield-checkmark-outline',
      couleur: '#880E4F',
    });
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
    await envoyerNotifLocale({
      titre: 'Assurance souscrite ✅',
      message: `Assurance ${type} activée — Police ${police}`,
      canal: 'general',
    });
  } catch {}
}
