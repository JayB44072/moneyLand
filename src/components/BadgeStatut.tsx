import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Couleurs } from '../constants/couleurs';

type Statut = 'actif' | 'rembourse' | 'en_retard' | 'en_attente' | 'active' | 'expiree' | 'suspendue' | 'effectue' | 'echoue';

const CONFIG: Record<Statut, { couleur: string; fond: string; label: string }> = {
  actif: { couleur: Couleurs.succes, fond: '#E8F5E9', label: 'Actif' },
  active: { couleur: Couleurs.succes, fond: '#E8F5E9', label: 'Active' },
  rembourse: { couleur: '#1565C0', fond: '#E3F2FD', label: 'Remboursé' },
  en_retard: { couleur: Couleurs.erreur, fond: '#FFEBEE', label: 'En retard' },
  en_attente: { couleur: '#F57C00', fond: '#FFF3E0', label: 'En attente' },
  expiree: { couleur: Couleurs.texteSecondaire, fond: '#F5F5F5', label: 'Expirée' },
  suspendue: { couleur: '#F57C00', fond: '#FFF3E0', label: 'Suspendue' },
  effectue: { couleur: Couleurs.succes, fond: '#E8F5E9', label: 'Effectué' },
  echoue: { couleur: Couleurs.erreur, fond: '#FFEBEE', label: 'Échoué' },
};

interface Props {
  statut: Statut;
}

export default function BadgeStatut({ statut }: Props) {
  const config = CONFIG[statut] ?? { couleur: Couleurs.texteSecondaire, fond: '#F5F5F5', label: statut };
  return (
    <View style={[styles.badge, { backgroundColor: config.fond }]}>
      <Text style={[styles.texte, { color: config.couleur }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
