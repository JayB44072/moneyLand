import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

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
        sound: 'default',
      });
      await Notifications.setNotificationChannelAsync('securite', {
        name: 'Sécurité',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500],
        lightColor: '#FF6F00',
        sound: 'default',
      });
      await Notifications.setNotificationChannelAsync('general', {
        name: 'Général',
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: 'default',
      });
    }

    // Demander la permission (iOS / Android 13+)
    const { status: existant } = await Notifications.getPermissionsAsync();
    if (existant !== 'granted') {
      await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
    }
  } catch {
    // Silencieux — les notifications sont optionnelles
  }
}

export async function envoyerNotifLocale(params: {
  titre: string;
  message: string;
  canal?: 'transactions' | 'securite' | 'general';
}): Promise<void> {
  try {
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
