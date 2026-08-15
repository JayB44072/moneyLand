import React, { useRef, useState, useEffect } from 'react';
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
import { useTheme } from '../contexts/ThemeContext';

const HAUTEUR_CHAMP = 58;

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
  const [focus, setFocus] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const animFocus = useRef(new Animated.Value(0)).current;

  const actif = focus || !!value;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(anim, {
        toValue: actif ? 1 : 0,
        damping: 14, stiffness: 200, mass: 0.5,
        useNativeDriver: false,
      }),
      Animated.spring(animFocus, {
        toValue: focus ? 1 : 0,
        damping: 16, stiffness: 250, mass: 0.6,
        useNativeDriver: false,
      }),
    ]).start();
  }, [focus, actif]);

  const labelY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -(HAUTEUR_CHAMP / 2 - 1)],
  });

  const labelTaille = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [15, 12],
  });

  const labelCouleur = animFocus.interpolate({
    inputRange: [0, 1],
    outputRange: [erreur ? C.erreur : '#999', erreur ? C.erreur : C.primaire],
  });

  const couleurBordure = animFocus.interpolate({
    inputRange: [0, 1],
    outputRange: [erreur ? C.erreur : '#E0E0E0', erreur ? C.erreur : C.primaire],
  });

  const largeurBordure = animFocus.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2],
  });

  const ombreOpacite = animFocus.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.12],
  });

  const iconeScale = animFocus.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.1],
  });

  return (
    <View style={styles.conteneur}>
      <Animated.View style={[
        styles.enveloppe,
        { borderColor: couleurBordure, borderWidth: largeurBordure },
      ]}>
        {/* Halo lumineux au focus */}
        <Animated.View
          style={[styles.eclat, { opacity: ombreOpacite, shadowColor: erreur ? C.erreur : C.primaire }]}
          pointerEvents="none"
        />

        <TouchableOpacity
          style={styles.interieur}
          activeOpacity={1}
          onPress={() => inputRef.current?.focus()}
        >
          {icone && (
            <Animated.View style={[
              styles.iconeConteneur,
              { backgroundColor: focus ? C.primaire + '12' : '#F5F5F5', transform: [{ scale: iconeScale }] },
            ]}>
              <Ionicons name={icone} size={18} color={focus ? C.primaire : '#BDBDBD'} />
            </Animated.View>
          )}

          <View style={styles.champConteneur}>
            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={onChangeText}
              onFocus={e => { setFocus(true); onFocus?.(e); }}
              onBlur={e => { setFocus(false); onBlur?.(e); }}
              secureTextEntry={masque}
              placeholderTextColor="transparent"
              underlineColorAndroid="transparent"
              {...rest}
              cursorColor={C.primaire}
              selectionColor={C.primaire + '40'}
              style={styles.input}
            />
          </View>

          {estMotDePasse && (
            <TouchableOpacity
              onPress={() => {
                setMasque(m => !m);
                setTimeout(() => inputRef.current?.focus(), 50);
              }}
              style={styles.oeilBouton}
            >
              <Ionicons
                name={masque ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={focus ? C.primaire : '#BDBDBD'}
              />
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        {/* Label flottant — positionné en absolu pour monter sur la bordure */}
        <Animated.View
          style={[
            styles.labelConteneur,
            {
              transform: [{ translateY: labelY }],
              left: icone ? 60 : 14,
            },
          ]}
          pointerEvents="none"
        >
          <Animated.View style={[styles.labelFond, { opacity: anim }]} />
          <Animated.Text
            style={[
              styles.labelTexte,
              { fontSize: labelTaille, color: labelCouleur },
            ]}
            numberOfLines={1}
          >
            {label}
          </Animated.Text>
        </Animated.View>
      </Animated.View>

      {!!erreur && (
        <View style={styles.erreurLigne}>
          <Ionicons name="alert-circle" size={13} color={C.erreur} />
          <Text style={[styles.erreur, { color: C.erreur }]}>{erreur}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    marginBottom: 20,
  },
  enveloppe: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    height: HAUTEUR_CHAMP,
    justifyContent: 'center',
  },
  eclat: {
    position: 'absolute', top: -2, left: -2, right: -2, bottom: -2,
    borderRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 14,
    shadowOpacity: 1,
    elevation: 4,
    backgroundColor: 'transparent',
  },
  interieur: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: '100%',
  },
  iconeConteneur: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  champConteneur: {
    flex: 1,
    justifyContent: 'center',
    height: '100%',
  },
  input: {
    fontSize: 15,
    color: '#1A1A1A',
    padding: 0,
    margin: 0,
    fontWeight: '500',
    height: '100%',
  },
  labelConteneur: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  labelFond: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 3,
    marginTop: -1,
    backgroundColor: '#FFFFFF',
  },
  labelTexte: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  oeilBouton: {
    padding: 6,
    marginLeft: 4,
  },
  erreurLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    marginLeft: 6,
  },
  erreur: {
    fontSize: 12,
    fontWeight: '500',
  },
});
