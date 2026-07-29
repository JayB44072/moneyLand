import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { obtenirCollectes } from '../../services/serviceCollectes';
import type { Collecte } from '../../types';

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MOIS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

function premierJourDuMois(annee: number, mois: number): number {
  const j = new Date(annee, mois, 1).getDay();
  return j === 0 ? 6 : j - 1;
}

export default function EcranCalendrierCollectes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [collectes, setCollectes] = useState<Collecte[]>([]);
  const [moisActuel, setMoisActuel] = useState(new Date());
  const [jourSelectionne, setJourSelectionne] = useState<number | null>(null);

  useFocusEffect(useCallback(() => { obtenirCollectes().then(setCollectes); }, []));

  const annee = moisActuel.getFullYear();
  const mois = moisActuel.getMonth();
  const nbJours = new Date(annee, mois + 1, 0).getDate();
  const decalage = premierJourDuMois(annee, mois);

  function collectesDuJourNum(j: number): Collecte[] {
    return collectes.filter(c => {
      const d = new Date(c.date);
      return d.getDate() === j && d.getMonth() === mois && d.getFullYear() === annee;
    });
  }

  const collectesJourSelectionne = jourSelectionne ? collectesDuJourNum(jourSelectionne) : [];

  function changerMois(delta: number) {
    const nouveau = new Date(moisActuel);
    nouveau.setMonth(nouveau.getMonth() + delta);
    setMoisActuel(nouveau);
    setJourSelectionne(null);
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Calendrier des collectes</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.navMois}>
          <TouchableOpacity onPress={() => changerMois(-1)} hitSlop={10}>
            <Ionicons name="chevron-back" size={22} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.navMoisTxt}>{MOIS_FR[mois]} {annee}</Text>
          <TouchableOpacity onPress={() => changerMois(1)} hitSlop={10}>
            <Ionicons name="chevron-forward" size={22} color={C.texte} />
          </TouchableOpacity>
        </View>

        <View style={s.grille}>
          {JOURS.map(j => (
            <Text key={j} style={s.jourHeader}>{j}</Text>
          ))}
          {Array.from({ length: decalage }).map((_, i) => (
            <View key={`vide-${i}`} style={s.cellule} />
          ))}
          {Array.from({ length: nbJours }, (_, i) => i + 1).map(j => {
            const colls = collectesDuJourNum(j);
            const aCollecte = colls.length > 0;
            const selectionne = jourSelectionne === j;
            return (
              <TouchableOpacity
                key={j}
                style={[s.cellule, aCollecte && s.celluleAvec, selectionne && s.celluleSelectionnee]}
                onPress={() => setJourSelectionne(selectionne ? null : j)}
              >
                <Text style={[s.jourTxt, aCollecte && s.jourTxtAvec, selectionne && s.jourTxtSelectionne]}>{j}</Text>
                {aCollecte && <View style={[s.point, selectionne && { backgroundColor: '#fff' }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {jourSelectionne && (
          <View style={s.section}>
            <Text style={s.titreSec}>
              {jourSelectionne} {MOIS_FR[mois]} {annee}
            </Text>
            {collectesJourSelectionne.length === 0 ? (
              <Text style={s.vide}>Aucune collecte ce jour</Text>
            ) : (
              collectesJourSelectionne.map(c => (
                <View key={c.id} style={s.ligne}>
                  <Text style={s.ligneHeure}>
                    {new Date(c.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  <Text style={s.ligneMethode}>{c.methode}</Text>
                  <Text style={s.ligneMontant}>{c.montant.toLocaleString('fr-FR')} XAF</Text>
                </View>
              ))
            )}
          </View>
        )}

        <View style={s.section}>
          <View style={s.totalCard}>
            <Text style={s.totalLabel}>Total du mois</Text>
            <Text style={s.totalMontant}>
              {collectes
                .filter(c => {
                  const d = new Date(c.date);
                  return d.getMonth() === mois && d.getFullYear() === annee;
                })
                .reduce((acc, c) => acc + c.montant, 0)
                .toLocaleString('fr-FR')} XAF
            </Text>
          </View>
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
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    navMois: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 24, paddingVertical: 16, backgroundColor: C.surface,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    navMoisTxt: { fontSize: 16, fontWeight: '800', color: C.texte },
    grille: {
      flexDirection: 'row', flexWrap: 'wrap',
      paddingHorizontal: 8, paddingVertical: 12, backgroundColor: C.surface, marginBottom: 8,
    },
    jourHeader: {
      width: '14.28%', textAlign: 'center', fontSize: 12, fontWeight: '700',
      color: C.texteSecondaire, paddingBottom: 8,
    },
    cellule: {
      width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center',
      padding: 2,
    },
    celluleAvec: {},
    celluleSelectionnee: { backgroundColor: C.primaire, borderRadius: 20 },
    jourTxt: { fontSize: 14, fontWeight: '600', color: C.texte },
    jourTxtAvec: { fontWeight: '800', color: C.primaire },
    jourTxtSelectionne: { color: '#fff' },
    point: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.primaire, marginTop: 2 },
    section: { paddingHorizontal: 16, marginTop: 16 },
    titreSec: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 10 },
    vide: { fontSize: 14, color: C.texteFaible, textAlign: 'center', paddingVertical: 16 },
    ligne: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    ligneHeure: { fontSize: 13, fontWeight: '700', color: C.texte, width: 50 },
    ligneMethode: { flex: 1, fontSize: 13, color: C.texteSecondaire },
    ligneMontant: { fontSize: 14, fontWeight: '800', color: C.primaire },
    totalCard: {
      backgroundColor: C.primaire + '12', borderRadius: 14, padding: 16,
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      borderLeftWidth: 4, borderLeftColor: C.primaire,
    },
    totalLabel: { fontSize: 14, fontWeight: '700', color: C.texte },
    totalMontant: { fontSize: 18, fontWeight: '900', color: C.primaire },
  });
}
