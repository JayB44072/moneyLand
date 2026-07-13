import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import BadgeStatut from '../components/BadgeStatut';
import { formatMonnaie } from '../utils/formatMonnaie';
import { obtenirCredits } from '../services/serviceCredits';
import type { Credit } from '../types';

export default function EcranSuiviCredit() {
  const { creditId } = useLocalSearchParams<{ creditId?: string }>();
  const [credits, setCredits] = useState<Credit[]>([]);

  useEffect(() => {
    obtenirCredits().then(setCredits);
  }, []);

  const creditActif = creditId
    ? (credits.find(c => c.id === creditId) ?? credits.find(c => c.statut === 'actif'))
    : credits.find(c => c.statut === 'actif');

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Suivi de crédit" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {creditActif ? (
          <>
            <View style={styles.carte}>
              <View style={styles.entete}>
                <Text style={styles.type}>{creditActif.type}</Text>
                <BadgeStatut statut={creditActif.statut} />
              </View>
              <Text style={styles.montantTotal}>{formatMonnaie(creditActif.montant)}</Text>
              <Text style={styles.label}>Montant total</Text>

              <View style={styles.separateur} />

              <View style={styles.progression}>
                <Text style={styles.progressionLabel}>Progression du remboursement</Text>
                <View style={styles.barreConteneur}>
                  <View
                    style={[
                      styles.barre,
                      { width: `${Math.round((creditActif.montantRembourse / creditActif.montant) * 100)}%` as any },
                    ]}
                  />
                </View>
                <Text style={styles.progressionTexte}>
                  {formatMonnaie(creditActif.montantRembourse)} / {formatMonnaie(creditActif.montant)} ({Math.round((creditActif.montantRembourse / creditActif.montant) * 100)}%)
                </Text>
              </View>
            </View>

            <View style={styles.infos}>
              {[
                { label: 'Mensualité', valeur: formatMonnaie(creditActif.mensualite) },
                { label: 'Taux d\'intérêt', valeur: `${creditActif.tauxInteret}% /an` },
                { label: 'Durée', valeur: `${creditActif.dureesMois} mois` },
                { label: 'Date de début', valeur: creditActif.dateDebut },
                { label: 'Date d\'échéance', valeur: creditActif.dateFin },
                { label: 'Restant dû', valeur: formatMonnaie(creditActif.montant - creditActif.montantRembourse) },
              ].map(info => (
                <View key={info.label} style={styles.infoLigne}>
                  <Text style={styles.infoLabel}>{info.label}</Text>
                  <Text style={styles.infoValeur}>{info.valeur}</Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.vide}>Aucun crédit actif en ce moment.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  carte: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  entete: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  type: { fontSize: 16, fontWeight: '700', color: Couleurs.texte },
  montantTotal: { fontSize: 32, fontWeight: '800', color: Couleurs.primaire },
  label: { fontSize: 12, color: Couleurs.texteSecondaire, marginTop: 2 },
  separateur: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 16 },
  progression: {},
  progressionLabel: { fontSize: 14, fontWeight: '600', color: Couleurs.texte, marginBottom: 10 },
  barreConteneur: { height: 10, backgroundColor: '#E0E0E0', borderRadius: 5, overflow: 'hidden', marginBottom: 6 },
  barre: { height: '100%', backgroundColor: Couleurs.secondaire, borderRadius: 5 },
  progressionTexte: { fontSize: 12, color: Couleurs.texteSecondaire },
  infos: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  infoLigne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  infoLabel: { fontSize: 14, color: Couleurs.texteSecondaire },
  infoValeur: { fontSize: 14, fontWeight: '700', color: Couleurs.texte },
  vide: { textAlign: 'center', color: Couleurs.texteSecondaire, padding: 40, fontSize: 15 },
});
