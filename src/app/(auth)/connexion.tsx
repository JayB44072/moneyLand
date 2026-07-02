import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Couleurs, DegradeVert } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { validerTelephone, validerMotDePasse } from '../../utils/validateurs';

export default function EcranConnexion() {
  const router = useRouter();
  const { connecter } = useAuth();
  const [telephone, setTelephone] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [chargement, setChargement] = useState(false);
  const [erreurs, setErreurs] = useState<{ telephone?: string; motDePasse?: string }>({});

  const opaciteAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opaciteAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(translateAnim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
    ]).start();
  }, []);

  function valider(): boolean {
    const nouvellesErreurs: typeof erreurs = {};
    if (!validerTelephone(telephone)) {
      nouvellesErreurs.telephone = 'Numéro camerounais invalide (+237 6XX XX XX XX)';
    }
    if (!validerMotDePasse(motDePasse)) {
      nouvellesErreurs.motDePasse = 'Mot de passe trop court (minimum 6 caractères)';
    }
    setErreurs(nouvellesErreurs);
    return Object.keys(nouvellesErreurs).length === 0;
  }

  async function gererConnexion() {
    if (!valider()) return;
    setChargement(true);
    try {
      await connecter(telephone, motDePasse);
    } catch (e: any) {
      Alert.alert('Erreur de connexion', e.message || 'Une erreur est survenue.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.conteneur} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Fond dégradé vert */}
      <LinearGradient colors={DegradeVert} style={styles.fondVert}>
        <Image
          source={require('../../../assets/images/logo-glow.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.slogan}>"Riches et heureux ensemble, C'est possible !"</Text>
      </LinearGradient>

      {/* Carte blanche */}
      <Animated.View
        style={[
          styles.carte,
          { opacity: opaciteAnim, transform: [{ translateY: translateAnim }] },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={styles.titre}>Connexion</Text>
          <Text style={styles.sousTitre}>Accédez à votre espace membre</Text>

          <ChampSaisie
            label="Téléphone (+237)"
            icone="call-outline"
            value={telephone}
            onChangeText={t => { setTelephone(t); setErreurs(e => ({ ...e, telephone: undefined })); }}
            keyboardType="phone-pad"
            erreur={erreurs.telephone}
          />

          <ChampSaisie
            label="Mot de passe"
            icone="lock-closed-outline"
            value={motDePasse}
            onChangeText={t => { setMotDePasse(t); setErreurs(e => ({ ...e, motDePasse: undefined })); }}
            estMotDePasse
            erreur={erreurs.motDePasse}
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/oubli-mdp')} style={styles.lienMdp}>
            <Text style={styles.texteOubli}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          <BoutonPrincipal
            titre="Se connecter"
            onPress={gererConnexion}
            chargement={chargement}
            style={styles.bouton}
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/inscription')} style={styles.lienInscription}>
            <Text style={styles.texteInscription}>
              Pas encore membre ?{' '}
              <Text style={styles.texteInscriptionAccent}>Créer un compte</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: Couleurs.primaire,
  },
  fondVert: {
    flex: 0.42,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  logo: {
    width: 120,
    height: 80,
    marginBottom: 12,
  },
  slogan: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  carte: {
    flex: 0.58,
    backgroundColor: Couleurs.blanc,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 24,
  },
  titre: {
    fontSize: 26,
    fontWeight: '800',
    color: Couleurs.texte,
    marginBottom: 6,
  },
  sousTitre: {
    fontSize: 14,
    color: Couleurs.texteSecondaire,
    marginBottom: 28,
  },
  lienMdp: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: -8,
  },
  texteOubli: {
    color: Couleurs.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  bouton: {
    marginBottom: 16,
  },
  lienInscription: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  texteInscription: {
    fontSize: 14,
    color: Couleurs.texteSecondaire,
  },
  texteInscriptionAccent: {
    color: Couleurs.primaire,
    fontWeight: '700',
  },
});
