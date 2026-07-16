import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { souscrireAssurance, TYPES_ASSURANCES, calculerPrimeMensuelle } from '../services/serviceAssurances';
import { obtenirComptes } from '../services/serviceComptes';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { TypeAssurance, Compte } from '../types';

export default function EcranSouscriptionAssurance() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const typeInitial: TypeAssurance = (params.type as TypeAssurance) || 'Automobile';
  const [type, setType] = useState<TypeAssurance>(typeInitial);
  const [montant, setMontant] = useState('');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
  }, []);

  const montantNum = parseInt(montant.replace(/\s/g, ''), 10) || 0;
  const prime = montantNum > 0 ? calculerPrimeMensuelle(montantNum) : 0;
  const compteActif = comptes.find(c => c.id === compteId);

  async function soumettre() {
    if (!montant || montantNum <= 0) {
      Alert.alert('Erreur', 'Veuillez indiquer le montant de couverture.');
      return;
    }
    if (!compteId) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte pour payer la prime d'assurance.");
      return;
    }
    if (compteActif && prime > compteActif.solde) {
      Alert.alert('Solde insuffisant', `La première prime (${formatMonnaie(prime)}) dépasse le solde de votre compte ${compteActif.type} (${formatMonnaie(compteActif.solde)}).`);
      return;
    }
    setChargement(true);
    try {
      const res = await souscrireAssurance({ type, montantCouverture: montantNum, compteId });
      Alert.alert(
        'Souscription réussie',
        `Votre assurance ${type} a été souscrite.\nPremière prime prélevée : ${formatMonnaie(prime)}\nPolice : ${res.numeroPolice}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'La souscription a échoué.');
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

        {prime > 0 && (
          <View style={styles.primeBox}>
            <View style={styles.primeLigne}>
              <Text style={styles.primeLabel}>Prime mensuelle (2,4%/an)</Text>
              <Text style={styles.primeValeur}>{formatMonnaie(prime)}</Text>
            </View>
            <Text style={styles.primeNote}>La première prime est prélevée à la souscription.</Text>
          </View>
        )}

        <Text style={styles.titreSec}>Compte de prélèvement</Text>
        {comptes.length === 0 ? (
          <View style={styles.avertissement}>
            <Ionicons name="alert-circle-outline" size={18} color="#E65100" />
            <Text style={styles.avertissementTexte}>
              Aucun compte disponible. Ouvrez d'abord un compte depuis l'accueil.
            </Text>
          </View>
        ) : (
          <View style={styles.comptesListe}>
            {comptes.map(c => (
              <TouchableOpacity
                key={c.id}
                style={[styles.compteItem, compteId === c.id && styles.compteItemActif]}
                onPress={() => setCompteId(c.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.compteIcone, compteId === c.id && styles.compteIconeActif]}>
                  <Ionicons name="card-outline" size={17} color={compteId === c.id ? '#fff' : Couleurs.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.compteType, compteId === c.id && { color: Couleurs.primaire }]}>{c.type}</Text>
                  <Text style={styles.compteSolde}>{formatMonnaie(c.solde)}</Text>
                </View>
                {compteId === c.id && <Ionicons name="checkmark-circle" size={20} color={Couleurs.primaire} />}
              </TouchableOpacity>
            ))}
          </View>
        )}

        <BoutonPrincipal
          titre="Souscrire"
          onPress={soumettre}
          chargement={chargement}
          desactive={!montant || comptes.length === 0}
          style={styles.bouton}
        />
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
  primeBox: {
    backgroundColor: '#E8F5E9', borderRadius: 12, padding: 14, marginBottom: 20, gap: 6,
  },
  primeLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primeLabel: { fontSize: 13, color: '#2E7D32', fontWeight: '600' },
  primeValeur: { fontSize: 16, color: Couleurs.primaire, fontWeight: '800' },
  primeNote: { fontSize: 11, color: '#66796B' },
  comptesListe: { gap: 10, marginBottom: 20 },
  compteItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: '#E8E8E8', gap: 12,
  },
  compteItemActif: { borderColor: Couleurs.primaire, backgroundColor: '#F0F9F0' },
  compteIcone: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
  },
  compteIconeActif: { backgroundColor: Couleurs.primaire },
  compteType: { fontSize: 13, fontWeight: '700', color: '#222' },
  compteSolde: { fontSize: 11, color: '#999', marginTop: 1 },
  avertissement: {
    flexDirection: 'row', gap: 10,
    backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginBottom: 20,
  },
  avertissementTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },
  bouton: { marginBottom: 30 },
});
