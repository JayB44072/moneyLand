import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch,
  Platform, StatusBar, Alert, Modal, TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  pinDefini, biometrieDisponible, getBiometrieActivee,
  obtenirTypesBiometrie,
} from '../../services/serviceSecurite';
import AsyncStorage from '@react-native-async-storage/async-storage';

function Row({ icone, label, sous, onPress, couleur }: {
  icone: string; label: string; sous?: string; onPress: () => void; couleur?: string;
}) {
  const { C } = useTheme();
  const c = couleur ?? C.primaire;
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 }}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={{ width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: c + '18' }}>
        <Ionicons name={icone as any} size={19} color={c} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: C.texte }}>{label}</Text>
        {!!sous && <Text style={{ fontSize: 11, color: C.texteSecondaire, marginTop: 2 }}>{sous}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={16} color={C.bordure} />
    </TouchableOpacity>
  );
}

const CLE_2FA = '@ml_2fa_actif';
const CLE_2FA_CONFIG = '@ml_2fa_config';
const CLE_ALERTES = '@ml_alertes_actif';

type Config2FA = { methode: 'SMS' | 'Email'; contact: string };

export default function EcranSecurite() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const { utilisateur, biometrieActivee } = useAuth();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [aPIN, setAPIN] = useState(false);
  const [typeBio, setTypeBio] = useState('Biométrie');
  const [deuxFacteurs, setDeuxFacteurs] = useState(false);
  const [config2FA, setConfig2FA] = useState<Config2FA | null>(null);
  const [alertesConnexion, setAlertesConnexion] = useState(true);

  const [modal2FA, setModal2FA] = useState(false);
  const [methode2FA, setMethode2FA] = useState<'SMS' | 'Email'>('SMS');
  const [contact2FA, setContact2FA] = useState('');

  useEffect(() => {
    pinDefini().then(setAPIN);
    obtenirTypesBiometrie().then(setTypeBio);
    AsyncStorage.getItem(CLE_2FA).then(v => { if (v !== null) setDeuxFacteurs(v === 'true'); });
    AsyncStorage.getItem(CLE_2FA_CONFIG).then(v => { if (v) setConfig2FA(JSON.parse(v)); });
    AsyncStorage.getItem(CLE_ALERTES).then(v => { if (v !== null) setAlertesConnexion(v === 'true'); });
  }, []);

  function basculer2FA(v: boolean) {
    if (v) {
      setMethode2FA('SMS');
      setContact2FA(utilisateur?.telephone ?? '');
      setModal2FA(true);
    } else {
      setDeuxFacteurs(false);
      setConfig2FA(null);
      AsyncStorage.setItem(CLE_2FA, 'false');
      AsyncStorage.removeItem(CLE_2FA_CONFIG);
    }
  }

  async function confirmer2FA() {
    const contact = contact2FA.trim();
    if (!contact) {
      Alert.alert('Information requise', methode2FA === 'SMS' ? 'Entrez le numéro qui recevra le code.' : "Entrez l'adresse email qui recevra le code.");
      return;
    }
    if (methode2FA === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      Alert.alert('Email invalide', 'Veuillez saisir une adresse email valide.');
      return;
    }
    const cfg: Config2FA = { methode: methode2FA, contact };
    await AsyncStorage.setItem(CLE_2FA_CONFIG, JSON.stringify(cfg));
    await AsyncStorage.setItem(CLE_2FA, 'true');
    setConfig2FA(cfg);
    setDeuxFacteurs(true);
    setModal2FA(false);
    Alert.alert('Activée', `La vérification en deux étapes est activée. Les codes seront envoyés par ${methode2FA} à ${contact}.`);
  }

  const derniereModifMdp = utilisateur?.id
    ? new Date(parseInt(utilisateur.id.split('-')[1] || '0') || Date.now())
        .toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Sécurité et authentification</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        <View style={s.iconSection}>
          <View style={s.bigIcon}>
            <Ionicons name="shield-checkmark-outline" size={34} color={C.primaire} />
          </View>
          <Text style={s.iconDesc}>Gérez vos paramètres de sécurité{'\n'}et méthodes d'authentification.</Text>
        </View>

        <Text style={s.titreSec}>AUTHENTIFICATION</Text>
        <View style={s.section}>
          <Row
            icone="lock-closed-outline" couleur="#D32F2F"
            label="Mot de passe"
            sous={`Dernière modification : ${derniereModifMdp}`}
            onPress={() => router.push('/changer-mdp')}
          />
          <View style={s.sep} />
          <Row
            icone="keypad-outline"
            label="Code PIN"
            sous={aPIN ? 'Défini' : 'Non défini'}
            onPress={() => router.push('/definir-pin')}
          />
          <View style={s.sep} />
          <Row
            icone="finger-print-outline" couleur="#2E7D32"
            label="Connexion biométrique"
            sous={biometrieActivee ? 'Activée' : 'Désactivée'}
            onPress={() => router.push('/config-biometrie')}
          />
        </View>

        <Text style={s.titreSec}>SÉCURITÉ DU COMPTE</Text>
        <View style={s.section}>
          <View style={s.rowSwitch}>
            <View style={[s.iconBox, { backgroundColor: '#1565C018' }]}>
              <Ionicons name="shield-outline" size={19} color="#1565C0" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowLabel}>Vérification en deux étapes</Text>
              <Text style={s.rowSous}>
                {deuxFacteurs && config2FA
                  ? `Activée · ${config2FA.methode} → ${config2FA.contact}`
                  : deuxFacteurs ? 'Activée' : 'Désactivée'}
              </Text>
            </View>
            <Switch
              value={deuxFacteurs}
              onValueChange={basculer2FA}
              trackColor={{ false: C.bordure, true: C.primaire + '60' }}
              thumbColor={deuxFacteurs ? C.primaire : '#fff'}
            />
          </View>
          <View style={s.sep} />
          <View style={s.rowSwitch}>
            <View style={[s.iconBox, { backgroundColor: C.primaire + '18' }]}>
              <Ionicons name="notifications-outline" size={19} color={C.primaire} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowLabel}>Alertes de connexion</Text>
              <Text style={s.rowSous}>{alertesConnexion ? 'Activées' : 'Désactivées'}</Text>
            </View>
            <Switch
              value={alertesConnexion}
              onValueChange={v => {
                setAlertesConnexion(v);
                AsyncStorage.setItem(CLE_ALERTES, String(v));
              }}
              trackColor={{ false: C.bordure, true: C.primaire + '60' }}
              thumbColor={alertesConnexion ? C.primaire : '#fff'}
            />
          </View>
        </View>

        <Text style={s.titreSec}>SESSIONS</Text>
        <View style={s.section}>
          <Row
            icone="phone-portrait-outline"
            label="Sessions actives"
            sous="1 session active sur cet appareil"
            onPress={() => Alert.alert('Sessions', 'Cet appareil est la seule session active.')}
          />
        </View>
      </ScrollView>

      <Modal visible={modal2FA} transparent animationType="slide" onRequestClose={() => setModal2FA(false)}>
        <View style={s.modalFond}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setModal2FA(false)} />
          <View style={s.modalCarte}>
            <View style={s.modalPoignee} />
            <Text style={s.modalTitre}>Vérification en deux étapes</Text>
            <Text style={s.modalSous}>Choisissez comment recevoir votre code de vérification à chaque connexion.</Text>

            <View style={s.methodeRow}>
              {(['SMS', 'Email'] as const).map(m => {
                const actif = methode2FA === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[s.methodeBtn, actif && s.methodeBtnActif]}
                    onPress={() => {
                      setMethode2FA(m);
                      setContact2FA(m === 'SMS' ? (utilisateur?.telephone ?? '') : (utilisateur?.email ?? ''));
                    }}
                  >
                    <Ionicons name={m === 'SMS' ? 'chatbubble-outline' : 'mail-outline'} size={18} color={actif ? '#fff' : C.primaire} />
                    <Text style={[s.methodeTxt, actif && { color: '#fff' }]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={s.champLabel}>{methode2FA === 'SMS' ? 'Numéro de téléphone' : 'Adresse email'}</Text>
            <TextInput
              style={s.champInput}
              value={contact2FA}
              onChangeText={setContact2FA}
              keyboardType={methode2FA === 'SMS' ? 'phone-pad' : 'email-address'}
              autoCapitalize="none"
              placeholder={methode2FA === 'SMS' ? '6 XX XX XX XX' : 'exemple@email.com'}
              placeholderTextColor={C.texteFaible}
            />

            <TouchableOpacity style={s.modalBtn} onPress={confirmer2FA}>
              <Text style={s.modalBtnTxt}>Activer la vérification</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.modalAnnuler} onPress={() => setModal2FA(false)}>
              <Text style={s.modalAnnulerTxt}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 14,
      backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    scrollContenu: { padding: 20, paddingBottom: 60 },

    iconSection: { alignItems: 'center', marginBottom: 28 },
    bigIcon: {
      width: 72, height: 72, borderRadius: 36,
      backgroundColor: C.primaire + '18', justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    iconDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20 },

    titreSec: { fontSize: 11, fontWeight: '700', color: C.texteFaible, letterSpacing: 0.8, marginBottom: 6, marginLeft: 4 },
    section: {
      backgroundColor: C.surface, borderRadius: 16, marginBottom: 20, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    sep: { height: 1, backgroundColor: C.bordure, marginLeft: 60 },
    rowSwitch: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
    iconBox: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    rowLabel: { fontSize: 14, fontWeight: '600', color: C.texte },
    rowSous: { fontSize: 11, color: C.texteSecondaire, marginTop: 2 },

    modalFond: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalCarte: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
    modalPoignee: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.bordure, alignSelf: 'center', marginBottom: 16 },
    modalTitre: { fontSize: 18, fontWeight: '800', color: C.texte, marginBottom: 6 },
    modalSous: { fontSize: 13, color: C.texteSecondaire, lineHeight: 19, marginBottom: 20 },
    methodeRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    methodeBtn: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      borderWidth: 1.5, borderColor: C.primaire, borderRadius: 12, paddingVertical: 12,
    },
    methodeBtnActif: { backgroundColor: C.primaire },
    methodeTxt: { fontSize: 14, fontWeight: '700', color: C.primaire },
    champLabel: { fontSize: 12, fontWeight: '600', color: C.texteSecondaire, marginBottom: 8 },
    champInput: {
      backgroundColor: C.fond, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13,
      fontSize: 15, color: C.texte, borderWidth: 1.5, borderColor: C.bordure, marginBottom: 20,
    },
    modalBtn: { backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
    modalBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },
    modalAnnuler: { alignItems: 'center', paddingVertical: 14 },
    modalAnnulerTxt: { fontSize: 14, fontWeight: '600', color: C.texteSecondaire },
  });
}
