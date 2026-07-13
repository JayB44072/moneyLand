import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Animated,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import CallDetectorManager from 'react-native-call-detection';
import RNPhoneCall from 'react-native-phone-call';
import InCallManager from 'react-native-incall-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reinitialiserMotDePasse } from '../../services/serviceSecurite';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Couleurs, DegradeVert } from '../../constants/couleurs';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';

const { width } = Dimensions.get('window');
const NB_CHIFFRES = 6;

type Methode = 'sms' | 'vocal';
type Phase = 'methode' | 'appel' | 'code' | 'nouveau-mdp';
type EtatAppel = 'appel_en_cours' | 'sonne_ici' | 'sonne_ailleurs' | null;

function formaterTelephone(v: string): string {
  const c = v.replace(/\D/g, '').slice(0, 9);
  if (c.length <= 1) return c;
  if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
  if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
  if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

function validerTel(tel: string) {
  const c = tel.replace(/\D/g, '');
  return c.length === 9 && /^[6-9]/.test(c);
}


/* ── Cases OTP ─────────────────────────────────────────── */
interface CasesOTPProps {
  onComplete: (code: string) => void;
}

function CasesOTP({ onComplete }: CasesOTPProps) {
  const [valeurs, setValeurs] = useState<string[]>(Array(NB_CHIFFRES).fill(''));
  const refs = useRef<(TextInput | null)[]>([]);

  // La suggestion automatique du code OTP est gérée nativement
  // via autoComplete="sms-otp" sur le TextInput (Android SMS Retriever API)

  function handleChange(texte: string, idx: number) {
    const chiffres = texte.replace(/\D/g, '');
    if (chiffres.length > 1) {
      const arr = chiffres.slice(0, NB_CHIFFRES).split('');
      while (arr.length < NB_CHIFFRES) arr.push('');
      setValeurs(arr);
      const focusIdx = Math.min(arr.filter(Boolean).length, NB_CHIFFRES - 1);
      refs.current[focusIdx]?.focus();
      if (arr.filter(Boolean).length === NB_CHIFFRES) onComplete(arr.join(''));
      return;
    }
    const chiffre = chiffres.slice(-1);
    const arr = [...valeurs];
    arr[idx] = chiffre;
    setValeurs(arr);
    if (chiffre && idx < NB_CHIFFRES - 1) refs.current[idx + 1]?.focus();
    if (arr.filter(Boolean).length === NB_CHIFFRES) onComplete(arr.join(''));
  }

  function handleBackspace(idx: number) {
    if (valeurs[idx]) {
      const arr = [...valeurs];
      arr[idx] = '';
      setValeurs(arr);
    } else if (idx > 0) {
      refs.current[idx - 1]?.focus();
      const arr = [...valeurs];
      arr[idx - 1] = '';
      setValeurs(arr);
    }
  }

  return (
    <View style={otp.conteneur}>
      {Array.from({ length: NB_CHIFFRES }).map((_, i) => (
        <TextInput
          key={i}
          ref={el => { refs.current[i] = el; }}
          style={[otp.case, !!valeurs[i] && otp.caseRemplie]}
          value={valeurs[i]}
          onChangeText={t => handleChange(t, i)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === 'Backspace') handleBackspace(i);
          }}
          keyboardType="number-pad"
          maxLength={6}
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
          selectTextOnFocus
          caretHidden
          textAlign="center"
        />
      ))}
    </View>
  );
}

const otp = StyleSheet.create({
  conteneur: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 28,
  },
  case: {
    width: (width - 48 - 50) / NB_CHIFFRES,
    height: 56,
    borderWidth: 2,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    fontSize: 22,
    fontWeight: '700',
    color: Couleurs.texte,
    backgroundColor: '#FAFAFA',
    textAlign: 'center',
  },
  caseRemplie: {
    borderColor: Couleurs.primaire,
    backgroundColor: '#F0F8F0',
  },
});

