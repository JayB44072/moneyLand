import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as FileSystem from 'expo-file-system';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { obtenirSouscriptions } from '../../services/servicePartsSociales';
import { partagerPDF, telechargerPDF, STYLES_PDF } from '../../utils/documentPdf';

export default function EcranAttestationParts() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const { utilisateur } = useAuth();
  const [nbParts, setNbParts] = useState(0);
  const [gen, setGen] = useState<'download' | 'share' | null>(null);

  useFocusEffect(useCallback(() => {
    obtenirSouscriptions().then(list => {
      const total = list.filter(souscr => souscr.statut === 'valide').reduce((acc, p) => acc + p.nombreParts, 0);
      setNbParts(total);
    });
  }, []));

  const dateAdhesion = utilisateur
    ? new Date(parseInt(utilisateur.id.split('-')[1] || '0') || Date.now())
        .toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });

  const initiales = `${utilisateur?.prenom?.[0] ?? ''}${utilisateur?.nom?.[0] ?? ''}`.toUpperCase();

  // Convertit l'avatar (fichier local) en data URI pour l'intégrer au PDF
  async function avatarDataUri(): Promise<string | null> {
    const a = utilisateur?.avatar;
    if (!a) return null;
    if (a.startsWith('http') || a.startsWith('data:')) return a;
    try {
      const b64 = await FileSystem.readAsStringAsync(a, { encoding: FileSystem.EncodingType.Base64 });
      return `data:image/jpeg;base64,${b64}`;
    } catch { return null; }
  }

  async function construireHTML(): Promise<string> {
    const photo = await avatarDataUri();
    const blocPhoto = photo
      ? `<img class="avatar" src="${photo}" />`
      : `<div class="avatar-ph">${initiales || '?'}</div>`;
    return `<html><head>${STYLES_PDF}</head><body>
      <div class="entete"><div class="logo">ML</div><div class="titre">ATTESTATION DE MEMBRE</div></div>
      ${blocPhoto}
      <div class="nom">${utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : 'Membre'}</div>
      <div class="sous">Membre sociétaire</div>
      <table>
        <tr><td class="cle">Date d'adhésion</td><td class="val">${dateAdhesion}</td></tr>
        <tr><td class="cle">N° sociétaire</td><td class="val">${utilisateur?.numeroSocietaire ?? '—'}</td></tr>
        <tr><td class="cle">Nombre de parts</td><td class="val">${nbParts}</td></tr>
      </table>
      <div class="mention">En foi de quoi, la présente attestation lui est délivrée pour servir et valoir ce que de droit.</div>
    </body></html>`;
  }

  async function actionPDF(mode: 'download' | 'share') {
    setGen(mode);
    try {
      const html = await construireHTML();
      const nom = `Attestation_${utilisateur?.numeroSocietaire ?? 'societaire'}`;
      if (mode === 'download') await telechargerPDF(html, nom);
      else await partagerPDF(html, nom);
    } finally {
      setGen(null);
    }
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Attestation de membre</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={s.attestation}>
          <View style={s.attHeader}>
            <View style={s.attLogo}>
              <Text style={s.attLogoTxt}>ML</Text>
            </View>
            <Text style={s.attTitre}>ATTESTATION{'\n'}DE MEMBRE</Text>
          </View>
          <View style={s.attSep} />

          <View style={s.attAvatarWrap}>
            {utilisateur?.avatar ? (
              <Image source={{ uri: utilisateur.avatar }} style={s.attAvatar} contentFit="cover" />
            ) : (
              <View style={[s.attAvatar, s.attAvatarPh]}>
                <Text style={s.attAvatarTxt}>{initiales || '?'}</Text>
              </View>
            )}
          </View>

          <Text style={s.attCorps}>
            {'La présente attestation est délivrée à :'}
          </Text>
          <Text style={s.attNom}>{utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : 'Membre'}</Text>
          <Text style={s.attSousTitre}>Membre sociétaire</Text>

          <View style={s.attInfos}>
            <View style={s.attLigne}>
              <Text style={s.attCle}>Date d'adhésion</Text>
              <Text style={s.attVal}>{dateAdhesion}</Text>
            </View>
            <View style={s.attLigne}>
              <Text style={s.attCle}>N° sociétaire</Text>
              <Text style={s.attVal}>{utilisateur?.numeroSocietaire ?? '—'}</Text>
            </View>
            <View style={s.attLigne}>
              <Text style={s.attCle}>Nombre de parts</Text>
              <Text style={s.attVal}>{nbParts}</Text>
            </View>
          </View>

          <Text style={s.attMention}>
            En foi de quoi, la présente attestation lui est délivrée pour servir et valoir ce que de droit.
          </Text>

          <View style={s.attFooter}>
            <View style={s.attSceau}>
              <Text style={s.attSceauTxt}>⊕</Text>
            </View>
            <View>
              <Text style={s.attSignLabel}>Le Président</Text>
              <View style={s.attSignLigne} />
            </View>
          </View>
        </View>

        <TouchableOpacity style={[s.btnPrimaire, gen && { opacity: 0.7 }]} onPress={() => actionPDF('download')} disabled={!!gen}>
          {gen === 'download'
            ? <ActivityIndicator color="#fff" />
            : <><Ionicons name="download-outline" size={20} color="#fff" /><Text style={s.btnPrimaireTxt}>Télécharger (PDF)</Text></>}
        </TouchableOpacity>

        <TouchableOpacity style={[s.btnSecondaire, gen && { opacity: 0.7 }]} onPress={() => actionPDF('share')} disabled={!!gen}>
          {gen === 'share'
            ? <ActivityIndicator color={C.primaire} />
            : <><Ionicons name="share-outline" size={20} color={C.primaire} /><Text style={s.btnSecondaireTxt}>Partager</Text></>}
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
    attestation: {
      backgroundColor: C.surface, borderRadius: 20, padding: 24, marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
      borderWidth: 2, borderColor: C.primaire + '30',
    },
    attHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
    attLogo: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center',
    },
    attLogoTxt: { color: '#fff', fontSize: 18, fontWeight: '900' },
    attTitre: { fontSize: 16, fontWeight: '900', color: C.primaire, lineHeight: 22 },
    attSep: { height: 1.5, backgroundColor: C.primaire + '30', marginBottom: 16 },
    attAvatarWrap: { alignItems: 'center', marginBottom: 16 },
    attAvatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: C.primaire },
    attAvatarPh: { backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center' },
    attAvatarTxt: { color: '#fff', fontSize: 30, fontWeight: '900' },
    attCorps: { fontSize: 13, color: C.texteSecondaire, marginBottom: 6 },
    attNom: { fontSize: 20, fontWeight: '900', color: C.texte, marginBottom: 4 },
    attSousTitre: { fontSize: 13, color: C.primaire, fontWeight: '700', marginBottom: 16 },
    attInfos: { backgroundColor: C.surface2, borderRadius: 12, padding: 12, marginBottom: 16 },
    attLigne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    attCle: { fontSize: 13, color: C.texteSecondaire },
    attVal: { fontSize: 13, fontWeight: '700', color: C.texte },
    attMention: { fontSize: 12, color: C.texteFaible, lineHeight: 18, marginBottom: 20, fontStyle: 'italic' },
    attFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    attSceau: {
      width: 56, height: 56, borderRadius: 28,
      borderWidth: 2, borderColor: C.primaire, justifyContent: 'center', alignItems: 'center',
      borderStyle: 'dashed',
    },
    attSceauTxt: { fontSize: 22, color: C.primaire },
    attSignLabel: { fontSize: 12, color: C.texteSecondaire, marginBottom: 4 },
    attSignLigne: { width: 80, height: 1.5, backgroundColor: C.bordure },
    btnPrimaire: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.primaire, borderRadius: 14, padding: 16, marginBottom: 10,
    },
    btnPrimaireTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
    btnSecondaire: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.surface, borderRadius: 14, padding: 14,
      borderWidth: 1.5, borderColor: C.primaire,
    },
    btnSecondaireTxt: { color: C.primaire, fontSize: 15, fontWeight: '700' },
  });
}
