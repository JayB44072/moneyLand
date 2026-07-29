import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch,
  Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLE = '@ml_notifs_prefs';

type Prefs = Record<string, boolean>;

export default function EcranNotifsPrefs() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [prefs, setPrefs] = useState<Prefs>({ push: true, transacs: true, offres: false, maj: true, rappels: true });

  const NOTIFS = [
    { id: 'push',     icone: 'notifications-outline', label: 'Notifications push',   sous: 'Recevoir des notifications push',     couleur: C.primaire },
    { id: 'transacs', icone: 'cash-outline',           label: 'Transactions',         sous: 'Alertes sur vos transactions',        couleur: '#1565C0' },
    { id: 'offres',   icone: 'gift-outline',           label: 'Offres et promotions', sous: 'Recevoir les offres spéciales',       couleur: '#E65100' },
    { id: 'maj',      icone: 'refresh-outline',        label: 'Mises à jour',         sous: "Nouveautés de l'application",         couleur: '#6A1B9A' },
    { id: 'rappels',  icone: 'alarm-outline',          label: 'Rappels',              sous: 'Rappels de paiement et échéances',    couleur: '#F57F17' },
  ] as const;

  useEffect(() => {
    AsyncStorage.getItem(CLE).then(v => { if (v) setPrefs(JSON.parse(v)); });
  }, []);

  async function toggle(id: string, val: boolean) {
    const next = { ...prefs, [id]: val };
    setPrefs(next);
    await AsyncStorage.setItem(CLE, JSON.stringify(next));
  }

  async function enregistrer() {
    await AsyncStorage.setItem(CLE, JSON.stringify(prefs));
    router.back();
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Notifications</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        <View style={s.iconSection}>
          <View style={s.bigIcon}>
            <Ionicons name="notifications-outline" size={34} color={C.primaire} />
          </View>
          <Text style={s.iconDesc}>Choisissez les notifications que{'\n'}vous souhaitez recevoir.</Text>
        </View>

        <View style={s.section}>
          {NOTIFS.map((n, i) => (
            <React.Fragment key={n.id}>
              {i > 0 && <View style={s.sep} />}
              <View style={s.row}>
                <View style={[s.iconBox, { backgroundColor: n.couleur + '18' }]}>
                  <Ionicons name={n.icone as any} size={20} color={n.couleur} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowLabel}>{n.label}</Text>
                  <Text style={s.rowSous}>{n.sous}</Text>
                </View>
                <Switch
                  value={!!prefs[n.id]}
                  onValueChange={v => toggle(n.id, v)}
                  trackColor={{ false: C.bordure, true: C.primaire + '60' }}
                  thumbColor={prefs[n.id] ? C.primaire : '#fff'}
                />
              </View>
            </React.Fragment>
          ))}
        </View>

        <TouchableOpacity style={s.btn} onPress={enregistrer}>
          <Text style={s.btnTxt}>Enregistrer les préférences</Text>
        </TouchableOpacity>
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
      backgroundColor: C.surface, borderRadius: 16, marginBottom: 24, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    sep: { height: 1, backgroundColor: C.bordure, marginLeft: 60 },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    rowLabel: { fontSize: 14, fontWeight: '600', color: C.texte },
    rowSous: { fontSize: 11, color: C.texteSecondaire, marginTop: 2 },

    btn: { backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
    btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
  });
}
