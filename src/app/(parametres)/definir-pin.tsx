import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Platform, StatusBar, Alert, ActivityIndicator, Vibration,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { stockerPIN, verifierPIN, pinDefini } from '../../services/serviceSecurite';

const TOUCHES = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

type Phase = 'saisir' | 'confirmer';

export default function EcranDefinirPIN() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [aPIN, setAPIN] = useState(false);
  const [phase, setPhase] = useState<Phase>('saisir');
  const [pin, setPIN] = useState('');
  const [pinConfirm, setPINConfirm] = useState('');
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => { pinDefini().then(setAPIN); }, []);

  const pinActuel = phase === 'saisir' ? pin : pinConfirm;
  const setterActuel = phase === 'saisir' ? setPIN : setPINConfirm;

  function appuyer(t: string) {
    setErreur('');
    if (t === '⌫') {
      setterActuel(p => p.slice(0, -1));
      return;
    }
    if (t === '') return;
    const suivant = pinActuel + t;
    setterActuel(suivant);

    if (suivant.length === 4) {
      if (phase === 'saisir') {
        setPhase('confirmer');
      } else {
        valider(suivant);
      }
    }
  }

  async function valider(pinSaisi: string) {
    if (pinSaisi !== pin) {
      Vibration.vibrate(200);
      setErreur('Les codes PIN ne correspondent pas. Réessayez.');
      setPIN('');
      setPINConfirm('');
      setPhase('saisir');
      return;
    }
    setChargement(true);
    try {
      await stockerPIN(pin);
      Alert.alert('Code PIN défini ✅', 'Votre code PIN a été enregistré avec succès.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder le PIN.');
      setPIN('');
      setPINConfirm('');
      setPhase('saisir');
    } finally { setChargement(false); }
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Définir un code PIN</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={s.corps}>
        <View style={s.iconBox}>
          <Ionicons name="keypad-outline" size={34} color={C.primaire} />
        </View>

        <Text style={s.titre}>
          {phase === 'saisir' ? 'Choisissez un code PIN à 4 chiffres' : 'Confirmez votre code PIN'}
        </Text>
        <Text style={s.sous}>
          {phase === 'saisir'
            ? 'pour sécuriser vos transactions.'
            : 'Saisissez à nouveau le même code.'}
        </Text>

        <View style={s.pointsRangee}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[s.point, { backgroundColor: i < pinActuel.length ? C.primaire : C.bordure }]} />
          ))}
        </View>

        {!!erreur && <Text style={s.erreur}>{erreur}</Text>}

        {chargement ? (
          <ActivityIndicator size="large" color={C.primaire} style={{ marginTop: 40 }} />
        ) : (
          <View style={s.pave}>
            {TOUCHES.map((t, i) => (
              <TouchableOpacity
                key={i}
                style={[s.touche, t === '' && { opacity: 0, pointerEvents: 'none' }]}
                onPress={() => appuyer(t)}
                activeOpacity={0.7}
                disabled={t === ''}
              >
                {t === '⌫'
                  ? <Ionicons name="backspace-outline" size={22} color={C.texte} />
                  : <Text style={s.toucheTxt}>{t}</Text>
                }
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.surface },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 14,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },

    corps: { flex: 1, alignItems: 'center', paddingTop: 30, paddingHorizontal: 20 },
    iconBox: {
      width: 72, height: 72, borderRadius: 36,
      backgroundColor: C.primaire + '18', justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    },
    titre: { fontSize: 16, fontWeight: '700', color: C.texte, textAlign: 'center', marginBottom: 6 },
    sous: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', marginBottom: 32 },

    pointsRangee: { flexDirection: 'row', gap: 20, marginBottom: 12 },
    point: { width: 16, height: 16, borderRadius: 8 },
    erreur: { fontSize: 13, color: C.erreur, textAlign: 'center', marginBottom: 12 },

    pave: { flexDirection: 'row', flexWrap: 'wrap', width: 280, marginTop: 20 },
    touche: { width: '33.33%', aspectRatio: 1.4, justifyContent: 'center', alignItems: 'center' },
    toucheTxt: { fontSize: 26, fontWeight: '400', color: C.texte },
  });
}
