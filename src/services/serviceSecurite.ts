import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const CLE_PWD = (tel: string) => `@ml_pwd_${tel.replace(/\D/g, '')}`;
const CLE_PIN = '@ml_pin';
const CLE_BIO = '@ml_biometrie';

/* ── Mot de passe ─────────────────────────────────────────── */

export async function stockerMotDePasse(telephone: string, mdp: string) {
  await SecureStore.setItemAsync(CLE_PWD(telephone), mdp);
}

export async function verifierMotDePasse(telephone: string, mdp: string): Promise<boolean> {
  const stocke = await SecureStore.getItemAsync(CLE_PWD(telephone));
  if (!stocke) return false;
  return stocke === mdp;
}

export async function changerMotDePasse(telephone: string, ancien: string, nouveau: string): Promise<void> {
  const ok = await verifierMotDePasse(telephone, ancien);
  if (!ok) throw new Error('Ancien mot de passe incorrect');
  await SecureStore.setItemAsync(CLE_PWD(telephone), nouveau);
}

export async function reinitialiserMotDePasse(telephone: string, nouveau: string): Promise<void> {
  await SecureStore.setItemAsync(CLE_PWD(telephone), nouveau);
}

/* ── Code PIN ─────────────────────────────────────────────── */

export async function stockerPIN(pin: string) {
  await SecureStore.setItemAsync(CLE_PIN, pin);
}

export async function verifierPIN(pin: string): Promise<boolean> {
  const stocke = await SecureStore.getItemAsync(CLE_PIN);
  if (!stocke) return true; // pas encore de PIN défini → accepte tout
  return stocke === pin;
}

export async function pinDefini(): Promise<boolean> {
  const stocke = await SecureStore.getItemAsync(CLE_PIN);
  return !!stocke;
}

/* ── Biométrie ────────────────────────────────────────────── */

export async function biometrieDisponible(): Promise<boolean> {
  const compatible = await LocalAuthentication.hasHardwareAsync();
  if (!compatible) return false;
  const inscrit = await LocalAuthentication.isEnrolledAsync();
  return inscrit;
}

export async function getBiometrieActivee(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(CLE_BIO);
  return val === 'true';
}

export async function setBiometrieActivee(actif: boolean) {
  await SecureStore.setItemAsync(CLE_BIO, actif ? 'true' : 'false');
}

export async function authentifierBiometrie(): Promise<boolean> {
  const dispo = await biometrieDisponible();
  if (!dispo) return false;
  const actif = await getBiometrieActivee();
  if (!actif) return false;
  const resultat = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Confirmez votre identité Moneyland',
    cancelLabel: 'Annuler',
    fallbackLabel: 'Mot de passe',
    disableDeviceFallback: false,
  });
  return resultat.success;
}

// Teste la biométrie directement sans vérifier la préférence stockée.
// Utilisé uniquement lors de l'activation dans les paramètres.
export async function testerBiometrie(): Promise<boolean> {
  const dispo = await biometrieDisponible();
  if (!dispo) return false;
  const resultat = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Confirmez votre empreinte pour activer la connexion biométrique',
    cancelLabel: 'Annuler',
    fallbackLabel: 'Code PIN',
    disableDeviceFallback: false,
  });
  return resultat.success;
}

export async function obtenirTypesBiometrie(): Promise<string> {
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) return 'Face ID';
  if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) return 'Empreinte digitale';
  return 'Biométrie';
}
