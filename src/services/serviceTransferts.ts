import AsyncStorage from '@react-native-async-storage/async-storage';
import { verifierPIN } from './serviceSecurite';
import type { Transaction } from '../types';

export async function obtenirHistoriqueTransferts(): Promise<Transaction[]> {
  const json = await AsyncStorage.getItem('@ml_transactions');
  return json ? JSON.parse(json) : [];
}

export async function validerPIN(pin: string): Promise<boolean> {
  await new Promise(r => setTimeout(r, 400));
  return verifierPIN(pin);
}
