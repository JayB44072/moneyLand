import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlanEpargne } from '../types';
import { cotisationsApi } from './api/endpoints';
import { clientIdCourant } from './api/session';
import { enregistrerMouvementCompte } from './serviceComptes';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_epargnes';

// ─── Lecture ──────────────────────────────────────────────────

export async function obtenirEpargnes(): Promise<PlanEpargne[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await cotisationsApi.mesEpargnes(clientId);
    if (res.succes) {
      const plans = (res.donnees as PlanEpargne[]);
      await AsyncStorage.setItem(CLE, JSON.stringify(plans));
      return plans;
    }
  }
  const json = await AsyncStorage.getItem(CLE);
  return json ? (JSON.parse(json) as PlanEpargne[]) : [];
}

// ─── Création ─────────────────────────────────────────────────

export async function creerEpargne(
  type: PlanEpargne['type'],
  options?: { dureeMois?: number; objectif?: number },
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

  const existants = await obtenirEpargnes();
  if (existants.some(e => e.type === type)) {
    throw new Error(`Vous avez déjà un plan d'épargne ${type}.`);
  }

  const plan: PlanEpargne = {
    id: `epg-${Date.now()}`,
    type,
    solde: 0,
    objectif: options?.objectif,
    tauxRendement: taux,
    dateDebut: maintenant.toISOString(),
    dateEcheance,
    derniereMiseAJourInterets: maintenant.toISOString(),
    historique: [{ mois: 'Début', montant: 0 }],
  };

  await AsyncStorage.setItem(CLE, JSON.stringify([...existants, plan]));
  return plan;
}

// ─── Dépôt ────────────────────────────────────────────────────

export async function effectuerDepotEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  const epargnes = await obtenirEpargnes();
  const idx = epargnes.findIndex(e => e.id === params.epargneId);
  if (idx === -1) throw new Error("Plan d'épargne introuvable");

  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Dépôt épargne ${epargnes[idx].type}`,
    montant: params.montant,
    sens: 'sortant',
  });

  epargnes[idx].solde += params.montant;
  epargnes[idx].historique.push({
    mois: new Date().toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
    montant: epargnes[idx].solde,
  });

  await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));
  await envoyerNotifLocale({
    titre: 'Épargne alimentée ✅',
    message: `+${params.montant.toLocaleString('fr-FR')} FCFA — Épargne ${epargnes[idx].type}`,
    canal: 'transactions',
  });
  return { succes: true };
}

// ─── Retrait ──────────────────────────────────────────────────

export async function effectuerRetraitEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  const epargnes = await obtenirEpargnes();
  const idx = epargnes.findIndex(e => e.id === params.epargneId);
  if (idx === -1) throw new Error("Plan d'épargne introuvable");

  const plan = epargnes[idx];
  if (plan.type === 'À Terme' && plan.dateEcheance && new Date() < new Date(plan.dateEcheance)) {
    const dateFr = new Date(plan.dateEcheance).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
    throw new Error(`Cette épargne à terme est bloquée jusqu'au ${dateFr}.`);
  }
  if (plan.solde < params.montant) throw new Error('Solde épargne insuffisant');

  plan.solde -= params.montant;
  plan.historique.push({
    mois: new Date().toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
    montant: plan.solde,
  });
  await AsyncStorage.setItem(CLE, JSON.stringify(epargnes));

  await enregistrerMouvementCompte({
    compteId: params.compteId,
    libelle: `Retrait épargne ${plan.type}`,
    montant: params.montant,
    sens: 'entrant',
  });

  await envoyerNotifLocale({
    titre: 'Retrait épargne effectué',
    message: `-${params.montant.toLocaleString('fr-FR')} FCFA — Épargne ${plan.type}`,
    canal: 'transactions',
  });
  return { succes: true };
}
