import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import Tactile from '../../components/Tactile';
import { validerMotDePasse } from '../../utils/validateurs';
import { biometrieDisponible, getBiometrieActivee } from '../../services/serviceSecurite';

const { height } = Dimensions.get('window');
const HAUT_VERT = height * 0.26;

function formaterTelephone(valeur: string): string {
  const c = valeur.replace(/\D/g, '').slice(0, 9);
  if (c.length <= 1) return c;
  if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
  if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
  if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

function validerTelephoneLocal(tel: string): boolean {
  const c = tel.replace(/\D/g, '');
  return c.length === 9 && /^[6-9]/.test(c);
}

export default function EcranConnexion() {
  const router = useRouter();
  const { C } = useTheme();
  const styles = React.useMemo(() => creerStyles(C), [C]);
  const { connecter, connecterBiometrie } = useAuth();
  const [telephone, setTelephone] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [chargement, setChargement] = useState(false);
  const [erreurs, setErreurs] = useState<{ identifiant?: string; motDePasse?: string }>({});
  const [bioDispo, setBioDispo] = useState(false);
  const autoTente = useRef(false);

  useEffect(() => {
    biometrieDisponible().then(async dispo => {
      if (!dispo) return;
      const actif = await getBiometrieActivee();
      setBioDispo(actif);
      if (actif && !autoTente.current) {
        autoTente.current = true;
        gererBiometrie(true);
      }
    });
  }, []);

  const opaciteAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(40)).current;
  const cercle1Anim = useRef(new Animated.Value(0)).current;
  const cercle2Anim = useRef(new Animated.Value(0)).current;
  // La carte du formulaire monte depuis le bas, juste après l'en-tête.
  const carteAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opaciteAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(translateAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
      Animated.timing(cercle1Anim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.timing(cercle2Anim, { toValue: 1, duration: 1200, delay: 200, useNativeDriver: true }),
      // Ressort tendu et court : la carte arrive vite et se cale net, sans
      // le rebond mou d'une animation par défaut.
      Animated.spring(carteAnim, {
        toValue: 1, delay: 120, tension: 70, friction: 11, useNativeDriver: true,
      }),
    ]).start();
  }, []);

  function valider(): boolean {
    const e: typeof erreurs = {};
    if (!validerTelephoneLocal(telephone)) e.identifiant = 'Numéro invalide (ex: 6 77 71 69 18)';
    if (!/^\d{4}$/.test(motDePasse)) e.motDePasse = 'Le code PIN contient 4 chiffres';
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  async function gererConnexion() {
    if (!valider()) return;
    setChargement(true);
    try {
      await connecter(telephone.replace(/\D/g, ''), motDePasse);
    } catch (e: any) {
      Alert.alert('Erreur de connexion', e.message || 'Une erreur est survenue.');
    } finally {
      setChargement(false);
    }
  }

  async function gererBiometrie(silencieux = false) {
    setChargement(true);
    try {
      const ok = await connecterBiometrie();
      if (!ok && !silencieux) Alert.alert('Échec', 'Authentification biométrique échouée.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>
      <LinearGradient colors={DegradeVert} style={styles.fondVert}>
        <Animated.View style={[styles.formeDecor1, {
          opacity: cercle1Anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] }),
        }]} />
        <Animated.View style={[styles.formeDecor2, {
          opacity: cercle2Anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.08] }),
        }]} />
        <Animated.View style={[styles.formeDecor3, {
          opacity: cercle1Anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.06] }),
        }]} />
        <Animated.View style={[styles.formeDecor4, {
          opacity: cercle2Anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.1] }),
        }]} />

        <Animated.View style={[styles.zoneHaut, {
          opacity: opaciteAnim,
          transform: [{ translateY: translateAnim }],
        }]}>
          <View style={styles.logoConteneur}>
            <Image
              source={require('../../../assets/images/moneylandLogo.png')}
              style={styles.logo}
              resizeMode="cover"
            />
          </View>
          <Text style={styles.nomApp}>MyMOFI</Text>
          <View style={styles.pastilleSlogan}>
            <Text style={styles.slogan}>Votre partenaire financier</Text>
          </View>
        </Animated.View>
      </LinearGradient>

      <Animated.View style={[styles.carte, {
        opacity: carteAnim,
        transform: [{
          translateY: carteAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }),
        }],
      }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.scrollContenu}
        >
          <View style={styles.poignee} />
    
          <Text style={styles.sousTitre}>Bienvenue sur votre espace MyMOFI</Text>

          <ChampSaisie
            label="Numéro de téléphone"
            icone="call-outline"
            value={telephone}
            onChangeText={v => { setTelephone(formaterTelephone(v)); setErreurs(e => ({ ...e, identifiant: undefined })); }}
            keyboardType="phone-pad"
            erreur={erreurs.identifiant}
            placeholder="6 XX XX XX XX"
          />

          <ChampSaisie
            label="Code PIN"
            icone="lock-closed-outline"
            value={motDePasse}
            onChangeText={v => { setMotDePasse(v.replace(/\D/g, '').slice(0, 6)); setErreurs(e => ({ ...e, motDePasse: undefined })); }}
            estMotDePasse
            keyboardType="number-pad"
            erreur={erreurs.motDePasse}
            placeholder="• • • • • •"
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/oubli-mdp')} style={styles.lienMdp}>
            <Text style={styles.texteOubli}>Code PIN oublié ?</Text>
          </TouchableOpacity>

          <BoutonPrincipal
            titre="Se connecter"
            onPress={gererConnexion}
            chargement={chargement}
            style={styles.bouton}
          />

          {bioDispo && (
            <Tactile style={styles.boutonBio} onPress={() => gererBiometrie(false)} desactive={chargement}>
              <View style={styles.bioIcone}>
                <Ionicons name="finger-print-outline" size={20} color="#fff" />
              </View>
              <Text style={styles.texteBio}>Connexion biométrique</Text>
            </Tactile>
          )}

          {/* Marqueur de confiance, dans l'esprit des applications bancaires :
              sobre, factuel, sous l'action principale. */}
          <View style={styles.rangeeConfiance}>
            <Ionicons name="shield-checkmark-outline" size={14} color={C.texteFaible} />
            <Text style={styles.texteConfiance}>Connexion sécurisée — vos données sont chiffrées</Text>
          </View>

          <View style={styles.separateur}>
            <View style={styles.ligneSep} />
            <Text style={styles.texteSep}>ou</Text>
            <View style={styles.ligneSep} />
          </View>

          <Tactile onPress={() => router.push('/(auth)/inscription')} style={styles.boutonInscription}>
            <Text style={styles.texteInscription}>
              Pas encore membre ?{' '}
              <Text style={styles.texteInscriptionAccent}>Créer un compte</Text>
            </Text>
          </Tactile>

          <Text style={styles.footer}>MyMOFI © 2026 · Penka-Michel, Cameroun</Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.primaire },

    fondVert: {
      height: HAUT_VERT,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: Platform.OS === 'ios' ? 36 : 24,
      overflow: 'hidden',
    },

    formeDecor1: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: '#FFFFFF', top: -80, right: -60 },
    formeDecor2: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: '#FFFFFF', bottom: -60, left: -40 },
    formeDecor3: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: '#FFFFFF', top: 20, left: 30 },
    formeDecor4: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: '#FFFFFF', bottom: 10, right: 20 },

    zoneHaut: { alignItems: 'center', paddingHorizontal: 24 },
    logoConteneur: {
      width: 70, height: 70, borderRadius: 35,
      overflow: 'hidden', marginBottom: 8,
      borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
      backgroundColor: '#fff',
      shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18, shadowRadius: 10, elevation: 8,
    },
    logo: { width: '100%', height: '100%' },
    nomApp: { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 2, marginBottom: 8 },
    // Pilule translucide : la signature visuelle des tableaux de bord
    // bancaires modernes, appliquée au slogan.
    pastilleSlogan: {
      backgroundColor: 'rgba(255,255,255,0.16)',
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 5,
    },
    slogan: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '600', textAlign: 'center' },

    carte: {
      flex: 1,
      backgroundColor: C.surface,
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
      marginTop: -20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 12,
    },
    scrollContenu: { paddingHorizontal: 28, paddingBottom: 20 },
    poignee: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.bordure, alignSelf: 'center', marginTop: 10, marginBottom: 16 },
    // Titre lourd et resserré : il accroche l'œil dès l'ouverture, comme dans
    // les applications grand public récentes.
    titre: { fontSize: 28, fontWeight: '900', color: C.texte, letterSpacing: -0.8, marginBottom: 4 },
    sousTitre: { fontSize: 14, color: C.texteSecondaire, marginBottom: 20 },
    lienMdp: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -4 },
    texteOubli: { color: C.accent, fontSize: 13, fontWeight: '600' },
    bouton: { marginBottom: 14 },
    separateur: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    ligneSep: { flex: 1, height: 1, backgroundColor: C.bordure },
    texteSep: { marginHorizontal: 12, color: C.texteSecondaire, fontSize: 13 },
    boutonInscription: {
      alignItems: 'center', paddingVertical: 14,
      borderRadius: 16, borderWidth: 1.5,
      borderColor: C.primaire, marginBottom: 12,
    },
    texteInscription: { fontSize: 14, color: C.texteSecondaire },
    texteInscriptionAccent: { color: C.primaire, fontWeight: '800' },
    footer: { textAlign: 'center', color: C.texteFaible, fontSize: 11 },
    boutonBio: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      borderRadius: 14, paddingVertical: 10, marginBottom: 12,
      backgroundColor: C.primaire + '12',
    },
    // Icône sur pastille pleine, comme les actions rapides des tableaux de
    // bord bancaires : le blanc sur vert attire l'œil sans crier.
    bioIcone: {
      width: 34, height: 34, borderRadius: 10,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: C.primaire,
    },
    texteBio: { color: C.primaire, fontSize: 14, fontWeight: '700' },
    rangeeConfiance: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 6, marginBottom: 14,
    },
    texteConfiance: { color: C.texteFaible, fontSize: 11.5 },
  });
}
