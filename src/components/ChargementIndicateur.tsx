import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { Couleurs } from '../constants/couleurs';

interface Props {
  message?: string;
}

export default function ChargementIndicateur({ message }: Props) {
  return (
    <View style={styles.conteneur}>
      <ActivityIndicator size="large" color={Couleurs.primaire} />
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Couleurs.fond,
  },
  message: {
    marginTop: 12,
    fontSize: 14,
    color: Couleurs.texteSecondaire,
  },
});
