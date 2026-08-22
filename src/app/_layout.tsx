import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { LangueProvider } from '../contexts/LangueContext';
import ChargementIndicateur from '../components/ChargementIndicateur';
import { configurerNotifications } from '../services/serviceNotifications';
import { demarrerReprise } from '../services/serviceReprise';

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
  // Sans cette reprise, une opération saisie hors réseau resterait
  // indéfiniment dans la file locale : le sociétaire croirait son dépôt
  // enregistré alors que rien n'aurait quitté le téléphone.
  //
  // Démarrée dans un effet, et non au chargement du module : une erreur
  // survenue à l'import — module natif absent d'un ancien build, par
  // exemple — refermerait l'application sur son écran de démarrage.
  useEffect(() => {
    try {
      demarrerReprise();
    } catch (e) {
      console.warn('reprise hors ligne indisponible :', e);
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
        <LangueProvider>
        <AuthProvider>
          <GardeAuth />
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="(paiements)/transfert"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="(notifications)/notifications"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="(notifications)/notifications-detail" />
            <Stack.Screen
              name="(notifications)/file-attente"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            {/* Assistance — accessible depuis l'en-tête de tous les écrans principaux */}
            <Stack.Screen
              name="(assistance)/assistant"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            {/* Comptes */}
            <Stack.Screen name="(comptes)/historique-transferts" />
            <Stack.Screen name="(comptes)/detail-compte" />
            <Stack.Screen name="(comptes)/detail-transaction" />
            <Stack.Screen name="(comptes)/ouverture-compte" />
            {/* Crédits */}
            <Stack.Screen name="(credits)/demande-credit" />
            <Stack.Screen name="(credits)/suivi-credit" />
            {/* Assurances */}
            <Stack.Screen name="(assurances)/assurances" />
            <Stack.Screen name="(assurances)/souscription-assurance" />
            <Stack.Screen name="(assurances)/mon-assurance" />
            <Stack.Screen name="(assurances)/declarer-sinistre" />
            {/* Épargne */}
            <Stack.Screen name="(epargne)/depot-epargne" />
            <Stack.Screen name="(epargne)/retrait-epargne" />
            {/* Paiements */}
            <Stack.Screen name="(paiements)/depot-mobile-money" />
            <Stack.Screen name="(paiements)/retrait-mobile-money" />
            <Stack.Screen name="(paiements)/creation-tontine" />
            <Stack.Screen name="(paiements)/tontine-detail" />
            <Stack.Screen name="(paiements)/tontine-chat" />
            <Stack.Screen
              name="(paiements)/tontine-invitation"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="(paiements)/payer-qr" />
            <Stack.Screen name="(paiements)/mon-qr-code" />
            {/* Paramètres */}
            <Stack.Screen name="(parametres)/parametres" />
            <Stack.Screen name="(parametres)/informations-perso" />
            <Stack.Screen name="(parametres)/securite" />
            <Stack.Screen name="(parametres)/changer-mdp" />
            <Stack.Screen name="(parametres)/definir-pin" />
            <Stack.Screen name="(parametres)/config-biometrie" />
            <Stack.Screen name="(parametres)/langues" />
            <Stack.Screen name="(parametres)/prefs-appli" />
            <Stack.Screen name="(parametres)/notifs-prefs" />
            <Stack.Screen name="(parametres)/centre-aide" />
            <Stack.Screen name="(parametres)/nous-joindre" />
            <Stack.Screen name="(parametres)/modifier-profil" />
            {/* Collectes journalières */}
            <Stack.Screen name="(collectes)/collectes" />
            <Stack.Screen name="(collectes)/collectes-enregistrer" />
            <Stack.Screen name="(collectes)/collectes-historique" />
            <Stack.Screen name="(collectes)/collectes-detail" />
            <Stack.Screen name="(collectes)/collectes-objectifs" />
            <Stack.Screen name="(collectes)/collectes-calendrier" />
            <Stack.Screen name="(collectes)/collectes-stats" />
            <Stack.Screen name="(collectes)/collectes-params" />
            {/* Parts sociales */}
            <Stack.Screen name="(parts)/parts-sociales" />
            <Stack.Screen name="(parts)/parts-souscrire" />
            <Stack.Screen name="(parts)/parts-historique" />
            <Stack.Screen name="(parts)/parts-detail-souscription" />
            <Stack.Screen name="(parts)/parts-dividendes" />
            <Stack.Screen name="(parts)/parts-detail-dividende" />
            <Stack.Screen name="(parts)/parts-attestation" />
            <Stack.Screen name="(parts)/parts-evolution" />
            {/* Fonds de solidarité */}
            <Stack.Screen name="(fonds)/fonds-solidarite" />
            <Stack.Screen name="(fonds)/fonds-contribuer" />
            <Stack.Screen name="(fonds)/fonds-historique" />
            <Stack.Screen name="(fonds)/fonds-demande" />
            <Stack.Screen name="(fonds)/fonds-mes-demandes" />
            <Stack.Screen name="(fonds)/fonds-detail-demande" />
            <Stack.Screen name="(fonds)/fonds-eligibilite" />
            <Stack.Screen name="(fonds)/fonds-stats" />
          </Stack>
        </AuthProvider>
        </LangueProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
