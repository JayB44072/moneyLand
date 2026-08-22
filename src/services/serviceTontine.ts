import { cotisationsApi } from './api/endpoints';
import type {
  TontineApi, InvitationTontineApi, MembreTontineApi,
  FilTontineApi, MessageTontineApi,
} from './api/endpoints';
import { clientIdCourant } from './api/session';

/**
 * Tontines — couche mince au-dessus du service Cotisations.
 *
 * Aucune règle métier n'est rejouée ici : qui peut cotiser, quand la cagnotte
 * est versée, comment les pénalités se répartissent — tout cela est tranché
 * par le serveur. Le dupliquer côté téléphone créerait une seconde vérité,
 * qui divergerait au premier correctif.
 */

export interface TontineVue extends TontineApi {
  /** Ligne du membre correspondant au sociétaire connecté. */
  moi?: MembreTontineApi;
  /** Vrai si le sociétaire a déjà cotisé pour le tour en cours. */
  aCotiseCeTour: boolean;
  /** Membres ayant réglé le tour en cours. */
  membresAJour: string[];
  cagnotte: number;
  mise: number;
}

function nombre(v: string | number | null | undefined): number {
  if (v === null || v === undefined) return 0;
  return typeof v === 'number' ? v : Number(v);
}

function enrichir(t: TontineApi, monClientId: string | null): TontineVue {
  const moi = monClientId
    ? t.membres.find(m => m.clientId === monClientId)
    : undefined;

  const duTour = (t.cotisations ?? []).filter(
    c => c.numeroTour === t.tourActuel && c.statut === 'paye',
  );

  return {
    ...t,
    moi,
    aCotiseCeTour: !!moi && duTour.some(c => c.membreId === moi.id),
    membresAJour: duTour.map(c => c.membreId),
    mise: nombre(t.miseParTour),
    cagnotte: nombre(t.miseParTour) * t.nombreMembres,
  };
}

/** Tontines auxquelles le sociétaire participe, invitations comprises. */
export async function obtenirTontines(): Promise<TontineVue[]> {
  const clientId = await clientIdCourant();
  if (!clientId) return [];

  const res = await cotisationsApi.mesTontinesDetaillees(clientId);
  if (!res.succes) return [];

  return res.donnees
    .filter(t => t.statut !== 'annulee')
    .map(t => enrichir(t, clientId));
}

export async function obtenirTontine(id: string): Promise<TontineVue | null> {
  const clientId = await clientIdCourant();
  const res = await cotisationsApi.detailTontine(id);
  if (!res.succes) return null;
  return enrichir(res.donnees, clientId);
}

/** Invitations en attente de réponse. */
export async function obtenirInvitations(): Promise<InvitationTontineApi[]> {
  const res = await cotisationsApi.mesInvitationsTontine();
  return res.succes ? res.donnees : [];
}

export async function repondreInvitation(
  tontineId: string,
  reponse: 'accepte' | 'refuse',
): Promise<void> {
  const res = await cotisationsApi.repondreInvitationTontine(tontineId, reponse);
  if (!res.succes) throw new Error(res.erreur);
}

export async function creerTontine(params: {
  nom: string;
  miseParTour: number;
  frequence: 'hebdo' | 'mensuel';
  membresIds: string[];
}): Promise<TontineApi> {
  const clientId = await clientIdCourant();
  if (!clientId) throw new Error('Session expirée, reconnectez-vous');

  // Le créateur fait toujours partie du groupe : il ne peut pas monter une
  // tontine dont il ne serait pas membre.
  const membres = [clientId, ...params.membresIds.filter(id => id !== clientId)];
  if (membres.length < 2) {
    throw new Error('Ajoutez au moins un autre membre.');
  }

  const res = await cotisationsApi.creerTontine({
    nom: params.nom,
    createurId: clientId,
    miseParTour: params.miseParTour,
    frequence: params.frequence,
    membres: membres.map(clientId => ({ clientId })),
  });
  if (!res.succes) throw new Error(res.erreur);
  return res.donnees as TontineApi;
}

/**
 * Cotise au tour en cours depuis le compte choisi.
 *
 * Le débit est fait par le serveur dans la foulée de l'enregistrement : rien
 * n'est inscrit si l'argent n'a pas bougé.
 */
export async function cotiser(tontine: TontineVue, compteId: string): Promise<void> {
  const res = await cotisationsApi.cotiserTontine(
    tontine.id,
    compteId,
    `Cotisation tontine ${tontine.nom} — tour ${tontine.tourActuel}`,
  );
  if (!res.succes) {
    throw new Error(res.horsLigne
      ? "Pas de connexion : votre cotisation partira au retour du réseau."
      : res.erreur);
  }
}

// ─── Fil de discussion ──────────────────────────────────────────────────────

/**
 * Messages du groupe.
 *
 * Le serveur renvoie aussi le droit d'écrire : un invité qui n'a pas encore
 * répondu lit le fil — c'est de quoi l'aider à décider — mais n'y participe
 * pas encore.
 */
export async function obtenirFilTontine(id: string): Promise<FilTontineApi> {
  const res = await cotisationsApi.messagesTontine(id);
  if (res.succes) return res.donnees;
  return { peutEcrire: false, messages: [] };
}

export async function envoyerMessageTontine(
  id: string,
  texte: string,
): Promise<MessageTontineApi> {
  const propre = texte.trim();
  if (!propre) throw new Error('Le message est vide.');

  const res = await cotisationsApi.envoyerMessageTontine(id, propre);
  if (!res.succes) {
    throw new Error(res.horsLigne
      ? "Pas de connexion : le message n'a pas été envoyé."
      : res.erreur);
  }
  return res.donnees;
}

/** Restitue « dans 12 jours », « aujourd'hui », « échéance dépassée ». */
export function delaiRestant(iso: string | null): string {
  if (!iso) return '';
  const restant = new Date(iso).getTime() - Date.now();
  if (restant <= 0) return 'échéance dépassée';
  const jours = Math.floor(restant / 86_400_000);
  if (jours >= 1) return `dans ${jours} jour${jours > 1 ? 's' : ''}`;
  const heures = Math.floor(restant / 3_600_000);
  if (heures >= 1) return `dans ${heures} h`;
  return `dans ${Math.max(1, Math.ceil(restant / 60_000))} min`;
}
