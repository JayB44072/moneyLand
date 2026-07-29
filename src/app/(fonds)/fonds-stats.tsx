import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import {
  obtenirSoldeFonds, obtenirContributions, obtenirDemandes,
  totalContributions, totalAidesAccordees,
} from '../../services/serviceFondsSolidarite';
import type { ContributionFonds, DemandeAide } from '../../types';

const MOIS_FR = ['Jan.','Fév.','Mars','Avr.','Mai','Juin','Juil.','Août','Sep.','Oct.','Nov.','Déc.'];

export default function EcranFondsStats() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [solde, setSolde] = useState(0);
  const [contributions, setContributions] = useState<ContributionFonds[]>([]);
  const [demandes, setDemandes] = useState<DemandeAide[]>([]);

  useFocusEffect(useCallback(() => {
    Promise.all([
      obtenirSoldeFonds().then(setSolde),
      obtenirContributions().then(setContributions),
      obtenirDemandes().then(setDemandes),
    ]);
  }, []));

  const totalContribs = totalContributions(contributions);
  const totalAides = totalAidesAccordees(demandes);

  const parMois = MOIS_FR.map((mois, i) => {
    const total = contributions
      .filter(c => new Date(c.date).getMonth() === i && new Date(c.date).getFullYear() === new Date().getFullYear())
      .reduce((acc, c) => acc + c.montant, 0);
    return { mois, total };
  });
  const maxMois = Math.max(...parMois.map(m => m.total), 1);

  const METHODES = ['Espèces', 'Mobile Money', 'Virement'] as const;
  const parMethode = METHODES.map(m => ({
    methode: m,
    total: contributions.filter(c => c.methode === m).reduce((acc, c) => acc + c.montant, 0),
  }));

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Statistiques du fonds</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* KPIs */}
        <View style={s.kpiRow}>
          <View style={[s.kpiCard, { backgroundColor: C.primaire }]}>
            <Text style={s.kpiLabelWhite}>Solde fonds</Text>
            <Text style={s.kpiValWhite}>{formatMonnaie(solde)}</Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={s.kpiLabel}>Mes contributions</Text>
            <Text style={[s.kpiVal, { color: C.primaire }]}>{formatMonnaie(totalContribs)}</Text>
          </View>
        </View>
        <View style={s.kpiRow}>
          <View style={s.kpiCard}>
            <Text style={s.kpiLabel}>Aides reçues</Text>
            <Text style={[s.kpiVal, { color: C.succes }]}>{formatMonnaie(totalAides)}</Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={s.kpiLabel}>Demandes</Text>
            <Text style={s.kpiVal}>{demandes.length}</Text>
          </View>
        </View>

        {/* Graphique */}
        <Text style={s.titreSec}>Contributions par mois</Text>
        <View style={s.graphCard}>
          <View style={s.barres}>
            {parMois.map(({ mois, total }) => {
              const h = total > 0 ? Math.max(16, (total / maxMois) * 90) : 4;
              return (
                <View key={mois} style={s.barCol}>
                  <View style={[s.barre, { height: h, backgroundColor: total > 0 ? C.primaire : C.bordure }]} />
                  <Text style={s.barMois}>{mois}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Par méthode */}
        <Text style={s.titreSec}>Par méthode de paiement</Text>
        {parMethode.map(({ methode, total }) => {
          const pct = totalContribs > 0 ? (total / totalContribs) * 100 : 0;
          return (
            <View key={methode} style={s.methodeCard}>
              <View style={s.methodeRow}>
                <Text style={s.methodeNom}>{methode}</Text>
                <Text style={s.methodeVal}>{formatMonnaie(total)} ({pct.toFixed(0)}%)</Text>
              </View>
              <View style={s.barreFond}>
                <View style={[s.barreRemplie, { width: `${pct}%` as any }]} />
              </View>
            </View>
          );
        })}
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
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    kpiRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    kpiCard: {
      flex: 1, borderRadius: 16, padding: 14, backgroundColor: C.surface,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    kpiLabelWhite: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginBottom: 4 },
    kpiValWhite: { color: '#fff', fontSize: 16, fontWeight: '900' },
    kpiLabel: { color: C.texteSecondaire, fontSize: 12, marginBottom: 4 },
    kpiVal: { color: C.texte, fontSize: 16, fontWeight: '900' },
    titreSec: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.3, marginBottom: 12, marginTop: 8 },
    graphCard: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    barres: { flexDirection: 'row', alignItems: 'flex-end', height: 110 },
    barCol: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 2 },
    barre: { width: '100%', borderRadius: 3 },
    barMois: { fontSize: 8, color: C.texteSecondaire, textAlign: 'center', fontWeight: '600' },
    methodeCard: {
      backgroundColor: C.surface, borderRadius: 12, padding: 14, marginBottom: 8,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    methodeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    methodeNom: { fontSize: 14, fontWeight: '600', color: C.texte },
    methodeVal: { fontSize: 13, fontWeight: '700', color: C.primaire },
    barreFond: { height: 8, backgroundColor: C.bordure, borderRadius: 4, overflow: 'hidden' },
    barreRemplie: { height: '100%', backgroundColor: C.primaire, borderRadius: 4 },
  });
}
