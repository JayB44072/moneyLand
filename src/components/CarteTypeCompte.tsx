import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import type { TypeCompte } from '../constants/typesComptes';

interface Props {
  type: TypeCompte;
  selectionne: boolean;
  dejaOuvert: boolean;
  onPress: () => void;
}

export default function CarteTypeCompte({ type, selectionne, dejaOuvert, onPress }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  return (
    <TouchableOpacity
      style={[s.carte, selectionne && s.carteSel, dejaOuvert && s.carteGrise]}
      onPress={onPress}
      activeOpacity={dejaOuvert ? 1 : 0.8}
    >
      <View style={[s.icone, { backgroundColor: selectionne ? C.primaire : type.couleur }]}>
        <Ionicons name={type.icone as any} size={24} color={selectionne ? '#fff' : type.couleurTexte} />
      </View>
      <View style={s.info}>
        <View style={s.rangee}>
          <Text style={[s.label, selectionne && { color: C.primaire }]}>{type.label}</Text>
          <View style={[s.badge, { backgroundColor: selectionne ? C.primaire : C.bordure }]}>
            <Text style={[s.badgeCode, { color: selectionne ? '#fff' : C.texteSecondaire }]}>{type.code}</Text>
          </View>
        </View>
        <Text style={s.desc}>{type.desc}</Text>
        {dejaOuvert && <Text style={s.dejaOuvert}>Déjà ouvert</Text>}
      </View>
      {selectionne && !dejaOuvert && (
        <Ionicons name="checkmark-circle" size={22} color={C.primaire} />
      )}
    </TouchableOpacity>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    carte: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 12, padding: 12,
      marginBottom: 8, borderWidth: 2, borderColor: 'transparent', gap: 12,
    },
    carteSel: { borderColor: C.primaire, backgroundColor: C.primaire + '12' },
    carteGrise: { opacity: 0.5 },
    icone: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    info: { flex: 1 },
    rangee: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
    label: { fontSize: 13, fontWeight: '700', color: C.texte },
    badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
    badgeCode: { fontSize: 10, fontWeight: '800' },
    desc: { fontSize: 11, color: C.texteSecondaire, lineHeight: 15 },
    dejaOuvert: { fontSize: 10, color: '#E65100', fontWeight: '600', marginTop: 2 },
  });
}
