import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Couleurs } from '../constants/couleurs';

const NOTIFS_MOCK = [
  { id: '1', titre: 'Dépôt reçu', message: 'Vous avez reçu 150 000 FCFA via Mobile Money MTN.', date: 'Aujourd\'hui 14:32', lu: false, icone: 'arrow-down-circle-outline', couleur: Couleurs.succes },
  { id: '2', titre: 'Rappel mensualité', message: 'Votre mensualité de crédit de 45 000 FCFA est due le 15/07/2026.', date: 'Hier 09:00', lu: false, icone: 'alert-circle-outline', couleur: Couleurs.accent },
  { id: '3', titre: 'Bienvenue', message: 'Bienvenue chez Moneyland Finances ! Votre compte est activé.', date: '01/07/2026', lu: true, icone: 'checkmark-circle-outline', couleur: Couleurs.primaire },
];

export default function EcranNotifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close-outline" size={28} color={Couleurs.texte} />
        </TouchableOpacity>
        <Text style={styles.titre}>Notifications</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {NOTIFS_MOCK.map(notif => (
          <View key={notif.id} style={[styles.notif, !notif.lu && styles.notifNonLue]}>
            <View style={[styles.iconeConteneur, { backgroundColor: notif.couleur + '20' }]}>
              <Ionicons name={notif.icone as any} size={22} color={notif.couleur} />
            </View>
            <View style={styles.contenu}>
              <View style={styles.notifHeader}>
                <Text style={styles.notifTitre}>{notif.titre}</Text>
                {!notif.lu && <View style={styles.pointNonLu} />}
              </View>
              <Text style={styles.notifMessage}>{notif.message}</Text>
              <Text style={styles.notifDate}>{notif.date}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.blanc },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titre: { fontSize: 17, fontWeight: '700', color: Couleurs.texte },
  scroll: { flex: 1 },
  notif: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  notifNonLue: { backgroundColor: '#F8FFF8' },
  iconeConteneur: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  contenu: { flex: 1 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notifTitre: { fontSize: 14, fontWeight: '700', color: Couleurs.texte },
  pointNonLu: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Couleurs.accent,
  },
  notifMessage: { fontSize: 13, color: Couleurs.texteSecondaire, lineHeight: 18, marginTop: 4 },
  notifDate: { fontSize: 11, color: '#AAAAAA', marginTop: 6 },
});
