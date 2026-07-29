import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Modal, Platform, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirObjectifs, creerObjectif, supprimerObjectif, objectifActif } from '../../services/serviceCollectes';
import type { ObjectifCollecte } from '../../types';

export default function EcranObjectifsCollectes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [objectifs, setObjectifs] = useState<ObjectifCollecte[]>([]);
  const [modal, setModal] = useState(false);
  const [label, setLabel] = useState('');
  const [cible, setCible] = useState('');

  useFocusEffect(useCallback(() => { obtenirObjectifs().then(setObjectifs); }, []));

  const actif = objectifActif(objectifs);

  function ouvrirModal() {
    if (actif) {
      Alert.alert(
        'Objectif en cours',
        `Vous avez déjà l'objectif « ${actif.label} » en cours. Terminez-le avant d'en créer un nouveau.`,
      );
      return;
    }
    setModal(true);
  }

  async function creer() {
    if (!label.trim()) { Alert.alert('Erreur', 'Nom de l\'objectif requis.'); return; }
    const val = parseInt(cible.replace(/\s/g, ''), 10);
    if (!val || val <= 0) { Alert.alert('Erreur', 'Montant invalide.'); return; }
    try {
      const nouveau = await creerObjectif(label, val);
      setObjectifs(prev => [...prev, nouveau]);
      setLabel(''); setCible(''); setModal(false);
    } catch (e: any) {
      Alert.alert('Impossible', e.message);
    }
  }

  async function supprimer(id: string) {
    Alert.alert('Supprimer', 'Supprimer cet objectif ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        await supprimerObjectif(id);
        setObjectifs(prev => prev.filter(o => o.id !== id));
      }},
    ]);
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Mes objectifs</Text>
        <TouchableOpacity onPress={ouvrirModal}>
          <Ionicons name="add" size={26} color={actif ? C.texteFaible : C.primaire} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {actif && (
          <View style={s.banniere}>
            <Ionicons name="information-circle-outline" size={18} color={C.primaire} />
            <Text style={s.banniereTxt}>
              Un seul objectif à la fois. Atteignez « {actif.label} » pour en créer un nouveau.
            </Text>
          </View>
        )}
        {objectifs.length === 0 ? (
          <View style={s.vide}>
            <Ionicons name="flag-outline" size={56} color={C.bordure} />
            <Text style={s.videTexte}>Aucun objectif défini</Text>
            <TouchableOpacity style={s.btnPrimaire} onPress={ouvrirModal}>
              <Text style={s.btnPrimaireTxt}>+ Créer un objectif</Text>
            </TouchableOpacity>
          </View>
        ) : (
          objectifs.map(o => {
            const pct = Math.min(100, Math.round((o.montantActuel / o.montantCible) * 100));
            return (
              <View key={o.id} style={s.carte}>
                <View style={s.carteHeader}>
                  <Text style={s.carteLabel}>{o.label}</Text>
                  <TouchableOpacity onPress={() => supprimer(o.id)}>
                    <Ionicons name="trash-outline" size={18} color={C.texteFaible} />
                  </TouchableOpacity>
                </View>
                <View style={s.montantsRow}>
                  <Text style={s.montantActuel}>{formatMonnaie(o.montantActuel)}</Text>
                  <Text style={s.objectifSur}>/ {formatMonnaie(o.montantCible)}</Text>
                </View>
                <View style={s.progressBar}>
                  <View style={[s.progressFill, { width: `${pct}%` as any }]} />
                </View>
                <View style={s.carteFooter}>
                  <Text style={s.pctTxt}>{pct}%</Text>
                  {o.dateEcheance && (
                    <Text style={s.echeanceTxt}>
                      Échéance : {new Date(o.dateEcheance).toLocaleDateString('fr-FR')}
                    </Text>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            <Text style={s.modalTitre}>Nouvel objectif</Text>
            <TextInput
              style={s.input} placeholder="Nom de l'objectif"
              value={label} onChangeText={setLabel} placeholderTextColor={C.texteFaible}
            />
            <TextInput
              style={s.input} placeholder="Montant cible (XAF)"
              keyboardType="numeric" value={cible} onChangeText={setCible} placeholderTextColor={C.texteFaible}
            />
            <TouchableOpacity style={s.btnPrimaire} onPress={creer}>
              <Text style={s.btnPrimaireTxt}>Créer</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModal(false)} style={{ alignItems: 'center', marginTop: 10 }}>
              <Text style={{ color: C.texteSecondaire, fontWeight: '600' }}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    banniere: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.primaire + '12', borderRadius: 12, padding: 12, marginBottom: 16,
    },
    banniereTxt: { flex: 1, fontSize: 12, color: C.primaire, lineHeight: 17, fontWeight: '600' },
    vide: { alignItems: 'center', paddingTop: 80, gap: 16 },
    videTexte: { fontSize: 15, color: C.texteFaible },
    carte: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 12,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    carteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    carteLabel: { fontSize: 16, fontWeight: '800', color: C.texte },
    montantsRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 10 },
    montantActuel: { fontSize: 20, fontWeight: '900', color: C.primaire },
    objectifSur: { fontSize: 13, color: C.texteSecondaire },
    progressBar: { height: 8, backgroundColor: C.bordure, borderRadius: 4, marginBottom: 8 },
    progressFill: { height: 8, backgroundColor: C.primaire, borderRadius: 4 },
    carteFooter: { flexDirection: 'row', justifyContent: 'space-between' },
    pctTxt: { fontSize: 13, fontWeight: '700', color: C.primaire },
    echeanceTxt: { fontSize: 12, color: C.texteSecondaire },
    btnPrimaire: {
      backgroundColor: C.primaire, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12,
      alignItems: 'center',
    },
    btnPrimaireTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
    input: {
      backgroundColor: C.fond, borderRadius: 12, padding: 14,
      fontSize: 15, color: C.texte, borderWidth: 1.5, borderColor: C.bordure, marginBottom: 12,
    },
    modalOverlay: { flex: 1, backgroundColor: C.overlay, justifyContent: 'flex-end' },
    modalBox: {
      backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
      padding: 24, paddingBottom: 40,
    },
    modalTitre: { fontSize: 18, fontWeight: '800', color: C.texte, marginBottom: 20 },
  });
}
