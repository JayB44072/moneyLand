import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
// SDK 57 : l'ancienne API (documentDirectory, copyAsync) vit dans /legacy.
import * as FileSystem from 'expo-file-system/legacy';
import { Alert, Platform } from 'react-native';

/**
 * Génère un PDF à partir d'un contenu HTML puis ouvre la feuille de partage
 * (permet aussi « Enregistrer dans Fichiers »).
 */
export async function partagerPDF(html: string, nomFichier: string): Promise<void> {
  try {
    const { uri } = await Print.printToFileAsync({ html });
    const dispo = await Sharing.isAvailableAsync();
    if (dispo) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: nomFichier,
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('PDF généré', `Document enregistré :\n${uri}`);
    }
  } catch (e: any) {
    Alert.alert('Erreur', "Impossible de générer le PDF : " + (e?.message ?? ''));
  }
}

/**
 * Génère un PDF, le copie de façon persistante dans le dossier de l'app,
 * puis propose de l'enregistrer/partager.
 */
export async function telechargerPDF(html: string, nomFichier: string): Promise<void> {
  try {
    const { uri } = await Print.printToFileAsync({ html });
    const nomSafe = nomFichier.replace(/[^a-zA-Z0-9-_]/g, '_') + '.pdf';
    const destination = `${FileSystem.documentDirectory}${nomSafe}`;
    try {
      await FileSystem.copyAsync({ from: uri, to: destination });
    } catch {
      // si la copie échoue, on partage directement le fichier temporaire
    }
    const cible = destination;
    const dispo = await Sharing.isAvailableAsync();
    if (dispo) {
      await Sharing.shareAsync(cible, {
        mimeType: 'application/pdf',
        dialogTitle: Platform.OS === 'ios' ? 'Enregistrer le document' : nomFichier,
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('Téléchargé', `Document enregistré :\n${cible}`);
    }
  } catch (e: any) {
    Alert.alert('Erreur', "Impossible de télécharger le PDF : " + (e?.message ?? ''));
  }
}

/** Styles communs pour les documents PDF Moneyland. */
export const STYLES_PDF = `
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Roboto, Arial, sans-serif; color: #111; padding: 32px; }
    .entete { display: flex; align-items: center; gap: 16px; border-bottom: 2px solid #1A6B2F; padding-bottom: 16px; margin-bottom: 24px; }
    .logo { width: 56px; height: 56px; border-radius: 28px; background: #1A6B2F; color: #fff; font-weight: 800; font-size: 20px; display: flex; align-items: center; justify-content: center; }
    .titre { font-size: 20px; font-weight: 800; color: #1A6B2F; }
    .avatar { width: 84px; height: 84px; border-radius: 42px; object-fit: cover; border: 3px solid #1A6B2F; display: block; margin: 0 auto 12px; }
    .avatar-ph { width: 84px; height: 84px; border-radius: 42px; background: #1A6B2F; color: #fff; font-weight: 800; font-size: 30px; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; }
    .nom { text-align: center; font-size: 22px; font-weight: 800; margin: 4px 0; }
    .sous { text-align: center; color: #1A6B2F; font-weight: 700; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    td { padding: 8px 0; border-bottom: 1px solid #eee; font-size: 14px; }
    td.cle { color: #888; }
    td.val { text-align: right; font-weight: 700; }
    .mention { font-size: 12px; color: #999; font-style: italic; margin-top: 20px; line-height: 1.5; }
  </style>
`;
