/**
 * Source de vérité de l'organisation MoneyLand Finance.
 *
 * Ce fichier est partagé conceptuellement avec l'application desktop du personnel :
 * toute évolution du réseau (nouvelle agence, changement de seuil, nouveau rôle)
 * se fait ICI et nulle part ailleurs, afin que mobile et desktop restent alignés.
 */

// ─── Identité ────────────────────────────────────────────────────────────────

/** Nom de l'application mobile destinée aux clients. */
export const APP_NOM = 'MyMOFI';

/** Raison sociale de l'établissement de microfinance. */
export const INSTITUTION_NOM = 'MoneyLand Finances';

/** Slogan officiel figurant sur la documentation commerciale. */
export const INSTITUTION_SLOGAN = 'Votre partenaire financier';

/** Boîte de réception institutionnelle (2ᵉ destination de toute opération). */
export const EMAIL_ENTREPRISE = 'moneyland@gmail.com';
export const SITE_WEB = 'www.moneylandfinances.com';

/** Numéros du siège figurant sur la plaquette commerciale. */
export const TELEPHONES_SIEGE = ['+237 677 71 69 18', '+237 667 49 43 21'];

// ─── Réseau d'agences ────────────────────────────────────────────────────────

export type StatutAgence = 'ouverte' | 'en_ouverture';
export type TypeSite = 'siege' | 'agence';

export interface Agence {
  /** Identifiant stable — utilisé comme clé de rattachement côté serveur. */
  code: string;
  nom: string;
  ville: string;
  /** Précision d'adresse quand elle existe (quartier, immeuble). */
  lieu?: string;
  telephone: string;
  /** Deuxième ligne, quand l'agence en dispose. */
  telephoneSecondaire?: string;
  type: TypeSite;
  statut: StatutAgence;
  latitude: number;
  longitude: number;
}

export const AGENCES: Agence[] = [
  {
    code: 'DLA',
    nom: 'Agence Douala',
    ville: 'Douala',
    lieu: 'Immeuble Sky Hotel',
    telephone: '+237 672 71 69 18',
    telephoneSecondaire: '+237 667 49 43 21',
    type: 'siege',
    statut: 'ouverte',
    latitude: 4.0511,
    longitude: 9.7679,
  },
  {
    code: 'LOUM',
    nom: 'Agence Loum',
    ville: 'Loum',
    lieu: 'Carrefour Ngodi',
    telephone: '+237 681 13 30 24',
    type: 'agence',
    statut: 'ouverte',
    latitude: 4.7167,
    longitude: 9.7333,
  },
  {
    code: 'KRB',
    nom: 'Agence Kribi',
    ville: 'Kribi',
    lieu: 'Immeuble Atlantic Hotel',
    telephone: '+237 691 66 79 87',
    type: 'agence',
    statut: 'ouverte',
    latitude: 2.9391,
    longitude: 9.9072,
  },
  {
    code: 'BSA',
    nom: 'Agence Bansoa',
    ville: 'Bansoa',
    lieu: 'Chefferie, Marché',
    telephone: '+237 672 39 59 29',
    type: 'agence',
    statut: 'ouverte',
    latitude: 5.4167,
    longitude: 10.3833,
  },
  {
    code: 'PKM',
    nom: 'Agence Penka-Michel',
    ville: 'Penka-Michel',
    lieu: 'Centre Urbain',
    telephone: '+237 670 65 70 49',
    telephoneSecondaire: '+237 658 97 57 15',
    type: 'agence',
    statut: 'ouverte',
    latitude: 5.3667,
    longitude: 10.0167,
  },
  {
    code: 'BLS',
    nom: 'Agence Balessing',
    ville: 'Balessing',
    lieu: 'Carrefour',
    telephone: '+237 656 23 12 12',
    type: 'agence',
    statut: 'ouverte',
    latitude: 5.5000,
    longitude: 10.2000,
  },
];

/** Agences réellement opérationnelles — les seules ouvrables au public. */
export const AGENCES_OUVERTES = AGENCES.filter(a => a.statut === 'ouverte');

// ─── Nous joindre ────────────────────────────────────────────────────────────

/** Coordonnées du réseau, reprises de la plaquette commerciale officielle. */
export const CONTACT = {
  telephones: ['+237 677 71 69 18', '+237 667 49 43 21', '+237 658 97 57 15'],
  email: 'c.moneyland@gmail.com',
  facebook: 'Moneyland finances',
  siteWeb: 'www.moneylandfinances.com',
  slogan: 'Votre partenaire financier',
  devise: 'Riches et heureux ensemble, c’est possible !',
} as const;

