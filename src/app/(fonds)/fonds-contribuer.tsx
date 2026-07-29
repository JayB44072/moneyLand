import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { contribuerAuFonds } from '../../services/serviceFondsSolidarite';
import { obtenirComptes } from '../../services/serviceComptes';
import SelecteurCompte from '../../components/SelecteurCompte';
import type { ContributionFonds, Compte } from '../../types';

const MONTANTS_RAPIDES = [1000, 2000, 5000, 10000, 20000, 50000];

export default function EcranFondsContribuer() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [montant, setMontant] = useState<number | null>(null);
  const [montantTexte, setMontantTexte] = useState('');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [message, setMessage] = useState('');
  const [chargement, setChargement] = useState(false);
  const [resultat, setResultat] = useState<ContributionFonds | null>(null);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
  }, []);

  function selectionnerMontant(m: number) {
    setMontant(m);
    setMontantTexte(m.toString());
  }

  const compteActif = comptes.find(c => c.id === compteId);
  const methodeLabel = compteActif ? `${compteActif.type} ****${compteActif.numero.slice(-4)}` : '';

  async function confirmer() {
    const m = montant ?? parseInt(montantTexte, 10);
    if (!m || m <= 0) { Alert.alert('Montant invalide', 'Saisissez un montant valide.'); return; }
    if (!compteId) { Alert.alert('Compte requis', 'Sélectionnez un compte pour débiter.'); return; }
    if (compteActif && m > compteActif.solde) {
      Alert.alert('Solde insuffisant', `Solde disponible : ${formatMonnaie(compteActif.solde)}`);
      return;
    }
    setChargement(true);
    try {
      const c = await contribuerAuFonds(m, methodeLabel as any, compteId, message || undefined);
      setResultat(c);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setChargement(false);
    }
  }

  if (resultat) {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.succes}>
          <Ionicons name="heart-circle" size={72} color={C.primaire} />
          <Text style={s.succesTitre}>Merci pour votre contribution !</Text>
          <View style={s.recuCard}>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Date</Text>
              <Text style={s.recuVal}>{new Date(resultat.date).toLocaleDateString('fr-FR')}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Montant</Text>
              <Text style={[s.recuVal, { color: C.primaire }]}>{formatMonnaie(resultat.montant)}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Méthode</Text>
              <Text style={s.recuVal}>{resultat.methode}</Text>
            </View>
            {resultat.message && (
              <View style={s.recuLigne}>
                <Text style={s.recuCle}>Message</Text>
                <Text style={s.recuVal}>{resultat.message}</Text>
              </View>
            )}
          </View>
          <TouchableOpacity style={s.btnPrimaire} onPress={() => router.back()}>
            <Text style={s.btnPrimaireTxt}>Retour au fonds</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondaire} onPress={() => {
            setResultat(null); setMontant(null); setMontantTexte(''); setMessage('');
          }}>
            <Text style={s.btnSecondaireTxt}>Nouvelle contribution</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Contribuer au fonds</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={s.label}>Montant</Text>
        <View style={s.chipsRow}>
          {MONTANTS_RAPIDES.map(m => (
            <TouchableOpacity
              key={m}
              style={[s.chip, montant === m && s.chipActif]}
              onPress={() => selectionnerMontant(m)}
            >
              <Text style={[s.chipTxt, montant === m && s.chipTxtActif]}>
                {m >= 1000 ? `${m / 1000}k` : m} XAF
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={s.input}
          placeholder="Ou entrer un autre montant (XAF)"
          placeholderTextColor={C.texteFaible}
          keyboardType="numeric"
          value={montantTexte}
          onChangeText={t => { setMontantTexte(t); setMontant(null); }}
        />

        <View style={{ marginTop: 20 }}>
          <SelecteurCompte
            comptes={comptes}
            compteSelectionne={compteId}
            onSelectionner={setCompteId}
            label="Compte à débiter"
          />
        </View>

        <Text style={[s.label, { marginTop: 20 }]}>Message (optionnel)</Text>
        <TextInput
          style={[s.input, s.inputMultiline]}
          placeholder="Un message de soutien..."
          placeholderTextColor={C.texteFaible}
          multiline
          numberOfLines={3}
          value={message}
          onChangeText={setMessage}
        />

        <TouchableOpacity
          style={[s.btnPrimaire, (!montant && !montantTexte) && { opacity: 0.5 }]}
          onPress={confirmer}
          disabled={chargement}
        >
          <Text style={s.btnPrimaireTxt}>{chargement ? 'Traitement...' : 'Confirmer la contribution'}</Text>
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
    label: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 12 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
    chip: {
      paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
      backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.bordure,
    },
    chipActif: { backgroundColor: C.primaire, borderColor: C.primaire },
    chipTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
    chipTxtActif: { color: '#fff' },
    input: {
      backgroundColor: C.surface, borderRadius: 12, padding: 14, fontSize: 15, color: C.texte,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    inputMultiline: { height: 90, textAlignVertical: 'top', paddingTop: 12 },
    btnPrimaire: {
      backgroundColor: C.primaire, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8,
    },
    btnPrimaireTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
    btnSecondaire: {
      borderRadius: 14, padding: 14, alignItems: 'center', marginTop: 8,
      borderWidth: 1.5, borderColor: C.primaire, backgroundColor: C.surface,
    },
    btnSecondaireTxt: { color: C.primaire, fontSize: 15, fontWeight: '700' },
    succes: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    succesTitre: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 20, marginTop: 10, textAlign: 'center' },
    recuCard: {
      width: '100%', backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
    },
    recuLigne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.fond },
    recuCle: { fontSize: 13, color: C.texteSecondaire },
    recuVal: { fontSize: 13, fontWeight: '700', color: C.texte },
  });
}
