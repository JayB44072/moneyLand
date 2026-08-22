import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ContributionFonds, DemandeAide, MethodePaiement, MotifDemande } from '../types';
import { cotisationsApi, transactionsApi } from './api/endpoints';
import { clientIdCourant } from './api/session';

// Caches locaux : servis uniquement quand le réseau est absent.
const CLE_CONTRIBUTIONS = '@ml_fonds_contributions';
const CLE_DEMANDES      = '@ml_fonds_demandes';
const CLE_SOLDE         = '@ml_fonds_solde';

// Plafond du montant accordé par motif de demande
export const PLAFOND_MOTIF: Record<MotifDemande, number> = {
  'Hospitalisation':  200_000,
  'Incendie':         300_000,
  'Décès':            250_000,
  'Épargne scolaire': 100_000,
  'Autre':            75_000,
};

/* ── Solde du fonds ─────────────────────────────────────────── */

export async function obtenirSoldeFonds(): Promise<number> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await cotisationsApi.situationFonds(clientId);
    if (res.succes) {
      const situation = res.donnees as { totalContribue?: number };
      const solde = Number(situation.totalContribue ?? 0);
      await AsyncStorage.setItem(CLE_SOLDE, JSON.stringify(solde));
      return solde;
    }
  }
  const json = await AsyncStorage.getItem(CLE_SOLDE);
  return json ? JSON.parse(json) : 0;
}

/* ── Contributions ──────────────────────────────────────────── */

interface ContributionApi {
  id: string;
  montant: string | number;
  type: string;
  createdAt: string;
}

export async function obtenirContributions(): Promise<ContributionFonds[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await cotisationsApi.mesContributionsFonds(clientId);
    if (res.succes) {
      const liste: ContributionFonds[] = (res.donnees as ContributionApi[]).map(c => ({
        id: c.id,
        montant: Number(c.montant),
        methode: 'compte' as MethodePaiement,
        date: c.createdAt,
      }));
      await AsyncStorage.setItem(CLE_CONTRIBUTIONS, JSON.stringify(liste));
      return liste;
    }
  }
  const json = await AsyncStorage.getItem(CLE_CONTRIBUTIONS);
  return json ? JSON.parse(json) : [];
}

export async function contribuerAuFonds(
  montant: number,
  _methode: MethodePaiement,
  compteId: string,
  _message?: string,
): Promise<ContributionFonds> {
  if (montant <= 0) throw new Error('Montant invalide');
  if (!compteId) throw new Error('Sélectionnez un compte à débiter');

  const clientId = await clientIdCourant();
  if (!clientId) throw new Error('Session expirée, reconnectez-vous');

  // Le compte est débité avant la contribution : une mise en file (horsLigne)
  // n'est pas un échec confirmé, donc on refuse l'enchaînement plutôt que de
  // créditer le fonds avant que l'argent ait réellement quitté le compte.
  const debit = await transactionsApi.retrait({
    compteId, montant, description: 'Contribution au fonds de solidarité',
  });
  if (!debit.succes) {
    throw new Error(debit.horsLigne
      ? 'Pas de connexion : réessayez la contribution quand le réseau sera revenu.'
      : debit.erreur);
  }

  const res = await cotisationsApi.contribuerFonds({ clientId, compteId, montant });
  if (!res.succes) {
    if (res.horsLigne) {
      throw new Error(
        'Pas de connexion : votre contribution est en file d\'attente et partira au retour du réseau.',
      );
    }
    // Échec confirmé après un débit confirmé : restituer le compte.
    await transactionsApi.depot({
      compteId, montant, description: 'Annulation — contribution fonds échouée',
    });
    throw new Error(res.erreur);
  }

  const c = res.donnees as ContributionApi;
  return {
    id: c.id,
    montant: Number(c.montant),
    methode: 'compte' as MethodePaiement,
    date: c.createdAt,
  };
}

export function totalContributions(contributions: ContributionFonds[]): number {
  return contributions.reduce((s, c) => s + c.montant, 0);
}

/* ── Demandes d'aide ────────────────────────────────────────── */

interface DemandeApi {
  id: string;
  motif: string;
  montantDemande: string | number;
  montantAccorde: string | number | null;
  statut: 'soumise' | 'approuvee' | 'refusee' | 'versee';
  motifRefus: string | null;
  createdAt: string;
}

function versDemande(d: DemandeApi): DemandeAide {
  const statuts: Record<DemandeApi['statut'], DemandeAide['statut']> = {
    soumise: 'en_attente',
    approuvee: 'accepte',
    versee: 'accepte',
    refusee: 'refuse',
  };
  return {
    id: d.id,
    reference: d.id.slice(0, 8).toUpperCase(),
    motif: (d.motif.split(' — ')[0] || 'Autre') as MotifDemande,
    montantDemande: Number(d.montantDemande),
    description: d.motif,
    date: d.createdAt,
    statut: statuts[d.statut],
    piecesJustificatives: [],
    montantAccorde: d.montantAccorde != null ? Number(d.montantAccorde) : undefined,
    compteDestination: '',
  };
}

export async function obtenirDemandes(): Promise<DemandeAide[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await cotisationsApi.mesDemandesFonds(clientId);
    if (res.succes) {
      const liste = (res.donnees as DemandeApi[]).map(versDemande);
      await AsyncStorage.setItem(CLE_DEMANDES, JSON.stringify(liste));
      return liste;
    }
  }
  const json = await AsyncStorage.getItem(CLE_DEMANDES);
  return json ? JSON.parse(json) : [];
}

/**
 * Soumet une demande d'aide au fonds de solidarité.
 *
 * La demande part en statut « en attente » : c'est le personnel de l'agence
 * qui l'approuve et déclenche le versement — jamais l'application.
 */
export async function soumettreDemandeAide(
  motif: MotifDemande,
  montantDemande: number,
  description: string,
  compteId: string,
  _piecesJustificatives: string[] = [],
): Promise<DemandeAide> {
  if (montantDemande <= 0) throw new Error('Montant invalide');
  if (!compteId) throw new Error('Sélectionnez un compte pour recevoir l\'aide');

  const plafond = PLAFOND_MOTIF[motif];
  if (montantDemande > plafond) {
    throw new Error(`Le plafond pour « ${motif} » est de ${plafond.toLocaleString('fr-FR')} FCFA.`);
  }

  const clientId = await clientIdCourant();
  if (!clientId) throw new Error('Session expirée, reconnectez-vous');

  const res = await cotisationsApi.demanderFonds({
    clientId,
    motif: description ? `${motif} — ${description}` : motif,
    montantDemande,
  });
  if (!res.succes) {
    throw new Error(res.horsLigne
      ? 'Pas de connexion : réessayez quand le réseau sera revenu.'
      : res.erreur);
  }
  return versDemande(res.donnees as DemandeApi);
}

export function totalAidesAccordees(demandes: DemandeAide[]): number {
  return demandes
    .filter(d => d.statut === 'accepte')
    .reduce((s, d) => s + (d.montantAccorde ?? d.montantDemande), 0);
}
