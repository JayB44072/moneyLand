import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Couleurs, DegradeVertClair } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import CarteSolde from '../../components/CarteSolde';
import CarteTransaction from '../../components/CarteTransaction';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirComptes, obtenirTransactions, calculerSoldeTotal } from '../../services/serviceComptes';
import type { Compte, Transaction } from '../../types';

const { width } = Dimensions.get('window');

const ACTIONS_RAPIDES = [
  { id: 'depot', icone: 'arrow-down-circle-outline', label: 'Dépôt', route: '/depot-mobile-money', couleur: '#E8F5E9', couleurIcone: '#2E7D32' },
  { id: 'retrait', icone: 'arrow-up-circle-outline', label: 'Retrait', route: '/retrait-mobile-money', couleur: '#E3F2FD', couleurIcone: '#1565C0' },
  { id: 'transfert', icone: 'swap-horizontal-outline', label: 'Transfert', route: '/transfert', couleur: '#FFF3E0', couleurIcone: '#E65100' },
  { id: 'payer', icone: 'qr-code-outline', label: 'Payer', route: null, couleur: '#F3E5F5', couleurIcone: '#6A1B9A' },
] as const;

const SERVICES = [
  { id: 'credits', icone: 'cash-outline', label: 'Crédits', route: '/(tabs)/credits', couleur: '#FFF3E0' },
  { id: 'assurances', icone: 'shield-outline', label: 'Assurances', route: '/assurances', couleur: '#E8F5E9' },
  { id: 'epargne', icone: 'trending-up-outline', label: 'Épargne', route: '/(tabs)/epargne', couleur: '#E3F2FD' },
] as const;

export default function EcranTableauBord() {
  const router = useRouter();
  const { utilisateur } = useAuth();
  const insets = useSafeAreaInsets();
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [soldeVisible, setSoldeVisible] = useState(true);
  const [soldeTotal, setSoldeTotal] = useState(0);
  const [notifsNonLues, setNotifsNonLues] = useState(0);

  useFocusEffect(useCallback(() => {
    obtenirComptes().then(setComptes);
    obtenirTransactions(5).then(setTransactions);
    calculerSoldeTotal().then(setSoldeTotal);
    AsyncStorage.getItem('@ml_notifs').then(json => {
      const notifs = json ? JSON.parse(json) : [];
      setNotifsNonLues(notifs.filter((n: any) => !n.lu).length);
    });
  }, []));

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      {/* Header */}
      <LinearGradient colors={DegradeVertClair} style={styles.header}>
        <View style={styles.headerRangee}>
          <View>
            <Text style={styles.bonjour}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/notifications')} style={styles.cloche}>
            <Ionicons name="notifications-outline" size={24} color={Couleurs.blanc} />
            {notifsNonLues > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeTexte}>{notifsNonLues}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Solde total */}
        <View style={styles.soldeTotalConteneur}>
          <Text style={styles.soldeTotalLabel}>Solde total</Text>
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

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 90 }}>
        {/* Actions rapides */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>Actions rapides</Text>
          <View style={styles.grille2x2}>
            {ACTIONS_RAPIDES.map(action => (
              <TouchableOpacity
                key={action.id}
                style={[styles.actionItem, { backgroundColor: action.couleur }]}
                onPress={() => action.route && router.push(action.route as any)}
              >
                <Ionicons name={action.icone as any} size={28} color={action.couleurIcone} />
                <Text style={[styles.actionLabel, { color: action.couleurIcone }]}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Carousel comptes */}
        <View style={styles.section}>
          <View style={styles.secHeader}>
            <Text style={styles.titreSec}>Mes comptes</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/comptes')}>
              <Text style={styles.voirTout}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          {comptes.length === 0 ? (
            <TouchableOpacity style={styles.etatVide} onPress={() => router.push('/ouverture-compte')} activeOpacity={0.8}>
              <Ionicons name="add-circle-outline" size={36} color={Couleurs.primaire} />
              <Text style={styles.etatVideTitre}>Aucun compte</Text>
              <Text style={styles.etatVideDesc}>Appuyez pour ouvrir votre premier compte</Text>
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
            <Text style={styles.titreSec}>Transactions récentes</Text>
            {transactions.length > 0 && (
              <TouchableOpacity onPress={() => router.push('/historique-transferts')}>
                <Text style={styles.voirTout}>Voir tout</Text>
              </TouchableOpacity>
            )}
          </View>
          {transactions.length === 0 ? (
            <View style={styles.etatVide}>
              <Ionicons name="receipt-outline" size={36} color="#CCCCCC" />
              <Text style={styles.etatVideTitre}>Aucune transaction</Text>
              <Text style={styles.etatVideDesc}>Vos opérations apparaîtront ici</Text>
            </View>
          ) : (
            transactions.map(t => <CarteTransaction key={t.id} transaction={t} />)
          )}
        </View>

        {/* Services */}
        <View style={[styles.section, { marginBottom: 30 }]}>
          <Text style={styles.titreSec}>Nos services</Text>
          <View style={styles.services}>
            {SERVICES.map(s => (
              <TouchableOpacity
                key={s.id}
                style={[styles.serviceItem, { backgroundColor: s.couleur }]}
                onPress={() => router.push(s.route as any)}
              >
                <Ionicons name={s.icone as any} size={26} color={Couleurs.primaire} />
                <Text style={styles.serviceLabel}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: Couleurs.fond,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 12,
  },
  headerRangee: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  bonjour: {
    fontSize: 20,
    fontWeight: '800',
    color: Couleurs.blanc,
  },
  membre: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  cloche: {
    position: 'relative',
    padding: 4,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Couleurs.accent,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeTexte: {
    color: Couleurs.blanc,
    fontSize: 10,
    fontWeight: '700',
  },
  soldeTotalConteneur: {
    alignItems: 'center',
  },
  soldeTotalLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    marginBottom: 4,
  },
  soldeTotalRangee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  soldeTotal: {
    color: Couleurs.blanc,
    fontSize: 28,
    fontWeight: '800',
  },
  oeil: {
    padding: 4,
  },
  scroll: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  secHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titreSec: {
    fontSize: 16,
    fontWeight: '700',
    color: Couleurs.texte,
    marginBottom: 12,
  },
  voirTout: {
    fontSize: 13,
    color: Couleurs.primaire,
    fontWeight: '600',
  },
  grille2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionItem: {
    width: (width - 32 - 12) / 2,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  actionLabel: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
  },
  services: {
    flexDirection: 'row',
    gap: 12,
  },
  serviceItem: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  serviceLabel: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '700',
    color: Couleurs.texte,
    textAlign: 'center',
  },
  etatVide: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#EEEEEE',
    borderStyle: 'dashed',
    gap: 8,
  },
  etatVideTitre: {
    fontSize: 15,
    fontWeight: '700',
    color: '#444',
  },
  etatVideDesc: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
