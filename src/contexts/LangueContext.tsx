import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRADUCTIONS, type Langue } from '../i18n/traductions';

const CLE_LANGUE = '@ml_langue';

interface ContexteLangue {
  langue: Langue;
  definirLangue: (l: Langue) => void;
  t: (cle: string, remplacements?: Record<string, string | number>) => string;
}

const LangueContext = createContext<ContexteLangue | null>(null);

export function LangueProvider({ children }: { children: React.ReactNode }) {
  const [langue, setLangue] = useState<Langue>('fr');

  useEffect(() => {
    AsyncStorage.getItem(CLE_LANGUE).then(v => {
      if (v === 'fr' || v === 'en') setLangue(v);
    });
  }, []);

  const definirLangue = useCallback((l: Langue) => {
    setLangue(l);
    AsyncStorage.setItem(CLE_LANGUE, l);
  }, []);

  const t = useCallback((cle: string, remplacements?: Record<string, string | number>) => {
    let texte = TRADUCTIONS[langue][cle] ?? TRADUCTIONS.fr[cle] ?? cle;
    if (remplacements) {
      for (const [k, val] of Object.entries(remplacements)) {
        texte = texte.replace(new RegExp(`\\{${k}\\}`, 'g'), String(val));
      }
    }
    return texte;
  }, [langue]);

  return (
    <LangueContext.Provider value={{ langue, definirLangue, t }}>
      {children}
    </LangueContext.Provider>
  );
}

export function useLangue(): ContexteLangue {
  const ctx = useContext(LangueContext);
  if (!ctx) throw new Error('useLangue doit être utilisé dans LangueProvider');
  return ctx;
}
