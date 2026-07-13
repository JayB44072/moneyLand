import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, Platform, KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Couleurs, DegradeVert } from '../constants/couleurs';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { obtenirComptes, mettreAJourSolde } from '../services/serviceComptes';
import type { Compte } from '../types';

const { width } = require('react-native').Dimensions.get('window');
const CARD_W = (width - 20 * 2 - 14) / 2;
const LOGO_H = 100;

function LogoMTN({ actif }: { actif: boolean }) {
  return (
    <View style={[logoS.carte, actif && logoS.mtnActif]}>
      <Image
        source={require('../../assets/images/mtn.png')}
        style={logoS.img}
        contentFit="cover"
        transition={0}
      />
      {actif && (
        <View style={logoS.cocheMtn}>
          <Ionicons name="checkmark-circle" size={20} color="#FFCC00" />
        </View>
      )}
    </View>
  );
}

function LogoOrange({ actif }: { actif: boolean }) {
  return (
    <View style={[logoS.carte, actif && logoS.omActif]}>
      <Image
        source={require('../../assets/images/orange.png')}
        style={logoS.img}
        contentFit="cover"
        transition={0}
      />
      {actif && (
        <View style={logoS.cocheOm}>
          <Ionicons name="checkmark-circle" size={20} color="#FF7900" />
        </View>
      )}
    </View>
  );
}

const logoS = StyleSheet.create({
  carte: {
    width: CARD_W, height: LOGO_H,
    borderRadius: 16, overflow: 'hidden',
    borderWidth: 2.5, borderColor: 'transparent',
    backgroundColor: '#fff',
  },
  img: { width: '100%', height: '100%' },
  mtnActif: { borderColor: '#FFCC00' },
  omActif:  { borderColor: '#FF7900' },
  cocheMtn: { position: 'absolute', top: 6, right: 6, backgroundColor: '#000', borderRadius: 10 },
  cocheOm:  { position: 'absolute', top: 6, right: 6, backgroundColor: '#fff', borderRadius: 10 },
});

