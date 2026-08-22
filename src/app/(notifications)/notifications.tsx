import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView,
  Platform, StatusBar, Modal, Pressable, Share,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { notificationsApi, type NotificationApi } from '../../services/api/endpoints';

export interface Notif {
  id: string; titre: string; message: string; date: string; lu: boolean;
  icone: string; couleur: string;
  type?: 'transaction' | 'alerte' | 'promotion' | 'information' | 'rappel';
  montant?: number; statut?: string;
  expediteur?: { nom?: string; email?: string; telephone?: string };
  compteCredite?: string; reference?: string;
  /** Type brut renvoyé par le serveur (compte, credit…) — sert au routage au clic. */
  typeServeur?: string;
  /** Identifiant de l'objet concerné (compte, crédit…), pour ouvrir directement sa fiche. */
  cibleId?: string | null;
  /** Écran désigné par le service émetteur. Chemin interne uniquement. */
  lien?: string | null;
}

/**
 * Chemin applicatif acceptable : commence par une barre, ne contient que
 * des lettres, chiffres, tirets et barres. Écarte « http://… » comme
 * « ../ », qui sortiraient de l'application ou de l'arborescence prévue.
 */
const CHEMIN_INTERNE = /^\/[\w\-/()]*$/;

type Filtre = 'Toutes' | 'Non lues' | 'Transactions' | 'Alertes' | 'Promotions' | 'Informations' | 'Rappels';

const FILTRE_TYPE: Record<string, Notif['type']> = {
  Transactions: 'transaction', Alertes: 'alerte', Promotions: 'promotion',
  Informations: 'information', Rappels: 'rappel',
};

function detecterType(n: Notif): Notif['type'] {
  if (n.type) return n.type;
  const t = (n.titre + ' ' + n.message + ' ' + n.icone).toLowerCase();
  if (t.includes('virement') || t.includes('paiement') || t.includes('dépôt') || t.includes('depot') || t.includes('retrait') || t.includes('transaction') || t.includes('reçu') || t.includes('recu')) return 'transaction';
  if (t.includes('alerte') || t.includes('sécurité') || t.includes('securite') || t.includes('connexion') || t.includes('appareil')) return 'alerte';
  if (t.includes('offre') || t.includes('promo') || t.includes('réduction') || t.includes('cashback')) return 'promotion';
  if (t.includes('rappel') || t.includes('échéance') || t.includes('echeance')) return 'rappel';
  return 'information';
}

