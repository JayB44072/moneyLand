import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

interface Props {
  message?: string;
}

export default function ChargementIndicateur({ message }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  return (
    <View style={s.conteneur}>
      <ActivityIndicator size="large" color={C.primaire} />
      {message && <Text style={s.message}>{message}</Text>}
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: C.fond,
    },
    message: {
      marginTop: 12,
      fontSize: 14,
      color: C.texteSecondaire,
    },
  });
}
