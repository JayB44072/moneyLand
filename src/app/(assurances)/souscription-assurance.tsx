import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Platform, StatusBar, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { obtenirComptes } from '../../services/serviceComptes';
import { souscrireAssuranceFormule, obtenirAssurances } from '../../services/serviceAssurances';
import { formatMonnaie } from '../../utils/formatMonnaie';
import IMAGES_ASSURANCES from '../../constants/imagesAssurances';
import type { Compte, TypeAssurance } from '../../types';

const FORMULES: Record<string, { nom: string; sous: string; prix: number }[]> = {
  default: [
    { nom: 'Basique',  sous: 'Couverture essentielle', prix: 0 },
    { nom: 'Standard', sous: 'Couverture étendue',      prix: 0 },
    { nom: 'Premium',  sous: 'Couverture complète',     prix: 0 },
  ],
};

const PRIX_BASE: Record<string, number> = {
  'Automobile':            45000,
  'Transport':             60000,
  'Maladie':               30000,
  'Vie':                   25000,
  'Retraite':              25000,
  'Incendie':              40000,
  'Héritage':              35000,
  'Voyage':                15000,
  'Décès':                 15000,
  'Responsabilité Civile': 25000,
  'Accident Individuel':   20000,
};

const TAGLINES: Record<string, string> = {
  'Automobile':            'Roulez en toute tranquillité',
  'Transport':             'Vos marchandises toujours protégées',
  'Maladie':               'Des soins accessibles partout',
  'Vie':                   "Protégez l'avenir de vos proches",
  'Retraite':              'Préparez sereinement votre avenir',
  'Incendie':              'Votre bien, notre priorité',
  'Héritage':              'Transmettez en toute sérénité',
  'Voyage':                "L'esprit tranquille où que vous soyez",
  'Décès':                 'Soulagez vos proches en cas de décès',
  'Responsabilité Civile': 'Couvrez vos engagements envers les tiers',
  'Accident Individuel':   "Protégez-vous en cas d'accident",
};

const AVANTAGES: Record<string, string[]> = {
  'Automobile':            ['Accidents', 'Vol et tentative de vol', 'Bris de glace', 'Incendie', 'Catastrophes naturelles', 'Assistance 24h/24'],
  'Transport':             ['Marchandises en transit', 'Vol de cargaison', 'Dommages matériels', 'Responsabilité transporteur', 'Couverture internationale'],
  'Maladie':               ['Consultations médicales', 'Hospitalisation', 'Chirurgie', 'Médicaments remboursés', 'Urgences & ambulance'],
  'Vie':                   ['Capital décès', 'Invalidité permanente', 'Maladies graves', 'Rente au conjoint', 'Protection enfants'],
  'Retraite':              ['Épargne mensuelle garantie', 'Rente viagère', 'Capital à terme', 'Avantages fiscaux', 'Révision annuelle'],
  'Incendie':              ['Incendie & fumée', 'Dégât des eaux', 'Catastrophes naturelles', 'Bris de glace', 'Vol par effraction'],
  'Héritage':              ['Transmission patrimoniale', 'Avantages fiscaux', 'Protection juridique', 'Assurance-vie intégrée', 'Conseil dédié'],
  'Voyage':                ['Assistance rapatriement', 'Annulation voyage', 'Bagages perdus', "Frais médicaux à l'étranger", 'Responsabilité civile'],
  'Décès':                 ['Capital immédiat aux bénéficiaires', 'Frais funéraires', 'Rente temporaire', 'Solde de prêt couvert', 'Bénéficiaires libres'],
  'Responsabilité Civile': ['Dommages corporels tiers', 'Dommages matériels tiers', 'Protection juridique', 'Recours amiable', 'Couverture professionnelle'],
  'Accident Individuel':   ['Accident de trajet', 'Invalidité totale/partielle', 'Capital décès accidentel', 'Frais médicaux', 'Assistance domicile'],
};

function getFormules(type: string) {
  const base = PRIX_BASE[type] ?? 20000;
  return [
    { nom: 'Basique',  sous: 'Couverture essentielle', prix: base },
    { nom: 'Standard', sous: 'Couverture étendue',      prix: Math.round(base * 1.65 / 500) * 500 },
    { nom: 'Premium',  sous: 'Couverture complète',     prix: Math.round(base * 2.65 / 500) * 500 },
  ];
}

