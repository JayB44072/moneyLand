import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform, StatusBar, Alert, Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';

const FAQ = [
  { q: 'Comment effectuer un virement ?', r: 'Dans l\'onglet Accueil, appuyez sur "Virement" puis renseignez le destinataire et le montant.' },
  { q: 'Comment ouvrir un compte épargne ?', r: 'Rendez-vous dans l\'onglet Épargne, appuyez sur "+" pour créer un nouveau plan d\'épargne.' },
  { q: 'Comment rejoindre une tontine ?', r: 'Dans l\'onglet Tontine, saisissez le code d\'invitation reçu ou créez votre propre tontine.' },
  { q: 'Comment changer mon code PIN ?', r: 'Allez dans Profil → Paramètres → Sécurité → Code PIN pour définir ou modifier votre PIN.' },
  { q: 'Comment activer la biométrie ?', r: 'Allez dans Profil → Paramètres → Sécurité → Connexion biométrique.' },
  { q: 'Comment demander un crédit ?', r: 'Dans l\'onglet Crédits, appuyez sur "DEMANDER UN CRÉDIT" et suivez les étapes.' },
];

const GUIDES = [
  { titre: 'Premiers pas sur Moneyland', icone: 'rocket-outline', couleur: '#1565C0' },
  { titre: 'Gérer son épargne efficacement', icone: 'trending-up-outline', couleur: '#2E7D32' },
  { titre: 'Comprendre les tontines', icone: 'people-outline', couleur: '#E65100' },
  { titre: 'Sécuriser son compte', icone: 'shield-checkmark-outline', couleur: '#6A1B9A' },
];

