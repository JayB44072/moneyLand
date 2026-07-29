import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';

export function SkeletonBox({
  largeur,
  hauteur,
  rayon = 8,
  style,
}: {
  largeur?: number | string;
  hauteur: number;
  rayon?: number;
  style?: ViewStyle;
}) {
  const anim = useRef(new Animated.Value(0.3));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim.current, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(anim.current, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: largeur ?? '100%',
          height: hauteur,
          borderRadius: rayon,
          backgroundColor: '#D0D0D0',
          opacity: anim.current,
        } as any,
        style,
      ]}
    />
  );
}

export function SkeletonLine({
  largeur = '100%',
  style,
}: {
  largeur?: number | string;
  style?: ViewStyle;
}) {
  return <SkeletonBox largeur={largeur} hauteur={12} rayon={6} style={style} />;
}

export function SkeletonCard({
  style,
  children,
}: {
  style?: ViewStyle;
  children: React.ReactNode;
}) {
  return <View style={[sk.card, style]}>{children}</View>;
}

export function SkeletonSep({ hauteur = 16 }: { hauteur?: number }) {
  return <View style={{ height: hauteur }} />;
}

const sk = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
});