function heureNotif(iso: string): string {
  try { return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
}

function sectionNotif(iso: string): string {
  try {
    const d = new Date(iso);
    const diff = (new Date().getTime() - d.getTime()) / 86400000;
    if (diff < 1) return "Aujourd'hui";
    if (diff < 2) return 'Hier';
    return 'Plus ancien';
  } catch { return 'Plus ancien'; }
}

function grouper(notifs: Notif[]): { section: string; data: Notif[] }[] {
  const map: Record<string, Notif[]> = {};
  const ordre = ["Aujourd'hui", 'Hier', 'Plus ancien'];
  for (const n of notifs) {
    const sec = sectionNotif(n.date);
    if (!map[sec]) map[sec] = [];
    map[sec].push(n);
  }
  return ordre.filter(sec => map[sec]?.length).map(sec => ({ section: sec, data: map[sec] }));
}

const COULEURS_TYPE: Record<string, string> = {
  transaction: '#1A6B2F', alerte: '#FF6B35', promotion: '#9C27B0',
  information: '#2196F3', rappel: '#FF9800',
};

/** Convertit une notification serveur vers la forme affichée par l'écran. */
function versNotifLocale(n: NotificationApi): Notif {
  const parType: Record<string, { type: Notif['type']; icone: string; couleur: string }> = {
    transaction: { type: 'transaction', icone: 'swap-horizontal-outline', couleur: COULEURS_TYPE.transaction },
    securite:    { type: 'alerte',      icone: 'shield-outline',          couleur: COULEURS_TYPE.alerte },
    compte:      { type: 'information', icone: 'wallet-outline',          couleur: COULEURS_TYPE.information },
    credit:      { type: 'rappel',      icone: 'cash-outline',            couleur: COULEURS_TYPE.rappel },
    epargne:     { type: 'information', icone: 'trending-up-outline',     couleur: COULEURS_TYPE.transaction },
    assurance:   { type: 'information', icone: 'shield-checkmark-outline', couleur: COULEURS_TYPE.information },
    information: { type: 'information', icone: 'information-circle-outline', couleur: COULEURS_TYPE.information },
  };
  const forme = parType[n.type] ?? parType.information;
  return {
    id: n.id,
    titre: n.titre,
    message: n.message,
    date: n.createdAt,
    lu: n.lu,
    icone: forme.icone,
    couleur: forme.couleur,
    type: forme.type,
    typeServeur: n.type,
    cibleId: n.cibleId,
    lien: n.lien,
  };
}

export default function EcranNotifications() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [filtre, setFiltre] = useState<Filtre>('Toutes');
  const [actionNotif, setActionNotif] = useState<Notif | null>(null);
  const [showFiltres, setShowFiltres] = useState(false);

  useFocusEffect(useCallback(() => { charger(); }, []));

  async function charger() {
    // Les notifications viennent du serveur ; le cache local sert d'affichage
    // hors ligne.
    const res = await notificationsApi.liste();
    if (res.succes) {
      const converties = res.donnees.notifications.map(versNotifLocale);
      setNotifs(converties);
      AsyncStorage.setItem('@ml_notifs', JSON.stringify(converties)).catch(() => {});
      return;
    }
    try {
      const json = await AsyncStorage.getItem('@ml_notifs');
      setNotifs(json ? JSON.parse(json) : []);
    } catch {}
  }

  async function sauvegarder(maj: Notif[]) {
    setNotifs(maj);
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(maj));
  }

  async function marquerLu(id: string) {
    await sauvegarder(notifs.map(n => n.id === id ? { ...n, lu: true } : n));
    notificationsApi.marquerLue(id).catch(() => {});
  }

  async function marquerNonLu(id: string) {
    await sauvegarder(notifs.map(n => n.id === id ? { ...n, lu: false } : n));
    setActionNotif(null);
  }

  async function toutMarquerLu() {
    await sauvegarder(notifs.map(n => ({ ...n, lu: true })));
    notificationsApi.toutMarquerLu().catch(() => {});
    setShowFiltres(false);
  }

  async function supprimer(id: string) {
    await sauvegarder(notifs.filter(n => n.id !== id));
    setActionNotif(null);
  }

  async function partager(notif: Notif) {
    setActionNotif(null);
    try { await Share.share({ title: notif.titre, message: `${notif.titre}\n\n${notif.message}` }); }
    catch {}
  }

  const nonLues = notifs.filter(n => !n.lu).length;

  const notifsFiltres = notifs.filter(n => {
    if (filtre === 'Toutes') return true;
    if (filtre === 'Non lues') return !n.lu;
    return detecterType(n) === FILTRE_TYPE[filtre];
  });

  const grouped = grouper(notifsFiltres);

  const compteFiltre = (f: Filtre) => {
    if (f === 'Toutes') return notifs.length;
    if (f === 'Non lues') return nonLues;
    return notifs.filter(n => detecterType(n) === FILTRE_TYPE[f]).length;
  };

  const FILTRES: Filtre[] = ['Toutes', 'Non lues', 'Transactions', 'Alertes', 'Promotions', 'Informations', 'Rappels'];

  function ouvrirDetail(n: Notif) {
    marquerLu(n.id);

    // Une notification de compte (dossier vérifié, approuvé, à régler…) mène
    // droit à l'onglet Comptes, où le dossier concerné est actionnable —
    // plutôt qu'à l'écran générique qui ne fait qu'afficher le message.
    if (n.typeServeur === 'compte' && n.cibleId) {
      router.push('/(tabs)/comptes');
      return;
    }

    // Le service émetteur sait mieux que cet écran où mène sa notification :
    // une invitation à une tontine doit ouvrir la tontine, pas un pavé de
    // texte. Le champ était renseigné par le serveur depuis le début, mais
    // personne ne le lisait — d'où des notifications qui n'aboutissaient
    // nulle part.
    //
    // Le chemin est vérifié avant usage : le serveur n'accepte déjà que des
    // chemins internes, mais un écran de navigation ne doit pas dépendre de
    // la validation d'un autre service pour rester dans l'application.
    if (n.lien && CHEMIN_INTERNE.test(n.lien)) {
      router.push({
        pathname: n.lien,
        // Le destinataire est passé sous les deux noms attendus par les
        // écrans concernés : « id » pour un détail, « cibleId » pour un
        // écran qui présente une liste et doit y mettre en avant un élément.
        params: n.cibleId ? { id: n.cibleId, cibleId: n.cibleId } : {},
      } as never);
      return;
    }

    router.push({ pathname: '/notifications-detail', params: { id: n.id } } as any);
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Notifications</Text>
        <View style={s.headerDroite}>
          <TouchableOpacity onPress={() => setShowFiltres(true)} style={s.headerBtn}>
            <Ionicons name="options-outline" size={22} color={C.texte} />
          </TouchableOpacity>
          <View>
            <Ionicons name="notifications-outline" size={22} color={C.texte} />
            {nonLues > 0 && (
              <View style={s.cloche}><Text style={s.clocheTxt}>{nonLues > 9 ? '9+' : nonLues}</Text></View>
            )}
          </View>
        </View>
      </View>

      <View style={s.onglets}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.ongletsScroll}>
          {FILTRES.map(f => {
            const actif = filtre === f;
            const nb = compteFiltre(f);
            return (
              <TouchableOpacity key={f} style={[s.onglet, actif && s.ongletActif]} onPress={() => setFiltre(f)}>
                <Text style={[s.ongletTxt, actif && s.ongletTxtActif]}>
                  {f}{nb > 0 ? ` ${nb}` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {grouped.length === 0 ? (
        <View style={s.vide}>
          <Ionicons name="notifications-off-outline" size={56} color={C.bordure} />
          <Text style={s.videTexte}>Aucune notification</Text>
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={g => g.section}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          renderItem={({ item: groupe }) => (
            <View>
              <Text style={s.sectionTitre}>{groupe.section}</Text>
              {groupe.data.map(notif => {
                const type = detecterType(notif);
                const couleurType = COULEURS_TYPE[type ?? 'information'];
                return (
                  <TouchableOpacity key={notif.id}
                    style={[s.notif, !notif.lu && s.notifNonLue]}
                    onPress={() => ouvrirDetail(notif)}
                    onLongPress={() => setActionNotif(notif)} activeOpacity={0.8}>
                    <View style={[s.notifIcone, { backgroundColor: couleurType + '18' }]}>
                      <Ionicons name={notif.icone as any} size={20} color={couleurType} />
                    </View>
                    <View style={s.notifContent}>
                      <View style={s.notifRow}>
                        <Text style={s.notifTitre} numberOfLines={1}>{notif.titre}</Text>
                        <Text style={s.notifHeure}>{heureNotif(notif.date)}</Text>
                      </View>
                      <View style={s.notifRow}>
                        <Text style={s.notifMsg} numberOfLines={2}>{notif.message}</Text>
                        {!notif.lu && <View style={s.point} />}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        />
      )}

      <Modal visible={showFiltres} transparent animationType="slide" onRequestClose={() => setShowFiltres(false)}>
        <Pressable style={s.overlay} onPress={() => setShowFiltres(false)} />
        <View style={s.sheet}>
          <View style={s.sheetHandle} />
          <View style={s.sheetHeader}>
            <Text style={s.sheetTitre}>Filtrer les notifications</Text>
            <TouchableOpacity onPress={() => setShowFiltres(false)}>
              <Ionicons name="close" size={22} color={C.texteSecondaire} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={s.sheetLigne} onPress={toutMarquerLu}>
            <Ionicons name="checkmark-done-outline" size={20} color={C.primaire} />
            <Text style={s.sheetLigneTxt}>Marquer tout comme lu</Text>
          </TouchableOpacity>
          <View style={s.sheetSep} />
          {[
            { label: 'Toutes les notifications', icone: 'apps-outline',               nb: notifs.length,                                                        couleur: undefined },
            { label: 'Non lues',                 icone: 'ellipse',                    nb: nonLues,                                                               couleur: C.primaire },
            { label: 'Transactions',             icone: 'swap-horizontal-outline',    nb: notifs.filter(n => detecterType(n) === 'transaction').length,           couleur: undefined },
            { label: 'Alertes de sécurité',      icone: 'shield-outline',             nb: notifs.filter(n => detecterType(n) === 'alerte').length,                couleur: '#FF6B35' },
            { label: 'Promotions',               icone: 'gift-outline',               nb: notifs.filter(n => detecterType(n) === 'promotion').length,             couleur: '#9C27B0' },
            { label: 'Informations',             icone: 'information-circle-outline', nb: notifs.filter(n => detecterType(n) === 'information').length,           couleur: '#2196F3' },
            { label: 'Rappels',                  icone: 'alarm-outline',              nb: notifs.filter(n => detecterType(n) === 'rappel').length,                couleur: '#FF9800' },
          ].map(({ label, icone, nb, couleur }) => (
            <View key={label} style={s.sheetLigne}>
              <Ionicons name={icone as any} size={20} color={couleur ?? C.texteSecondaire} />
              <Text style={[s.sheetLigneTxt, { flex: 1 }]}>{label}</Text>
              <Text style={s.sheetCount}>{nb}</Text>
              {nb > 0 && nb === nonLues && <Ionicons name="checkmark" size={16} color={C.primaire} />}
            </View>
          ))}
        </View>
      </Modal>

      <Modal visible={!!actionNotif} transparent animationType="slide" onRequestClose={() => setActionNotif(null)}>
        <Pressable style={s.overlay} onPress={() => setActionNotif(null)} />
        <View style={s.sheet}>
          <View style={s.sheetHandle} />
          <View style={s.sheetHeader}>
            <Text style={s.sheetTitre} numberOfLines={1}>{actionNotif?.titre}</Text>
          </View>
          {[
            { icone: 'share-outline',       label: 'Partager',              action: () => actionNotif && partager(actionNotif), danger: false },
            { icone: 'download-outline',    label: 'Télécharger le reçu',   action: () => setActionNotif(null), danger: false },
            { icone: 'mail-unread-outline', label: 'Marquer comme non lue', action: () => actionNotif && marquerNonLu(actionNotif.id), danger: false },
            { icone: 'trash-outline',       label: 'Supprimer',             action: () => actionNotif && supprimer(actionNotif.id), danger: true },
          ].map(({ icone, label, action, danger }) => (
            <TouchableOpacity key={label} style={s.sheetLigne} onPress={action}>
              <Ionicons name={icone as any} size={20} color={danger ? C.erreur : C.texte} />
              <Text style={[s.sheetLigneTxt, danger && { color: C.erreur }]}>{label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={s.annulerBtn} onPress={() => setActionNotif(null)}>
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
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte, flex: 1, marginLeft: 12 },
    headerDroite: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    headerBtn: {},
    cloche: {
      position: 'absolute', top: -4, right: -4,
      width: 15, height: 15, borderRadius: 8, backgroundColor: C.accent,
      justifyContent: 'center', alignItems: 'center',
    },
    clocheTxt: { color: '#fff', fontSize: 8, fontWeight: '900' },
    onglets: { backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.bordure },
    ongletsScroll: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    onglet: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: C.surface2 },
    ongletActif: { backgroundColor: C.primaire },
    ongletTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
    ongletTxtActif: { color: '#fff' },
    sectionTitre: {
      fontSize: 12, fontWeight: '800', color: C.texteSecondaire,
      letterSpacing: 0.5, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8,
    },
    notif: {
      flexDirection: 'row', alignItems: 'flex-start',
      backgroundColor: C.surface, paddingHorizontal: 16, paddingVertical: 14,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    notifNonLue: { backgroundColor: C.primaire + '08' },
    notifIcone: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0 },
    notifContent: { flex: 1 },
    notifRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    notifTitre: { fontSize: 14, fontWeight: '700', color: C.texte, flex: 1, marginRight: 8 },
    notifHeure: { fontSize: 12, color: C.texteFaible, flexShrink: 0 },
    notifMsg: { fontSize: 13, color: C.texteSecondaire, lineHeight: 18, flex: 1, marginTop: 3, marginRight: 8 },
    point: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.primaire, marginTop: 6, flexShrink: 0 },
    vide: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
    videTexte: { fontSize: 15, color: C.texteFaible },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
    sheet: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 30 },
    sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.bordure, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
    sheetHeader: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    sheetTitre: { fontSize: 16, fontWeight: '800', color: C.texte },
    sheetSep: { height: 1, backgroundColor: C.bordure, marginVertical: 4 },
    sheetLigne: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
    sheetLigneTxt: { fontSize: 15, color: C.texte, fontWeight: '600' },
    sheetCount: { fontSize: 14, fontWeight: '800', color: C.texteSecondaire },
    annulerBtn: {
      marginHorizontal: 16, marginTop: 8,
      backgroundColor: C.surface2, borderRadius: 14, padding: 16, alignItems: 'center',
    },
    annulerTxt: { fontSize: 16, fontWeight: '700', color: C.texteSecondaire },
  });
}
