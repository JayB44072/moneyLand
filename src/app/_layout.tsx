import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import ChargementIndicateur from '../components/ChargementIndicateur';
import { configurerNotifications } from '../services/serviceNotifications';

SplashScreen.preventAutoHideAsync();

// Initialiser les notifications au démarrage de l'app
configurerNotifications();

function GardeAuth() {
  const { utilisateur, chargement } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (chargement) return;
    SplashScreen.hideAsync();

    const dansAuth = segments[0] === '(auth)';

    if (!utilisateur && !dansAuth) {
      router.replace('/(auth)/connexion');
    } else if (utilisateur && dansAuth) {
      router.replace('/(tabs)');
    }
  }, [utilisateur, chargement, segments]);

  if (chargement) {
    return <ChargementIndicateur message="Chargement..." />;
  }

  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <GardeAuth />
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="transfert"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="notifications"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="historique-transferts" />
            <Stack.Screen name="detail-compte" />
            <Stack.Screen name="ouverture-compte" />
            <Stack.Screen name="demande-credit" />
            <Stack.Screen name="suivi-credit" />
            <Stack.Screen name="assurances" />
            <Stack.Screen name="souscription-assurance" />
            <Stack.Screen name="depot-epargne" />
            <Stack.Screen name="retrait-epargne" />
            <Stack.Screen name="parametres" />
            <Stack.Screen name="depot-mobile-money" />
            <Stack.Screen name="retrait-mobile-money" />
          </Stack>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
