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
import { obtenirContributions, obtenirDemandes, totalContributions, totalAidesAccordees } from '../../services/serviceFondsSolidarite';
import type { ContributionFonds, DemandeAide } from '../../types';

type Onglet = 'contributions' | 'demandes';

export default function EcranFondsHistorique() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [onglet, setOnglet] = useState<Onglet>('contributions');
  const [contributions, setContributions] = useState<ContributionFonds[]>([]);
  const [demandes, setDemandes] = useState<DemandeAide[]>([]);

  useFocusEffect(useCallback(() => {
    Promise.all([
      obtenirContributions().then(setContributions),
      obtenirDemandes().then(setDemandes),
    ]);
  }, []));

  const STATUT_COULEUR: Record<string, string> = {
    en_attente: '#FF9800', accepte: C.succes, refuse: C.erreur,
  };

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Historique</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={s.onglets}>
        {(['contributions', 'demandes'] as Onglet[]).map(o => (
          <TouchableOpacity
            key={o}
            style={[s.ongletItem, onglet === o && s.ongletActif]}
            onPress={() => setOnglet(o)}
          >
            <Text style={[s.ongletTxt, onglet === o && s.ongletTxtActif]}>
              {o === 'contributions' ? 'Contributions' : 'Demandes d\'aide'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {onglet === 'contributions' ? (
        <FlatList
          data={contributions}
          keyExtractor={c => c.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          ListHeaderComponent={
            <Text style={s.total}>Total : {formatMonnaie(totalContributions(contributions))}</Text>
          }
          renderItem={({ item: c }) => (
            <View style={s.carte}>
              <View style={s.carteRow}>
                <View style={s.carteIcone}>
                  <Ionicons name="heart-outline" size={18} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.carteMethode}>{c.methode}</Text>
                  <Text style={s.carteDate}>
                    {new Date(c.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </Text>
                  {c.message && <Text style={s.carteMsg}>"{c.message}"</Text>}
                </View>
                <Text style={s.carteMontant}>{formatMonnaie(c.montant)}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={s.vide}>
              <Ionicons name="heart-outline" size={48} color={C.bordure} />
              <Text style={s.videTexte}>Aucune contribution</Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={demandes}
          keyExtractor={d => d.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          ListHeaderComponent={
            <Text style={s.total}>Aides reçues : {formatMonnaie(totalAidesAccordees(demandes))}</Text>
          }
          renderItem={({ item: d }) => (
            <TouchableOpacity
              style={s.carte}
              onPress={() => router.push({ pathname: '/fonds-detail-demande', params: { id: d.id } } as any)}
            >
              <View style={s.carteRow}>
                <View style={s.carteIcone}>
                  <Ionicons name="hand-left-outline" size={18} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.carteMethode}>{d.motif}</Text>
                  <Text style={s.carteDate}>{d.reference}</Text>
                </View>
                <View style={[s.badge, { backgroundColor: STATUT_COULEUR[d.statut] + '20' }]}>
                  <Text style={[s.badgeTxt, { color: STATUT_COULEUR[d.statut] }]}>
                    {d.statut === 'en_attente' ? 'En attente' : d.statut === 'accepte' ? 'Accepté' : 'Refusé'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={s.vide}>
              <Ionicons name="hand-left-outline" size={48} color={C.bordure} />
              <Text style={s.videTexte}>Aucune demande</Text>
            </View>
          }
        />
      )}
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
    onglets: {
      flexDirection: 'row', backgroundColor: C.surface,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    ongletItem: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
    ongletActif: { borderBottomColor: C.primaire },
    ongletTxt: { fontSize: 14, fontWeight: '600', color: C.texteSecondaire },
    ongletTxtActif: { color: C.primaire, fontWeight: '800' },
    total: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, marginBottom: 12 },
    carte: {
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    carteRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    carteIcone: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    carteMethode: { fontSize: 14, fontWeight: '700', color: C.texte },
    carteDate: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    carteMsg: { fontSize: 12, color: C.texteSecondaire, fontStyle: 'italic', marginTop: 3 },
    carteMontant: { fontSize: 14, fontWeight: '900', color: C.primaire },
    badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    badgeTxt: { fontSize: 11, fontWeight: '700' },
    vide: { alignItems: 'center', paddingTop: 60, gap: 12 },
    videTexte: { fontSize: 14, color: C.texteFaible },
  });
}
