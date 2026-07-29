export type TypeEtapeDoc = 'scan' | 'texte' | 'localisation' | 'selfie';

export interface EtapeDoc {
  id: string;
  label: string;
  type: TypeEtapeDoc;
  icone: string;
  rectoVerso?: boolean;
  placeholder?: string;
}

export interface TypeCompte {
  id: string;
  code: string;
  label: string;
  desc: string;
  icone: string;
  couleur: string;
  couleurTexte: string;
  fraisAdhesion: number;
  soldeMin: number;
  fondsTrancheMin: number;
  etapes: EtapeDoc[];
}

const ETAPE_NUMERO_SOCIÉTAIRE: EtapeDoc = {
  id: 'numero_societaire',
  label: "Numéro d'identifiant unique",
  type: 'texte',
  icone: 'finger-print-outline',
  placeholder: 'Ex : ML-2024-001234',
};

const ETAPE_SELFIE: EtapeDoc = {
  id: 'selfie_verification',
  label: 'Selfie de vérification',
  type: 'selfie',
  icone: 'camera-outline',
};

export const TYPES_COMPTES: TypeCompte[] = [
  {
    id: 'epargne', code: 'EAV', label: 'Compte Épargne Classique',
    desc: 'Épargnez à votre rythme · Taux d\'intérêt 5% /an',
    icone: 'trending-up-outline', couleur: '#E8F5E9', couleurTexte: '#2E7D32',
    fraisAdhesion: 2500, soldeMin: 5000, fondsTrancheMin: 400,
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      { id: 'photo1', label: 'Photo d\'identité 4×4 — 1ère photo', type: 'scan', icone: 'image-outline' },
      { id: 'photo2', label: 'Photo d\'identité 4×4 — 2ème photo', type: 'scan', icone: 'image-outline' },
      { id: 'cni', label: 'CNI valide — recto & verso', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
      ETAPE_SELFIE,
      { id: 'localisation', label: 'Plan de localisation du domicile', type: 'localisation', icone: 'location-outline' },
    ],
  },
  {
    id: 'cheque', code: 'CC', label: 'Compte Chèque',
    desc: 'Transactions quotidiennes · Retrait libre',
    icone: 'card-outline', couleur: '#E3F2FD', couleurTexte: '#1565C0',
    fraisAdhesion: 2500, soldeMin: 5000, fondsTrancheMin: 400,
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      { id: 'photo1', label: 'Photo d\'identité 4×4 — 1ère photo', type: 'scan', icone: 'image-outline' },
      { id: 'photo2', label: 'Photo d\'identité 4×4 — 2ème photo', type: 'scan', icone: 'image-outline' },
      { id: 'cni', label: 'CNI valide — recto & verso', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
      ETAPE_SELFIE,
      { id: 'localisation', label: 'Plan de localisation de l\'activité ou du domicile', type: 'localisation', icone: 'location-outline' },
    ],
  },
  {
    id: 'association', code: 'CA', label: 'Compte Association / GIC',
    desc: 'Gestion financière collective · GIC, coopérative, ONG',
    icone: 'ribbon-outline', couleur: '#FCE4EC', couleurTexte: '#880E4F',
    fraisAdhesion: 5000, soldeMin: 29000, fondsTrancheMin: 4000,
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      { id: 'cni_signataires', label: 'CNI + photo 4×4 de chaque signataire', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
      ETAPE_SELFIE,
      { id: 'recepisse', label: 'Récépissé de déclaration (copie certifiée conforme)', type: 'scan', icone: 'document-outline' },
      { id: 'statuts', label: 'Statuts de l\'association (copie certifiée conforme)', type: 'scan', icone: 'document-text-outline' },
      { id: 'pv_election', label: 'PV d\'élection des membres du bureau (certifié conforme)', type: 'scan', icone: 'document-text-outline' },
      { id: 'pv_signataires', label: 'PV de l\'assemblée désignant les signataires (certifié conforme)', type: 'scan', icone: 'document-text-outline' },
    ],
  },
  {
    id: 'entreprise', code: 'CE', label: 'Compte Entreprise',
    desc: 'Solutions financières professionnelles',
    icone: 'business-outline', couleur: '#E0F2F1', couleurTexte: '#004D40',
    fraisAdhesion: 5000, soldeMin: 24000, fondsTrancheMin: 4000,
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      { id: 'cni_signataires', label: 'CNI + photo 4×4 de chaque signataire', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
      ETAPE_SELFIE,
      { id: 'contribuable', label: 'Carte de contribuable', type: 'scan', icone: 'card-outline' },
      { id: 'non_redevance', label: 'Attestation de Non Redevance en cours de validité', type: 'scan', icone: 'document-outline' },
      { id: 'registre', label: 'Registre de Commerce', type: 'scan', icone: 'book-outline' },
      { id: 'statuts_societe', label: 'Statuts de la société', type: 'scan', icone: 'document-text-outline' },
      { id: 'pouvoir_dirigeants', label: 'Pouvoir des dirigeants', type: 'scan', icone: 'document-text-outline' },
      { id: 'localisation', label: 'Plan de localisation de l\'entreprise', type: 'localisation', icone: 'location-outline' },
    ],
  },
];

// Correspondance pour comptes.tsx
export const TYPES_INFO = [
  { code: 'EAV', label: 'Épargne Classique',        icone: 'trending-up-outline', couleur: '#E8F5E9', texte: '#2E7D32' },
  { code: 'CC',  label: 'Compte Chèque',            icone: 'card-outline',        couleur: '#E3F2FD', texte: '#1565C0' },
  { code: 'CA',  label: 'Compte Association / GIC', icone: 'ribbon-outline',      couleur: '#FCE4EC', texte: '#880E4F' },
  { code: 'CE',  label: 'Compte Entreprise',        icone: 'business-outline',    couleur: '#E0F2F1', texte: '#004D40' },
];
