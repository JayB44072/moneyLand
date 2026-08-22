import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Modal, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import { authApi } from '../services/api/endpoints';

const LONGUEUR_PIN = 4;

/**
 * Confirmation par code secret avant une action sensible.
 *
 * Le code est vérifié par le serveur et jamais conservé : ni en mémoire au-delà
 * de la saisie, ni en cache. Un téléphone laissé déverrouillé sur une table ne
 * doit pas suffire à consulter un solde ou à lancer un virement.
 */
export default function ModaleSecret({
  visible, titre, message, onConfirme, onAnnule,
}: {
  visible: boolean;
  titre: string;
  /** Ce que le sociétaire s'apprête à faire — affiché avant la saisie. */
  message: string;
  onConfirme: () => void;
  onAnnule: () => void;
}) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const [pin, setPin] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const champ = useRef<TextInput>(null);

  useEffect(() => {
    if (visible) {
      setPin('');
      setErreur('');
      // Le clavier s'ouvre seul : la modale n'a qu'un champ, demander un
      // appui supplémentaire pour l'atteindre n'apporte rien.
      const t = setTimeout(() => champ.current?.focus(), 250);
      return () => clearTimeout(t);
    }
  }, [visible]);

  async function verifier(code: string) {
    setEnCours(true);
    setErreur('');
    try {
      const res = await authApi.verifierCodePin(code);
      if (res.succes) {
        onConfirme();
        return;
      }
      setPin('');
      setErreur(res.erreur);
      champ.current?.focus();
    } finally {
      setEnCours(false);
    }
  }

  function saisir(valeur: string) {
    const chiffres = valeur.replace(/\D/g, '').slice(0, LONGUEUR_PIN);
    setPin(chiffres);
    if (erreur) setErreur('');
    // La vérification part dès le dernier chiffre : un bouton « Valider »
    // serait un appui de plus pour une saisie de longueur connue.
    if (chiffres.length === LONGUEUR_PIN) verifier(chiffres);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onAnnule}>
      <KeyboardAvoidingView
        style={s.voile}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.carte}>
          <View style={s.icone}>
            <Ionicons name="lock-closed-outline" size={24} color={C.primaire} />
          </View>

          <Text style={s.titre}>{titre}</Text>
          <Text style={s.message}>{message}</Text>

          <View style={s.pastilles}>
            {Array.from({ length: LONGUEUR_PIN }).map((_, i) => (
              <View
                key={i}
                style={[
                  s.pastille,
                  i < pin.length && s.pastillePleine,
                  !!erreur && s.pastilleErreur,
                ]}
              />
            ))}
          </View>

          {/* Champ invisible : les pastilles ci-dessus tiennent lieu
              d'affichage, le code n'apparaît jamais en clair. */}
          <TextInput
            ref={champ}
            value={pin}
            onChangeText={saisir}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={LONGUEUR_PIN}
            editable={!enCours}
            style={s.champInvisible}
            accessibilityLabel="Code secret à quatre chiffres"
          />

          {enCours && <ActivityIndicator color={C.primaire} style={{ marginTop: 14 }} />}
          {!!erreur && !enCours && <Text style={s.erreur}>{erreur}</Text>}

          <TouchableOpacity style={s.annuler} onPress={onAnnule} disabled={enCours}>
            <Text style={s.annulerTxt}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    voile: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'center',
      paddingHorizontal: 28,
    },
    carte: {
      backgroundColor: C.surface,
      borderRadius: 20,
      paddingVertical: 26,
      paddingHorizontal: 22,
      alignItems: 'center',
    },
    icone: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: C.primaire + '18',
      justifyContent: 'center', alignItems: 'center',
      marginBottom: 14,
    },
    titre: { fontSize: 17, fontWeight: '800', color: C.texte, textAlign: 'center' },
    message: {
      fontSize: 13, color: C.texteSecondaire, textAlign: 'center',
      marginTop: 6, lineHeight: 19,
    },
    pastilles: { flexDirection: 'row', gap: 14, marginTop: 22 },
    pastille: {
      width: 15, height: 15, borderRadius: 8,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    pastillePleine: { backgroundColor: C.primaire, borderColor: C.primaire },
    pastilleErreur: { borderColor: '#dc2626' },
    champInvisible: {
      position: 'absolute', opacity: 0, height: 1, width: 1,
    },
    erreur: {
      fontSize: 12, color: '#dc2626', marginTop: 14,
      textAlign: 'center', fontWeight: '600',
    },
    annuler: { marginTop: 20, paddingVertical: 8, paddingHorizontal: 20 },
    annulerTxt: { fontSize: 14, fontWeight: '600', color: C.texteFaible },
  });
}
