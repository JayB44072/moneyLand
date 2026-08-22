/**
 * Reçu d'une transaction, imprimable et partageable depuis le téléphone.
 *
 * Le sociétaire qui présente un reçu à un tiers — un fournisseur, un
 * assureur, une administration — a besoin d'un document qui tienne debout
 * seul. D'où le filigrane : « MyMofi » répété en corps 7 dans une teinte à
 * peine détachée du fond, présent en texte réel et non en image, pour qu'il
 * survive au PDF comme à la photocopie et que son absence trahisse un faux.
 *
 * Les constantes de filigrane et le calcul d'empreinte reprennent
 * `desktop/src/partage/documentTransactions.ts` à l'identique : un reçu tiré
 * du téléphone et le même reçu tiré du poste d'agence doivent porter la même
 * empreinte, sinon l'un des deux paraîtra falsifié.
 */

import type { Transaction } from '../types';

/** Corps du filigrane, en points. */
const TAILLE_FILIGRANE = 7;

/** Teinte à peine détachée du blanc : lisible de près, invisible de loin. */
const COULEUR_FILIGRANE = '#eef1ef';
const COULEUR_FOND = '#ffffff';

const VERT = '#0f9d6b';

function echapper(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fcfa(montant: number): string {
  return `${Math.round(montant).toLocaleString('fr-FR')} FCFA`;
}

function dateHeure(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const LIBELLE_TYPE: Record<string, string> = {
  depot: 'Dépôt',
  retrait: 'Retrait',
  transfert_envoi: 'Virement émis',
  transfert_reception: 'Virement reçu',
};

const LIBELLE_STATUT: Record<string, string> = {
  effectue: 'Effectuée',
  en_attente: 'En cours de traitement',
  echoue: 'Échouée',
};

/** Restitue « 6 51 74 30 03 » à partir de « 651743003 ». */
export function formaterTelephone(tel: string): string {
  const c = tel.replace(/\D/g, '');
  if (c.length !== 9) return tel;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

/**
 * Empreinte courte du reçu — FNV-1a 32 bits.
 *
 * Elle ne prouve rien à elle seule ; elle permet à l'agence de vérifier au
 * guichet qu'un reçu présenté correspond bien à l'opération enregistrée.
 * Même formule et même champs que côté desktop, sans quoi les deux
 * empreintes divergeraient pour une seule et même transaction.
 */
export function empreinteTransaction(t: Transaction): string {
  const source = `${t.reference ?? t.id}|${t.montant}|${t.date}|${t.statut}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    h ^= source.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).toUpperCase().padStart(8, '0');
}

/**
 * Couche de filigrane.
 *
 * Une grille dense de `<span>` plutôt qu'une image de fond : le texte est
 * réellement dans le document, donc il subsiste au passage en PDF et reste
 * détectable par une recherche.
 */
function couche(colonnes: number, rangees: number): string {
  const motif = Array.from({ length: colonnes * rangees })
    .map(() => '<span class="fg">MyMofi</span>')
    .join('');
  return `<div class="filigrane" aria-hidden="true">${motif}</div>`;
}

function ligne(cle: string, valeur: string): string {
  return `<tr><td class="cle">${echapper(cle)}</td>`
    + `<td class="val">${echapper(valeur)}</td></tr>`;
}

export interface ContexteRecu {
  /** Nom du titulaire, tel qu'il figure au dossier. */
  titulaire: string;
  /** Numéro du compte mouvementé. */
  compteNumero?: string;
  agence?: string;
}

/**
 * Compose le reçu en HTML.
 *
 * Rendu par `expo-print`, qui utilise le moteur d'impression du système : le
 * même balisage donne un PDF sur Android comme sur iOS, sans dépendance de
 * génération PDF embarquée.
 */
export function construireRecuHtml(t: Transaction, ctx: ContexteRecu): string {
  const entrant = t.sens === 'entrant';
  const signe = entrant ? '+' : '−';
  const empreinte = empreinteTransaction(t);

  const details: string[] = [];
  details.push(ligne('Référence', t.reference ?? t.id));
  details.push(ligne('Date et heure', dateHeure(t.date)));
  details.push(ligne('Nature', LIBELLE_TYPE[t.type ?? ''] ?? t.libelle));
  details.push(ligne('Statut', LIBELLE_STATUT[t.statut] ?? t.statut));
  details.push(ligne('Titulaire', ctx.titulaire));
  if (ctx.compteNumero) details.push(ligne('Compte', ctx.compteNumero));
  if (t.operateurMobile) details.push(ligne('Opérateur', t.operateurMobile));
  if (t.telephoneMobile) {
    details.push(ligne('Numéro utilisé', formaterTelephone(t.telephoneMobile)));
  }
  if (t.referenceExterne) details.push(ligne('Référence opérateur', t.referenceExterne));
  if (t.canal === 'guichet') details.push(ligne('Canal', 'Guichet'));
  if (t.frais && t.frais > 0) details.push(ligne('Frais', fcfa(t.frais)));
  if (ctx.agence) details.push(ligne('Agence', ctx.agence));

  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Reçu ${echapper(t.reference ?? t.id)}</title>
<style>
  @page { size: A5 portrait; margin: 10mm; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
  body {
    font-family: -apple-system, Roboto, Arial, sans-serif;
    font-size: 10pt; color: #1a1a1a; background: ${COULEUR_FOND};
    margin: 0; padding: 0; position: relative;
  }

  /* Sous le contenu, non sélectionnable, jamais masqué par un fond opaque. */
  .filigrane {
    position: fixed; inset: 0; z-index: 0;
    display: flex; flex-wrap: wrap; align-content: flex-start;
    gap: 10px 16px; padding: 6px;
    overflow: hidden; pointer-events: none; user-select: none;
    transform: rotate(-24deg) scale(1.6); transform-origin: center;
  }
  .fg {
    font-size: ${TAILLE_FILIGRANE}pt;
    color: ${COULEUR_FILIGRANE};
    letter-spacing: 0.5pt; white-space: nowrap;
  }

  .page { position: relative; z-index: 1; padding: 2mm; }

  header { border-bottom: 2px solid ${VERT}; padding-bottom: 8px; margin-bottom: 14px; }
  .marque { font-size: 17pt; font-weight: 700; color: ${VERT}; letter-spacing: -0.3pt; }
  .institution { font-size: 8pt; color: #666; }
  h1 { font-size: 12pt; margin: 10px 0 0; }

  .montant {
    margin: 16px 0; padding: 14px; border: 1px solid #d6ddd9; border-radius: 8px;
    text-align: center; background: rgba(15, 157, 107, 0.045);
  }
  .montant .chiffre {
    font-size: 22pt; font-weight: 700; letter-spacing: -0.5pt;
    color: ${entrant ? VERT : '#b3261e'};
    font-variant-numeric: tabular-nums;
  }
  .montant .sens { font-size: 8.5pt; color: #555; margin-top: 2px; }

  table { width: 100%; border-collapse: collapse; }
  td { font-size: 9pt; padding: 6px 4px; border-bottom: 1px solid #e6ebe8; background: transparent; }
  .cle { color: #555; width: 44%; }
  .val { font-weight: 600; text-align: right; }

  footer {
    margin-top: 18px; padding-top: 8px; border-top: 1px solid #d6ddd9;
    font-size: 7.5pt; color: #777; line-height: 1.5;
  }
  .empreinte { font-family: Consolas, monospace; letter-spacing: 0.5pt; }
</style></head>
<body>
${couche(12, 22)}
<div class="page">
  <header>
    <div class="marque">MyMOFI</div>
    <div class="institution">MoneyLand Finances${ctx.agence ? ` — ${echapper(ctx.agence)}` : ''}</div>
    <h1>Reçu d'opération</h1>
  </header>

  <div class="montant">
    <div class="chiffre">${signe} ${echapper(fcfa(t.montant))}</div>
    <div class="sens">${entrant ? 'Somme portée au crédit' : 'Somme portée au débit'}</div>
  </div>

  <table>${details.join('')}</table>

  <footer>
    Document généré par l'application MyMOFI le ${echapper(dateHeure(new Date().toISOString()))}.<br />
    Empreinte de contrôle : <span class="empreinte">${echapper(empreinte)}</span> —
    à rapprocher de l'enregistrement conservé par l'agence en cas de contestation.<br />
    Le filigrane fait partie du document : son absence signale une reproduction.
  </footer>
</div>
</body></html>`;
}

/** Version texte, pour un partage par messagerie ou SMS. */
export function construireRecuTexte(t: Transaction, ctx: ContexteRecu): string {
  const entrant = t.sens === 'entrant';
  const l: string[] = [
    'MyMOFI — Reçu d\'opération',
    `${entrant ? '+' : '−'} ${fcfa(t.montant)}`,
    `Nature : ${LIBELLE_TYPE[t.type ?? ''] ?? t.libelle}`,
    `Date : ${dateHeure(t.date)}`,
    `Référence : ${t.reference ?? t.id}`,
    `Statut : ${LIBELLE_STATUT[t.statut] ?? t.statut}`,
    `Titulaire : ${ctx.titulaire}`,
  ];
  if (ctx.compteNumero) l.push(`Compte : ${ctx.compteNumero}`);
  if (t.operateurMobile) l.push(`Opérateur : ${t.operateurMobile}`);
  if (t.telephoneMobile) l.push(`Numéro : ${formaterTelephone(t.telephoneMobile)}`);
  if (t.frais && t.frais > 0) l.push(`Frais : ${fcfa(t.frais)}`);
  l.push(`Empreinte : ${empreinteTransaction(t)}`);
  return l.join('\n');
}

export { LIBELLE_TYPE, LIBELLE_STATUT, fcfa, dateHeure };
