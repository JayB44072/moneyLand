import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, StatusBar, Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirCollectes, supprimerCollecte, totalCollectes } from '../../services/serviceCollectes';
import type { Collecte, MethodePaiement } from '../../types';

type Filtre = 'Tout' | MethodePaiement;
const FILTRES: Filtre[] = ['Tout', 'Espèces', 'Mobile Money', 'Virement'];

const ICONE: Record<string, any> = {
  'Espèces': 'cash-outline',
  'Mobile Money': 'phone-portrait-outline',
  'Virement': 'swap-horizontal-outline',
};

export default function EcranHistoriqueCollectes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [collectes, setCollectes] = useState<Collecte[]>([]);
  const [filtre, setFiltre] = useState<Filtre>('Tout');

  useFocusEffect(useCallback(() => { obtenirCollectes().then(setCollectes); }, []));

  const filtrees = filtre === 'Tout' ? collectes : collectes.filter(c => c.methode === filtre);
  const total = totalCollectes(filtrees);

  async function supprimer(id: string) {
    Alert.alert('Supprimer', 'Supprimer cette collecte ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => {
          await supprimerCollecte(id);
          setCollectes(prev => prev.filter(c => c.id !== id));
        },
      },
    ]);
  }

  function grouperParMois(list: Collecte[]) {
    const groupes: Record<string, Collecte[]> = {};
    list.forEach(c => {
      const cle = new Date(c.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      if (!groupes[cle]) groupes[cle] = [];
      groupes[cle].push(c);
    });
    return Object.entries(groupes);
  }

  const groupes = grouperParMois(filtrees);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Historique</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={s.filtresRow}>
        {FILTRES.map(f => (
          <TouchableOpacity
            key={f}
            style={[s.filtreBtn, filtre === f && s.filtreBtnActif]}
            onPress={() => setFiltre(f)}
          >
            <Text style={[s.filtreTxt, filtre === f && s.filtreTxtActif]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={groupes}
        keyExtractor={([mois]) => mois}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <Text style={s.totalTxt}>Total : {formatMonnaie(total)}</Text>
        }
        renderItem={({ item: [mois, items] }) => (
          <View style={{ marginBottom: 20 }}>
            <Text style={s.moisLabel}>{mois}</Text>
            {items.map(c => (
              <TouchableOpacity
                key={c.id}
                style={s.ligne}
                onLongPress={() => supprimer(c.id)}
                onPress={() => router.push({ pathname: '/collectes-detail', params: { id: c.id } } as any)}
              >
                <View style={s.ligneIcone}>
                  <Ionicons name={ICONE[c.methode]} size={18} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.ligneDate}>
                    {new Date(c.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                  </Text>
                  <Text style={s.ligneMethode}>{c.methode}</Text>
                </View>
                <Text style={s.ligneMontant}>{c.montant.toLocaleString('fr-FR')} XAF</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        ListEmptyComponent={
          <View style={s.vide}>
            <Ionicons name="receipt-outline" size={48} color={C.texteFaible} />
            <Text style={s.videTexte}>Aucune collecte</Text>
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
    filtresRow: {
      flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10,
      backgroundColor: C.surface, gap: 8, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    filtreBtn: {
      paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
      backgroundColor: C.fond, borderWidth: 1.5, borderColor: C.bordure,
    },
    filtreBtnActif: { backgroundColor: C.primaire, borderColor: C.primaire },
    filtreTxt: { fontSize: 13, fontWeight: '600', color: C.texteSecondaire },
    filtreTxtActif: { color: '#fff' },
    totalTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, marginBottom: 16 },
    moisLabel: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.4, marginBottom: 8 },
    ligne: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    ligneIcone: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    ligneDate: { fontSize: 14, fontWeight: '700', color: C.texte },
    ligneMethode: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    ligneMontant: { fontSize: 14, fontWeight: '800', color: C.primaire },
    vide: { alignItems: 'center', paddingTop: 60, gap: 12 },
    videTexte: { fontSize: 14, color: C.texteFaible },
  });
}