/** Partenaires affichés sur la plaquette. */
export const PARTENAIRES = [
  'Afriland First Bank',
  'CCA Bank',
  'BGFI Bank',
  'SCB Cameroun',
  'Sanlam Insurance',
  'Direct Money Transfer',
  'MTN Mobile Money',
  'Orange Money',
] as const;

/** Le siège : unique source de vérité du réseau (BDD centrale). */
export const SIEGE = AGENCES.find(a => a.type === 'siege')!;

export function agenceParCode(code: string): Agence | undefined {
  return AGENCES.find(a => a.code === code);
}

export function libelleAgence(a: Agence): string {
  return a.lieu ? `${a.nom} — ${a.lieu}` : a.nom;
}

// ─── Rôles du personnel ──────────────────────────────────────────────────────

/**
 * Rôles reconnus par le système. L'app mobile n'en utilise que 'client' et
 * 'agent_collecte', mais la liste complète vit ici pour que le desktop
 * (attribution des droits par la DG) parte exactement des mêmes clés.
 */
export type RolePersonnel =
  | 'direction_generale'
  | 'directeur_agence'
  | 'representant_directeur'
  | 'comite_credit_agence'
  | 'comite_credit_general'
  | 'guichetiere'
  | 'caissiere'
  | 'agent_collecte'
  | 'client';

export const LIBELLE_ROLE: Record<RolePersonnel, string> = {
  direction_generale: 'Direction Générale',
  directeur_agence: "Directeur / Chef d'agence",
  representant_directeur: 'Représentant du directeur',
  comite_credit_agence: "Comité de crédit d'agence",
  comite_credit_general: 'Comité de crédit général',
  guichetiere: 'Guichetière',
  caissiere: 'Caissière',
  agent_collecte: 'Agent de collecte',
  client: 'Client',
};

/** Rôles siégeant à Douala (portée réseau) plutôt qu'en agence. */
export const ROLES_SIEGE: RolePersonnel[] = ['direction_generale', 'comite_credit_general'];

// ─── Seuils de validation ────────────────────────────────────────────────────

/**
 * Au-delà de ce montant, un retrait doit être validé par la Direction Générale
 * avant exécution (cf. dossier d'architecture, § droits et rôles).
 */
export const SEUIL_RETRAIT_VALIDATION_DG = 500_000;

/**
 * Au-delà de ce montant, une demande de crédit quitte le comité d'agence
 * et remonte au comité de crédit général (DG + Conseil d'Administration).
 */
export const SEUIL_CREDIT_COMITE_GENERAL = 1_000_000;

export function retraitNecessiteValidationDG(montant: number): boolean {
  return montant > SEUIL_RETRAIT_VALIDATION_DG;
}

// ─── Conditions d'adhésion (plaquette commerciale officielle) ────────────────

/** Codes produits officiels MoneyLand Finances. */
export type CodeProduitCompte = 'EAV' | 'EAT' | 'EAP' | 'CC' | 'CS' | 'CA' | 'CE';

export interface ConditionsAdhesion {
  code: CodeProduitCompte;
  libelle: string;
  /** Total à verser à l'ouverture, tel qu'annoncé au client. */
  montantTotal: number;
  fraisAdhesion: number;
  partSocialeMin: number;
  fondsSolidarite: number;
  /** Solde minimum à laisser en permanence sur le compte. */
  minimumEnCompte: number;
}

