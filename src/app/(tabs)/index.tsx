import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Dimensions, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DegradeVertClair } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import CarteSolde from '../../components/CarteSolde';
import CarteTransaction from '../../components/CarteTransaction';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirComptes, obtenirTransactions, calculerSoldeTotal } from '../../services/serviceComptes';
import SkeletonAccueil from '../../components/skeletons/SkeletonAccueil';
import type { Compte, Transaction } from '../../types';

const { width } = Dimensions.get('window');

const ACTIONS_RAPIDES = [
  { id: 'depot',     icone: 'arrow-down-circle-outline', cle: 'action.depot',     route: '/depot-mobile-money',   pastel: '#E8F5E9', couleurIcone: '#2E7D32' },
  { id: 'retrait',   icone: 'arrow-up-circle-outline',   cle: 'action.retrait',   route: '/retrait-mobile-money', pastel: '#E3F2FD', couleurIcone: '#1565C0' },
  { id: 'transfert', icone: 'swap-horizontal-outline',   cle: 'action.transfert', route: '/transfert',            pastel: '#FFF3E0', couleurIcone: '#E65100' },
  { id: 'payer',     icone: 'qr-code-outline',           cle: 'action.payer',     route: '/payer-qr',             pastel: '#F3E5F5', couleurIcone: '#6A1B9A' },
] as const;

const SERVICES = [
  { id: 'credits',    icone: 'cash-outline',            cle: 'service.credits',    route: '/(tabs)/credits',   pastel: '#FFF3E0' },
  { id: 'assurances', icone: 'shield-outline',          cle: 'service.assurances', route: '/assurances',       pastel: '#E8F5E9' },
  { id: 'epargne',    icone: 'trending-up-outline',     cle: 'service.epargne',    route: '/(tabs)/epargne',   pastel: '#E3F2FD' },
  { id: 'transferts', icone: 'swap-horizontal-outline', cle: 'service.transferts', route: '/transfert',        pastel: '#FCE4EC' },
  { id: 'collectes',  icone: 'calendar-outline',        cle: 'service.collectes',  route: '/collectes',        pastel: '#F3E5F5' },
  { id: 'parts',      icone: 'pie-chart-outline',       cle: 'service.parts',      route: '/parts-sociales',   pastel: '#E0F2F1' },
  { id: 'solidarite', icone: 'people-outline',          cle: 'service.solidarite', route: '/fonds-solidarite', pastel: '#FFF8E1' },
];

