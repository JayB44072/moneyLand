import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Alert, Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { obtenirParametres, mettreAJourParametres } from '../../services/serviceCollectes';
import type { MethodePaiement, ParametresCollectes } from '../../types';

const METHODES: MethodePaiement[] = ['Espèces', 'Mobile Money', 'Virement'];
const JOURS_SEMAINE = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function EcranParamsCollectes() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [params, setParams] = useState<ParametresCollectes | null>(null);
  const [objectif, setObjectif] = useState('');

  useEffect(() => {
    obtenirParametres().then(p => {
      setParams(p);
      setObjectif(String(p.objectifJournalier));
    });
  }, []);

  async function sauvegarder() {
    if (!params) return;
    const val = parseInt(objectif.replace(/\s/g, ''), 10);
    if (!val || val <= 0) { Alert.alert('Erreur', 'Objectif invalide.'); return; }
    await mettreAJourParametres({ ...params, objectifJournalier: val });
    Alert.alert('Succès', 'Paramètres enregistrés.');
    router.back();
  }

  function toggleJour(j: string) {
    if (!params) return;
    const jours = params.joursRappel.includes(j)
      ? params.joursRappel.filter(x => x !== j)
      : [...params.joursRappel, j];
    setParams({ ...params, joursRappel: jours });
  }

  if (!params) return <View style={[s.conteneur, { paddingTop: topPad }]} />;

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Paramètres</Text>
        <TouchableOpacity onPress={sauvegarder}>
          <Text style={s.headerSave}>Enregistrer</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={s.section}>
          <Text style={s.titreSec}>Objectif quotidien</Text>
          <View style={s.ligneInput}>
            <Text style={s.ligneLabel}>Montant cible / jour</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.inputCompact}
                keyboardType="numeric"
                value={objectif}
                onChangeText={setObjectif}
              />
              <Text style={s.inputSuffix}>XAF</Text>
            </View>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.titreSec}>Méthode par défaut</Text>
          {METHODES.map(m => (
            <TouchableOpacity
              key={m}
              style={s.radioLigne}
              onPress={() => setParams({ ...params, methodeDefaut: m })}
            >
              <Text style={s.radioLabel}>{m}</Text>
              <View style={[s.radioCircle, params.methodeDefaut === m && s.radioCircleActif]}>
                {params.methodeDefaut === m && <View style={s.radioPoint} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.titreSec}>Notifications</Text>
          <View style={s.switchLigne}>
            <Text style={s.switchLabel}>Rappel quotidien</Text>
            <Switch
              value={params.rappelActif}
              onValueChange={v => setParams({ ...params, rappelActif: v })}
              trackColor={{ false: C.bordure, true: C.primaire }}
              thumbColor="#fff"
            />
          </View>
          <View style={s.switchLigne}>
            <Text style={s.switchLabel}>Notification de collecte</Text>
            <Switch
              value={params.notifActif}
              onValueChange={v => setParams({ ...params, notifActif: v })}
              trackColor={{ false: C.bordure, true: C.primaire }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {params.rappelActif && (
          <View style={s.section}>
            <Text style={s.titreSec}>Heure du rappel</Text>
            <View style={s.ligneInput}>
              <Text style={s.ligneLabel}>Heure</Text>
              <TextInput
                style={s.inputCompact}
                value={params.heureRappel}
                onChangeText={v => setParams({ ...params, heureRappel: v })}
                placeholder="20:00"
                placeholderTextColor={C.texteFaible}
              />
            </View>
            <Text style={s.titreSec2}>Jours du rappel</Text>
            <View style={s.joursRow}>
              {JOURS_SEMAINE.map((j, i) => (
                <TouchableOpacity
                  key={i}
                  style={[s.jourChip, params.joursRappel.includes(j) && s.jourChipActif]}
                  onPress={() => toggleJour(j)}
                >
                  <Text style={[s.jourChipTxt, params.joursRappel.includes(j) && s.jourChipTxtActif]}>{j}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={s.section}>
          <Text style={s.titreSec}>Données</Text>
          <TouchableOpacity style={s.actionBtn}>
            <Ionicons name="download-outline" size={18} color={C.primaire} />
            <Text style={s.actionBtnTxt}>Télécharger les reçus</Text>
            <Ionicons name="chevron-forward" size={16} color={C.texteFaible} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn}>
            <Ionicons name="share-outline" size={18} color={C.primaire} />
            <Text style={s.actionBtnTxt}>Exporter l'historique</Text>
            <Ionicons name="chevron-forward" size={16} color={C.texteFaible} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
        </View>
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
    headerSave: { fontSize: 15, fontWeight: '700', color: C.primaire },
    section: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 12,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
    },
    titreSec: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.4, marginBottom: 12 },
    titreSec2: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire, letterSpacing: 0.4, marginTop: 12, marginBottom: 8 },
    ligneInput: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    ligneLabel: { fontSize: 15, color: C.texte, fontWeight: '600' },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    inputCompact: {
      backgroundColor: C.fond, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
      fontSize: 15, fontWeight: '700', color: C.texte, minWidth: 80, textAlign: 'right',
    },
    inputSuffix: { fontSize: 13, color: C.texteSecondaire, fontWeight: '600' },
    radioLigne: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    radioLabel: { fontSize: 15, color: C.texte },
    radioCircle: {
      width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.bordure,
      justifyContent: 'center', alignItems: 'center',
    },
    radioCircleActif: { borderColor: C.primaire },
    radioPoint: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primaire },
    switchLigne: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    switchLabel: { fontSize: 15, color: C.texte },
    joursRow: { flexDirection: 'row', gap: 8 },
    jourChip: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: C.bordure, justifyContent: 'center', alignItems: 'center',
    },
    jourChipActif: { backgroundColor: C.primaire },
    jourChipTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
    jourChipTxtActif: { color: '#fff' },
    actionBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    actionBtnTxt: { fontSize: 15, color: C.texte, flex: 1 },
  });
}
