import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Platform, StatusBar, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { changerMotDePasse } from '../../services/serviceSecurite';

export default function EcranModifierProfil() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const { utilisateur, mettreAJourProfil } = useAuth();

  const [nom, setNom] = useState(utilisateur?.nom ?? '');
  const [prenom, setPrenom] = useState(utilisateur?.prenom ?? '');
  const [ancienMdp, setAncienMdp] = useState('');
  const [nouveauMdp, setNouveauMdp] = useState('');
  const [confirmerMdp, setConfirmerMdp] = useState('');
  const [voirAncien, setVoirAncien] = useState(false);
  const [voirNouveau, setVoirNouveau] = useState(false);
  const [voirConfirmer, setVoirConfirmer] = useState(false);
  const [chargement, setChargement] = useState(false);

  async function choisirPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', "Autorisez l'accès à vos photos.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]) {
      await mettreAJourProfil({ avatar: res.assets[0].uri });
    }
  }

  async function enregistrer() {
    if (!nom.trim() || !prenom.trim()) {
      Alert.alert('Champs requis', 'Le nom et le prénom sont obligatoires.');
      return;
    }
    const veuxChangerMdp = ancienMdp.trim().length > 0 || nouveauMdp.trim().length > 0;
    if (veuxChangerMdp) {
      if (!ancienMdp.trim()) { Alert.alert('Requis', 'Entrez votre mot de passe actuel.'); return; }
      if (nouveauMdp.length < 8) { Alert.alert('Mot de passe trop court', '8 caractères minimum.'); return; }
      if (nouveauMdp !== confirmerMdp) { Alert.alert('Erreur', 'Les nouveaux mots de passe ne correspondent pas.'); return; }
    }
    setChargement(true);
    try {
      await mettreAJourProfil({ nom: nom.trim(), prenom: prenom.trim() });
      if (veuxChangerMdp && utilisateur) {
        await changerMotDePasse(utilisateur.telephone, ancienMdp, nouveauMdp);
      }
      Alert.alert('Succès', 'Votre profil a été mis à jour.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'La mise à jour a échoué.');
    } finally { setChargement(false); }
  }

  function ChampMdp({ label, placeholder, valeur, setValeur, visible, setVisible }: {
    label: string; placeholder: string; valeur: string;
    setValeur: (v: string) => void; visible: boolean; setVisible: (v: boolean) => void;
  }) {
    return (
      <View style={s.champWrap}>
        <View style={s.champBox}>
          <View style={s.champIconeBox}>
            <Ionicons name="lock-closed-outline" size={20} color={C.primaire} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.champLabel}>{label}</Text>
            <TextInput
              style={s.champInput}
              value={valeur}
              onChangeText={setValeur}
              placeholder={placeholder}
              placeholderTextColor={C.texteFaible}
              secureTextEntry={!visible}
              autoCapitalize="none"
            />
          </View>
          <TouchableOpacity onPress={() => setVisible(!visible)} hitSlop={10}>
            <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.texteFaible} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const initiales = `${prenom[0] ?? ''}${nom[0] ?? ''}`.toUpperCase() || '?';

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <LinearGradient colors={DegradeVert as any} style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Modifier le profil</Text>
        <View style={{ width: 24 }} />
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu} keyboardShouldPersistTaps="handled">

        <View style={s.photoSection}>
          <Text style={s.photoTitre}>Photo de profil</Text>
          <TouchableOpacity style={s.photoWrap} onPress={choisirPhoto} activeOpacity={0.85}>
            {utilisateur?.avatar ? (
              <Image source={{ uri: utilisateur.avatar }} style={s.photo} />
            ) : (
              <View style={s.photoPlaceholder}>
                <Text style={s.photoInitiales}>{initiales}</Text>
              </View>
            )}
            <View style={s.photoCameraBtn}>
              <Ionicons name="camera" size={18} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={s.photoHint}>Appuyez sur la photo pour la modifier</Text>
          <Text style={s.photoHint2}>JPG, PNG ou WEBP. Max 5 Mo.</Text>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitre}>Informations personnelles</Text>

          <View style={s.champWrap}>
            <View style={s.champBox}>
              <View style={s.champIconeBox}>
                <Ionicons name="person-outline" size={20} color={C.primaire} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.champLabel}>Nom</Text>
                <TextInput
                  style={s.champInput}
                  value={nom}
                  onChangeText={setNom}
                  placeholder="Votre nom"
                  placeholderTextColor={C.texteFaible}
                />
              </View>
            </View>
          </View>

          <View style={[s.champWrap, { marginBottom: 0 }]}>
            <View style={s.champBox}>
              <View style={s.champIconeBox}>
                <Ionicons name="person-outline" size={20} color={C.primaire} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.champLabel}>Prénom</Text>
                <TextInput
                  style={s.champInput}
                  value={prenom}
                  onChangeText={setPrenom}
                  placeholder="Votre prénom"
                  placeholderTextColor={C.texteFaible}
                />
              </View>
            </View>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitre}>Changer le mot de passe</Text>

          <ChampMdp
            label="Mot de passe actuel"
            placeholder="Entrez votre mot de passe actuel"
            valeur={ancienMdp} setValeur={setAncienMdp}
            visible={voirAncien} setVisible={setVoirAncien}
          />

          <View style={s.champWrap}>
            <View style={s.champBox}>
              <View style={s.champIconeBox}>
                <Ionicons name="lock-closed-outline" size={20} color={C.primaire} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.champLabel}>Nouveau mot de passe</Text>
                <TextInput
                  style={s.champInput}
                  value={nouveauMdp}
                  onChangeText={setNouveauMdp}
                  placeholder="Entrez votre nouveau mot de passe"
                  placeholderTextColor={C.texteFaible}
                  secureTextEntry={!voirNouveau}
                  autoCapitalize="none"
                />
              </View>
              <TouchableOpacity onPress={() => setVoirNouveau(v => !v)} hitSlop={10}>
                <Ionicons name={voirNouveau ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.texteFaible} />
              </TouchableOpacity>
            </View>
            <View style={s.hintRow}>
              <Ionicons name="checkmark" size={13} color={C.primaire} />
              <Text style={s.hintTxt}>8 caractères minimum avec lettres, chiffres et symboles</Text>
            </View>
          </View>

          <View style={[s.champWrap, { marginBottom: 0 }]}>
            <View style={s.champBox}>
              <View style={s.champIconeBox}>
                <Ionicons name="lock-closed-outline" size={20} color={C.primaire} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.champLabel}>Confirmer le nouveau mot de passe</Text>
                <TextInput
                  style={s.champInput}
                  value={confirmerMdp}
                  onChangeText={setConfirmerMdp}
                  placeholder="Confirmez votre nouveau mot de passe"
                  placeholderTextColor={C.texteFaible}
                  secureTextEntry={!voirConfirmer}
                  autoCapitalize="none"
                />
              </View>
              <TouchableOpacity onPress={() => setVoirConfirmer(v => !v)} hitSlop={10}>
                <Ionicons name={voirConfirmer ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.texteFaible} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={s.footer}>
        <TouchableOpacity style={s.btnEnregistrer} onPress={enregistrer} disabled={chargement} activeOpacity={0.85}>
          {chargement
            ? <ActivityIndicator color="#fff" />
            : <>
                <Ionicons name="save-outline" size={20} color="#fff" />
                <Text style={s.btnEnregistrerTxt}>Enregistrer les modifications</Text>
              </>
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingVertical: 16,
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: '#fff' },
    scrollContenu: { padding: 16, paddingBottom: 100 },

    photoSection: { alignItems: 'center', backgroundColor: C.surface, borderRadius: 20, padding: 24, marginBottom: 16 },
    photoTitre: { fontSize: 16, fontWeight: '800', color: C.texte, marginBottom: 16 },
    photoWrap: { position: 'relative', marginBottom: 12 },
    photo: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: C.primaire },
    photoPlaceholder: {
      width: 110, height: 110, borderRadius: 55,
      backgroundColor: C.primaire + '18', borderWidth: 3, borderColor: C.primaire,
      justifyContent: 'center', alignItems: 'center',
    },
    photoInitiales: { fontSize: 38, fontWeight: '900', color: C.primaire },
    photoCameraBtn: {
      position: 'absolute', bottom: 4, right: 4,
      width: 34, height: 34, borderRadius: 17,
      backgroundColor: C.primaire,
      justifyContent: 'center', alignItems: 'center',
      borderWidth: 2, borderColor: C.surface,
    },
    photoHint: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', marginBottom: 2 },
    photoHint2: { fontSize: 12, color: C.texteFaible, textAlign: 'center' },

    card: { backgroundColor: C.surface, borderRadius: 20, padding: 20, marginBottom: 16 },
    cardTitre: { fontSize: 16, fontWeight: '800', color: C.primaire, marginBottom: 16 },

    champWrap: { marginBottom: 12 },
    champBox: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      borderWidth: 1, borderColor: C.bordure, borderRadius: 12,
      paddingHorizontal: 14, paddingVertical: 12,
      backgroundColor: C.surface2,
    },
    champIconeBox: { width: 28, alignItems: 'center' },
    champLabel: { fontSize: 11, color: C.texteSecondaire, marginBottom: 2 },
    champInput: { fontSize: 15, color: C.texte, padding: 0, margin: 0 },

    hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, paddingLeft: 4 },
    hintTxt: { fontSize: 11, color: C.primaire },

    footer: {
      position: 'absolute', bottom: 0, left: 0, right: 0,
      backgroundColor: C.surface, paddingHorizontal: 16, paddingVertical: 12,
      borderTopWidth: 1, borderTopColor: C.bordure,
    },
    btnEnregistrer: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16,
    },
    btnEnregistrerTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  });
}
