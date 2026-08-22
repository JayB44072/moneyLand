import AsyncStorage from '@react-native-async-storage/async-storage';
import { File as FSFile, UploadTask, UploadType } from 'expo-file-system';

/**
 * Client HTTP unique vers l'API Gateway de MyMOFI.
 *
 * Ne lève jamais : renvoie toujours un Resultat. L'application doit pouvoir
 * fonctionner quand le réseau est absent — c'est la règle de base dans les
 * zones où opère MyMOFI.
 */

const CLE_JETON = '@mymofi_jeton';
const CLE_RAFRAICHISSEMENT = '@mymofi_rafraichissement';
const CLE_URL = '@mymofi_url_gateway';

/** Adresse par défaut : PC de développement sur le réseau local. */
// Port 8090 : celui que demarrer.py attribue à la passerelle. Le téléphone
// n'est pas sur la machine de développement, d'où l'adresse IP du réseau local
// plutôt que localhost.
const URL_DEFAUT = 'http://10.5.49.109:8090';

const TIMEOUT_MS = 15_000;

export type Resultat<T> =
  | { succes: true; donnees: T }
  | { succes: false; erreur: string; code?: string; horsLigne?: boolean };

let jetonMemoire: string | null = null;
let rafraichissementMemoire: string | null = null;
let urlMemoire: string | null = null;

/**
 * Appelé quand la session est définitivement invalide (refresh rejeté par le serveur).
 * Enregistré par AuthContext pour naviguer vers l'écran de connexion.
 */
let _surSessionInvalide: (() => void) | null = null;

export function enregistrerCallbackSessionInvalide(cb: () => void): void {
  _surSessionInvalide = cb;
}

/**
 * Rafraîchissement en cours, partagé par tous les appels.
 *
 * Sans ce verrou, dix requêtes qui expirent ensemble déclencheraient dix
 * rotations concurrentes : la première invaliderait les neuf autres, et le
 * serveur fermerait la session en croyant à un rejeu.
 */
let rafraichissementEnCours: Promise<boolean> | null = null;

// ─── Jeton ───────────────────────────────────────────────────────────────────

export async function definirJeton(jeton: string): Promise<void> {
  jetonMemoire = jeton;
  await AsyncStorage.setItem(CLE_JETON, jeton);
}

export async function effacerJeton(): Promise<void> {
  jetonMemoire = null;
  rafraichissementMemoire = null;
  await AsyncStorage.multiRemove([CLE_JETON, CLE_RAFRAICHISSEMENT]);
}

export async function definirJetonRafraichissement(jeton: string): Promise<void> {
  rafraichissementMemoire = jeton;
  await AsyncStorage.setItem(CLE_RAFRAICHISSEMENT, jeton);
}

async function rafraichissementCourant(): Promise<string | null> {
  if (rafraichissementMemoire) return rafraichissementMemoire;
  rafraichissementMemoire = await AsyncStorage.getItem(CLE_RAFRAICHISSEMENT);
  return rafraichissementMemoire;
}

/**
 * Échange le jeton de rafraîchissement contre un nouveau jeton d'accès.
 *
 * Renvoie false si la session est bel et bien finie : l'appelant doit alors
 * renvoyer l'utilisateur vers l'écran de connexion.
 */
async function rafraichirSession(): Promise<boolean> {
  if (rafraichissementEnCours) return rafraichissementEnCours;

  rafraichissementEnCours = (async () => {
    const refresh = await rafraichissementCourant();
    if (!refresh) return false;

    try {
      const base = await urlGateway();
      const reponse = await fetch(`${base}/auth/rafraichir`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jetonRafraichissement: refresh }),
      });
      if (!reponse.ok) {
        await effacerJeton();
        // Prévenir l'AuthContext : la session est morte côté serveur, il faut
        // rediriger vers l'écran de connexion sans attendre une action de l'utilisateur.
        _surSessionInvalide?.();
        return false;
      }

      const charge = await reponse.json();
      if (!charge?.token || !charge?.jetonRafraichissement) {
        await effacerJeton();
        return false;
      }

      await definirJeton(charge.token);
      await definirJetonRafraichissement(charge.jetonRafraichissement);
      return true;
    } catch {
      // Réseau absent : on garde le jeton de rafraîchissement pour retenter
      // plus tard plutôt que de déconnecter un client hors ligne.
      return false;
    } finally {
      rafraichissementEnCours = null;
    }
  })();

  return rafraichissementEnCours;
}

