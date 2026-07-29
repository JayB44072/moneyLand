import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import {
  obtenirSouscriptions, obtenirDividendes,
  VALEUR_UNITAIRE_PART, TAUX_PARTICIPATION, totalDividendesVerses,
} from '../../services/servicePartsSociales';
import type { SouscriptionPart, DividendePart } from '../../types';

const ACTIONS = [
  { id: 'souscrire',  icone: 'add-circle-outline',   label: 'Souscrire',  route: '/parts-souscrire' },
  { id: 'historique', icone: 'time-outline',           label: 'Historique', route: '/parts-historique' },
  { id: 'dividendes', icone: 'trending-up-outline',    label: 'Dividendes', route: '/parts-dividendes' },
  { id: 'documents',  icone: 'document-text-outline',  label: 'Documents',  route: '/parts-attestation' },
] as const;

export default function EcranPartsSociales() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [souscriptions, setSouscriptions] = useState<SouscriptionPart[]>([]);
  const [dividendes, setDividendes] = useState<DividendePart[]>([]);

  useFocusEffect(useCallback(() => {
    Promise.all([
      obtenirSouscriptions().then(setSouscriptions),
      obtenirDividendes().then(setDividendes),
    ]);
  }, []));

  const nbParts = souscriptions.filter(souscr => souscr.statut === 'valide').reduce((acc, p) => acc + p.nombreParts, 0);
  const valeurTotale = nbParts * VALEUR_UNITAIRE_PART;
  const totalDivs = totalDividendesVerses(dividendes);
  const dernieresSouscriptions = souscriptions.slice(0, 3);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <LinearGradient colors={DegradeVert} style={s.header}>
        <View style={s.decoC} />
        <TouchableOpacity onPress={() => router.back()} style={s.retour}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={s.headerContent}>
          <Text style={s.headerTitre}>Parts sociales</Text>

          <View style={s.carteResume}>
            <View style={s.carteResumeMain}>
              <View>
                <Text style={s.carteLabel}>Mes parts</Text>
                <Text style={s.carteParts}>{nbParts}</Text>
                <Text style={s.carteLabel2}>parts</Text>
              </View>
              <View style={s.carteDivider} />
              <View>
                <Text style={s.carteLabel}>Valeur totale</Text>
                <Text style={s.carteValeur}>{formatMonnaie(valeurTotale)}</Text>
              </View>
            </View>
            <View style={s.carteInfosRow}>
              <View style={s.carteInfo}>
                <Text style={s.carteInfoLabel}>Valeur unitaire</Text>
                <Text style={s.carteInfoVal}>{formatMonnaie(VALEUR_UNITAIRE_PART)}</Text>
              </View>
              <View style={s.carteInfo}>
                <Text style={s.carteInfoLabel}>Participation</Text>
                <Text style={s.carteInfoVal}>{(TAUX_PARTICIPATION * 100).toFixed(2)}%</Text>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.actionsRow}>
          {ACTIONS.map(a => (
            <TouchableOpacity key={a.id} style={s.actionItem} onPress={() => router.push(a.route as any)}>
              <View style={s.actionIcone}>
                <Ionicons name={a.icone} size={22} color={C.primaire} />
              </View>
              <Text style={s.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.titreSec}>Résumé</Text>
          <View style={s.resumeRow}>
            <View style={s.resumeCard}>
              <Text style={s.resumeLabel}>Total souscrit</Text>
              <Text style={s.resumeVal}>{formatMonnaie(nbParts * VALEUR_UNITAIRE_PART)}</Text>
            </View>
            <View style={s.resumeCard}>
              <Text style={s.resumeLabel}>Dividendes reçus</Text>
              <Text style={s.resumeVal}>{formatMonnaie(totalDivs)}</Text>
            </View>
          </View>
        </View>

        <View style={s.section}>
          <View style={s.secHeader}>
            <Text style={s.titreSec}>Souscriptions récentes</Text>
            <TouchableOpacity onPress={() => router.push('/parts-historique' as any)}>
              <Text style={s.voirTout}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          {dernieresSouscriptions.length === 0 ? (
            <View style={s.vide}>
              <Ionicons name="pie-chart-outline" size={40} color={C.texteFaible} />
              <Text style={s.videTexte}>Aucune souscription</Text>
              <TouchableOpacity style={s.btnPrimaire} onPress={() => router.push('/parts-souscrire' as any)}>
                <Text style={s.btnPrimaireTxt}>Souscrire des parts</Text>
              </TouchableOpacity>
            </View>
          ) : (
            dernieresSouscriptions.map(p => (
              <TouchableOpacity
                key={p.id}
                style={s.ligne}
                onPress={() => router.push({ pathname: '/parts-detail-souscription', params: { id: p.id } } as any)}
              >
                <View style={s.ligneIcone}>
                  <Ionicons name="layers-outline" size={18} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.ligneRef}>{p.reference}</Text>
                  <Text style={s.ligneDate}>
                    {new Date(p.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    {' · '}{p.nombreParts} part{p.nombreParts > 1 ? 's' : ''}
                  </Text>
                </View>
                <Text style={s.ligneMontant}>{formatMonnaie(p.montantTotal)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={s.section}>
          <TouchableOpacity style={s.evolBtn} onPress={() => router.push('/parts-evolution' as any)}>
            <Ionicons name="stats-chart-outline" size={20} color={C.primaire} />
            <Text style={s.evolBtnTxt}>Voir l'évolution de mes parts</Text>
            <Ionicons name="chevron-forward" size={16} color={C.primaire} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <TouchableOpacity style={s.fab} onPress={() => router.push('/parts-souscrire' as any)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: { paddingBottom: 20, overflow: 'hidden' },
    decoC: {
      position: 'absolute', width: 180, height: 180, borderRadius: 90,
      backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -30,
    },
    retour: { paddingHorizontal: 16, paddingTop: 12 },
    headerContent: { paddingHorizontal: 16 },
    headerTitre: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 16 },
    carteResume: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 16 },
    carteResumeMain: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    carteLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
    carteLabel2: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
    carteParts: { color: '#fff', fontSize: 36, fontWeight: '900' },
    carteValeur: { color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 4 },
    carteDivider: { width: 1, height: 50, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 20 },
    carteInfosRow: { flexDirection: 'row', gap: 20 },
    carteInfo: {},
    carteInfoLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 11 },
    carteInfoVal: { color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 2 },
    actionsRow: {
      flexDirection: 'row', justifyContent: 'space-around',
      backgroundColor: C.surface, paddingVertical: 16,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    actionItem: { alignItems: 'center', gap: 6 },
    actionIcone: {
      width: 48, height: 48, borderRadius: 24,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    actionLabel: { fontSize: 11, color: C.texteSecondaire, fontWeight: '600' },
    section: { paddingHorizontal: 16, marginTop: 20 },
    secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    titreSec: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 12 },
    voirTout: { fontSize: 13, color: C.primaire, fontWeight: '600' },
    resumeRow: { flexDirection: 'row', gap: 12 },
    resumeCard: {
      flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 14, alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    resumeLabel: { fontSize: 12, color: C.texteSecondaire, marginBottom: 6, textAlign: 'center' },
    resumeVal: { fontSize: 14, fontWeight: '900', color: C.texte, textAlign: 'center' },
    vide: { alignItems: 'center', paddingVertical: 30, gap: 12 },
    videTexte: { fontSize: 14, color: C.texteFaible },
    btnPrimaire: { backgroundColor: C.primaire, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 },
    btnPrimaireTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
    ligne: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    ligneIcone: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    ligneRef: { fontSize: 14, fontWeight: '700', color: C.texte },
    ligneDate: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    ligneMontant: { fontSize: 13, fontWeight: '800', color: C.primaire },
    evolBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.surface, borderRadius: 14, padding: 16,
      borderWidth: 1.5, borderColor: C.primaire + '40',
    },
    evolBtnTxt: { flex: 1, fontSize: 14, fontWeight: '700', color: C.primaire },
    fab: {
      position: 'absolute', bottom: 24, right: 20,
      width: 56, height: 56, borderRadius: 28, backgroundColor: C.primaire,
      justifyContent: 'center', alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8,
    },
  });
}
