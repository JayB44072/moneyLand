import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

interface Props {
  titre: string;
  onPress: () => void;
  chargement?: boolean;
  variante?: 'plein' | 'contour';
  desactive?: boolean;
  style?: ViewStyle;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function BoutonPrincipal({
  titre,
  onPress,
  chargement = false,
  variante = 'plein',
  desactive = false,
  style,
}: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const echelle = useSharedValue(1);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }],
  }));

  function handlePressIn() { echelle.value = withSpring(0.96); }
  function handlePressOut() { echelle.value = withSpring(1); }

  const estPlein = variante === 'plein';

  return (
    <AnimatedTouchable
      style={[
        s.bouton,
        estPlein ? s.plein : s.contour,
        (desactive || chargement) && s.desactive,
        styleAnime,
        style,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={desactive || chargement}
      activeOpacity={0.9}
    >
      {chargement ? (
        <ActivityIndicator color={estPlein ? '#fff' : C.primaire} size="small" />
      ) : (
        <Text style={[s.texte, !estPlein && s.texteContour]}>{titre}</Text>
      )}
    </AnimatedTouchable>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    bouton: {
      height: 52,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
    },
    plein: { backgroundColor: C.primaire },
    contour: {
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderColor: C.primaire,
    },
    desactive: { opacity: 0.6 },
    texte: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
    texteContour: { color: C.primaire },
  });
}
