import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../../constants/couleurs';
import BadgeStatut from '../../components/BadgeStatut';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirCredits, TYPES_CREDITS, traiterCreditsEnAttente, totalDu } from '../../services/serviceCredits';
import type { Credit } from '../../types';

function formaterDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function EcranCredits() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [credits, setCredits] = useState<Credit[]>([]);

  useFocusEffect(useCallback(() => {
    (async () => {
      await traiterCreditsEnAttente(); // approbation + versement simulés
      setCredits(await obtenirCredits());
    })();
  }, []));

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.titre}>Crédits</Text>
        <TouchableOpacity
          style={styles.boutonNouv}
          onPress={() => router.push('/demande-credit')}
        >
          <Ionicons name="add" size={20} color={Couleurs.blanc} />
          <Text style={styles.boutonNouvTexte}>Demander</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Types disponibles */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>Types de crédit disponibles</Text>
          <View style={styles.grille}>
            {TYPES_CREDITS.map(type => (
              <TouchableOpacity
                key={type}
                style={styles.typeItem}
                onPress={() => router.push('/demande-credit')}
              >
                <Text style={styles.typeTexte}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Mes crédits */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>Mes crédits</Text>
          {credits.length === 0 ? (
            <Text style={styles.videTexte}>Aucun crédit en cours</Text>
          ) : (
            credits.map(credit => (
              <TouchableOpacity
                key={credit.id}
                style={styles.carteCredit}
                onPress={() => router.push({ pathname: '/suivi-credit', params: { creditId: credit.id } })}
              >
                <View style={styles.creditEntete}>
                  <Text style={styles.creditType}>{credit.type}</Text>
                  <BadgeStatut statut={credit.statut} />
                </View>
                <Text style={styles.creditMontant}>{formatMonnaie(credit.montant)}</Text>
                {credit.statut === 'actif' && (
                  <>
                    <View style={styles.progressionFond}>
                      <View
                        style={[
                          styles.progressionBarre,
                          { width: `${Math.min(100, Math.round((credit.montantRembourse / totalDu(credit)) * 100))}%` as any },
                        ]}
                      />
                    </View>
                    <View style={styles.creditInfos}>
                      <Text style={styles.creditInfo}>
                        Remboursé : {formatMonnaie(credit.montantRembourse)}
                      </Text>
                      <Text style={styles.creditInfo}>
                        Mensualité : {formatMonnaie(credit.mensualite)}
                      </Text>
                    </View>
                  </>
                )}
                <Text style={styles.creditDate}>
                  {formaterDate(credit.dateDebut)} → {formaterDate(credit.dateFin)}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Couleurs.blanc,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titre: { fontSize: 20, fontWeight: '800', color: Couleurs.texte },
  boutonNouv: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Couleurs.primaire,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  boutonNouvTexte: { color: Couleurs.blanc, fontWeight: '600', fontSize: 13 },
  scroll: { flex: 1, padding: 16 },
  section: { marginBottom: 20 },
  titreSec: { fontSize: 16, fontWeight: '700', color: Couleurs.texte, marginBottom: 12 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeItem: {
    backgroundColor: Couleurs.blanc,
    borderWidth: 1.5,
    borderColor: Couleurs.primaire,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typeTexte: { color: Couleurs.primaire, fontWeight: '600', fontSize: 13 },
  videTexte: { color: Couleurs.texteSecondaire, fontSize: 14, textAlign: 'center', padding: 20 },
  carteCredit: {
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
  creditEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  creditType: { fontSize: 15, fontWeight: '700', color: Couleurs.texte },
  creditMontant: { fontSize: 20, fontWeight: '800', color: Couleurs.primaire, marginBottom: 12 },
  progressionFond: { height: 6, backgroundColor: '#E0E0E0', borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  progressionBarre: { height: '100%', backgroundColor: Couleurs.secondaire, borderRadius: 3 },
  creditInfos: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  creditInfo: { fontSize: 12, color: Couleurs.texteSecondaire },
  creditDate: { fontSize: 11, color: Couleurs.texteSecondaire },
});
