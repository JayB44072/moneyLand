import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Couleurs, DegradeVert } from '../constants/couleurs';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { creerCompte } from '../services/serviceComptes';

const TYPES_COMPTES = [
  { id: 'epargne',  label: 'Épargne Classique',  desc: 'Épargnez à votre rythme · 5% /an',      icone: 'trending-up-outline',   couleur: '#E8F5E9' },
  { id: 'cheque',   label: 'Compte Courant',      desc: 'Gérez vos transactions au quotidien',    icone: 'card-outline',          couleur: '#E3F2FD' },
  { id: 'terme',    label: 'Dépôt à Terme',       desc: 'Maximisez votre rendement · 8% /an',     icone: 'lock-closed-outline',   couleur: '#FFF3E0' },
  { id: 'tontine',  label: 'Tontine Digitale',    desc: 'Épargne collective sécurisée',           icone: 'people-outline',        couleur: '#F3E5F5' },
];

export default function EcranOuvertureCompte() {
  const router = useRouter();
  const [typeSelectionne, setTypeSelectionne] = useState('epargne');
  const [chargement, setChargement] = useState(false);

  async function ouvrirCompte() {
    const type = TYPES_COMPTES.find(t => t.id === typeSelectionne)!;
    setChargement(true);
    try {
      await creerCompte(type.id, type.label);
      Alert.alert(
        'Compte ouvert !',
        `Votre compte "${type.label}" a été créé avec un solde de 0 FCFA. Effectuez un dépôt pour commencer.`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erreur', 'Impossible de créer le compte. Réessayez.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <LinearGradient colors={DegradeVert} style={styles.entete}>
        <TouchableOpacity style={styles.retour} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.enteteTitre}>Ouvrir un compte</Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.sousTitre}>Choisissez le type de compte à ouvrir</Text>

        {TYPES_COMPTES.map(type => {
          const selectionne = typeSelectionne === type.id;
          return (
            <TouchableOpacity
              key={type.id}
              style={[styles.typeItem, selectionne && styles.typeSelectionne]}
              onPress={() => setTypeSelectionne(type.id)}
              activeOpacity={0.8}
            >
              <View style={[styles.iconeConteneur, { backgroundColor: selectionne ? Couleurs.primaire : type.couleur }]}>
                <Ionicons name={type.icone as any} size={26} color={selectionne ? '#fff' : Couleurs.primaire} />
              </View>
              <View style={styles.typeInfo}>
                <Text style={[styles.typeLabel, selectionne && styles.typeLabelSelectionne]}>
                  {type.label}
                </Text>
                <Text style={styles.typeDesc}>{type.desc}</Text>
              </View>
              {selectionne && (
                <Ionicons name="checkmark-circle" size={24} color={Couleurs.primaire} />
              )}
            </TouchableOpacity>
          );
        })}

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={18} color={Couleurs.primaire} />
          <Text style={styles.infoTexte}>
            Le compte est créé immédiatement avec un solde de 0 FCFA. Vous pouvez effectuer un dépôt dès l'ouverture.
          </Text>
        </View>

        <BoutonPrincipal
          titre="Ouvrir ce compte"
          onPress={ouvrirCompte}
          chargement={chargement}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 44,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  retour: {
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  enteteTitre: {
    flex: 1, textAlign: 'center',
    color: '#fff', fontSize: 17, fontWeight: '700',
  },
  scroll: { flex: 1, padding: 20 },
  sousTitre: {
    fontSize: 14, color: '#666',
    marginBottom: 20, lineHeight: 20,
  },
  typeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 14,
  },
  typeSelectionne: {
    borderColor: Couleurs.primaire,
    backgroundColor: '#F0F8F0',
  },
  iconeConteneur: {
    width: 52, height: 52,
    borderRadius: 26,
    justifyContent: 'center', alignItems: 'center',
  },
  typeInfo: { flex: 1 },
  typeLabel: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 3 },
  typeLabelSelectionne: { color: Couleurs.primaire },
  typeDesc: { fontSize: 12, color: '#888', lineHeight: 17 },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginTop: 8,
    marginBottom: 20,
  },
  infoTexte: { flex: 1, fontSize: 12, color: Couleurs.primaire, lineHeight: 18 },
});
