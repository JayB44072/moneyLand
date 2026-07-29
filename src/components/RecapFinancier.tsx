import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

interface Ligne { label: string; montant: number; couleur?: string; }

interface Props {
  lignes: Ligne[];
  total: { label: string; montant: number };
}

export default function RecapFinancier({ lignes, total }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  return (
    <View style={s.boite}>
      {lignes.map((l, i) => (
        <View key={i} style={s.rangee}>
          <Text style={s.libelle}>{l.label}</Text>
          <Text style={[s.montant, l.couleur ? { color: l.couleur } : null]}>
            {l.montant > 0 ? '' : '−'}{Math.abs(l.montant).toLocaleString('fr-FR')} FCFA
          </Text>
        </View>
      ))}
      <View style={s.sep} />
      <View style={s.rangee}>
        <Text style={s.totalLabel}>{total.label}</Text>
        <Text style={s.totalVal}>{total.montant.toLocaleString('fr-FR')} FCFA</Text>
      </View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    boite: { backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16 },
    rangee: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    libelle: { fontSize: 13, color: C.texteSecondaire },
    montant: { fontSize: 13, fontWeight: '600', color: C.texte },
    sep: { height: 1, backgroundColor: C.bordure, marginVertical: 8 },
    totalLabel: { fontSize: 14, fontWeight: '800', color: C.texte },
    totalVal: { fontSize: 15, fontWeight: '800', color: C.primaire },
  });
}
