import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Utilisateur, DonneesInscription } from '../types';
import {
  stockerMotDePasse, verifierMotDePasse, reinitialiserMotDePasse,
  getBiometrieActivee, setBiometrieActivee, biometrieDisponible,
  authentifierBiometrie, testerBiometrie, obtenirTypesBiometrie,
} from '../services/serviceSecurite';
import { configurerNotifications } from '../services/serviceNotifications';

const CLE_SESSION = '@moneyland_session';
const CLE_BIO_PROPOSE = '@ml_bio_propose';
// Dernier utilisateur connecté — persiste après déconnexion pour la connexion biométrique
const CLE_DERNIER = '@ml_dernier_user';
const CLES_A_EFFACER = ['@ml_comptes', '@ml_transactions', '@ml_credits', '@ml_epargnes', '@ml_assurances', '@ml_notifs'];
// Profil permanent par numéro — survit à la déconnexion
const CLE_COMPTE = (tel: string) => `@ml_compte_${tel.replace(/\D/g, '')}`;

interface ContexteAuth {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  biometrieActivee: boolean;
  biometrieDispo: boolean;
  connecter: (telephone: string, motDePasse: string) => Promise<void>;
  inscrire: (donnees: DonneesInscription) => Promise<void>;
  deconnecter: () => Promise<void>;
  mettreAJourProfil: (champs: Partial<Pick<Utilisateur, 'prenom' | 'nom' | 'email' | 'avatar' | 'localisation'>>) => Promise<void>;
  toggleBiometrie: (activer: boolean) => Promise<void>;
  connecterBiometrie: () => Promise<boolean>;
}

const AuthContext = createContext<ContexteAuth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);
  const [biometrieActivee, setBioActivee] = useState(false);
  const [biometrieDispo, setBioDispo] = useState(false);

  useEffect(() => {
    chargerSession();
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
      if (json) setUtilisateur(JSON.parse(json));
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
      if (actif) return; // déjà activée
      const dejaPropose = await AsyncStorage.getItem(CLE_BIO_PROPOSE);
      if (dejaPropose) return; // déjà proposé

      const type = await obtenirTypesBiometrie();
      await AsyncStorage.setItem(CLE_BIO_PROPOSE, 'true');

      // Petit délai pour laisser l'UI s'initialiser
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

  const connecter = useCallback(async (telephone: string, motDePasse: string) => {
    if (motDePasse.length < 6) throw new Error('Mot de passe trop court (minimum 6 caractères)');

    const telNormalise = telephone.replace(/\D/g, '');

    // Cherche le profil permanent enregistré pour ce numéro
    const jsonCompte = await AsyncStorage.getItem(CLE_COMPTE(telNormalise));
    if (!jsonCompte) throw new Error('Aucun compte trouvé pour ce numéro. Veuillez vous inscrire.');

    const user: Utilisateur = JSON.parse(jsonCompte);
    const ok = await verifierMotDePasse(telNormalise, motDePasse);
    if (!ok) throw new Error('Mot de passe incorrect');

    // Restaure la session et les données financières de cet utilisateur
    await AsyncStorage.setItem(CLE_SESSION, JSON.stringify(user));
    await AsyncStorage.setItem(CLE_DERNIER, telNormalise);
    setUtilisateur(user);
    await configurerNotifications();
    await proposerBiometrie(user.prenom);
  }, []);

  const inscrire = useCallback(async (donnees: DonneesInscription) => {
    await new Promise(r => setTimeout(r, 800));
    await AsyncStorage.multiRemove(CLES_A_EFFACER);
    await AsyncStorage.removeItem(CLE_BIO_PROPOSE);

    const user: Utilisateur = {
      id: `usr-${Date.now()}`,
      prenom: donnees.prenom,
      nom: donnees.nom,
      telephone: donnees.telephone,
      email: donnees.email,
      numeroMembre: `ML-2026-${Math.floor(Math.random() * 9000) + 1000}`,
      typeCompte: donnees.typeCompte,
      dateNaissance: donnees.dateNaissance,
      soldeTotal: 0,
    };

    const telNormalise = donnees.telephone.replace(/\D/g, '');
    await Promise.all([
      AsyncStorage.setItem(CLE_SESSION, JSON.stringify(user)),
      AsyncStorage.setItem(CLE_COMPTE(telNormalise), JSON.stringify(user)),
      AsyncStorage.setItem(CLE_DERNIER, telNormalise),
      stockerMotDePasse(telNormalise, donnees.motDePasse),
    ]);

    const notifBienvenue = [{
      id: `notif-${Date.now()}`,
      titre: 'Bienvenue chez Moneyland Finances !',
      message: `Bonjour ${donnees.prenom}, votre compte est activé. Ouvrez votre premier compte bancaire pour commencer.`,
      date: new Date().toISOString(),
      lu: false,
      icone: 'checkmark-circle-outline',
      couleur: '#1A6B2F',
    }];
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifBienvenue));

    setUtilisateur(user);
    await configurerNotifications();
    await proposerBiometrie(donnees.prenom);
  }, []);

  const deconnecter = useCallback(async () => {
    await AsyncStorage.multiRemove([CLE_SESSION, ...CLES_A_EFFACER]);
    setUtilisateur(null);
    setBioActivee(false);
  }, []);

  const mettreAJourProfil = useCallback(async (champs: Partial<Pick<Utilisateur, 'prenom' | 'nom' | 'email' | 'avatar' | 'localisation'>>) => {
    if (!utilisateur) return;
    const mis = { ...utilisateur, ...champs };
    const telNormalise = utilisateur.telephone.replace(/\D/g, '');
    await Promise.all([
      AsyncStorage.setItem(CLE_SESSION, JSON.stringify(mis)),
      AsyncStorage.setItem(CLE_COMPTE(telNormalise), JSON.stringify(mis)),
    ]);
    setUtilisateur(mis);
  }, [utilisateur]);

  const toggleBiometrie = useCallback(async (activer: boolean) => {
    await setBiometrieActivee(activer);
    setBioActivee(activer);
  }, []);

  const connecterBiometrie = useCallback(async (): Promise<boolean> => {
    const ok = await authentifierBiometrie();
    if (ok) {
      // Session courante, sinon on restaure le dernier utilisateur connecté
      let json = await AsyncStorage.getItem(CLE_SESSION);
      if (!json) {
        const dernier = await AsyncStorage.getItem(CLE_DERNIER);
        if (dernier) json = await AsyncStorage.getItem(CLE_COMPTE(dernier));
      }
      if (json) {
        const user = JSON.parse(json);
        await AsyncStorage.setItem(CLE_SESSION, JSON.stringify(user));
        setUtilisateur(user);
        await configurerNotifications();
      }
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
