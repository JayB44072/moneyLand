import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import EnTete from '../../components/EnTete';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { obtenirEpargnes, effectuerDepotEpargne, creerEpargne } from '../../services/serviceEpargne';
import { obtenirComptes } from '../../services/serviceComptes';
import { formatMonnaie } from '../../utils/formatMonnaie';
import type { PlanEpargne, Compte } from '../../types';

export default function EcranDepotEpargne() {
  const router = useRouter();
  const { C } = useTheme();
  const { t } = useLangue();
  const styles = React.useMemo(() => creerStyles(C), [C]);
  const { epargneId } = useLocalSearchParams<{ epargneId?: string }>();
  const [montant, setMontant] = useState('');
  const [chargement, setChargement] = useState(false);
  const [epargne, setEpargne] = useState<PlanEpargne | null>(null);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [init, setInit] = useState(true);

  useEffect(() => {
    async function charger() {
      const cpts = await obtenirComptes();
      const cptsActifs = cpts.filter(c => c.statut === 'actif');
      setComptes(cptsActifs);
      const premierCompteId = cptsActifs.length > 0 ? cptsActifs[0].id : '';
      if (premierCompteId) setCompteId(premierCompteId);

      let epargnes = await obtenirEpargnes();
      if (epargnes.length === 0 && premierCompteId) {
        const nouvelle = await creerEpargne('Classique', { compteId: premierCompteId });
        epargnes = [nouvelle];
      }
      const cible = epargneId ? epargnes.find(e => e.id === epargneId) : epargnes[0];
      setEpargne(cible ?? epargnes[0] ?? null);
      setInit(false);
    }
    charger();
  }, [epargneId]);

  const compteActif = comptes.find(c => c.id === compteId);

  async function gererDepot() {
    if (!montant || !epargne) return;
    const val = parseInt(montant.replace(/\s/g, ''), 10);
    if (isNaN(val) || val <= 0) { Alert.alert('Erreur', 'Montant invalide.'); return; }
    if (!compteId) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte pour alimenter votre épargne.");
      return;
    }
    if (compteActif && val > compteActif.solde) {
      Alert.alert('Solde insuffisant', `Le solde de votre compte ${compteActif.type} est de ${formatMonnaie(compteActif.solde)}.`);
      return;
    }
    setChargement(true);
    try {
      await effectuerDepotEpargne({ epargneId: epargne.id, montant: val, compteId });
      Alert.alert('Succès', `${formatMonnaie(val)} transférés de votre compte ${compteActif?.type ?? ''} vers votre épargne ${epargne.type}.`,
        [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Le dépôt a échoué.');
    } finally {
      setChargement(false);
    }
  }

  if (init) return (
    <View style={styles.conteneur}>
      <EnTete titre={t('epargne.deposer')} afficherRetour />
      <ActivityIndicator style={{ marginTop: 40 }} color={C.primaire} />
    </View>
  );

  return (
    <View style={styles.conteneur}>
      <EnTete titre={t('epargne.deposer')} afficherRetour />
      <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        {epargne && (
          <View style={styles.epargneInfo}>
            <Text style={styles.epargneLabel}>Plan d'épargne</Text>
            <Text style={styles.epargneType}>{epargne.type}</Text>
            <Text style={styles.epargnesolde}>Solde actuel : {formatMonnaie(epargne.solde)}</Text>
          </View>
        )}

        <Text style={styles.titreSec}>{t('transfert.compte_debiter')}</Text>
        {comptes.length === 0 ? (
          <View style={styles.avertissement}>
            <Ionicons name="alert-circle-outline" size={18} color="#E65100" />
            <Text style={styles.avertissementTexte}>
              Aucun compte disponible. Ouvrez d'abord un compte depuis l'accueil pour alimenter votre épargne.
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
                  <Ionicons name="card-outline" size={17} color={compteId === c.id ? '#fff' : C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.compteType, compteId === c.id && { color: C.primaire }]}>{c.type}</Text>
                  <Text style={styles.compteSolde}>{formatMonnaie(c.solde)}</Text>
                </View>
                {compteId === c.id && <Ionicons name="checkmark-circle" size={20} color={C.primaire} />}
              </TouchableOpacity>
            ))}
          </View>
        )}

        <ChampSaisie
          label={t('epargne.deposer') + ' (FCFA)'}
          icone="arrow-down-circle-outline"
          value={montant}
          onChangeText={setMontant}
          keyboardType="numeric"
        />
        <BoutonPrincipal
          titre={t('epargne.deposer')}
          onPress={gererDepot}
          chargement={chargement}
          desactive={!montant || comptes.length === 0}
        />
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
 return StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: C.fond },
  contenu: { padding: 20, paddingTop: 24, paddingBottom: 40 },
  epargneInfo: {
    backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  epargneLabel: { fontSize: 11, color: C.texteFaible, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  epargneType: { fontSize: 18, fontWeight: '800', color: C.primaire, marginTop: 4 },
  epargnesolde: { fontSize: 13, color: C.texteSecondaire, marginTop: 4 },
  titreSec: {
    fontSize: 13, fontWeight: '700', color: C.texteSecondaire,
    marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  comptesListe: { gap: 10, marginBottom: 20 },
  compteItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface, borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: C.bordure, gap: 12,
  },
  compteItemActif: { borderColor: C.primaire, backgroundColor: C.primaire + '18' },
  compteIcone: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: C.primaire + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  compteIconeActif: { backgroundColor: C.primaire },
  compteType: { fontSize: 13, fontWeight: '700', color: C.texte },
  compteSolde: { fontSize: 11, color: C.texteFaible, marginTop: 1 },
  avertissement: {
    flexDirection: 'row', gap: 10,
    backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginBottom: 20,
  },
  avertissementTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },
 });
}
