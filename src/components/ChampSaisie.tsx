import React, { useRef, useState } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';

interface Props extends TextInputProps {
  label: string;
  icone?: keyof typeof Ionicons.glyphMap;
  erreur?: string;
  estMotDePasse?: boolean;
}

export default function ChampSaisie({
  label,
  icone,
  erreur,
  estMotDePasse = false,
  value,
  onChangeText,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const [masque, setMasque] = useState(estMotDePasse);
  const inputRef = useRef<TextInput>(null);

  return (
    <View style={styles.conteneur}>
      <Text style={styles.label}>{label}</Text>

      <View style={[styles.champ, !!erreur && styles.champErreur]}>
        {icone && (
          <Ionicons
            name={icone}
            size={20}
            color="#AAAAAA"
            style={{ marginRight: 10 }}
          />
        )}

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          secureTextEntry={masque}
          placeholderTextColor="#CCCCCC"
          underlineColorAndroid="transparent"
          {...rest}
          secureTextEntry={masque}
          cursorColor={Couleurs.primaire}
          selectionColor={Couleurs.primaire}
          style={styles.input}
        />

        {estMotDePasse && (
          <TouchableOpacity
            onPress={() => {
              setMasque(m => !m);
              setTimeout(() => inputRef.current?.focus(), 50);
            }}
          >
            <Ionicons
              name={masque ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#AAAAAA"
            />
          </TouchableOpacity>
        )}
      </View>

      {!!erreur && <Text style={styles.erreur}>{erreur}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555555',
    marginBottom: 8,
  },
  champ: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: '#FAFAFA',
  },
  champErreur: {
    borderColor: Couleurs.erreur,
  },
  input: {
    flex: 1,
    height: 40,
    fontSize: 15,
    color: '#111111',
    padding: 0,
    margin: 0,
  },
  erreur: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
});
