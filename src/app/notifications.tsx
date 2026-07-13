import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Couleurs } from '../constants/couleurs';

interface Notif {
  id: string;
  titre: string;
  message: string;
  date: string;
  lu: boolean;
  icone: string;
  couleur: string;
}

function formaterDate(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diff < 60) return 'À l\'instant';
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `Aujourd\'hui ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    if (diff < 172800) return `Hier ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return iso; }
}

export default function EcranNotifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [notifs, setNotifs] = useState<Notif[]>([]);

  useFocusEffect(useCallback(() => {
    charger();
  }, []));

  async function charger() {
    try {
      const json = await AsyncStorage.getItem('@ml_notifs');
      setNotifs(json ? JSON.parse(json) : []);
    } catch {}
  }

  async function marquerLu(id: string) {
    const maj = notifs.map(n => n.id === id ? { ...n, lu: true } : n);
    setNotifs(maj);
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(maj));
  }

  async function toutMarquerLu() {
    const maj = notifs.map(n => ({ ...n, lu: true }));
    setNotifs(maj);
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(maj));
  }

  async function supprimerNotif(id: string) {
    const maj = notifs.filter(n => n.id !== id);
    setNotifs(maj);
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(maj));
  }

  const nonLues = notifs.filter(n => !n.lu).length;

  return (
    <View style={[s.conteneur, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back-outline" size={24} color={Couleurs.texte} />
        </TouchableOpacity>
        <View style={s.headerCentre}>
          <Text style={s.titre}>Notifications</Text>
          {nonLues > 0 && <View style={s.badge}><Text style={s.badgeTxt}>{nonLues}</Text></View>}
        </View>
        {nonLues > 0 ? (
          <TouchableOpacity onPress={toutMarquerLu}>
            <Text style={s.toutLire}>Tout lire</Text>
          </TouchableOpacity>
        ) : <View style={{ width: 60 }} />}
      </View>

      {notifs.length === 0 ? (
        <View style={s.vide}>
          <Ionicons name="notifications-off-outline" size={56} color="#DDD" />
          <Text style={s.videTexte}>Aucune notification</Text>
        </View>
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={n => n.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[s.notif, !item.lu && s.notifNonLue]}
              onPress={() => marquerLu(item.id)}
              activeOpacity={0.8}
            >
              <View style={[s.iconeConteneur, { backgroundColor: item.couleur + '22' }]}>
                <Ionicons name={item.icone as any} size={22} color={item.couleur} />
              </View>
              <View style={s.contenu}>
                <View style={s.notifHeader}>
                  <Text style={s.notifTitre} numberOfLines={1}>{item.titre}</Text>
                  {!item.lu && <View style={s.point} />}
                </View>
                <Text style={s.notifMessage} numberOfLines={2}>{item.message}</Text>
                <Text style={s.notifDate}>{formaterDate(item.date)}</Text>
              </View>
              <TouchableOpacity style={s.supprBtn} onPress={() => supprimerNotif(item.id)}>
                <Ionicons name="close-outline" size={18} color="#CCC" />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    backgroundColor: Couleurs.blanc,
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  headerCentre: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titre: { fontSize: 17, fontWeight: '700', color: Couleurs.texte },
  badge: {
    backgroundColor: Couleurs.accent, borderRadius: 10,
    paddingHorizontal: 6, paddingVertical: 1,
  },
  badgeTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  toutLire: { fontSize: 13, color: Couleurs.primaire, fontWeight: '600' },
  notif: {
    flexDirection: 'row', padding: 16, alignItems: 'flex-start',
    backgroundColor: Couleurs.blanc, marginHorizontal: 12, marginTop: 8,
    borderRadius: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  notifNonLue: { backgroundColor: '#F0F9F0', borderLeftWidth: 3, borderLeftColor: Couleurs.primaire },
  iconeConteneur: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0,
  },
  contenu: { flex: 1 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  notifTitre: { fontSize: 14, fontWeight: '700', color: Couleurs.texte, flex: 1 },
  point: { width: 8, height: 8, borderRadius: 4, backgroundColor: Couleurs.accent },
  notifMessage: { fontSize: 13, color: Couleurs.texteSecondaire, lineHeight: 18 },
  notifDate: { fontSize: 11, color: '#AAA', marginTop: 5 },
  supprBtn: { padding: 4, marginLeft: 8 },
  vide: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  videTexte: { fontSize: 15, color: '#AAA' },
});
