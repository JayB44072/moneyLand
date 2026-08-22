import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import EnTete from '../../components/EnTete';
import CarteSolde from '../../components/CarteSolde';
import CarteTransaction from '../../components/CarteTransaction';
import { obtenirComptes, obtenirTransactionsCompte } from '../../services/serviceComptes';
import type { Compte, Transaction } from '../../types';

function BtnAction({ C, icone, label, onPress }: { C: PaletteTheme; icone: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={{
        flex: 1, alignItems: 'center', gap: 6,
        backgroundColor: C.surface, borderRadius: 14, paddingVertical: 14,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
      }}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Ionicons name={icone as any} size={22} color={C.primaire} />
      <Text style={{ fontSize: 11, fontWeight: '600', color: C.primaire }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function EcranDetailCompte() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { C } = useTheme();
  const { t } = useLangue();
  const [compte, setCompte] = useState<Compte | null>(null);
  const [tousComptes, setTousComptes] = useState<Compte[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const s = React.useMemo(() => creerStyles(C), [C]);

  useFocusEffect(useCallback(() => {
    async function charger() {
      const comptes = await obtenirComptes();
      setTousComptes(comptes);
      const c = id ? comptes.find(cc => cc.id === id) ?? comptes[0] : comptes[0];
      if (c) {
        setCompte(c);
        const txns = await obtenirTransactionsCompte(c.id);
        setTransactions(txns);
      }
    }
    charger();
  }, [id]));

  return (
    <View style={s.conteneur}>
      <EnTete titre={t('detailcompte.titre')} afficherRetour />

      {compte && (
        <FlatList
          data={transactions}
          keyExtractor={tr => tr.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.contenu}
          ListHeaderComponent={
            <>
              <View style={s.carteWrap}>
                <CarteSolde compte={compte} />
              </View>
              <View style={s.actions}>
                <BtnAction C={C} icone="arrow-down-circle-outline" label={t('action.depot')}
                  onPress={() => router.push('/depot-mobile-money')} />
                <BtnAction C={C} icone="arrow-up-circle-outline" label={t('action.retrait')}
                  onPress={() => router.push('/retrait-mobile-money')} />
                <BtnAction C={C} icone="swap-horizontal-outline" label={t('action.transfert')}
                  onPress={() => router.push('/transfert')} />
              </View>
              <Text style={s.titreSec}>{t('detailcompte.historique')}</Text>
              {transactions.length === 0 && (
                <View style={s.vide}>
                  <Ionicons name="receipt-outline" size={44} color={C.texteFaible} />
                  <Text style={s.videTxt}>{t('detailcompte.aucune')}</Text>
                </View>
              )}
            </>
          }
          renderItem={({ item }) => <CarteTransaction transaction={item} comptes={tousComptes} />}
        />
      )}
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    contenu: { padding: 16, paddingBottom: 60 },
    carteWrap: { marginBottom: 16 },
    actions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    titreSec: {
      fontSize: 12, fontWeight: '700', color: C.texteFaible,
      textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10,
    },
    vide: { alignItems: 'center', gap: 10, marginTop: 40 },
    videTxt: { fontSize: 14, color: C.texteFaible },
  });
}
