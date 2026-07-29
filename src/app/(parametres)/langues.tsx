import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import type { Langue } from '../../i18n/traductions';

const LANGUES: { code: Langue; label: string; drapeau: string }[] = [
  { code: 'fr', label: 'Français', drapeau: '🇫🇷' },
  { code: 'en', label: 'English',  drapeau: '🇬🇧' },
];

export default function EcranLangues() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { C } = useTheme();
  const { langue, definirLangue, t } = useLangue();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  return (
    <View style={[s.conteneur, { backgroundColor: C.fond, paddingTop: topPad }]}>
      <View style={[s.header, { backgroundColor: C.entete, borderBottomColor: C.bordure }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={[s.headerTitre, { color: C.texte }]}>{t('langues.titre')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>
        <View style={s.iconSection}>
          <View style={[s.bigIcon, { backgroundColor: C.primaire + '22' }]}>
            <Ionicons name="globe-outline" size={34} color={C.primaire} />
          </View>
          <Text style={[s.iconDesc, { color: C.texteSecondaire }]}>{t('langues.desc')}</Text>
        </View>

        <View style={[s.section, { backgroundColor: C.surface, borderColor: C.bordure }]}>
          {LANGUES.map((l, i) => {
            const actif = langue === l.code;
            return (
              <React.Fragment key={l.code}>
                {i > 0 && <View style={[s.sep, { backgroundColor: C.bordure }]} />}
                <TouchableOpacity style={s.row} onPress={() => definirLangue(l.code)} activeOpacity={0.7}>
                  <Text style={s.drapeau}>{l.drapeau}</Text>
                  <Text style={[s.rowLabel, { color: C.texte }]}>{l.label}</Text>
                  {actif
                    ? <Ionicons name="radio-button-on" size={22} color={C.primaire} />
                    : <Ionicons name="radio-button-off" size={22} color={C.texteFaible} />}
                </TouchableOpacity>
              </React.Fragment>
            );
          })}
        </View>

        <View style={[s.note, { backgroundColor: C.primaire + '18' }]}>
          <Ionicons name="checkmark-circle-outline" size={16} color={C.primaire} />
          <Text style={[s.noteTxt, { color: C.primaire }]}>{t('langues.enregistree')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
  },
  headerTitre: { fontSize: 18, fontWeight: '800' },
  scrollContenu: { padding: 20, paddingBottom: 60 },
  iconSection: { alignItems: 'center', marginBottom: 28 },
  bigIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  iconDesc: { fontSize: 13, textAlign: 'center' },
  section: { borderRadius: 16, marginBottom: 20, overflow: 'hidden', borderWidth: 1 },
  sep: { height: 1, marginHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 16 },
  drapeau: { fontSize: 22 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 12 },
  noteTxt: { fontSize: 12, fontWeight: '600' },
});
