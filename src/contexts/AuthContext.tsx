import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Utilisateur, DonneesInscription } from '../types';
import {
  getBiometrieActivee, setBiometrieActivee, biometrieDisponible,
  authentifierBiometrie, testerBiometrie, obtenirTypesBiometrie,
} from '../services/serviceSecurite';
import { configurerNotifications } from '../services/serviceNotifications';
import { demarrerTempsReel, arreterTempsReel } from '../services/tempsReel';
import { authApi, type UtilisateurApi } from '../services/api/endpoints';
import { enregistrerCallbackSessionInvalide } from '../services/api/client';

const CLE_SESSION = '@moneyland_session';
const CLE_BIO_PROPOSE = '@ml_bio_propose';
// Dernier utilisateur connecté — persiste après déconnexion pour la connexion biométrique
const CLE_DERNIER = '@ml_dernier_user';
const CLES_A_EFFACER = ['@ml_comptes', '@ml_transactions', '@ml_credits', '@ml_epargnes', '@ml_assurances', '@ml_notifs'];

interface ContexteAuth {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  biometrieActivee: boolean;
  biometrieDispo: boolean;
  connecter: (telephone: string, codePin: string) => Promise<void>;
  inscrire: (donnees: DonneesInscription) => Promise<void>;
  deconnecter: () => Promise<void>;
  mettreAJourProfil: (champs: Partial<Pick<Utilisateur, 'prenom' | 'nom' | 'email' | 'avatar' | 'localisation'>>) => Promise<void>;
  toggleBiometrie: (activer: boolean) => Promise<void>;
  connecterBiometrie: () => Promise<boolean>;
}

const AuthContext = createContext<ContexteAuth | null>(null);

function normaliserDateIso(date?: string): string | undefined {
  if (!date) return undefined;
  const s = date.trim();
  if (!s) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  const match = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!match) return s;

  const [, jour, mois, annee] = match;
  return `${annee}-${mois.padStart(2, '0')}-${jour.padStart(2, '0')}`;
}

/**
 * Convertit le profil renvoyé par l'API vers la forme utilisée par les écrans.
 * Le prénom est le premier mot du nom complet — l'API stocke prenom/nom
 * séparés mais expose nomComplet.
 */
