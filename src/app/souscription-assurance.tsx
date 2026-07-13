import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { souscrireAssurance, TYPES_ASSURANCES } from '../services/serviceAssurances';
import type { TypeAssurance } from '../types';

export default function EcranSouscriptionAssurance() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const typeInitial: TypeAssurance = (params.type as TypeAssurance) || 'Automobile';
  const [type, setType] = useState<TypeAssurance>(typeInitial);
  const [montant, setMontant] = useState('');
  const [chargement, setChargement] = useState(false);

  async function soumettre() {
    if (!montant) {
      Alert.alert('Erreur', 'Veuillez indiquer le montant de couverture.');
      return;
    }
    setChargement(true);
    try {
      const res = await souscrireAssurance({
        type,
        montantCouverture: parseInt(montant.replace(/\s/g, ''), 10),
      });
      Alert.alert(
        'Souscription réussie',
        `Votre assurance ${type} a été souscrite.\nPolice : ${res.numeroPolice}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erreur', 'La souscription a échoué.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Souscrire une assurance" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.titreSec}>Type d'assurance</Text>
        <View style={styles.types}>
          {TYPES_ASSURANCES.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.typeItem, type === t && styles.typeSelectionne]}
              onPress={() => setType(t)}
            >
              <Text style={[styles.typeTexte, type === t && styles.typeTexteSelectionne]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.titreSec}>Détails</Text>
        <ChampSaisie label="Montant de couverture (FCFA)" icone="shield-outline" value={montant} onChangeText={setMontant} keyboardType="numeric" />

        <BoutonPrincipal titre="Souscrire" onPress={soumettre} chargement={chargement} style={styles.bouton} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  titreSec: { fontSize: 15, fontWeight: '700', color: Couleurs.texte, marginBottom: 12 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  typeItem: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
    backgroundColor: Couleurs.blanc,
  },
  typeSelectionne: { borderColor: Couleurs.primaire, backgroundColor: '#E8F5E9' },
  typeTexte: { fontSize: 12, color: Couleurs.texteSecondaire, fontWeight: '600' },
  typeTexteSelectionne: { color: Couleurs.primaire },
  bouton: { marginBottom: 30 },
});
