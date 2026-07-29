import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlanEpargne } from '../types';
import { enregistrerMouvementCompte } from './serviceComptes';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_epargnes';

function moisCourant(): string {
  return new Date().toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
}

function majHistorique(plan: PlanEpargne) {
  const mois = moisCourant();
  const entree = plan.historique.find(h => h.mois === mois);
  if (entree) entree.montant = plan.solde;
  else plan.historique.push({ mois, montant: plan.solde });
}

// Nombre de mois calendaires complets écoulés entre deux dates.
function moisEcoules(depuis: Date, maintenant: Date): number {
  let mois = (maintenant.getFullYear() - depuis.getFullYear()) * 12 + (maintenant.getMonth() - depuis.getMonth());
  if (maintenant.getDate() < depuis.getDate()) mois -= 1;
  return Math.max(0, mois);
}

async function lireEpargnesBrut(): Promise<PlanEpargne[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

// Applique les intérêts mensuels dus à chaque plan (capitalisation composée),
// à chaque lecture — il n'y a pas de tâche planifiée côté serveur en local.
async function appliquerInteretsDus(): Promise<PlanEpargne[]> {
  const epargnes = await lireEpargnesBrut();
  const maintenant = new Date();
  let modifie = false;

  for (const plan of epargnes) {
    if (plan.tauxRendement <= 0 || plan.solde <= 0) continue;
    const depuis = new Date(plan.derniereMiseAJourInterets || plan.dateDebut);
    const moisDus = moisEcoules(depuis, maintenant);
    if (moisDus <= 0) continue;

    const tauxMensuel = plan.tauxRendement / 100 / 12;
    for (let i = 0; i < moisDus; i++) {
      plan.solde = Math.round(plan.solde * (1 + tauxMensuel));
    }

    const nouvelleReference = new Date(depuis);
    nouvelleReference.setMonth(nouvelleReference.getMonth() + moisDus);
    plan.derniereMiseAJourInterets = nouvelleReference.toISOString();

    majHistorique(plan);
    modifie = true;
  }

  if (modifie) await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));
  return epargnes;
}

export async function obtenirEpargnes(): Promise<PlanEpargne[]> {
  return appliquerInteretsDus();
}

export async function creerEpargne(
  type: PlanEpargne['type'],
  options?: { dureeMois?: number; objectif?: number }
): Promise<PlanEpargne> {
  const taux = type === 'À Terme' ? 8 : 5;
  const maintenant = new Date();

  let dateEcheance: string | undefined;
  if (type === 'À Terme') {
    const duree = options?.dureeMois && options.dureeMois > 0 ? options.dureeMois : 12;
    const echeance = new Date(maintenant);
    echeance.setMonth(echeance.getMonth() + duree);
    dateEcheance = echeance.toISOString();
  }

  const plan: PlanEpargne = {
    id: `epg-${Date.now()}`,
    type,
    solde: 0,
    objectif: options?.objectif ?? undefined,
    tauxRendement: taux,
    dateDebut: maintenant.toISOString(),
    dateEcheance,
    derniereMiseAJourInterets: maintenant.toISOString(),
    historique: [{ mois: 'Début', montant: 0 }],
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
  majHistorique(epargnes[idx]);

  await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));
  await ajouterNotifEpargne('dépôt', params.montant, epargnes[idx].type);
  return { succes: true };
}

// Retrait épargne : débite le plan, puis crédite le compte courant destination.
// Un plan "À Terme" est bloqué avant son échéance choisie à l'ouverture.
export async function effectuerRetraitEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  await new Promise(r => setTimeout(r, 600));
  const epargnes = await obtenirEpargnes();
  const idx = epargnes.findIndex(e => e.id === params.epargneId);
  if (idx === -1) throw new Error('Plan d\'épargne introuvable');

  const plan = epargnes[idx];
  if (plan.type === 'À Terme' && plan.dateEcheance && new Date() < new Date(plan.dateEcheance)) {
    const dateFr = new Date(plan.dateEcheance).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    throw new Error(`Cette épargne à terme est bloquée jusqu'au ${dateFr}. Retrait impossible avant cette date.`);
  }
  if (plan.solde < params.montant) throw new Error('Solde épargne insuffisant');

  plan.solde -= params.montant;
  majHistorique(plan);

  await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));

  // Crédit du compte destination
  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Retrait épargne ${plan.type}`,
    montant: params.montant,
    sens: 'entrant',
  });

  await ajouterNotifEpargne('retrait', params.montant, plan.type);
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
