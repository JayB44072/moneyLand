import { jetonCourant, urlGateway } from './api/client';

/**
 * Canal temps réel des notifications, côté mobile.
 *
 * Sans lui, l'application interrogeait le serveur en boucle : un blocage posé
 * par une agence pouvait mettre une minute à parvenir au client. Le serveur
 * pousse désormais dès l'écriture en base.
 *
 * Le WebSocket ne fait que *prévenir* : la liste des notifications reste
 * chargée par HTTP. Un message perdu pendant une coupure n'est donc jamais une
 * notification perdue — au retour du réseau, l'application recharge.
 */

export type EvenementTempsReel =
  | { type: 'pret' }
  | { type: 'notification'; notification: unknown; nonLues: number }
  | { type: 'compteur'; nonLues: number };

type Abonne = (ev: EvenementTempsReel) => void;

let socket: WebSocket | null = null;
let abonnes: Abonne[] = [];
let tentatives = 0;
let minuteurReconnexion: ReturnType<typeof setTimeout> | null = null;
let arretDemande = false;

/**
 * Attente avant reconnexion : 2 s, 4 s, 8 s… plafonnée à 30 s.
 *
 * Un téléphone qui perd le réseau dans une zone mal couverte ne doit pas
 * marteler la connexion — ni vider sa batterie à essayer toutes les secondes.
 */
function delaiReconnexion(): number {
  return Math.min(2000 * 2 ** tentatives, 30_000);
}

async function ouvrir(): Promise<void> {
  const jeton = await jetonCourant();
  if (!jeton) return;

  const base = await urlGateway();
  // Le jeton passe en paramètre : l'API WebSocket de React Native ne permet
  // pas d'ajouter d'en-tête à la poignée de main. En production, exiger wss://
  // pour qu'il ne circule pas en clair.
  const url = `${base.replace(/^http/, 'ws')}/temps-reel?jeton=${encodeURIComponent(jeton)}`;

  socket = new WebSocket(url);

  socket.onopen = () => { tentatives = 0; };

  socket.onmessage = (message) => {
    try {
      const ev = JSON.parse(message.data as string) as EvenementTempsReel;
      abonnes.forEach(a => a(ev));
    } catch {
      // Message illisible : on l'ignore plutôt que de rompre le canal.
    }
  };

  socket.onerror = () => { /* onclose suit et porte la reconnexion */ };

  socket.onclose = () => {
    socket = null;
    if (arretDemande) return;

    // Le serveur peut avoir fermé parce que le jeton a expiré ; la prochaine
    // tentative en reprendra un frais via jetonCourant.
    minuteurReconnexion = setTimeout(() => { tentatives++; ouvrir(); }, delaiReconnexion());
  };
}

/** Ouvre le canal. Sans effet s'il est déjà actif. */
export async function demarrerTempsReel(): Promise<void> {
  arretDemande = false;
  if (socket) return;
  await ouvrir();
}

/** Ferme le canal — à la déconnexion, ou quand l'application passe en veille. */
export function arreterTempsReel(): void {
  arretDemande = true;
  if (minuteurReconnexion) {
    clearTimeout(minuteurReconnexion);
    minuteurReconnexion = null;
  }
  socket?.close();
  socket = null;
  tentatives = 0;
}

/** S'abonne aux événements. Renvoie la fonction de désabonnement. */
export function surEvenementTempsReel(abonne: Abonne): () => void {
  abonnes.push(abonne);
  return () => { abonnes = abonnes.filter(a => a !== abonne); };
}
