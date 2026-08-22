export interface Utilisateur {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  email?: string;
  /** Identifiant attribué par MyMOFI à l'inscription. */
  numeroSocietaire: string;
  /** Numéro d'Identifiant Unique de l'administration fiscale, saisi par le client. */
  niu?: string;
  /** Parts sociales acquises, en FCFA. */
  partsSociales?: number;
  /**
   * Usager : a ouvert un compte. Membre : a complété sa part sociale à
   * 14 000 FCFA, ce qui ouvre les dividendes et la participation à la gestion.
   * Calculée par le serveur.
   */
  qualite?: 'usager' | 'membre';
  typeCompte: 'Usager' | 'Membre' | 'Entreprise' | 'Association';
  dateNaissance?: string;
  soldeTotal: number;
  avatar?: string;
  /**
   * Ville détectée par GPS, réécrite à chaque ouverture du profil. À ne pas
   * confondre avec agenceCode : un client de l'agence de Bansoa peut très bien
   * ouvrir l'application depuis Douala.
   */
  localisation?: string;
  /** Date réelle de création du compte client, renvoyée par le backend. */
  createdAt?: string;
  /** Agence de rattachement, décidée à l'inscription et stable. */
  agenceCode?: string;

  /** Faux quand l'agence a désactivé le compte du sociétaire. */
  actif?: boolean;
  /**
   * Restriction posée par l'agence : consultation permise, opérations
   * gelées. Le serveur refuse déjà les écritures ; ce drapeau permet de le
   * dire avant la saisie plutôt qu'après.
   */
  enLectureSeule?: boolean;
  motifRestriction?: string | null;
}

/**
 * Cycle de vie d'un compte, tel que le serveur le décide.
 *
 * en_attente     — au guichet, la guichetière vérifie les pièces
 * transmis_chef  — vérifié, chez le chef d'agence pour décision
 * actif          — ouvert, utilisable
 * refuse         — dossier rejeté
 * suspendu/ferme — accès coupé
 */
export type StatutCompte =
  | 'en_attente' | 'transmis_chef' | 'en_attente_paiement'
  | 'actif' | 'refuse' | 'expire' | 'suspendu' | 'ferme';

export interface Compte {
  id: string;
  type: string;
  numero: string;
  solde: number;
  devise: string;
  actif: boolean;
  /**
   * Statut complet. `actif` n'en est qu'un raccourci : réduire un dossier en
   * attente à « inactif » laisserait croire au client que son compte a été
   * fermé, alors qu'il est simplement en cours d'examen.
   */
  statut: StatutCompte;
  /** Modalités d'adhésion à régler, une fois le dossier approuvé. */
  montantAPayer: number;
  /** Échéance du règlement ; null hors de la fenêtre de paiement. */
  paiementAvant: string | null;
  /** Renseigné en cas de refus, pour que le client sache pourquoi. */
  motifRefus: string | null;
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

  /**
   * Contexte de l'opération, restitué au sociétaire.
   *
   * Un historique qui n'affiche que « Dépôt » et un montant n'aide personne à
   * retrouver une opération : il faut savoir depuis quel numéro Mobile Money
   * elle a été faite, ou vers quel compte l'argent est parti.
   */
  type?: 'depot' | 'retrait' | 'transfert_envoi' | 'transfert_reception' | string;
  canal?: 'guichet' | 'mobile_money' | 'virement' | string;
  operateurMobile?: string;
  telephoneMobile?: string;
  referenceExterne?: string;
  /** Compte crédité lors d'un transfert. */
  compteDestinationId?: string;
  soldeApres?: number;
  frais?: number;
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
  | 'Bayam-sellam'
  | 'Moto-taxi'
  | 'Équipement'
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
   vrai compte MyMOFI — les autres membres sont un suivi manuel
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

// L'agence est décrite dans constants/organisation.ts — source de vérité unique
// partagée avec l'application desktop du personnel.
export type { Agence, StatutAgence, TypeSite, RolePersonnel } from '../constants/organisation';

export interface DonneesInscription {
  prenom: string;
  nom: string;
  dateNaissance: string;
  telephone: string;
  /** Facultatif : un client peut s'inscrire sans adresse email. */
  email: string;
  /** Code PIN à 6 chiffres — c'est lui qui sert à se connecter. */
  motDePasse: string;
  typeCompte: 'Usager' | 'Membre' | 'Entreprise' | 'Association';
  /** Agence MyMOFI de rattachement, choisie à l'inscription. */
  agenceCode: string;
}
