import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import CarteTransaction from '../components/CarteTransaction';
import ChargementIndicateur from '../components/ChargementIndicateur';
import { obtenirTransactions } from '../services/serviceComptes';
import type { Transaction } from '../types';

export default function EcranHistoriqueTransferts() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    obtenirTransactions(50).then(txns => {
      setTransactions(txns);
      setChargement(false);
    });
  }, []);

  if (chargement) return <ChargementIndicateur message="Chargement de l'historique..." />;

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Historique des transactions" afficherRetour />
      <FlatList
        data={transactions}
        keyExtractor={t => t.id}
        renderItem={({ item }) => <CarteTransaction transaction={item} />}
        contentContainerStyle={styles.liste}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  liste: { padding: 16, paddingBottom: 30 },
});
