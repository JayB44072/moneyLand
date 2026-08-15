import type { TypeCredit } from '../types';

export const ICONE_TYPE: Record<TypeCredit, string> = {
  'Scolaire':     'school-outline',
  'Agropastoral': 'leaf-outline',
  'Commercial':   'cart-outline',
  'Bayam-sellam': 'basket-outline',
  'Moto-taxi':    'bicycle-outline',
  'Équipement':   'construct-outline',
  'Immobilier':   'home-outline',
  'Divers':       'ellipsis-horizontal-circle-outline',
};

export const DESC_TYPE: Record<TypeCredit, string> = {
  'Scolaire':     'Pour financer vos études ou celles de vos enfants.',
  'Agropastoral': "Pour financer vos activités agricoles et/ou d'élevage.",
  'Commercial':   'Pour acheter des marchandises et développer votre activité.',
  'Bayam-sellam': 'Pour financer votre activité de revente au détail.',
  'Moto-taxi':    'Pour acquérir un véhicule ou une moto de transport.',
  'Équipement':   "Pour l'achat d'équipements ou l'aménagement de vos locaux.",
  'Immobilier':   'Pour acheter, construire ou rénover votre logement.',
  'Divers':       'Un autre type de crédit adapté à vos besoins spécifiques.',
};

export const PLAFOND_TYPE: Record<TypeCredit, number> = {
  'Scolaire':     1_000_000,
  'Agropastoral': 2_500_000,
  'Commercial':   2_000_000,
  'Bayam-sellam': 500_000,
  'Moto-taxi':    1_500_000,
  'Équipement':   3_000_000,
  'Immobilier':   10_000_000,
  'Divers':       500_000,
};

// Durées (en mois) proposées selon le type de crédit
export const DUREES_TYPE: Record<TypeCredit, number[]> = {
  'Scolaire':     [3, 6, 9, 12],
  'Agropastoral': [6, 12, 18, 24],
  'Commercial':   [3, 6, 12, 18, 24],
  'Bayam-sellam': [1, 3, 6, 12],
  'Moto-taxi':    [12, 18, 24, 36],
  'Équipement':   [12, 24, 36, 48],
  'Immobilier':   [24, 36, 60, 120],
  'Divers':       [3, 6, 12],
};

// Montants proposés (≤ plafond) selon le type de crédit
export function montantsProposes(type: TypeCredit, plafond: number): number[] {
  const fractions = [0.1, 0.25, 0.5, 0.75, 1];
  const arrondi = plafond >= 1_000_000 ? 100_000 : plafond >= 200_000 ? 25_000 : 5_000;
  const vals = fractions
    .map(f => Math.round((plafond * f) / arrondi) * arrondi)
    .filter(v => v > 0);
  return Array.from(new Set(vals)).filter(v => v <= plafond);
}

export function libelleType(type: TypeCredit): string {
  return type === 'Divers' ? 'Autre crédit' : type;
}

export function dureeSelonMontant(type: TypeCredit, montant: number): number {
  const plafond = PLAFOND_TYPE[type];
  const durees = DUREES_TYPE[type];
  const ratio = montant / plafond;
  const idx = Math.min(Math.floor(ratio * durees.length), durees.length - 1);
  return durees[idx];
}
