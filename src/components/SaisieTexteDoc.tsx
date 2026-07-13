import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import BoutonPrincipal from './BoutonPrincipal';

interface Props {
  icone: string;
  placeholder?: string;
  onValidate: (valeur: string) => void;
}

export default function SaisieTexteDoc({ icone, placeholder, onValidate }: Props) {
  const [valeur, setValeur] = useState('');

  function valider() {
    if (!valeur.trim()) { Alert.alert('Requis', 'Veuillez renseigner ce champ.'); return; }
    onValidate(valeur.trim());
  }

  return (
    <KeyboardAvoidingView style={s.conteneur} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.illus}>
        <Ionicons name={icone as any} size={48} color={Couleurs.primaire} />
      </View>
      <TextInput
        style={s.input}
        value={valeur}
        onChangeText={setValeur}
        placeholder={placeholder || 'Saisissez la valeur'}
        placeholderTextColor="#AAAAAA"
        autoCapitalize="characters"
        autoFocus
      />
      <BoutonPrincipal titre="Valider" onPress={valider} desactive={!valeur.trim()} style={{ marginTop: 24 }} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA', padding: 28, alignItems: 'center', justifyContent: 'center' },
  illus: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center', marginBottom: 32,
  },
  input: {
    width: '100%', backgroundColor: '#fff', borderRadius: 14,
    borderWidth: 2, borderColor: '#DDD', paddingHorizontal: 16, paddingVertical: 16,
    fontSize: 16, fontWeight: '600', color: '#111', textAlign: 'center',
  },
});
