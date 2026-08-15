import {
  CONDITIONS_ADHESION, montantOuverture, type CodeProduitCompte,
} from './organisation';

export type TypeEtapeDoc = 'scan' | 'texte' | 'localisation' | 'selfie';

export interface EtapeDoc {
  id: string;
  label: string;
  type: TypeEtapeDoc;
  icone: string;
  rectoVerso?: boolean;
  placeholder?: string;
}

/**
 * Présentation d'un produit dans l'app.
 *
 * Les montants ne sont PAS redéclarés ici : ils viennent de
 * CONDITIONS_ADHESION, seule source de vérité partagée avec le desktop et le
 * backend. Ce fichier ne porte que l'habillage (icône, couleur) et les pièces
 * à collecter.
 */
export interface TypeCompte {
  id: string;
  code: CodeProduitCompte;
  label: string;
  desc: string;
  icone: string;
  couleur: string;
  couleurTexte: string;
  /** Association et entreprise : pièces exigées pour chaque signataire. */
  aSignataires?: boolean;
  etapes: EtapeDoc[];

  // Montants dérivés de la plaquette commerciale.
  fraisAdhesion: number;
  partSocialeMin: number;
  fondsTrancheMin: number;
  /** Solde qui doit rester en compte. */
  soldeMin: number;
  /** Somme totale à verser à l'ouverture. */
  totalAPayer: number;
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

/** Assemble un produit en puisant ses montants dans la source partagée. */
function produit(
  base: Omit<TypeCompte,
    'fraisAdhesion' | 'partSocialeMin' | 'fondsTrancheMin' | 'soldeMin' | 'totalAPayer'>,
): TypeCompte {
  const c = CONDITIONS_ADHESION[base.code];
  return {
    ...base,
    fraisAdhesion: c.fraisAdhesion,
    partSocialeMin: c.partSocialeMin,
    fondsTrancheMin: c.fondsSolidarite,
    soldeMin: c.minimumEnCompte,
    totalAPayer: montantOuverture(base.code),
  };
}

const CATALOGUE: TypeCompte[] = [
  produit({
    id: 'epargne', code: 'EAV', label: 'Compte Épargne Classique',
    desc: 'Épargnez à votre rythme · Taux d\'intérêt 5% /an',
    icone: 'trending-up-outline', couleur: '#E8F5E9', couleurTexte: '#2E7D32',
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      { id: 'photo1', label: 'Photo d\'identité 4×4 — 1ère photo', type: 'scan', icone: 'image-outline' },
      { id: 'photo2', label: 'Photo d\'identité 4×4 — 2ème photo', type: 'scan', icone: 'image-outline' },
      { id: 'cni', label: 'CNI valide — recto & verso', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
      ETAPE_SELFIE,
      { id: 'localisation', label: 'Plan de localisation du domicile', type: 'localisation', icone: 'location-outline' },
    ],
  }),
  produit({
    id: 'cheque', code: 'CC', label: 'Compte Chèque',
    desc: 'Transactions quotidiennes · Retrait libre',
    icone: 'card-outline', couleur: '#E3F2FD', couleurTexte: '#1565C0',
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      { id: 'photo1', label: 'Photo d\'identité 4×4 — 1ère photo', type: 'scan', icone: 'image-outline' },
      { id: 'photo2', label: 'Photo d\'identité 4×4 — 2ème photo', type: 'scan', icone: 'image-outline' },
      { id: 'cni', label: 'CNI valide — recto & verso', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
      ETAPE_SELFIE,
      { id: 'localisation', label: 'Plan de localisation de l\'activité ou du domicile', type: 'localisation', icone: 'location-outline' },
    ],
  }),
  produit({
    id: 'association', code: 'CA', label: 'Compte Association / GIC',
    desc: 'Gestion financière collective · GIC, coopérative, ONG',
    icone: 'ribbon-outline', couleur: '#FCE4EC', couleurTexte: '#880E4F',
    aSignataires: true,
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      ETAPE_SELFIE,
      { id: 'recepisse', label: 'Récépissé de déclaration (copie certifiée conforme)', type: 'scan', icone: 'document-outline' },
      { id: 'statuts', label: 'Statuts de l\'association (copie certifiée conforme)', type: 'scan', icone: 'document-text-outline' },
      { id: 'pv_election', label: 'PV d\'élection des membres du bureau (certifié conforme)', type: 'scan', icone: 'document-text-outline' },
      { id: 'pv_signataires', label: 'PV de l\'assemblée désignant les signataires (certifié conforme)', type: 'scan', icone: 'document-text-outline' },
    ],
  }),
  produit({
    id: 'entreprise', code: 'CE', label: 'Compte Entreprise',
    desc: 'Solutions financières professionnelles',
    icone: 'business-outline', couleur: '#E0F2F1', couleurTexte: '#004D40',
    aSignataires: true,
    etapes: [
      ETAPE_NUMERO_SOCIÉTAIRE,
      ETAPE_SELFIE,
      { id: 'contribuable', label: 'Carte de contribuable', type: 'scan', icone: 'card-outline' },
      { id: 'non_redevance', label: 'Attestation de Non Redevance en cours de validité', type: 'scan', icone: 'document-outline' },
      { id: 'registre', label: 'Registre de Commerce', type: 'scan', icone: 'book-outline' },
      { id: 'statuts_societe', label: 'Statuts de la société', type: 'scan', icone: 'document-text-outline' },
      { id: 'pouvoir_dirigeants', label: 'Pouvoir des dirigeants', type: 'scan', icone: 'document-text-outline' },
      { id: 'localisation', label: 'Plan de localisation de l\'entreprise', type: 'localisation', icone: 'location-outline' },
    ],
  }),
];

