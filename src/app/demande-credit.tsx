import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { demanderCredit, TYPES_CREDITS } from '../services/serviceCredits';
import type { TypeCredit } from '../types';

export default function EcranDemandeCredit() {
  const router = useRouter();
  const [type, setType] = useState<TypeCredit>('Commercial');
  const [montant, setMontant] = useState('');
  const [duree, setDuree] = useState('');
  const [motif, setMotif] = useState('');
  const [chargement, setChargement] = useState(false);

  async function soumettre() {
    if (!montant || !duree) {
      Alert.alert('Erreur', 'Veuillez renseigner tous les champs obligatoires.');
      return;
    }
    setChargement(true);
    try {
      const res = await demanderCredit({
        type,
        montant: parseInt(montant.replace(/\s/g, ''), 10),
        dureesMois: parseInt(duree, 10),
        motif,
      });
      Alert.alert(
        'Demande soumise',
        `Votre demande de crédit a été enregistrée.\nRéférence : ${res.reference}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erreur', 'La demande a échoué. Veuillez réessayer.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Demande de crédit" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Type de crédit</Text>
        <View style={styles.types}>
          {TYPES_CREDITS.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.typeItem, type === t && styles.typeSelectionne]}
              onPress={() => setType(t)}
            >
              <Text style={[styles.typeTexte, type === t && styles.typeTexteSelectionne]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.section}>Détails du crédit</Text>
        <ChampSaisie label="Montant demandé (FCFA) *" icone="cash-outline" value={montant} onChangeText={setMontant} keyboardType="numeric" />
        <ChampSaisie label="Durée (mois) *" icone="time-outline" value={duree} onChangeText={setDuree} keyboardType="numeric" />
        <ChampSaisie label="Motif / Objet du crédit" icone="document-text-outline" value={motif} onChangeText={setMotif} multiline />

        <View style={styles.infoBulle}>
          <Text style={styles.infoBulleTexte}>
            Taux d'intérêt à partir de 8% /an. Réponse sous 48h ouvrées.
          </Text>
        </View>

        <BoutonPrincipal titre="Soumettre la demande" onPress={soumettre} chargement={chargement} style={styles.bouton} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  section: { fontSize: 15, fontWeight: '700', color: Couleurs.texte, marginBottom: 12, marginTop: 4 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  typeItem: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
    backgroundColor: Couleurs.blanc,
  },
  typeSelectionne: { borderColor: Couleurs.primaire, backgroundColor: '#E8F5E9' },
  typeTexte: { fontSize: 13, color: Couleurs.texteSecondaire, fontWeight: '600' },
  typeTexteSelectionne: { color: Couleurs.primaire },
  infoBulle: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  infoBulleTexte: { fontSize: 13, color: '#1565C0', lineHeight: 18 },
  bouton: { marginBottom: 30 },
});
