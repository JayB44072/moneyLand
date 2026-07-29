export interface Utilisateur {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  email?: string;
  numeroMembre: string;
  typeCompte: 'Usager' | 'Membre' | 'Entreprise' | 'Association';
  dateNaissance?: string;
  soldeTotal: number;
  avatar?: string;
  localisation?: string;
}

export interface Compte {
  id: string;
  type: string;
  numero: string;
  solde: number;
  devise: string;
  actif: boolean;
}

export interface Transaction {
  id: string;
  libelle: string;
  montant: number;
  sens: 'entrant' | 'sortant';
  date: string;
  compteId: string;
  statut: 'effectue' | 'en_attente' | 'echoue';
  reference?: string;
}

export interface Credit {
  id: string;
  type: TypeCredit;
  montant: number;
  montantRembourse: number;
  tauxInteret: number;
  dureesMois: number;
  dateDebut: string;
  dateFin: string;
  statut: 'actif' | 'rembourse' | 'en_retard' | 'en_attente';
  mensualite: number;
  compteDestination?: string;
}

export type TypeCredit =
  | 'Scolaire'
  | 'Agropastoral'
  | 'Commercial'
  | 'Moto-taxi'
  | 'Immobilier'
  | 'Divers';

export interface Assurance {
  id: string;
  type: TypeAssurance;
  numeroPolice: string;
  montantCouverture: number;
  primeMensuelle: number;
  dateDebut: string;
  dateFin: string;
  statut: 'active' | 'expiree' | 'suspendue';
}

export type TypeAssurance =
  | 'Automobile'
  | 'Transport'
  | 'Maladie'
  | 'Vie'
  | 'Retraite'
  | 'Incendie'
  | 'Héritage'
  | 'Voyage'
  | 'Décès'
  | 'Responsabilité Civile'
  | 'Accident Individuel';

export interface PlanEpargne {
  id: string;
  type: 'Classique' | 'À Terme';
  solde: number;
  objectif?: number;
  tauxRendement: number;
  dateDebut: string;
  dateEcheance?: string;
  derniereMiseAJourInterets?: string;
  historique: { mois: string; montant: number }[];
}

/* ── Tontine ─────────────────────────────────────────────────
   Groupe réel à plusieurs membres, cotisations et pot tournant.
   Seuls les mouvements du membre "Vous" débitent/créditent un
   vrai compte Moneyland — les autres membres sont un suivi manuel
   (pas de backend pour vérifier leurs paiements réels). ──────── */

export interface MembreTontine {
  id: string;
  nom: string;
  telephone?: string;
  estMoi?: boolean;
}

export interface TourTontine {
  numero: number;
  beneficiaireId: string;
  membresPayes: string[];
  dateDebut: string;
  dateVersement?: string;
}

export interface GroupeTontine {
  id: string;
  nom: string;
  montantCotisation: number;
  frequence: 'Hebdomadaire' | 'Mensuelle';
  membres: MembreTontine[];
  tours: TourTontine[];
  compteId: string;
  dateCreation: string;
  termine: boolean;
}

/* ── Collectes Journalières ──────────────────────────────────── */

export type MethodePaiement = 'Espèces' | 'Mobile Money' | 'Virement';

export interface Collecte {
  id: string;
  montant: number;
  methode: MethodePaiement;
  contributeur?: string;
  note?: string;
  date: string;
  reference: string;
}

export interface ObjectifCollecte {
  id: string;
  label: string;
  montantCible: number;
  montantActuel: number;
  dateEcheance?: string;
}

export interface ParametresCollectes {
  objectifJournalier: number;
  methodeDefaut: MethodePaiement;
  rappelActif: boolean;
  notifActif: boolean;
  heureRappel: string;
  joursRappel: string[];
}

/* ── Parts Sociales ──────────────────────────────────────────── */

export interface SouscriptionPart {
  id: string;
  reference: string;
  nombreParts: number;
  valeurUnitaire: number;
  montantTotal: number;
  methode: MethodePaiement;
  date: string;
  statut: 'valide' | 'en_attente' | 'annule';
}

export interface DividendePart {
  id: string;
  periode: string;
  nombreParts: number;
  tauxDividende: number;
  montant: number;
  methode: MethodePaiement;
  date: string;
  statut: 'verse' | 'en_attente';
}

/* ── Fonds de Solidarité ─────────────────────────────────────── */

export interface ContributionFonds {
  id: string;
  montant: number;
  methode: MethodePaiement;
  message?: string;
  date: string;
}

export type MotifDemande = 'Hospitalisation' | 'Incendie' | 'Décès' | 'Épargne scolaire' | 'Autre';

export interface DemandeAide {
  id: string;
  reference: string;
  motif: MotifDemande;
  montantDemande: number;
  description: string;
  date: string;
  statut: 'en_attente' | 'accepte' | 'refuse';
  piecesJustificatives: string[];
  montantAccorde?: number;
  compteDestination?: string;
}

export interface Agence {
  nom: string;
  telephone: string;
  adresse?: string;
}

export interface DonneesInscription {
  prenom: string;
  nom: string;
  dateNaissance: string;
  telephone: string;
  email: string;
  motDePasse: string;
  typeCompte: 'Usager' | 'Membre' | 'Entreprise' | 'Association';
}
