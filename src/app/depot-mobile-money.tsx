import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { effectuerDepotMobileMoney } from '../services/serviceComptes';

const OPERATEURS = [
  { id: 'mtn', label: 'MTN Mobile Money', couleur: '#FFCC00', texteCouleur: '#000' },
  { id: 'orange', label: 'Orange Money', couleur: '#FF6600', texteCouleur: '#FFF' },
  { id: 'camtel', label: 'Camtel Money', couleur: '#0066CC', texteCouleur: '#FFF' },
];

export default function EcranDepotMobileMoney() {
  const router = useRouter();
  const [operateur, setOperateur] = useState('mtn');
  const [telephone, setTelephone] = useState('');
  const [montant, setMontant] = useState('');
  const [chargement, setChargement] = useState(false);

  async function gererDepot() {
    if (!telephone || !montant) {
      Alert.alert('Erreur', 'Veuillez renseigner tous les champs.');
      return;
    }
    setChargement(true);
    try {
      const res = await effectuerDepotMobileMoney({ operateur, montant: parseInt(montant.replace(/\s/g, ''), 10), telephone });
      Alert.alert('Dépôt initié', `Votre dépôt a été initié.\nRéférence : ${res.reference}\n\nVous recevrez une notification de confirmation.`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Erreur', 'Le dépôt a échoué.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Dépôt Mobile Money" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.titreSec}>Choisir l'opérateur</Text>
        <View style={styles.operateurs}>
          {OPERATEURS.map(op => (
            <TouchableOpacity
              key={op.id}
              style={[
                styles.operateurItem,
                { backgroundColor: op.couleur },
                operateur !== op.id && styles.operateurInactif,
              ]}
              onPress={() => setOperateur(op.id)}
            >
              <Text style={[styles.operateurTexte, { color: op.texteCouleur }]}>{op.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.titreSec}>Informations du dépôt</Text>
        <ChampSaisie label="Numéro Mobile Money (+237)" icone="phone-portrait-outline" value={telephone} onChangeText={setTelephone} keyboardType="phone-pad" />
        <ChampSaisie label="Montant à déposer (FCFA)" icone="cash-outline" value={montant} onChangeText={setMontant} keyboardType="numeric" />

        <BoutonPrincipal titre="Initier le dépôt" onPress={gererDepot} chargement={chargement} desactive={!telephone || !montant} style={styles.bouton} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  titreSec: { fontSize: 15, fontWeight: '700', color: Couleurs.texte, marginBottom: 12 },
  operateurs: { gap: 10, marginBottom: 24 },
  operateurItem: {
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  operateurInactif: { opacity: 0.5 },
  operateurTexte: { fontSize: 15, fontWeight: '700' },
  bouton: { marginTop: 8, marginBottom: 30 },
});