export const CONDITIONS_ADHESION: Record<CodeProduitCompte, ConditionsAdhesion> = {
  EAV: {
    code: 'EAV',
    libelle: "Compte d'épargne classique",
    montantTotal: 3_900,
    fraisAdhesion: 2_500,
    partSocialeMin: 1_000,
    fondsSolidarite: 400,
    minimumEnCompte: 5_000,
  },
  EAT: {
    code: 'EAT',
    libelle: "Compte d'épargne à terme",
    montantTotal: 3_900,
    fraisAdhesion: 2_500,
    partSocialeMin: 1_000,
    fondsSolidarite: 400,
    minimumEnCompte: 5_000,
  },
  EAP: {
    code: 'EAP',
    libelle: "Compte d'épargne à périodicité / tontine",
    montantTotal: 3_900,
    fraisAdhesion: 2_500,
    partSocialeMin: 1_000,
    fondsSolidarite: 400,
    minimumEnCompte: 5_000,
  },
  CC: {
    code: 'CC',
    libelle: 'Compte chèque',
    montantTotal: 3_900,
    fraisAdhesion: 2_500,
    partSocialeMin: 1_000,
    fondsSolidarite: 400,
    minimumEnCompte: 0,
  },
  CS: {
    code: 'CS',
    libelle: 'Compte salaire / virement salaire',
    montantTotal: 3_900,
    fraisAdhesion: 2_500,
    partSocialeMin: 1_000,
    fondsSolidarite: 400,
    minimumEnCompte: 0,
  },
  CA: {
    code: 'CA',
    libelle: 'Compte association / GIC',
    montantTotal: 19_000,
    fraisAdhesion: 5_000,
    partSocialeMin: 10_000,
    fondsSolidarite: 4_000,
    minimumEnCompte: 10_000,
  },
  CE: {
    code: 'CE',
    libelle: 'Compte entreprise',
    montantTotal: 19_000,
    fraisAdhesion: 5_000,
    partSocialeMin: 10_000,
    fondsSolidarite: 4_000,
    minimumEnCompte: 5_000,
  },
};

/**
 * Somme totale à apporter pour ouvrir le compte : frais d'adhésion, part
 * sociale et fonds de solidarité, plus le minimum qui doit rester en compte.
 *
 * C'est le montant annoncé sur la plaquette (8 900 FCFA pour une épargne) —
 * `montantTotal` seul ne couvre que les frais.
 */
export function montantOuverture(code: CodeProduitCompte): number {
  const c = CONDITIONS_ADHESION[code];
  return c.montantTotal + c.minimumEnCompte;
}

/** Produits classés du moins cher au plus cher à l'ouverture. */
export function produitsParCoutCroissant(): ConditionsAdhesion[] {
  return Object.values(CONDITIONS_ADHESION)
    .slice()
    .sort((a, b) => montantOuverture(a.code) - montantOuverture(b.code));
}

// ─── Usager et membre ────────────────────────────────────────────────────────

/**
 * Deux qualités distinctes, souvent confondues :
 *
 *   usager — a simplement ouvert un compte. Il a droit aux services de la
 *            microfinance classique (intérêts sur ses dépôts, crédits…).
 *   membre — usager qui a en plus acquis des parts sociales. Il touche les
 *            dividendes, accède aux avantages socio-économiques et participe
 *            à la gestion de sa microfinance.
 *
 * On devient membre en complétant sa part sociale à 14 000 FCFA, par
 * versements successifs de 1 000 FCFA.
 */
export type QualiteSocietaire = 'usager' | 'membre';

export const PART_SOCIALE_MEMBRE_COMPLETE = 14_000;
export const VERSEMENT_PART_SOCIALE = 1_000;

export function qualiteSocietaire(partsSocialesCumulees: number): QualiteSocietaire {
  return partsSocialesCumulees >= PART_SOCIALE_MEMBRE_COMPLETE ? 'membre' : 'usager';
}

export const LIBELLE_QUALITE: Record<QualiteSocietaire, string> = {
  usager: 'Usager',
  membre: 'Membre',
};

export type ComiteCompetent = 'comite_credit_agence' | 'comite_credit_general';

export function comiteCompetent(montant: number): ComiteCompetent {
  return montant > SEUIL_CREDIT_COMITE_GENERAL
    ? 'comite_credit_general'
    : 'comite_credit_agence';
}

// ─── Circuit de validation d'une opération ───────────────────────────────────

/**
 * Une opération est confirmée dès qu'elle est enregistrée dans au moins
 * 2 des 3 destinations : BDD locale de l'agence, BDD centrale du siège,
 * email de l'entreprise. Les envois se font EN PARALLÈLE, jamais en cascade.
 */
export const DESTINATIONS_OPERATION = ['bdd_locale', 'bdd_siege', 'email_entreprise'] as const;
export type DestinationOperation = (typeof DESTINATIONS_OPERATION)[number];

export const QUORUM_CONFIRMATION = 2;

export function operationConfirmee(destinationsOk: DestinationOperation[]): boolean {
  return new Set(destinationsOk).size >= QUORUM_CONFIRMATION;
}
