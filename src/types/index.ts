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
  type: 'Classique' | 'À Terme' | 'Tontine';
  solde: number;
  objectif?: number;
  tauxRendement: number;
  dateDebut: string;
  dateEcheance?: string;
  historique: { mois: string; montant: number }[];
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
