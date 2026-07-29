import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import BoutonPrincipal from './BoutonPrincipal';

interface Props {
  icone: string;
  placeholder?: string;
  onValidate: (valeur: string) => void;
}

export default function SaisieTexteDoc({ icone, placeholder, onValidate }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const [valeur, setValeur] = useState('');

  function valider() {
    if (!valeur.trim()) { Alert.alert('Requis', 'Veuillez renseigner ce champ.'); return; }
    onValidate(valeur.trim());
  }

  return (
    <KeyboardAvoidingView style={s.conteneur} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.illus}>
        <Ionicons name={icone as any} size={48} color={C.primaire} />
      </View>
      <TextInput
        style={s.input}
        value={valeur}
        onChangeText={setValeur}
        placeholder={placeholder || 'Saisissez la valeur'}
        placeholderTextColor={C.texteFaible}
        autoCapitalize="characters"
        autoFocus
      />
      <BoutonPrincipal titre="Valider" onPress={valider} desactive={!valeur.trim()} style={{ marginTop: 24 }} />
    </KeyboardAvoidingView>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond, padding: 28, alignItems: 'center', justifyContent: 'center' },
    illus: {
      width: 90, height: 90, borderRadius: 45,
      backgroundColor: C.primaire + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 32,
    },
    input: {
      width: '100%', backgroundColor: C.surface, borderRadius: 14,
      borderWidth: 2, borderColor: C.bordure, paddingHorizontal: 16, paddingVertical: 16,
      fontSize: 16, fontWeight: '600', color: C.texte, textAlign: 'center',
    },
  });
}