/**
 * Produits classés du moins cher au plus cher.
 *
 * Le client compare d'abord ce qu'il doit sortir de sa poche : présenter le
 * compte le plus accessible en premier évite qu'il renonce devant un montant
 * qui ne le concerne pas.
 */
export const TYPES_COMPTES: TypeCompte[] = [...CATALOGUE].sort(
  (a, b) => a.totalAPayer - b.totalAPayer,
);

/**
 * Pièces exigées de chaque signataire d'un compte association ou entreprise.
 * Elles sont demandées une fois par signataire, après avoir saisi leur nombre.
 */
export const ETAPES_PAR_SIGNATAIRE: Omit<EtapeDoc, 'id'>[] = [
  { label: 'Photo d\'identité 4×4', type: 'scan', icone: 'image-outline' },
  { label: 'CNI — recto & verso', type: 'scan', icone: 'id-card-outline', rectoVerso: true },
];

/** Construit les étapes de collecte pour un nombre de signataires donné. */
export function etapesSignataires(nombre: number): EtapeDoc[] {
  const etapes: EtapeDoc[] = [];
  for (let i = 1; i <= nombre; i++) {
    for (const modele of ETAPES_PAR_SIGNATAIRE) {
      etapes.push({
        ...modele,
        id: `signataire${i}_${modele.rectoVerso ? 'cni' : 'photo'}`,
        label: `Signataire ${i} — ${modele.label}`,
      });
    }
  }
  return etapes;
}

export const SIGNATAIRES_MAX = 10;

// Correspondance pour comptes.tsx
export const TYPES_INFO = [
  { code: 'EAV', label: 'Épargne Classique',        icone: 'trending-up-outline', couleur: '#E8F5E9', texte: '#2E7D32' },
  { code: 'CC',  label: 'Compte Chèque',            icone: 'card-outline',        couleur: '#E3F2FD', texte: '#1565C0' },
  { code: 'CA',  label: 'Compte Association / GIC', icone: 'ribbon-outline',      couleur: '#FCE4EC', texte: '#880E4F' },
  { code: 'CE',  label: 'Compte Entreprise',        icone: 'business-outline',    couleur: '#E0F2F1', texte: '#004D40' },
];