function getAvantagesFormule(type: string, nomFormule: string): { inclus: string[]; exclus: string[] } {
  const tous = AVANTAGES[type] ?? [];
  let n: number;
  if (nomFormule === 'Basique')       n = Math.max(1, Math.ceil(tous.length * 0.4));
  else if (nomFormule === 'Standard') n = Math.max(1, Math.ceil(tous.length * 0.75));
  else                                n = tous.length;
  return { inclus: tous.slice(0, n), exclus: tous.slice(n) };
}

type Phase = 'detail' | 'formule' | 'compte' | 'recap' | 'succes';

export default function EcranSouscriptionAssurance() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { type: typeParam } = useLocalSearchParams<{ type?: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const type = typeParam || 'Automobile';
  const formules = getFormules(type);

  const [phase, setPhase] = useState<Phase>('detail');
  const [formule, setFormule] = useState(formules[0]);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [chargement, setChargement] = useState(false);
  const [numeroPolice, setNumeroPolice] = useState('');
  const [dejaSouscrit, setDejaSouscrit] = useState(false);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
    obtenirAssurances().then(list => {
      setDejaSouscrit(list.some(a => a.type === type && a.statut === 'active'));
    });
  }, [type]);

  const compteActif = comptes.find(c => c.id === compteId);

  function BtnPrimaire({ label, onPress, disabled, chargement: charg }: {
    label: string; onPress: () => void; disabled?: boolean; chargement?: boolean;
  }) {
    return (
      <TouchableOpacity
        style={[s.btnPrim, disabled && { opacity: 0.4 }]}
        onPress={onPress}
        disabled={disabled || charg}
        activeOpacity={0.85}
      >
        {charg
          ? <ActivityIndicator color="#fff" />
          : <Text style={s.btnPrimTxt}>{label}</Text>}
      </TouchableOpacity>
    );
  }

  function goBack() {
    if (phase === 'detail')  { router.back(); return; }
    if (phase === 'formule') { setPhase('detail'); return; }
    if (phase === 'compte')  { setPhase('formule'); return; }
    if (phase === 'recap')   { setPhase('compte'); return; }
    router.back();
  }

  async function payer() {
    if (!compteId) {
      Alert.alert('Aucun compte', "Sélectionnez un compte pour payer la prime d'assurance.");
      return;
    }
    setChargement(true);
    try {
      const res = await souscrireAssuranceFormule({
        type: type as TypeAssurance,
        formule: formule.nom,
        primeMensuelle: formule.prix,
        compteId,
      });
      setNumeroPolice(res.numeroPolice);
      setPhase('succes');
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'La souscription a échoué.');
    } finally {
      setChargement(false);
    }
  }

  /* ── SUCCÈS ── */
  if (phase === 'succes') {
    const maintenant = new Date();
    const echeance = new Date(maintenant);
    echeance.setFullYear(echeance.getFullYear() + 1);
    const dateEffet = maintenant.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const dateEcheance = echeance.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.header}>
          <View style={{ width: 24 }} />
          <Text style={s.headerTitre}>Succès</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)' as any)} hitSlop={10}>
            <Ionicons name="close" size={24} color={C.texte} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.succesWrap} showsVerticalScrollIndicator={false}>
          <View style={s.succesIcone}>
            <Ionicons name="checkmark" size={52} color="#fff" />
          </View>
          <Text style={s.succesTitre}>Souscription réussie !</Text>
          <Text style={s.succesMsg}>
            Votre assurance {type} a été souscrite avec succès.
          </Text>
          <View style={s.succesCard}>
            <View style={s.succesLigne}>
              <Text style={s.succesKey}>Numéro de contrat</Text>
              <Text style={s.succesVal}>{numeroPolice}</Text>
            </View>
            <View style={s.succesSep} />
            <View style={s.succesLigneDouble}>
              <View style={{ flex: 1 }}>
                <Text style={s.succesKey}>Date d'effet</Text>
                <Text style={s.succesVal}>{dateEffet}</Text>
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={s.succesKey}>Échéance</Text>
                <Text style={s.succesVal}>{dateEcheance}</Text>
              </View>
            </View>
            <View style={s.succesSep} />
            <View style={s.succesLigne}>
              <Text style={s.succesKey}>Prime mensuelle</Text>
              <Text style={s.succesValPrime}>{formatMonnaie(formule.prix)} FCFA</Text>
            </View>
          </View>
          <BtnPrimaire
            label="Voir mon contrat"
            onPress={() => router.replace({ pathname: '/mon-assurance', params: { police: numeroPolice } } as any)}
          />
          <TouchableOpacity style={s.lienRetour} onPress={() => router.replace('/(tabs)' as any)}>
            <Text style={s.lienRetourTxt}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  const TITRES: Record<Phase, string> = {
    detail:  type,
    formule: 'Choix de la formule',
    compte:  'Paiement',
    recap:   'Récapitulatif',
    succes:  '',
  };

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={goBack} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>{TITRES[phase]}</Text>
        <View style={{ width: 24 }} />
      </View>

      {phase !== 'detail' && (
        <View style={s.barreWrap}>
          {(['formule', 'compte', 'recap'] as Phase[]).map((p, i) => (
            <View
              key={p}
              style={[
                s.barre,
                (['formule', 'compte', 'recap'] as Phase[]).indexOf(phase) >= i
                  ? { backgroundColor: C.primaire }
                  : {},
              ]}
            />
          ))}
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* ── DÉTAIL ── */}
        {phase === 'detail' && (
          <>
            <View style={s.detailIllus}>
              <Image source={IMAGES_ASSURANCES[type]} style={s.detailImg} resizeMode="contain" />
            </View>
            <Text style={s.detailTitre}>Assurance {type}</Text>
            <Text style={s.detailTagline}>{TAGLINES[type] ?? ''}</Text>

            <View style={s.avantagesBox}>
              {(AVANTAGES[type] ?? []).map(a => (
                <View key={a} style={s.avantagesLigne}>
                  <Ionicons name="checkmark" size={16} color={C.primaire} />
                  <Text style={s.avantageTxt}>{a}</Text>
                </View>
              ))}
            </View>

            <Text style={s.detailPrix}>
              À partir de {formatMonnaie(PRIX_BASE[type] ?? 0)} FCFA / mois
            </Text>

            {dejaSouscrit ? (
              <>
                <View style={s.dejaSouscritBox}>
                  <Ionicons name="checkmark-circle" size={18} color={C.primaire} />
                  <Text style={s.dejaSouscritTxt}>
                    Vous avez déjà une assurance {type} active.
                  </Text>
                </View>
                <BtnPrimaire label="Voir mon assurance" onPress={() => router.push('/mon-assurance' as any)} />
              </>
            ) : (
              <BtnPrimaire label="Souscrire maintenant" onPress={() => setPhase('formule')} />
            )}
          </>
        )}

        {/* ── FORMULE ── */}
        {phase === 'formule' && (
          <>
            <Text style={s.sectionTitre}>Sélectionnez la formule qui vous convient</Text>
            {formules.map(f => {
              const sel = formule.nom === f.nom;
              const { inclus, exclus } = getAvantagesFormule(type, f.nom);
              return (
                <View key={f.nom} style={[s.formuleCard, sel && s.formuleCardSel]}>
                  <TouchableOpacity
                    style={s.formuleHeader}
                    onPress={() => setFormule(f)}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[s.formuleNom, sel && { color: C.primaire }]}>{f.nom}</Text>
                      <Text style={s.formuleSous}>{f.sous}</Text>
                      <Text style={[s.formulePrix, sel && { color: C.primaire }]}>
                        {formatMonnaie(f.prix)} FCFA / mois
                      </Text>
                    </View>
                    <View style={[s.radio, sel && s.radioSel]}>
                      {sel && <View style={s.radioDot} />}
                    </View>
                  </TouchableOpacity>

                  {sel && (
                    <View style={s.formuleDetail}>
                      {inclus.map(a => (
                        <View key={a} style={s.formuleAvLigne}>
                          <Ionicons name="checkmark-circle" size={16} color={C.primaire} />
                          <Text style={s.formuleAvTxt}>{a}</Text>
                        </View>
                      ))}
                      {exclus.map(a => (
                        <View key={a} style={s.formuleAvLigne}>
                          <Ionicons name="close-circle-outline" size={16} color={C.texteFaible} />
                          <Text style={[s.formuleAvTxt, s.formuleAvTxtExclu]}>{a}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
            <BtnPrimaire label="Suivant" onPress={() => setPhase('compte')} />
          </>
        )}

        {/* ── COMPTE À DÉBITER ── */}
        {phase === 'compte' && (
          <>
            <Text style={s.sectionTitre}>Choisissez votre moyen de paiement</Text>

            {comptes.length === 0 ? (
              <View style={s.alerteBox}>
                <Ionicons name="alert-circle-outline" size={20} color="#E65100" />
                <Text style={s.alerteTxt}>
                  Aucun compte disponible. Ouvrez d'abord un compte depuis l'accueil.
                </Text>
              </View>
            ) : (
              comptes.map(c => {
                const sel = compteId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[s.compteCard, sel && s.compteCardSel]}
                    onPress={() => setCompteId(c.id)}
                    activeOpacity={0.8}
                  >
                    <View style={[s.compteIconBox, sel && { backgroundColor: C.primaire }]}>
                      <Ionicons name="card-outline" size={18} color={sel ? '#fff' : C.primaire} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.compteType, sel && { color: C.primaire }]}>{c.type}</Text>
                      <Text style={s.compteSolde}>Solde disponible : {formatMonnaie(c.solde)}</Text>
                    </View>
                    <View style={[s.radio, sel && s.radioSel]}>
                      {sel && <View style={s.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            <View style={s.detailPaiement}>
              <Text style={s.detailPaiementTitre}>Détail du paiement</Text>
              <View style={s.dpLigne}>
                <Text style={s.dpKey}>Prime mensuelle</Text>
                <Text style={s.dpVal}>{formatMonnaie(formule.prix)} FCFA</Text>
              </View>
              <View style={s.dpLigne}>
                <Text style={s.dpKey}>Frais de souscription</Text>
                <Text style={s.dpVal}>0 FCFA</Text>
              </View>
              <View style={s.dpSep} />
              <View style={s.dpLigne}>
                <Text style={[s.dpKey, { fontWeight: '800', color: C.texte }]}>Total</Text>
                <Text style={[s.dpVal, { fontWeight: '900', color: C.primaire }]}>
                  {formatMonnaie(formule.prix)} FCFA
                </Text>
              </View>
            </View>

            <BtnPrimaire
              label={`Payer ${formatMonnaie(formule.prix)} FCFA`}
              onPress={() => setPhase('recap')}
              disabled={comptes.length === 0}
            />
          </>
        )}

        {/* ── RÉCAPITULATIF ── */}
        {phase === 'recap' && (
          <>
            <Text style={s.sectionTitre}>Récapitulatif</Text>

            <View style={s.recapBox}>
              <Text style={s.recapSectionLabel}>Formule sélectionnée</Text>
              <View style={s.recapLigne}>
                <Text style={s.recapKey}>Type</Text>
                <Text style={s.recapVal}>{type}</Text>
              </View>
              <View style={s.recapLigne}>
                <Text style={s.recapKey}>Formule</Text>
                <Text style={s.recapVal}>{formule.nom} — {formule.sous}</Text>
              </View>
            </View>

            <View style={s.recapBox}>
              <Text style={s.recapSectionLabel}>Compte de prélèvement</Text>
              <View style={s.recapLigne}>
                <Text style={s.recapKey}>Compte</Text>
                <Text style={s.recapVal}>{compteActif?.type ?? '—'}</Text>
              </View>
              <View style={s.recapLigne}>
                <Text style={s.recapKey}>Solde</Text>
                <Text style={s.recapVal}>{formatMonnaie(compteActif?.solde ?? 0)}</Text>
              </View>
            </View>

            <View style={s.recapBox}>
              <View style={[s.recapLigne, { marginBottom: 0 }]}>
                <Text style={[s.recapKey, { fontSize: 15, fontWeight: '700', color: C.texte }]}>
                  Prime mensuelle
                </Text>
                <Text style={[s.recapVal, { fontSize: 18, fontWeight: '900', color: C.primaire }]}>
                  {formatMonnaie(formule.prix)} FCFA
                </Text>
              </View>
            </View>

            <BtnPrimaire label="Confirmer et payer" onPress={payer} chargement={chargement} />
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
    headerTitre: { fontSize: 17, fontWeight: '800', color: C.texte, flex: 1, textAlign: 'center' },
    barreWrap: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.surface },
    barre: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.bordure },
    scroll: { padding: 16, paddingBottom: 50 },

    detailIllus: {
      backgroundColor: C.primaire + '10', borderRadius: 20, paddingVertical: 28, alignItems: 'center', marginBottom: 20,
    },
    detailImg: { width: 180, height: 160 },
    detailTitre: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 6 },
    detailTagline: { fontSize: 14, color: C.texteSecondaire, marginBottom: 20 },
    avantagesBox: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 20, gap: 12,
      borderWidth: 1, borderColor: C.bordure,
    },
    avantagesLigne: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avantageTxt: { fontSize: 14, color: C.texte, fontWeight: '500' },
    detailPrix: { fontSize: 16, fontWeight: '800', color: C.primaire, marginBottom: 24, textAlign: 'center' },
    dejaSouscritBox: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: C.primaire + '10', borderRadius: 12, padding: 14, marginBottom: 16,
    },
    dejaSouscritTxt: { flex: 1, fontSize: 13, color: C.primaire, fontWeight: '600' },

    sectionTitre: { fontSize: 16, fontWeight: '700', color: C.texte, marginBottom: 18 },
    formuleCard: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 12,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    formuleCardSel: { borderColor: C.primaire, backgroundColor: C.primaire + '08' },
    formuleHeader: { flexDirection: 'row', alignItems: 'center' },
    formuleNom: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 2 },
    formuleSous: { fontSize: 12, color: C.texteSecondaire, marginBottom: 6 },
    formulePrix: { fontSize: 14, fontWeight: '700', color: C.texteSecondaire },
    formuleDetail: { marginTop: 12, gap: 6 },
    formuleAvLigne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    formuleAvTxt: { fontSize: 13, color: C.texte },
    formuleAvTxtExclu: { color: C.texteFaible },

    radio: {
      width: 22, height: 22, borderRadius: 11,
      borderWidth: 2, borderColor: C.texteFaible,
      justifyContent: 'center', alignItems: 'center',
    },
    radioSel: { borderColor: C.primaire },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primaire },

    alerteBox: {
      flexDirection: 'row', gap: 10, alignItems: 'flex-start',
      backgroundColor: '#FFF3E0', borderRadius: 14, padding: 14, marginBottom: 20,
    },
    alerteTxt: { flex: 1, fontSize: 13, color: '#E65100', lineHeight: 19 },
    compteCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 10,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    compteCardSel: { borderColor: C.primaire, backgroundColor: C.primaire + '08' },
    compteIconBox: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    compteType: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 2 },
    compteSolde: { fontSize: 12, color: C.texteSecondaire },

    detailPaiement: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginTop: 4, marginBottom: 20,
      borderWidth: 1, borderColor: C.bordure,
    },
    detailPaiementTitre: { fontSize: 13, fontWeight: '700', color: C.texteFaible, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
    dpLigne: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    dpKey: { fontSize: 14, color: C.texteSecondaire },
    dpVal: { fontSize: 14, fontWeight: '600', color: C.texte },
    dpSep: { height: 1, backgroundColor: C.bordure, marginVertical: 8 },

    recapBox: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 14,
      borderWidth: 1, borderColor: C.bordure,
    },
    recapSectionLabel: {
      fontSize: 11, fontWeight: '700', color: C.texteFaible, textTransform: 'uppercase',
      letterSpacing: 0.5, marginBottom: 12,
    },
    recapLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    recapKey: { fontSize: 13, color: C.texteSecondaire },
    recapVal: { fontSize: 13, fontWeight: '600', color: C.texte, flex: 1, textAlign: 'right' },

    btnPrim: {
      backgroundColor: C.primaire, borderRadius: 14,
      paddingVertical: 16, alignItems: 'center', marginTop: 8,
    },
    btnPrimTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },

    succesWrap: { alignItems: 'center', padding: 24, paddingTop: 48 },
    succesIcone: {
      width: 96, height: 96, borderRadius: 48,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center', marginBottom: 22,
    },
    succesTitre: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 8 },
    succesMsg: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center', lineHeight: 21, marginBottom: 28 },
    succesCard: {
      width: '100%', backgroundColor: C.surface, borderRadius: 18, padding: 18, marginBottom: 28,
      borderWidth: 1, borderColor: C.bordure,
    },
    succesLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    succesLigneDouble: { flexDirection: 'row', justifyContent: 'space-between' },
    succesKey: { fontSize: 12, color: C.texteSecondaire, marginBottom: 3 },
    succesVal: { fontSize: 13, fontWeight: '700', color: C.texte },
    succesValPrime: { fontSize: 17, fontWeight: '900', color: C.primaire },
    succesSep: { height: 1, backgroundColor: C.fond, marginVertical: 12 },
    lienRetour: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
    lienRetourTxt: { fontSize: 14, fontWeight: '700', color: C.texteSecondaire },
  });
}
