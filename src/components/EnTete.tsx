import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';

interface Props {
  titre: string;
  afficherRetour?: boolean;
  actionDroite?: React.ReactNode;
  transparent?: boolean;
}

export default function EnTete({ titre, afficherRetour = false, actionDroite, transparent = false }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { C } = useTheme();

  return (
    <View
      style={[
        styles.conteneur,
        { paddingTop: insets.top + 8 },
        !transparent && [styles.fond, { backgroundColor: C.entete }],
      ]}
    >
      <View style={styles.rangee}>
        {afficherRetour ? (
          <TouchableOpacity onPress={() => router.back()} style={styles.boutonRetour}>
            <Ionicons name="arrow-back-outline" size={24} color={C.texte} />
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder} />
        )}
        <Text style={[styles.titre, { color: C.texte }]} numberOfLines={1}>
          {titre}
        </Text>
        <View style={styles.placeholder}>{actionDroite}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  fond: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  rangee: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  boutonRetour: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  titre: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
  },
  placeholder: {
    width: 40,
    alignItems: 'flex-end',
  },
});
