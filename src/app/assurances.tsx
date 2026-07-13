import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import BadgeStatut from '../components/BadgeStatut';
import { formatMonnaie } from '../utils/formatMonnaie';
import { obtenirAssurances, TYPES_ASSURANCES } from '../services/serviceAssurances';
import type { Assurance } from '../types';

const { width } = Dimensions.get('window');

const ICONES_ASSURANCE: Record<string, string> = {
  'Automobile': 'car-outline',
  'Transport': 'bus-outline',
  'Maladie': 'medical-outline',
  'Vie': 'heart-outline',
  'Retraite': 'umbrella-outline',
  'Incendie': 'flame-outline',
  'Héritage': 'home-outline',
  'Voyage': 'airplane-outline',
  'Décès': 'ribbon-outline',
  'Responsabilité Civile': 'shield-outline',
  'Accident Individuel': 'body-outline',
};

export default function EcranAssurances() {
  const router = useRouter();
  const [assurances, setAssurances] = useState<Assurance[]>([]);

  useEffect(() => {
    obtenirAssurances().then(setAssurances);
  }, []);

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Assurances" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Grille des types */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>Souscrire une assurance</Text>
          <View style={styles.grille}>
            {TYPES_ASSURANCES.map(type => (
              <TouchableOpacity
                key={type}
                style={styles.typeItem}
                onPress={() => router.push({ pathname: '/souscription-assurance', params: { type } })}
              >
                <Ionicons
                  name={(ICONES_ASSURANCE[type] || 'shield-outline') as any}
                  size={24}
                  color={Couleurs.primaire}
                />
                <Text style={styles.typeTexte}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Mes assurances */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>Mes assurances</Text>
          {assurances.map(assurance => (
            <View key={assurance.id} style={styles.carteAssurance}>
              <View style={styles.assuranceEntete}>
                <Text style={styles.assuranceType}>{assurance.type}</Text>
                <BadgeStatut statut={assurance.statut} />
              </View>
              <Text style={styles.assurancePolice}>Police : {assurance.numeroPolice}</Text>
              <View style={styles.assuranceMontants}>
                <View>
                  <Text style={styles.assuranceLabel}>Couverture</Text>
                  <Text style={styles.assuranceMontant}>{formatMonnaie(assurance.montantCouverture)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.assuranceLabel}>Prime/mois</Text>
                  <Text style={[styles.assuranceMontant, { color: Couleurs.accent }]}>
                    {formatMonnaie(assurance.primeMensuelle)}
                  </Text>
                </View>
              </View>
              <Text style={styles.assuranceDate}>{assurance.dateDebut} → {assurance.dateFin}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  section: { marginBottom: 20 },
  titreSec: { fontSize: 16, fontWeight: '700', color: Couleurs.texte, marginBottom: 12 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  typeItem: {
    width: (width - 32 - 20) / 3,
    backgroundColor: Couleurs.blanc,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  typeTexte: { fontSize: 11, fontWeight: '600', color: Couleurs.texte, textAlign: 'center' },
  carteAssurance: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  assuranceEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  assuranceType: { fontSize: 15, fontWeight: '700', color: Couleurs.texte },
  assurancePolice: { fontSize: 12, color: Couleurs.texteSecondaire, marginBottom: 12 },
  assuranceMontants: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  assuranceLabel: { fontSize: 11, color: Couleurs.texteSecondaire },
  assuranceMontant: { fontSize: 15, fontWeight: '700', color: Couleurs.texte, marginTop: 2 },
  assuranceDate: { fontSize: 11, color: Couleurs.texteSecondaire },
});
