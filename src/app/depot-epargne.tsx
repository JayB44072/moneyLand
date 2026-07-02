import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { effectuerDepotEpargne } from '../services/serviceEpargne';

export default function EcranDepotEpargne() {
  const router = useRouter();
  const [montant, setMontant] = useState('');
  const [chargement, setChargement] = useState(false);

  async function gererDepot() {
    if (!montant) return;
    setChargement(true);
    try {
      await effectuerDepotEpargne({ epargneId: 'epg-001', montant: parseInt(montant.replace(/\s/g, ''), 10) });
      Alert.alert('Succès', 'Votre dépôt d\'épargne a été effectué.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch {
      Alert.alert('Erreur', 'Le dépôt a échoué.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Dépôt épargne" afficherRetour />
      <View style={styles.contenu}>
        <ChampSaisie label="Montant à déposer (FCFA)" icone="arrow-down-circle-outline" value={montant} onChangeText={setMontant} keyboardType="numeric" />
        <BoutonPrincipal titre="Confirmer le dépôt" onPress={gererDepot} chargement={chargement} desactive={!montant} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  contenu: { padding: 20, paddingTop: 30 },
});
