import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import CarteSolde from '../components/CarteSolde';
import CarteTransaction from '../components/CarteTransaction';
import { obtenirComptes, obtenirTransactionsCompte } from '../services/serviceComptes';
import type { Compte, Transaction } from '../types';

export default function EcranDetailCompte() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [compte, setCompte] = useState<Compte | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useFocusEffect(useCallback(() => {
    async function charger() {
      const comptes = await obtenirComptes();
      const c = id ? comptes.find(c => c.id === id) ?? comptes[0] : comptes[0];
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
      <EnTete titre="Détail du compte" afficherRetour />

      {compte && (
        <FlatList
          data={transactions}
          keyExtractor={t => t.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.contenu}
          ListHeaderComponent={
            <>
              <View style={s.carteWrap}>
                <CarteSolde compte={compte} />
              </View>
              <View style={s.actions}>
                <BtnAction icone="arrow-down-circle-outline" label="Dépôt"
                  onPress={() => router.push('/depot-mobile-money')} />
                <BtnAction icone="arrow-up-circle-outline" label="Retrait"
                  onPress={() => router.push('/retrait-mobile-money')} />
                <BtnAction icone="swap-horizontal-outline" label="Transfert"
                  onPress={() => router.push('/transfert')} />
              </View>
              <Text style={s.titreSec}>Historique des transactions</Text>
              {transactions.length === 0 && (
                <View style={s.vide}>
                  <Ionicons name="receipt-outline" size={44} color="#DDD" />
                  <Text style={s.videTxt}>Aucune transaction pour ce compte</Text>
                </View>
              )}
            </>
          }
          renderItem={({ item }) => <CarteTransaction transaction={item} />}
        />
      )}
    </View>
  );
}

function BtnAction({ icone, label, onPress }: { icone: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.btnAction} onPress={onPress} activeOpacity={0.8}>
      <Ionicons name={icone as any} size={22} color={Couleurs.primaire} />
      <Text style={s.btnActionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  contenu: { padding: 16, paddingBottom: 60 },
  carteWrap: { marginBottom: 16 },
  actions: {
    flexDirection: 'row', gap: 10, marginBottom: 20,
  },
  btnAction: {
    flex: 1, alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 14, paddingVertical: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  btnActionLabel: { fontSize: 11, fontWeight: '600', color: Couleurs.primaire },
  titreSec: {
    fontSize: 12, fontWeight: '700', color: '#999',
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10,
  },
  vide: { alignItems: 'center', gap: 10, marginTop: 40 },
  videTxt: { fontSize: 14, color: '#AAA' },
});
