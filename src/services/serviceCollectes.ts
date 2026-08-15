import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Collecte, ObjectifCollecte, ParametresCollectes, MethodePaiement } from '../types';
import { cotisationsApi } from './api/endpoints';
import { enregistrerMouvementCompte } from './serviceComptes';

const CLE_COLLECTES   = '@ml_collectes';
const CLE_OBJECTIFS   = '@ml_collectes_objectifs';
const CLE_PARAMS      = '@ml_collectes_params';

const PARAMS_DEFAUT: ParametresCollectes = {
  objectifJournalier: 15000,
  methodeDefaut: 'Espèces',
  rappelActif: true,
  notifActif: true,
  heureRappel: '20:00',
  joursRappel: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
};

/* ── Collectes ──────────────────────────────────────────────── */

export async function obtenirCollectes(): Promise<Collecte[]> {
  const json = await AsyncStorage.getItem(CLE_COLLECTES);
  return json ? JSON.parse(json) : [];
}

// Enregistre une collecte du jour : crédite réellement le compte choisi,
// impose un seul dépôt par jour et alimente l'objectif actif.
export async function enregistrerCollecte(
  montant: number,
  methode: MethodePaiement,
  compteId: string,
  contributeur?: string,
  note?: string,
): Promise<Collecte> {
  if (montant <= 0) throw new Error('Montant invalide');
  if (!compteId) throw new Error('Sélectionnez un compte à créditer');

  const collectes = await obtenirCollectes();
  if (aCollecteAujourdhui(collectes)) {
    throw new Error("Vous avez déjà enregistré une collecte aujourd'hui. Revenez demain.");
  }

  // Envoie au serveur, avec reprise hors-ligne (la file rejouera l'écriture).
  const res = await cotisationsApi.enregistrerCollecte({
    planId: compteId,
    montant,
    dateCollecte: new Date().toISOString().split('T')[0],
  });
  if (!res.succes) {
    if (!res.horsLigne) throw new Error(res.erreur);
    // Hors ligne : le compte local reflète la collecte en attendant la synchro.
    await enregistrerMouvementCompte({
      compteId,
      libelle: `Collecte journalière (${methode})`,
      montant,
      sens: 'entrant',
    });
  }

  const ref = `CDL-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 90000) + 10000).padStart(5, '0')}`;
  const nouvelle: Collecte = {
    id: `col-${Date.now()}`,
    montant,
    methode,
    contributeur,
    note,
    date: new Date().toISOString(),
    reference: ref,
  };
  await AsyncStorage.setItem(CLE_COLLECTES, JSON.stringify([nouvelle, ...collectes]));

  const obj = await obtenirObjectifActif();
  if (obj) await alimenterObjectif(obj.id, montant);

  return nouvelle;
}

// Vrai si une collecte a déjà été enregistrée aujourd'hui (1 dépôt / jour max)
export function aCollecteAujourdhui(collectes: Collecte[]): boolean {
  const auj = new Date().toDateString();
  return collectes.some(c => new Date(c.date).toDateString() === auj);
}

export async function supprimerCollecte(id: string): Promise<void> {
  const collectes = await obtenirCollectes();
  await AsyncStorage.setItem(CLE_COLLECTES, JSON.stringify(collectes.filter(c => c.id !== id)));
}

export function collectesDuJour(collectes: Collecte[]): Collecte[] {
  const auj = new Date().toDateString();
  return collectes.filter(c => new Date(c.date).toDateString() === auj);
}

export function collectesDuMois(collectes: Collecte[], mois?: Date): Collecte[] {
  const ref = mois ?? new Date();
  return collectes.filter(c => {
    const d = new Date(c.date);
    return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear();
  });
}

export function totalCollectes(collectes: Collecte[]): number {
  return collectes.reduce((s, c) => s + c.montant, 0);
}

/* ── Objectifs ──────────────────────────────────────────────── */

export async function obtenirObjectifs(): Promise<ObjectifCollecte[]> {
  const json = await AsyncStorage.getItem(CLE_OBJECTIFS);
  return json ? JSON.parse(json) : [];
}

// Objectif en cours (non encore atteint), ou null si aucun
export function objectifActif(objectifs: ObjectifCollecte[]): ObjectifCollecte | null {
  return objectifs.find(o => o.montantActuel < o.montantCible) ?? null;
}

export async function obtenirObjectifActif(): Promise<ObjectifCollecte | null> {
  return objectifActif(await obtenirObjectifs());
}

export async function creerObjectif(label: string, montantCible: number, dateEcheance?: string): Promise<ObjectifCollecte> {
  const objectifs = await obtenirObjectifs();
  if (objectifActif(objectifs)) {
    throw new Error("Vous avez déjà un objectif en cours. Terminez-le avant d'en créer un nouveau.");
  }
  const nouveau: ObjectifCollecte = {
    id: `obj-${Date.now()}`,
    label,
    montantCible,
    montantActuel: 0,
    dateEcheance,
  };
  await AsyncStorage.setItem(CLE_OBJECTIFS, JSON.stringify([...objectifs, nouveau]));
  return nouveau;
}

export async function alimenterObjectif(id: string, montant: number): Promise<void> {
  const objectifs = await obtenirObjectifs();
  const maj = objectifs.map(o => o.id === id ? { ...o, montantActuel: Math.min(o.montantCible, o.montantActuel + montant) } : o);
  await AsyncStorage.setItem(CLE_OBJECTIFS, JSON.stringify(maj));
}

export async function supprimerObjectif(id: string): Promise<void> {
  const objectifs = await obtenirObjectifs();
  await AsyncStorage.setItem(CLE_OBJECTIFS, JSON.stringify(objectifs.filter(o => o.id !== id)));
}

/* ── Paramètres ─────────────────────────────────────────────── */

export async function obtenirParametres(): Promise<ParametresCollectes> {
  const json = await AsyncStorage.getItem(CLE_PARAMS);
  return json ? { ...PARAMS_DEFAUT, ...JSON.parse(json) } : PARAMS_DEFAUT;
}

export async function mettreAJourParametres(params: Partial<ParametresCollectes>): Promise<void> {
  const actuels = await obtenirParametres();
  await AsyncStorage.setItem(CLE_PARAMS, JSON.stringify({ ...actuels, ...params }));
}