export default function EcranCentreAide() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [recherche, setRecherche] = useState('');
  const [faqOuverte, setFaqOuverte] = useState<number | null>(null);

  const faqFiltree = FAQ.filter(f =>
    f.q.toLowerCase().includes(recherche.toLowerCase()) ||
    f.r.toLowerCase().includes(recherche.toLowerCase())
  );

  function contacterSupport() {
    Alert.alert('Contacter le support', 'Comment souhaitez-vous nous contacter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Email', onPress: () => Linking.openURL('mailto:support@moneyland.app?subject=Support Moneyland') },
      { text: 'WhatsApp', onPress: () => Linking.openURL('whatsapp://send?phone=+22500000000&text=Bonjour, j\'ai besoin d\'aide.').catch(() => Alert.alert('WhatsApp indisponible')) },
    ]);
  }

  function signalerProbleme() {
    Alert.alert('Signaler un problème', 'Décrivez votre problème dans un email à notre équipe technique.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Envoyer un email', onPress: () => Linking.openURL('mailto:bugs@moneyland.app?subject=Problème Moneyland') },
    ]);
  }

  function aPropos() {
    Alert.alert('À propos de Moneyland', 'Moneyland v1.0.0\nApplication bancaire mobile locale.\n\n© 2024 Moneyland. Tous droits réservés.');
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Centre d'aide</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        <View style={s.rechercheBox}>
          <Ionicons name="search-outline" size={18} color={C.texteFaible} />
          <TextInput
            style={s.rechercheInput}
            value={recherche}
            onChangeText={setRecherche}
            placeholder="Rechercher dans l'aide…"
            placeholderTextColor={C.texteFaible}
          />
          {!!recherche && (
            <TouchableOpacity onPress={() => setRecherche('')}>
              <Ionicons name="close-circle" size={18} color={C.texteFaible} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={s.titreSec}>QUESTIONS FRÉQUENTES</Text>
        <View style={s.section}>
          {faqFiltree.length === 0 && (
            <Text style={s.vide}>Aucun résultat pour "{recherche}"</Text>
          )}
          {faqFiltree.map((f, i) => (
            <React.Fragment key={i}>
              {i > 0 && <View style={s.sep} />}
              <TouchableOpacity
                style={s.faqRow}
                onPress={() => setFaqOuverte(faqOuverte === i ? null : i)}
                activeOpacity={0.8}
              >
                <View style={s.faqHeader}>
                  <Text style={s.faqQ}>{f.q}</Text>
                  <Ionicons name={faqOuverte === i ? 'chevron-up' : 'chevron-down'} size={16} color={C.texteFaible} />
                </View>
                {faqOuverte === i && <Text style={s.faqR}>{f.r}</Text>}
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {!recherche && (
          <>
            <Text style={s.titreSec}>GUIDES ET TUTORIELS</Text>
            <View style={s.section}>
              {GUIDES.map((g, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <View style={s.sep} />}
                  <TouchableOpacity
                    style={s.row}
                    activeOpacity={0.7}
                    onPress={() => Alert.alert(g.titre, 'Ce guide sera disponible prochainement.')}
                  >
                    <View style={[s.iconBox, { backgroundColor: g.couleur + '18' }]}>
                      <Ionicons name={g.icone as any} size={20} color={g.couleur} />
                    </View>
                    <Text style={[s.rowLabel, { flex: 1 }]}>{g.titre}</Text>
                    <Ionicons name="chevron-forward" size={16} color={C.bordure} />
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>

            <Text style={s.titreSec}>SUPPORT</Text>
            <View style={s.section}>
              <TouchableOpacity style={s.row} onPress={contacterSupport} activeOpacity={0.7}>
                <View style={[s.iconBox, { backgroundColor: '#1565C018' }]}>
                  <Ionicons name="chatbubble-ellipses-outline" size={20} color="#1565C0" />
                </View>
                <Text style={[s.rowLabel, { flex: 1 }]}>Contacter le support</Text>
                <Ionicons name="chevron-forward" size={16} color={C.bordure} />
              </TouchableOpacity>
              <View style={s.sep} />
              <TouchableOpacity style={s.row} onPress={signalerProbleme} activeOpacity={0.7}>
                <View style={[s.iconBox, { backgroundColor: '#D32F2F18' }]}>
                  <Ionicons name="warning-outline" size={20} color="#D32F2F" />
                </View>
                <Text style={[s.rowLabel, { flex: 1 }]}>Signaler un problème</Text>
                <Ionicons name="chevron-forward" size={16} color={C.bordure} />
              </TouchableOpacity>
              <View style={s.sep} />
              <TouchableOpacity style={s.row} onPress={aPropos} activeOpacity={0.7}>
                <View style={[s.iconBox, { backgroundColor: '#37474F18' }]}>
                  <Ionicons name="information-circle-outline" size={20} color="#37474F" />
                </View>
                <Text style={[s.rowLabel, { flex: 1 }]}>À propos de l'application</Text>
                <Ionicons name="chevron-forward" size={16} color={C.bordure} />
              </TouchableOpacity>
            </View>
          </>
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
    scrollContenu: { padding: 16, paddingBottom: 60 },

    rechercheBox: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
      marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    rechercheInput: { flex: 1, fontSize: 14, color: C.texte },

    titreSec: { fontSize: 11, fontWeight: '700', color: C.texteFaible, letterSpacing: 0.8, marginBottom: 6, marginLeft: 4 },
    section: {
      backgroundColor: C.surface, borderRadius: 16, marginBottom: 20, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    sep: { height: 1, backgroundColor: C.bordure, marginLeft: 60 },
    vide: { padding: 20, textAlign: 'center', color: C.texteSecondaire, fontSize: 13 },

    faqRow: { paddingHorizontal: 16, paddingVertical: 14 },
    faqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    faqQ: { flex: 1, fontSize: 14, fontWeight: '600', color: C.texte },
    faqR: { fontSize: 13, color: C.texteSecondaire, lineHeight: 20, marginTop: 8 },

    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    rowLabel: { fontSize: 14, fontWeight: '600', color: C.texte },
  });
}
