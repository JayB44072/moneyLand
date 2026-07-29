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
import { obtenirDemandes } from '../../services/serviceFondsSolidarite';
import type { DemandeAide } from '../../types';

const STATUT_ICONE: Record<string, string> = {
  en_attente: 'time-outline', accepte: 'checkmark-circle-outline', refuse: 'close-circle-outline',
};

export default function EcranMesDemandes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [demandes, setDemandes] = useState<DemandeAide[]>([]);

  useFocusEffect(useCallback(() => { obtenirDemandes().then(setDemandes); }, []));

  const STATUT_COULEUR: Record<string, string> = {
    en_attente: '#FF9800', accepte: C.succes, refuse: C.erreur,
  };

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Mes demandes d'aide</Text>
        <TouchableOpacity onPress={() => router.push('/fonds-demande' as any)}>
          <Ionicons name="add-circle-outline" size={26} color={C.primaire} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={demandes}
        keyExtractor={d => d.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        renderItem={({ item: d }) => (
          <TouchableOpacity
            style={s.carte}
            onPress={() => router.push({ pathname: '/fonds-detail-demande', params: { id: d.id } } as any)}
          >
            <View style={s.carteHeader}>
              <View style={[s.iconeStatut, { backgroundColor: STATUT_COULEUR[d.statut] + '15' }]}>
                <Ionicons name={STATUT_ICONE[d.statut] as any} size={20} color={STATUT_COULEUR[d.statut]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.motif}>{d.motif}</Text>
                <Text style={s.ref}>{d.reference}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={C.texteFaible} />
            </View>

            <View style={s.cartePied}>
              <Text style={s.montantDemande}>{formatMonnaie(d.montantDemande)}</Text>
              <View style={[s.badge, { backgroundColor: STATUT_COULEUR[d.statut] + '20' }]}>
                <Text style={[s.badgeTxt, { color: STATUT_COULEUR[d.statut] }]}>
                  {d.statut === 'en_attente' ? '⏳ En attente' : d.statut === 'accepte' ? '✓ Accepté' : '✗ Refusé'}
                </Text>
              </View>
            </View>

            {d.statut === 'accepte' && d.montantAccorde != null && (
              <View style={s.accordeRow}>
                <Text style={s.accordeLabel}>Montant accordé :</Text>
                <Text style={s.accordeVal}>{formatMonnaie(d.montantAccorde)}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={s.vide}>
            <Ionicons name="hand-left-outline" size={56} color={C.bordure} />
            <Text style={s.videTexte}>Aucune demande</Text>
            <TouchableOpacity style={s.btnPrimaire} onPress={() => router.push('/fonds-demande' as any)}>
              <Text style={s.btnPrimaireTxt}>Faire une demande</Text>
            </TouchableOpacity>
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
    carte: {
      backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    carteHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
    iconeStatut: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    motif: { fontSize: 14, fontWeight: '800', color: C.texte },
    ref: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    cartePied: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    montantDemande: { fontSize: 16, fontWeight: '900', color: C.texte },
    badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
    badgeTxt: { fontSize: 12, fontWeight: '700' },
    accordeRow: {
      flexDirection: 'row', justifyContent: 'space-between', marginTop: 8,
      paddingTop: 8, borderTopWidth: 1, borderTopColor: C.bordure,
    },
    accordeLabel: { fontSize: 13, color: C.texteSecondaire },
    accordeVal: { fontSize: 13, fontWeight: '800', color: C.succes },
    vide: { alignItems: 'center', paddingTop: 60, gap: 14 },
    videTexte: { fontSize: 15, color: C.texteFaible },
    btnPrimaire: { backgroundColor: C.primaire, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
    btnPrimaireTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  });
}
