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
import { useTheme } from '../contexts/ThemeContext';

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
  const { C } = useTheme();
  const [masque, setMasque] = useState(estMotDePasse);
  const inputRef = useRef<TextInput>(null);

  return (
    <View style={styles.conteneur}>
      <Text style={[styles.label, { color: C.texteSecondaire }]}>{label}</Text>

      <View style={[
        styles.champ,
        { backgroundColor: C.surface2, borderColor: C.bordure },
        !!erreur && { borderColor: C.erreur },
      ]}>
        {icone && (
          <Ionicons
            name={icone}
            size={20}
            color={C.texteFaible}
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
          placeholderTextColor={C.texteFaible}
          underlineColorAndroid="transparent"
          {...rest}
          cursorColor={C.primaire}
          selectionColor={C.primaire}
          style={[styles.input, { color: C.texte }]}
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
              color={C.texteFaible}
            />
          </TouchableOpacity>
        )}
      </View>

      {!!erreur && <Text style={[styles.erreur, { color: C.erreur }]}>{erreur}</Text>}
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
    marginBottom: 8,
  },
  champ: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  input: {
    flex: 1,
    height: 40,
    fontSize: 15,
    padding: 0,
    margin: 0,
  },
  erreur: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
});
