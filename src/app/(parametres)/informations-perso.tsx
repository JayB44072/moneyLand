import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform, StatusBar, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { pinDefini, verifierPIN, stockerPIN, obtenirPIN, obtenirMotDePasse } from '../../services/serviceSecurite';
import { PART_SOCIALE_MEMBRE_COMPLETE } from '../../constants/organisation';

export default function EcranInformationsPerso() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const { utilisateur } = useAuth();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [aPIN, setAPIN] = useState<boolean | null>(null);
  const [pinSaisi, setPinSaisi] = useState('');
  const [deverrouille, setDeverrouille] = useState(false);
  const [pinValeur, setPinValeur] = useState('');
  const [mdpValeur, setMdpValeur] = useState('');
  const [voirPin, setVoirPin] = useState(false);
  const [voirMdp, setVoirMdp] = useState(false);

  useEffect(() => { pinDefini().then(setAPIN); }, []);

  async function valider() {
    if (pinSaisi.length !== 4) return;
    if (aPIN) {
      const ok = await verifierPIN(pinSaisi);
      if (!ok) { Alert.alert('PIN incorrect', 'Le code PIN saisi est invalide.'); setPinSaisi(''); return; }
    } else {
      await stockerPIN(pinSaisi);
    }
    const [pin, mdp] = await Promise.all([
      obtenirPIN(),
      utilisateur ? obtenirMotDePasse(utilisateur.telephone) : Promise.resolve(null),
    ]);
    setPinValeur(pin ?? pinSaisi);
    setMdpValeur(mdp ?? '');
    setDeverrouille(true);
  }

  function Ligne({ icone, label, valeur, sensible, visible, onToggle }: {
    icone: string; label: string; valeur: string;
    sensible?: boolean; visible?: boolean; onToggle?: () => void;
  }) {
    return (
      <View style={s.ligne}>
        <View style={s.ligneIcone}>
          <Ionicons name={icone as any} size={18} color={C.primaire} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.ligneLabel}>{label}</Text>
          <Text style={s.ligneValeur}>
            {sensible && !visible ? '••••••••' : (valeur || 'Non renseigné')}
          </Text>
        </View>
        {sensible && (
          <TouchableOpacity onPress={onToggle} hitSlop={10}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.texteSecondaire} />
          </TouchableOpacity>
        )}
        <Ionicons name="lock-closed" size={13} color={C.texteFaible} style={{ marginLeft: 8 }} />
      </View>
    );
  }

  if (!deverrouille) {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.headerTitre}>Informations personnelles</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={s.gate}>
          <View style={s.gateIcone}>
            <Ionicons name="lock-closed-outline" size={40} color={C.primaire} />
          </View>
          <Text style={s.gateTitre}>{aPIN ? 'Entrez votre code PIN' : 'Définissez un code PIN'}</Text>
          <Text style={s.gateSous}>
            {aPIN
              ? 'Vos informations personnelles sont protégées par votre code PIN à 4 chiffres.'
              : "Créez un code PIN à 4 chiffres pour protéger l'accès à vos informations personnelles."}
          </Text>

          <TextInput
            style={s.gateInput}
            value={pinSaisi}
            onChangeText={v => setPinSaisi(v.replace(/\D/g, '').slice(0, 4))}
            keyboardType="numeric"
            maxLength={4}
            placeholder="––––"
            placeholderTextColor={C.texteFaible}
            autoFocus
            textAlign="center"
          />

          <TouchableOpacity
            style={[s.gateBtn, pinSaisi.length !== 4 && { opacity: 0.5 }]}
            onPress={valider}
            disabled={pinSaisi.length !== 4}
          >
            <Text style={s.gateBtnTxt}>{aPIN ? 'Déverrouiller' : 'Définir et continuer'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Informations personnelles</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={s.avatarSection}>
          <View style={s.avatarBox}>
            <Text style={s.avatarTxt}>
              {`${utilisateur?.prenom?.[0] ?? ''}${utilisateur?.nom?.[0] ?? ''}`.toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={s.avatarNom}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
          <Text style={s.avatarMembre}>{utilisateur?.numeroSocietaire}</Text>

          {/* Usager tant que la part sociale n'est pas complétée à 14 000 FCFA. */}
          <View style={[s.qualiteBadge, utilisateur?.qualite === 'membre' && s.qualiteBadgeMembre]}>
            <Ionicons
              name={utilisateur?.qualite === 'membre' ? 'ribbon' : 'person-outline'}
              size={12}
              color={utilisateur?.qualite === 'membre' ? '#a16207' : C.texteSecondaire}
            />
            <Text style={[s.qualiteTxt, utilisateur?.qualite === 'membre' && s.qualiteTxtMembre]}>
              {utilisateur?.qualite === 'membre' ? 'Membre' : 'Usager'}
            </Text>
          </View>
          {utilisateur?.qualite !== 'membre' && (
            <Text style={s.qualiteAide}>
              Complétez votre part sociale à {PART_SOCIALE_MEMBRE_COMPLETE.toLocaleString('fr-FR')} FCFA
              pour devenir membre
            </Text>
          )}
        </View>

        <View style={s.infoNote}>
          <Ionicons name="shield-checkmark-outline" size={16} color={C.primaire} />
          <Text style={s.infoNoteTxt}>Ces informations sont en lecture seule et ne peuvent pas être modifiées ici.</Text>
        </View>

        <View style={s.carte}>
          <Ligne icone="person-outline"      label="Prénom"              valeur={utilisateur?.prenom ?? ''} />
          <View style={s.sep} />
          <Ligne icone="person-outline"      label="Nom"                 valeur={utilisateur?.nom ?? ''} />
          <View style={s.sep} />
          <Ligne icone="call-outline"        label="Numéro de téléphone" valeur={utilisateur?.telephone ?? ''} />
          <View style={s.sep} />
          <Ligne icone="location-outline"    label="Localisation"        valeur={utilisateur?.localisation ?? ''} />
          <View style={s.sep} />
          <Ligne icone="finger-print-outline" label="N° identifiant unique" valeur={utilisateur?.niu ?? '—'} />
          <View style={s.sep} />
          <Ligne icone="keypad-outline"      label="Code PIN"            valeur={pinValeur} sensible visible={voirPin} onToggle={() => setVoirPin(v => !v)} />
          <View style={s.sep} />
          <Ligne icone="lock-closed-outline" label="Mot de passe"        valeur={mdpValeur} sensible visible={voirMdp} onToggle={() => setVoirMdp(v => !v)} />
        </View>
      </ScrollView>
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

    gate: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    gateIcone: {
      width: 80, height: 80, borderRadius: 40, backgroundColor: C.primaire + '18',
      justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    },
    gateTitre: { fontSize: 20, fontWeight: '900', color: C.texte, marginBottom: 8 },
    gateSous: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20, marginBottom: 28 },
    gateInput: {
      width: 160, fontSize: 28, fontWeight: '800', letterSpacing: 12, color: C.texte,
      backgroundColor: C.surface, borderRadius: 14, paddingVertical: 12,
      borderWidth: 1.5, borderColor: C.bordure, marginBottom: 24,
    },
    gateBtn: {
      backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 15, paddingHorizontal: 40,
      alignItems: 'center',
    },
    gateBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },

    avatarSection: { alignItems: 'center', marginBottom: 20 },
    avatarBox: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center', marginBottom: 10,
    },
    avatarTxt: { color: '#fff', fontSize: 28, fontWeight: '800' },
    avatarNom: { fontSize: 18, fontWeight: '800', color: C.texte },
    avatarMembre: { fontSize: 13, color: C.texteSecondaire, marginTop: 2 },
    qualiteBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8,
      paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100,
      backgroundColor: C.surface2, borderWidth: 1, borderColor: C.bordure,
    },
    qualiteBadgeMembre: { backgroundColor: '#fef9c3', borderColor: '#fde047' },
    qualiteTxt: { fontSize: 12, fontWeight: '700', color: C.texteSecondaire },
    qualiteTxtMembre: { color: '#a16207' },
    qualiteAide: {
      fontSize: 11, color: C.texteFaible, marginTop: 6,
      textAlign: 'center', paddingHorizontal: 24, lineHeight: 16,
    },

    infoNote: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: C.primaire + '10', borderRadius: 12, padding: 12, marginBottom: 16,
    },
    infoNoteTxt: { flex: 1, fontSize: 12, color: C.primaire, lineHeight: 17 },

    carte: {
      backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    ligne: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    ligneIcone: {
      width: 38, height: 38, borderRadius: 10, backgroundColor: C.primaire + '18',
      justifyContent: 'center', alignItems: 'center',
    },
    ligneLabel: { fontSize: 12, color: C.texteSecondaire, marginBottom: 3 },
    ligneValeur: { fontSize: 15, fontWeight: '700', color: C.texte },
    sep: { height: 1, backgroundColor: C.bordure, marginLeft: 66 },
  });
}
