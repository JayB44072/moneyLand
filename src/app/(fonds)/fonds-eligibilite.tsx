import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';

const CONDITIONS = [
  { titre: 'Ancienneté minimale',     description: 'Être membre actif depuis au moins 6 mois.', valide: true,  icone: 'time-outline' },
  { titre: 'Justificatifs valides',   description: 'Fournir des pièces justificatives valides correspondant au motif.', valide: true, icone: 'document-attach-outline' },
  { titre: 'Aucune demande en cours', description: 'Pas de demande en attente de traitement.', valide: true,  icone: 'checkmark-circle-outline' },
  { titre: 'Délai entre les demandes',description: 'Respecter un délai de 3 mois entre deux demandes.', valide: true, icone: 'calendar-outline' },
  { titre: 'Cotisations à jour',      description: 'Contributions régulières au fonds de solidarité.', valide: false, icone: 'wallet-outline' },
];

const MOTIFS_ELIGIBLES = [
  { motif: 'Hospitalisation', max: '150 000 XAF', icone: 'medical-outline' },
  { motif: 'Incendie',        max: '200 000 XAF', icone: 'flame-outline' },
  { motif: 'Décès',           max: '250 000 XAF', icone: 'ribbon-outline' },
  { motif: 'Épargne scolaire',max: '100 000 XAF', icone: 'school-outline' },
  { motif: 'Autre',           max: '75 000 XAF',  icone: 'ellipsis-horizontal-outline' },
];

export default function EcranFondsEligibilite() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const toutes = CONDITIONS.every(c => c.valide);

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Conditions d'éligibilité</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Statut global */}
        <View style={[s.statutCard, toutes ? s.statutValide : s.statutInvalide]}>
          <Ionicons name={toutes ? 'checkmark-circle' : 'close-circle'} size={40} color={toutes ? C.succes : C.erreur} />
          <Text style={[s.statutTxt, { color: toutes ? C.succes : C.erreur }]}>
            {toutes ? 'Vous êtes éligible' : 'Conditions non remplies'}
          </Text>
          <Text style={s.statutDesc}>
            {toutes
              ? 'Vous pouvez soumettre une demande d\'aide.'
              : 'Certaines conditions ne sont pas encore remplies.'}
          </Text>
        </View>

        {/* Conditions */}
        <Text style={s.titreSec}>Conditions requises</Text>
        {CONDITIONS.map((c, i) => (
          <View key={i} style={s.conditionCard}>
            <View style={[s.condIcone, { backgroundColor: c.valide ? C.succes + '15' : C.erreur + '15' }]}>
              <Ionicons name={c.icone as any} size={20} color={c.valide ? C.succes : C.erreur} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.condTitre}>{c.titre}</Text>
              <Text style={s.condDesc}>{c.description}</Text>
            </View>
            <Ionicons
              name={c.valide ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={c.valide ? C.succes : C.erreur}
            />
          </View>
        ))}

        {/* Plafonds par motif */}
        <Text style={[s.titreSec, { marginTop: 24 }]}>Plafonds par motif</Text>
        {MOTIFS_ELIGIBLES.map((m, i) => (
          <View key={i} style={s.plafondLigne}>
            <Ionicons name={m.icone as any} size={18} color={C.primaire} />
            <Text style={s.plafondMotif}>{m.motif}</Text>
            <Text style={s.plafondMax}>{m.max}</Text>
          </View>
        ))}

        {toutes && (
          <TouchableOpacity style={s.btnPrimaire} onPress={() => router.push('/fonds-demande' as any)}>
            <Text style={s.btnPrimaireTxt}>Faire une demande</Text>
          </TouchableOpacity>
        )}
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
    statutCard: {
      alignItems: 'center', borderRadius: 20, padding: 20, marginBottom: 20,
      gap: 8, borderWidth: 1.5,
    },
    statutValide: { backgroundColor: C.succes + '10', borderColor: C.succes + '30' },
    statutInvalide: { backgroundColor: C.erreur + '10', borderColor: C.erreur + '30' },
    statutTxt: { fontSize: 18, fontWeight: '900' },
    statutDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center' },
    titreSec: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.3, marginBottom: 12 },
    conditionCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 8,
    },
    condIcone: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
    condTitre: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 2 },
    condDesc: { fontSize: 12, color: C.texteSecondaire, lineHeight: 17 },
    plafondLigne: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    plafondMotif: { flex: 1, fontSize: 14, fontWeight: '600', color: C.texte },
    plafondMax: { fontSize: 14, fontWeight: '900', color: C.primaire },
    btnPrimaire: {
      backgroundColor: C.primaire, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 20,
    },
    btnPrimaireTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  });
}
