import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { effectuerRetraitEpargne } from '../services/serviceEpargne';

export default function EcranRetraitEpargne() {
  const router = useRouter();
  const [montant, setMontant] = useState('');
  const [chargement, setChargement] = useState(false);

  async function gererRetrait() {
    if (!montant) return;
    setChargement(true);
    try {
      await effectuerRetraitEpargne({ epargneId: 'epg-001', montant: parseInt(montant.replace(/\s/g, ''), 10) });
      Alert.alert('Succès', 'Votre retrait d\'épargne a été effectué.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch {
      Alert.alert('Erreur', 'Le retrait a échoué.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Retrait épargne" afficherRetour />
      <View style={styles.contenu}>
        <ChampSaisie label="Montant à retirer (FCFA)" icone="arrow-up-circle-outline" value={montant} onChangeText={setMontant} keyboardType="numeric" />
        <BoutonPrincipal titre="Confirmer le retrait" onPress={gererRetrait} chargement={chargement} desactive={!montant} style={{ backgroundColor: Couleurs.erreur }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  contenu: { padding: 20, paddingTop: 30 },
});
