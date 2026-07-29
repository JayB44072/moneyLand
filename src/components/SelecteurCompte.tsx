import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { Compte } from '../types';

function iconeCompte(type: string): string {
  const t = type.toLowerCase();
  if (t.includes('courant'))   return 'card-outline';
  if (t.includes('épargne') || t.includes('epargne')) return 'wallet-outline';
  if (t.includes('mobile'))    return 'phone-portrait-outline';
  if (t.includes('entreprise') || t.includes('business')) return 'business-outline';
  return 'card-outline';
}

function masquerNumero(numero: string): string {
  if (numero.length <= 4) return numero;
  return `**** **** **** ${numero.slice(-4)}`;
}

interface Props {
  comptes: Compte[];
  compteSelectionne: string;
  onSelectionner: (id: string) => void;
  label?: string;
}

export default function SelecteurCompte({ comptes, compteSelectionne, onSelectionner, label = 'Compte à débiter' }: Props) {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  if (comptes.length === 0) {
    return (
      <View style={s.videConteneur}>
        <Ionicons name="card-outline" size={32} color="#CCC" />
        <Text style={s.videTexte}>Aucun compte disponible</Text>
        <TouchableOpacity style={s.creerBtn} onPress={() => router.push('/ouverture-compte' as any)}>
          <Text style={s.creerBtnTxt}>Ouvrir un compte</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      <Text style={s.label}>{label}</Text>
      {comptes.map(c => {
        const actif = c.id === compteSelectionne;
        return (
          <TouchableOpacity
            key={c.id}
            style={[s.compteRow, actif && s.compteRowActif]}
            onPress={() => onSelectionner(c.id)}
            activeOpacity={0.75}
          >
            <View style={[s.compteIcone, actif && s.compteIconeActif]}>
              <Ionicons name={iconeCompte(c.type) as any} size={20} color={actif ? '#fff' : C.primaire} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.compteType, actif && s.txtActif]}>{c.type}</Text>
              <Text style={[s.compteNumero, actif && s.txtActifSec]}>{masquerNumero(c.numero)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[s.compteSolde, actif && s.txtActif]}>{formatMonnaie(c.solde)}</Text>
              <Text style={[s.compteSoldeLabel, actif && s.txtActifSec]}>disponible</Text>
            </View>
            <View style={[s.radio, actif && s.radioActif]}>
              {actif && <View style={s.radioPoint} />}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
 return StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: C.texteSecondaire, marginBottom: 10 },
  compteRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 8,
    borderWidth: 1.5, borderColor: C.bordure,
  },
  compteRowActif: {
    borderColor: C.primaire, backgroundColor: C.primaire + '14',
  },
  compteIcone: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center',
  },
  compteIconeActif: { backgroundColor: C.primaire },
  compteType: { fontSize: 14, fontWeight: '700', color: C.texte },
  compteNumero: { fontSize: 12, color: C.texteFaible, marginTop: 2, fontFamily: 'monospace' },
  compteSolde: { fontSize: 13, fontWeight: '800', color: C.primaire },
  compteSoldeLabel: { fontSize: 10, color: C.texteFaible, marginTop: 1 },
  txtActif: { color: C.primaire },
  txtActifSec: { color: C.primaire + '99' },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.bordure,
    justifyContent: 'center', alignItems: 'center', marginLeft: 4,
  },
  radioActif: { borderColor: C.primaire },
  radioPoint: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primaire },
  videConteneur: {
    alignItems: 'center', padding: 20, gap: 8,
    backgroundColor: C.surface, borderRadius: 14, borderWidth: 1.5, borderColor: C.bordure, borderStyle: 'dashed',
  },
  videTexte: { fontSize: 14, color: C.texteFaible, fontWeight: '600' },
  creerBtn: { marginTop: 4 },
  creerBtnTxt: { fontSize: 13, color: C.primaire, fontWeight: '700' },
 });
}

