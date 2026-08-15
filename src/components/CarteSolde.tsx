import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DegradeVertClair } from '../constants/couleurs';
import { formatMonnaie } from '../utils/formatMonnaie';
import Tactile from './Tactile';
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
      style={s.carte}
    >
      <View style={s.entete}>
        <View style={s.pastilleType}>
          <Text style={s.typeCarte}>{compte.type}</Text>
        </View>
        <Tactile onPress={() => setAfficher(v => !v)} style={s.boutonOeil} intensite={0.88}>
          <Ionicons
            name={afficher ? 'eye-outline' : 'eye-off-outline'}
            size={20}
            color="#fff"
          />
        </Tactile>
      </View>

      <Text style={s.numero}>{numeroMasque}</Text>

      <View style={s.soldeConteneur}>
        <Text style={s.labelSolde}>Solde disponible</Text>
        <Text style={s.solde}>
          {afficher ? formatMonnaie(compte.solde) : '••• ••• FCFA'}
        </Text>
      </View>

      <View style={s.cercle1} />
      <View style={s.cercle2} />
    </LinearGradient>
  );
}

const s = StyleSheet.create({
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
  // Type du compte en pilule translucide plutôt qu'en texte nu : il se
  // détache du dégradé sans avoir besoin d'être plus gros.
  pastilleType: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  typeCarte: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  boutonOeil: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  numero: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    letterSpacing: 2,
    marginBottom: 20,
    fontFamily: 'monospace',
  },
  soldeConteneur: { marginTop: 'auto' },
  labelSolde: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginBottom: 4 },
  solde: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 0.5 },
  cercle1: {
    position: 'absolute', width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.06)', right: -30, top: -40,
  },
  cercle2: {
    position: 'absolute', width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.04)', right: 60, bottom: -30,
  },
});
