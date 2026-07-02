import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import { useAuth } from '../contexts/AuthContext';

const SECTIONS = [
  {
    titre: 'Mon compte',
    items: [
      { icone: 'person-outline', label: 'Informations personnelles' },
      { icone: 'card-outline', label: 'Mes comptes bancaires' },
      { icone: 'document-text-outline', label: 'Mes documents' },
    ],
  },
  {
    titre: 'Sécurité',
    items: [
      { icone: 'lock-closed-outline', label: 'Changer le mot de passe' },
      { icone: 'keypad-outline', label: 'Modifier le code PIN' },
      { icone: 'finger-print-outline', label: 'Biométrie' },
    ],
  },
  {
    titre: 'Préférences',
    items: [
      { icone: 'notifications-outline', label: 'Notifications' },
      { icone: 'language-outline', label: 'Langue' },
      { icone: 'moon-outline', label: 'Mode sombre' },
    ],
  },
];

export default function EcranParametres() {
  const { utilisateur } = useAuth();

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Paramètres" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profil rapide */}
        <View style={styles.profilRapide}>
          <View style={styles.avatar}>
            <Text style={styles.avatarTexte}>
              {utilisateur?.prenom[0]}{utilisateur?.nom[0]}
            </Text>
          </View>
          <View>
            <Text style={styles.nom}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
            <Text style={styles.membre}>{utilisateur?.numeroMembre}</Text>
          </View>
        </View>

        {SECTIONS.map(section => (
          <View key={section.titre} style={styles.section}>
            <Text style={styles.titreSec}>{section.titre}</Text>
            {section.items.map((item, i) => (
              <TouchableOpacity
                key={item.label}
                style={[
                  styles.item,
                  i < section.items.length - 1 && styles.itemBordure,
                ]}
              >
                <Ionicons name={item.icone as any} size={20} color={Couleurs.primaire} style={styles.itemIcone} />
                <Text style={styles.itemLabel}>{item.label}</Text>
                <Ionicons name="chevron-forward-outline" size={16} color={Couleurs.texteSecondaire} />
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: Couleurs.fond },
  scroll: { flex: 1, padding: 16 },
  profilRapide: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Couleurs.primaire,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTexte: { color: Couleurs.blanc, fontSize: 18, fontWeight: '800' },
  nom: { fontSize: 16, fontWeight: '700', color: Couleurs.texte },
  membre: { fontSize: 12, color: Couleurs.texteSecondaire, marginTop: 2 },
  section: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 4,
    marginBottom: 16,
  },
  titreSec: {
    fontSize: 12,
    fontWeight: '700',
    color: Couleurs.texteSecondaire,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  itemBordure: {
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  itemIcone: { marginRight: 12 },
  itemLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: Couleurs.texte },
});