export default function EcranTableauBord() {
  const router = useRouter();
  const { utilisateur } = useAuth();
  const { C } = useTheme();
  const { t } = useLangue();
  const insets = useSafeAreaInsets();
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [soldeVisible, setSoldeVisible] = useState(true);
  const [soldeTotal, setSoldeTotal] = useState(0);
  const [notifsNonLues, setNotifsNonLues] = useState(0);
  const [chargement, setChargement] = useState(true);

  const sombre = C.schema === 'sombre';
  const styles = React.useMemo(() => creerStyles(C), [C]);

  useFocusEffect(useCallback(() => {
    setChargement(true);
    Promise.all([
      obtenirComptes().then(setComptes),
      obtenirTransactions(5).then(setTransactions),
      calculerSoldeTotal().then(setSoldeTotal),
      AsyncStorage.getItem('@ml_notifs').then(json => {
        const notifs = json ? JSON.parse(json) : [];
        setNotifsNonLues(notifs.filter((n: any) => !n.lu).length);
      }),
    ]).finally(() => setChargement(false));
  }, []));

  if (chargement) return <SkeletonAccueil topPad={insets.top} />;

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      {/* Header */}
      <LinearGradient colors={DegradeVertClair} style={styles.header}>
        <View style={styles.headerRangee}>
          <View style={styles.headerIdentite}>
            <TouchableOpacity onPress={() => router.push('/(tabs)/profil')} activeOpacity={0.85}>
              {utilisateur?.avatar ? (
                <Image source={{ uri: utilisateur.avatar }} style={styles.headerAvatar} />
              ) : (
                <View style={styles.headerAvatarPlaceholder}>
                  <Text style={styles.headerAvatarInitiales}>
                    {utilisateur ? `${utilisateur.prenom[0]}${utilisateur.nom[0]}`.toUpperCase() : 'ML'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <View>
              <Text style={styles.bonjour}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/notifications')} style={styles.cloche}>
            <Ionicons name="notifications-outline" size={24} color="#fff" />
            {notifsNonLues > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeTexte}>{notifsNonLues}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Solde total */}
        <View style={styles.soldeTotalConteneur}>
          <Text style={styles.soldeTotalLabel}>{t('accueil.solde_total')}</Text>
          <View style={styles.soldeTotalRangee}>
            <Text style={styles.soldeTotal}>
              {soldeVisible ? formatMonnaie(soldeTotal) : '••• ••• FCFA'}
            </Text>
            <TouchableOpacity onPress={() => setSoldeVisible(v => !v)} style={styles.oeil}>
              <Ionicons name={soldeVisible ? 'eye-outline' : 'eye-off-outline'} size={20} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Actions rapides */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>{t('accueil.actions_rapides')}</Text>
          <View style={styles.grille2x2}>
            {ACTIONS_RAPIDES.map(action => (
              <TouchableOpacity
                key={action.id}
                style={[styles.actionItem, { backgroundColor: sombre ? action.couleurIcone + '26' : action.pastel }]}
                onPress={() => action.route && router.push(action.route as any)}
              >
                <Ionicons name={action.icone as any} size={28} color={sombre ? '#fff' : action.couleurIcone} />
                <Text style={[styles.actionLabel, { color: sombre ? '#fff' : action.couleurIcone }]}>{t(action.cle)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Carousel comptes */}
        <View style={styles.section}>
          <View style={styles.secHeader}>
            <Text style={styles.titreSec}>{t('accueil.mes_comptes')}</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/comptes')}>
              <Text style={styles.voirTout}>{t('commun.voir_tout')}</Text>
            </TouchableOpacity>
          </View>
          {comptes.length === 0 ? (
            <TouchableOpacity style={styles.etatVide} onPress={() => router.push('/ouverture-compte')} activeOpacity={0.8}>
              <Ionicons name="add-circle-outline" size={36} color={C.primaire} />
              <Text style={styles.etatVideTitre}>{t('accueil.aucun_compte')}</Text>
              <Text style={styles.etatVideDesc}>{t('accueil.ouvrir_desc')}</Text>
            </TouchableOpacity>
          ) : (
            <FlatList
              data={comptes}
              keyExtractor={c => c.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={width - 48}
              decelerationRate="fast"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={{ width: width - 48, marginRight: 12 }}
                  activeOpacity={0.92}
                  onPress={() => router.push({ pathname: '/detail-compte', params: { id: item.id } })}
                >
                  <CarteSolde compte={item} />
                </TouchableOpacity>
              )}
              contentContainerStyle={{ paddingRight: 20 }}
            />
          )}
        </View>

        {/* Transactions récentes */}
        <View style={styles.section}>
          <View style={styles.secHeader}>
            <Text style={styles.titreSec}>{t('accueil.transactions_recentes')}</Text>
            {transactions.length > 0 && (
              <TouchableOpacity onPress={() => router.push('/historique-transferts')}>
                <Text style={styles.voirTout}>{t('commun.voir_tout')}</Text>
              </TouchableOpacity>
            )}
          </View>
          {transactions.length === 0 ? (
            <View style={styles.etatVide}>
              <Ionicons name="receipt-outline" size={36} color={C.texteFaible} />
              <Text style={styles.etatVideTitre}>{t('accueil.aucune_transaction')}</Text>
              <Text style={styles.etatVideDesc}>{t('accueil.transaction_desc')}</Text>
            </View>
          ) : (
            transactions.map(tr => <CarteTransaction key={tr.id} transaction={tr} />)
          )}
        </View>

        {/* Services */}
        <View style={[styles.section, { marginBottom: 30 }]}>
          <Text style={styles.titreSec}>{t('accueil.nos_services')}</Text>
          <View style={styles.servicesGrille}>
            {SERVICES.map(svc => (
              <TouchableOpacity
                key={svc.id}
                style={[styles.serviceItem, { backgroundColor: sombre ? C.surface2 : svc.pastel }]}
                onPress={() => router.push(svc.route as any)}
              >
                <Ionicons name={svc.icone as any} size={26} color={C.primaire} />
                <Text style={styles.serviceLabel}>{t(svc.cle)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12 },
    headerRangee: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
    headerIdentite: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    headerAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
    headerAvatarPlaceholder: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.25)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
      justifyContent: 'center', alignItems: 'center',
    },
    headerAvatarInitiales: { color: '#fff', fontSize: 14, fontWeight: '800' },
    bonjour: { fontSize: 18, fontWeight: '800', color: '#fff' },
    cloche: { position: 'relative', padding: 4 },
    badge: {
      position: 'absolute', top: 0, right: 0,
      backgroundColor: C.accent, width: 18, height: 18, borderRadius: 9,
      justifyContent: 'center', alignItems: 'center',
    },
    badgeTexte: { color: '#fff', fontSize: 10, fontWeight: '700' },
    soldeTotalConteneur: { alignItems: 'center' },
    soldeTotalLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 4 },
    soldeTotalRangee: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    soldeTotal: { color: '#fff', fontSize: 28, fontWeight: '800' },
    oeil: { padding: 4 },
    scroll: { flex: 1, padding: 16 },
    section: { marginBottom: 20 },
    secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    titreSec: { fontSize: 16, fontWeight: '700', color: C.texte, marginBottom: 12 },
    voirTout: { fontSize: 13, color: C.primaire, fontWeight: '600' },
    grille2x2: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    actionItem: {
      width: (width - 32 - 12) / 2, borderRadius: 16, padding: 16,
      alignItems: 'center', justifyContent: 'center', minHeight: 80,
    },
    actionLabel: { marginTop: 8, fontSize: 13, fontWeight: '700' },
    servicesGrille: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 10, justifyContent: 'flex-start' },
    serviceItem: {
      width: Math.floor((width - 32 - 20) / 3), borderRadius: 14, padding: 14,
      alignItems: 'center', justifyContent: 'center', minHeight: 80,
    },
    serviceLabel: { marginTop: 8, fontSize: 11, fontWeight: '700', color: C.texte, textAlign: 'center' },
    etatVide: {
      backgroundColor: C.surface, borderRadius: 16, padding: 28, alignItems: 'center',
      borderWidth: 1.5, borderColor: C.bordure, borderStyle: 'dashed', gap: 8,
    },
    etatVideTitre: { fontSize: 15, fontWeight: '700', color: C.texteSecondaire },
    etatVideDesc: { fontSize: 12, color: C.texteFaible, textAlign: 'center' },
  });
}