export async function jetonCourant(): Promise<string | null> {
  if (jetonMemoire) return jetonMemoire;
  jetonMemoire = await AsyncStorage.getItem(CLE_JETON);
  return jetonMemoire;
}

// ─── Adresse du serveur ──────────────────────────────────────────────────────

export async function definirUrlGateway(url: string): Promise<void> {
  urlMemoire = url.replace(/\/+$/, '');
  await AsyncStorage.setItem(CLE_URL, urlMemoire);
}

export async function urlGateway(): Promise<string> {
  if (urlMemoire) return urlMemoire;
  urlMemoire = (await AsyncStorage.getItem(CLE_URL)) ?? URL_DEFAUT;
  return urlMemoire;
}

// ─── Appel ───────────────────────────────────────────────────────────────────

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Requête d'authentification : aucun jeton n'est encore disponible. */
  sansAuth?: boolean;
  /** Délai personnalisé, en millisecondes. */
  timeoutMs?: number;
  /**
   * Clé d'idempotence. Identifie l'intention d'opération, pas la tentative :
   * toutes les tentatives d'un même dépôt portent la même clé, ce qui permet
   * au serveur de n'en retenir qu'une seule.
   */
  cleIdempotence?: string;
}

/**
 * Produit une clé d'idempotence.
 *
 * À appeler une seule fois par opération, puis à conserver pour toutes les
 * tentatives. Générer une nouvelle clé à chaque essai annulerait la
 * protection : le serveur y verrait des opérations distinctes.
 */
export function nouvelleCleIdempotence(): string {
  const aleatoire = Math.random().toString(36).slice(2, 12);
  return `${Date.now().toString(36)}-${aleatoire}`;
}

export async function appelApi<T>(chemin: string, options: Options = {}): Promise<Resultat<T>> {
  return appelInterne<T>(chemin, options, true);
}

/**
 * Envoi d'un fichier en multipart.
 *
 * Le Content-Type n'est pas fixé ici : c'est fetch qui doit l'écrire, avec la
 * frontière (« boundary ») qu'il a lui-même tirée. Le poser à la main
 * produirait un corps que le serveur ne saurait pas découper.
 *
 * Le délai est allongé : une photo de plusieurs mégaoctets sur le réseau d'une
 * agence n'a rien à voir avec un appel JSON.
 */
export async function appelMultipart<T>(
  chemin: string,
  formulaire: FormData,
  peutRafraichir = true,
): Promise<Resultat<T>> {
  const jeton = await jetonCourant();
  if (!jeton) {
    return { succes: false, erreur: 'Vous devez vous reconnecter', code: 'SESSION_EXPIREE' };
  }

  const base = await urlGateway();
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), 60_000);

  try {
    const reponse = await fetch(`${base}${chemin}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${jeton}` },
      body: formulaire,
      signal: controleur.signal,
    });

    const texte = await reponse.text().catch(() => '');
    let charge: any = null;
    try { charge = texte ? JSON.parse(texte) : null; } catch { /* réponse non-JSON */ }

    if (!reponse.ok) {
      if (reponse.status === 401 && peutRafraichir) {
        clearTimeout(minuteur);
        if (await rafraichirSession()) return appelMultipart<T>(chemin, formulaire, false);
      }
      return {
        succes: false,
        erreur: charge?.message ?? `Erreur serveur (${reponse.status})`,
        code: charge?.code ?? String(reponse.status),
      };
    }

    return { succes: true, donnees: charge as T };
  } catch (e) {
    const abandon = e instanceof Error && e.name === 'AbortError';
    return {
      succes: false,
      erreur: abandon
        ? "L'envoi du document a pris trop de temps. Réessayez avec une meilleure connexion."
        : 'Serveur injoignable',
      code: abandon ? 'TIMEOUT' : 'HORS_LIGNE',
      horsLigne: !abandon,
    };
  } finally {
    clearTimeout(minuteur);
  }
}

/**
 * @param peutRafraichir false pour la seconde tentative : sans ce garde-fou, un
 * serveur qui répond 401 en boucle ferait tourner la rotation indéfiniment.
 */
