export function validerTelephone(tel: string): boolean {
  // Format camerounais : +237 6XX XX XX XX ou 6XX XX XX XX
  const propre = tel.replace(/[\s\-\+]/g, '');
  return /^(237)?6\d{8}$/.test(propre);
}

export function validerMotDePasse(mdp: string): boolean {
  return mdp.length >= 6;
}

export function validerEmail(email: string): boolean {
  if (!email) return true; // optionnel
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validerMontant(montant: string): boolean {
  const val = parseInt(montant.replace(/\s/g, ''), 10);
  return !isNaN(val) && val > 0;
}

export function formaterTelephone(tel: string): string {
  const propre = tel.replace(/\D/g, '');
  if (propre.startsWith('237')) {
    return '+' + propre;
  }
  if (propre.startsWith('6') && propre.length === 9) {
    return '+237' + propre;
  }
  return tel;
}
