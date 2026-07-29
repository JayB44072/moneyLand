import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirDividendes, totalDividendesVerses } from '../../services/servicePartsSociales';
import type { DividendePart } from '../../types';

export default function EcranDividendesParts() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [dividendes, setDividendes] = useState<DividendePart[]>([]);

  useFocusEffect(useCallback(() => { obtenirDividendes().then(setDividendes); }, []));

  const total = totalDividendesVerses(dividendes);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Mes dividendes</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={dividendes}
        keyExtractor={d => d.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={s.totalCard}>
            <Text style={s.totalLabel}>Total dividendes reçus</Text>
            <Text style={s.totalMontant}>{formatMonnaie(total)}</Text>
            <View style={s.badge}>
              <Ionicons name="checkmark" size={12} color="#fff" />
              <Text style={s.badgeTxt}>Versé</Text>
            </View>
          </View>
        }
        renderItem={({ item: d }) => (
          <TouchableOpacity
            style={s.carte}
            onPress={() => router.push({ pathname: '/parts-detail-dividende', params: { id: d.id } } as any)}
          >
            <View style={s.carteTop}>
              <View>
                <Text style={s.periode}>{d.periode}</Text>
                <Text style={s.nbParts}>{d.nombreParts} parts</Text>
              </View>
              <Text style={s.montant}>{formatMonnaie(d.montant)}</Text>
            </View>
            <View style={s.carteBottom}>
              <Text style={s.taux}>Taux : {d.tauxDividende}%</Text>
              <Text style={s.dateTxt}>{new Date(d.date).toLocaleDateString('fr-FR')}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={s.vide}>
            <Ionicons name="trending-up-outline" size={56} color={C.bordure} />
            <Text style={s.videTexte}>Aucun dividende pour l'instant</Text>
            <Text style={s.videDesc}>Les dividendes sont versés périodiquement selon le taux défini.</Text>
          </View>
        }
      />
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
    totalCard: {
      backgroundColor: C.primaire, borderRadius: 20, padding: 20, marginBottom: 20, alignItems: 'center',
    },
    totalLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 4 },
    totalMontant: { color: '#fff', fontSize: 28, fontWeight: '900' },
    badge: {
      flexDirection: 'row', gap: 4, alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8,
    },
    badgeTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
    carte: {
      backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    carteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    periode: { fontSize: 14, fontWeight: '800', color: C.texte },
    nbParts: { fontSize: 13, color: C.texteSecondaire, marginTop: 2 },
    montant: { fontSize: 18, fontWeight: '900', color: C.primaire },
    carteBottom: { flexDirection: 'row', justifyContent: 'space-between' },
    taux: { fontSize: 12, color: C.texteSecondaire },
    dateTxt: { fontSize: 12, color: C.texteSecondaire },
    vide: { alignItems: 'center', paddingTop: 60, gap: 12 },
    videTexte: { fontSize: 15, fontWeight: '700', color: C.texteSecondaire },
    videDesc: { fontSize: 13, color: C.texteFaible, textAlign: 'center', paddingHorizontal: 20 },
  });
}
