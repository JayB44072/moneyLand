import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import CarteTransaction from '../components/CarteTransaction';
import { obtenirTransactions, obtenirTransactionsCompte } from '../services/serviceComptes';
import type { Transaction } from '../types';

export default function EcranHistoriqueTransferts() {
  const { compteId } = useLocalSearchParams<{ compteId?: string }>();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chargement, setChargement] = useState(true);

  useFocusEffect(useCallback(() => {
    async function charger() {
      setChargement(true);
      const txns = compteId
        ? await obtenirTransactionsCompte(compteId)
        : await obtenirTransactions(50);
      setTransactions(txns);
      setChargement(false);
    }
    charger();
  }, [compteId]));

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Historique des transactions" afficherRetour />
      {!chargement && transactions.length === 0 ? (
        <View style={styles.vide}>
          <Ionicons name="receipt-outline" size={56} color="#DDD" />
          <Text style={styles.videTexte}>Aucune transaction</Text>
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={t => t.id}
          renderItem={({ item }) => <CarteTransaction transaction={item} />}
          contentContainerStyle={styles.liste}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  liste: { padding: 16, paddingBottom: 30 },
  vide: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  videTexte: { fontSize: 15, color: '#AAA' },
});
