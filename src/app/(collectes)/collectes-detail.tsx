import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Platform, StatusBar,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirCollectes, supprimerCollecte } from '../../services/serviceCollectes';
import type { Collecte } from '../../types';

export default function EcranDetailCollecte() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [collecte, setCollecte] = useState<Collecte | null>(null);

  useEffect(() => {
    obtenirCollectes().then(list => setCollecte(list.find(c => c.id === id) ?? null));
  }, [id]);

  async function supprimer() {
    Alert.alert('Supprimer', 'Supprimer cette collecte ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => { await supprimerCollecte(id!); router.back(); },
      },
    ]);
  }

  if (!collecte) return <View style={[s.conteneur, { paddingTop: topPad }]} />;

  const d = new Date(collecte.date);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Détail de la collecte</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={s.scroll}>
        <View style={s.montantBox}>
          <Text style={s.montantGrand}>{formatMonnaie(collecte.montant)}</Text>
          <View style={s.badgeOk}>
            <Ionicons name="checkmark" size={14} color="#fff" />
            <Text style={s.badgeOkTxt}>Réussie</Text>
          </View>
        </View>

        <View style={s.card}>
          {[
            { cle: 'Date',         val: d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) },
            { cle: 'Heure',        val: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) },
            { cle: 'Méthode',      val: collecte.methode },
            { cle: 'Contributeur', val: collecte.contributeur || '—' },
            { cle: 'Type',         val: 'Collecte journalière' },
            { cle: 'Note',         val: collecte.note || '—' },
            { cle: 'Référence',    val: collecte.reference },
          ].map(({ cle, val }) => (
            <View key={cle} style={s.ligne}>
              <Text style={s.cle}>{cle}</Text>
              <Text style={s.val}>{val}</Text>
            </View>
          ))}
        </View>

        <View style={s.actionsRow}>
          <TouchableOpacity style={s.btnSecondaire}>
            <Ionicons name="eye-outline" size={18} color={C.primaire} />
            <Text style={s.btnSecondaireTxt}>Voir le reçu</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondaire}>
            <Ionicons name="download-outline" size={18} color={C.primaire} />
            <Text style={s.btnSecondaireTxt}>Télécharger</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={s.btnSupprimer} onPress={supprimer}>
          <Text style={s.btnSupprimerTxt}>Supprimer</Text>
        </TouchableOpacity>
      </View>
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
    scroll: { padding: 16 },
    montantBox: { alignItems: 'center', paddingVertical: 24 },
    montantGrand: { fontSize: 32, fontWeight: '900', color: C.primaire },
    badgeOk: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: C.succes, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8,
    },
    badgeOkTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },
    card: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    ligne: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
      paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    cle: { fontSize: 13, color: C.texteSecondaire },
    val: { fontSize: 13, fontWeight: '700', color: C.texte, maxWidth: '60%', textAlign: 'right' },
    actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    btnSecondaire: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      backgroundColor: C.surface, borderRadius: 12, padding: 14,
      borderWidth: 1.5, borderColor: C.primaire,
    },
    btnSecondaireTxt: { color: C.primaire, fontWeight: '700', fontSize: 14 },
    btnSupprimer: {
      backgroundColor: C.erreur + '15', borderRadius: 14, padding: 16, alignItems: 'center',
      borderWidth: 1.5, borderColor: C.erreur + '30',
    },
    btnSupprimerTxt: { color: C.erreur, fontWeight: '800', fontSize: 15 },
  });
}
