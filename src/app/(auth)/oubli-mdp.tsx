import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Platform, Animated, Alert, Dimensions, ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reinitialiserMotDePasse } from '../../services/serviceSecurite';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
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

interface CasesOTPProps { onComplete: (code: string) => void; }

function CasesOTP({ onComplete }: CasesOTPProps) {
  const { C } = useTheme();
  const [valeurs, setValeurs] = useState<string[]>(Array(NB_CHIFFRES).fill(''));
  const refs = useRef<(TextInput | null)[]>([]);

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
      const arr = [...valeurs]; arr[idx] = ''; setValeurs(arr);
    } else if (idx > 0) {
      refs.current[idx - 1]?.focus();
      const arr = [...valeurs]; arr[idx - 1] = ''; setValeurs(arr);
    }
  }

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 28 }}>
      {Array.from({ length: NB_CHIFFRES }).map((_, i) => (
        <TextInput
          key={i}
          ref={el => { refs.current[i] = el; }}
          style={{
            width: (width - 48 - 50) / NB_CHIFFRES,
            height: 56, borderWidth: 2, borderRadius: 12,
            fontSize: 22, fontWeight: '700', textAlign: 'center',
            borderColor: valeurs[i] ? C.primaire : C.bordure,
            backgroundColor: valeurs[i] ? C.primaire + '10' : C.surface2,
            color: C.texte,
          }}
          value={valeurs[i]}
          onChangeText={t => handleChange(t, i)}
          onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Backspace') handleBackspace(i); }}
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

export default function EcranOubliMdp() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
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

  const timeoutAppel = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aRepondu = useRef(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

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

  useEffect(() => {
    if (phase !== 'appel' && timeoutAppel.current) {
      clearTimeout(timeoutAppel.current);
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'code') return;
    setCompte(30);
    const timer = setInterval(() => {
      setCompte(c => { if (c <= 1) { clearInterval(timer); return 0; } return c - 1; });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  function demarrerDetectionAppel() {
    aRepondu.current = false;
    // Simulation : appel "reçu" après 3 secondes (en production, utiliser un vrai SDK téléphonie)
    timeoutAppel.current = setTimeout(() => {
      if (!aRepondu.current) {
        aRepondu.current = true;
        setEtatAppel('sonne_ici');
        setTimeout(() => setPhase('nouveau-mdp'), 1500);
      }
    }, 3000);
  }

  async function envoyer() {
    if (!validerTel(telephone)) { setErrSaisie('Numéro invalide (ex: 6 51 51 51 51)'); return; }
    setErrSaisie('');
    if (methode === 'sms') {
      setChargement(true);
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const expiry = Date.now() + 5 * 60 * 1000;
      await AsyncStorage.setItem('@ml_otp_temp', JSON.stringify({ code, telephone: telephone.replace(/\D/g, ''), expiry }));
      await new Promise(r => setTimeout(r, 1200));
      setChargement(false);
      Alert.alert('Code de vérification', `Votre code OTP : ${code}\n(En production, ce code serait envoyé par SMS)`);
      setPhase('code');
      return;
    }
    setEtatAppel('appel_en_cours');
    setPhase('appel');
    demarrerDetectionAppel();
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
      Alert.alert('Mot de passe modifié !', 'Votre mot de passe a été réinitialisé avec succès.',
        [{ text: 'Se connecter', onPress: () => router.replace('/(auth)/connexion') }]);
    } catch {
      setErrMdp('Erreur lors de la réinitialisation.');
    } finally { setChargement(false); }
  }

  function retour() {
    if (phase === 'appel') { setPhase('methode'); setEtatAppel(null); return; }
    if (phase === 'code' || phase === 'nouveau-mdp') { setPhase('methode'); return; }
    router.back();
  }

  const METHODES: { valeur: Methode; icone: string; nom: string; desc: string }[] = [
    { valeur: 'sms',   icone: 'chatbubble-outline', nom: 'SMS',         desc: 'Code à 6 chiffres par message' },
    { valeur: 'vocal', icone: 'call-outline',        nom: 'Appel vocal', desc: 'Vérification par appel automatique' },
  ];

  return (
    <View style={s.conteneur}>
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <TouchableOpacity style={s.retour} onPress={retour}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.enteteTitre}>Mot de passe oublié</Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <View style={s.phases}>
        {(['methode', 'code', 'nouveau-mdp'] as Phase[]).map((p, i) => {
          const actif = phase === p;
          const passe = ['methode', 'code', 'nouveau-mdp'].indexOf(phase) > i;
          return (
            <React.Fragment key={p}>
              <View style={[s.phasePoint, (actif || passe) && s.phasePointActif]}>
                {passe
                  ? <Ionicons name="checkmark" size={14} color="#fff" />
                  : <View style={[s.phaseDot, actif && s.phaseDotActif]} />
                }
              </View>
              {i < 2 && <View style={[s.phaseLigne, passe && s.phaseLigneActif]} />}
            </React.Fragment>
          );
        })}
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}>

        {phase === 'methode' && (
          <View>
            <View style={s.iconeZone}>
              <View style={s.iconeCercle}>
                <Ionicons name="lock-open-outline" size={40} color={C.primaire} />
              </View>
            </View>
            <Text style={s.titre}>Réinitialiser votre mot de passe</Text>
            <Text style={s.sousTitre}>Choisissez comment recevoir votre code de vérification</Text>

            <View style={s.methodesLigne}>
              {METHODES.slice(0, 2).map(m => (
                <TouchableOpacity key={m.valeur}
                  style={[s.methodeCard, methode === m.valeur && s.methodeCardActif]}
                  onPress={() => { setMethode(m.valeur); setErrSaisie(''); }} activeOpacity={0.8}>
                  <View style={[s.methodeIcone, methode === m.valeur && s.methodeIconeActif]}>
                    <Ionicons name={m.icone as any} size={24} color={methode === m.valeur ? '#fff' : C.primaire} />
                  </View>
                  <Text style={[s.methodeNom, methode === m.valeur && { color: C.primaire }]}>{m.nom}</Text>
                  <Text style={s.methodeDesc}>{m.desc}</Text>
                  {methode === m.valeur && (
                    <View style={s.methodeCoche}>
                      <Ionicons name="checkmark-circle" size={18} color={C.primaire} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={s.separateur} />

            <ChampSaisie label="Numéro de téléphone enregistré" icone="call-outline"
              value={telephone} onChangeText={v => { setTelephone(formaterTelephone(v)); setErrSaisie(''); }}
              keyboardType="phone-pad" erreur={errSaisie} placeholder="6 XX XX XX XX" />

            {methode === 'vocal' && (
              <View style={s.infoBox}>
                <Ionicons name="information-circle-outline" size={18} color="#FF6F00" style={{ marginTop: 1 }} />
                <Text style={s.infoBoxTexte}>
                  Le système appellera votre numéro automatiquement. L'appel raccroche seul une fois votre identité vérifiée.
                </Text>
              </View>
            )}

            <BoutonPrincipal
              titre={methode === 'sms' ? 'Envoyer le code SMS' : "Lancer l'appel vocal"}
              onPress={envoyer} chargement={chargement} desactive={!telephone} />
          </View>
        )}

        {phase === 'appel' && (
          <View style={s.appelConteneur}>
            {etatAppel === 'appel_en_cours' && (
              <>
                <Animated.View style={[s.appelCercle, { transform: [{ scale: pulseAnim }] }]}>
                  <LinearGradient colors={DegradeVert} style={s.appelCercleGrad}>
                    <Ionicons name="call" size={44} color="#fff" />
                  </LinearGradient>
                </Animated.View>
                <Text style={s.appelTitre}>Appel en cours…</Text>
                <Text style={s.appelDesc}>Nous appelons le{'\n'}<Text style={s.appelNumero}>{telephone}</Text></Text>
                <View style={s.appelInfo}>
                  <Ionicons name="information-circle-outline" size={16} color="#FF6F00" />
                  <Text style={s.appelInfoTxt}>Si votre téléphone sonne, raccrochez — votre identité sera confirmée automatiquement.</Text>
                </View>
                <ActivityIndicator color={C.primaire} style={{ marginTop: 16 }} />
              </>
            )}
            {etatAppel === 'sonne_ici' && (
              <>
                <View style={s.appelCercle}>
                  <LinearGradient colors={['#2E7D32', '#1A6B2F']} style={s.appelCercleGrad}>
                    <Ionicons name="phone-portrait-outline" size={44} color="#fff" />
                  </LinearGradient>
                </View>
                <Text style={s.appelTitre}>Identité confirmée ✓</Text>
                <Text style={s.appelDesc}>Ce numéro vous appartient bien.{'\n'}Fin de l'appel en cours…</Text>
                <View style={[s.appelInfo, { backgroundColor: '#E8F5E9', borderColor: '#A5D6A7' }]}>
                  <Ionicons name="checkmark-circle-outline" size={16} color={C.primaire} />
                  <Text style={[s.appelInfoTxt, { color: '#2E7D32' }]}>Vérification réussie. Redirection vers la réinitialisation…</Text>
                </View>
                <ActivityIndicator color={C.primaire} style={{ marginTop: 16 }} />
              </>
            )}
            {etatAppel === 'sonne_ailleurs' && (
              <>
                <View style={s.appelCercle}>
                  <LinearGradient colors={['#C62828', '#B71C1C']} style={s.appelCercleGrad}>
                    <Ionicons name="close-circle-outline" size={44} color="#fff" />
                  </LinearGradient>
                </View>
                <Text style={[s.appelTitre, { color: '#C62828' }]}>Numéro non reconnu</Text>
                <Text style={s.appelDesc}>L'appel a été reçu sur un autre appareil.{'\n'}Ce numéro n'est pas associé à ce téléphone.</Text>
                <View style={[s.appelInfo, { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2' }]}>
                  <Ionicons name="alert-circle-outline" size={16} color="#C62828" />
                  <Text style={[s.appelInfoTxt, { color: '#C62828' }]}>
                    Pour des raisons de sécurité, la réinitialisation est bloquée.{'\n'}Rapprochez-vous d'une agence Moneyland.
                  </Text>
                </View>
                <BoutonPrincipal titre="Revenir à l'accueil"
                  onPress={() => router.replace('/(auth)/connexion')} style={{ marginTop: 24, width: '100%' }} />
              </>
            )}
          </View>
        )}

        {phase === 'code' && (
          <View>
            <View style={s.iconeZone}>
              <View style={s.iconeCercle}>
                <Ionicons name={methode === 'sms' ? 'chatbubble-ellipses-outline' : 'call-outline'} size={40} color={C.primaire} />
              </View>
            </View>
            <Text style={s.titre}>{methode === 'sms' ? 'Code par SMS' : 'Code par appel vocal'}</Text>
            <Text style={s.sousTitre}>
              {methode === 'sms'
                ? `Un code à 6 chiffres a été envoyé par SMS au ${telephone || 'votre numéro'}.`
                : `Notre serveur vous appelle au ${telephone || 'votre numéro'}. Écoutez le code à 6 chiffres annoncé, puis saisissez-le ci-dessous.`}
            </Text>

            <CasesOTP onComplete={verifierCode} />

            {chargement && <Text style={s.verification}>Vérification en cours…</Text>}
            {codeValide && (
              <View style={s.codeValideZone}>
                <Ionicons name="checkmark-circle" size={22} color={C.succes} />
                <Text style={s.codeValideTexte}>Code validé !</Text>
              </View>
            )}

            <View style={s.renvoiZone}>
              {compte > 0 ? (
                <Text style={s.renvoiAttente}>
                  Renvoyer le code dans{' '}
                  <Text style={{ fontWeight: '700', color: C.primaire }}>{compte}s</Text>
                </Text>
              ) : (
                <View style={s.renvoiOptions}>
                  <TouchableOpacity style={s.renvoiBtn} onPress={() => { setPhase('methode'); setMethode('sms'); }}>
                    <Ionicons name="chatbubble-outline" size={15} color={C.primaire} />
                    <Text style={s.renvoiBtnTexte}>Par SMS</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.renvoiBtn} onPress={() => { setPhase('methode'); setMethode('vocal'); }}>
                    <Ionicons name="call-outline" size={15} color={C.primaire} />
                    <Text style={s.renvoiBtnTexte}>Appel vocal</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity style={s.changerContact} onPress={() => setPhase('methode')}>
              <Text style={s.changerContactTexte}>Modifier le numéro de téléphone</Text>
            </TouchableOpacity>
          </View>
        )}

        {phase === 'nouveau-mdp' && (
          <View>
            <View style={s.iconeZone}>
              <View style={s.iconeCercle}>
                <Ionicons name="shield-checkmark-outline" size={40} color={C.primaire} />
              </View>
            </View>
            <Text style={s.titre}>Nouveau mot de passe</Text>
            <Text style={s.sousTitre}>Choisissez un mot de passe sécurisé d'au moins 6 caractères.</Text>

            <ChampSaisie label="Nouveau mot de passe" icone="lock-closed-outline"
              value={nouveauMdp} onChangeText={v => { setNouveauMdp(v); setErrMdp(''); }}
              estMotDePasse placeholder="Minimum 6 caractères" />

            {!!nouveauMdp && (
              <View style={s.forceConteneur}>
                <Text style={s.forceLabel}>Force :</Text>
                {[0, 1, 2].map(i => {
                  const force = nouveauMdp.length >= 10 ? 3 : nouveauMdp.length >= 6 ? 2 : 1;
                  const couleur = force === 1 ? C.erreur : force === 2 ? '#FF6F00' : C.succes;
                  return <View key={i} style={[s.forceBarre, i < force && { backgroundColor: couleur }]} />;
                })}
                <Text style={s.forceTexte}>
                  {nouveauMdp.length >= 10 ? 'Fort' : nouveauMdp.length >= 6 ? 'Moyen' : 'Faible'}
                </Text>
              </View>
            )}

            <ChampSaisie label="Confirmer le mot de passe" icone="lock-closed-outline"
              value={confirmMdp} onChangeText={v => { setConfirmMdp(v); setErrMdp(''); }}
              estMotDePasse erreur={errMdp || undefined} placeholder="Répétez votre mot de passe" />

            <BoutonPrincipal titre="Valider le nouveau mot de passe"
              onPress={reinitialiserMdp} chargement={chargement} desactive={!nouveauMdp || !confirmMdp} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    entete: {
      flexDirection: 'row', alignItems: 'center',
      paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 20, paddingHorizontal: 16,
    },
    retour: {
      width: 40, height: 40, justifyContent: 'center', alignItems: 'center',
      borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)',
    },
    enteteTitre: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 17, fontWeight: '700' },

    phases: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      paddingVertical: 16, paddingHorizontal: 60, backgroundColor: C.fond,
    },
    phasePoint: {
      width: 32, height: 32, borderRadius: 16,
      borderWidth: 2, borderColor: C.bordure, backgroundColor: C.surface,
      justifyContent: 'center', alignItems: 'center',
    },
    phasePointActif: { backgroundColor: C.primaire, borderColor: C.primaire },
    phaseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.texteFaible },
    phaseDotActif: { backgroundColor: '#fff' },
    phaseLigne: { flex: 1, height: 2, backgroundColor: C.bordure, marginHorizontal: 4 },
    phaseLigneActif: { backgroundColor: C.primaire },

    scroll: { flex: 1 },
    scrollContenu: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 320 },

    iconeZone: { alignItems: 'center', marginVertical: 24 },
    iconeCercle: {
      width: 88, height: 88, borderRadius: 44,
      backgroundColor: C.primaire + '18', justifyContent: 'center', alignItems: 'center',
    },
    titre: { fontSize: 22, fontWeight: '800', color: C.texte, textAlign: 'center', marginBottom: 10 },
    sousTitre: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20, marginBottom: 24, paddingHorizontal: 8 },

    methodesLigne: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    methodeCard: {
      flex: 1, borderRadius: 16, padding: 14,
      borderWidth: 1.5, borderColor: C.bordure, backgroundColor: C.surface,
      alignItems: 'center', position: 'relative',
    },
    methodeCardActif: { borderColor: C.primaire, backgroundColor: C.primaire + '10' },
    methodeIcone: {
      width: 48, height: 48, borderRadius: 24,
      backgroundColor: C.primaire + '18', justifyContent: 'center', alignItems: 'center', marginBottom: 8,
    },
    methodeIconeActif: { backgroundColor: C.primaire },
    methodeNom: { fontSize: 13, fontWeight: '700', color: C.texte, marginBottom: 4, textAlign: 'center' },
    methodeDesc: { fontSize: 11, color: C.texteSecondaire, textAlign: 'center', lineHeight: 15 },
    methodeCoche: { position: 'absolute', top: 8, right: 8 },

    separateur: { height: 1, backgroundColor: C.bordure, marginVertical: 20 },
    infoBox: {
      flexDirection: 'row', backgroundColor: '#FFF8E1',
      borderRadius: 12, padding: 12, marginBottom: 20, gap: 8,
    },
    infoBoxTexte: { flex: 1, fontSize: 12, color: '#795548', lineHeight: 18 },

    verification: { textAlign: 'center', color: C.texteSecondaire, fontSize: 13, marginTop: -16 },
    codeValideZone: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: -16, marginBottom: 8 },
    codeValideTexte: { fontSize: 14, fontWeight: '700', color: C.succes },
    renvoiZone: { alignItems: 'center', marginBottom: 16 },
    renvoiAttente: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center' },
    renvoiOptions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
    renvoiBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20,
      borderWidth: 1.5, borderColor: C.primaire, backgroundColor: C.primaire + '10',
    },
    renvoiBtnTexte: { fontSize: 12, fontWeight: '600', color: C.primaire },
    changerContact: { alignItems: 'center', paddingVertical: 12 },
    changerContactTexte: { fontSize: 13, color: C.texteSecondaire },

    appelConteneur: { alignItems: 'center', paddingTop: 32, paddingHorizontal: 8 },
    appelCercle: {
      width: 120, height: 120, borderRadius: 60, marginBottom: 28, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
    },
    appelCercleGrad: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    appelTitre: { fontSize: 22, fontWeight: '800', color: C.texte, textAlign: 'center', marginBottom: 12 },
    appelDesc: { fontSize: 15, color: C.texteSecondaire, textAlign: 'center', lineHeight: 24, marginBottom: 20 },
    appelNumero: { fontWeight: '800', color: C.primaire },
    appelInfo: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 8,
      backgroundColor: '#FFF8E1', borderWidth: 1, borderColor: '#FFE082',
      borderRadius: 12, padding: 14, width: '100%',
    },
    appelInfoTxt: { flex: 1, fontSize: 12, color: '#795548', lineHeight: 18 },

    forceConteneur: { flexDirection: 'row', alignItems: 'center', marginTop: -12, marginBottom: 20, gap: 6 },
    forceLabel: { fontSize: 12, color: C.texteSecondaire, marginRight: 4 },
    forceBarre: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.bordure },
    forceTexte: { fontSize: 12, color: C.texteSecondaire, marginLeft: 4, width: 40 },
  });
}
