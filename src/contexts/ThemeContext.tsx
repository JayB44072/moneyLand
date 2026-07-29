import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLE_THEME = '@ml_theme_mode';

export type ModeTheme = 'clair' | 'sombre' | 'systeme';
export type SchemaResolu = 'clair' | 'sombre';

// Palette de couleurs sémantiques par thème
export interface PaletteTheme {
  schema: SchemaResolu;
  primaire: string;
  accent: string;
  fond: string;        // arrière-plan des écrans
  surface: string;     // cartes / barres
  surface2: string;    // zones légèrement contrastées
  texte: string;
  texteSecondaire: string;
  texteFaible: string;
  bordure: string;
  entete: string;      // fond des en-têtes
  overlay: string;
  succes: string;
  erreur: string;
}

const CLAIR: PaletteTheme = {
  schema: 'clair',
  primaire: '#1A6B2F',
  accent: '#FF6F00',
  fond: '#F4F6F8',
  surface: '#FFFFFF',
  surface2: '#F5F6FA',
  texte: '#111111',
  texteSecondaire: '#666666',
  texteFaible: '#999999',
  bordure: '#E8E8E8',
  entete: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.5)',
  succes: '#388E3C',
  erreur: '#D32F2F',
};

const SOMBRE: PaletteTheme = {
  schema: 'sombre',
  primaire: '#33B15A',
  accent: '#FF9800',
  fond: '#0E1411',
  surface: '#1A211D',
  surface2: '#232B26',
  texte: '#F3F5F4',
  texteSecondaire: '#AEB6B1',
  texteFaible: '#7C847F',
  bordure: '#2C332E',
  entete: '#161C19',
  overlay: 'rgba(0,0,0,0.6)',
  succes: '#4CAF50',
  erreur: '#EF5350',
};

interface ContexteTheme {
  mode: ModeTheme;
  schema: SchemaResolu;
  C: PaletteTheme;
  definirMode: (mode: ModeTheme) => void;
  paletteDe: (schema: SchemaResolu) => PaletteTheme;
}

const ThemeContext = createContext<ContexteTheme | null>(null);

function resoudre(mode: ModeTheme): SchemaResolu {
  if (mode === 'systeme') return Appearance.getColorScheme() === 'dark' ? 'sombre' : 'clair';
  return mode;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ModeTheme>('clair');
  const [schema, setSchema] = useState<SchemaResolu>('clair');

  useEffect(() => {
    AsyncStorage.getItem(CLE_THEME).then(v => {
      const m = (v as ModeTheme) ?? 'clair';
      setMode(m);
      setSchema(resoudre(m));
    });
  }, []);

  // Suit les changements système quand le mode est "systeme"
  useEffect(() => {
    const sub = Appearance.addChangeListener(() => {
      if (mode === 'systeme') setSchema(resoudre('systeme'));
    });
    return () => sub.remove();
  }, [mode]);

  const definirMode = useCallback((m: ModeTheme) => {
    setMode(m);
    setSchema(resoudre(m));
    AsyncStorage.setItem(CLE_THEME, m);
  }, []);

  const paletteDe = useCallback((s: SchemaResolu) => (s === 'sombre' ? SOMBRE : CLAIR), []);
  const C = schema === 'sombre' ? SOMBRE : CLAIR;

  return (
    <ThemeContext.Provider value={{ mode, schema, C, definirMode, paletteDe }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ContexteTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme doit être utilisé dans ThemeProvider');
  return ctx;
}

export { CLAIR, SOMBRE };
