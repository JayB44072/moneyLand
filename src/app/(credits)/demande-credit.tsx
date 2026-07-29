import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Platform, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { demanderCredit, TYPES_CREDITS, TAUX_PAR_TYPE, calculerMensualite } from '../../services/serviceCredits';
import { obtenirComptes } from '../../services/serviceComptes';
import { ICONE_TYPE, DESC_TYPE, PLAFOND_TYPE, DUREES_TYPE, montantsProposes, libelleType, dureeSelonMontant } from '../../constants/credits';
import { formatMonnaie } from '../../utils/formatMonnaie';
import SelecteurCompte from '../../components/SelecteurCompte';
import type { TypeCredit, Compte } from '../../types';

type Phase = 'choix' | 'formulaire';

export default function EcranDemandeCredit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [phase, setPhase] = useState<Phase>('choix');
  const [type, setType] = useState<TypeCredit>('Commercial');
  const [montant, setMontant] = useState<number | null>(null);
  const [motif, setMotif] = useState('');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
  }, []);

  const taux = TAUX_PAR_TYPE[type];
  const plafond = PLAFOND_TYPE[type];
  const montants = montantsProposes(type, plafond);
  const duree = montant ? dureeSelonMontant(type, montant) : null;
  const mensualite = montant && duree ? calculerMensualite(montant, taux, duree) : 0;

  function choisirType(t: TypeCredit) {
    setType(t);
    setMontant(null);
    setMotif('');
    setPhase('formulaire');
  }

  async function soumettre() {
    if (!montant) { Alert.alert('Montant requis', 'Choisissez un montant.'); return; }
    if (!compteId) { Alert.alert('Compte requis', 'Choisissez le compte de versement.'); return; }

    setChargement(true);
    try {
      const res = await demanderCredit({ type, montant, dureesMois: duree ?? 12, motif, compteId });
      Alert.alert(
        'Demande soumise',
        `Votre demande de crédit a été enregistrée.\nRéférence : ${res.reference}\n\nElle sera examinée sous peu — vous serez notifié dès l'approbation et le versement sur le compte choisi.`,
        [{ text: 'OK', onPress: () => router.push('/suivi-credit' as any) }]
      );
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'La demande a échoué. Veuillez réessayer.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => phase === 'formulaire' ? setPhase('choix') : router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#111" />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Demander un crédit</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* ── CHOIX DU TYPE ──────────────────────────────────────────────── */}
        {phase === 'choix' && (
          <>
            <Text style={s.titre}>Choisissez le type de crédit</Text>
            <Text style={s.sous}>Sélectionnez le crédit qui correspond à vos besoins.</Text>

            {TYPES_CREDITS.map(t => (
              <TouchableOpacity key={t} style={s.typeCard} onPress={() => choisirType(t)} activeOpacity={0.8}>
                <View style={s.typeIconBox}>
                  <Ionicons name={ICONE_TYPE[t] as any} size={24} color={C.primaire} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.typeNom}>{libelleType(t)}</Text>
                  <Text style={s.typeDesc}>{DESC_TYPE[t]}</Text>
                  <View style={s.typeMetaRow}>
                    <View style={s.tauxBadge}>
                      <Ionicons name="pricetag-outline" size={12} color={C.primaire} />
                      <Text style={s.tauxBadgeTxt}>{TAUX_PAR_TYPE[t]}% /an</Text>
                    </View>
                    <Text style={s.typePlafond}>Jusqu'à {formatMonnaie(PLAFOND_TYPE[t])}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#CCC" />
              </TouchableOpacity>
            ))}

            <View style={s.bonASavoir}>
              <Ionicons name="information-circle-outline" size={22} color={C.primaire} />
              <View style={{ flex: 1 }}>
                <Text style={s.bonASavoirTitre}>Bon à savoir</Text>
                <Text style={s.bonASavoirTxt}>
                  Le taux et le plafond de chaque crédit sont affichés ci-dessus. Le montant versé est déposé sur le compte que vous choisirez.
                </Text>
              </View>
            </View>
          </>
        )}

        {/* ── FORMULAIRE ─────────────────────────────────────────────────── */}
        {phase === 'formulaire' && (
          <>
            {/* Récap type choisi */}
            <View style={s.typeChoisi}>
              <View style={s.typeIconBox}>
                <Ionicons name={ICONE_TYPE[type] as any} size={24} color={C.primaire} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.typeNom}>{libelleType(type)}</Text>
                <Text style={s.typePlafond}>Taux {taux}% /an · Jusqu'à {formatMonnaie(plafond)}</Text>
              </View>
            </View>

            {/* Montant proposé */}
            <Text style={s.champLabel}>Montant demandé</Text>
            <View style={s.chipsWrap}>
              {montants.map(m => {
                const actif = montant === m;
                return (
                  <TouchableOpacity key={m} style={[s.chip, actif && s.chipActif]} onPress={() => setMontant(m)}>
                    <Text style={[s.chipTxt, actif && s.chipTxtActif]}>{formatMonnaie(m)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Durée automatique */}
            {duree !== null && (
              <View style={s.dureeAutoBox}>
                <Ionicons name="time-outline" size={16} color={C.primaire} />
                <View style={{ flex: 1 }}>
                  <Text style={s.dureeAutoLabel}>Durée de remboursement</Text>
                  <Text style={s.dureeAutoVal}>{duree} mois</Text>
                </View>
                <View style={s.dureeAutoBadge}>
                  <Text style={s.dureeAutoBadgeTxt}>Calculé automatiquement</Text>
                </View>
              </View>
            )}

            {/* Motif */}
            <Text style={s.champLabel}>Motif / Objet du crédit</Text>
            <View style={[s.champBox, { alignItems: 'flex-start' }]}>
              <Ionicons name="document-text-outline" size={18} color="#AAA" style={{ marginTop: 2 }} />
              <TextInput
                style={[s.champInput, { minHeight: 60 }]}
                value={motif}
                onChangeText={setMotif}
                placeholder="Décrivez l'objet de votre crédit…"
                placeholderTextColor="#CCC"
                multiline
                textAlignVertical="top"
              />
            </View>

            {/* Simulation */}
            {mensualite > 0 && (
              <View style={s.simulation}>
                <View style={s.simLigne}>
                  <Text style={s.simLabel}>Taux appliqué</Text>
                  <Text style={s.simValeur}>{taux}% /an</Text>
                </View>
                <View style={s.simLigne}>
                  <Text style={s.simLabel}>Mensualité estimée</Text>
                  <Text style={s.simValeur}>{formatMonnaie(mensualite)}</Text>
                </View>
                <View style={s.simSep} />
                <View style={s.simLigne}>
                  <Text style={[s.simLabel, { fontWeight: '700' }]}>Total à rembourser</Text>
                  <Text style={[s.simValeur, { fontSize: 15, color: C.primaire }]}>
                    {formatMonnaie(mensualite * (duree ?? 0))}
                  </Text>
                </View>
              </View>
            )}

            {/* Compte de versement */}
            <View style={{ marginBottom: 8 }}>
              <SelecteurCompte
                comptes={comptes}
                compteSelectionne={compteId}
                onSelectionner={setCompteId}
                label="Compte de versement du crédit"
              />
            </View>

            <TouchableOpacity
              style={[s.btnPrim, (chargement || comptes.length === 0 || !montant) && { opacity: 0.5 }]}
              onPress={soumettre}
              disabled={chargement || comptes.length === 0}
              activeOpacity={0.85}
            >
              {chargement
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.btnPrimTxt}>Soumettre la demande</Text>}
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
    backgroundColor: C.entete, borderBottomWidth: 1, borderBottomColor: C.bordure,
  },
  headerTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
  scroll: { padding: 16, paddingBottom: 50 },

  titre: { fontSize: 20, fontWeight: '900', color: C.texte, marginBottom: 6 },
  sous: { fontSize: 14, color: C.texteFaible, marginBottom: 20, lineHeight: 20 },

  typeCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: C.surface, marginBottom: 12, borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  typeChoisi: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: C.primaire + '18', marginBottom: 20, borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: C.primaire,
  },
  typeIconBox: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: C.primaire + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  typeNom: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 3 },
  typeDesc: { fontSize: 12, color: C.texteFaible, lineHeight: 16, marginBottom: 8 },
  typeMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tauxBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: C.primaire + '18', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
  },
  tauxBadgeTxt: { fontSize: 12, fontWeight: '800', color: C.primaire },
  typePlafond: { fontSize: 13, fontWeight: '700', color: C.primaire },

  bonASavoir: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: C.primaire + '18', borderRadius: 14, padding: 16, marginTop: 8,
  },
  bonASavoirTitre: { fontSize: 14, fontWeight: '800', color: C.primaire, marginBottom: 3 },
  bonASavoirTxt: { fontSize: 12, color: C.texteSecondaire, lineHeight: 17 },

  champLabel: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, marginBottom: 10 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
    backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.bordure,
  },
  chipActif: { backgroundColor: C.primaire, borderColor: C.primaire },
  chipTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
  chipTxtActif: { color: '#fff' },
  champBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13,
    borderWidth: 1.5, borderColor: C.bordure, marginBottom: 16,
  },
  champInput: { flex: 1, fontSize: 14, color: C.texte },

  dureeAutoBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.primaire + '18', borderRadius: 12, padding: 14, marginBottom: 18,
    borderWidth: 1, borderColor: C.primaire + '30',
  },
  dureeAutoLabel: { fontSize: 11, color: C.texteSecondaire, fontWeight: '600', marginBottom: 2 },
  dureeAutoVal: { fontSize: 16, fontWeight: '900', color: C.primaire },
  dureeAutoBadge: {
    backgroundColor: C.primaire + '22', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
  },
  dureeAutoBadgeTxt: { fontSize: 10, fontWeight: '700', color: C.primaire, textAlign: 'center' },
  simulation: {
    backgroundColor: C.primaire + '18', borderRadius: 12, padding: 14, marginBottom: 16, gap: 8,
  },
  simLigne: { flexDirection: 'row', justifyContent: 'space-between' },
  simLabel: { fontSize: 13, color: C.texteSecondaire },
  simValeur: { fontSize: 13, fontWeight: '700', color: C.texte },
  simSep: { height: 1, backgroundColor: C.bordure },

  btnPrim: {
    backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 8,
  },
  btnPrimTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
 });
}
