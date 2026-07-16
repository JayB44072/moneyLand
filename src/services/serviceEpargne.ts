import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlanEpargne } from '../types';
import { enregistrerMouvementCompte } from './serviceComptes';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_epargnes';

function moisCourant(): string {
  return new Date().toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
}

export async function obtenirEpargnes(): Promise<PlanEpargne[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

export async function creerEpargne(type: PlanEpargne['type']): Promise<PlanEpargne> {
  const taux = type === 'Classique' ? 5 : type === 'À Terme' ? 8 : 6;
  const maintenant = new Date();
  const echeance = new Date(maintenant);
  echeance.setFullYear(echeance.getFullYear() + 1);

  const plan: PlanEpargne = {
    id: `epg-${Date.now()}`,
    type,
    solde: 0,
    objectif: type === 'Classique' ? 500000 : type === 'À Terme' ? 1000000 : 300000,
    tauxRendement: taux,
    dateDebut: maintenant.toISOString(),
    dateEcheance: echeance.toISOString(),
    historique: [],
  };

  const existants = await obtenirEpargnes();
  if (existants.some(e => e.type === type)) throw new Error(`Vous avez déjà un plan d'épargne ${type}.`);
  await AsyncStorage.setItem(CLE, JSON.stringify([...existants, plan]));
  return plan;
}

// Dépôt épargne : débite le compte courant source, puis crédite le plan.
export async function effectuerDepotEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  await new Promise(r => setTimeout(r, 600));
  const epargnes = await obtenirEpargnes();
  const idx = epargnes.findIndex(e => e.id === params.epargneId);
  if (idx === -1) throw new Error('Plan d\'épargne introuvable');

  // Débit du compte source d'abord — échoue si solde insuffisant
  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Dépôt épargne ${epargnes[idx].type}`,
    montant: params.montant,
    sens: 'sortant',
  });

  epargnes[idx].solde += params.montant;
  const mois = moisCourant();
  const entreeHisto = epargnes[idx].historique.find(h => h.mois === mois);
  if (entreeHisto) entreeHisto.montant = epargnes[idx].solde;
  else epargnes[idx].historique.push({ mois, montant: epargnes[idx].solde });

  await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));
  await ajouterNotifEpargne('dépôt', params.montant, epargnes[idx].type);
  return { succes: true };
}

// Retrait épargne : débite le plan, puis crédite le compte courant destination.
export async function effectuerRetraitEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  await new Promise(r => setTimeout(r, 600));
  const epargnes = await obtenirEpargnes();
  const idx = epargnes.findIndex(e => e.id === params.epargneId);
  if (idx === -1) throw new Error('Plan d\'épargne introuvable');
  if (epargnes[idx].solde < params.montant) throw new Error('Solde épargne insuffisant');

  epargnes[idx].solde -= params.montant;
  const mois = moisCourant();
  const entreeHisto = epargnes[idx].historique.find(h => h.mois === mois);
  if (entreeHisto) entreeHisto.montant = epargnes[idx].solde;
  else epargnes[idx].historique.push({ mois, montant: epargnes[idx].solde });

  await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));

  // Crédit du compte destination
  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Retrait épargne ${epargnes[idx].type}`,
    montant: params.montant,
    sens: 'entrant',
  });

  await ajouterNotifEpargne('retrait', params.montant, epargnes[idx].type);
  return { succes: true };
}

async function ajouterNotifEpargne(type: string, montant: number, planType: string) {
  try {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const notifs = json ? JSON.parse(json) : [];
    notifs.unshift({
      id: `notif-${Date.now()}`,
      titre: type === 'dépôt' ? 'Dépôt épargne effectué' : 'Retrait épargne effectué',
      message: `${montant.toLocaleString('fr-FR')} FCFA ${type === 'dépôt' ? 'transférés de votre compte vers' : 'transférés vers votre compte depuis'} votre épargne ${planType}.`,
      date: new Date().toISOString(),
      lu: false,
      icone: type === 'dépôt' ? 'trending-up-outline' : 'trending-down-outline',
      couleur: type === 'dépôt' ? '#1A6B2F' : '#FF6F00',
    });
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
    await envoyerNotifLocale({
      titre: type === 'dépôt' ? 'Épargne alimentée ✅' : 'Retrait épargne effectué',
      message: `${type === 'dépôt' ? '+' : '-'}${montant.toLocaleString('fr-FR')} FCFA — Épargne ${planType}`,
      canal: 'transactions',
    });
  } catch {}
}
