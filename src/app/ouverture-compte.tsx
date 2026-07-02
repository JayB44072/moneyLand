import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import BoutonPrincipal from '../components/BoutonPrincipal';

const TYPES_COMPTES = [
  { id: 'epargne', label: 'Épargne Classique', desc: 'Épargnez à votre rythme, 5% /an', icone: '💰' },
  { id: 'cheque', label: 'Compte Chèque', desc: 'Gérez vos transactions au quotidien', icone: '🏦' },
  { id: 'terme', label: 'Dépôt à Terme', desc: 'Maximisez votre rendement, 8% /an', icone: '📈' },
  { id: 'tontine', label: 'Tontine Digitale', desc: 'Épargne collective sécurisée', icone: '🤝' },
];

export default function EcranOuvertureCompte() {
  const router = useRouter();
  const [typeSelectionne, setTypeSelectionne] = useState('epargne');
  const [chargement, setChargement] = useState(false);

  async function ouvrirCompte() {
    setChargement(true);
    await new Promise(r => setTimeout(r, 1000));
    setChargement(false);
    Alert.alert(
      'Compte ouvert !',
      'Votre demande d\'ouverture de compte a été soumise. Vous serez contacté sous 24h.',
      [{ text: 'OK', onPress: () => router.back() }]
    );
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Ouvrir un compte" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sousTitre}>Choisissez le type de compte</Text>
        {TYPES_COMPTES.map(type => (
          <TouchableOpacity
            key={type.id}
            style={[styles.typeItem, typeSelectionne === type.id && styles.typeSelectionne]}
            onPress={() => setTypeSelectionne(type.id)}
          >
            <Text style={styles.typeIcone}>{type.icone}</Text>
            <View style={styles.typeInfo}>
              <Text style={[styles.typeLabel, typeSelectionne === type.id && styles.typeLabelSelectionne]}>
                {type.label}
              </Text>
              <Text style={styles.typeDesc}>{type.desc}</Text>
            </View>
            {typeSelectionne === type.id && (
              <View style={styles.checkmark}>
                <Text style={styles.checkmarkTexte}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
        <BoutonPrincipal titre="Ouvrir ce compte" onPress={ouvrirCompte} chargement={chargement} style={styles.bouton} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  sousTitre: { fontSize: 14, color: Couleurs.texteSecondaire, marginBottom: 16 },
  typeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeSelectionne: { borderColor: Couleurs.primaire, backgroundColor: '#F8FFF8' },
  typeIcone: { fontSize: 32, marginRight: 14 },
  typeInfo: { flex: 1 },
  typeLabel: { fontSize: 15, fontWeight: '700', color: Couleurs.texte },
  typeLabelSelectionne: { color: Couleurs.primaire },
  typeDesc: { fontSize: 12, color: Couleurs.texteSecondaire, marginTop: 3 },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Couleurs.primaire,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkTexte: { color: Couleurs.blanc, fontWeight: '700' },
  bouton: { marginTop: 8, marginBottom: 30 },
});
