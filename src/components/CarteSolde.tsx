import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs, DegradeVertClair } from '../constants/couleurs';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { Compte } from '../types';

interface Props {
  compte: Compte;
  afficherSolde?: boolean;
}

export default function CarteSolde({ compte, afficherSolde: afficherInitial = true }: Props) {
  const [afficher, setAfficher] = useState(afficherInitial);
  const numeroMasque = `••• ••• ••• ${compte.numero.slice(-4)}`;

  return (
    <LinearGradient
      colors={DegradeVertClair}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.carte}
    >
      {/* En-tête */}
      <View style={styles.entete}>
        <Text style={styles.typeCarte}>{compte.type}</Text>
        <TouchableOpacity onPress={() => setAfficher(v => !v)}>
          <Ionicons
            name={afficher ? 'eye-outline' : 'eye-off-outline'}
            size={22}
            color={Couleurs.blanc}
          />
        </TouchableOpacity>
      </View>

      {/* Numéro */}
      <Text style={styles.numero}>{numeroMasque}</Text>

      {/* Solde */}
      <View style={styles.soldeConteneur}>
        <Text style={styles.labelSolde}>Solde disponible</Text>
        <Text style={styles.solde}>
          {afficher ? formatMonnaie(compte.solde) : '••• ••• FCFA'}
        </Text>
      </View>

      {/* Décorations */}
      <View style={styles.cercle1} />
      <View style={styles.cercle2} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  carte: {
    borderRadius: 20,
    padding: 24,
    minHeight: 180,
    overflow: 'hidden',
    position: 'relative',
  },
  entete: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  typeCarte: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  numero: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    letterSpacing: 2,
    marginBottom: 20,
    fontFamily: 'monospace',
  },
  soldeConteneur: {
    marginTop: 'auto',
  },
  labelSolde: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginBottom: 4,
  },
  solde: {
    color: Couleurs.blanc,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cercle1: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.06)',
    right: -30,
    top: -40,
  },
  cercle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.04)',
    right: 60,
    bottom: -30,
  },
});
