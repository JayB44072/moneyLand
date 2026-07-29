import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Platform, StatusBar, ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { enregistrerCollecte, obtenirCollectes, aCollecteAujourdhui } from '../../services/serviceCollectes';
import { obtenirComptes } from '../../services/serviceComptes';
import SelecteurCompte from '../../components/SelecteurCompte';
import type { Compte, MethodePaiement } from '../../types';

const MONTANTS_RAPIDES = [1000, 2000, 5000, 10000, 15000, 20000];

const SOURCES: {
  id: string; label: string; methode: MethodePaiement; icone: string; ussd: string | null;
}[] = [
  { id: 'especes',  label: 'Espèces',           methode: 'Espèces',      icone: 'cash-outline',            ussd: null },
  { id: 'mtn',      label: 'MTN MoMo',          methode: 'Mobile Money', icone: 'phone-portrait-outline',  ussd: '*126#' },
  { id: 'orange',   label: 'Orange Money',      methode: 'Mobile Money', icone: 'phone-portrait-outline',  ussd: '#150*50#' },
  { id: 'virement', label: 'Virement bancaire', methode: 'Virement',     icone: 'swap-horizontal-outline', ussd: null },
];

type Phase = 'form' | 'ussd';

export default function EcranEnregistrerCollecte() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [montant, setMontant] = useState('');
  const [sourceId, setSourceId] = useState('especes');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [chargement, setChargement] = useState(false);
  const [dejaCollecte, setDejaCollecte] = useState(false);
  const [recu, setRecu] = useState<{ reference: string; montant: number; methode: string; compte: string } | null>(null);

  useFocusEffect(useCallback(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      setCompteId(prev => prev || (c.length > 0 ? c[0].id : ''));
    });
    obtenirCollectes().then(list => setDejaCollecte(aCollecteAujourdhui(list)));
  }, []));

  const source = SOURCES.find(src => src.id === sourceId)!;
  const compteActif = comptes.find(c => c.id === compteId);
  const montantNum = parseInt(montant.replace(/\s/g, ''), 10) || 0;

  function validerForm() {
    if (!montantNum || montantNum <= 0) { Alert.alert('Erreur', 'Veuillez saisir un montant valide.'); return; }
    if (!compteId) { Alert.alert('Compte requis', 'Sélectionnez un compte à créditer.'); return; }
    if (source.ussd) { setPhase('ussd'); return; }
    enregistrer();
  }

  async function enregistrer() {
    setChargement(true);
    try {
      const c = await enregistrerCollecte(montantNum, source.methode, compteId);
      setRecu({ reference: c.reference, montant: c.montant, methode: source.label, compte: compteActif?.type ?? '' });
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
      setPhase('form');
    } finally {
      setChargement(false);
    }
  }

  if (recu) {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.recuBox}>
          <View style={s.recuIcone}>
            <Ionicons name="checkmark-circle" size={64} color={C.primaire} />
          </View>
          <Text style={s.recuTitre}>Collecte enregistrée !</Text>
          <View style={s.recuCard}>
            <Text style={s.recuMontant}>{formatMonnaie(recu.montant)}</Text>
            <Text style={s.recuLabel}>✓ Créditée sur {recu.compte}</Text>
            <View style={s.recuSep} />
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>ID</Text>
              <Text style={s.recuValeur}>{recu.reference}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Date</Text>
              <Text style={s.recuValeur}>{new Date().toLocaleDateString('fr-FR')}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Source</Text>
              <Text style={s.recuValeur}>{recu.methode}</Text>
            </View>
          </View>
          <TouchableOpacity style={s.btnSecondaire} onPress={() => router.back()}>
            <Text style={s.btnSecondaireTexte}>Retour au tableau de bord</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (dejaCollecte) {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.headerTitre}>Nouvelle collecte</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={s.blocageBox}>
          <Ionicons name="checkmark-done-circle-outline" size={64} color={C.primaire} />
          <Text style={s.blocageTitre}>Collecte du jour déjà faite</Text>
          <Text style={s.blocageTexte}>
            Une seule collecte est autorisée par jour. Revenez demain pour votre prochaine collecte.
          </Text>
          <TouchableOpacity style={s.btnPrimaire} onPress={() => router.back()}>
            <Text style={s.btnPrimaireTexte}>Retour</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (phase === 'ussd') {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => setPhase('form')} hitSlop={10}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.headerTitre}>{source.label}</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Text style={s.montantRappel}>{formatMonnaie(montantNum)}</Text>
          <Text style={s.montantRappelSous}>à créditer sur {compteActif?.type}</Text>

          <Text style={s.label}>Composez ce code sur votre téléphone</Text>
          <View style={s.ussdBox}>
            <Text style={s.ussdCode}>{source.ussd}</Text>
          </View>
          <View style={s.ussdEtapes}>
            <Text style={s.ussdEtape}>1. Composez <Text style={{ fontWeight: '800' }}>{source.ussd}</Text> depuis le {source.label}.</Text>
            <Text style={s.ussdEtape}>2. Suivez les instructions et validez le paiement de {formatMonnaie(montantNum)}.</Text>
            <Text style={s.ussdEtape}>3. Revenez ici et confirmez ci-dessous.</Text>
          </View>

          <TouchableOpacity style={[s.btnPrimaire, chargement && { opacity: 0.7 }]} onPress={enregistrer} disabled={chargement}>
            {chargement ? <ActivityIndicator color="#fff" /> : <Text style={s.btnPrimaireTexte}>J'ai effectué le paiement</Text>}
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Nouvelle collecte</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.section}>
          <Text style={s.label}>Montant</Text>
          <View style={s.montantAffiche}>
            <Text style={s.montantGrand}>{montant ? `${montantNum.toLocaleString('fr-FR')} XAF` : '0 XAF'}</Text>
          </View>
          <View style={s.montantsRapides}>
            {MONTANTS_RAPIDES.map(m => (
              <TouchableOpacity key={m} style={[s.chipMontant, montant === String(m) && s.chipMontantActif]} onPress={() => setMontant(String(m))}>
                <Text style={[s.chipMontantTxt, montant === String(m) && s.chipMontantTxtActif]}>
                  {m.toLocaleString('fr-FR')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={s.input}
            placeholder="Autre montant (XAF)"
            keyboardType="numeric"
            value={montant}
            onChangeText={setMontant}
            placeholderTextColor={C.texteFaible}
          />
        </View>

        <View style={s.section}>
          <Text style={s.label}>Source de fonds</Text>
          <View style={s.sourcesGrille}>
            {SOURCES.map(src => {
              const actif = sourceId === src.id;
              return (
                <TouchableOpacity
                  key={src.id}
                  style={[s.sourceCard, actif && s.sourceCardActif]}
                  onPress={() => setSourceId(src.id)}
                  activeOpacity={0.85}
                >
                  <Ionicons name={src.icone as any} size={20} color={actif ? C.primaire : C.texteSecondaire} />
                  <Text style={[s.sourceLabel, actif && { color: C.primaire }]}>{src.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={s.section}>
          <SelecteurCompte
            comptes={comptes}
            compteSelectionne={compteId}
            onSelectionner={setCompteId}
            label="Compte à créditer"
          />
        </View>

        <TouchableOpacity
          style={[s.btnPrimaire, { marginHorizontal: 16 }, chargement && { opacity: 0.7 }]}
          onPress={validerForm}
          disabled={chargement || comptes.length === 0}
        >
          {chargement
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnPrimaireTexte}>{source.ussd ? 'Continuer' : 'Enregistrer'}</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 14,
      backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    scroll: { flex: 1 },
    section: { paddingHorizontal: 16, marginTop: 20 },
    label: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 10 },
    montantAffiche: { alignItems: 'center', paddingVertical: 16 },
    montantGrand: { fontSize: 32, fontWeight: '900', color: C.primaire },
    montantsRapides: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    chipMontant: {
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
      backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.bordure,
    },
    chipMontantActif: { backgroundColor: C.primaire + '15', borderColor: C.primaire },
    chipMontantTxt: { fontSize: 13, fontWeight: '600', color: C.texteSecondaire },
    chipMontantTxtActif: { color: C.primaire },
    sourcesGrille: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    sourceCard: {
      width: '47%', flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: C.surface, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 12,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    sourceCardActif: { borderColor: C.primaire, backgroundColor: C.primaire + '10' },
    sourceLabel: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, flexShrink: 1 },
    input: {
      backgroundColor: C.surface, borderRadius: 12, padding: 14,
      fontSize: 15, color: C.texte, borderWidth: 1.5, borderColor: C.bordure,
    },
    montantRappel: { fontSize: 28, fontWeight: '900', color: C.primaire, textAlign: 'center', marginTop: 8 },
    montantRappelSous: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', marginBottom: 24 },
    ussdBox: {
      backgroundColor: C.surface, borderRadius: 16, paddingVertical: 22, alignItems: 'center',
      marginBottom: 20, borderWidth: 2, borderColor: C.primaire,
    },
    ussdCode: { fontSize: 30, fontWeight: '900', color: C.texte, letterSpacing: 2 },
    ussdEtapes: { gap: 10, marginBottom: 24, paddingHorizontal: 4 },
    ussdEtape: { fontSize: 13, color: C.texteSecondaire, lineHeight: 19 },
    btnPrimaire: {
      backgroundColor: C.primaire, borderRadius: 14, padding: 16,
      alignItems: 'center', marginTop: 24,
    },
    btnPrimaireTexte: { color: '#fff', fontSize: 16, fontWeight: '800' },
    btnSecondaire: { alignItems: 'center', marginTop: 12 },
    btnSecondaireTexte: { color: C.primaire, fontSize: 14, fontWeight: '600' },
    blocageBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
    blocageTitre: { fontSize: 20, fontWeight: '900', color: C.texte },
    blocageTexte: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center', lineHeight: 21, marginBottom: 12 },
    recuBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    recuIcone: { marginBottom: 12 },
    recuTitre: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 20 },
    recuCard: {
      width: '100%', backgroundColor: C.surface, borderRadius: 20, padding: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
      marginBottom: 24,
    },
    recuMontant: { fontSize: 28, fontWeight: '900', color: C.primaire, textAlign: 'center' },
    recuLabel: { textAlign: 'center', color: C.succes, fontWeight: '700', marginTop: 4, marginBottom: 16 },
    recuSep: { height: 1, backgroundColor: C.bordure, marginBottom: 14 },
    recuLigne: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    recuCle: { fontSize: 13, color: C.texteSecondaire },
    recuValeur: { fontSize: 13, fontWeight: '700', color: C.texte },
  });
}
