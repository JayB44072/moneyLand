import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { Transaction } from '../types';

interface Props {
  transaction: Transaction;
}

function formaterDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function CarteTransaction({ transaction }: Props) {
  const estEntrant = transaction.sens === 'entrant';

  return (
    <View style={styles.carte}>
      <View style={[styles.iconeConteneur, { backgroundColor: estEntrant ? '#E8F5E9' : '#FFEBEE' }]}>
        <Ionicons
          name={estEntrant ? 'arrow-down-outline' : 'arrow-up-outline'}
          size={20}
          color={estEntrant ? Couleurs.succes : Couleurs.erreur}
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.libelle} numberOfLines={1}>
          {transaction.libelle}
        </Text>
        <Text style={styles.date}>{formaterDate(transaction.date)}</Text>
      </View>
      <Text style={[styles.montant, { color: estEntrant ? Couleurs.succes : Couleurs.erreur }]}>
        {estEntrant ? '+' : '-'} {formatMonnaie(transaction.montant)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Couleurs.blanc,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  iconeConteneur: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  libelle: {
    fontSize: 14,
    fontWeight: '600',
    color: Couleurs.texte,
    marginBottom: 3,
  },
  date: {
    fontSize: 12,
    color: Couleurs.texteSecondaire,
  },
  montant: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    maxWidth: 120,
  },
});