/* ── Écran principal ────────────────────────────────────── */
export default function EcranOubliMdp() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('methode');
  const [methode, setMethode] = useState<Methode>('sms');
  const [telephone, setTelephone] = useState('');
  const [errSaisie, setErrSaisie] = useState('');
  const [chargement, setChargement] = useState(false);
  const [codeValide, setCodeValide] = useState(false);
  const [compte, setCompte] = useState(30);
  const [nouveauMdp, setNouveauMdp] = useState('');
  const [confirmMdp, setConfirmMdp] = useState('');
  const [errMdp, setErrMdp] = useState('');
  const [etatAppel, setEtatAppel] = useState<EtatAppel>(null);

  const callDetector = useRef<any>(null);
  const timeoutAppel = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aRepondu = useRef(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Animation pulse pour l'écran d'appel
  useEffect(() => {
    if (phase !== 'appel') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [phase]);

  // Nettoyage détecteur à la sortie de la phase appel
  useEffect(() => {
    if (phase !== 'appel') {
      callDetector.current?.dispose();
      callDetector.current = null;
      if (timeoutAppel.current) clearTimeout(timeoutAppel.current);
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'code') return;
    setCompte(30);
    const timer = setInterval(() => {
      setCompte(c => {
        if (c <= 1) { clearInterval(timer); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  function demarrerDetectionAppel() {
    aRepondu.current = false;

    callDetector.current = new CallDetectorManager(
      (event: string) => {
        if (aRepondu.current) return;

        if (event === 'Incoming' || event === 'Ringing') {
          // CE téléphone sonne → numéro vérifié → raccrocher automatiquement
          aRepondu.current = true;
          if (timeoutAppel.current) clearTimeout(timeoutAppel.current);
          setEtatAppel('sonne_ici');

          // Raccrocher l'appel entrant automatiquement
          try { (InCallManager as any).stopCall?.() ?? (InCallManager as any).stop?.(); } catch {}

          // Laisser 1,5s pour que l'appel se termine, puis passer au nouveau mdp
          setTimeout(() => setPhase('nouveau-mdp'), 1500);
        }

        if ((event === 'Disconnected' || event === 'Idle') && !aRepondu.current) {
          // L'appel sortant s'est terminé sans que CE téléphone ait sonné → autre appareil
          aRepondu.current = true;
          if (timeoutAppel.current) clearTimeout(timeoutAppel.current);
          setEtatAppel('sonne_ailleurs');
        }
      },
      true,
      200,
      { title: 'Vérification Moneyland', message: 'Permettre à Moneyland de détecter les appels entrants' }
    );

    // Timeout 20s : si ce téléphone n'a pas sonné → autre appareil
    timeoutAppel.current = setTimeout(() => {
      if (!aRepondu.current) {
        aRepondu.current = true;
        setEtatAppel('sonne_ailleurs');
      }
    }, 20000);
  }

  async function envoyer() {
    if (!validerTel(telephone)) { setErrSaisie('Numéro invalide (ex: 6 51 51 51 51)'); return; }
    setErrSaisie('');

    if (methode === 'sms') {
      setChargement(true);
      // Générer un code OTP à 6 chiffres et le stocker temporairement
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes
      await AsyncStorage.setItem('@ml_otp_temp', JSON.stringify({ code, telephone: telephone.replace(/\D/g, ''), expiry }));
      await new Promise(r => setTimeout(r, 1200));
      setChargement(false);
      // En prod, le code serait envoyé par SMS — ici on l'affiche en Alert pour la démo locale
      Alert.alert('Code de vérification', `Votre code OTP : ${code}\n(En production, ce code serait envoyé par SMS)`);
      setPhase('code');
      return;
    }

    // Flux vocal : appel direct
    const numero = '237' + telephone.replace(/\D/g, '');
    setEtatAppel('appel_en_cours');
    setPhase('appel');
    demarrerDetectionAppel();

    try {
      await RNPhoneCall({ number: numero, prompt: false });
    } catch {
      // CALL_PHONE non accordé → fallback dialer (rebuild requis pour éviter ça)
      Alert.alert('Permission requise', 'Autorisez l\'accès aux appels dans les paramètres.');
      setPhase('methode');
    }
  }

  async function verifierCode(code: string) {
    if (methode === 'sms') {
      setChargement(true);
      try {
        const json = await AsyncStorage.getItem('@ml_otp_temp');
        if (!json) { Alert.alert('Erreur', 'Code expiré. Recommencez.'); setChargement(false); return; }
        const { code: stocke, expiry } = JSON.parse(json);
        if (Date.now() > expiry) {
          await AsyncStorage.removeItem('@ml_otp_temp');
          Alert.alert('Expiré', 'Le code a expiré. Demandez-en un nouveau.'); setChargement(false); return;
        }
        if (code !== stocke) { Alert.alert('Incorrect', 'Code invalide. Vérifiez et réessayez.'); setChargement(false); return; }
        await AsyncStorage.removeItem('@ml_otp_temp');
      } finally { setChargement(false); }
    }
    setCodeValide(true);
    setTimeout(() => setPhase('nouveau-mdp'), 400);
  }

  async function reinitialiserMdp() {
    if (nouveauMdp.length < 6) { setErrMdp('Minimum 6 caractères'); return; }
    if (nouveauMdp !== confirmMdp) { setErrMdp('Les mots de passe ne correspondent pas'); return; }
    setErrMdp('');
    setChargement(true);
    try {
      await reinitialiserMotDePasse(telephone.replace(/\D/g, ''), nouveauMdp);
      Alert.alert(
        'Mot de passe modifié !',
        'Votre mot de passe a été réinitialisé avec succès.',
        [{ text: 'Se connecter', onPress: () => router.replace('/(auth)/connexion') }]
      );
    } catch {
      setErrMdp('Erreur lors de la réinitialisation.');
    } finally {
      setChargement(false);
    }
  }

  function retour() {
    if (phase === 'appel') { setPhase('methode'); setEtatAppel(null); return; }
    if (phase === 'code') { setPhase('methode'); return; }
    if (phase === 'nouveau-mdp') { setPhase('methode'); return; }
    router.back();
  }

  const METHODES: { valeur: Methode; icone: string; nom: string; desc: string }[] = [
    { valeur: 'sms',   icone: 'chatbubble-outline', nom: 'SMS',         desc: 'Code à 6 chiffres par message' },
    { valeur: 'vocal', icone: 'call-outline',        nom: 'Appel vocal', desc: 'Vérification par appel automatique' },
  ];

  const sousTitreCode = `Un code à 6 chiffres a été envoyé au ${telephone || 'votre numéro'}.`;

  return (
    <View style={styles.conteneur}>

      {/* ── En-tête vert ── */}
      <LinearGradient colors={DegradeVert} style={styles.entete}>
        <TouchableOpacity style={styles.retour} onPress={retour}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.enteteTitre}>Mot de passe oublié</Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      {/* ── Indicateur de phases ── */}
      <View style={styles.phases}>
        {(['methode', 'code', 'nouveau-mdp'] as Phase[]).map((p, i) => {
          const actif = phase === p;
          const passe = ['methode', 'code', 'nouveau-mdp'].indexOf(phase) > i;
          return (
            <React.Fragment key={p}>
              <View style={[styles.phasePoint, (actif || passe) && styles.phasePointActif]}>
                {passe
                  ? <Ionicons name="checkmark" size={14} color="#fff" />
                  : <View style={[styles.phaseDot, actif && styles.phaseDotActif]} />
                }
              </View>
              {i < 2 && <View style={[styles.phaseLigne, passe && styles.phaseLigneActif]} />}
            </React.Fragment>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContenu}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      >

        {/* ══════════════ PHASE 1 — Méthode + Saisie ══════════════ */}
        {phase === 'methode' && (
          <View>
            <View style={styles.iconeZone}>
              <View style={styles.iconeCercle}>
                <Ionicons name="lock-open-outline" size={40} color={Couleurs.primaire} />
              </View>
            </View>
            <Text style={styles.titre}>Réinitialiser votre mot de passe</Text>
            <Text style={styles.sousTitre}>
              Choisissez comment recevoir votre code de vérification
            </Text>

            {/* Cartes méthodes — 2 en haut, 1 centrée en bas */}
            <View style={styles.methodesLigne}>
              {METHODES.slice(0, 2).map(m => (
                <TouchableOpacity
                  key={m.valeur}
                  style={[styles.methodeCard, methode === m.valeur && styles.methodeCardActif]}
                  onPress={() => { setMethode(m.valeur); setErrSaisie(''); }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.methodeIcone, methode === m.valeur && styles.methodeIconeActif]}>
                    <Ionicons name={m.icone as any} size={24} color={methode === m.valeur ? '#fff' : Couleurs.primaire} />
                  </View>
                  <Text style={[styles.methodeNom, methode === m.valeur && { color: Couleurs.primaire }]}>
                    {m.nom}
                  </Text>
                  <Text style={styles.methodeDesc}>{m.desc}</Text>
                  {methode === m.valeur && (
                    <View style={styles.methodeCoche}>
                      <Ionicons name="checkmark-circle" size={18} color={Couleurs.primaire} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.separateur} />

            <ChampSaisie
                label="Numéro de téléphone enregistré"
                icone="call-outline"
                value={telephone}
                onChangeText={v => { setTelephone(formaterTelephone(v)); setErrSaisie(''); }}
                keyboardType="phone-pad"
                erreur={errSaisie}
                placeholder="6 XX XX XX XX"
              />

            {/* Info vocal */}
            {methode === 'vocal' && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={18} color="#FF6F00" style={{ marginTop: 1 }} />
                <Text style={styles.infoBoxTexte}>
                  Le système appellera votre numéro automatiquement. L'appel raccroche seul une fois votre identité vérifiée.
                </Text>
              </View>
            )}

            <BoutonPrincipal
              titre={methode === 'sms' ? 'Envoyer le code SMS' : "Lancer l'appel vocal"}
              onPress={envoyer}
              chargement={chargement}
              desactive={!telephone}
            />
          </View>
        )}

        {/* ══════════════ PHASE APPEL — Vérification vocale ══════════════ */}
        {phase === 'appel' && (
          <View style={styles.appelConteneur}>

            {/* État : appel en cours */}
            {etatAppel === 'appel_en_cours' && (
              <>
                <Animated.View style={[styles.appelCercle, { transform: [{ scale: pulseAnim }] }]}>
                  <LinearGradient colors={DegradeVert} style={styles.appelCercleGrad}>
                    <Ionicons name="call" size={44} color="#fff" />
                  </LinearGradient>
                </Animated.View>
                <Text style={styles.appelTitre}>Appel en cours…</Text>
                <Text style={styles.appelDesc}>
                  Nous appelons le{'\n'}
                  <Text style={styles.appelNumero}>{telephone}</Text>
                </Text>
                <View style={styles.appelInfo}>
                  <Ionicons name="information-circle-outline" size={16} color="#FF6F00" />
                  <Text style={styles.appelInfoTxt}>
                    Si votre téléphone sonne, raccrochez — votre identité sera confirmée automatiquement.
                  </Text>
                </View>
                <ActivityIndicator color={Couleurs.primaire} style={{ marginTop: 16 }} />
              </>
            )}

            {/* État : CE téléphone sonne → identité confirmée */}
            {etatAppel === 'sonne_ici' && (
              <>
                <View style={styles.appelCercle}>
                  <LinearGradient colors={['#2E7D32', '#1A6B2F']} style={styles.appelCercleGrad}>
                    <Ionicons name="phone-portrait-outline" size={44} color="#fff" />
                  </LinearGradient>
                </View>
                <Text style={styles.appelTitre}>Identité confirmée ✓</Text>
                <Text style={styles.appelDesc}>
                  Ce numéro vous appartient bien.{'\n'}Fin de l'appel en cours…
                </Text>
                <View style={[styles.appelInfo, { backgroundColor: '#E8F5E9', borderColor: '#A5D6A7' }]}>
                  <Ionicons name="checkmark-circle-outline" size={16} color={Couleurs.primaire} />
                  <Text style={[styles.appelInfoTxt, { color: '#2E7D32' }]}>
                    Vérification réussie. Redirection vers la réinitialisation du mot de passe…
                  </Text>
                </View>
                <ActivityIndicator color={Couleurs.primaire} style={{ marginTop: 16 }} />
              </>
            )}

            {/* État : un AUTRE téléphone a sonné → accès refusé */}
            {etatAppel === 'sonne_ailleurs' && (
              <>
                <View style={[styles.appelCercle]}>
                  <LinearGradient colors={['#C62828', '#B71C1C']} style={styles.appelCercleGrad}>
                    <Ionicons name="close-circle-outline" size={44} color="#fff" />
                  </LinearGradient>
                </View>
                <Text style={[styles.appelTitre, { color: '#C62828' }]}>Numéro non reconnu</Text>
                <Text style={styles.appelDesc}>
                  L'appel a été reçu sur un autre appareil.{'\n'}
                  Ce numéro n'est pas associé à ce téléphone.
                </Text>
                <View style={[styles.appelInfo, { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2' }]}>
                  <Ionicons name="alert-circle-outline" size={16} color="#C62828" />
                  <Text style={[styles.appelInfoTxt, { color: '#C62828' }]}>
                    Pour des raisons de sécurité, la réinitialisation est bloquée.{'\n'}
                    Rapprochez-vous d'une agence Moneyland.
                  </Text>
                </View>
                <BoutonPrincipal
                  titre="Revenir à l'accueil"
                  onPress={() => router.replace('/(auth)/connexion')}
                  style={{ marginTop: 24, width: '100%' }}
                />
              </>
            )}

          </View>
        )}

        {/* ══════════════ PHASE 2 — Saisie du code OTP ══════════════ */}
        {phase === 'code' && (
          <View>
            <View style={styles.iconeZone}>
              <View style={styles.iconeCercle}>
                <Ionicons
                  name={methode === 'sms' ? 'chatbubble-ellipses-outline' : 'call-outline'}
                  size={40}
                  color={Couleurs.primaire}
                />
              </View>
            </View>

            <Text style={styles.titre}>
              {methode === 'sms' ? 'Code par SMS' : 'Code par appel vocal'}
            </Text>
            <Text style={styles.sousTitre}>
              {methode === 'sms'
                ? `Un code à 6 chiffres a été envoyé par SMS au ${telephone || 'votre numéro'}.`
                : `Notre serveur vous appelle au ${telephone || 'votre numéro'}. Écoutez le code à 6 chiffres annoncé, puis saisissez-le ci-dessous.`
              }
            </Text>

            <CasesOTP onComplete={verifierCode} />

            {chargement && <Text style={styles.verification}>Vérification en cours…</Text>}
            {codeValide && (
              <View style={styles.codeValideZone}>
                <Ionicons name="checkmark-circle" size={22} color={Couleurs.succes} />
                <Text style={styles.codeValideTexte}>Code validé !</Text>
              </View>
            )}

            {/* Compte à rebours + renvoi */}
            <View style={styles.renvoiZone}>
              {compte > 0 ? (
                <Text style={styles.renvoiAttente}>
                  Renvoyer le code dans{' '}
                  <Text style={{ fontWeight: '700', color: Couleurs.primaire }}>{compte}s</Text>
                </Text>
              ) : (
                <View style={styles.renvoiOptions}>
                  <TouchableOpacity style={styles.renvoiBtn} onPress={() => { setPhase('methode'); setMethode('sms'); }}>
                    <Ionicons name="chatbubble-outline" size={15} color={Couleurs.primaire} />
                    <Text style={styles.renvoiBtnTexte}>Par SMS</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.renvoiBtn} onPress={() => { setPhase('methode'); setMethode('vocal'); }}>
                    <Ionicons name="call-outline" size={15} color={Couleurs.primaire} />
                    <Text style={styles.renvoiBtnTexte}>Appel vocal</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity style={styles.changerContact} onPress={() => setPhase('methode')}>
              <Text style={styles.changerContactTexte}>Modifier le numéro de téléphone</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ══════════════ PHASE 3 — Nouveau mot de passe ══════════════ */}
        {phase === 'nouveau-mdp' && (
          <View>
            <View style={styles.iconeZone}>
              <View style={styles.iconeCercle}>
                <Ionicons name="shield-checkmark-outline" size={40} color={Couleurs.primaire} />
              </View>
            </View>

            <Text style={styles.titre}>Nouveau mot de passe</Text>
            <Text style={styles.sousTitre}>
              Choisissez un mot de passe sécurisé d'au moins 6 caractères.
            </Text>

            <ChampSaisie
              label="Nouveau mot de passe"
              icone="lock-closed-outline"
              value={nouveauMdp}
              onChangeText={v => { setNouveauMdp(v); setErrMdp(''); }}
              estMotDePasse
              placeholder="Minimum 6 caractères"
            />

            {!!nouveauMdp && (
              <View style={styles.forceConteneur}>
                <Text style={styles.forceLabel}>Force :</Text>
                {[0, 1, 2].map(i => {
                  const force = nouveauMdp.length >= 10 ? 3 : nouveauMdp.length >= 6 ? 2 : 1;
                  const couleur = force === 1 ? Couleurs.erreur : force === 2 ? '#FF6F00' : Couleurs.succes;
                  return <View key={i} style={[styles.forceBarre, i < force && { backgroundColor: couleur }]} />;
                })}
                <Text style={styles.forceTexte}>
                  {nouveauMdp.length >= 10 ? 'Fort' : nouveauMdp.length >= 6 ? 'Moyen' : 'Faible'}
                </Text>
              </View>
            )}

            <ChampSaisie
              label="Confirmer le mot de passe"
              icone="lock-closed-outline"
              value={confirmMdp}
              onChangeText={v => { setConfirmMdp(v); setErrMdp(''); }}
              estMotDePasse
              erreur={errMdp || undefined}
              placeholder="Répétez votre mot de passe"
            />

            <BoutonPrincipal
              titre="Valider le nouveau mot de passe"
              onPress={reinitialiserMdp}
              chargement={chargement}
              desactive={!nouveauMdp || !confirmMdp}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },

  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  retour: {
    width: 40, height: 40,
    justifyContent: 'center', alignItems: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  enteteTitre: {
    flex: 1, textAlign: 'center',
    color: '#fff', fontSize: 17, fontWeight: '700',
  },

  phases: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 60,
    backgroundColor: '#F5F6FA',
  },
  phasePoint: {
    width: 32, height: 32, borderRadius: 16,
    borderWidth: 2, borderColor: '#DDDDDD',
    backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
  },
  phasePointActif: { backgroundColor: Couleurs.primaire, borderColor: Couleurs.primaire },
  phaseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#CCCCCC' },
  phaseDotActif: { backgroundColor: '#fff' },
  phaseLigne: { flex: 1, height: 2, backgroundColor: '#DDDDDD', marginHorizontal: 4 },
  phaseLigneActif: { backgroundColor: Couleurs.primaire },

  scroll: { flex: 1 },
  scrollContenu: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 320,
  },

  iconeZone: { alignItems: 'center', marginVertical: 24 },
  iconeCercle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
  },

  titre: {
    fontSize: 22, fontWeight: '800', color: '#111111',
    textAlign: 'center', marginBottom: 10,
  },
  sousTitre: {
    fontSize: 14, color: '#666666',
    textAlign: 'center', lineHeight: 20,
    marginBottom: 24, paddingHorizontal: 8,
  },

  // Méthodes
  methodesLigne: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  methodeCard: {
    flex: 1, borderRadius: 16, padding: 14,
    borderWidth: 1.5, borderColor: '#EEEEEE',
    backgroundColor: '#fff', alignItems: 'center',
    position: 'relative',
  },
  methodeCardEmail: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16, padding: 14,
    borderWidth: 1.5, borderColor: '#EEEEEE',
    backgroundColor: '#fff',
    gap: 12,
    marginBottom: 4,
    position: 'relative',
  },
  methodeCardActif: { borderColor: Couleurs.primaire, backgroundColor: '#F0F8F0' },
  methodeIcone: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#F0F8F0',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
  },
  methodeIconeActif: { backgroundColor: Couleurs.primaire },
  methodeNom: {
    fontSize: 13, fontWeight: '700', color: '#333333',
    marginBottom: 4, textAlign: 'center',
  },
  methodeDesc: { fontSize: 11, color: '#888888', textAlign: 'center', lineHeight: 15 },
  methodeCoche: { position: 'absolute', top: 8, right: 8 },

  separateur: { height: 1, backgroundColor: '#EEEEEE', marginVertical: 20 },

  // Info boxes
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#FFF8E1',
    borderRadius: 12, padding: 12,
    marginBottom: 20, gap: 8,
  },
  infoBoxTexte: { flex: 1, fontSize: 12, color: '#795548', lineHeight: 18 },

  // Code OTP
  verification: { textAlign: 'center', color: Couleurs.texteSecondaire, fontSize: 13, marginTop: -16 },
  codeValideZone: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 6,
    marginTop: -16, marginBottom: 8,
  },
  codeValideTexte: { fontSize: 14, fontWeight: '700', color: Couleurs.succes },
  renvoiZone: { alignItems: 'center', marginBottom: 16 },
  renvoiAttente: { fontSize: 13, color: '#888888', textAlign: 'center' },
  renvoiOptions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  renvoiBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingVertical: 7, paddingHorizontal: 12,
    borderRadius: 20, borderWidth: 1.5,
    borderColor: Couleurs.primaire, backgroundColor: '#F0F8F0',
  },
  renvoiBtnTexte: { fontSize: 12, fontWeight: '600', color: Couleurs.primaire },
  changerContact: { alignItems: 'center', paddingVertical: 12 },
  changerContactTexte: { fontSize: 13, color: '#888888' },

  // Écran appel vocal
  appelConteneur: { alignItems: 'center', paddingTop: 32, paddingHorizontal: 8 },
  appelCercle: {
    width: 120, height: 120, borderRadius: 60,
    marginBottom: 28, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
  },
  appelCercleGrad: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  appelTitre: {
    fontSize: 22, fontWeight: '800', color: '#111', textAlign: 'center', marginBottom: 12,
  },
  appelDesc: {
    fontSize: 15, color: '#555', textAlign: 'center', lineHeight: 24, marginBottom: 20,
  },
  appelNumero: { fontWeight: '800', color: Couleurs.primaire },
  appelInfo: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#FFF8E1', borderWidth: 1, borderColor: '#FFE082',
    borderRadius: 12, padding: 14, width: '100%',
  },
  appelInfoTxt: { flex: 1, fontSize: 12, color: '#795548', lineHeight: 18 },

  // Force mot de passe
  forceConteneur: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: -12, marginBottom: 20, gap: 6,
  },
  forceLabel: { fontSize: 12, color: '#666666', marginRight: 4 },
  forceBarre: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0' },
  forceTexte: { fontSize: 12, color: '#666666', marginLeft: 4, width: 40 },
});
