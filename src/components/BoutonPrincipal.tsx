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

// Ressort raide et peu amorti : le bouton s'enfonce instantanément et revient
// sans rebondir. Le réglage par défaut de Reanimated est trop mou — il donne
// l'impression que l'interface réfléchit avant de répondre.
const RESSORT = { damping: 15, stiffness: 400, mass: 0.5 };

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

  function handlePressIn() { echelle.value = withSpring(0.96, RESSORT); }
  function handlePressOut() { echelle.value = withSpring(1, RESSORT); }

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
      height: 54,
      // Coins très arrondis : la forme en galet se touche mieux qu'un
      // rectangle et donne le ton du reste de l'interface.
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
    },
    plein: {
      backgroundColor: C.primaire,
      // Ombre teintée de la couleur du bouton : il paraît posé sur l'écran,
      // pas collé dedans.
      shadowColor: C.primaire,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.32,
      shadowRadius: 14,
      elevation: 8,
    },
    contour: {
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderColor: C.primaire,
    },
    desactive: { opacity: 0.6 },
    // Typographie lourde et resserrée : le libellé porte l'action.
    texte: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
    texteContour: { color: C.primaire },
  });
}
