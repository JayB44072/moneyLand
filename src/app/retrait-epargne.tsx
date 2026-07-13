import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { obtenirEpargnes, effectuerRetraitEpargne } from '../services/serviceEpargne';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { PlanEpargne } from '../types';

export default function EcranRetraitEpargne() {
  const router = useRouter();
  const { epargneId } = useLocalSearchParams<{ epargneId?: string }>();
  const [montant, setMontant] = useState('');
  const [chargement, setChargement] = useState(false);
  const [epargne, setEpargne] = useState<PlanEpargne | null>(null);
  const [init, setInit] = useState(true);

  useEffect(() => {
    async function charger() {
      const epargnes = await obtenirEpargnes();
      const cible = epargneId ? epargnes.find(e => e.id === epargneId) : epargnes[0];
      setEpargne(cible ?? null);
      setInit(false);
    }
    charger();
  }, [epargneId]);

  async function gererRetrait() {
    if (!montant || !epargne) return;
    const val = parseInt(montant.replace(/\s/g, ''), 10);
    if (isNaN(val) || val <= 0) { Alert.alert('Erreur', 'Montant invalide.'); return; }
    if (val > epargne.solde) { Alert.alert('Solde insuffisant', `Votre solde épargne est de ${formatMonnaie(epargne.solde)}.`); return; }
    setChargement(true);
    try {
      await effectuerRetraitEpargne({ epargneId: epargne.id, montant: val });
      Alert.alert('Succès', `Retrait de ${formatMonnaie(val)} effectué depuis votre épargne ${epargne.type}.`,
        [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Le retrait a échoué.');
    } finally {
      setChargement(false);
    }
  }

  if (init) return (
    <View style={styles.conteneur}>
      <EnTete titre="Retrait épargne" afficherRetour />
      <ActivityIndicator style={{ marginTop: 40 }} color={Couleurs.primaire} />
    </View>
  );

  if (!epargne) return (
    <View style={styles.conteneur}>
      <EnTete titre="Retrait épargne" afficherRetour />
      <Text style={styles.vide}>Aucun plan d'épargne disponible.</Text>
    </View>
  );

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Retrait épargne" afficherRetour />
      <View style={styles.contenu}>
        <View style={styles.epargneInfo}>
          <Text style={styles.epargneLabel}>Plan d'épargne</Text>
          <Text style={styles.epargneType}>{epargne.type}</Text>
          <Text style={styles.epargnesolde}>Solde disponible : {formatMonnaie(epargne.solde)}</Text>
        </View>
        <ChampSaisie
          label="Montant à retirer (FCFA)"
          icone="arrow-up-circle-outline"
          value={montant}
          onChangeText={setMontant}
          keyboardType="numeric"
        />
        <BoutonPrincipal
          titre="Confirmer le retrait"
          onPress={gererRetrait}
          chargement={chargement}
          desactive={!montant}
          style={{ backgroundColor: Couleurs.erreur }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  contenu: { padding: 20, paddingTop: 24 },
  epargneInfo: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  epargneLabel: { fontSize: 11, color: '#999', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  epargneType: { fontSize: 18, fontWeight: '800', color: Couleurs.primaire, marginTop: 4 },
  epargnesolde: { fontSize: 13, color: '#666', marginTop: 4 },
  vide: { textAlign: 'center', color: '#AAA', padding: 40, fontSize: 15 },
});
