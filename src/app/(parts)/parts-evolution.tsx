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
import { obtenirSouscriptions, VALEUR_UNITAIRE_PART } from '../../services/servicePartsSociales';
import type { SouscriptionPart } from '../../types';

const { width } = Dimensions.get('window');
const MOIS_FR = ['Jan.','Fév.','Mars','Avr.','Mai','Juin','Juil.','Août','Sep.','Oct.','Nov.','Déc.'];

export default function EcranEvolutionParts() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [souscriptions, setSouscriptions] = useState<SouscriptionPart[]>([]);

  useFocusEffect(useCallback(() => { obtenirSouscriptions().then(setSouscriptions); }, []));

  const parMois = MOIS_FR.map((mois, i) => {
    const nb = souscriptions
      .filter(souscr => souscr.statut === 'valide' && new Date(souscr.date).getMonth() === i && new Date(souscr.date).getFullYear() === new Date().getFullYear())
      .reduce((acc, p) => acc + p.nombreParts, 0);
    return { mois, nb };
  });

  const maxNb = Math.max(...parMois.map(m => m.nb), 1);
  const nbTotal = souscriptions.filter(souscr => souscr.statut === 'valide').reduce((acc, p) => acc + p.nombreParts, 0);
  const BAR_W = (width - 32 - 6 * 11) / 12;
  const BAR_MAX_H = 100;

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Évolution de mes parts</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={s.totalCard}>
          <Text style={s.totalLabel}>Parts actuelles</Text>
          <Text style={s.totalParts}>{nbTotal} parts</Text>
          <Text style={s.totalVal}>{formatMonnaie(nbTotal * VALEUR_UNITAIRE_PART)}</Text>
        </View>

        <Text style={s.titreSec}>Souscriptions par mois (année en cours)</Text>
        <View style={s.graphCard}>
          <View style={s.barres}>
            {parMois.map(({ mois, nb }) => {
              const h = nb > 0 ? Math.max(20, (nb / maxNb) * BAR_MAX_H) : 4;
              return (
                <View key={mois} style={s.barCol}>
                  <Text style={s.barVal}>{nb > 0 ? nb : ''}</Text>
                  <View style={[s.barre, { height: h, backgroundColor: nb > 0 ? C.primaire : C.bordure }]} />
                  <Text style={s.barMois}>{mois}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <Text style={s.titreSec}>Détail mensuel</Text>
        {souscriptions.length === 0 ? (
          <View style={s.vide}>
            <Text style={s.videTexte}>Aucune souscription pour l'instant</Text>
          </View>
        ) : (
          parMois.filter(m => m.nb > 0).map(({ mois, nb }) => (
            <View key={mois} style={s.ligne}>
              <Text style={s.ligneMois}>{mois} {new Date().getFullYear()}</Text>
              <Text style={s.ligneNb}>{nb} part{nb > 1 ? 's' : ''}</Text>
            </View>
          ))
        )}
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
    totalCard: {
      backgroundColor: C.primaire, borderRadius: 20, padding: 20, marginBottom: 20, alignItems: 'center',
    },
    totalLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 4 },
    totalParts: { color: '#fff', fontSize: 32, fontWeight: '900' },
    totalVal: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
    titreSec: { fontSize: 14, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.3, marginBottom: 14 },
    graphCard: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    barres: { flexDirection: 'row', alignItems: 'flex-end', height: 130 },
    barCol: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 2 },
    barVal: { fontSize: 9, fontWeight: '700', color: C.primaire },
    barre: { width: '100%', borderRadius: 4 },
    barMois: { fontSize: 8, color: C.texteSecondaire, fontWeight: '600', textAlign: 'center' },
    ligne: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    ligneMois: { fontSize: 14, fontWeight: '600', color: C.texte },
    ligneNb: { fontSize: 14, fontWeight: '800', color: C.primaire },
    vide: { alignItems: 'center', paddingVertical: 30 },
    videTexte: { fontSize: 14, color: C.texteFaible },
  });
}
