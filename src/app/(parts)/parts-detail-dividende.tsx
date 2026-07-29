import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirDividendes } from '../../services/servicePartsSociales';
import type { DividendePart } from '../../types';

export default function EcranDetailDividende() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [item, setItem] = useState<DividendePart | null>(null);

  useEffect(() => {
    obtenirDividendes().then(list => setItem(list.find(d => d.id === id) ?? null));
  }, [id]);

  if (!item) return <View style={[s.conteneur, { paddingTop: topPad }]} />;

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Détail dividende</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={s.content}>
        <Text style={s.montant}>{formatMonnaie(item.montant)}</Text>
        <View style={s.badge}>
          <Ionicons name="checkmark" size={14} color="#fff" />
          <Text style={s.badgeTxt}>Versé</Text>
        </View>
        <View style={s.card}>
          {[
            { k: 'Date',            v: new Date(item.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) },
            { k: 'Période',         v: item.periode },
            { k: 'Nombre de parts', v: `${item.nombreParts} parts` },
            { k: 'Taux dividende',  v: `${item.tauxDividende}%` },
            { k: 'Méthode',         v: item.methode },
            { k: 'Montant',         v: formatMonnaie(item.montant) },
          ].map(({ k, v }) => (
            <View key={k} style={s.ligne}>
              <Text style={s.cle}>{k}</Text>
              <Text style={s.val}>{v}</Text>
            </View>
          ))}
        </View>
        <TouchableOpacity style={s.btn}>
          <Ionicons name="download-outline" size={18} color={C.primaire} />
          <Text style={s.btnTxt}>Télécharger le reçu</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 14,
      backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    content: { padding: 16, alignItems: 'center' },
    montant: { fontSize: 32, fontWeight: '900', color: C.primaire, marginBottom: 8, marginTop: 16 },
    badge: {
      flexDirection: 'row', gap: 4, alignItems: 'center',
      backgroundColor: C.succes, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 20,
    },
    badgeTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
    card: {
      width: '100%', backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    ligne: {
      flexDirection: 'row', justifyContent: 'space-between',
      paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    cle: { fontSize: 13, color: C.texteSecondaire },
    val: { fontSize: 13, fontWeight: '700', color: C.texte },
    btn: {
      width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.surface, borderRadius: 12, padding: 14,
      borderWidth: 1.5, borderColor: C.primaire,
    },
    btnTxt: { color: C.primaire, fontWeight: '700', fontSize: 14 },
  });
}
