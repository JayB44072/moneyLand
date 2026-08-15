import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing } from 'react-native';

const { width, height } = Dimensions.get('window');

interface Props {
  couleur?: string;
}

export default function FormesDecoratives({ couleur = '#1A6B2F' }: Props) {
  const rotation1 = useRef(new Animated.Value(0)).current;
  const rotation2 = useRef(new Animated.Value(0)).current;
  const flotte1 = useRef(new Animated.Value(0)).current;
  const flotte2 = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotation1, {
        toValue: 1, duration: 25000, easing: Easing.linear, useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.timing(rotation2, {
        toValue: 1, duration: 35000, easing: Easing.linear, useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(flotte1, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(flotte1, { toValue: 0, duration: 4000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(flotte2, { toValue: 1, duration: 5000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(flotte2, { toValue: 0, duration: 5000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.8, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  const spin1 = rotation1.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const spin2 = rotation2.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const moveY1 = flotte1.interpolate({ inputRange: [0, 1], outputRange: [0, -12] });
  const moveY2 = flotte2.interpolate({ inputRange: [0, 1], outputRange: [0, 10] });

  return (
    <View style={s.conteneur} pointerEvents="none">
      {/* Cercle halo en haut à droite */}
      <Animated.View
        style={[s.halo, {
          top: -60, right: -40,
          width: 180, height: 180,
          backgroundColor: couleur,
          opacity: 0.04,
          transform: [{ scale: pulse }],
        }]}
      />

      {/* Anneau flottant */}
      <Animated.View
        style={[s.anneau, {
          top: height * 0.15, right: 20,
          width: 50, height: 50,
          borderColor: couleur,
          opacity: 0.08,
          transform: [{ rotate: spin1 }, { translateY: moveY1 }],
        }]}
      />

      {/* Petit losange */}
      <Animated.View
        style={[s.losange, {
          top: height * 0.35, left: 16,
          width: 18, height: 18,
          backgroundColor: couleur,
          opacity: 0.06,
          transform: [{ rotate: '45deg' }, { translateY: moveY2 }, { scale: pulse }],
        }]}
      />

      {/* Cercle plein petit */}
      <Animated.View
        style={[s.cercle, {
          top: height * 0.55, right: 30,
          width: 10, height: 10,
          backgroundColor: couleur,
          opacity: 0.07,
          transform: [{ translateY: moveY1 }],
        }]}
      />

      {/* Anneau fin bas gauche */}
      <Animated.View
        style={[s.anneau, {
          bottom: height * 0.2, left: -10,
          width: 70, height: 70,
          borderColor: couleur,
          borderWidth: 1,
          opacity: 0.05,
          transform: [{ rotate: spin2 }, { translateY: moveY2 }],
        }]}
      />

      {/* Points décoratifs */}
      <View style={[s.point, { top: height * 0.25, left: 40, backgroundColor: couleur, opacity: 0.05 }]} />
      <View style={[s.point, { top: height * 0.45, right: 55, backgroundColor: couleur, opacity: 0.04 }]} />
      <View style={[s.point, { bottom: height * 0.15, left: 60, backgroundColor: couleur, opacity: 0.06 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    overflow: 'hidden',
  },
  halo: {
    position: 'absolute',
    borderRadius: 999,
  },
  anneau: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
  },
  losange: {
    position: 'absolute',
    borderRadius: 3,
  },
  cercle: {
    position: 'absolute',
    borderRadius: 999,
  },
  point: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
  },
});
