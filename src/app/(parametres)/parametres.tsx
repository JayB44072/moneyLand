import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import { pinDefini } from '../../services/serviceSecurite';

function Item({ C, icone, label, sous, onPress, couleurIcone }: {
  C: PaletteTheme; icone: string; label: string; sous?: string; onPress: () => void; couleurIcone?: string;
}) {
  const couleur = couleurIcone ?? C.primaire;
  return (
    <TouchableOpacity style={s.item} onPress={onPress} activeOpacity={0.7}>
      <View style={[s.iconBox, { backgroundColor: couleur + '22' }]}>
        <Ionicons name={icone as any} size={20} color={couleur} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.itemLabel, { color: C.texte }]}>{label}</Text>
        {!!sous && <Text style={[s.itemSous, { color: C.texteFaible }]}>{sous}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={16} color={C.texteFaible} />
    </TouchableOpacity>
  );
}

export default function EcranParametres() {
  const router = useRouter();
  const { utilisateur } = useAuth();
  const { C } = useTheme();
  const { t } = useLangue();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [aPIN, setAPIN] = useState(false);
  useEffect(() => { pinDefini().then(setAPIN); }, []);

  const initiales = `${utilisateur?.prenom?.[0] ?? ''}${utilisateur?.nom?.[0] ?? ''}`.toUpperCase();
  const Sep = () => <View style={[s.sep, { backgroundColor: C.bordure }]} />;

  return (
    <View style={[s.conteneur, { backgroundColor: C.fond, paddingTop: topPad }]}>
      <View style={[s.header, { backgroundColor: C.entete, borderBottomColor: C.bordure }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={[s.headerTitre, { color: C.texte }]}>{t('params.titre')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* Profil */}
        <TouchableOpacity
          style={[s.profilCard, { backgroundColor: C.surface }]}
          onPress={() => router.push('/informations-perso')}
          activeOpacity={0.85}
        >
          <View style={[s.avatar, { backgroundColor: C.primaire }]}>
            <Text style={s.avatarTxt}>{initiales || '?'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.profilNom, { color: C.texte }]}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
            <Text style={[s.profilEmail, { color: C.texteFaible }]}>{utilisateur?.email ?? utilisateur?.telephone}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.texteFaible} />
        </TouchableOpacity>

        {/* Mon compte */}
        <View style={[s.section, { backgroundColor: C.surface }]}>
          <Item C={C} icone="person-outline" label={t('params.infos_perso')} onPress={() => router.push('/informations-perso')} />
          <Sep />
          <Item C={C} icone="shield-checkmark-outline" label={t('params.securite_auth')} onPress={() => router.push('/securite')} />
          <Sep />
          <Item C={C} icone="settings-outline" label={t('params.prefs')} onPress={() => router.push('/prefs-appli')} />
          <Sep />
          <Item C={C} icone="help-circle-outline" label={t('params.centre_aide')} onPress={() => router.push('/centre-aide')} />
          <Sep />
          <Item C={C} icone="call-outline" label="Nous joindre" onPress={() => router.push('/nous-joindre')} />
        </View>

        {/* Sécurité */}
        <Text style={[s.titreSec, { color: C.primaire }]}>{t('params.section.securite')}</Text>
        <View style={[s.section, { backgroundColor: C.surface }]}>
          <Item C={C} icone="lock-closed-outline" label={t('params.changer_mdp')} couleurIcone="#D32F2F" onPress={() => router.push('/changer-mdp')} />
          <Sep />
          <Item C={C} icone="keypad-outline" label={t('params.definir_pin')} sous={aPIN ? t('params.pin_defini') : t('params.pin_non_defini')} onPress={() => router.push('/definir-pin')} />
          <Sep />
          <Item C={C} icone="finger-print-outline" label={t('params.config_bio')} couleurIcone="#2E7D32" onPress={() => router.push('/config-biometrie')} />
        </View>

        {/* Préférences */}
        <Text style={[s.titreSec, { color: C.primaire }]}>{t('params.section.preferences')}</Text>
        <View style={[s.section, { backgroundColor: C.surface }]}>
          <Item C={C} icone="globe-outline" label={t('params.langues')} onPress={() => router.push('/langues')} />
          <Sep />
          <Item C={C} icone="notifications-outline" label={t('params.notifs')} onPress={() => router.push('/notifs-prefs')} />
          <Sep />
          {/* Accès permanent : l'icône de l'en-tête s'efface quand la file est
              vide, et le sociétaire doit pouvoir vérifier son état à froid. */}
          <Item
            C={C}
            icone="cloud-upload-outline"
            label="Opérations à synchroniser"
            sous="Ce qui attend le retour du réseau"
            onPress={() => router.push('/file-attente')}
          />
        </View>

        <View style={{ height: 40 }} />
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
  scroll: { padding: 16, paddingTop: 20 },

  profilCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 18, padding: 16, marginBottom: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  avatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  avatarTxt: { color: '#fff', fontSize: 20, fontWeight: '800' },
  profilNom: { fontSize: 16, fontWeight: '700' },
  profilEmail: { fontSize: 13, marginTop: 2 },

  titreSec: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  section: {
    borderRadius: 16, marginBottom: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  sep: { height: 1, marginLeft: 64 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  itemLabel: { fontSize: 14, fontWeight: '500' },
  itemSous: { fontSize: 11, marginTop: 2 },
});
