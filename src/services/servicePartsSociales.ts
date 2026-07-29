import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SouscriptionPart, DividendePart, MethodePaiement } from '../types';
import { enregistrerMouvementCompte } from './serviceComptes';

const CLE_SOUSCRIPTIONS = '@ml_parts_souscriptions';
const CLE_DIVIDENDES    = '@ml_parts_dividendes';

export const VALEUR_UNITAIRE_PART = 5000; // FCFA
export const TAUX_PARTICIPATION   = 0.0135; // 1,35%

/* ── Souscriptions ──────────────────────────────────────────── */

export async function obtenirSouscriptions(): Promise<SouscriptionPart[]> {
  const json = await AsyncStorage.getItem(CLE_SOUSCRIPTIONS);
  return json ? JSON.parse(json) : [];
}

export async function souscrireParts(
  nombreParts: number,
  methode: MethodePaiement,
  compteId: string,
): Promise<SouscriptionPart> {
  if (nombreParts <= 0) throw new Error('Nombre de parts invalide');
  if (!compteId) throw new Error('Sélectionnez un compte à débiter');

  const montantTotal = nombreParts * VALEUR_UNITAIRE_PART;

  // Débit réel du compte choisi (échoue si solde insuffisant)
  await enregistrerMouvementCompte({
    compteId,
    libelle: `Souscription ${nombreParts} part(s) sociale(s)`,
    montant: montantTotal,
    sens: 'sortant',
  });

  const souscriptions = await obtenirSouscriptions();
  const ref = `SP-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 900) + 100).padStart(3, '0')}`;
  const nouvelle: SouscriptionPart = {
    id: `ps-${Date.now()}`,
    reference: ref,
    nombreParts,
    valeurUnitaire: VALEUR_UNITAIRE_PART,
    montantTotal,
    methode,
    date: new Date().toISOString(),
    statut: 'valide',
  };
  await AsyncStorage.setItem(CLE_SOUSCRIPTIONS, JSON.stringify([nouvelle, ...souscriptions]));
  return nouvelle;
}

export async function totalParts(souscriptions: SouscriptionPart[]): Promise<number> {
  return souscriptions.filter(s => s.statut === 'valide').reduce((s, p) => s + p.nombreParts, 0);
}

/* ── Dividendes ─────────────────────────────────────────────── */

export async function obtenirDividendes(): Promise<DividendePart[]> {
  const json = await AsyncStorage.getItem(CLE_DIVIDENDES);
  return json ? JSON.parse(json) : [];
}

export function totalDividendesVerses(dividendes: DividendePart[]): number {
  return dividendes.filter(d => d.statut === 'verse').reduce((s, d) => s + d.montant, 0);
}
