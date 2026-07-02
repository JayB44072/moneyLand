import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Couleurs } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import EnTete from '../../components/EnTete';
import type { DonneesInscription } from '../../types';

const TYPES_COMPTE = ['Usager', 'Membre', 'Entreprise', 'Association'] as const;

export default function EcranInscription() {
  const router = useRouter();
  const { inscrire } = useAuth();
  const [etape, setEtape] = useState(1);
  const [chargement, setChargement] = useState(false);
  const progressAnim = useRef(new Animated.Value(1 / 3)).current;

  const [donnees, setDonnees] = useState<Partial<DonneesInscription>>({
    typeCompte: 'Usager',
  });
  const [confirmation, setConfirmation] = useState('');
  const [erreurs, setErreurs] = useState<Record<string, string>>({});

  function setChamp<K extends keyof DonneesInscription>(cle: K, val: DonneesInscription[K]) {
    setDonnees(d => ({ ...d, [cle]: val }));
    setErreurs(e => ({ ...e, [cle]: '' }));
  }

  function allerEtapeSuivante() {
    if (etape === 3) {
      gererInscription();
      return;
    }
    const nouvelleEtape = etape + 1;
    setEtape(nouvelleEtape);
    Animated.timing(progressAnim, {
      toValue: nouvelleEtape / 3,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }

  function allerEtapePrecedente() {
    if (etape === 1) {
      router.back();
      return;
    }
    const nouvelleEtape = etape - 1;
    setEtape(nouvelleEtape);
    Animated.timing(progressAnim, {
      toValue: nouvelleEtape / 3,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }

  async function gererInscription() {
    if (!donnees.motDePasse || donnees.motDePasse !== confirmation) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.');
      return;
    }
    setChargement(true);
    try {
      await inscrire(donnees as DonneesInscription);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setChargement(false);
    }
  }

  const largeurBarre = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.conteneur}>
        <EnTete
          titre={`Inscription — Étape ${etape}/3`}
          afficherRetour
        />

        {/* Barre de progression */}
        <View style={styles.barreConteneur}>
          <View style={styles.barreFond}>
            <Animated.View style={[styles.barreProgres, { width: largeurBarre }]} />
          </View>
        </View>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {etape === 1 && (
            <View style={styles.section}>
              <Text style={styles.titreEtape}>Informations personnelles</Text>
              <ChampSaisie label="Prénom" icone="person-outline" value={donnees.prenom || ''} onChangeText={v => setChamp('prenom', v)} erreur={erreurs.prenom} />
              <ChampSaisie label="Nom de famille" icone="person-outline" value={donnees.nom || ''} onChangeText={v => setChamp('nom', v)} erreur={erreurs.nom} />
              <ChampSaisie label="Date de naissance (JJ/MM/AAAA)" icone="calendar-outline" value={donnees.dateNaissance || ''} onChangeText={v => setChamp('dateNaissance', v)} keyboardType="numeric" />
              <ChampSaisie label="Téléphone (+237)" icone="call-outline" value={donnees.telephone || ''} onChangeText={v => setChamp('telephone', v)} keyboardType="phone-pad" erreur={erreurs.telephone} />
            </View>
          )}

          {etape === 2 && (
            <View style={styles.section}>
              <Text style={styles.titreEtape}>Sécurité du compte</Text>
              <ChampSaisie label="Email (optionnel)" icone="mail-outline" value={donnees.email || ''} onChangeText={v => setChamp('email', v)} keyboardType="email-address" autoCapitalize="none" />
              <ChampSaisie label="Mot de passe" icone="lock-closed-outline" value={donnees.motDePasse || ''} onChangeText={v => setChamp('motDePasse', v)} estMotDePasse erreur={erreurs.motDePasse} />
              <ChampSaisie label="Confirmer le mot de passe" icone="lock-closed-outline" value={confirmation} onChangeText={setConfirmation} estMotDePasse />
            </View>
          )}

          {etape === 3 && (
            <View style={styles.section}>
              <Text style={styles.titreEtape}>Type de compte</Text>
              <Text style={styles.sousTextType}>Sélectionnez votre profil d'adhésion</Text>
              {TYPES_COMPTE.map(type => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeOption,
                    donnees.typeCompte === type && styles.typeOptionSelectionne,
                  ]}
                  onPress={() => setChamp('typeCompte', type)}
                >
                  <View style={[styles.radio, donnees.typeCompte === type && styles.radioSelectionne]}>
                    {donnees.typeCompte === type && <View style={styles.radioInterne} />}
                  </View>
                  <Text style={[styles.typeTexte, donnees.typeCompte === type && styles.typeTexteSelectionne]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.boutons}>
            <BoutonPrincipal
              titre={etape === 3 ? "Créer mon compte" : "Suivant"}
              onPress={allerEtapeSuivante}
              chargement={chargement}
              style={styles.boutonSuivant}
            />
            {etape > 1 && (
              <BoutonPrincipal
                titre="Précédent"
                onPress={allerEtapePrecedente}
                variante="contour"
                style={styles.boutonPrecedent}
              />
            )}
          </View>

          <TouchableOpacity onPress={() => router.replace('/(auth)/connexion')} style={styles.lienConnexion}>
            <Text style={styles.texteConnexion}>
              Déjà membre ? <Text style={styles.accentConnexion}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: Couleurs.fond,
  },
  barreConteneur: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: Couleurs.blanc,
  },
  barreFond: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barreProgres: {
    height: '100%',
    backgroundColor: Couleurs.primaire,
    borderRadius: 3,
  },
  scroll: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  titreEtape: {
    fontSize: 18,
    fontWeight: '700',
    color: Couleurs.texte,
    marginBottom: 20,
  },
  sousTextType: {
    fontSize: 13,
    color: Couleurs.texteSecondaire,
    marginBottom: 16,
    marginTop: -12,
  },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
    marginBottom: 10,
  },
  typeOptionSelectionne: {
    borderColor: Couleurs.primaire,
    backgroundColor: '#F0F8F0',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Couleurs.bordure,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioSelectionne: {
    borderColor: Couleurs.primaire,
  },
  radioInterne: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Couleurs.primaire,
  },
  typeTexte: {
    fontSize: 15,
    color: Couleurs.texte,
    fontWeight: '500',
  },
  typeTexteSelectionne: {
    color: Couleurs.primaire,
    fontWeight: '700',
  },
  boutons: {
    marginBottom: 16,
  },
  boutonSuivant: {
    marginBottom: 10,
  },
  boutonPrecedent: {},
  lienConnexion: {
    alignItems: 'center',
    padding: 12,
    marginBottom: 20,
  },
  texteConnexion: {
    fontSize: 14,
    color: Couleurs.texteSecondaire,
  },
  accentConnexion: {
    color: Couleurs.primaire,
    fontWeight: '700',
  },
});
