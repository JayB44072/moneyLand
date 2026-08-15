import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SouscriptionPart, DividendePart, MethodePaiement } from '../types';
import { cotisationsApi } from './api/endpoints';
import { clientIdCourant } from './api/session';

// Caches locaux : servis uniquement quand le réseau est absent.
const CLE_SOUSCRIPTIONS = '@ml_parts_souscriptions';
const CLE_DIVIDENDES    = '@ml_parts_dividendes';

export const VALEUR_UNITAIRE_PART = 5000; // FCFA
export const TAUX_PARTICIPATION   = 0.0135; // 1,35%

interface PartApi {
  id: string;
  nombreParts: number;
  valeurPart: string | number;
  montantTotal: string | number;
  statut: string;
  dateSouscription: string;
  createdAt: string;
}

function versSouscription(p: PartApi): SouscriptionPart {
  return {
    id: p.id,
    reference: p.id.slice(0, 8).toUpperCase(),
    nombreParts: p.nombreParts,
    valeurUnitaire: Number(p.valeurPart),
    montantTotal: Number(p.montantTotal),
    methode: 'compte' as MethodePaiement,
    date: p.dateSouscription ?? p.createdAt,
    statut: p.statut === 'actif' ? 'valide' : 'en_attente',
  };
}

/* ── Souscriptions ──────────────────────────────────────────── */

export async function obtenirSouscriptions(): Promise<SouscriptionPart[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await cotisationsApi.mesParts(clientId);
    if (res.succes) {
      const liste = (res.donnees as PartApi[]).map(versSouscription);
      await AsyncStorage.setItem(CLE_SOUSCRIPTIONS, JSON.stringify(liste));
      return liste;
    }
  }
  const json = await AsyncStorage.getItem(CLE_SOUSCRIPTIONS);
  return json ? JSON.parse(json) : [];
}

export async function souscrireParts(
  nombreParts: number,
  _methode: MethodePaiement,
  compteId: string,
): Promise<SouscriptionPart> {
  if (nombreParts <= 0) throw new Error('Nombre de parts invalide');
  if (!compteId) throw new Error('Sélectionnez un compte à débiter');

  const clientId = await clientIdCourant();
  if (!clientId) throw new Error('Session expirée, reconnectez-vous');

  const res = await cotisationsApi.souscrireParts({ clientId, nombreParts, compteId });
  if (!res.succes) {
    if (res.horsLigne) {
      throw new Error(
        'Pas de connexion : votre souscription est en file d\'attente et partira au retour du réseau.',
      );
    }
    throw new Error(res.erreur);
  }
  return versSouscription(res.donnees as PartApi);
}

export async function totalParts(souscriptions: SouscriptionPart[]): Promise<number> {
  return souscriptions.filter(s => s.statut === 'valide').reduce((s, p) => s + p.nombreParts, 0);
}

/* ── Dividendes ─────────────────────────────────────────────── */

interface DividendeApi {
  id: string;
  exerciceAnnee: number;
  tauxDividende: string | number;
  montant: string | number;
  verseLe: string | null;
  createdAt: string;
  souscription?: { nombreParts?: number };
}

export async function obtenirDividendes(): Promise<DividendePart[]> {
  const clientId = await clientIdCourant();
  if (clientId) {
    const res = await cotisationsApi.mesDividendes(clientId);
    if (res.succes) {
      const liste: DividendePart[] = (res.donnees as DividendeApi[]).map(d => ({
        id: d.id,
        periode: String(d.exerciceAnnee),
        nombreParts: d.souscription?.nombreParts ?? 0,
        tauxDividende: Number(d.tauxDividende),
        montant: Number(d.montant),
        methode: 'compte' as MethodePaiement,
        date: d.verseLe ?? d.createdAt,
        statut: d.verseLe ? 'verse' : 'en_attente',
      }));
      await AsyncStorage.setItem(CLE_DIVIDENDES, JSON.stringify(liste));
      return liste;
    }
  }
  const json = await AsyncStorage.getItem(CLE_DIVIDENDES);
  return json ? JSON.parse(json) : [];
}

export function totalDividendesVerses(dividendes: DividendePart[]): number {
  return dividendes.filter(d => d.statut === 'verse').reduce((s, d) => s + d.montant, 0);
}
