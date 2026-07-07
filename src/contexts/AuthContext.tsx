import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Utilisateur, DonneesInscription } from '../types';
import { UTILISATEUR_MOCK } from '../services/mockData';

const CLE_SESSION = '@moneyland_session';

interface ContexteAuth {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  connecter: (telephone: string, motDePasse: string) => Promise<void>;
  inscrire: (donnees: DonneesInscription) => Promise<void>;
  deconnecter: () => Promise<void>;
}

const AuthContext = createContext<ContexteAuth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    chargerSession();
  }, []);

  async function chargerSession() {
    try {
      const json = await AsyncStorage.getItem(CLE_SESSION);
      if (json) {
        setUtilisateur(JSON.parse(json));
      }
    } catch {
      // session invalide
    } finally {
      setChargement(false);
    }
  }

  const connecter = useCallback(async (identifiant: string, motDePasse: string) => {
    await new Promise(r => setTimeout(r, 800));
    if (motDePasse.length < 6) {
      throw new Error('Mot de passe trop court (minimum 6 caractères)');
    }
    // Réutilise les données déjà enregistrées (inscription) si elles existent
    const json = await AsyncStorage.getItem(CLE_SESSION);
    const userExistant: Utilisateur | null = json ? JSON.parse(json) : null;
    const user: Utilisateur = userExistant ?? {
      id: `usr-${Date.now()}`,
      prenom: '',
      nom: '',
      telephone: identifiant,
      email: identifiant.includes('@') ? identifiant : undefined,
      numeroMembre: `ML-2026-${Math.floor(Math.random() * 9000) + 1000}`,
      typeCompte: 'Usager',
      soldeTotal: 0,
    };
    await AsyncStorage.setItem(CLE_SESSION, JSON.stringify(user));
    setUtilisateur(user);
  }, []);

  const inscrire = useCallback(async (donnees: DonneesInscription) => {
    await new Promise(r => setTimeout(r, 1000));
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
    await AsyncStorage.setItem(CLE_SESSION, JSON.stringify(user));
    setUtilisateur(user);
  }, []);

  const deconnecter = useCallback(async () => {
    await AsyncStorage.removeItem(CLE_SESSION);
    setUtilisateur(null);
  }, []);

  return (
    <AuthContext.Provider value={{ utilisateur, chargement, connecter, inscrire, deconnecter }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): ContexteAuth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
