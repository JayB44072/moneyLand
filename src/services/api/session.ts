import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UtilisateurApi } from './endpoints';

const CLE_PROFIL = '@mymofi_profil';

let profilMemoire: UtilisateurApi | null = null;

export async function stockerProfil(profil: UtilisateurApi): Promise<void> {
  profilMemoire = profil;
  await AsyncStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
}

export async function effacerProfil(): Promise<void> {
  profilMemoire = null;
  await AsyncStorage.removeItem(CLE_PROFIL);
}

export async function profilCourant(): Promise<UtilisateurApi | null> {
  if (profilMemoire) return profilMemoire;
  const json = await AsyncStorage.getItem(CLE_PROFIL);
  if (!json) return null;
  profilMemoire = JSON.parse(json) as UtilisateurApi;
  return profilMemoire;
}

export async function clientIdCourant(): Promise<string | null> {
  const profil = await profilCourant();
  return profil?.id ?? null;
}
