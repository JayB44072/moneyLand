import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Couleurs } from '../../constants/couleurs';
import { formatMonnaie, formatMontantCourt } from '../../utils/formatMonnaie';
import { obtenirEpargnes, creerEpargne } from '../../services/serviceEpargne';
import type { PlanEpargne } from '../../types';

const { width } = Dimensions.get('window');
const ONGLETS = ['Classique', 'À Terme', 'Tontine'] as const;

function GraphiqueBarres({ historique }: { historique: { mois: string; montant: number }[] }) {
  const max = Math.max(...historique.map(h => h.montant));
  const H_MAX = 100;

  return (
    <View style={graphStyles.conteneur}>
      {historique.map(item => {
        const hauteur = max > 0 ? Math.max(4, (item.montant / max) * H_MAX) : 4;
        return (
          <View key={item.mois} style={graphStyles.colonne}>
            <View style={[graphStyles.barre, { height: hauteur }]} />
            <Text style={graphStyles.moisTexte}>{item.mois}</Text>
          </View>
        );
      })}
    </View>
  );
}

const graphStyles = StyleSheet.create({
  conteneur: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 130,
    gap: 4,
  },
  colonne: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barre: {
    width: '80%',
    backgroundColor: Couleurs.primaire,
    borderRadius: 4,
    opacity: 0.85,
    marginBottom: 4,
  },
  moisTexte: {
    fontSize: 10,
    color: Couleurs.texteSecondaire,
  },
});

export default function EcranEpargne() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [epargnes, setEpargnes] = useState<PlanEpargne[]>([]);
  const [ongletActif, setOngletActif] = useState<typeof ONGLETS[number]>('Classique');

  useFocusEffect(useCallback(() => {
    obtenirEpargnes().then(setEpargnes);
  }, []));

  const epargneActive = epargnes.find(e => e.type === ongletActif);

  async function ouvrirPlan() {
    try {
      const nouveau = await creerEpargne(ongletActif);
      setEpargnes(prev => [...prev, nouveau]);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Impossible de créer le plan.');
    }
  }

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.titre}>Épargne</Text>
      </View>

      {/* Onglets */}
      <View style={styles.onglets}>
        {ONGLETS.map(onglet => (
          <TouchableOpacity
            key={onglet}
            style={[styles.onglet, ongletActif === onglet && styles.ongletActif]}
            onPress={() => setOngletActif(onglet)}
          >
            <Text style={[styles.ongletTexte, ongletActif === onglet && styles.ongletTexteActif]}>
              {onglet}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {epargneActive ? (
          <>
            {/* Carte solde */}
            <View style={styles.carteSolde}>
              <Text style={styles.labelSolde}>Solde épargne {ongletActif}</Text>
              <Text style={styles.solde}>{formatMonnaie(epargneActive.solde)}</Text>
              {epargneActive.objectif && (
                <View style={styles.progressionConteneur}>
                  <View style={styles.progressionFond}>
                    <View
                      style={[
                        styles.progressionBarre,
                        { width: `${Math.min(100, (epargneActive.solde / epargneActive.objectif) * 100)}%` as any },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressionTexte}>
                    {Math.round((epargneActive.solde / epargneActive.objectif) * 100)}% de l'objectif ({formatMontantCourt(epargneActive.objectif)})
                  </Text>
                </View>
              )}
              {epargneActive.tauxRendement > 0 && (
                <Text style={styles.taux}>Taux de rendement : {epargneActive.tauxRendement}% /an</Text>
              )}
            </View>

            {/* Graphique */}
            <View style={styles.graphiqueConteneur}>
              <Text style={styles.titreSec}>Évolution sur 6 mois</Text>
              <GraphiqueBarres historique={epargneActive.historique} />
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.boutonAction, { backgroundColor: '#E8F5E9' }]}
                onPress={() => router.push({ pathname: '/depot-epargne', params: { epargneId: epargneActive!.id } })}
              >
                <Text style={[styles.boutonActionTexte, { color: Couleurs.succes }]}>+ Déposer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.boutonAction, { backgroundColor: '#FFEBEE' }]}
                onPress={() => router.push({ pathname: '/retrait-epargne', params: { epargneId: epargneActive!.id } })}
              >
                <Text style={[styles.boutonActionTexte, { color: Couleurs.erreur }]}>- Retirer</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.vide}>
            <Text style={styles.videTexte}>Pas encore de plan d'épargne {ongletActif}</Text>
            <TouchableOpacity style={styles.boutonCreer} onPress={ouvrirPlan}>
              <Text style={styles.boutonCreerTexte}>Ouvrir un plan {ongletActif}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Couleurs.blanc,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titre: { fontSize: 20, fontWeight: '800', color: Couleurs.texte },
  onglets: {
    flexDirection: 'row',
    backgroundColor: Couleurs.blanc,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  onglet: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
  },
  ongletActif: { backgroundColor: Couleurs.primaire },
  ongletTexte: { fontSize: 13, fontWeight: '600', color: Couleurs.texteSecondaire },
  ongletTexteActif: { color: Couleurs.blanc },
  scroll: { flex: 1, padding: 16 },
  carteSolde: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  labelSolde: { fontSize: 13, color: Couleurs.texteSecondaire, marginBottom: 8 },
  solde: { fontSize: 32, fontWeight: '800', color: Couleurs.primaire, marginBottom: 16 },
  progressionConteneur: { width: '100%', marginBottom: 8 },
  progressionFond: { height: 8, backgroundColor: '#E0E0E0', borderRadius: 4, overflow: 'hidden' },
  progressionBarre: { height: '100%', backgroundColor: Couleurs.secondaire, borderRadius: 4 },
  progressionTexte: { fontSize: 12, color: Couleurs.texteSecondaire, marginTop: 4, textAlign: 'center' },
  taux: { fontSize: 13, color: Couleurs.succes, fontWeight: '600', marginTop: 8 },
  graphiqueConteneur: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  titreSec: { fontSize: 15, fontWeight: '700', color: Couleurs.texte, marginBottom: 16 },
  actions: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  boutonAction: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  boutonActionTexte: { fontSize: 15, fontWeight: '700' },
  vide: { alignItems: 'center', paddingVertical: 60 },
  videTexte: { fontSize: 15, color: Couleurs.texteSecondaire, marginBottom: 20 },
  boutonCreer: {
    backgroundColor: Couleurs.primaire,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  boutonCreerTexte: { color: Couleurs.blanc, fontWeight: '700' },
});
