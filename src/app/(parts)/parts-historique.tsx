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
import { obtenirSouscriptions } from '../../services/servicePartsSociales';
import type { SouscriptionPart } from '../../types';

const STATUT_LABEL: Record<string, string> = {
  valide: '✓ Validé', en_attente: '⏳ En attente', annule: '✗ Annulé',
};

export default function EcranHistoriqueParts() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [souscriptions, setSouscriptions] = useState<SouscriptionPart[]>([]);

  useFocusEffect(useCallback(() => { obtenirSouscriptions().then(setSouscriptions); }, []));

  const STATUT_COULEUR: Record<string, string> = {
    valide: C.succes, en_attente: '#FF9800', annule: C.erreur,
  };

  const total = souscriptions.filter(souscr => souscr.statut === 'valide').reduce((acc, p) => acc + p.nombreParts, 0);
  const totalVal = souscriptions.filter(souscr => souscr.statut === 'valide').reduce((acc, p) => acc + p.montantTotal, 0);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Historique</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={souscriptions}
        keyExtractor={p => p.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={s.resume}>
            <Text style={s.resumeTxt}>Total : {total} parts · {formatMonnaie(totalVal)}</Text>
          </View>
        }
        renderItem={({ item: p }) => (
          <TouchableOpacity
            style={s.carte}
            onPress={() => router.push({ pathname: '/parts-detail-souscription', params: { id: p.id } } as any)}
          >
            <View style={s.carteHeader}>
              <Text style={s.carteRef}>{p.reference}</Text>
              <Text style={[s.carteStatut, { color: STATUT_COULEUR[p.statut] }]}>{STATUT_LABEL[p.statut]}</Text>
            </View>
            <View style={s.carteLignes}>
              <Text style={s.carteLigne}>{new Date(p.date).toLocaleDateString('fr-FR')} · {p.nombreParts} parts</Text>
              <Text style={s.carteLigne}>Valeur unit. : {formatMonnaie(p.valeurUnitaire)}</Text>
              <Text style={s.carteLigne}>Méthode : {p.methode}</Text>
            </View>
            <View style={s.cartePied}>
              <Text style={s.carteMontant}>{formatMonnaie(p.montantTotal)}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={s.vide}>
            <Ionicons name="layers-outline" size={48} color={C.bordure} />
            <Text style={s.videTexte}>Aucune souscription</Text>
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
    resume: { marginBottom: 16 },
    resumeTxt: { fontSize: 14, fontWeight: '700', color: C.texteSecondaire },
    carte: {
      backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    carteHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    carteRef: { fontSize: 14, fontWeight: '800', color: C.texte },
    carteStatut: { fontSize: 13, fontWeight: '700' },
    carteLignes: { gap: 3, marginBottom: 10 },
    carteLigne: { fontSize: 13, color: C.texteSecondaire },
    cartePied: { borderTopWidth: 1, borderTopColor: C.bordure, paddingTop: 10, alignItems: 'flex-end' },
    carteMontant: { fontSize: 16, fontWeight: '900', color: C.primaire },
    vide: { alignItems: 'center', paddingTop: 60, gap: 12 },
    videTexte: { fontSize: 14, color: C.texteFaible },
  });
}
