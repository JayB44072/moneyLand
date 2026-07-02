import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Couleurs } from '../constants/couleurs';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { formatMonnaie } from '../utils/formatMonnaie';
import { effectuerTransfert } from '../services/serviceComptes';
import { validerPIN } from '../services/serviceTransferts';

type Etape = 'saisie' | 'recapitulatif' | 'pin' | 'succes';

export default function EcranTransfert() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [etape, setEtape] = useState<Etape>('saisie');
  const [destinataire, setDestinataire] = useState('');
  const [montant, setMontant] = useState('');
  const [motif, setMotif] = useState('');
  const [pin, setPin] = useState('');
  const [chargement, setChargement] = useState(false);
  const [reference, setReference] = useState('');
  const checkAnim = useRef(new Animated.Value(0)).current;

  function validerSaisie() {
    if (!destinataire || !montant) {
      Alert.alert('Erreur', 'Veuillez renseigner le destinataire et le montant.');
      return;
    }
    setEtape('recapitulatif');
  }

  function confirmerRecap() {
    setEtape('pin');
  }

  async function validerTransfert() {
    if (pin.length !== 6) return;
    setChargement(true);
    try {
      const pinValide = await validerPIN(pin);
      if (!pinValide) {
        Alert.alert('PIN incorrect', 'Veuillez réessayer.');
        setPin('');
        return;
      }
      const res = await effectuerTransfert({
        destinataire,
        montant: parseInt(montant.replace(/\s/g, ''), 10),
        motif,
      });
      setReference(res.reference);
      setEtape('succes');
      Animated.spring(checkAnim, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }).start();
    } catch {
      Alert.alert('Erreur', 'Le transfert a échoué. Veuillez réessayer.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close-outline" size={28} color={Couleurs.texte} />
        </TouchableOpacity>
        <Text style={styles.titre}>Transfert d'argent</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {etape === 'saisie' && (
          <View>
            <Text style={styles.sousTitre}>Saisissez les informations du transfert</Text>
            <ChampSaisie
              label="Numéro du destinataire (+237)"
              icone="person-outline"
              value={destinataire}
              onChangeText={setDestinataire}
              keyboardType="phone-pad"
            />
            <ChampSaisie
              label="Montant (FCFA)"
              icone="cash-outline"
              value={montant}
              onChangeText={setMontant}
              keyboardType="numeric"
            />
            <ChampSaisie
              label="Motif (optionnel)"
              icone="document-text-outline"
              value={motif}
              onChangeText={setMotif}
            />
            <BoutonPrincipal titre="Continuer" onPress={validerSaisie} style={styles.bouton} />
          </View>
        )}

        {etape === 'recapitulatif' && (
          <View>
            <Text style={styles.sousTitre}>Récapitulatif du transfert</Text>
            <View style={styles.recap}>
              {[
                { label: 'Destinataire', valeur: destinataire },
                { label: 'Montant', valeur: formatMonnaie(parseInt(montant.replace(/\s/g, ''), 10) || 0) },
                { label: 'Motif', valeur: motif || 'Non renseigné' },
                { label: 'Frais', valeur: '0 FCFA' },
              ].map(item => (
                <View key={item.label} style={styles.recapLigne}>
                  <Text style={styles.recapLabel}>{item.label}</Text>
                  <Text style={styles.recapValeur}>{item.valeur}</Text>
                </View>
              ))}
            </View>
            <BoutonPrincipal titre="Confirmer le transfert" onPress={confirmerRecap} style={styles.bouton} />
            <BoutonPrincipal titre="Modifier" onPress={() => setEtape('saisie')} variante="contour" />
          </View>
        )}

        {etape === 'pin' && (
          <View style={styles.pinConteneur}>
            <Ionicons name="keypad-outline" size={48} color={Couleurs.primaire} style={styles.pinIcone} />
            <Text style={styles.pinTitre}>Saisir votre code PIN</Text>
            <Text style={styles.pinSousTitre}>Entrez votre code PIN à 6 chiffres pour confirmer</Text>
            <ChampSaisie
              label="Code PIN"
              icone="lock-closed-outline"
              value={pin}
              onChangeText={v => setPin(v.slice(0, 6))}
              keyboardType="numeric"
              estMotDePasse
              maxLength={6}
            />
            <BoutonPrincipal
              titre="Valider le transfert"
              onPress={validerTransfert}
              chargement={chargement}
              desactive={pin.length !== 6}
              style={styles.bouton}
            />
          </View>
        )}

        {etape === 'succes' && (
          <View style={styles.succesConteneur}>
            <Animated.View
              style={[
                styles.checkConteneur,
                { transform: [{ scale: checkAnim }] },
              ]}
            >
              <Ionicons name="checkmark-circle" size={80} color={Couleurs.succes} />
            </Animated.View>
            <Text style={styles.succesTitre}>Transfert effectué !</Text>
            <Text style={styles.succesDesc}>
              Votre transfert de {formatMonnaie(parseInt(montant.replace(/\s/g, ''), 10) || 0)} vers {destinataire} a été effectué avec succès.
            </Text>
            <Text style={styles.succesRef}>Réf : {reference}</Text>
            <BoutonPrincipal titre="Terminer" onPress={() => router.back()} style={styles.bouton} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.blanc },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titre: { fontSize: 17, fontWeight: '700', color: Couleurs.texte },
  scroll: { flex: 1, padding: 24 },
  sousTitre: { fontSize: 14, color: Couleurs.texteSecondaire, marginBottom: 24 },
  bouton: { marginBottom: 12 },
  recap: {
    backgroundColor: Couleurs.fond,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  recapLigne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  recapLabel: { fontSize: 14, color: Couleurs.texteSecondaire },
  recapValeur: { fontSize: 14, fontWeight: '700', color: Couleurs.texte },
  pinConteneur: { alignItems: 'center', paddingTop: 20 },
  pinIcone: { marginBottom: 16 },
  pinTitre: { fontSize: 20, fontWeight: '800', color: Couleurs.texte, marginBottom: 8 },
  pinSousTitre: { fontSize: 13, color: Couleurs.texteSecondaire, textAlign: 'center', marginBottom: 32 },
  succesConteneur: { alignItems: 'center', paddingTop: 40 },
  checkConteneur: { marginBottom: 20 },
  succesTitre: { fontSize: 24, fontWeight: '800', color: Couleurs.texte, marginBottom: 12 },
  succesDesc: { fontSize: 14, color: Couleurs.texteSecondaire, textAlign: 'center', lineHeight: 20, marginBottom: 12 },
  succesRef: { fontSize: 13, color: Couleurs.primaire, fontWeight: '600', marginBottom: 32 },
});
