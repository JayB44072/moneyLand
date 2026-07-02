import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Couleurs } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import { AGENCES_MOCK } from '../../services/mockData';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = width * 0.78;

const MENU_ITEMS = [
  { id: 'infos', icone: 'person-circle-outline', label: 'Mes informations', route: '/parametres' },
  { id: 'securite', icone: 'lock-closed-outline', label: 'Sécurité', route: '/parametres' },
  { id: 'notifs', icone: 'notifications-outline', label: 'Notifications', route: '/notifications' },
  { id: 'agences', icone: 'location-outline', label: 'Nos agences', route: null },
] as const;

export default function EcranProfil() {
  const { utilisateur, deconnecter } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [drawerOuvert, setDrawerOuvert] = useState(false);
  const [afficherAgences, setAfficherAgences] = useState(false);
  const drawerAnim = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  function ouvrirDrawer() {
    setDrawerOuvert(true);
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
      Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }

  function fermerDrawer() {
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: DRAWER_WIDTH, tension: 80, friction: 12, useNativeDriver: true }),
      Animated.timing(overlayAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setDrawerOuvert(false));
  }

  async function gererDeconnexion() {
    fermerDrawer();
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnecter', style: 'destructive', onPress: deconnecter },
    ]);
  }

  function gererMenuItem(route: string | null) {
    if (route === null) {
      setAfficherAgences(true);
      fermerDrawer();
    } else {
      fermerDrawer();
      router.push(route as any);
    }
  }

  const initiales = utilisateur
    ? `${utilisateur.prenom[0]}${utilisateur.nom[0]}`
    : 'ML';

  return (
    <View style={[styles.conteneur, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.titre}>Mon Profil</Text>
        <TouchableOpacity onPress={ouvrirDrawer} style={styles.boutonMenu}>
          <Ionicons name="menu-outline" size={26} color={Couleurs.texte} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarTexte}>{initiales}</Text>
          </View>
          <Text style={styles.nomComplet}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
          <Text style={styles.numeroMembre}>N° {utilisateur?.numeroMembre}</Text>
          <View style={styles.badgeType}>
            <Text style={styles.badgeTypeTexte}>{utilisateur?.typeCompte}</Text>
          </View>
        </View>

        {/* Informations */}
        <View style={styles.section}>
          <Text style={styles.titreSec}>Informations du compte</Text>
          {[
            { icone: 'call-outline', label: 'Téléphone', valeur: utilisateur?.telephone },
            { icone: 'mail-outline', label: 'Email', valeur: utilisateur?.email || 'Non renseigné' },
            { icone: 'calendar-outline', label: 'Date de naissance', valeur: utilisateur?.dateNaissance || 'Non renseigné' },
          ].map(item => (
            <View key={item.label} style={styles.infoItem}>
              <Ionicons name={item.icone as any} size={18} color={Couleurs.primaire} style={styles.infoIcone} />
              <View>
                <Text style={styles.infoLabel}>{item.label}</Text>
                <Text style={styles.infoValeur}>{item.valeur}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Agences */}
        {afficherAgences && (
          <View style={styles.section}>
            <Text style={styles.titreSec}>Nos agences</Text>
            {AGENCES_MOCK.map(agence => (
              <TouchableOpacity
                key={agence.nom}
                style={styles.agenceItem}
                onPress={() => Linking.openURL(`tel:${agence.telephone.replace(/\s/g, '')}`)}
              >
                <View style={styles.agenceIconeConteneur}>
                  <Ionicons name="location-outline" size={20} color={Couleurs.primaire} />
                </View>
                <View style={styles.agenceInfo}>
                  <Text style={styles.agenceNom}>{agence.nom}</Text>
                  <Text style={styles.agenceTel}>{agence.telephone}</Text>
                </View>
                <Ionicons name="call-outline" size={18} color={Couleurs.primaire} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Bouton déconnexion */}
        <TouchableOpacity style={styles.boutonDeconnexion} onPress={gererDeconnexion}>
          <Ionicons name="log-out-outline" size={20} color={Couleurs.erreur} />
          <Text style={styles.deconnexionTexte}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Overlay */}
      {drawerOuvert && (
        <Animated.View style={[styles.overlay, { opacity: overlayAnim }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={fermerDrawer} />
        </Animated.View>
      )}

      {/* Drawer */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}>
        <View style={[styles.drawerHeader, { paddingTop: insets.top + 16 }]}>
          <View style={styles.drawerAvatar}>
            <Text style={styles.drawerAvatarTexte}>{initiales}</Text>
          </View>
          <Text style={styles.drawerNom}>{utilisateur?.prenom}</Text>
          <Text style={styles.drawerMembre}>{utilisateur?.numeroMembre}</Text>
        </View>

        <View style={styles.drawerMenu}>
          {MENU_ITEMS.map(item => (
            <TouchableOpacity
              key={item.id}
              style={styles.drawerItem}
              onPress={() => gererMenuItem(item.route)}
            >
              <Ionicons name={item.icone as any} size={22} color={Couleurs.primaire} />
              <Text style={styles.drawerItemTexte}>{item.label}</Text>
              <Ionicons name="chevron-forward-outline" size={16} color={Couleurs.texteSecondaire} />
            </TouchableOpacity>
          ))}

          <TouchableOpacity style={[styles.drawerItem, styles.drawerDeconnexion]} onPress={gererDeconnexion}>
            <Ionicons name="log-out-outline" size={22} color={Couleurs.erreur} />
            <Text style={[styles.drawerItemTexte, { color: Couleurs.erreur }]}>Déconnexion</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.fermerDrawer} onPress={fermerDrawer}>
          <Ionicons name="close-outline" size={24} color={Couleurs.texteSecondaire} />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Couleurs.blanc,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titre: { fontSize: 20, fontWeight: '800', color: Couleurs.texte },
  boutonMenu: { padding: 4 },
  scroll: { flex: 1, padding: 16 },
  avatarSection: { alignItems: 'center', padding: 24, backgroundColor: Couleurs.blanc, borderRadius: 20, marginBottom: 16 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Couleurs.primaire,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarTexte: { color: Couleurs.blanc, fontSize: 28, fontWeight: '800' },
  nomComplet: { fontSize: 22, fontWeight: '800', color: Couleurs.texte },
  numeroMembre: { fontSize: 13, color: Couleurs.texteSecondaire, marginTop: 4 },
  badgeType: {
    marginTop: 8,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeTypeTexte: { color: Couleurs.primaire, fontSize: 12, fontWeight: '700' },
  section: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  titreSec: { fontSize: 15, fontWeight: '700', color: Couleurs.texte, marginBottom: 12 },
  infoItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  infoIcone: { marginRight: 14 },
  infoLabel: { fontSize: 11, color: Couleurs.texteSecondaire },
  infoValeur: { fontSize: 14, color: Couleurs.texte, fontWeight: '600', marginTop: 2 },
  agenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  agenceIconeConteneur: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  agenceInfo: { flex: 1 },
  agenceNom: { fontSize: 14, fontWeight: '700', color: Couleurs.texte },
  agenceTel: { fontSize: 12, color: Couleurs.texteSecondaire, marginTop: 2 },
  boutonDeconnexion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    marginBottom: 30,
  },
  deconnexionTexte: { color: Couleurs.erreur, fontSize: 15, fontWeight: '700' },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 10,
  },
  drawer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: Couleurs.blanc,
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  drawerHeader: {
    backgroundColor: Couleurs.primaire,
    padding: 20,
    alignItems: 'center',
    paddingBottom: 24,
  },
  drawerAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  drawerAvatarTexte: { color: Couleurs.blanc, fontSize: 22, fontWeight: '800' },
  drawerNom: { color: Couleurs.blanc, fontSize: 18, fontWeight: '800' },
  drawerMembre: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  drawerMenu: { padding: 16 },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
    gap: 12,
  },
  drawerItemTexte: { flex: 1, fontSize: 15, fontWeight: '600', color: Couleurs.texte },
  drawerDeconnexion: { marginTop: 16, borderBottomWidth: 0 },
  fermerDrawer: {
    position: 'absolute',
    top: 16,
    left: 16,
    padding: 4,
  },
});
