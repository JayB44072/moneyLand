import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch,
  Platform, StatusBar, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { testerBiometrie, obtenirTypesBiometrie, typesBiometrieSupportes } from '../../services/serviceSecurite';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLE_CONNEXION_RAPIDE = '@ml_connexion_rapide';

export default function EcranConfigBiometrie() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const { biometrieActivee, biometrieDispo, toggleBiometrie } = useAuth();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [typeBio, setTypeBio] = useState('Biométrie');
  const [capacites, setCapacites] = useState({ empreinte: false, faciale: false });
  const [connexionRapide, setConnexionRapide] = useState(true);

  useEffect(() => {
    obtenirTypesBiometrie().then(setTypeBio);
    typesBiometrieSupportes().then(setCapacites);
    AsyncStorage.getItem(CLE_CONNEXION_RAPIDE).then(v => { if (v !== null) setConnexionRapide(v === 'true'); });
  }, []);

  async function gererBiometrie(activer: boolean, disponible: boolean, libelle: string) {
    if (activer && !disponible) {
      Alert.alert('Non disponible', `${libelle} n'est pas configurée sur cet appareil.`);
      return;
    }
    if (activer) {
      const ok = await testerBiometrie().catch(() => false);
      if (!ok) { Alert.alert('Échec', 'Vérification biométrique annulée.'); return; }
    }
    await toggleBiometrie(activer);
  }

  function RowSwitch({ icone, label, sous, valeur, onChange, couleur }: {
    icone: string; label: string; sous?: string; valeur: boolean; onChange: (v: boolean) => void; couleur?: string;
  }) {
    const c = couleur ?? C.primaire;
    return (
      <View style={s.rowSwitch}>
        <View style={[s.iconBox, { backgroundColor: c + '18' }]}>
          <Ionicons name={icone as any} size={20} color={c} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.rowLabel}>{label}</Text>
          {!!sous && <Text style={s.rowSous}>{sous}</Text>}
        </View>
        <Switch
          value={valeur}
          onValueChange={onChange}
          trackColor={{ false: C.bordure, true: C.primaire + '60' }}
          thumbColor={valeur ? C.primaire : '#fff'}
        />
      </View>
    );
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Connexion biométrique</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        <View style={s.iconSection}>
          <View style={s.bigIcon}>
            <Ionicons name="finger-print-outline" size={34} color={C.primaire} />
          </View>
          <Text style={s.iconDesc}>
            Utilisez votre empreinte digitale ou{'\n'}reconnaissance faciale pour vous connecter.
          </Text>
        </View>

        <View style={s.section}>
          <RowSwitch
            icone="finger-print-outline"
            label="Empreinte digitale"
            sous={!capacites.empreinte ? 'Non disponible sur cet appareil' : (biometrieActivee ? 'Activée' : 'Désactivée')}
            valeur={biometrieActivee && biometrieDispo && capacites.empreinte}
            onChange={v => gererBiometrie(v, capacites.empreinte, 'Empreinte digitale')}
            couleur="#2E7D32"
          />
          <View style={s.sep} />
          <RowSwitch
            icone="scan-circle-outline"
            label="Reconnaissance faciale"
            sous={!capacites.faciale ? 'Non disponible sur cet appareil' : (biometrieActivee ? 'Activée' : 'Désactivée')}
            valeur={biometrieActivee && biometrieDispo && capacites.faciale}
            onChange={v => gererBiometrie(v, capacites.faciale, 'Reconnaissance faciale')}
            couleur="#1565C0"
          />
          <View style={s.sep} />
          <RowSwitch
            icone="flash-outline"
            label="Connexion rapide"
            sous="Se connecter automatiquement"
            valeur={connexionRapide}
            onChange={v => { setConnexionRapide(v); AsyncStorage.setItem(CLE_CONNEXION_RAPIDE, String(v)); }}
            couleur="#F57F17"
          />
        </View>

        <View style={s.infoBox}>
          <Ionicons name="shield-checkmark-outline" size={16} color={C.primaire} />
          <Text style={s.infoTxt}>
            Vos données biométriques sont stockées{'\n'}sécurisément sur votre appareil.
          </Text>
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
    scrollContenu: { padding: 20, paddingBottom: 60 },

    iconSection: { alignItems: 'center', marginBottom: 28 },
    bigIcon: {
      width: 72, height: 72, borderRadius: 36,
      backgroundColor: C.primaire + '18', justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    iconDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20 },

    section: {
      backgroundColor: C.surface, borderRadius: 16, marginBottom: 20, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    sep: { height: 1, backgroundColor: C.bordure, marginLeft: 60 },
    rowSwitch: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    rowLabel: { fontSize: 14, fontWeight: '600', color: C.texte },
    rowSous: { fontSize: 11, color: C.texteSecondaire, marginTop: 2 },

    infoBox: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      backgroundColor: C.primaire + '18', borderRadius: 14, padding: 14,
    },
    infoTxt: { flex: 1, fontSize: 12, color: C.primaire, lineHeight: 18 },
  });
}
