import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Platform, StatusBar, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { soumettreDemandeAide, PLAFOND_MOTIF } from '../../services/serviceFondsSolidarite';
import { obtenirComptes } from '../../services/serviceComptes';
import SelecteurCompte from '../../components/SelecteurCompte';
import type { MotifDemande, DemandeAide, Compte } from '../../types';

const MOTIFS: { motif: MotifDemande; icone: string }[] = [
  { motif: 'Hospitalisation',  icone: 'medkit-outline' },
  { motif: 'Incendie',         icone: 'flame-outline' },
  { motif: 'Décès',            icone: 'flower-outline' },
  { motif: 'Épargne scolaire', icone: 'school-outline' },
  { motif: 'Autre',            icone: 'ellipsis-horizontal-circle-outline' },
];

export default function EcranFondsDemande() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [motif, setMotif] = useState<MotifDemande | null>(null);
  const [montant, setMontant] = useState<number | null>(null);
  const [montantTexte, setMontantTexte] = useState('');
  const [description, setDescription] = useState('');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [chargement, setChargement] = useState(false);
  const [resultat, setResultat] = useState<DemandeAide | null>(null);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
  }, []);

  const plafond = motif ? PLAFOND_MOTIF[motif] : 0;
  const paliers = motif
    ? [0.25, 0.5, 0.75, 1].map(f => Math.round((plafond * f) / 5000) * 5000).filter((v, i, a) => v > 0 && a.indexOf(v) === i)
    : [];
  const montantNum = (montant ?? parseInt(montantTexte.replace(/\s/g, ''), 10)) || 0;

  async function soumettre() {
    if (!motif) { Alert.alert('Motif requis', 'Sélectionnez un motif.'); return; }
    if (!montantNum || montantNum <= 0) { Alert.alert('Montant invalide', 'Saisissez un montant valide.'); return; }
    if (montantNum > plafond) {
      Alert.alert('Plafond dépassé', `Le plafond pour « ${motif} » est de ${formatMonnaie(plafond)}.`);
      return;
    }
    if (!description.trim()) { Alert.alert('Description requise', 'Décrivez votre situation.'); return; }
    if (!compteId) { Alert.alert('Compte requis', 'Choisissez le compte qui recevra l\'aide.'); return; }
    setChargement(true);
    try {
      const d = await soumettreDemandeAide(motif, montantNum, description, compteId);
      setResultat(d);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setChargement(false);
    }
  }

  if (resultat) {
    const compte = comptes.find(c => c.id === resultat.compteDestination);
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.succes}>
          <Ionicons name="checkmark-circle" size={72} color={C.primaire} />
          <Text style={s.succesTitre}>Aide accordée !</Text>
          <Text style={s.succesDesc}>
            {formatMonnaie(resultat.montantAccorde ?? resultat.montantDemande)} ont été crédités sur votre compte {compte?.type ?? ''}.
          </Text>
          <View style={s.recuCard}>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Référence</Text>
              <Text style={[s.recuVal, { color: C.primaire }]}>{resultat.reference}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Motif</Text>
              <Text style={s.recuVal}>{resultat.motif}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Montant accordé</Text>
              <Text style={s.recuVal}>{formatMonnaie(resultat.montantAccorde ?? resultat.montantDemande)}</Text>
            </View>
            <View style={s.recuLigne}>
              <Text style={s.recuCle}>Statut</Text>
              <Text style={[s.recuVal, { color: C.primaire }]}>✓ Accordée</Text>
            </View>
          </View>
          <TouchableOpacity style={s.btnPrimaire} onPress={() => router.push('/fonds-mes-demandes' as any)}>
            <Text style={s.btnPrimaireTxt}>Voir mes demandes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondaire} onPress={() => router.back()}>
            <Text style={s.btnSecondaireTxt}>Retour au fonds</Text>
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
        <Text style={s.headerTitre}>Demande d'aide</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* Info */}
        <View style={s.infoBaniere}>
          <Ionicons name="wallet-outline" size={18} color={C.primaire} />
          <Text style={s.infoTxt}>L'aide accordée est créditée directement sur le compte que vous choisissez.</Text>
        </View>

        {/* Motif */}
        <Text style={s.label}>Motif de la demande</Text>
        <View style={s.motifsCol}>
          {MOTIFS.map(({ motif: m, icone }) => {
            const actif = motif === m;
            return (
              <TouchableOpacity
                key={m}
                style={[s.motifCard, actif && s.motifCardActif]}
                onPress={() => { setMotif(m); setMontant(null); setMontantTexte(''); }}
                activeOpacity={0.85}
              >
                <View style={[s.motifIcone, actif && { backgroundColor: C.primaire }]}>
                  <Ionicons name={icone as any} size={18} color={actif ? '#fff' : C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.motifNom, actif && { color: C.primaire }]}>{m}</Text>
                  <Text style={s.motifPlafond}>Plafond : {formatMonnaie(PLAFOND_MOTIF[m])}</Text>
                </View>
                {actif && <Ionicons name="checkmark-circle" size={20} color={C.primaire} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Montant */}
        {motif && (
          <>
            <View style={s.montantHeader}>
              <Text style={[s.label, { marginBottom: 0 }]}>Montant demandé</Text>
              <Text style={s.plafondTag}>max {formatMonnaie(plafond)}</Text>
            </View>
            <View style={s.chipsRow}>
              {paliers.map(m => (
                <TouchableOpacity
                  key={m}
                  style={[s.chip, montant === m && s.chipActif]}
                  onPress={() => { setMontant(m); setMontantTexte(String(m)); }}
                >
                  <Text style={[s.chipTxt, montant === m && s.chipTxtActif]}>{(m / 1000)}k</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[s.input, montantNum > plafond && { borderColor: C.erreur }]}
              placeholder="Autre montant (XAF)"
              placeholderTextColor={C.texteFaible}
              keyboardType="numeric"
              value={montantTexte}
              onChangeText={v => { setMontantTexte(v); setMontant(null); }}
            />
            {montantNum > plafond && (
              <Text style={s.erreurTxt}>Le montant dépasse le plafond de {formatMonnaie(plafond)}.</Text>
            )}
          </>
        )}

        {/* Compte de réception */}
        <View style={{ marginTop: 20 }}>
          <SelecteurCompte
            comptes={comptes}
            compteSelectionne={compteId}
            onSelectionner={setCompteId}
            label="Compte qui recevra l'aide"
          />
        </View>

        {/* Description */}
        <Text style={[s.label, { marginTop: 20 }]}>Description de la situation</Text>
        <TextInput
          style={[s.input, s.inputMultiline]}
          placeholder="Expliquez votre situation..."
          placeholderTextColor={C.texteFaible}
          multiline
          numberOfLines={4}
          value={description}
          onChangeText={setDescription}
        />

        <TouchableOpacity
          style={[s.btnSubmit, (!motif || !montantNum || !description || comptes.length === 0) && { opacity: 0.5 }]}
          onPress={soumettre}
          disabled={chargement}
        >
          {chargement
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnSubmitTxt}>Soumettre la demande</Text>}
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
    infoBaniere: {
      flexDirection: 'row', gap: 8, alignItems: 'center',
      backgroundColor: C.primaire + '10', borderRadius: 10, padding: 12, marginBottom: 20,
    },
    infoTxt: { flex: 1, fontSize: 13, color: C.primaire, lineHeight: 18 },
    label: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 12 },

    motifsCol: { gap: 10 },
    motifCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 14, padding: 14,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    motifCardActif: { borderColor: C.primaire, backgroundColor: C.primaire + '08' },
    motifIcone: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    motifNom: { fontSize: 15, fontWeight: '700', color: C.texte },
    motifPlafond: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },

    montantHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 12 },
    plafondTag: { fontSize: 12, fontWeight: '700', color: C.primaire, backgroundColor: C.primaire + '12', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
    chip: {
      paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20,
      backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.bordure,
    },
    chipActif: { backgroundColor: C.primaire, borderColor: C.primaire },
    chipTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
    chipTxtActif: { color: '#fff' },
    input: {
      backgroundColor: C.surface, borderRadius: 12, padding: 14, fontSize: 15, color: C.texte,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    inputMultiline: { height: 100, textAlignVertical: 'top', paddingTop: 12 },
    erreurTxt: { color: C.erreur, fontSize: 12, marginTop: 6 },
    btnSubmit: {
      backgroundColor: C.primaire, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 24,
    },
    btnSubmitTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
    succes: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    succesTitre: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 8, marginTop: 10 },
    succesDesc: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center', marginBottom: 20, lineHeight: 21 },
    recuCard: {
      width: '100%', backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
    },
    recuLigne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.bordure },
    recuCle: { fontSize: 13, color: C.texteSecondaire },
    recuVal: { fontSize: 13, fontWeight: '700', color: C.texte },
    btnPrimaire: { width: '100%', backgroundColor: C.primaire, borderRadius: 14, padding: 16, alignItems: 'center', marginBottom: 10 },
    btnPrimaireTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
    btnSecondaire: { width: '100%', borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1.5, borderColor: C.primaire, backgroundColor: C.surface },
    btnSecondaireTxt: { color: C.primaire, fontSize: 15, fontWeight: '700' },
  });
}
