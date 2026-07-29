import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { changerMotDePasse } from '../../services/serviceSecurite';

function ChampSecret({ label, valeur, onChange, C }: {
  label: string; valeur: string; onChange: (v: string) => void; C: PaletteTheme;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: C.texteSecondaire, marginBottom: 7 }}>{label}</Text>
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 14,
        borderWidth: 1.5, borderColor: C.bordure,
      }}>
        <Ionicons name="lock-closed-outline" size={18} color={C.texteFaible} style={{ marginRight: 10 }} />
        <TextInput
          style={{ flex: 1, fontSize: 14, color: C.texte }}
          value={valeur}
          onChangeText={onChange}
          secureTextEntry={!visible}
          autoCapitalize="none"
          placeholderTextColor={C.texteFaible}
          placeholder="••••••••"
        />
        <TouchableOpacity onPress={() => setVisible(v => !v)} hitSlop={8}>
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.texteSecondaire} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function force(mdp: string, couleurPrimaire: string): { niveau: number; label: string; couleur: string } {
  if (mdp.length === 0) return { niveau: 0, label: '', couleur: '#E0E0E0' };
  let score = 0;
  if (mdp.length >= 8) score++;
  if (/[A-Z]/.test(mdp)) score++;
  if (/[0-9]/.test(mdp)) score++;
  if (/[^A-Za-z0-9]/.test(mdp)) score++;
  if (score <= 1) return { niveau: 1, label: 'Faible', couleur: '#E53935' };
  if (score === 2) return { niveau: 2, label: 'Moyen', couleur: '#FB8C00' };
  if (score === 3) return { niveau: 3, label: 'Fort', couleur: couleurPrimaire };
  return { niveau: 4, label: 'Très fort', couleur: '#1B5E20' };
}

export default function EcranChangerMdp() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const { utilisateur } = useAuth();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [ancien, setAncien] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirm, setConfirm] = useState('');
  const [chargement, setChargement] = useState(false);

  const forceMdp = force(nouveau, C.primaire);

  async function enregistrer() {
    if (nouveau.length < 6) { Alert.alert('Trop court', 'Le mot de passe doit faire au moins 6 caractères.'); return; }
    if (nouveau !== confirm) { Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.'); return; }
    setChargement(true);
    try {
      await changerMotDePasse(utilisateur!.telephone, ancien, nouveau);
      Alert.alert('Succès ✅', 'Mot de passe modifié avec succès.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Mot de passe actuel incorrect.');
    } finally { setChargement(false); }
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Changer le mot de passe</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        <View style={s.iconSection}>
          <View style={s.bigIcon}>
            <Ionicons name="lock-closed-outline" size={32} color={C.primaire} />
          </View>
          <Text style={s.iconDesc}>Utilisez un mot de passe fort pour{'\n'}protéger votre compte.</Text>
        </View>

        <ChampSecret label="Mot de passe actuel" valeur={ancien} onChange={setAncien} C={C} />
        <ChampSecret label="Nouveau mot de passe" valeur={nouveau} onChange={setNouveau} C={C} />

        {nouveau.length > 0 && (
          <View style={s.forceWrap}>
            <View style={s.forceBarres}>
              {[1, 2, 3, 4].map(n => (
                <View key={n} style={[s.forceBarre, { backgroundColor: n <= forceMdp.niveau ? forceMdp.couleur : C.bordure }]} />
              ))}
            </View>
            <Text style={[s.forceLabel, { color: forceMdp.couleur }]}>{forceMdp.label}</Text>
          </View>
        )}

        <ChampSecret label="Confirmer le nouveau mot de passe" valeur={confirm} onChange={setConfirm} C={C} />

        <TouchableOpacity style={s.btn} onPress={enregistrer} disabled={chargement}>
          {chargement
            ? <ActivityIndicator color="#fff" />
            : <>
                <Ionicons name="checkmark-outline" size={18} color="#fff" />
                <Text style={s.btnTxt}>Mettre à jour le mot de passe</Text>
              </>
          }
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
    scrollContenu: { padding: 20, paddingBottom: 60 },

    iconSection: { alignItems: 'center', marginBottom: 28 },
    bigIcon: {
      width: 72, height: 72, borderRadius: 36,
      backgroundColor: C.primaire + '18', justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    iconDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20 },

    forceWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16, marginTop: -8 },
    forceBarres: { flexDirection: 'row', gap: 5, flex: 1 },
    forceBarre: { flex: 1, height: 4, borderRadius: 2 },
    forceLabel: { fontSize: 12, fontWeight: '700', minWidth: 60, textAlign: 'right' },

    btn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16, marginTop: 12,
    },
    btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
  });
}
