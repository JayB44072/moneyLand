import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Platform, StatusBar, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';

const TYPES_SINISTRE = ['Accident', 'Vol', 'Bris de glace', 'Incendie', 'Catastrophe naturelle', 'Autre'];

const HEURES = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`);

type Phase = 'type' | 'details' | 'documents' | 'recap' | 'succes';

export default function EcranDeclarerSinistre() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const params = useLocalSearchParams<{ assuranceId?: string; type?: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [phase, setPhase] = useState<Phase>('type');
  const [typeSinistre, setTypeSinistre] = useState('');
  const [date, setDate] = useState('');
  const [heure, setHeure] = useState('');
  const [lieu, setLieu] = useState('');
  const [description, setDescription] = useState('');
  const [docs, setDocs] = useState({ constat: false, piece: false, autres: false });
  const [chargement, setChargement] = useState(false);
  const [numeroSinistre, setNumeroSinistre] = useState('');

  function goBack() {
    if (phase === 'type') { router.back(); return; }
    if (phase === 'details') { setPhase('type'); return; }
    if (phase === 'documents') { setPhase('details'); return; }
    if (phase === 'recap') { setPhase('documents'); return; }
    router.back();
  }

  async function soumettre() {
    setChargement(true);
    await new Promise(r => setTimeout(r, 1500));
    const num = `SIN-${new Date().getFullYear()}-${Math.floor(Math.random() * 900000 + 100000)}`;
    setNumeroSinistre(num);
    try {
      const json = await AsyncStorage.getItem('@ml_notifs');
      const notifs = json ? JSON.parse(json) : [];
      notifs.unshift({
        id: `notif-sin-${Date.now()}`,
        titre: 'Sinistre déclaré',
        message: `Votre sinistre (${typeSinistre}) a été déclaré. Numéro : ${num}. Vous serez informé de l'avancement.`,
        date: new Date().toISOString(),
        lu: false,
        icone: 'alert-circle-outline',
        couleur: '#E53935',
      });
      await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
    } catch {}
    setChargement(false);
    setPhase('succes');
  }

  const ETAPES = ['Type', 'Détails', 'Documents', 'Récapitulatif'];
  const phaseIdx: Record<Phase, number> = { type: 0, details: 1, documents: 2, recap: 3, succes: -1 };

  if (phase === 'succes') {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.succesWrap}>
          <View style={s.succesIcone}>
            <Ionicons name="checkmark" size={48} color="#fff" />
          </View>
          <Text style={s.succesTitre}>Votre sinistre a été déclaré avec succès.</Text>
          <View style={s.succesInfoBox}>
            <View style={s.succesLigne}><Text style={s.succesKey}>Type de sinistre</Text><Text style={s.succesVal}>{typeSinistre}</Text></View>
            <View style={s.succesLigne}><Text style={s.succesKey}>Date</Text><Text style={s.succesVal}>{date} à {heure}</Text></View>
            <View style={s.succesLigne}><Text style={s.succesKey}>Lieu</Text><Text style={s.succesVal}>{lieu || 'Non précisé'}</Text></View>
            <View style={[s.succesLigne, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.bordure }]}>
              <Text style={s.succesKey}>Description</Text>
            </View>
            <Text style={{ fontSize: 13, color: C.texteSecondaire, lineHeight: 18 }}>{description}</Text>
            <View style={[s.succesLigne, { marginTop: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.bordure }]}>
              <Text style={s.succesKey}>Documents</Text>
              <Text style={s.succesVal}>{Object.values(docs).filter(Boolean).length} fichiers joints</Text>
            </View>
          </View>
          <Text style={s.succesNumero}>Numéro de sinistre</Text>
          <Text style={s.succesNumeroVal}>{numeroSinistre}</Text>
          <Text style={s.succesNote}>Vous serez informé de l'avancement{'\n'}de votre dossier</Text>

          <TouchableOpacity style={s.succesBtn} onPress={() => router.push('/assurances')}>
            <Text style={s.succesBtnTxt}>Voir mes sinistres</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.succesBtnOutline} onPress={() => router.back()}>
            <Text style={s.succesBtnOutlineTxt}>Retour à mon assurance</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={goBack} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Déclarer un sinistre</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Indicateur d'étapes */}
      <View style={s.etapesWrap}>
        {ETAPES.map((e, i) => (
          <View key={i} style={[s.etapeBarre, i <= phaseIdx[phase] && { backgroundColor: C.primaire }]} />
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu} keyboardShouldPersistTaps="handled">

        {/* ── TYPE DE SINISTRE ── */}
        {phase === 'type' && (
          <>
            <Text style={s.sectionTitre}>Type de sinistre</Text>
            {TYPES_SINISTRE.map(t => (
              <TouchableOpacity
                key={t}
                style={[s.radioRow, typeSinistre === t && s.radioRowSel]}
                onPress={() => setTypeSinistre(t)}
                activeOpacity={0.75}
              >
                <View style={[s.radio, typeSinistre === t && s.radioSel]}>
                  {typeSinistre === t && <View style={s.radioDot} />}
                </View>
                <Text style={s.radioTxt}>{t}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[s.btnPrincipal, !typeSinistre && { opacity: 0.4 }]}
              disabled={!typeSinistre}
              onPress={() => setPhase('details')}
            >
              <Text style={s.btnPrincipalTxt}>Suivant</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── DÉTAILS ── */}
        {phase === 'details' && (
          <>
            <Text style={s.sectionTitre}>Détails du sinistre</Text>
            <Text style={s.etapeLabel}>Étape 1 sur 3</Text>

            <View style={s.champWrap}>
              <Text style={s.champLabel}>Date du sinistre</Text>
              <View style={s.champBox}>
                <Ionicons name="calendar-outline" size={16} color={C.texteFaible} />
                <TextInput
                  style={s.champInput}
                  value={date}
                  onChangeText={setDate}
                  placeholder="JJ/MM/AAAA"
                  placeholderTextColor={C.texteFaible}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={s.champWrap}>
              <Text style={s.champLabel}>Heure du sinistre</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {HEURES.filter((_, i) => i % 2 === 0).map(h => (
                    <TouchableOpacity
                      key={h}
                      style={[s.dropOpt, heure === h && s.dropOptSel]}
                      onPress={() => setHeure(h)}
                    >
                      <Text style={[s.dropOptTxt, heure === h && { color: C.primaire }]}>{h}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={s.champWrap}>
              <Text style={s.champLabel}>Lieu du sinistre</Text>
              <View style={s.champBox}>
                <Ionicons name="location-outline" size={16} color={C.texteFaible} />
                <TextInput
                  style={s.champInput}
                  value={lieu}
                  onChangeText={setLieu}
                  placeholder="Entrez le lieu"
                  placeholderTextColor={C.texteFaible}
                />
              </View>
            </View>

            <View style={s.champWrap}>
              <Text style={s.champLabel}>Description du sinistre</Text>
              <TextInput
                style={s.champArea}
                value={description}
                onChangeText={setDescription}
                placeholder="Décrivez ce qu'il s'est passé…"
                placeholderTextColor={C.texteFaible}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <TouchableOpacity
              style={[s.btnPrincipal, (!date || !description) && { opacity: 0.4 }]}
              disabled={!date || !description}
              onPress={() => setPhase('documents')}
            >
              <Text style={s.btnPrincipalTxt}>Suivant</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── DOCUMENTS ── */}
        {phase === 'documents' && (
          <>
            <Text style={s.sectionTitre}>Documents et photos</Text>
            <Text style={s.etapeLabel}>Étape 2 sur 3</Text>
            <Text style={s.sectionSous}>Ajoutez des photos (facultatif)</Text>

            <View style={s.photosRow}>
              {[0, 1, 2].map(i => (
                <TouchableOpacity key={i} style={s.photoSlot} onPress={() => Alert.alert('Photo', 'Fonctionnalité disponible prochainement.')}>
                  <Ionicons name="camera-outline" size={28} color={C.texteFaible} />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[s.sectionSous, { marginTop: 20 }]}>Documents (facultatif)</Text>

            {[
              { key: 'constat' as const, label: 'Constat amiable' },
              { key: 'piece' as const,   label: 'Pièce d\'identité' },
              { key: 'autres' as const,  label: 'Autres documents' },
            ].map(d => (
              <View key={d.key} style={s.docLigne}>
                <Text style={s.docLabel}>{d.label}</Text>
                <TouchableOpacity
                  style={[s.ajouterBtn, docs[d.key] && s.ajouterBtnActif]}
                  onPress={() => setDocs(p => ({ ...p, [d.key]: !p[d.key] }))}
                >
                  <Text style={[s.ajouterTxt, docs[d.key] && { color: C.primaire }]}>
                    {docs[d.key] ? 'Ajouté ✓' : 'Ajouter'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity style={s.btnPrincipal} onPress={() => setPhase('recap')}>
              <Text style={s.btnPrincipalTxt}>Suivant</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── RÉCAPITULATIF ── */}
        {phase === 'recap' && (
          <>
            <Text style={s.sectionTitre}>Récapitulatif sinistre</Text>
            <Text style={s.etapeLabel}>Étape 3 sur 3</Text>

            <View style={s.recapBox}>
              {[
                { label: 'Type de sinistre', val: typeSinistre },
                { label: 'Date', val: `${date}  à  ${heure}` },
                { label: 'Lieu', val: lieu || 'Non précisé' },
              ].map(row => (
                <View key={row.label} style={s.recapLigne}>
                  <Text style={s.recapKey}>{row.label}</Text>
                  <Text style={s.recapVal}>{row.val}</Text>
                </View>
              ))}
            </View>

            <View style={s.recapBox}>
              <Text style={s.recapTitreSec}>Description</Text>
              <Text style={s.recapDesc}>{description}</Text>
            </View>

            <View style={s.recapBox}>
              <Text style={s.recapTitreSec}>Documents</Text>
              <Text style={s.recapVal}>{Object.values(docs).filter(Boolean).length} fichiers joints</Text>
            </View>

            <TouchableOpacity style={s.btnPrincipal} onPress={soumettre} disabled={chargement}>
              {chargement
                ? <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    <Ionicons name="hourglass-outline" size={18} color="#fff" />
                    <Text style={s.btnPrincipalTxt}>Envoi en cours…</Text>
                  </View>
                : <Text style={s.btnPrincipalTxt}>Soumettre</Text>
              }
            </TouchableOpacity>
          </>
        )}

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
    headerTitre: { fontSize: 17, fontWeight: '800', color: C.texte },
    etapesWrap: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.surface },
    etapeBarre: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.bordure },
    scrollContenu: { padding: 16, paddingBottom: 50 },
    sectionTitre: { fontSize: 18, fontWeight: '800', color: C.texte, marginBottom: 8 },
    etapeLabel: { fontSize: 12, fontWeight: '600', color: C.primaire, marginBottom: 20 },
    sectionSous: { fontSize: 13, color: C.texteSecondaire, marginBottom: 12 },

    radioRow: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: C.surface, borderRadius: 14, padding: 16, marginBottom: 8,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    radioRowSel: { borderColor: C.primaire, backgroundColor: C.primaire + '08' },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.texteFaible, justifyContent: 'center', alignItems: 'center' },
    radioSel: { borderColor: C.primaire },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primaire },
    radioTxt: { fontSize: 14, fontWeight: '600', color: C.texte },

    champWrap: { marginBottom: 16 },
    champLabel: { fontSize: 12, fontWeight: '600', color: C.texteSecondaire, marginBottom: 6 },
    champBox: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    champInput: { flex: 1, fontSize: 14, color: C.texte },
    champArea: {
      backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
      borderWidth: 1.5, borderColor: C.bordure, fontSize: 14, color: C.texte, minHeight: 100,
    },
    dropOpt: {
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
      borderWidth: 1.5, borderColor: C.bordure, backgroundColor: C.surface,
    },
    dropOptSel: { borderColor: C.primaire, backgroundColor: C.primaire + '10' },
    dropOptTxt: { fontSize: 12, fontWeight: '600', color: C.texteSecondaire },

    photosRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
    photoSlot: {
      flex: 1, aspectRatio: 1, backgroundColor: C.surface, borderRadius: 12,
      borderWidth: 1.5, borderColor: C.bordure, borderStyle: 'dashed',
      justifyContent: 'center', alignItems: 'center',
    },

    docLigne: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: C.surface, borderRadius: 12, padding: 14, marginBottom: 8,
      borderWidth: 1, borderColor: C.bordure,
    },
    docLabel: { fontSize: 14, fontWeight: '600', color: C.texte },
    ajouterBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1.5, borderColor: C.bordure },
    ajouterBtnActif: { borderColor: C.primaire, backgroundColor: C.primaire + '10' },
    ajouterTxt: { fontSize: 12, fontWeight: '700', color: C.texteFaible },

    recapBox: {
      backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 12,
      borderWidth: 1, borderColor: C.bordure,
    },
    recapLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    recapKey: { fontSize: 13, color: C.texteSecondaire },
    recapVal: { fontSize: 13, fontWeight: '600', color: C.texte, flex: 1, textAlign: 'right' },
    recapTitreSec: { fontSize: 12, fontWeight: '700', color: C.texteFaible, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 },
    recapDesc: { fontSize: 13, color: C.texteSecondaire, lineHeight: 19 },

    btnPrincipal: {
      backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16,
      alignItems: 'center', marginTop: 12, flexDirection: 'row', justifyContent: 'center', gap: 8,
    },
    btnPrincipalTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },

    succesWrap: { flex: 1, alignItems: 'center', padding: 24, paddingTop: 40 },
    succesIcone: {
      width: 88, height: 88, borderRadius: 44,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    },
    succesTitre: { fontSize: 19, fontWeight: '900', color: C.texte, textAlign: 'center', marginBottom: 20 },
    succesInfoBox: {
      width: '100%', backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16,
      borderWidth: 1, borderColor: C.bordure,
    },
    succesLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    succesKey: { fontSize: 12, color: C.texteSecondaire },
    succesVal: { fontSize: 12, fontWeight: '600', color: C.texte },
    succesNumero: { fontSize: 12, color: C.texteSecondaire, marginBottom: 4 },
    succesNumeroVal: { fontSize: 20, fontWeight: '900', color: C.primaire, marginBottom: 8 },
    succesNote: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20, marginBottom: 28 },
    succesBtn: {
      width: '100%', backgroundColor: C.primaire, borderRadius: 14,
      paddingVertical: 16, alignItems: 'center', marginBottom: 12,
    },
    succesBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },
    succesBtnOutline: {
      width: '100%', borderWidth: 1.5, borderColor: C.bordure, borderRadius: 14,
      paddingVertical: 14, alignItems: 'center',
    },
    succesBtnOutlineTxt: { color: C.texteSecondaire, fontSize: 14, fontWeight: '700' },
  });
}
