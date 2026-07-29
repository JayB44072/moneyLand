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
  obtenirSoldeFonds, obtenirContributions, obtenirDemandes,
  totalContributions, totalAidesAccordees,
} from '../../services/serviceFondsSolidarite';
import type { ContributionFonds, DemandeAide } from '../../types';

const ACTIONS = [
  { id: 'contribuer',  icone: 'add-circle-outline',     label: 'Contribuer',  route: '/fonds-contribuer' },
  { id: 'demande',     icone: 'hand-left-outline',       label: 'Demander',    route: '/fonds-demande' },
  { id: 'historique',  icone: 'time-outline',             label: 'Historique',  route: '/fonds-historique' },
  { id: 'eligibilite', icone: 'shield-checkmark-outline', label: 'Éligibilité', route: '/fonds-eligibilite' },
] as const;

export default function EcranFondsSolidarite() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [solde, setSolde] = useState(0);
  const [contributions, setContributions] = useState<ContributionFonds[]>([]);
  const [demandes, setDemandes] = useState<DemandeAide[]>([]);

  useFocusEffect(useCallback(() => {
    Promise.all([
      obtenirSoldeFonds().then(setSolde),
      obtenirContributions().then(setContributions),
      obtenirDemandes().then(setDemandes),
    ]);
  }, []));

  const totalContribs = totalContributions(contributions);
  const totalAides = totalAidesAccordees(demandes);
  const dernieresContribs = contributions.slice(0, 3);
  const demandesRecentes = demandes.slice(0, 2);

  const STATUT_COULEUR: Record<string, string> = {
    en_attente: '#FF9800', accepte: C.succes, refuse: C.erreur,
  };

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <LinearGradient colors={DegradeVert} style={s.header}>
        <View style={s.decoC} />
        <TouchableOpacity onPress={() => router.back()} style={s.retour}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={s.headerContent}>
          <Text style={s.headerTitre}>Fonds de solidarité</Text>
          <View style={s.soldeCard}>
            <Text style={s.soldeLabel}>Solde du fonds</Text>
            <Text style={s.soldeMontant}>{formatMonnaie(solde)}</Text>
            <View style={s.kpiRow}>
              <View style={s.kpi}>
                <Text style={s.kpiLabel}>Mes contributions</Text>
                <Text style={s.kpiVal}>{formatMonnaie(totalContribs)}</Text>
              </View>
              <View style={s.kpiDivider} />
              <View style={s.kpi}>
                <Text style={s.kpiLabel}>Aides reçues</Text>
                <Text style={s.kpiVal}>{formatMonnaie(totalAides)}</Text>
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
          <View style={s.secHeader}>
            <Text style={s.titreSec}>Mes contributions récentes</Text>
            <TouchableOpacity onPress={() => router.push('/fonds-historique' as any)}>
              <Text style={s.voirTout}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          {dernieresContribs.length === 0 ? (
            <View style={s.vide}>
              <Ionicons name="heart-outline" size={40} color={C.bordure} />
              <Text style={s.videTexte}>Aucune contribution</Text>
              <TouchableOpacity style={s.btnPrimaire} onPress={() => router.push('/fonds-contribuer' as any)}>
                <Text style={s.btnPrimaireTxt}>Contribuer maintenant</Text>
              </TouchableOpacity>
            </View>
          ) : (
            dernieresContribs.map(c => (
              <View key={c.id} style={s.ligne}>
                <View style={s.ligneIcone}>
                  <Ionicons name="heart-outline" size={18} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.ligneLabel}>{c.methode}</Text>
                  <Text style={s.ligneDate}>
                    {new Date(c.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </Text>
                </View>
                <Text style={s.ligneMontant}>{formatMonnaie(c.montant)}</Text>
              </View>
            ))
          )}
        </View>

        {demandesRecentes.length > 0 && (
          <View style={s.section}>
            <View style={s.secHeader}>
              <Text style={s.titreSec}>Mes demandes</Text>
              <TouchableOpacity onPress={() => router.push('/fonds-mes-demandes' as any)}>
                <Text style={s.voirTout}>Voir tout</Text>
              </TouchableOpacity>
            </View>
            {demandesRecentes.map(d => (
              <TouchableOpacity
                key={d.id}
                style={s.demandeCard}
                onPress={() => router.push({ pathname: '/fonds-detail-demande', params: { id: d.id } } as any)}
              >
                <View>
                  <Text style={s.demandeMotif}>{d.motif}</Text>
                  <Text style={s.demandeRef}>{d.reference}</Text>
                </View>
                <View style={[s.statutBadge, { backgroundColor: STATUT_COULEUR[d.statut] + '20' }]}>
                  <Text style={[s.statutTxt, { color: STATUT_COULEUR[d.statut] }]}>
                    {d.statut === 'en_attente' ? '⏳ En attente' : d.statut === 'accepte' ? '✓ Accepté' : '✗ Refusé'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={s.section}>
          <TouchableOpacity style={s.statsBtn} onPress={() => router.push('/fonds-stats' as any)}>
            <Ionicons name="stats-chart-outline" size={20} color={C.primaire} />
            <Text style={s.statsBtnTxt}>Voir les statistiques du fonds</Text>
            <Ionicons name="chevron-forward" size={16} color={C.primaire} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <TouchableOpacity style={s.fab} onPress={() => router.push('/fonds-contribuer' as any)}>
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
    soldeCard: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 16 },
    soldeLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 4 },
    soldeMontant: { color: '#fff', fontSize: 28, fontWeight: '900', marginBottom: 14 },
    kpiRow: { flexDirection: 'row', alignItems: 'center' },
    kpi: { flex: 1 },
    kpiLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 11 },
    kpiVal: { color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 2 },
    kpiDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 16 },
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
    vide: { alignItems: 'center', paddingVertical: 24, gap: 10 },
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
    ligneLabel: { fontSize: 14, fontWeight: '700', color: C.texte },
    ligneDate: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    ligneMontant: { fontSize: 13, fontWeight: '800', color: C.primaire },
    demandeCard: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    demandeMotif: { fontSize: 14, fontWeight: '700', color: C.texte },
    demandeRef: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    statutBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
    statutTxt: { fontSize: 12, fontWeight: '700' },
    statsBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.surface, borderRadius: 14, padding: 16,
      borderWidth: 1.5, borderColor: C.primaire + '40',
    },
    statsBtnTxt: { flex: 1, fontSize: 14, fontWeight: '700', color: C.primaire },
    fab: {
      position: 'absolute', bottom: 24, right: 20,
      width: 56, height: 56, borderRadius: 28, backgroundColor: C.primaire,
      justifyContent: 'center', alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8,
    },
  });
}
