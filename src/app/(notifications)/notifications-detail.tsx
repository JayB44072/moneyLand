import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Pressable, Platform, StatusBar, Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import type { Notif } from './notifications';

function detecterType(n: Notif): Notif['type'] {
  if (n.type) return n.type;
  const t = (n.titre + ' ' + n.message + ' ' + n.icone).toLowerCase();
  if (t.includes('virement') || t.includes('paiement') || t.includes('dépôt') || t.includes('depot') || t.includes('retrait') || t.includes('transaction') || t.includes('reçu') || t.includes('recu')) return 'transaction';
  if (t.includes('alerte') || t.includes('sécurité') || t.includes('securite') || t.includes('connexion') || t.includes('appareil')) return 'alerte';
  if (t.includes('offre') || t.includes('promo')) return 'promotion';
  if (t.includes('rappel') || t.includes('échéance')) return 'rappel';
  return 'information';
}

const COULEURS_TYPE: Record<string, string> = {
  transaction: '#1A6B2F', alerte: '#FF6B35', promotion: '#9C27B0',
  information: '#2196F3', rappel: '#FF9800',
};

export default function EcranDetailNotification() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [notif, setNotif] = useState<Notif | null>(null);
  const [showActions, setShowActions] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@ml_notifs').then(json => {
      const list: Notif[] = json ? JSON.parse(json) : [];
      setNotif(list.find(n => n.id === id) ?? null);
    });
  }, [id]);

  async function partager() {
    if (!notif) return;
    try {
      await Share.share({ title: notif.titre, message: `${notif.titre}\n\n${notif.message}` });
    } catch {}
  }

  async function marquerNonLu() {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const list: Notif[] = json ? JSON.parse(json) : [];
    const maj = list.map(n => n.id === id ? { ...n, lu: false } : n);
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(maj));
    setShowActions(false);
    router.back();
  }

  async function supprimer() {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const list: Notif[] = json ? JSON.parse(json) : [];
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(list.filter(n => n.id !== id)));
    setShowActions(false);
    router.back();
  }

  if (!notif) return <View style={[s.conteneur, { paddingTop: topPad }]} />;

  const type = detecterType(notif);
  const couleur = COULEURS_TYPE[type ?? 'information'];

  const date = new Date(notif.date);
  const dateFmt = date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  const heureFmt = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Détail de la notification</Text>
        <TouchableOpacity onPress={() => setShowActions(true)} hitSlop={10}>
          <Ionicons name="ellipsis-vertical" size={22} color={C.texte} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {/* Icône centrale */}
        <View style={s.iconCentre}>
          <View style={[s.iconBg, { backgroundColor: couleur + '18' }]}>
            <Ionicons name={notif.icone as any} size={34} color={couleur} />
          </View>
        </View>

        {/* Titre + montant */}
        <Text style={s.titre}>{notif.titre}</Text>
        {notif.montant != null && (
          <Text style={[s.montant, { color: couleur }]}>
            {notif.montant >= 0 ? '+' : ''}{formatMonnaie(Math.abs(notif.montant))}
          </Text>
        )}
        {notif.statut && (
          <View style={[s.statutBadge, { backgroundColor: couleur + '18' }]}>
            <Text style={[s.statutTxt, { color: couleur }]}>{notif.statut}</Text>
          </View>
        )}

        {/* Contenu détaillé */}
        <View style={s.card}>
          {/* Expéditeur */}
          {notif.expediteur?.nom && (
            <View style={s.section}>
              <Text style={s.sectionLabel}>De</Text>
              <View style={s.sectionContent}>
                <View style={s.expedRow}>
                  <View>
                    <Text style={s.expedNom}>{notif.expediteur.nom}</Text>
                    {notif.expediteur.email && <Text style={s.expedInfo}>{notif.expediteur.email}</Text>}
                    {notif.expediteur.telephone && <Text style={s.expedInfo}>{notif.expediteur.telephone}</Text>}
                  </View>
                  <TouchableOpacity style={s.contactBtn}>
                    <Ionicons name="person-add-outline" size={18} color={C.primaire} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Compte crédité */}
          {notif.compteCredite && (
            <View style={s.ligne}>
              <Text style={s.ligneCle}>Compte crédité</Text>
              <View style={s.ligneValRow}>
                <Text style={s.ligneVal}>{notif.compteCredite}</Text>
                <TouchableOpacity hitSlop={8}>
                  <Ionicons name="copy-outline" size={16} color={C.texteSecondaire} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Date et heure */}
          <View style={s.ligne}>
            <Text style={s.ligneCle}>Date et heure</Text>
            <Text style={s.ligneVal}>{dateFmt} à {heureFmt}</Text>
          </View>

          {/* Référence */}
          {notif.reference && (
            <View style={s.ligne}>
              <Text style={s.ligneCle}>Référence</Text>
              <Text style={s.ligneVal}>{notif.reference}</Text>
            </View>
          )}

          {/* Message */}
          <View style={s.ligne}>
            <Text style={s.ligneCle}>Message</Text>
            <Text style={s.ligneVal}>{notif.message}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bouton bas */}
      <View style={s.piedPage}>
        <TouchableOpacity style={s.btnPartager} onPress={partager}>
          <Ionicons name="share-social-outline" size={20} color="#fff" />
          <Text style={s.btnPartagerTxt}>Partager</Text>
        </TouchableOpacity>
      </View>

      {/* Sheet actions */}
      <Modal visible={showActions} transparent animationType="slide" onRequestClose={() => setShowActions(false)}>
        <Pressable style={s.overlay} onPress={() => setShowActions(false)} />
        <View style={s.sheet}>
          <View style={s.sheetHandle} />
          <Text style={s.sheetTitre} numberOfLines={1}>{notif.titre}</Text>
          {[
            { icone: 'share-outline',       label: 'Partager',            action: () => { setShowActions(false); partager(); }, danger: false },
            { icone: 'download-outline',    label: 'Télécharger le reçu', action: () => setShowActions(false), danger: false },
            { icone: 'mail-unread-outline', label: 'Marquer comme non lue',action: marquerNonLu, danger: false },
            { icone: 'trash-outline',       label: 'Supprimer',           action: supprimer, danger: true },
          ].map(({ icone, label, action, danger }) => (
            <TouchableOpacity key={label} style={s.sheetLigne} onPress={action}>
              <Ionicons name={icone as any} size={20} color={danger ? C.erreur : C.texte} />
              <Text style={[s.sheetLigneTxt, danger && { color: C.erreur }]}>{label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={s.annulerBtn} onPress={() => setShowActions(false)}>
            <Text style={s.annulerTxt}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </Modal>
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
    headerTitre: { fontSize: 16, fontWeight: '800', color: C.texte, flex: 1, textAlign: 'center' },
    scroll: { padding: 16, paddingBottom: 100 },
    iconCentre: { alignItems: 'center', marginBottom: 16, marginTop: 12 },
    iconBg: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center' },
    titre: { fontSize: 20, fontWeight: '900', color: C.texte, textAlign: 'center', marginBottom: 8 },
    montant: { fontSize: 26, fontWeight: '900', textAlign: 'center', marginBottom: 10 },
    statutBadge: { alignSelf: 'center', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 5, marginBottom: 20 },
    statutTxt: { fontSize: 13, fontWeight: '800' },
    card: {
      backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    section: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: C.bordure },
    sectionLabel: { fontSize: 12, fontWeight: '700', color: C.texteSecondaire, marginBottom: 8 },
    sectionContent: {},
    expedRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 14 },
    expedNom: { fontSize: 16, fontWeight: '800', color: C.texte },
    expedInfo: { fontSize: 13, color: C.texteSecondaire, marginTop: 2 },
    contactBtn: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    ligne: {
      paddingHorizontal: 16, paddingVertical: 14,
      borderBottomWidth: 1, borderBottomColor: C.fond,
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    },
    ligneCle: { fontSize: 13, color: C.texteSecondaire, flexShrink: 0, marginRight: 12 },
    ligneVal: { fontSize: 13, fontWeight: '700', color: C.texte, flex: 1, textAlign: 'right' },
    ligneValRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    piedPage: {
      position: 'absolute', bottom: 0, left: 0, right: 0,
      backgroundColor: C.surface, padding: 16,
      borderTopWidth: 1, borderTopColor: C.bordure,
    },
    btnPartager: {
      flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
      backgroundColor: C.primaire, borderRadius: 14, padding: 16,
    },
    btnPartagerTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
    sheet: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 30 },
    sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.bordure, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
    sheetTitre: { fontSize: 15, fontWeight: '800', color: C.texte, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.bordure },
    sheetLigne: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
    sheetLigneTxt: { fontSize: 15, color: C.texte, fontWeight: '600' },
    annulerBtn: { marginHorizontal: 16, marginTop: 8, backgroundColor: C.surface2, borderRadius: 14, padding: 16, alignItems: 'center' },
    annulerTxt: { fontSize: 16, fontWeight: '700', color: C.texteSecondaire },
  });
}