function formaterMontant(v: string): string {
  const n = v.replace(/\D/g, '');
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formaterTelephone(v: string): string {
  const c = v.replace(/\D/g, '').slice(0, 9);
  if (c.length <= 1) return c;
  if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
  if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
  if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

const OPERATEURS = [
  { id: 'mtn',    label: 'MTN Mobile Money', Logo: LogoMTN },
  { id: 'orange', label: 'Orange Money',     Logo: LogoOrange },
];

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Transaction } from '../types';

async function effectuerRetrait(params: {
  compteId: string;
  operateur: string;
  montant: number;
  telephone: string;
}): Promise<{ reference: string }> {
  await new Promise(r => setTimeout(r, 1000));
  await mettreAJourSolde(params.compteId, -params.montant);
  const json = await AsyncStorage.getItem('@ml_transactions');
  const toutes: Transaction[] = json ? JSON.parse(json) : [];
  const ref = `REF-${Date.now()}`;
  const t: Transaction = {
    id: `txn-${Date.now()}`,
    libelle: `Retrait Mobile Money ${params.operateur}`,
    montant: params.montant,
    sens: 'sortant',
    compteId: params.compteId,
    date: new Date().toISOString().split('T')[0],
    statut: 'effectue',
    reference: ref,
  };
  await AsyncStorage.setItem('@ml_transactions', JSON.stringify([t, ...toutes]));
  // Notification
  const notifJson = await AsyncStorage.getItem('@ml_notifs');
  const notifs = notifJson ? JSON.parse(notifJson) : [];
  notifs.unshift({
    id: `notif-${Date.now()}`,
    titre: 'Retrait effectué',
    message: `${params.montant.toLocaleString('fr-FR')} FCFA retirés via ${params.operateur} sur le ${params.telephone}. Réf: ${ref}`,
    date: new Date().toISOString(), lu: false,
    icone: 'arrow-up-circle-outline', couleur: '#E65100',
  });
  await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
  return { reference: ref };
}

export default function EcranRetraitMobileMoney() {
  const router = useRouter();
  const { compteId: paramCompteId } = useLocalSearchParams<{ compteId?: string }>();
  const [operateur, setOperateur]   = useState('mtn');
  const [telephone, setTelephone]   = useState('');
  const [montant, setMontant]       = useState('');
  const [comptes, setComptes]       = useState<Compte[]>([]);
  const [compteId, setCompteId]     = useState('');
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(paramCompteId && c.some(x => x.id === paramCompteId) ? paramCompteId : c[0].id);
    });
  }, [paramCompteId]);

  async function gererRetrait() {
    const montantNum = parseInt(montant.replace(/\s/g, ''), 10);
    if (!telephone || !montant || isNaN(montantNum) || montantNum <= 0) {
      Alert.alert('Champs requis', 'Veuillez renseigner le numéro et le montant.');
      return;
    }
    if (!compteId) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte depuis l'accueil.");
      return;
    }
    const compte = comptes.find(c => c.id === compteId);
    if (compte && montantNum > compte.solde) {
      Alert.alert('Solde insuffisant', `Votre solde est de ${compte.solde.toLocaleString('fr-FR')} FCFA.`);
      return;
    }
    if (montantNum < 500) {
      Alert.alert('Montant minimum', 'Le montant minimum est de 500 FCFA.');
      return;
    }
    setChargement(true);
    try {
      const res = await effectuerRetrait({ compteId, operateur, montant: montantNum, telephone });
      Alert.alert(
        'Retrait effectué',
        `${montant} FCFA ont été débités de votre compte.\n\nRéf : ${res.reference}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erreur', 'Le retrait a échoué. Réessayez.');
    } finally {
      setChargement(false);
    }
  }

  const op = OPERATEURS.find(o => o.id === operateur)!;
  const compteActif = comptes.find(c => c.id === compteId);

  return (
    <View style={s.conteneur}>
      <LinearGradient colors={['#1565C0', '#0D47A1']} style={s.entete}>
        <View style={s.decoC1} />
        <View style={s.decoC2} />
        <View style={s.enteteRangee}>
          <TouchableOpacity style={s.retour} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.enteteTitre}>Retrait Mobile Money</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Solde disponible */}
        {compteActif && (
          <View style={s.soldeBox}>
            <Text style={s.soldeLabel}>Solde disponible</Text>
            <Text style={s.solde}>{compteActif.solde.toLocaleString('fr-FR')} FCFA</Text>
          </View>
        )}
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.scrollContenu}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.titreSec}>Choisir l'opérateur</Text>
          <View style={s.operateursRangee}>
            {OPERATEURS.map(({ id, Logo }) => (
              <TouchableOpacity
                key={id}
                onPress={() => setOperateur(id)}
                activeOpacity={0.88}
                style={{ flex: 1 }}
              >
                <Logo actif={operateur === id} />
              </TouchableOpacity>
            ))}
          </View>

          {comptes.length > 0 && (
            <>
              <Text style={s.titreSec}>Compte à débiter</Text>
              <View style={s.comptesListe}>
                {comptes.map(c => (
                  <TouchableOpacity
                    key={c.id}
                    style={[s.compteItem, compteId === c.id && s.compteItemActif]}
                    onPress={() => setCompteId(c.id)}
                    activeOpacity={0.8}
                  >
                    <View style={[s.compteIcone, compteId === c.id && s.compteIconeActif]}>
                      <Ionicons name="card-outline" size={17} color={compteId === c.id ? '#fff' : '#1565C0'} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.compteType, compteId === c.id && { color: '#1565C0' }]}>{c.type}</Text>
                      <Text style={s.compteNum}>{c.solde.toLocaleString('fr-FR')} FCFA</Text>
                    </View>
                    {compteId === c.id && <Ionicons name="checkmark-circle" size={20} color="#1565C0" />}
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {comptes.length === 0 && (
            <View style={s.avertissement}>
              <Ionicons name="alert-circle-outline" size={20} color="#E65100" />
              <Text style={s.avertissementTexte}>
                Vous n'avez aucun compte. Ouvrez d'abord un compte depuis l'accueil.
              </Text>
            </View>
          )}

          <Text style={s.titreSec}>Informations du retrait</Text>

          <ChampSaisie
            label={`Numéro ${op.label}`}
            icone="phone-portrait-outline"
            value={telephone}
            onChangeText={v => setTelephone(formaterTelephone(v))}
            keyboardType="phone-pad"
            placeholder="6 XX XX XX XX"
          />

          <ChampSaisie
            label="Montant à retirer (FCFA)"
            icone="cash-outline"
            value={montant}
            onChangeText={v => setMontant(formaterMontant(v))}
            keyboardType="numeric"
            placeholder="Ex : 10 000"
          />

          <View style={s.raccourcis}>
            {[5000, 10000, 25000, 50000].map(m => (
              <TouchableOpacity
                key={m}
                style={s.raccourciBtn}
                onPress={() => setMontant(formaterMontant(String(m)))}
              >
                <Text style={s.raccourciTexte}>{`${m / 1000}k`}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <BoutonPrincipal
            titre="Confirmer le retrait"
            onPress={gererRetrait}
            chargement={chargement}
            desactive={!telephone || !montant || comptes.length === 0}
            style={{ marginTop: 8 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F0F2F5' },
  entete: {
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 28, paddingHorizontal: 20,
    overflow: 'hidden',
  },
  decoC1: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -50,
  },
  decoC2: {
    position: 'absolute', width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: 30,
  },
  enteteRangee: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 16,
  },
  retour: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
  },
  enteteTitre: {
    flex: 1, textAlign: 'center',
    color: '#fff', fontSize: 17, fontWeight: '700',
  },
  soldeBox: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 20, alignItems: 'center',
  },
  soldeLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '600' },
  solde: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 2 },
  scroll: { flex: 1 },
  scrollContenu: { padding: 20, paddingBottom: 60 },
  titreSec: {
    fontSize: 13, fontWeight: '700', color: '#555',
    marginBottom: 12, marginTop: 4,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  operateursRangee: { flexDirection: 'row', gap: 14, marginBottom: 28 },
  comptesListe: { gap: 10, marginBottom: 24 },
  compteItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: '#E8E8E8', gap: 12,
  },
  compteItemActif: { borderColor: '#1565C0', backgroundColor: '#E3F2FD' },
  compteIcone: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center', alignItems: 'center',
  },
  compteIconeActif: { backgroundColor: '#1565C0' },
  compteType: { fontSize: 13, fontWeight: '700', color: '#222' },
  compteNum: { fontSize: 11, color: '#999', marginTop: 1 },
  avertissement: {
    flexDirection: 'row', gap: 10,
    backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginBottom: 20,
  },
  avertissementTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },
  raccourcis: { flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 20 },
  raccourciBtn: {
    flex: 1, paddingVertical: 9, backgroundColor: '#fff',
    borderRadius: 10, alignItems: 'center',
    borderWidth: 1, borderColor: '#E0E0E0',
  },
  raccourciTexte: { fontSize: 13, fontWeight: '700', color: '#1565C0' },
});
