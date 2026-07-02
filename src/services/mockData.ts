import type { Utilisateur, Compte, Transaction, Credit, Assurance, PlanEpargne, Agence } from '../types';

export const UTILISATEUR_MOCK: Utilisateur = {
  id: 'usr-001',
  prenom: 'Jean-Pierre',
  nom: 'Kamga',
  telephone: '+237 677 71 69 18',
  email: 'jeanpierre.kamga@gmail.com',
  numeroMembre: 'ML-2024-0042',
  typeCompte: 'Membre',
  dateNaissance: '1985-03-15',
  soldeTotal: 1847500,
};

export const COMPTES_MOCK: Compte[] = [
  {
    id: 'cpt-001',
    type: 'Épargne Classique',
    numero: 'EAV-2024-0042',
    solde: 1250000,
    devise: 'FCFA',
    actif: true,
  },
  {
    id: 'cpt-002',
    type: 'Compte Chèque',
    numero: 'CC-2024-0015',
    solde: 597500,
    devise: 'FCFA',
    actif: true,
  },
];

export const TRANSACTIONS_MOCK: Transaction[] = [
  {
    id: 'txn-001',
    libelle: 'Dépôt Mobile Money MTN',
    montant: 150000,
    sens: 'entrant',
    date: '2026-07-02',
    compteId: 'cpt-001',
    statut: 'effectue',
    reference: 'MTN-2026-001',
  },
  {
    id: 'txn-002',
    libelle: 'Retrait guichet',
    montant: 50000,
    sens: 'sortant',
    date: '2026-07-01',
    compteId: 'cpt-002',
    statut: 'effectue',
    reference: 'GCH-2026-002',
  },
  {
    id: 'txn-003',
    libelle: 'Virement reçu',
    montant: 75000,
    sens: 'entrant',
    date: '2026-06-30',
    compteId: 'cpt-001',
    statut: 'effectue',
    reference: 'VRT-2026-003',
  },
  {
    id: 'txn-004',
    libelle: 'Frais de gestion',
    montant: 2500,
    sens: 'sortant',
    date: '2026-06-28',
    compteId: 'cpt-002',
    statut: 'effectue',
    reference: 'FRG-2026-004',
  },
  {
    id: 'txn-005',
    libelle: 'Cotisation épargne',
    montant: 25000,
    sens: 'sortant',
    date: '2026-06-25',
    compteId: 'cpt-001',
    statut: 'effectue',
    reference: 'COT-2026-005',
  },
  {
    id: 'txn-006',
    libelle: 'Remboursement crédit',
    montant: 45000,
    sens: 'sortant',
    date: '2026-06-20',
    compteId: 'cpt-002',
    statut: 'effectue',
    reference: 'RBT-2026-006',
  },
];

export const CREDITS_MOCK: Credit[] = [
  {
    id: 'crd-001',
    type: 'Commercial',
    montant: 500000,
    montantRembourse: 150000,
    tauxInteret: 12,
    dureesMois: 12,
    dateDebut: '2026-01-15',
    dateFin: '2027-01-15',
    statut: 'actif',
    mensualite: 45000,
  },
  {
    id: 'crd-002',
    type: 'Scolaire',
    montant: 150000,
    montantRembourse: 150000,
    tauxInteret: 8,
    dureesMois: 6,
    dateDebut: '2025-09-01',
    dateFin: '2026-03-01',
    statut: 'rembourse',
    mensualite: 26000,
  },
];

export const ASSURANCES_MOCK: Assurance[] = [
  {
    id: 'ass-001',
    type: 'Automobile',
    numeroPolice: 'AUTO-ML-2024-001',
    montantCouverture: 5000000,
    primeMensuelle: 15000,
    dateDebut: '2024-01-01',
    dateFin: '2026-12-31',
    statut: 'active',
  },
  {
    id: 'ass-002',
    type: 'Maladie',
    numeroPolice: 'MAL-ML-2024-002',
    montantCouverture: 2000000,
    primeMensuelle: 8000,
    dateDebut: '2024-03-01',
    dateFin: '2025-02-28',
    statut: 'expiree',
  },
];

export const EPARGNES_MOCK: PlanEpargne[] = [
  {
    id: 'epg-001',
    type: 'Classique',
    solde: 1250000,
    objectif: 2000000,
    tauxRendement: 5,
    dateDebut: '2024-01-01',
    historique: [
      { mois: 'Jan', montant: 800000 },
      { mois: 'Fév', montant: 900000 },
      { mois: 'Mar', montant: 950000 },
      { mois: 'Avr', montant: 1000000 },
      { mois: 'Mai', montant: 1100000 },
      { mois: 'Jun', montant: 1250000 },
    ],
  },
  {
    id: 'epg-002',
    type: 'À Terme',
    solde: 500000,
    objectif: 1000000,
    tauxRendement: 8,
    dateDebut: '2025-01-01',
    dateEcheance: '2027-01-01',
    historique: [
      { mois: 'Jan', montant: 100000 },
      { mois: 'Fév', montant: 200000 },
      { mois: 'Mar', montant: 300000 },
      { mois: 'Avr', montant: 350000 },
      { mois: 'Mai', montant: 450000 },
      { mois: 'Jun', montant: 500000 },
    ],
  },
  {
    id: 'epg-003',
    type: 'Tontine',
    solde: 97500,
    tauxRendement: 0,
    dateDebut: '2026-01-01',
    historique: [
      { mois: 'Jan', montant: 25000 },
      { mois: 'Fév', montant: 50000 },
      { mois: 'Mar', montant: 50000 },
      { mois: 'Avr', montant: 75000 },
      { mois: 'Mai', montant: 75000 },
      { mois: 'Jun', montant: 97500 },
    ],
  },
];

export const AGENCES_MOCK: Agence[] = [
  { nom: 'Siège Penka-Michel', telephone: '+237 677 71 69 18' },
  { nom: 'Agence Loum', telephone: '881 13 30 24' },
  { nom: 'Agence Douala', telephone: '672 71 69 18' },
  { nom: 'Agence Kribi', telephone: '691 66 79 87' },
  { nom: 'Agence Bansoa', telephone: '672 39 59 29' },
];
