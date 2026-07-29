import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import BadgeStatut from '../../components/BadgeStatut';
import { formatMonnaie } from '../../utils/formatMonnaie';
import {
  obtenirCredits, traiterCreditsEnAttente, totalDu,
} from '../../services/serviceCredits';
import { ICONE_TYPE, libelleType } from '../../constants/credits';
import SkeletonCredits from '../../components/skeletons/SkeletonCredits';
import type { Credit } from '../../types';

function formaterDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formaterDateLongue(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function EcranCredits() {
  const router = useRouter();
  const { C } = useTheme();
  const { t } = useLangue();
  const insets = useSafeAreaInsets();
  const [credits, setCredits] = useState<Credit[]>([]);
  const [masquerSolde, setMasquerSolde] = useState(false);
  const [chargement, setChargement] = useState(true);

  const s = React.useMemo(() => creerStyles(C), [C]);

  useFocusEffect(useCallback(() => {
    setChargement(true);
    (async () => {
      await traiterCreditsEnAttente();
      setCredits(await obtenirCredits());
      setChargement(false);
    })();
  }, []));

  const creditsActifs = credits.filter(c => c.statut === 'actif' || c.statut === 'en_retard');
  const totalEmprunte = creditsActifs.reduce((sum, c) => sum + c.montant, 0);
  const totalRembourse = creditsActifs.reduce((sum, c) => sum + c.montantRembourse, 0);
  const totalRestant = creditsActifs.reduce((sum, c) => sum + (totalDu(c) - c.montantRembourse), 0);
  const pctRembourse = totalEmprunte > 0 ? Math.round((totalRembourse / totalEmprunte) * 100) : 0;

  const echeances = creditsActifs
    .map(c => ({ credit: c, date: c.dateFin, montant: c.mensualite }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  if (chargement) return <SkeletonCredits topPad={topPad} />;

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitre}>{t('credits.titre')}</Text>
        <TouchableOpacity hitSlop={10} onPress={() => router.push('/notifications')}>
          <Ionicons name="notifications-outline" size={22} color={C.texte} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Carte crédit disponible */}
        <LinearGradient colors={[DegradeVert[0], DegradeVert[1]]} style={s.gradientCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={s.gradientRow}>
            <Text style={s.gradientLabel}>TOTAL EMPRUNTÉ EN COURS</Text>
            <TouchableOpacity onPress={() => setMasquerSolde(!masquerSolde)} hitSlop={10}>
              <Ionicons name={masquerSolde ? 'eye-off-outline' : 'eye-outline'} size={18} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>
          <Text style={s.gradientMontant}>
            {masquerSolde ? '••• •••' : totalEmprunte.toLocaleString('fr-FR')} <Text style={s.gradientDevise}>FCFA</Text>
          </Text>

          {creditsActifs.length > 0 ? (
            <>
              <Text style={s.gradientLimite}>Reste à rembourser : {masquerSolde ? '•••' : totalRestant.toLocaleString('fr-FR')} FCFA</Text>
              <View style={s.gradientBarFond}>
                <View style={[s.gradientBar, { width: `${Math.min(100, pctRembourse)}%` as any }]} />
              </View>
              <Text style={s.gradientPct}>{pctRembourse}% remboursé</Text>
            </>
          ) : (
            <Text style={s.gradientLimite}>Aucun crédit actif — faites une demande ci-dessous</Text>
          )}

          <TouchableOpacity style={s.gradientBtn} onPress={() => router.push('/demande-credit')} activeOpacity={0.85}>
            <Text style={s.gradientBtnTxt}>{t('credits.demander')}</Text>
          </TouchableOpacity>

          <View style={s.gradientIconBox}>
            <Ionicons name="card-outline" size={44} color="rgba(255,255,255,0.15)" />
          </View>
        </LinearGradient>

        {/* Crédits en cours */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitre}>{t('credits.en_cours')}</Text>
            {credits.length > 2 && <Text style={s.voirTout}>{t('commun.voir_tout')}</Text>}
          </View>

          {credits.length === 0 ? (
            <View style={s.videCard}>
              <Ionicons name="wallet-outline" size={36} color={C.texteFaible} />
              <Text style={s.videTexte}>{t('credits.vide')}</Text>
              <Text style={s.videSous}>{t('credits.vide_sous')}</Text>
            </View>
          ) : (
            credits.map(credit => {
              const total = totalDu(credit);
              const pct = total > 0 ? Math.round((credit.montantRembourse / total) * 100) : 0;
              return (
                <TouchableOpacity
                  key={credit.id}
                  style={s.creditCard}
                  activeOpacity={0.7}
                  onPress={() => router.push({ pathname: '/suivi-credit', params: { creditId: credit.id } })}
                >
                  <View style={s.creditRow}>
                    <View style={s.creditIconBox}>
                      <Ionicons name={(ICONE_TYPE[credit.type] || 'cash-outline') as any} size={20} color={C.primaire} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={s.creditTopRow}>
                        <Text style={s.creditType}>{libelleType(credit.type)}</Text>
                        <Text style={s.creditMontant}>{formatMonnaie(credit.montant)}</Text>
                      </View>
                      <View style={s.creditTopRow}>
                        <Text style={s.creditRef}>{t('credits.ref')} : {credit.id.slice(0, 12)}</Text>
                        <Text style={s.creditSur}>{t('credits.sur')} {formatMonnaie(total)}</Text>
                      </View>
                    </View>
                  </View>

                  {credit.statut === 'actif' || credit.statut === 'en_retard' ? (
                    <>
                      <View style={s.creditBarFond}>
                        <View style={[s.creditBar, { width: `${pct}%` as any }]} />
                      </View>
                      <View style={s.creditBottomRow}>
                        <Text style={s.creditRestant}>{t('credits.reste')}</Text>
                        <Text style={s.creditEcheance}>
                          {t('credits.echeance')} : <Text style={{ color: C.erreur }}>{formaterDate(credit.dateFin)}</Text>
                        </Text>
                      </View>
                    </>
                  ) : (
                    <View style={{ marginTop: 10 }}>
                      <BadgeStatut statut={credit.statut} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Échéances à venir */}
        {echeances.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitre}>{t('credits.echeances_venir')}</Text>
            </View>
            <View style={s.echeancesCard}>
              {echeances.map((e, i) => (
                <TouchableOpacity
                  key={e.credit.id}
                  style={[s.echeanceLigne, i < echeances.length - 1 && s.echeanceBordure]}
                  onPress={() => router.push({ pathname: '/suivi-credit', params: { creditId: e.credit.id } })}
                  activeOpacity={0.7}
                >
                  <View style={s.echeanceIconBox}>
                    <Ionicons name="calendar-outline" size={18} color={C.primaire} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.echeanceDate}>{formaterDateLongue(e.date)}</Text>
                    <Text style={s.echeanceLabel}>{e.credit.type} ({e.credit.id.slice(0, 10)})</Text>
                  </View>
                  <Text style={s.echeanceMontant}>{formatMonnaie(e.montant)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={C.texteFaible} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Historique récent */}
        {credits.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitre}>{t('credits.historique')}</Text>
            </View>
            <View style={s.echeancesCard}>
              {credits.slice(0, 4).map((c, i) => {
                const estRembourse = c.statut === 'rembourse';
                return (
                  <View key={c.id} style={[s.histoLigne, i < Math.min(credits.length, 4) - 1 && s.echeanceBordure]}>
                    <View style={[s.histoIconBox, { backgroundColor: estRembourse ? '#1565C022' : C.primaire + '22' }]}>
                      <Ionicons
                        name={estRembourse ? 'checkmark-circle-outline' : 'trending-up-outline'}
                        size={18}
                        color={estRembourse ? '#1565C0' : C.primaire}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.histoTitre}>
                        {estRembourse ? t('credits.solde') : c.statut === 'en_attente' ? t('credits.demande_soumise') : t('credits.accorde')}
                      </Text>
                      <Text style={s.histoDate}>{formaterDate(c.dateDebut)}</Text>
                    </View>
                    <Text style={[s.histoMontant, { color: estRembourse ? '#1565C0' : C.primaire }]}>
                      {estRembourse ? '' : '+ '}{formatMonnaie(c.montant)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 20, paddingVertical: 14,
      backgroundColor: C.entete, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    headerTitre: { fontSize: 20, fontWeight: '800', color: C.texte },

    gradientCard: { margin: 16, borderRadius: 20, padding: 24, overflow: 'hidden' },
    gradientRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    gradientLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.75)', letterSpacing: 0.5 },
    gradientMontant: { fontSize: 34, fontWeight: '900', color: '#fff', marginTop: 6 },
    gradientDevise: { fontSize: 16, fontWeight: '600' },
    gradientLimite: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
    gradientBarFond: { height: 6, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 3, marginTop: 14, overflow: 'hidden' },
    gradientBar: { height: '100%', backgroundColor: '#fff', borderRadius: 3 },
    gradientPct: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 6 },
    gradientBtn: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 18 },
    gradientBtnTxt: { fontSize: 14, fontWeight: '800', color: C.primaire, letterSpacing: 0.3 },
    gradientIconBox: { position: 'absolute', top: 16, right: 20 },

    section: { paddingHorizontal: 16, marginBottom: 8 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    sectionTitre: { fontSize: 16, fontWeight: '800', color: C.texte },
    voirTout: { fontSize: 13, fontWeight: '600', color: C.primaire },

    videCard: { backgroundColor: C.surface, borderRadius: 16, padding: 30, alignItems: 'center' },
    videTexte: { fontSize: 14, fontWeight: '600', color: C.texteFaible, marginTop: 12 },
    videSous: { fontSize: 12, color: C.texteFaible, marginTop: 4, textAlign: 'center' },

    creditCard: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 12,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    },
    creditRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    creditIconBox: {
      width: 42, height: 42, borderRadius: 12, backgroundColor: C.primaire + '22',
      justifyContent: 'center', alignItems: 'center',
    },
    creditTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
    creditType: { fontSize: 14, fontWeight: '700', color: C.texte },
    creditMontant: { fontSize: 15, fontWeight: '800', color: C.primaire },
    creditRef: { fontSize: 11, color: C.texteFaible },
    creditSur: { fontSize: 11, color: C.texteFaible },
    creditBarFond: { height: 5, backgroundColor: C.bordure, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
    creditBar: { height: '100%', backgroundColor: C.primaire, borderRadius: 3 },
    creditBottomRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    creditRestant: { fontSize: 11, color: C.texteFaible },
    creditEcheance: { fontSize: 11, color: C.texteFaible },

    echeancesCard: { backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden' },
    echeanceLigne: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    echeanceBordure: { borderBottomWidth: 1, borderBottomColor: C.bordure },
    echeanceIconBox: {
      width: 38, height: 38, borderRadius: 10, backgroundColor: C.primaire + '22',
      justifyContent: 'center', alignItems: 'center',
    },
    echeanceDate: { fontSize: 14, fontWeight: '700', color: C.texte },
    echeanceLabel: { fontSize: 11, color: C.texteFaible, marginTop: 2 },
    echeanceMontant: { fontSize: 14, fontWeight: '800', color: C.texte, marginRight: 4 },

    histoLigne: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    histoIconBox: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
    histoTitre: { fontSize: 13, fontWeight: '600', color: C.texte },
    histoDate: { fontSize: 11, color: C.texteFaible, marginTop: 2 },
    histoMontant: { fontSize: 13, fontWeight: '800' },
  });
}
