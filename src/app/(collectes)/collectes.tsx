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
  obtenirCollectes, obtenirParametres, obtenirObjectifs, objectifActif,
  collectesDuJour, collectesDuMois, totalCollectes,
} from '../../services/serviceCollectes';
import type { Collecte, ParametresCollectes, ObjectifCollecte } from '../../types';

const ICONE_METHODE: Record<string, any> = {
  'Espèces': 'cash-outline',
  'Mobile Money': 'phone-portrait-outline',
  'Virement': 'swap-horizontal-outline',
};

export default function EcranCollectes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [collectes, setCollectes] = useState<Collecte[]>([]);
  const [params, setParams] = useState<ParametresCollectes | null>(null);
  const [objectifs, setObjectifs] = useState<ObjectifCollecte[]>([]);

  useFocusEffect(useCallback(() => {
    Promise.all([
      obtenirCollectes().then(setCollectes),
      obtenirParametres().then(setParams),
      obtenirObjectifs().then(setObjectifs),
    ]);
  }, []));

  const duJour = collectesDuJour(collectes);
  const duMois = collectesDuMois(collectes);
  const totalJour = totalCollectes(duJour);
  const totalMois = totalCollectes(duMois);
  const moyenneMois = duMois.length > 0 ? Math.round(totalMois / new Date().getDate()) : 0;

  const objActif = objectifActif(objectifs);
  const objectifCible = objActif?.montantCible ?? (params?.objectifJournalier ?? 15000);
  const objectifCumul = objActif?.montantActuel ?? totalMois;
  const pct = Math.min(100, Math.round((objectifCumul / objectifCible) * 100));

  const ACTIONS = [
    { id: 'enregistrer', icone: 'add-circle-outline',   label: 'Enregistrer',  route: '/collectes-enregistrer' },
    { id: 'historique',  icone: 'time-outline',          label: 'Historique',   route: '/collectes-historique' },
    { id: 'objectifs',   icone: 'flag-outline',           label: 'Objectifs',    route: '/collectes-objectifs' },
    { id: 'calendrier',  icone: 'calendar-outline',       label: 'Calendrier',   route: '/collectes-calendrier' },
  ] as const;

  const dernieres = collectes.slice(0, 4);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <LinearGradient colors={DegradeVert} style={s.header}>
        <View style={s.decoC} />
        <TouchableOpacity onPress={() => router.back()} style={s.retour}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={s.headerContent}>
          <Text style={s.headerTitre}>Collectes journalières</Text>

          <View style={s.carteJour}>
            <View style={s.carteJourTop}>
              <View style={{ flex: 1 }}>
                <Text style={s.carteJourLabel}>Collecte du jour</Text>
                <Text style={s.carteJourMontant}>{formatMonnaie(totalJour)}</Text>
                <Text style={s.carteJourObjectif}>
                  {objActif ? `Objectif : ${objActif.label} · ${formatMonnaie(objectifCible)}` : `Objectif : ${formatMonnaie(objectifCible)}`}
                </Text>
              </View>
              <View style={s.cercleWrap}>
                <View style={s.cercle}>
                  <Text style={s.cerclePct}>{pct}%</Text>
                </View>
              </View>
            </View>
            <View style={s.progressBar}>
              <View style={[s.progressFill, { width: `${pct}%` as any }]} />
            </View>
            <Text style={s.carteJourCumul}>
              {objActif
                ? `Progression : ${formatMonnaie(objectifCumul)} / ${formatMonnaie(objectifCible)}`
                : `Épargne cumulée : ${formatMonnaie(totalMois)}`}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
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
          <Text style={s.titreSec}>Résumé du mois</Text>
          <View style={s.resumeRow}>
            <View style={s.resumeCard}>
              <Text style={s.resumeLabel}>Total collecté</Text>
              <Text style={s.resumeVal}>{formatMonnaie(totalMois)}</Text>
            </View>
            <View style={s.resumeCard}>
              <Text style={s.resumeLabel}>Nb de collectes</Text>
              <Text style={s.resumeVal}>{duMois.length}</Text>
            </View>
            <View style={s.resumeCard}>
              <Text style={s.resumeLabel}>Moyenne / jour</Text>
              <Text style={s.resumeVal}>{moyenneMois.toLocaleString('fr-FR')} XAF</Text>
            </View>
          </View>
        </View>

        <View style={s.section}>
          <View style={s.secHeader}>
            <Text style={s.titreSec}>Dernières collectes</Text>
            <TouchableOpacity onPress={() => router.push('/collectes-historique' as any)}>
              <Text style={s.voirTout}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          {dernieres.length === 0 ? (
            <View style={s.vide}>
              <Ionicons name="wallet-outline" size={40} color={C.texteFaible} />
              <Text style={s.videTexte}>Aucune collecte enregistrée</Text>
              <TouchableOpacity style={s.btnPrimaire} onPress={() => router.push('/collectes-enregistrer' as any)}>
                <Text style={s.btnPrimaireTexte}>Enregistrer une collecte</Text>
              </TouchableOpacity>
            </View>
          ) : (
            dernieres.map(c => (
              <View key={c.id} style={s.ligneCollecte}>
                <View style={s.ligneIcone}>
                  <Ionicons name={ICONE_METHODE[c.methode]} size={18} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.ligneContrib}>{c.contributeur || 'Vous'}</Text>
                  <Text style={s.ligneDate}>
                    {new Date(c.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} · {c.methode}
                  </Text>
                </View>
                <Text style={s.ligneMontant}>{c.montant.toLocaleString('fr-FR')} XAF</Text>
              </View>
            ))
          )}
        </View>

        <View style={s.raccourcisRow}>
          <TouchableOpacity style={s.raccourciCard} onPress={() => router.push('/collectes-stats' as any)}>
            <Ionicons name="stats-chart-outline" size={22} color={C.primaire} />
            <Text style={s.raccourciLabel}>Statistiques</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.raccourciCard} onPress={() => router.push('/collectes-params' as any)}>
            <Ionicons name="settings-outline" size={22} color={C.texteSecondaire} />
            <Text style={s.raccourciLabel}>Paramètres</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <TouchableOpacity style={s.fab} onPress={() => router.push('/collectes-enregistrer' as any)}>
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
      position: 'absolute', width: 200, height: 200, borderRadius: 100,
      backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40,
    },
    retour: { paddingHorizontal: 16, paddingTop: 12 },
    headerContent: { paddingHorizontal: 16 },
    headerTitre: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 16 },
    carteJour: {
      backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 16, marginBottom: 4,
    },
    carteJourTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    carteJourLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
    carteJourMontant: { color: '#fff', fontSize: 24, fontWeight: '900', marginVertical: 4 },
    carteJourObjectif: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
    cercleWrap: { alignItems: 'center', justifyContent: 'center' },
    cercle: {
      width: 60, height: 60, borderRadius: 30,
      backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 3, borderColor: '#fff',
      justifyContent: 'center', alignItems: 'center',
    },
    cerclePct: { color: '#fff', fontSize: 14, fontWeight: '800' },
    progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, marginVertical: 10 },
    progressFill: { height: 6, backgroundColor: '#fff', borderRadius: 3 },
    carteJourCumul: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
    scroll: { flex: 1 },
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
    titreSec: { fontSize: 15, fontWeight: '800', color: C.texte },
    voirTout: { fontSize: 13, color: C.primaire, fontWeight: '600' },
    resumeRow: { flexDirection: 'row', gap: 8 },
    resumeCard: {
      flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 12,
      alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    resumeLabel: { fontSize: 11, color: C.texteSecondaire, marginBottom: 4, textAlign: 'center' },
    resumeVal: { fontSize: 13, fontWeight: '800', color: C.texte, textAlign: 'center' },
    ligneCollecte: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
    },
    ligneIcone: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    ligneContrib: { fontSize: 14, fontWeight: '700', color: C.texte },
    ligneDate: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    ligneMontant: { fontSize: 14, fontWeight: '800', color: C.primaire },
    vide: { alignItems: 'center', paddingVertical: 30, gap: 12 },
    videTexte: { fontSize: 14, color: C.texteFaible },
    btnPrimaire: {
      backgroundColor: C.primaire, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10,
    },
    btnPrimaireTexte: { color: '#fff', fontWeight: '700', fontSize: 14 },
    raccourcisRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, marginTop: 20 },
    raccourciCard: {
      flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 16,
      alignItems: 'center', gap: 8,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    raccourciLabel: { fontSize: 13, fontWeight: '700', color: C.texte },
    fab: {
      position: 'absolute', bottom: 24, right: 20,
      width: 56, height: 56, borderRadius: 28,
      backgroundColor: C.primaire,
      justifyContent: 'center', alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8,
    },
  });
}