async function appelInterne<T>(
  chemin: string,
  options: Options,
  peutRafraichir: boolean,
): Promise<Resultat<T>> {
  const {
    method = 'GET',
    body,
    sansAuth = false,
    timeoutMs = TIMEOUT_MS,
    cleIdempotence,
  } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cleIdempotence) headers['Idempotency-Key'] = cleIdempotence;

  if (!sansAuth) {
    const jeton = await jetonCourant();
    if (!jeton) {
      return { succes: false, erreur: 'Vous devez vous reconnecter', code: 'SESSION_EXPIREE' };
    }
    headers.Authorization = `Bearer ${jeton}`;
  }

  const base = await urlGateway();
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), timeoutMs);

  try {
    const reponse = await fetch(`${base}${chemin}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controleur.signal,
    });

    const texte = await reponse.text().catch(() => '');
    let charge: any = null;
    try { charge = texte ? JSON.parse(texte) : null; } catch { /* réponse non-JSON */ }

    if (!reponse.ok) {
      // Jeton d'accès expiré : on le renouvelle en silence et on rejoue la
      // requête. Le client ne doit pas ressaisir son code PIN toutes les
      // trente minutes.
      if (reponse.status === 401 && peutRafraichir && !sansAuth) {
        clearTimeout(minuteur);
        const renouvele = await rafraichirSession();
        if (renouvele) return appelInterne<T>(chemin, options, false);
      }
      if (reponse.status === 401) await effacerJeton();
      return {
        succes: false,
        erreur: charge?.message ?? `Erreur serveur (${reponse.status})`,
        code: charge?.code ?? String(reponse.status),
      };
    }

    if (charge === null) {
      return {
        succes: false,
        erreur: 'Réponse inattendue du serveur. Vérifiez la connexion au réseau MyMOFI.',
        code: 'REPONSE_INVALIDE',
      };
    }

    return { succes: true, donnees: charge as T };
  } catch (e) {
    const estAbandon = e instanceof Error && e.name === 'AbortError';
    return {
      succes: false,
      erreur: estAbandon
        ? 'Le serveur met trop de temps à répondre'
        : 'Pas de connexion. Vos opérations seront envoyées dès le retour du réseau.',
      code: estAbandon ? 'TIMEOUT' : 'HORS_LIGNE',
      horsLigne: true,
    };
  } finally {
    clearTimeout(minuteur);
  }
}

/**
 * Envoi natif d'un fichier local via expo-file-system.
 *
 * Remplace appelMultipart pour les téléversements : le fetch RN avec
 * FormData {uri,name,type} est cassé sur React Native 0.77+ / Hermes.
 * FileSystem.uploadAsync utilise le client HTTP natif de la plateforme.
 */
export async function appelFichierNatif<T>(
  chemin: string,
  uri: string,
  champs: Record<string, string>,
  peutRafraichir = true,
): Promise<Resultat<T>> {
  const jeton = await jetonCourant();
  if (!jeton) {
    return { succes: false, erreur: 'Vous devez vous reconnecter', code: 'SESSION_EXPIREE' };
  }

  const base = await urlGateway();
  try {
    const fichier = new FSFile(uri);
    const tache = new UploadTask(fichier, `${base}${chemin}`, {
      httpMethod: 'POST',
      uploadType: UploadType.MULTIPART,
      fieldName: 'fichier',
      mimeType: 'image/jpeg',
      headers: { Authorization: `Bearer ${jeton}` },
      parameters: champs,
    });
    const res = await tache.uploadAsync();

    let charge: any = null;
    try { charge = res.body ? JSON.parse(res.body) : null; } catch { /* réponse non-JSON */ }

    if (res.status === 401 && peutRafraichir) {
      if (await rafraichirSession()) return appelFichierNatif<T>(chemin, uri, champs, false);
      await effacerJeton();
      return { succes: false, erreur: 'Session expirée', code: 'SESSION_EXPIREE' };
    }

    if (res.status < 200 || res.status >= 300) {
      return {
        succes: false,
        erreur: charge?.message ?? `Erreur serveur (${res.status})`,
        code: charge?.code ?? String(res.status),
      };
    }

    return { succes: true, donnees: charge as T };
  } catch {
    return {
      succes: false,
      erreur: 'Envoi impossible. Vérifiez votre connexion.',
      code: 'HORS_LIGNE',
      horsLigne: true,
    };
  }
}

/** Teste si le serveur répond, sans consommer de session. */
export async function serveurJoignable(): Promise<boolean> {
  const res = await appelApi<{ statut: string }>('/sante', { sansAuth: true, timeoutMs: 5_000 });
  return res.succes;
}
