import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Credit, TypeCredit } from '../types';
import { creditsApi, type CreditApi } from './api/endpoints';
import { clientIdCourant } from './api/session';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_credits';

export const TYPES_CREDITS: TypeCredit[] = [
  'Scolaire', 'Agropastoral', 'Commercial', 'Moto-taxi', 'Immobilier', 'Divers',
];

export const TAUX_PAR_TYPE: Record<TypeCredit, number> = {
  'Scolaire':       8,
  'Immobilier':     9,
  'Agropastoral':   10,
  'Bayam-sellam':   12,
  'Moto-taxi':      12,
  'Équipement':     14,
  'Commercial':     15,
  'Divers':         18,
};

export function calculerMensualite(montant: number, tauxAnnuel: number, dureesMois: number): number {
  if (dureesMois <= 0) return montant;
  const tauxMensuel = tauxAnnuel / 100 / 12;
  if (tauxMensuel === 0) return Math.round(montant / dureesMois);
  return Math.round(montant * tauxMensuel / (1 - Math.pow(1 + tauxMensuel, -dureesMois)));
}

export function totalDu(credit: Credit): number {
  return credit.mensualite * credit.dureesMois;
}

function fromCreditApi(api: CreditApi): Credit {
  return {
    id: api.id,
    type: (api.typeCredit as TypeCredit) ?? 'Divers',
    montant: api.montant,
    montantRembourse: api.montantRembourse,
    tauxInteret: api.tauxInteret,
    dureesMois: api.dureeMois,
    dateDebut: api.dateDebut,
    dateFin: api.dateFin,
    statut: api.statut as Credit['statut'],
    mensualite: api.mensualite,
    compteDestination: api.compteDestinationId,
  };
}

export async function obtenirCredits(): Promise<Credit[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await creditsApi.mesCredits(clientId);
    if (res.succes) {
      const credits = res.donnees.map(fromCreditApi);
      await AsyncStorage.setItem(CLE, JSON.stringify(credits));
      return credits;
    }
  }
  const json = await AsyncStorage.getItem(CLE);
  return json ? (JSON.parse(json) as Credit[]) : [];
}

export async function demanderCredit(params: {
  type: TypeCredit;
  montant: number;
  dureesMois: number;
  motif: string;
  compteId?: string;
}): Promise<{ succes: boolean; reference: string }> {
  if (params.montant <= 0) throw new Error('Montant invalide');
  if (params.dureesMois < 1) throw new Error('La durée minimum est de 1 mois');

  // Simulation avant soumission pour afficher à l'utilisateur
  const simRes = await creditsApi.simuler(params.type, params.montant, params.dureesMois);

  const res = await creditsApi.deposerDemande({
    typeCredit: params.type,
    montant: params.montant,
    dureeMois: params.dureesMois,
    motif: params.motif,
    compteDestinationId: params.compteId,
  });

  void simRes;

  if (!res.succes) throw new Error(res.erreur);

  await envoyerNotifLocale({
    titre: 'Demande de crédit soumise',
    message: `Crédit ${params.type} — ${params.montant.toLocaleString('fr-FR')} FCFA en cours d'examen`,
    canal: 'general',
  });

  return { succes: true, reference: (res.donnees as { reference: string }).reference };
}

// Les crédits ne s'approuvent plus en local — c'est le comité qui valide côté serveur.
export async function traiterCreditsEnAttente(): Promise<boolean> {
  return false;
}

export async function rembourserMensualite(creditId: string, compteId: string): Promise<Credit> {
  const credits = await obtenirCredits();
  const credit = credits.find(c => c.id === creditId);
  if (!credit) throw new Error('Crédit introuvable');

  const res = await creditsApi.rembourserMensualite(creditId, compteId);
  if (!res.succes) throw new Error(res.erreur);

  await envoyerNotifLocale({
    titre: 'Mensualité payée',
    message: `-${credit.mensualite.toLocaleString('fr-FR')} FCFA — Crédit ${credit.type}`,
    canal: 'transactions',
  });

  return fromCreditApi(res.donnees as CreditApi);
}
