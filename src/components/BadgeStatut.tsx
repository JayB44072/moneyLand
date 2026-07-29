import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

type Statut = 'actif' | 'rembourse' | 'en_retard' | 'en_attente' | 'active' | 'expiree' | 'suspendue' | 'effectue' | 'echoue';

interface Props {
  statut: Statut;
}

export default function BadgeStatut({ statut }: Props) {
  const { C } = useTheme();

  const CONFIG: Record<Statut, { couleur: string; fond: string; label: string }> = {
    actif:      { couleur: C.succes,          fond: C.succes + '20',  label: 'Actif' },
    active:     { couleur: C.succes,          fond: C.succes + '20',  label: 'Active' },
    rembourse:  { couleur: '#1565C0',          fond: '#E3F2FD',        label: 'Remboursé' },
    en_retard:  { couleur: C.erreur,           fond: C.erreur + '20',  label: 'En retard' },
    en_attente: { couleur: '#F57C00',           fond: '#FFF3E0',        label: 'En attente' },
    expiree:    { couleur: C.texteSecondaire,   fond: C.fond,           label: 'Expirée' },
    suspendue:  { couleur: '#F57C00',           fond: '#FFF3E0',        label: 'Suspendue' },
    effectue:   { couleur: C.succes,            fond: C.succes + '20',  label: 'Effectué' },
    echoue:     { couleur: C.erreur,            fond: C.erreur + '20',  label: 'Échoué' },
  };

  const config = CONFIG[statut] ?? { couleur: C.texteSecondaire, fond: C.fond, label: statut };

  return (
    <View style={[s.badge, { backgroundColor: config.fond }]}>
      <Text style={[s.texte, { color: config.couleur }]}>{config.label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  texte: {
    fontSize: 12,
    fontWeight: '700',
  },
});
