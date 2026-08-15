import React from 'react';
import { Pressable, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

/**
 * Enveloppe tactile — tout ce qui se touche répond au doigt.
 *
 * Le ressort est volontairement raide et peu amorti : l'élément s'enfonce
 * instantanément et revient sans osciller. C'est ce qui donne l'impression
 * que l'interface répond avant même qu'on ait fini d'appuyer, plutôt que de
 * jouer une animation après coup.
 *
 * `intensite` règle l'enfoncement : une petite carte supporte 0.97, un gros
 * bloc a besoin de moins (0.98) pour ne pas paraître sauter.
 */
const RESSORT = { damping: 15, stiffness: 400, mass: 0.5 };

interface Props {
  onPress?: () => void;
  onLongPress?: () => void;
  desactive?: boolean;
  intensite?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export default function Tactile({
  onPress,
  onLongPress,
  desactive = false,
  intensite = 0.97,
  style,
  children,
}: Props) {
  const echelle = useSharedValue(1);
  const opacite = useSharedValue(1);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }],
    opacity: opacite.value,
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={desactive}
      onPressIn={() => {
        echelle.value = withSpring(intensite, RESSORT);
        opacite.value = withSpring(0.92, RESSORT);
      }}
      onPressOut={() => {
        echelle.value = withSpring(1, RESSORT);
        opacite.value = withSpring(1, RESSORT);
      }}
    >
      <Animated.View style={[style, styleAnime]}>{children}</Animated.View>
    </Pressable>
  );
}
