export function formatMonnaie(montant: number, masquer = false): string {
  if (masquer) return '••• ••• FCFA';
  const formate = montant
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formate} FCFA`;
}

export function formatMontantCourt(montant: number): string {
  if (montant >= 1_000_000) {
    return `${(montant / 1_000_000).toFixed(1)}M FCFA`;
  }
  if (montant >= 1_000) {
    return `${(montant / 1_000).toFixed(0)}K FCFA`;
  }
  return `${montant} FCFA`;
}

export function parseMontant(valeur: string): number {
  return parseInt(valeur.replace(/\s/g, '').replace(/[^\d]/g, ''), 10) || 0;
}
