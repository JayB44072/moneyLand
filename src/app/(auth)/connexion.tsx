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
import { Couleurs, DegradeVert } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { validerMotDePasse } from '../../utils/validateurs';

const { height } = Dimensions.get('window');
const HAUT_VERT = height * 0.38;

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

type ModeConnexion = 'telephone' | 'email';

export default function EcranConnexion() {
  const router = useRouter();
  const { connecter } = useAuth();
  const [mode, setMode] = useState<ModeConnexion>('telephone');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [chargement, setChargement] = useState(false);
  const [erreurs, setErreurs] = useState<{ identifiant?: string; motDePasse?: string }>({});

  const opaciteAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(40)).current;
  const cercle1Anim = useRef(new Animated.Value(0)).current;
  const cercle2Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opaciteAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(translateAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
      Animated.timing(cercle1Anim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.timing(cercle2Anim, { toValue: 1, duration: 1200, delay: 200, useNativeDriver: true }),
    ]).start();
  }, []);

  function valider(): boolean {
    const e: typeof erreurs = {};
    if (mode === 'telephone') {
      if (!validerTelephoneLocal(telephone)) e.identifiant = 'Numéro invalide (ex: 6 77 71 69 18)';
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.identifiant = 'Adresse email invalide';
    }
    if (!validerMotDePasse(motDePasse)) e.motDePasse = 'Minimum 6 caractères requis';
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  async function gererConnexion() {
    if (!valider()) return;
    setChargement(true);
    try {
      const identifiant = mode === 'telephone' ? telephone.replace(/\D/g, '') : email.trim();
      await connecter(identifiant, motDePasse);
    } catch (e: any) {
      Alert.alert('Erreur de connexion', e.message || 'Une erreur est survenue.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.conteneur}>

      {/* ── Section verte en position absolue — jamais affectée par le clavier ── */}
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
          <Text style={styles.nomApp}>MONEYLAND FINANCES</Text>
          <Text style={styles.slogan}>"Riches et heureux ensemble, C'est possible !"</Text>
        </Animated.View>
      </LinearGradient>

      {/* ── Carte blanche — View simple (pas Animated pour éviter bug TextInput Android) ── */}
      <View style={styles.carte}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.scrollContenu}
        >
          <View style={styles.poignee} />

          <Text style={styles.titre}>Connexion</Text>
          <Text style={styles.sousTitre}>Accédez à votre espace membre</Text>

          {/* Toggle Téléphone / Email */}
          <View style={styles.toggle}>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'telephone' && styles.toggleBtnActif]}
              onPress={() => { setMode('telephone'); setErreurs({}); }}
            >
              <Ionicons name="call-outline" size={15} color={mode === 'telephone' ? '#fff' : Couleurs.primaire} />
              <Text style={[styles.toggleTxt, mode === 'telephone' && styles.toggleTxtActif]}>Téléphone</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'email' && styles.toggleBtnActif]}
              onPress={() => { setMode('email'); setErreurs({}); }}
            >
              <Ionicons name="mail-outline" size={15} color={mode === 'email' ? '#fff' : Couleurs.primaire} />
              <Text style={[styles.toggleTxt, mode === 'email' && styles.toggleTxtActif]}>Email</Text>
            </TouchableOpacity>
          </View>

          {mode === 'telephone' ? (
            <ChampSaisie
              label="Numéro de téléphone"
              icone="call-outline"
              value={telephone}
              onChangeText={v => { setTelephone(formaterTelephone(v)); setErreurs(e => ({ ...e, identifiant: undefined })); }}
              keyboardType="phone-pad"
              erreur={erreurs.identifiant}
              placeholder="6 XX XX XX XX"
            />
          ) : (
            <ChampSaisie
              label="Adresse email"
              icone="mail-outline"
              value={email}
              onChangeText={v => { setEmail(v); setErreurs(e => ({ ...e, identifiant: undefined })); }}
              keyboardType="email-address"
              autoCapitalize="none"
              erreur={erreurs.identifiant}
              placeholder="exemple@email.com"
            />
          )}

          <ChampSaisie
            label="Mot de passe"
            icone="lock-closed-outline"
            value={motDePasse}
            onChangeText={v => { setMotDePasse(v); setErreurs(e => ({ ...e, motDePasse: undefined })); }}
            estMotDePasse
            erreur={erreurs.motDePasse}
          />

          <TouchableOpacity
            onPress={() => router.push('/(auth)/oubli-mdp')}
            style={styles.lienMdp}
          >
            <Text style={styles.texteOubli}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          <BoutonPrincipal
            titre="Se connecter"
            onPress={gererConnexion}
            chargement={chargement}
            style={styles.bouton}
          />

          <View style={styles.separateur}>
            <View style={styles.ligneSep} />
            <Text style={styles.texteSep}>ou</Text>
            <View style={styles.ligneSep} />
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(auth)/inscription')}
            style={styles.boutonInscription}
          >
            <Text style={styles.texteInscription}>
              Pas encore membre ?{' '}
              <Text style={styles.texteInscriptionAccent}>Créer un compte</Text>
            </Text>
          </TouchableOpacity>

          <Text style={styles.footer}>Moneyland Finances © 2026 · Penka-Michel, Cameroun</Text>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: Couleurs.primaire,
  },

  // Vert fixe — hauteur en pixels absolus, jamais recalculée
  fondVert: {
    height: HAUT_VERT,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 36,
    overflow: 'hidden',
  },

  formeDecor1: {
    position: 'absolute', width: 280, height: 280, borderRadius: 140,
    backgroundColor: '#FFFFFF', top: -80, right: -60,
  },
  formeDecor2: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: '#FFFFFF', bottom: -60, left: -40,
  },
  formeDecor3: {
    position: 'absolute', width: 120, height: 120, borderRadius: 60,
    backgroundColor: '#FFFFFF', top: 20, left: 30,
  },
  formeDecor4: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: '#FFFFFF', bottom: 10, right: 20,
  },

  zoneHaut: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoConteneur: {
    width: 96, height: 96, borderRadius: 48,
    overflow: 'hidden', marginBottom: 10,
    borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: Couleurs.blanc,
  },
  logo: { width: '100%', height: '100%' },
  nomApp: {
    color: Couleurs.blanc, fontSize: 15,
    fontWeight: '800', letterSpacing: 2.5, marginBottom: 6,
  },
  slogan: {
    color: 'rgba(255,255,255,0.82)', fontSize: 12,
    textAlign: 'center', fontStyle: 'italic',
    lineHeight: 18, paddingHorizontal: 16,
  },

  // Carte — prend tout l'espace restant, déborde vers le bas (le scroll gère)
  carte: {
    flex: 1,
    backgroundColor: Couleurs.blanc,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  scrollContenu: {
    paddingHorizontal: 28,
    paddingBottom: 60,
  },
  poignee: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#E0E0E0', alignSelf: 'center',
    marginTop: 12, marginBottom: 24,
  },
  titre: { fontSize: 26, fontWeight: '800', color: Couleurs.texte, marginBottom: 4 },
  sousTitre: { fontSize: 14, color: Couleurs.texteSecondaire, marginBottom: 28 },
  lienMdp: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -6 },
  texteOubli: { color: Couleurs.accent, fontSize: 13, fontWeight: '600' },
  bouton: { marginBottom: 20 },
  separateur: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  ligneSep: { flex: 1, height: 1, backgroundColor: '#EBEBEB' },
  texteSep: { marginHorizontal: 12, color: Couleurs.texteSecondaire, fontSize: 13 },
  boutonInscription: {
    alignItems: 'center', paddingVertical: 14,
    borderRadius: 12, borderWidth: 1.5,
    borderColor: Couleurs.primaire, marginBottom: 20,
  },
  texteInscription: { fontSize: 14, color: Couleurs.texteSecondaire },
  texteInscriptionAccent: { color: Couleurs.primaire, fontWeight: '700' },
  footer: { textAlign: 'center', color: '#BDBDBD', fontSize: 11 },

  toggle: {
    flexDirection: 'row',
    backgroundColor: '#F0F8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0EEE0',
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9,
  },
  toggleBtnActif: {
    backgroundColor: Couleurs.primaire,
  },
  toggleTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: Couleurs.primaire,
  },
  toggleTxtActif: {
    color: '#fff',
  },
});
