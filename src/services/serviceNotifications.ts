import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationsApi } from './api/endpoints';

const CLE_PREFS_NOTIFS = '@ml_notifs_prefs';

// Préférences de notification définies par l'utilisateur (écran Notifications)
async function prefsNotifs(): Promise<Record<string, boolean>> {
  try {
    const v = await AsyncStorage.getItem(CLE_PREFS_NOTIFS);
    return v ? JSON.parse(v) : {};
  } catch {
    return {};
  }
}

// Configure le comportement d'affichage des notifications quand l'app est ouverte
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function configurerNotifications(): Promise<void> {
  try {
    // Créer le canal Android (obligatoire API 26+)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('transactions', {
        name: 'Transactions',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1A6B2F',
      });
      await Notifications.setNotificationChannelAsync('securite', {
        name: 'Sécurité',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500],
        lightColor: '#FF6F00',
      });
      await Notifications.setNotificationChannelAsync('general', {
        name: 'Général',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    // Demander la permission (iOS / Android 13+)
    const { status: existant } = await Notifications.getPermissionsAsync();
    let statut = existant;
    if (existant !== 'granted') {
      const rep = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      statut = rep.status;
    }

    // Enregistre le jeton Expo Push auprès du backend : c'est lui qui permet
    // au serveur de prévenir ce téléphone (compte validé, dépôt reçu…).
    if (statut === 'granted' && Device.isDevice) {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (projectId) {
        const { data: jeton } = await Notifications.getExpoPushTokenAsync({ projectId });
        await notificationsApi.enregistrerJeton(
          jeton,
          Platform.OS === 'ios' ? 'ios' : 'android',
        );
      }
    }
  } catch {
    // Silencieux — les notifications sont optionnelles
  }
}

export async function envoyerNotifLocale(params: {
  titre: string;
  message: string;
  canal?: 'transactions' | 'securite' | 'general';
  categorie?: 'transacs' | 'offres' | 'maj' | 'rappels';
}): Promise<void> {
  try {
    // Respecte les préférences de l'utilisateur (les alertes de sécurité passent toujours)
    if (params.canal !== 'securite') {
      const prefs = await prefsNotifs();
      if (prefs.push === false) return; // interrupteur maître désactivé
      const cat = params.categorie ?? (params.canal === 'transactions' ? 'transacs' : 'maj');
      if (cat && prefs[cat] === false) return;
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: params.titre,
        body: params.message,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        ...(Platform.OS === 'android' && {
          channelId: params.canal ?? 'transactions',
        }),
      },
      trigger: null, // Immédiat
    });
  } catch {
    // Silencieux
  }
}
