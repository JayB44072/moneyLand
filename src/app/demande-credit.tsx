import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { demanderCredit, TYPES_CREDITS, TAUX_PAR_TYPE, calculerMensualite } from '../services/serviceCredits';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { TypeCredit } from '../types';

export default function EcranDemandeCredit() {
  const router = useRouter();
  const [type, setType] = useState<TypeCredit>('Commercial');
  const [montant, setMontant] = useState('');
  const [duree, setDuree] = useState('');
  const [motif, setMotif] = useState('');
  const [chargement, setChargement] = useState(false);

  const montantNum = parseInt(montant.replace(/\s/g, ''), 10) || 0;
  const dureeNum = parseInt(duree, 10) || 0;
  const taux = TAUX_PAR_TYPE[type];
  const mensualite = montantNum > 0 && dureeNum >= 1 ? calculerMensualite(montantNum, taux, dureeNum) : 0;

  async function soumettre() {
    if (!montant || !duree) {
      Alert.alert('Erreur', 'Veuillez renseigner tous les champs obligatoires.');
      return;
    }
    if (montantNum <= 0) {
      Alert.alert('Erreur', 'Montant invalide.');
      return;
    }
    if (dureeNum < 1) {
      Alert.alert('Erreur', 'La durée minimum est de 1 mois.');
      return;
    }
    setChargement(true);
    try {
      const res = await demanderCredit({
        type,
        montant: montantNum,
        dureesMois: dureeNum,
        motif,
      });
      Alert.alert(
        'Demande soumise',
        `Votre demande de crédit a été enregistrée.\nRéférence : ${res.reference}\n\nElle sera examinée sous peu — vous serez notifié dès l'approbation et le versement sur votre compte.`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'La demande a échoué. Veuillez réessayer.');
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
              <Text style={[styles.typeTaux, type === t && styles.typeTexteSelectionne]}>{TAUX_PAR_TYPE[t]}%/an</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.section}>Détails du crédit</Text>
        <ChampSaisie label="Montant demandé (FCFA) *" icone="cash-outline" value={montant} onChangeText={setMontant} keyboardType="numeric" />
        <ChampSaisie label="Durée (mois) *" icone="time-outline" value={duree} onChangeText={setDuree} keyboardType="numeric" />
        <ChampSaisie label="Motif / Objet du crédit" icone="document-text-outline" value={motif} onChangeText={setMotif} multiline />

        {mensualite > 0 && (
          <View style={styles.simulation}>
            <View style={styles.simLigne}>
              <Text style={styles.simLabel}>Taux appliqué ({type})</Text>
              <Text style={styles.simValeur}>{taux}% /an</Text>
            </View>
            <View style={styles.simLigne}>
              <Text style={styles.simLabel}>Mensualité estimée</Text>
              <Text style={styles.simValeur}>{formatMonnaie(mensualite)}</Text>
            </View>
            <View style={styles.simLigne}>
              <Text style={styles.simLabel}>Total à rembourser</Text>
              <Text style={[styles.simValeur, { color: Couleurs.primaire }]}>{formatMonnaie(mensualite * dureeNum)}</Text>
            </View>
          </View>
        )}

        <View style={styles.infoBulle}>
          <Text style={styles.infoBulleTexte}>
            Taux d'intérêt à partir de 8% /an selon le type de crédit. Une fois approuvé, le montant est versé directement sur votre compte.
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
    alignItems: 'center',
  },
  typeSelectionne: { borderColor: Couleurs.primaire, backgroundColor: '#E8F5E9' },
  typeTexte: { fontSize: 13, color: Couleurs.texteSecondaire, fontWeight: '600' },
  typeTaux: { fontSize: 10, color: '#AAA', marginTop: 1 },
  typeTexteSelectionne: { color: Couleurs.primaire },
  simulation: {
    backgroundColor: '#E8F5E9', borderRadius: 12, padding: 14, marginBottom: 16, gap: 8,
  },
  simLigne: { flexDirection: 'row', justifyContent: 'space-between' },
  simLabel: { fontSize: 13, color: '#2E7D32' },
  simValeur: { fontSize: 13, fontWeight: '700', color: '#1B5E20' },
  infoBulle: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  infoBulleTexte: { fontSize: 13, color: '#1565C0', lineHeight: 18 },
  bouton: { marginBottom: 30 },
});
