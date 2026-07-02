import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import CarteSolde from '../components/CarteSolde';
import CarteTransaction from '../components/CarteTransaction';
import { obtenirComptes, obtenirTransactions } from '../services/serviceComptes';
import type { Compte, Transaction } from '../types';

export default function EcranDetailCompte() {
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    obtenirComptes().then(setComptes);
    obtenirTransactions().then(setTransactions);
  }, []);

  const compte = comptes[0];

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Détail du compte" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {compte && (
          <View style={styles.carteConteneur}>
            <CarteSolde compte={compte} />
          </View>
        )}
        {transactions.map(t => <CarteTransaction key={t.id} transaction={t} />)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  carteConteneur: { marginBottom: 20 },
});
