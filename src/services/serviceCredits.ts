import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Credit, TypeCredit } from '../types';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_credits';

export const TYPES_CREDITS: TypeCredit[] = [
  'Scolaire', 'Agropastoral', 'Commercial', 'Moto-taxi', 'Immobilier', 'Divers',
];

export async function obtenirCredits(): Promise<Credit[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

export async function demanderCredit(params: {
  type: TypeCredit;
  montant: number;
  dureesMois: number;
  motif: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));

  const tauxAnnuel = 0.18; // 18% annuel
  const tauxMensuel = tauxAnnuel / 12;
  const mensualite = params.dureesMois === 0
    ? params.montant
    : Math.round(params.montant * tauxMensuel / (1 - Math.pow(1 + tauxMensuel, -params.dureesMois)));

  const reference = `CRD-${Date.now()}`;
  const maintenant = new Date();
  const dateFin = new Date(maintenant);
  dateFin.setMonth(dateFin.getMonth() + params.dureesMois);

  const nouveau: Credit = {
    id: reference,
    type: params.type,
    montant: params.montant,
    montantRembourse: 0,
    tauxInteret: tauxAnnuel * 100,
    dureesMois: params.dureesMois,
    dateDebut: maintenant.toISOString(),
    dateFin: dateFin.toISOString(),
    statut: 'en_attente',
    mensualite,
  };

  const existants = await obtenirCredits();
  await AsyncStorage.setItem(CLE, JSON.stringify([...existants, nouveau]));

  await ajouterNotifCredit(params.type, params.montant, reference);
  return { succes: true, reference };
}

async function ajouterNotifCredit(type: string, montant: number, ref: string) {
  try {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const notifs = json ? JSON.parse(json) : [];
    notifs.unshift({
      id: `notif-${Date.now()}`,
      titre: 'Demande de crédit soumise',
      message: `Votre demande de crédit ${type} de ${montant.toLocaleString('fr-FR')} FCFA est en cours d'examen (réf. ${ref}).`,
      date: new Date().toISOString(),
      lu: false,
      icone: 'document-text-outline',
      couleur: '#1565C0',
    });
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
    await envoyerNotifLocale({
      titre: 'Demande de crédit soumise',
      message: `Crédit ${type} — ${montant.toLocaleString('fr-FR')} FCFA en cours d'examen`,
      canal: 'general',
    });
  } catch {}
}
