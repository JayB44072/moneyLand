import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, Dimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirCollectes, collectesDuMois, totalCollectes } from '../../services/serviceCollectes';
import type { Collecte } from '../../types';

const { width } = Dimensions.get('window');
const METHODES = ['Espèces', 'Mobile Money', 'Virement'] as const;

export default function EcranStatsCollectes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [collectes, setCollectes] = useState<Collecte[]>([]);
  const [periode, setPeriode] = useState<'mois' | 'annee'>('mois');

  useFocusEffect(useCallback(() => { obtenirCollectes().then(setCollectes); }, []));

  const COULEURS_METHODE = [C.primaire, '#FF9800', '#2196F3'];

  const filtrees = periode === 'mois' ? collectesDuMois(collectes) : collectes;
  const total = totalCollectes(filtrees);
  const nb = filtrees.length;
  const moy = nb > 0 ? Math.round(total / nb) : 0;

  const parMethode = METHODES.map(m => ({
    methode: m,
    montant: filtrees.filter(c => c.methode === m).reduce((acc, c) => acc + c.montant, 0),
    nb: filtrees.filter(c => c.methode === m).length,
  }));

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Statistiques</Text>
        <View style={s.periodeRow}>
          {(['mois', 'annee'] as const).map(p => (
            <TouchableOpacity
              key={p}
              style={[s.periodeBtn, periode === p && s.periodeBtnActif]}
              onPress={() => setPeriode(p)}
            >
              <Text style={[s.periodeTxt, periode === p && s.periodeTxtActif]}>
                {p === 'mois' ? 'Ce mois' : 'Année'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={s.kpiRow}>
          <View style={s.kpiCard}>
            <Text style={s.kpiLabel}>Total collecté</Text>
            <Text style={s.kpiVal}>{formatMonnaie(total)}</Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={s.kpiLabel}>Nb collectes</Text>
            <Text style={s.kpiVal}>{nb}</Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={s.kpiLabel}>Moyenne / jour</Text>
            <Text style={s.kpiVal}>{moy.toLocaleString('fr-FR')} XAF</Text>
          </View>
        </View>

        <Text style={s.titreSec}>Par méthode</Text>
        {parMethode.map((m, i) => {
          const pct = total > 0 ? Math.round((m.montant / total) * 100) : 0;
          return (
            <View key={m.methode} style={s.methodeCard}>
              <View style={[s.methodePuce, { backgroundColor: COULEURS_METHODE[i] }]} />
              <View style={{ flex: 1 }}>
                <View style={s.methodeRow}>
                  <Text style={s.methodeNom}>{m.methode}</Text>
                  <Text style={s.methodePct}>{pct}%</Text>
                </View>
                <View style={s.barWrap}>
                  <View style={[s.barFill, { width: `${pct}%` as any, backgroundColor: COULEURS_METHODE[i] }]} />
                </View>
                <Text style={s.methodeDetail}>{m.nb} collecte{m.nb > 1 ? 's' : ''} · {m.montant.toLocaleString('fr-FR')} XAF</Text>
              </View>
            </View>
          );
        })}

        <View style={s.legendeRow}>
          {parMethode.map((m, i) => {
            const pct = total > 0 ? Math.round((m.montant / total) * 100) : 0;
            return (
              <View key={m.methode} style={s.legendeItem}>
                <View style={[s.legendePuce, { backgroundColor: COULEURS_METHODE[i] }]} />
                <Text style={s.legendeTxt}>{m.methode} {pct}%</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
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
      flexWrap: 'wrap', gap: 8,
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    periodeRow: { flexDirection: 'row', gap: 6 },
    periodeBtn: {
      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
      backgroundColor: C.bordure,
    },
    periodeBtnActif: { backgroundColor: C.primaire },
    periodeTxt: { fontSize: 12, fontWeight: '700', color: C.texteSecondaire },
    periodeTxtActif: { color: '#fff' },
    kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    kpiCard: {
      flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 12, alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    kpiLabel: { fontSize: 11, color: C.texteSecondaire, marginBottom: 4, textAlign: 'center' },
    kpiVal: { fontSize: 13, fontWeight: '900', color: C.texte, textAlign: 'center' },
    titreSec: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 12 },
    methodeCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 10,
    },
    methodePuce: { width: 12, height: 12, borderRadius: 6 },
    methodeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    methodeNom: { fontSize: 14, fontWeight: '700', color: C.texte },
    methodePct: { fontSize: 14, fontWeight: '800', color: C.texteSecondaire },
    barWrap: { height: 6, backgroundColor: C.bordure, borderRadius: 3, marginBottom: 4 },
    barFill: { height: 6, borderRadius: 3 },
    methodeDetail: { fontSize: 12, color: C.texteSecondaire },
    legendeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16, justifyContent: 'center' },
    legendeItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendePuce: { width: 10, height: 10, borderRadius: 5 },
    legendeTxt: { fontSize: 13, color: C.texteSecondaire, fontWeight: '600' },
  });
}
