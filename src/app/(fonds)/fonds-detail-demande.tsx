import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirDemandes } from '../../services/serviceFondsSolidarite';
import type { DemandeAide } from '../../types';

export default function EcranDetailDemande() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [item, setItem] = useState<DemandeAide | null>(null);

  useEffect(() => {
    obtenirDemandes().then(list => setItem(list.find(d => d.id === id) ?? null));
  }, [id]);

  if (!item) return <View style={[s.conteneur, { paddingTop: topPad }]} />;

  const STATUT_COULEUR: Record<string, string> = {
    en_attente: '#FF9800', accepte: C.succes, refuse: C.erreur,
  };

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Détail demande</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Status */}
        <View style={[s.statutCard, { backgroundColor: STATUT_COULEUR[item.statut] + '15', borderColor: STATUT_COULEUR[item.statut] + '30' }]}>
          <Text style={[s.statutTxt, { color: STATUT_COULEUR[item.statut] }]}>
            {item.statut === 'en_attente' ? '⏳ En attente d\'examen' : item.statut === 'accepte' ? '✓ Demande acceptée' : '✗ Demande refusée'}
          </Text>
          <Text style={s.statutRef}>{item.reference}</Text>
        </View>

        {/* Détails */}
        <Text style={s.titreSec}>Détails de la demande</Text>
        <View style={s.card}>
          {[
            { k: 'Date',             v: new Date(item.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) },
            { k: 'Motif',            v: item.motif },
            { k: 'Montant demandé',  v: formatMonnaie(item.montantDemande) },
            ...(item.montantAccorde != null ? [{ k: 'Montant accordé', v: formatMonnaie(item.montantAccorde) }] : []),
          ].map(({ k, v }) => (
            <View key={k} style={s.ligne}>
              <Text style={s.cle}>{k}</Text>
              <Text style={[s.val, k === 'Montant accordé' && { color: C.succes }]}>{v}</Text>
            </View>
          ))}
        </View>

        {/* Description */}
        <Text style={s.titreSec}>Description</Text>
        <View style={s.card}>
          <Text style={s.descTxt}>{item.description}</Text>
        </View>

        {/* Pièces justificatives */}
        {item.piecesJustificatives && item.piecesJustificatives.length > 0 && (
          <>
            <Text style={s.titreSec}>Pièces justificatives</Text>
            <View style={s.card}>
              {item.piecesJustificatives.map((p, i) => (
                <View key={i} style={s.pieceRow}>
                  <Ionicons name="document-outline" size={16} color={C.primaire} />
                  <Text style={s.pieceTxt}>{p}</Text>
                </View>
              ))}
            </View>
          </>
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
    statutCard: {
      borderRadius: 16, padding: 16, marginBottom: 20,
      borderWidth: 1.5, alignItems: 'center',
    },
    statutTxt: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
    statutRef: { fontSize: 12, color: C.texteSecondaire },
    titreSec: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.3, marginBottom: 10, marginTop: 4 },
    card: {
      backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    ligne: {
      flexDirection: 'row', justifyContent: 'space-between',
      paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.fond,
    },
    cle: { fontSize: 13, color: C.texteSecondaire },
    val: { fontSize: 13, fontWeight: '700', color: C.texte },
    descTxt: { fontSize: 14, color: C.texteSecondaire, lineHeight: 21 },
    pieceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
    pieceTxt: { fontSize: 13, color: C.texte },
  });
}
