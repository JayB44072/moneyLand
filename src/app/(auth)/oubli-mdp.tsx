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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Couleurs, DegradeVert } from '../../constants/couleurs';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';

const { width } = Dimensions.get('window');
const NB_CHIFFRES = 6;

type Methode = 'sms' | 'vocal' | 'email';
type Phase = 'methode' | 'code' | 'nouveau-mdp';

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

function validerEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function masquerEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  return `${local.slice(0, 2)}***@${domain}`;
}

/* ── Cases OTP ─────────────────────────────────────────── */
interface CasesOTPProps {
  onComplete: (code: string) => void;
}

function CasesOTP({ onComplete }: CasesOTPProps) {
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
  const [email, setEmail] = useState('');
  const [errSaisie, setErrSaisie] = useState('');
  const [chargement, setChargement] = useState(false);
  const [codeValide, setCodeValide] = useState(false);
  const [compte, setCompte] = useState(30);
  const [nouveauMdp, setNouveauMdp] = useState('');
  const [confirmMdp, setConfirmMdp] = useState('');
  const [errMdp, setErrMdp] = useState('');

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [appelEnCours, setAppelEnCours] = useState(false);

  useEffect(() => {
    if (!appelEnCours) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [appelEnCours]);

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

  async function envoyer() {
    if (methode === 'email') {
      if (!validerEmail(email)) { setErrSaisie('Adresse email invalide'); return; }
    } else {
      if (!validerTel(telephone)) { setErrSaisie('Numéro invalide (ex: 6 51 51 51 51)'); return; }
    }
    setErrSaisie('');
    setChargement(true);
    await new Promise(r => setTimeout(r, 1200));
    setChargement(false);

    if (methode === 'vocal') {
      setAppelEnCours(true);
      setTimeout(() => {
        setAppelEnCours(false);
        setPhase('nouveau-mdp');
      }, 8000);
    } else {
      // SMS ou Email → cases OTP
      setPhase('code');
    }
  }

  async function verifierCode(code: string) {
    setChargement(true);
    await new Promise(r => setTimeout(r, 900));
    setChargement(false);
    setCodeValide(true);
    setTimeout(() => setPhase('nouveau-mdp'), 400);
  }

  async function reinitialiserMdp() {
    if (nouveauMdp.length < 6) { setErrMdp('Minimum 6 caractères'); return; }
    if (nouveauMdp !== confirmMdp) { setErrMdp('Les mots de passe ne correspondent pas'); return; }
    setErrMdp('');
    setChargement(true);
    await new Promise(r => setTimeout(r, 1200));
    setChargement(false);
    Alert.alert(
      'Mot de passe modifié !',
      'Votre mot de passe a été réinitialisé avec succès.',
      [{ text: 'Se connecter', onPress: () => router.replace('/(auth)/connexion') }]
    );
  }

  function retour() {
    if (phase === 'code') { setPhase('methode'); return; }
    if (phase === 'nouveau-mdp') { setPhase('methode'); return; }
    router.back();
  }

  const METHODES: { valeur: Methode; icone: string; nom: string; desc: string }[] = [
    { valeur: 'sms',   icone: 'chatbubble-outline', nom: 'SMS',         desc: 'Code à 6 chiffres par message' },
    { valeur: 'vocal', icone: 'call-outline',        nom: 'Appel vocal', desc: 'Vérification par appel automatique' },
    { valeur: 'email', icone: 'mail-outline',        nom: 'Email',       desc: 'Code à 6 chiffres par email' },
  ];

  const titreCode = methode === 'sms' ? 'Code par SMS' : 'Code par email';
  const sousTitreCode = methode === 'sms'
    ? `Un code à 6 chiffres a été envoyé au ${telephone || 'votre numéro'}.`
    : `Un code à 6 chiffres a été envoyé à ${masquerEmail(email) || 'votre email'}.`;

  return (
    <View style={styles.conteneur}>

      {/* ── En-tête vert ── */}
      <LinearGradient colors={DegradeVert} style={styles.entete}>
        <TouchableOpacity style={styles.retour} onPress={retour} disabled={appelEnCours}>
          <Ionicons name="arrow-back" size={24} color={appelEnCours ? 'rgba(255,255,255,0.4)' : '#fff'} />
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

            {/* Carte Email centrée */}
            <TouchableOpacity
              style={[styles.methodeCardEmail, methode === 'email' && styles.methodeCardActif]}
              onPress={() => { setMethode('email'); setErrSaisie(''); }}
              activeOpacity={0.8}
            >
              <View style={[styles.methodeIcone, methode === 'email' && styles.methodeIconeActif]}>
                <Ionicons name="mail-outline" size={24} color={methode === 'email' ? '#fff' : Couleurs.primaire} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.methodeNom, methode === 'email' && { color: Couleurs.primaire }, { textAlign: 'left' }]}>
                  Email
                </Text>
                <Text style={[styles.methodeDesc, { textAlign: 'left' }]}>Code à 6 chiffres par email</Text>
              </View>
              {methode === 'email' && (
                <Ionicons name="checkmark-circle" size={20} color={Couleurs.primaire} />
              )}
            </TouchableOpacity>

            <View style={styles.separateur} />

            {/* Champ selon méthode */}
            {methode === 'email' ? (
              <ChampSaisie
                label="Adresse email enregistrée"
                icone="mail-outline"
                value={email}
                onChangeText={v => { setEmail(v); setErrSaisie(''); }}
                keyboardType="email-address"
                autoCapitalize="none"
                erreur={errSaisie}
                placeholder="exemple@email.com"
              />
            ) : (
              <ChampSaisie
                label="Numéro de téléphone enregistré"
                icone="call-outline"
                value={telephone}
                onChangeText={v => { setTelephone(formaterTelephone(v)); setErrSaisie(''); }}
                keyboardType="phone-pad"
                erreur={errSaisie}
                placeholder="6 XX XX XX XX"
              />
            )}

            {/* Info vocal */}
            {methode === 'vocal' && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={18} color="#FF6F00" style={{ marginTop: 1 }} />
                <Text style={styles.infoBoxTexte}>
                  Le système appellera votre numéro automatiquement. L'appel raccroche seul une fois votre identité vérifiée.
                </Text>
              </View>
            )}

            {/* Info email */}
            {methode === 'email' && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={18} color="#1565C0" style={{ marginTop: 1 }} />
                <Text style={[styles.infoBoxTexte, { color: '#1565C0' }]}>
                  Un code à 6 chiffres valable 10 minutes sera envoyé à votre adresse email.
                </Text>
              </View>
            )}

            {/* Appel en cours */}
            {appelEnCours && (
              <View style={styles.appelConteneur}>
                <Animated.View style={[styles.appelPulse, { transform: [{ scale: pulseAnim }] }]} />
                <View style={styles.appelCercle}>
                  <Ionicons name="call" size={32} color="#fff" />
                </View>
                <Text style={styles.appelTexte}>Appel en cours…</Text>
                <Text style={styles.appelSousTitre}>Votre identité est en cours de vérification</Text>
              </View>
            )}

            {!appelEnCours && (
              <BoutonPrincipal
                titre={
                  methode === 'sms' ? 'Envoyer le code SMS'
                  : methode === 'vocal' ? "Lancer l'appel vocal"
                  : "Envoyer le code par email"
                }
                onPress={envoyer}
                chargement={chargement}
                desactive={methode === 'email' ? !email : !telephone}
              />
            )}
          </View>
        )}

        {/* ══════════════ PHASE 2 — Saisie du code OTP ══════════════ */}
        {phase === 'code' && (
          <View>
            <View style={styles.iconeZone}>
              <View style={styles.iconeCercle}>
                <Ionicons
                  name={methode === 'email' ? 'mail-open-outline' : 'chatbubble-ellipses-outline'}
                  size={40}
                  color={Couleurs.primaire}
                />
              </View>
            </View>

            <Text style={styles.titre}>{titreCode}</Text>
            <Text style={styles.sousTitre}>{sousTitreCode}{'\n'}Saisissez le code ci-dessous.</Text>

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
                  <TouchableOpacity style={styles.renvoiBtn} onPress={() => { setPhase('methode'); setMethode('email'); }}>
                    <Ionicons name="mail-outline" size={15} color={Couleurs.primaire} />
                    <Text style={styles.renvoiBtnTexte}>Par email</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.renvoiBtn} onPress={() => { setPhase('methode'); setMethode('vocal'); }}>
                    <Ionicons name="call-outline" size={15} color={Couleurs.primaire} />
                    <Text style={styles.renvoiBtnTexte}>Appel vocal</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity style={styles.changerContact} onPress={() => setPhase('methode')}>
              <Text style={styles.changerContactTexte}>
                {methode === 'email' ? 'Modifier l\'adresse email' : 'Modifier le numéro de téléphone'}
              </Text>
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

  // Appel en cours
  appelConteneur: { alignItems: 'center', paddingVertical: 28, marginBottom: 20 },
  appelPulse: {
    position: 'absolute',
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(26,107,47,0.15)',
  },
  appelCercle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Couleurs.primaire,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
  },
  appelTexte: { fontSize: 18, fontWeight: '700', color: Couleurs.primaire, marginBottom: 4 },
  appelSousTitre: { fontSize: 13, color: '#888888' },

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

  // Force mot de passe
  forceConteneur: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: -12, marginBottom: 20, gap: 6,
  },
  forceLabel: { fontSize: 12, color: '#666666', marginRight: 4 },
  forceBarre: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0' },
  forceTexte: { fontSize: 12, color: '#666666', marginLeft: 4, width: 40 },
});
