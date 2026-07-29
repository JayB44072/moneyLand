import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, ModeTheme, PaletteTheme, SchemaResolu } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';

/* Mini-aperçu de l'application dans une palette donnée */
function Apercu({ C }: { C: PaletteTheme }) {
  return (
    <View style={[a.cadre, { backgroundColor: C.fond, borderColor: C.bordure }]}>
      {/* En-tête */}
      <View style={[a.entete, { backgroundColor: C.primaire }]}>
        <View style={a.enteteLigne}>
          <View style={[a.pastille, { backgroundColor: 'rgba(255,255,255,0.35)' }]} />
          <View style={[a.barre, { width: 70, backgroundColor: 'rgba(255,255,255,0.7)' }]} />
        </View>
        <View style={[a.barre, { width: 110, height: 14, marginTop: 8, backgroundColor: '#fff' }]} />
        <View style={[a.barre, { width: 60, marginTop: 6, backgroundColor: 'rgba(255,255,255,0.6)' }]} />
      </View>
      {/* Contenu */}
      <View style={{ padding: 10, gap: 8 }}>
        <View style={[a.carte, { backgroundColor: C.surface, borderColor: C.bordure }]}>
          <View style={[a.rond, { backgroundColor: C.primaire + '22' }]} />
          <View style={{ flex: 1, gap: 5 }}>
            <View style={[a.barre, { width: '60%', backgroundColor: C.texte }]} />
            <View style={[a.barre, { width: '40%', backgroundColor: C.texteFaible }]} />
          </View>
          <View style={[a.barre, { width: 34, backgroundColor: C.primaire }]} />
        </View>
        <View style={[a.carte, { backgroundColor: C.surface, borderColor: C.bordure }]}>
          <View style={[a.rond, { backgroundColor: C.accent + '22' }]} />
          <View style={{ flex: 1, gap: 5 }}>
            <View style={[a.barre, { width: '55%', backgroundColor: C.texte }]} />
            <View style={[a.barre, { width: '35%', backgroundColor: C.texteFaible }]} />
          </View>
        </View>
        <View style={[a.bouton, { backgroundColor: C.primaire }]}>
          <View style={[a.barre, { width: 60, backgroundColor: '#fff' }]} />
        </View>
      </View>
    </View>
  );
}

const a = StyleSheet.create({
  cadre: { flex: 1, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  entete: { padding: 12, paddingBottom: 16 },
  enteteLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pastille: { width: 20, height: 20, borderRadius: 10 },
  barre: { height: 8, borderRadius: 4 },
  carte: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, padding: 10 },
  rond: { width: 28, height: 28, borderRadius: 14 },
  bouton: { height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
});

export default function EcranPrefsAppli() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mode, definirMode, C, paletteDe } = useTheme();
  const { t } = useLangue();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const OPTIONS: { id: ModeTheme; label: string; sous: string; icone: string; apercu: SchemaResolu }[] = [
    { id: 'clair',   label: t('theme.clair'),   sous: t('theme.clair.sous'),   icone: 'sunny-outline',            apercu: 'clair' },
    { id: 'sombre',  label: t('theme.sombre'),  sous: t('theme.sombre.sous'),  icone: 'moon-outline',            apercu: 'sombre' },
    { id: 'systeme', label: t('theme.systeme'), sous: t('theme.systeme.sous'), icone: 'phone-portrait-outline', apercu: paletteDe('clair').schema },
  ];

  // Palette de l'aperçu = celle du mode sélectionné (résolu)
  const apercuPalette = mode === 'sombre' ? paletteDe('sombre')
    : mode === 'clair' ? paletteDe('clair')
    : C;

  return (
    <View style={[s.conteneur, { backgroundColor: C.fond, paddingTop: topPad }]}>
      <View style={[s.header, { backgroundColor: C.entete, borderBottomColor: C.bordure }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={[s.headerTitre, { color: C.texte }]}>{t('prefs.titre')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        {/* Apparence */}
        <Text style={[s.titreSec, { color: C.texteFaible }]}>{t('prefs.apparence')}</Text>

        {/* Aperçu live */}
        <View style={s.apercuRangee}>
          <View style={s.apercuCol}>
            <Apercu C={apercuPalette} />
            <Text style={[s.apercuLegende, { color: C.texteSecondaire }]}>
              {t('prefs.apercu')} ({apercuPalette.schema === 'sombre' ? t('theme.sombre') : t('theme.clair')})
            </Text>
          </View>
        </View>

        <View style={[s.section, { backgroundColor: C.surface, borderColor: C.bordure }]}>
          {OPTIONS.map((opt, i) => {
            const actif = mode === opt.id;
            return (
              <React.Fragment key={opt.id}>
                {i > 0 && <View style={[s.sep, { backgroundColor: C.bordure }]} />}
                <TouchableOpacity style={s.row} onPress={() => definirMode(opt.id)} activeOpacity={0.7}>
                  <View style={[s.iconBox, { backgroundColor: C.primaire + '22' }]}>
                    <Ionicons name={opt.icone as any} size={20} color={C.primaire} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.rowLabel, { color: C.texte }]}>{opt.label}</Text>
                    <Text style={[s.rowSous, { color: C.texteFaible }]}>{opt.sous}</Text>
                  </View>
                  {actif
                    ? <Ionicons name="checkmark-circle" size={22} color={C.primaire} />
                    : <View style={[s.radioVide, { borderColor: C.bordure }]} />}
                </TouchableOpacity>
              </React.Fragment>
            );
          })}
        </View>

        {/* Langue et région */}
        <Text style={[s.titreSec, { color: C.texteFaible }]}>{t('prefs.langue_region')}</Text>
        <View style={[s.section, { backgroundColor: C.surface, borderColor: C.bordure }]}>
          <TouchableOpacity style={s.row} onPress={() => router.push('/langues')} activeOpacity={0.7}>
            <View style={[s.iconBox, { backgroundColor: '#00838F22' }]}>
              <Ionicons name="globe-outline" size={20} color="#00838F" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.rowLabel, { color: C.texte }]}>{t('params.langues')}</Text>
              <Text style={[s.rowSous, { color: C.texteFaible }]}>Français, English</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={C.texteFaible} />
          </TouchableOpacity>
        </View>

        {/* Notifications */}
        <Text style={[s.titreSec, { color: C.texteFaible }]}>{t('prefs.notifications')}</Text>
        <View style={[s.section, { backgroundColor: C.surface, borderColor: C.bordure }]}>
          <TouchableOpacity style={s.row} onPress={() => router.push('/notifs-prefs')} activeOpacity={0.7}>
            <View style={[s.iconBox, { backgroundColor: '#F57F1722' }]}>
              <Ionicons name="notifications-outline" size={20} color="#F57F17" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.rowLabel, { color: C.texte }]}>{t('params.notifs')}</Text>
              <Text style={[s.rowSous, { color: C.texteFaible }]}>Gérer vos alertes</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={C.texteFaible} />
          </TouchableOpacity>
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
  titreSec: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  apercuRangee: { flexDirection: 'row', marginBottom: 16 },
  apercuCol: { flex: 1, height: 230 },
  apercuLegende: { fontSize: 11, textAlign: 'center', marginTop: 6, fontWeight: '600' },
  section: { borderRadius: 16, marginBottom: 20, overflow: 'hidden', borderWidth: 1 },
  sep: { height: 1, marginLeft: 60 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  rowLabel: { fontSize: 14, fontWeight: '600' },
  rowSous: { fontSize: 11, marginTop: 2 },
  radioVide: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
});