function versUtilisateur(api: UtilisateurApi, complement?: Partial<Utilisateur>): Utilisateur {
  return {
    id: api.id,
    prenom: complement?.prenom ?? api.prenom ?? api.nomComplet.trim().split(/\s+/)[0] ?? '',
    nom: complement?.nom ?? api.nom ?? api.nomComplet.trim().split(/\s+/).slice(1).join(' '),
    telephone: api.telephone,
    email: api.email ?? undefined,
    numeroSocietaire: api.numeroSocietaire ?? complement?.numeroSocietaire ?? '',
    niu: api.niu ?? complement?.niu,
    partsSociales: api.partsSociales ?? complement?.partsSociales ?? 0,
    // La qualité vient du serveur, qui seul connaît les parts sociales. Sans
    // réponse, on reste sur « usager » : ne jamais promettre la qualité de
    // membre, qui ouvre des droits (dividendes, vote) qu'on ne peut pas tenir.
    qualite: api.qualite ?? complement?.qualite ?? 'usager',
    typeCompte: complement?.typeCompte ?? 'Usager',
    dateNaissance: api.dateNaissance ?? complement?.dateNaissance,
    soldeTotal: 0,
    agenceCode: api.agenceCode,
    // Défauts permissifs : un serveur qui ne renseigne pas ces champs ne doit
    // pas geler l'application d'un sociétaire en règle. La restriction réelle
    // reste appliquée côté serveur quoi qu'il arrive.
    actif: api.actif ?? true,
    enLectureSeule: api.enLectureSeule ?? false,
    motifRestriction: api.motifRestriction ?? null,
    localisation: complement?.localisation,
    createdAt: api.createdAt ?? complement?.createdAt,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);
  const [biometrieActivee, setBioActivee] = useState(false);
  const [biometrieDispo, setBioDispo] = useState(false);

  useEffect(() => {
    chargerSession();
    // Quand le refresh token est rejeté par le serveur, vider la session locale
    // et rediriger vers l'écran de connexion sans intervention de l'utilisateur.
    enregistrerCallbackSessionInvalide(async () => {
      arreterTempsReel();
      await AsyncStorage.multiRemove([CLE_SESSION, ...CLES_A_EFFACER]);
      setUtilisateur(null);
    });
  }, []);

  async function chargerSession() {
    try {
      const [json, dispo, actif] = await Promise.all([
        AsyncStorage.getItem(CLE_SESSION),
        biometrieDisponible(),
        getBiometrieActivee(),
      ]);
      setBioDispo(dispo);
      setBioActivee(dispo && actif);
      if (json) {
        setUtilisateur(JSON.parse(json));
        demarrerTempsReel().catch(() => {});
      }
    } catch {
      // session invalide
    } finally {
      setChargement(false);
    }
  }

  // Propose d'activer la biométrie si elle est disponible et pas encore proposée
  async function proposerBiometrie(prenom: string) {
    try {
      const dispo = await biometrieDisponible();
      if (!dispo) return;
      const actif = await getBiometrieActivee();
      if (actif) return;
      const dejaPropose = await AsyncStorage.getItem(CLE_BIO_PROPOSE);
      if (dejaPropose) return;

      const type = await obtenirTypesBiometrie();
      await AsyncStorage.setItem(CLE_BIO_PROPOSE, 'true');

      setTimeout(() => {
        Alert.alert(
          `Activer ${type} ?`,
          `${prenom}, souhaitez-vous vous connecter avec votre ${type.toLowerCase()} la prochaine fois ? C'est plus rapide et plus sécurisé.`,
          [
            { text: 'Plus tard', style: 'cancel' },
            {
              text: `Activer ${type}`,
              onPress: async () => {
                const ok = await testerBiometrie().catch(() => false);
                if (ok) {
                  await setBiometrieActivee(true);
                  setBioActivee(true);
                  Alert.alert('Activée !', `La connexion par ${type.toLowerCase()} est maintenant active.`);
                }
              },
            },
          ]
        );
      }, 1500);
    } catch {}
  }

  async function installerSession(user: Utilisateur) {
    await AsyncStorage.setItem(CLE_SESSION, JSON.stringify(user));
    await AsyncStorage.setItem(CLE_DERNIER, user.telephone.replace(/\D/g, ''));
    setUtilisateur(user);
    await configurerNotifications();
    await demarrerTempsReel();
  }

  const connecter = useCallback(async (telephone: string, codePin: string) => {
    const res = await authApi.connexionClient(telephone, codePin);
    if (!res.succes) throw new Error(res.erreur);

    const user = versUtilisateur(res.donnees);
    await installerSession(user);
    await proposerBiometrie(user.prenom);
  }, []);

  const inscrire = useCallback(async (donnees: DonneesInscription) => {
    const dateNaissanceIso = normaliserDateIso(donnees.dateNaissance) ?? donnees.dateNaissance;
    const res = await authApi.inscriptionClient({
      prenom: donnees.prenom,
      nom: donnees.nom,
      telephone: donnees.telephone,
      email: donnees.email?.trim() || undefined,
      dateNaissance: dateNaissanceIso,
      codePin: donnees.motDePasse,
      agenceCode: donnees.agenceCode,
    });
    if (!res.succes) throw new Error(res.erreur);

    await AsyncStorage.multiRemove(CLES_A_EFFACER);
    await AsyncStorage.removeItem(CLE_BIO_PROPOSE);

    const user = versUtilisateur(res.donnees, {
      prenom: donnees.prenom,
      nom: donnees.nom,
      typeCompte: donnees.typeCompte,
      dateNaissance: dateNaissanceIso,
    });
    await installerSession(user);
    await proposerBiometrie(donnees.prenom);
  }, []);

  const deconnecter = useCallback(async () => {
    arreterTempsReel();
    await authApi.deconnexion().catch(() => {});
    await AsyncStorage.multiRemove([CLE_SESSION, ...CLES_A_EFFACER]);
    setUtilisateur(null);
    setBioActivee(false);
  }, []);

  const mettreAJourProfil = useCallback(async (champs: Partial<Pick<Utilisateur, 'prenom' | 'nom' | 'email' | 'avatar' | 'localisation'>>) => {
    if (!utilisateur) return;
    const mis = { ...utilisateur, ...champs };
    await AsyncStorage.setItem(CLE_SESSION, JSON.stringify(mis));
    setUtilisateur(mis);
  }, [utilisateur]);

  const toggleBiometrie = useCallback(async (activer: boolean) => {
    await setBiometrieActivee(activer);
    setBioActivee(activer);
  }, []);

  const connecterBiometrie = useCallback(async (): Promise<boolean> => {
    const ok = await authentifierBiometrie();
    if (ok) {
      // La biométrie restaure la session locale ; le jeton JWT stocké est
      // réutilisé tant qu'il n'a pas expiré.
      const json = await AsyncStorage.getItem(CLE_SESSION);
      if (json) {
        const user = JSON.parse(json);
        setUtilisateur(user);
        await configurerNotifications();
        await demarrerTempsReel();
        return true;
      }
      return false;
    }
    return ok;
  }, []);

  return (
    <AuthContext.Provider value={{
      utilisateur, chargement, biometrieActivee, biometrieDispo,
      connecter, inscrire, deconnecter, mettreAJourProfil,
      toggleBiometrie, connecterBiometrie,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): ContexteAuth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
