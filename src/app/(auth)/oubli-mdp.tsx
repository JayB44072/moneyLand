import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../../constants/couleurs';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import EnTete from '../../components/EnTete';

export default function EcranOubliMdp() {
  const router = useRouter();
  const [telephone, setTelephone] = useState('');
  const [chargement, setChargement] = useState(false);
  const [envoye, setEnvoye] = useState(false);

  async function gererEnvoi() {
    if (!telephone) return;
    setChargement(true);
    await new Promise(r => setTimeout(r, 1000));
    setChargement(false);
    setEnvoye(true);
    Alert.alert(
      'Code envoyé',
      `Un SMS de réinitialisation a été envoyé au ${telephone}`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Mot de passe oublié" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.iconeConteneur}>
          <Text style={styles.iconeEmoji}>🔑</Text>
        </View>
        <Text style={styles.titre}>Réinitialiser votre mot de passe</Text>
        <Text style={styles.description}>
          Entrez votre numéro de téléphone enregistré. Nous vous enverrons un code SMS pour réinitialiser votre mot de passe.
        </Text>
        <ChampSaisie
          label="Téléphone (+237)"
          icone="call-outline"
          value={telephone}
          onChangeText={setTelephone}
          keyboardType="phone-pad"
        />
        <BoutonPrincipal
          titre="Envoyer le code SMS"
          onPress={gererEnvoi}
          chargement={chargement}
          desactive={!telephone}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: Couleurs.fond,
  },
  scroll: {
    flex: 1,
    padding: 24,
  },
  iconeConteneur: {
    alignItems: 'center',
    marginVertical: 32,
  },
  iconeEmoji: {
    fontSize: 64,
  },
  titre: {
    fontSize: 22,
    fontWeight: '800',
    color: Couleurs.texte,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: Couleurs.texteSecondaire,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
});
