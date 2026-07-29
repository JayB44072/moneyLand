import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import EnTete from '../../components/EnTete';
import CarteTransaction from '../../components/CarteTransaction';
import { obtenirTransactions, obtenirTransactionsCompte } from '../../services/serviceComptes';
import type { Transaction } from '../../types';

export default function EcranHistoriqueTransferts() {
  const { compteId } = useLocalSearchParams<{ compteId?: string }>();
  const { C } = useTheme();
  const { t } = useLangue();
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
    <View style={[styles.conteneur, { backgroundColor: C.fond }]}>
      <EnTete titre={t('detailcompte.historique')} afficherRetour />
      {!chargement && transactions.length === 0 ? (
        <View style={styles.vide}>
          <Ionicons name="receipt-outline" size={56} color={C.texteFaible} />
          <Text style={[styles.videTexte, { color: C.texteFaible }]}>{t('accueil.aucune_transaction')}</Text>
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={tr => tr.id}
          renderItem={({ item }) => <CarteTransaction transaction={item} />}
          contentContainerStyle={styles.liste}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1 },
  liste: { padding: 16, paddingBottom: 30 },
  vide: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  videTexte: { fontSize: 15 },
});
