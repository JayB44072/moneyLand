import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ContributionFonds, DemandeAide, MethodePaiement, MotifDemande } from '../types';
import { enregistrerMouvementCompte } from './serviceComptes';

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
  const json = await AsyncStorage.getItem(CLE_SOLDE);
  return json ? JSON.parse(json) : 0;
}

async function majSoldeFonds(delta: number): Promise<void> {
  const actuel = await obtenirSoldeFonds();
  await AsyncStorage.setItem(CLE_SOLDE, JSON.stringify(actuel + delta));
}

/* ── Contributions ──────────────────────────────────────────── */

export async function obtenirContributions(): Promise<ContributionFonds[]> {
  const json = await AsyncStorage.getItem(CLE_CONTRIBUTIONS);
  return json ? JSON.parse(json) : [];
}

export async function contribuerAuFonds(
  montant: number,
  methode: MethodePaiement,
  compteId: string,
  message?: string,
): Promise<ContributionFonds> {
  if (montant <= 0) throw new Error('Montant invalide');
  if (!compteId) throw new Error('Sélectionnez un compte à débiter');

  // Débit réel du compte du contributeur (échoue si solde insuffisant)
  await enregistrerMouvementCompte({
    compteId,
    libelle: 'Contribution au fonds de solidarité',
    montant,
    sens: 'sortant',
  });

  const contributions = await obtenirContributions();
  const nouvelle: ContributionFonds = {
    id: `cf-${Date.now()}`,
    montant,
    methode,
    message,
    date: new Date().toISOString(),
  };
  await AsyncStorage.setItem(CLE_CONTRIBUTIONS, JSON.stringify([nouvelle, ...contributions]));
  await majSoldeFonds(montant);
  return nouvelle;
}

export function totalContributions(contributions: ContributionFonds[]): number {
  return contributions.reduce((s, c) => s + c.montant, 0);
}

/* ── Demandes d'aide ────────────────────────────────────────── */

export async function obtenirDemandes(): Promise<DemandeAide[]> {
  const json = await AsyncStorage.getItem(CLE_DEMANDES);
  return json ? JSON.parse(json) : [];
}

export async function soumettreDemandeAide(
  motif: MotifDemande,
  montantDemande: number,
  description: string,
  compteId: string,
  piecesJustificatives: string[] = [],
): Promise<DemandeAide> {
  if (montantDemande <= 0) throw new Error('Montant invalide');
  if (!compteId) throw new Error('Sélectionnez un compte pour recevoir l\'aide');

  const plafond = PLAFOND_MOTIF[motif];
  if (montantDemande > plafond) {
    throw new Error(`Le plafond pour « ${motif} » est de ${plafond.toLocaleString('fr-FR')} FCFA.`);
  }

  // L'aide accordée crédite réellement le compte choisi
  const montantAccorde = montantDemande;
  await enregistrerMouvementCompte({
    compteId,
    libelle: `Aide solidarité — ${motif}`,
    montant: montantAccorde,
    sens: 'entrant',
  });
  await majSoldeFonds(-montantAccorde);

  const demandes = await obtenirDemandes();
  const ref = `DMO-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 900) + 100).padStart(3, '0')}`;
  const nouvelle: DemandeAide = {
    id: `da-${Date.now()}`,
    reference: ref,
    motif,
    montantDemande,
    description,
    date: new Date().toISOString(),
    statut: 'accepte',
    piecesJustificatives,
    montantAccorde,
    compteDestination: compteId,
  };
  await AsyncStorage.setItem(CLE_DEMANDES, JSON.stringify([nouvelle, ...demandes]));
  return nouvelle;
}

export function totalAidesAccordees(demandes: DemandeAide[]): number {
  return demandes
    .filter(d => d.statut === 'accepte')
    .reduce((s, d) => s + (d.montantAccorde ?? d.montantDemande), 0);
}
