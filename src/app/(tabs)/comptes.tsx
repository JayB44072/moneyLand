import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../../constants/couleurs';
import CarteSolde from '../../components/CarteSolde';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { obtenirComptes } from '../../services/serviceComptes';
import { formatMonnaie } from '../../utils/formatMonnaie';
import type { Compte } from '../../types';

export default function EcranComptes() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [comptes, setComptes] = useState<Compte[]>([]);

  useEffect(() => {
    obtenirComptes().then(setComptes);
  }, []);

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.titre}>Mes Comptes</Text>
        <TouchableOpacity onPress={() => router.push('/ouverture-compte')} style={styles.boutonAjout}>
          <Ionicons name="add" size={22} color={Couleurs.primaire} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {comptes.map(compte => (
          <View key={compte.id} style={styles.compteConteneur}>
            <CarteSolde compte={compte} />
            <View style={styles.actions}>
              <TouchableOpacity style={styles.action} onPress={() => router.push('/transfert')}>
                <Ionicons name="swap-horizontal-outline" size={20} color={Couleurs.primaire} />
                <Text style={styles.actionTexte}>Transférer</Text>
              </TouchableOpacity>
              <View style={styles.separateur} />
              <TouchableOpacity style={styles.action} onPress={() => router.push('/historique-transferts')}>
                <Ionicons name="list-outline" size={20} color={Couleurs.primaire} />
                <Text style={styles.actionTexte}>Historique</Text>
              </TouchableOpacity>
              <View style={styles.separateur} />
              <TouchableOpacity style={styles.action} onPress={() => router.push('/depot-mobile-money')}>
                <Ionicons name="phone-portrait-outline" size={20} color={Couleurs.primaire} />
                <Text style={styles.actionTexte}>Dépôt MM</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <BoutonPrincipal
          titre="Ouvrir un nouveau compte"
          onPress={() => router.push('/ouverture-compte')}
          variante="contour"
          style={styles.boutonNouveauCompte}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: Couleurs.fond,
  },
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
  titre: {
    fontSize: 20,
    fontWeight: '800',
    color: Couleurs.texte,
  },
  boutonAjout: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
    padding: 16,
  },
  compteConteneur: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  actions: {
    flexDirection: 'row',
    backgroundColor: Couleurs.blanc,
    paddingVertical: 12,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionTexte: {
    fontSize: 11,
    color: Couleurs.primaire,
    fontWeight: '600',
  },
  separateur: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 6,
  },
  boutonNouveauCompte: {
    marginBottom: 30,
  },
});
