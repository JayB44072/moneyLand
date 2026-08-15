import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Linking, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { AGENCES, CONTACT, PARTENAIRES } from '../../constants/organisation';

/**
 * Nous joindre — coordonnées du réseau et liste des agences.
 *
 * Chaque numéro est composable d'un geste : un sociétaire qui cherche son
 * agence est souvent déjà en difficulté, il ne doit pas avoir à recopier.
 */
export default function EcranNousJoindre() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  async function ouvrir(url: string, echec: string) {
    try {
      const supporte = await Linking.canOpenURL(url);
      if (!supporte) { Alert.alert('Indisponible', echec); return; }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Indisponible', echec);
    }
  }

  const appeler = (tel: string) =>
    ouvrir(`tel:${tel.replace(/\s/g, '')}`, 'Aucune application téléphone sur cet appareil.');

  return (
    <View style={s.conteneur}>
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC} />
        <View style={s.enteteRangee}>
          <TouchableOpacity style={s.retour} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.enteteTitre}>Nous joindre</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={s.enteteSlogan}>{CONTACT.slogan}</Text>
      </LinearGradient>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
        {/* ── Contacts directs ── */}
        <Text style={s.sectionLabel}>Nous appeler</Text>
        <View style={s.carte}>
          {CONTACT.telephones.map((tel, i) => (
            <TouchableOpacity
              key={tel}
              style={[s.ligne, i > 0 && s.ligneBordee]}
              onPress={() => appeler(tel)}
              accessibilityRole="button"
              accessibilityLabel={`Appeler le ${tel}`}
            >
              <View style={[s.icone, { backgroundColor: C.primaire + '1A' }]}>
                <Ionicons name="call-outline" size={18} color={C.primaire} />
              </View>
              <Text style={s.ligneTexte}>{tel}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.texteFaible} />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Autres canaux ── */}
        <Text style={s.sectionLabel}>Nous écrire</Text>
        <View style={s.carte}>
          <TouchableOpacity
            style={s.ligne}
            onPress={() => ouvrir(`mailto:${CONTACT.email}`, 'Aucune application e-mail configurée.')}
          >
            <View style={[s.icone, { backgroundColor: '#E3F2FD' }]}>
              <Ionicons name="mail-outline" size={18} color="#1565C0" />
            </View>
            <Text style={s.ligneTexte}>{CONTACT.email}</Text>
            <Ionicons name="chevron-forward" size={18} color={C.texteFaible} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.ligne, s.ligneBordee]}
            onPress={() => ouvrir(`https://${CONTACT.siteWeb}`, 'Impossible d’ouvrir le navigateur.')}
          >
            <View style={[s.icone, { backgroundColor: '#E8F5E9' }]}>
              <Ionicons name="globe-outline" size={18} color="#2E7D32" />
            </View>
            <Text style={s.ligneTexte}>{CONTACT.siteWeb}</Text>
            <Ionicons name="chevron-forward" size={18} color={C.texteFaible} />
          </TouchableOpacity>

          <View style={[s.ligne, s.ligneBordee]}>
            <View style={[s.icone, { backgroundColor: '#E8EAF6' }]}>
              <Ionicons name="logo-facebook" size={18} color="#3949AB" />
            </View>
            <Text style={s.ligneTexte}>{CONTACT.facebook}</Text>
          </View>
        </View>

        {/* ── Agences ── */}
        <Text style={s.sectionLabel}>Nos agences</Text>
        {AGENCES.map(a => (
          <View key={a.code} style={s.agenceCarte}>
            <View style={s.agenceEntete}>
              <View style={[s.icone, { backgroundColor: C.primaire + '1A' }]}>
                <Ionicons name="location-outline" size={18} color={C.primaire} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={s.agenceTitreRangee}>
                  <Text style={s.agenceNom}>{a.ville}</Text>
                  {a.type === 'siege' && (
                    <View style={s.badgeSiege}><Text style={s.badgeSiegeTxt}>SIÈGE</Text></View>
                  )}
                </View>
                {!!a.lieu && <Text style={s.agenceLieu}>{a.lieu}</Text>}
              </View>
            </View>

            <View style={s.agenceTels}>
              {[a.telephone, a.telephoneSecondaire].filter(Boolean).map(tel => (
                <TouchableOpacity key={tel} style={s.telPuce} onPress={() => appeler(tel!)}>
                  <Ionicons name="call" size={12} color={C.primaire} />
                  <Text style={s.telPuceTxt}>{tel}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
        <Text style={s.note}>Plusieurs autres agences en construction.</Text>

        {/* ── Partenaires ── */}
        <Text style={s.sectionLabel}>Nos partenaires</Text>
        <View style={s.partenaires}>
          {PARTENAIRES.map(p => (
            <View key={p} style={s.partenairePuce}>
              <Text style={s.partenaireTxt}>{p}</Text>
            </View>
          ))}
        </View>

        <Text style={s.devise}>{CONTACT.devise}</Text>
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    entete: {
      paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 18,
      paddingHorizontal: 20, overflow: 'hidden',
    },
    decoC: {
      position: 'absolute', width: 180, height: 180, borderRadius: 90,
      backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -50,
    },
    enteteRangee: { flexDirection: 'row', alignItems: 'center' },
    retour: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: 'rgba(255,255,255,0.18)',
      justifyContent: 'center', alignItems: 'center',
    },
    enteteTitre: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 17, fontWeight: '700' },
    enteteSlogan: {
      color: 'rgba(255,255,255,0.9)', fontSize: 12,
      textAlign: 'center', marginTop: 6, fontStyle: 'italic',
    },

    scroll: { flex: 1 },
    scrollContenu: { padding: 14, paddingBottom: 32 },

    sectionLabel: {
      fontSize: 12, fontWeight: '700', color: C.texteSecondaire,
      textTransform: 'uppercase', letterSpacing: 0.5,
      marginBottom: 10, marginTop: 18,
    },

    carte: { backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' },
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
    ligneBordee: { borderTopWidth: 1, borderTopColor: C.bordure },
    ligneTexte: { flex: 1, fontSize: 14, fontWeight: '600', color: C.texte },
    icone: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },

    agenceCarte: { backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 8 },
    agenceEntete: { flexDirection: 'row', alignItems: 'center' },
    agenceTitreRangee: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    agenceNom: { fontSize: 14, fontWeight: '800', color: C.texte },
    badgeSiege: {
      backgroundColor: C.primaire + '22', borderRadius: 100,
      paddingHorizontal: 7, paddingVertical: 2,
    },
    badgeSiegeTxt: { fontSize: 9, fontWeight: '800', color: C.primaire, letterSpacing: 0.4 },
    agenceLieu: { fontSize: 11, color: C.texteFaible, marginTop: 2 },
    agenceTels: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
    telPuce: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: C.primaire + '14', borderRadius: 100,
      paddingHorizontal: 11, paddingVertical: 6,
    },
    telPuceTxt: { fontSize: 12, fontWeight: '700', color: C.primaire },

    note: { fontSize: 11, color: C.texteFaible, fontStyle: 'italic', marginTop: 2 },

    partenaires: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    partenairePuce: {
      backgroundColor: C.surface, borderRadius: 100,
      paddingHorizontal: 12, paddingVertical: 7,
      borderWidth: 1, borderColor: C.bordure,
    },
    partenaireTxt: { fontSize: 12, fontWeight: '600', color: C.texteSecondaire },

    devise: {
      fontSize: 13, fontWeight: '700', color: C.primaire,
      textAlign: 'center', marginTop: 26,
    },
  });
}
