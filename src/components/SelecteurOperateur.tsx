import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

export type Operateur = 'MTN' | 'ORANGE';

const MTN_LOGO    = require('../../assets/images/mtn.png');
const ORANGE_LOGO = require('../../assets/images/orange.png');

const OPERATEURS: { id: Operateur; nom: string }[] = [
  { id: 'MTN', nom: 'MTN MoMo' },
  { id: 'ORANGE', nom: 'Orange Money' },
];

interface Props {
  valeur: Operateur;
  onChange: (op: Operateur) => void;
}

export default function SelecteurOperateur({ valeur, onChange }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  return (
    <View style={s.rangee}>
      {OPERATEURS.map(op => (
        <TouchableOpacity
          key={op.id}
          style={[s.carte, valeur === op.id && s.carteSel]}
          onPress={() => onChange(op.id)}
          activeOpacity={0.8}
        >
          <Image source={op.id === 'MTN' ? MTN_LOGO : ORANGE_LOGO} style={s.logo} contentFit="contain" />
          <Text style={[s.nom, valeur === op.id && { color: C.primaire }]}>{op.nom}</Text>
          {valeur === op.id && (
            <Ionicons name="checkmark-circle" size={18} color={C.primaire} style={s.check} />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function logoOperateur(op: Operateur) {
  return op === 'MTN' ? MTN_LOGO : ORANGE_LOGO;
}

export function ussdOperateur(op: Operateur) {
  return op === 'MTN' ? '*126#' : '*150*50#';
}

export function instructionsOperateur(op: Operateur) {
  return op === 'MTN'
    ? 'Sélectionnez "Payer" → "Marchand" → entrez le code Moneyland et le montant'
    : 'Sélectionnez "Paiement marchand" → entrez le code Moneyland et le montant';
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    rangee: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    carte: {
      flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 14,
      alignItems: 'center', borderWidth: 2, borderColor: 'transparent', gap: 6,
    },
    carteSel: { borderColor: C.primaire, backgroundColor: C.primaire + '12' },
    logo: { width: 60, height: 40 },
    nom: { fontSize: 12, fontWeight: '700', color: C.texteSecondaire },
    check: { position: 'absolute', top: 8, right: 8 },
  });
}
