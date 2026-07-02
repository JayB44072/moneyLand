import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
  Animated,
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
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const [focusse, setFocusse] = useState(false);
  const [visible, setVisible] = useState(!estMotDePasse);
  const labelAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  function gererFocus(e: any) {
    setFocusse(true);
    Animated.timing(labelAnim, { toValue: 1, duration: 150, useNativeDriver: false }).start();
    onFocus?.(e);
  }

  function gererBlur(e: any) {
    setFocusse(false);
    if (!value) {
      Animated.timing(labelAnim, { toValue: 0, duration: 150, useNativeDriver: false }).start();
    }
    onBlur?.(e);
  }

  const labelTop = labelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, -8] });
  const labelSize = labelAnim.interpolate({ inputRange: [0, 1], outputRange: [15, 12] });
  const labelColor = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Couleurs.texteSecondaire, focusse ? Couleurs.primaire : Couleurs.texteSecondaire],
  });

  return (
    <View style={styles.conteneur}>
      <View
        style={[
          styles.champ,
          focusse && styles.champFocus,
          !!erreur && styles.champErreur,
        ]}
      >
        {icone && (
          <Ionicons
            name={icone}
            size={20}
            color={focusse ? Couleurs.primaire : Couleurs.texteSecondaire}
            style={styles.icone}
          />
        )}
        <View style={styles.inputConteneur}>
          <Animated.Text
            style={[
              styles.label,
              {
                top: labelTop,
                fontSize: labelSize,
                color: labelColor,
                left: icone ? 0 : 4,
              },
            ]}
          >
            {label}
          </Animated.Text>
          <TextInput
            style={styles.input}
            value={value}
            onFocus={gererFocus}
            onBlur={gererBlur}
            secureTextEntry={estMotDePasse && !visible}
            placeholderTextColor="transparent"
            {...rest}
          />
        </View>
        {estMotDePasse && (
          <TouchableOpacity onPress={() => setVisible(v => !v)} style={styles.oeil}>
            <Ionicons
              name={visible ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={Couleurs.texteSecondaire}
            />
          </TouchableOpacity>
        )}
      </View>
      {!!erreur && <Text style={styles.texteErreur}>{erreur}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    marginBottom: 16,
  },
  champ: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
    borderRadius: 12,
    backgroundColor: Couleurs.blanc,
    paddingHorizontal: 12,
    minHeight: 56,
  },
  champFocus: {
    borderColor: Couleurs.primaire,
  },
  champErreur: {
    borderColor: Couleurs.erreur,
  },
  icone: {
    marginRight: 8,
  },
  inputConteneur: {
    flex: 1,
    position: 'relative',
    paddingTop: 12,
  },
  label: {
    position: 'absolute',
    backgroundColor: 'transparent',
    fontWeight: '500',
  },
  input: {
    fontSize: 15,
    color: Couleurs.texte,
    paddingVertical: 4,
    paddingTop: 8,
  },
  oeil: {
    padding: 4,
  },
  texteErreur: {
    color: Couleurs.erreur,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 12,
  },
});
