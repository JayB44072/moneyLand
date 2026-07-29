import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions,
  Alert, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Circle, Line, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import { formatMonnaie, formatMontantCourt } from '../../utils/formatMonnaie';
import { obtenirEpargnes, creerEpargne } from '../../services/serviceEpargne';
import {
  obtenirGroupes, togglerCotisation, supprimerGroupe, tourActuel,
} from '../../services/serviceTontine';
import SkeletonEpargne from '../../components/skeletons/SkeletonEpargne';
import type { PlanEpargne, GroupeTontine, MembreTontine } from '../../types';

const { width } = Dimensions.get('window');
const DUREES_RAPIDES = [3, 6, 12, 24];

const GRAPHE_H = 140;
const GRAPHE_PAD_V = 14;
const AXE_Y_LARGEUR = 46;
const GRAPHE_W = width - 32 - 40 - AXE_Y_LARGEUR;

const ICONE_EPARGNE: Record<string, keyof typeof Ionicons.glyphMap> = {
  'Classique': 'wallet-outline',
  'À Terme':   'lock-closed-outline',
};

const COULEUR_EPARGNE: Record<string, string> = {
  'Classique': '#2E7D32',
  'À Terme':   '#F57F17',
};

const BG_EPARGNE: Record<string, string> = {
  'Classique': '#E8F5E9',
  'À Terme':   '#FFF8E1',
};

type TypeEpargne = 'Classique' | 'À Terme';
type Vue = 'liste' | 'choisirType' | 'saisirObjectif' | 'saisirDuree';

const TYPES_EPARGNE: { type: TypeEpargne; icone: keyof typeof Ionicons.glyphMap; nom: string; desc: string; taux: string }[] = [
  { type: 'Classique', icone: 'wallet-outline',    nom: 'Épargne Classique', desc: 'Épargnez à votre rythme, dépôts et retraits libres.', taux: '5%/an' },
  { type: 'À Terme',   icone: 'lock-closed-outline', nom: 'Épargne à terme',  desc: 'Bloquez votre épargne sur une durée définie, meilleur taux.', taux: '8%/an' },
];

function courbeLissee(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function GraphiqueCourbe({ historique }: { historique: { mois: string; montant: number }[] }) {
  const { C } = useTheme();
  const gS = React.useMemo(() => creerGS(C), [C]);
  if (historique.length === 0) {
    return <Text style={gS.videTexte}>Aucun dépôt pour l'instant</Text>;
  }
  const montants = historique.map(h => h.montant);
  const max = Math.max(...montants, 0);
  const min = Math.min(...montants, 0);
  const milieu = (max + min) / 2;
  const ecart = max - min || 1;
  const hUtile = GRAPHE_H - GRAPHE_PAD_V * 2;
  const pas = historique.length > 1 ? GRAPHE_W / (historique.length - 1) : 0;
  const points = historique.map((item, i) => ({
    x: historique.length > 1 ? i * pas : GRAPHE_W / 2,
    y: GRAPHE_PAD_V + hUtile - ((item.montant - min) / ecart) * hUtile,
  }));
  const chemin = courbeLissee(points);
  const dernier = points[points.length - 1];
  const cheminAire = points.length > 1
    ? `${chemin} L ${dernier.x} ${GRAPHE_H} L ${points[0].x} ${GRAPHE_H} Z`
    : '';
  const yMilieu = GRAPHE_PAD_V + hUtile - ((milieu - min) / ecart) * hUtile;

  return (
    <View>
      <View style={gS.rangeeGraphe}>
        <View style={gS.axeY}>
          <Text style={gS.axeYTexte}>{formatMontantCourt(max)}</Text>
          <Text style={gS.axeYTexte}>{formatMontantCourt(milieu)}</Text>
          <Text style={gS.axeYTexte}>{formatMontantCourt(min)}</Text>
        </View>
        <Svg width={GRAPHE_W} height={GRAPHE_H}>
          <Defs>
            <SvgGradient id="aireEpargne" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.primaire} stopOpacity={0.25} />
              <Stop offset="1" stopColor={C.primaire} stopOpacity={0} />
            </SvgGradient>
          </Defs>
          <Line x1={0} y1={GRAPHE_PAD_V} x2={GRAPHE_W} y2={GRAPHE_PAD_V} stroke={C.bordure} strokeWidth={1} strokeDasharray="3,4" />
          <Line x1={0} y1={yMilieu} x2={GRAPHE_W} y2={yMilieu} stroke={C.bordure} strokeWidth={1} strokeDasharray="3,4" />
          <Line x1={0} y1={GRAPHE_H - 1} x2={GRAPHE_W} y2={GRAPHE_H - 1} stroke={C.bordure} strokeWidth={1} />
          {!!cheminAire && <Path d={cheminAire} fill="url(#aireEpargne)" />}
          <Path d={chemin} stroke={C.primaire} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, i) => (
            <Circle key={i} cx={p.x} cy={p.y} r={i === points.length - 1 ? 5 : 3.5}
              fill={i === points.length - 1 ? C.primaire : C.surface} stroke={C.primaire} strokeWidth={2} />
          ))}
        </Svg>
      </View>
      <View style={[gS.labelsRow, { marginLeft: AXE_Y_LARGEUR }]}>
        {historique.map(item => (
          <Text key={item.mois} style={gS.moisTexte}>{item.mois}</Text>
        ))}
      </View>
    </View>
  );
}

function creerGS(C: PaletteTheme) {
  return StyleSheet.create({
    rangeeGraphe: { flexDirection: 'row' },
    axeY: { width: AXE_Y_LARGEUR, height: GRAPHE_H, justifyContent: 'space-between', paddingRight: 6, paddingVertical: GRAPHE_PAD_V - 6 },
    axeYTexte: { fontSize: 9, color: C.texteFaible, textAlign: 'right' },
    labelsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
    moisTexte: { fontSize: 10, color: C.texteSecondaire },
    videTexte: { fontSize: 12, color: C.texteSecondaire, textAlign: 'center', paddingVertical: 30 },
  });
}

// ══════════════════════════════════════════════
// ÉCRAN PRINCIPAL
// ══════════════════════════════════════════════

export default function EcranEpargne() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { C } = useTheme();
  const { t } = useLangue();
  const [epargnes, setEpargnes] = useState<PlanEpargne[]>([]);
  const [detail, setDetail] = useState<PlanEpargne | null>(null);
  const [vue, setVue] = useState<Vue>('liste');
  const [typeChoisi, setTypeChoisi] = useState<TypeEpargne | null>(null);
  const [objectifSaisi, setObjectifSaisi] = useState('');
  const [dureeChoisie, setDureeChoisie] = useState(12);
  const [dureePerso, setDureePerso] = useState('');
  const [masquerSolde, setMasquerSolde] = useState(false);
  const [modalHistoriqueVisible, setModalHistoriqueVisible] = useState(false);
  const [chargement, setChargement] = useState(true);

  const s = React.useMemo(() => creerStyles(C), [C]);

  useFocusEffect(useCallback(() => {
    setChargement(true);
    obtenirEpargnes().then(setEpargnes).finally(() => setChargement(false));
  }, []));

  if (chargement) return <SkeletonEpargne topPad={insets.top} />;

  const soldeTotal = epargnes.reduce((sum, e) => sum + e.solde, 0);
  const gainMois = epargnes.reduce((sum, e) => {
    if (e.tauxRendement <= 0 || e.solde <= 0) return sum;
    return sum + Math.round(e.solde * e.tauxRendement / 100 / 12);
  }, 0);

  async function creerPlan(type: TypeEpargne, options?: { dureeMois?: number; objectif?: number }) {
    try {
      const nouveau = await creerEpargne(type, options);
      setEpargnes(prev => [...prev, nouveau]);
      setVue('liste');
      setTypeChoisi(null);
      setObjectifSaisi('');
      setDetail(nouveau);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Impossible de créer le plan.');
    }
  }

  function selectionnerType(type: TypeEpargne) {
    setTypeChoisi(type);
    if (type === 'À Terme') {
      setDureeChoisie(12);
      setDureePerso('');
      setVue('saisirDuree');
    } else {
      setObjectifSaisi('');
      setVue('saisirObjectif');
    }
  }



  function confirmerObjectif() {
    if (!typeChoisi) return;
    const montant = parseInt(objectifSaisi.replace(/\D/g, ''), 10);
    if (!montant || montant <= 0) { Alert.alert('Objectif invalide', 'Entrez un montant objectif valide.'); return; }
    creerPlan(typeChoisi, { objectif: montant });
  }

  function confirmerDuree() {
    const duree = dureePerso ? parseInt(dureePerso, 10) : dureeChoisie;
    if (!duree || duree <= 0) { Alert.alert('Durée invalide', 'Choisissez une durée de blocage valide.'); return; }
    creerPlan('À Terme', { dureeMois: duree });
  }

  // ── VUE DÉTAIL ──
  if (detail) {
    const plan = epargnes.find(e => e.id === detail.id) ?? detail;
    const verrouille = !!(plan.type === 'À Terme' && plan.dateEcheance && new Date() < new Date(plan.dateEcheance));
    const joursRestants = verrouille ? Math.ceil((new Date(plan.dateEcheance!).getTime() - Date.now()) / 86400000) : 0;
    const dateEcheanceFr = plan.dateEcheance
      ? new Date(plan.dateEcheance).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
    const dateDebutFr = new Date(plan.dateDebut).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
    const pctObjectif = plan.objectif && plan.objectif > 0 ? Math.min(100, Math.round((plan.solde / plan.objectif) * 100)) : 0;
    const interetsGagnes = plan.historique.length >= 2
      ? Math.max(0, plan.solde - plan.historique.reduce((mx, h) => Math.max(mx, h.montant), 0)) : 0;

    return (
      <View style={[s.conteneur, { paddingTop: insets.top }]}>
        <View style={s.detailHeader}>
          <TouchableOpacity onPress={() => setDetail(null)} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.detailHeaderTitre}>{t('epargne.details')}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          <View style={s.detailTop}>
            <View style={s.detailIconBox}>
              <Ionicons name={ICONE_EPARGNE[plan.type] || 'wallet-outline'} size={28} color={C.primaire} />
            </View>
            <Text style={s.detailNom}>Épargne {plan.type}</Text>
            <Text style={s.detailRef}>{plan.id.toUpperCase().slice(0, 12)}</Text>
            <Text style={s.detailLabelSolde}>{t('epargne.solde_dispo')}</Text>
            <Text style={s.detailSolde}>{formatMonnaie(plan.solde)}</Text>
            {gainMois > 0 && (
              <View style={s.detailGainBadge}>
                <Ionicons name="trending-up" size={14} color={C.primaire} />
                <Text style={s.detailGainTxt}>+ {formatMonnaie(Math.round(plan.solde * plan.tauxRendement / 100 / 12))} {t('epargne.ce_mois')}</Text>
              </View>
            )}
          </View>

          <View style={s.detailActions}>
            <TouchableOpacity style={s.detailActionBtn}
              onPress={() => router.push({ pathname: '/depot-epargne', params: { epargneId: plan.id } })}>
              <View style={s.detailActionIcon}><Ionicons name="add-circle-outline" size={22} color={C.primaire} /></View>
              <Text style={s.detailActionTxt}>{t('epargne.deposer')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.detailActionBtn}
              disabled={verrouille}
              onPress={() => {
                if (verrouille) { Alert.alert('Épargne bloquée', `Retrait indisponible avant le ${dateEcheanceFr}.`); return; }
                router.push({ pathname: '/retrait-epargne', params: { epargneId: plan.id } });
              }}>
              <View style={[s.detailActionIcon, verrouille && { backgroundColor: C.surface2 }]}>
                <Ionicons name={verrouille ? 'lock-closed' : 'remove-circle-outline'} size={22} color={verrouille ? C.texteFaible : '#E65100'} />
              </View>
              <Text style={[s.detailActionTxt, verrouille && { color: C.texteFaible }]}>{t('epargne.retirer')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.detailActionBtn} onPress={() => setModalHistoriqueVisible(true)}>
              <View style={s.detailActionIcon}><Ionicons name="time-outline" size={22} color="#1565C0" /></View>
              <Text style={s.detailActionTxt}>{t('epargne.historique')}</Text>
            </TouchableOpacity>
          </View>

          {plan.type === 'À Terme' && plan.dateEcheance && (
            <View style={[s.verrouBox, !verrouille && s.verrouBoxLibre]}>
              <Ionicons name={verrouille ? 'lock-closed' : 'lock-open-outline'} size={16} color={verrouille ? '#E65100' : C.succes} />
              <Text style={[s.verrouTexte, { color: verrouille ? '#E65100' : C.succes }]}>
                {verrouille
                  ? `Bloqué jusqu'au ${dateEcheanceFr} (${joursRestants} jour${joursRestants > 1 ? 's' : ''} restant${joursRestants > 1 ? 's' : ''})`
                  : `Débloqué depuis le ${dateEcheanceFr} — retrait possible`}
              </Text>
            </View>
          )}

          <View style={s.detailInfoCard}>
            <Text style={s.detailInfoTitre}>{t('epargne.informations')}</Text>
            {[
              { label: "Type d'épargne", valeur: `Épargne ${plan.type}` },
              { label: 'Date de création', valeur: dateDebutFr },
              { label: 'Intérêts gagnés', valeur: formatMonnaie(interetsGagnes) },
              { label: "Taux d'intérêt", valeur: `${plan.tauxRendement}%/an` },
              ...(plan.objectif ? [{ label: t('epargne.objectif'), valeur: formatMonnaie(plan.objectif) }] : []),
              ...(plan.dateEcheance ? [{ label: 'Échéance', valeur: dateEcheanceFr }] : []),
            ].map(info => (
              <View key={info.label} style={s.detailInfoLigne}>
                <Text style={s.detailInfoLabel}>{info.label}</Text>
                <Text style={s.detailInfoValeur}>{info.valeur}</Text>
              </View>
            ))}
          </View>

          {plan.objectif && plan.objectif > 0 && (
            <View style={s.detailProgCard}>
              <View style={s.detailProgRow}>
                <Text style={s.detailProgLabel}>{t('epargne.progression')}</Text>
                <Text style={s.detailProgPct}>{pctObjectif}%</Text>
              </View>
              <View style={s.detailProgBarFond}>
                <View style={[s.detailProgBar, { width: `${pctObjectif}%` as any }]} />
              </View>
              <Text style={s.detailProgSous}>
                {formatMonnaie(plan.solde)} / {formatMonnaie(plan.objectif)}
              </Text>
            </View>
          )}

          <View style={s.detailChartCard}>
            <View style={s.detailChartHeader}>
              <Text style={s.detailInfoTitre}>{t('epargne.evolution')}</Text>
            </View>
            <GraphiqueCourbe historique={plan.historique} />
          </View>

          <View style={s.astuceBox}>
            <Text style={s.astuceEmoji}>💡</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.astuceTitre}>Astuce</Text>
              <Text style={s.astuceTxt}>
                {plan.type === 'À Terme'
                  ? "Gardez votre épargne à terme jusqu'à l'échéance pour maximiser vos intérêts."
                  : "Épargnez régulièrement, même de petits montants, pour atteindre votre objectif plus vite."}
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Historique inline */}
        {modalHistoriqueVisible && (
          <View style={s.histoOverlay}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setModalHistoriqueVisible(false)} />
            <View style={s.histoCarte}>
              <View style={s.histoEntete}>
                <Text style={s.histoTitre}>Historique des dépôts</Text>
                <TouchableOpacity onPress={() => setModalHistoriqueVisible(false)}>
                  <Ionicons name="close-outline" size={24} color={C.texteSecondaire} />
                </TouchableOpacity>
              </View>
              {plan.historique.length === 0 ? (
                <Text style={{ color: C.texteFaible, fontSize: 13, textAlign: 'center', paddingVertical: 20 }}>Aucune opération pour l'instant.</Text>
              ) : (
                <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 320 }}>
                  {[...plan.historique].reverse().map((h, i) => (
                    <View key={i} style={s.histoLigne}>
                      <View style={s.histoIconBox}>
                        <Ionicons name="arrow-up-circle-outline" size={18} color={C.primaire} />
                      </View>
                      <Text style={s.histoMois}>{h.mois}</Text>
                      <Text style={s.histoMontant}>{formatMonnaie(h.montant)}</Text>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        )}
      </View>
    );
  }

  // ── VUE CHOIX DU TYPE ──
  if (vue === 'choisirType') {
    return (
      <View style={[s.conteneur, { paddingTop: insets.top }]}>
        <View style={s.detailHeader}>
          <TouchableOpacity onPress={() => setVue('liste')} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.detailHeaderTitre}>Nouvelle épargne</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Text style={s.choixTitre}>Choisissez le type d'épargne</Text>

          {TYPES_EPARGNE.map(item => {
            const dejaExiste = epargnes.some(e => e.type === item.type);
            const couleur = COULEUR_EPARGNE[item.type] ?? C.primaire;
            const bg = BG_EPARGNE[item.type] ?? C.primaire + '18';
            return (
              <TouchableOpacity
                key={item.type}
                style={[s.typeChoixCard, dejaExiste && { opacity: 0.45 }]}
                disabled={dejaExiste}
                onPress={() => selectionnerType(item.type)}
                activeOpacity={0.8}
              >
                <View style={[s.typeChoixIconBox, { backgroundColor: bg }]}>
                  <Ionicons name={item.icone} size={22} color={couleur} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.typeChoixNom}>{item.nom}</Text>
                  <Text style={s.typeChoixDesc}>{dejaExiste ? 'Vous avez déjà un plan de ce type.' : item.desc}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[s.typeChoixTaux, { color: couleur }]}>{item.taux}</Text>
                  <Ionicons name="chevron-forward" size={18} color={C.texteFaible} />
                </View>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={s.aideCard}
            onPress={() => Alert.alert(
              'Les types d\'épargne',
              'Classique (5%/an) : dépôts et retraits libres, constituez votre épargne à votre rythme.\nÀ terme (8%/an) : épargne bloquée sur une durée choisie, meilleur taux d\'intérêt.'
            )}
            activeOpacity={0.7}
          >
            <Ionicons name="help-circle-outline" size={22} color={C.primaire} />
            <View style={{ flex: 1 }}>
              <Text style={s.aideTitre}>{t('epargne.aide_titre')}</Text>
              <Text style={s.aideSous}>{t('epargne.aide_sous')}</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── VUE SAISIE OBJECTIF ──
  if (vue === 'saisirObjectif' && typeChoisi) {
    const couleur = COULEUR_EPARGNE[typeChoisi] ?? C.primaire;
    const bg = BG_EPARGNE[typeChoisi] ?? C.primaire + '18';
    const infoType = TYPES_EPARGNE.find(t => t.type === typeChoisi)!;
    return (
      <KeyboardAvoidingView style={[s.conteneur, { paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={s.detailHeader}>
          <TouchableOpacity onPress={() => setVue('choisirType')} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.detailHeaderTitre}>{infoType.nom}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <View style={[s.typeChoixIconBox, { backgroundColor: bg, width: 64, height: 64, borderRadius: 32, alignSelf: 'center', marginBottom: 20 }]}>
            <Ionicons name={infoType.icone} size={30} color={couleur} />
          </View>
          <Text style={[s.choixTitre, { textAlign: 'center' }]}>Définissez votre objectif</Text>
          <Text style={[s.typeChoixDesc, { textAlign: 'center', marginBottom: 32 }]}>
            Quel montant souhaitez-vous atteindre avec cette épargne ?
          </Text>

          <Text style={s.objLabel}>Montant cible</Text>
          <View style={s.objInputBox}>
            <TextInput
              style={s.objInput}
              value={objectifSaisi}
              onChangeText={v => setObjectifSaisi(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              placeholder="Ex : 500 000"
              placeholderTextColor={C.texteFaible}
              autoFocus
            />
            <Text style={[s.objDevise, { color: couleur }]}>FCFA</Text>
          </View>

          {objectifSaisi.length > 0 && parseInt(objectifSaisi, 10) > 0 && (
            <View style={[s.objApercu, { borderColor: couleur + '40' }]}>
              <Ionicons name="flag-outline" size={16} color={couleur} />
              <Text style={[s.objApercuTxt, { color: couleur }]}>
                Objectif : {parseInt(objectifSaisi, 10).toLocaleString('fr-FR')} FCFA
              </Text>
            </View>
          )}

          <View style={s.objChipsLbl}>
            <Text style={s.objLabel}>Suggestions rapides</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 32 }}>
            {[50000, 100000, 250000, 500000, 1000000].map(m => (
              <TouchableOpacity
                key={m}
                style={[s.objChip, objectifSaisi === String(m) && { backgroundColor: couleur, borderColor: couleur }]}
                onPress={() => setObjectifSaisi(String(m))}
              >
                <Text style={[s.objChipTxt, objectifSaisi === String(m) && { color: '#fff' }]}>
                  {m >= 1000000 ? `${m / 1000000}M` : `${m / 1000}k`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[s.nouvBtn, { backgroundColor: couleur, opacity: objectifSaisi.length > 0 ? 1 : 0.5 }]}
            onPress={confirmerObjectif}
            disabled={objectifSaisi.length === 0}
            activeOpacity={0.85}
          >
            <Text style={s.nouvBtnTxt}>Créer l'épargne</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ── VUE SAISIE DURÉE (À TERME) ──
  if (vue === 'saisirDuree') {
    return (
      <View style={[s.conteneur, { paddingTop: insets.top }]}>
        <View style={s.detailHeader}>
          <TouchableOpacity onPress={() => setVue('choisirType')} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.detailHeaderTitre}>Épargne à terme</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
          <View style={[s.typeChoixIconBox, { backgroundColor: '#FFF8E1', width: 64, height: 64, borderRadius: 32, alignSelf: 'center', marginBottom: 20 }]}>
            <Ionicons name="lock-closed-outline" size={30} color="#F57F17" />
          </View>
          <Text style={[s.choixTitre, { textAlign: 'center' }]}>Durée de blocage</Text>
          <Text style={[s.typeChoixDesc, { textAlign: 'center', marginBottom: 28 }]}>
            Choisissez pour combien de temps bloquer cette épargne. Le retrait sera impossible avant l'échéance.
          </Text>

          <Text style={s.objLabel}>Durées rapides</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            {DUREES_RAPIDES.map(d => (
              <TouchableOpacity
                key={d}
                style={[s.objChip, dureeChoisie === d && !dureePerso && { backgroundColor: '#F57F17', borderColor: '#F57F17' }]}
                onPress={() => { setDureeChoisie(d); setDureePerso(''); }}
              >
                <Text style={[s.objChipTxt, dureeChoisie === d && !dureePerso && { color: '#fff' }]}>{d} mois</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.objLabel}>Durée personnalisée (en mois)</Text>
          <View style={s.objInputBox}>
            <TextInput
              style={s.objInput}
              value={dureePerso}
              onChangeText={v => setDureePerso(v.replace(/\D/g, '').slice(0, 3))}
              keyboardType="number-pad"
              placeholder="Ex : 18"
              placeholderTextColor={C.texteFaible}
            />
            <Text style={[s.objDevise, { color: '#F57F17' }]}>mois</Text>
          </View>

          <View style={[s.objApercu, { borderColor: '#F57F17' + '40', marginBottom: 28 }]}>
            <Ionicons name="lock-closed-outline" size={16} color="#F57F17" />
            <Text style={[s.objApercuTxt, { color: '#F57F17' }]}>
              Taux : 8%/an · Bloqué {dureePerso || dureeChoisie} mois
            </Text>
          </View>

          <TouchableOpacity style={[s.nouvBtn, { backgroundColor: '#F57F17' }]} onPress={confirmerDuree} activeOpacity={0.85}>
            <Text style={s.nouvBtnTxt}>Bloquer pour {dureePerso || dureeChoisie} mois</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── VUE APERÇU (LISTE) ──
  return (
    <View style={[s.conteneur, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Text style={s.headerTitre}>{t('epargne.titre')}</Text>
        <TouchableOpacity hitSlop={10} onPress={() => router.push('/notifications')}>
          <Ionicons name="notifications-outline" size={22} color={C.texte} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Carte solde total */}
        <LinearGradient colors={[DegradeVert[0], DegradeVert[1]]} style={s.gradientCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={s.gradientRow}>
            <Text style={s.gradientLabel}>{t('epargne.solde_total')}</Text>
            <TouchableOpacity onPress={() => setMasquerSolde(!masquerSolde)} hitSlop={10}>
              <Ionicons name={masquerSolde ? 'eye-off-outline' : 'eye-outline'} size={18} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>
          <Text style={s.gradientMontant}>
            {masquerSolde ? '••• •••' : soldeTotal.toLocaleString('fr-FR')} <Text style={s.gradientDevise}>FCFA</Text>
          </Text>
          {gainMois > 0 && (
            <View style={s.gainBadge}>
              <Ionicons name="trending-up" size={14} color="#4CAF50" />
              <Text style={s.gainTxt}>+ {gainMois.toLocaleString('fr-FR')} FCFA {t('epargne.ce_mois')}</Text>
            </View>
          )}
          <View style={s.gradientIconBox}>
            <Ionicons name="shield-checkmark-outline" size={44} color="rgba(255,255,255,0.12)" />
          </View>
        </LinearGradient>

        {/* Mes comptes d'épargne */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitre}>{t('epargne.mes_comptes')}</Text>
            <TouchableOpacity onPress={() => Alert.alert('Les types d\'épargne', 'Classique (5%/an) : dépôts et retraits libres, constituez votre épargne à votre rythme.\nÀ terme (8%/an) : épargne bloquée sur une durée choisie, meilleur taux d\'intérêt.')}>
              <Text style={s.voirPlus}>{t('commun.voir_tout')}</Text>
            </TouchableOpacity>
          </View>

          {epargnes.length === 0 ? (
            <View style={s.videCard}>
              <Ionicons name="wallet-outline" size={36} color={C.texteFaible} />
              <Text style={s.videTexte}>{t('epargne.aucun_plan')}</Text>
              <Text style={s.videSous}>{t('epargne.aucun_plan_desc')}</Text>
            </View>
          ) : (
            epargnes.map(ep => {
              const gainMensuel = ep.tauxRendement > 0 && ep.solde > 0
                ? Math.round(ep.solde * ep.tauxRendement / 100 / 12) : 0;
              const pctObj = ep.objectif && ep.objectif > 0 ? Math.round((ep.solde / ep.objectif) * 100) : null;
              const verrouille = ep.type === 'À Terme' && ep.dateEcheance && new Date() < new Date(ep.dateEcheance);
              const echeanceFr = ep.dateEcheance
                ? new Date(ep.dateEcheance).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

              return (
                <TouchableOpacity key={ep.id} style={s.epCard} activeOpacity={0.7} onPress={() => setDetail(ep)}>
                  <View style={s.epRow}>
                    <View style={[s.epIconBox, { backgroundColor: BG_EPARGNE[ep.type] ?? C.primaire + '22' }]}>
                      <Ionicons
                        name={ICONE_EPARGNE[ep.type] || 'wallet-outline'}
                        size={20}
                        color={COULEUR_EPARGNE[ep.type] ?? C.primaire}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.epNom}>Épargne {ep.type}</Text>
                      <Text style={s.epSous}>
                        {verrouille ? `Échéance : ${echeanceFr}` : pctObj !== null ? `${t('epargne.objectif')} : ${formatMontantCourt(ep.objectif!)}` : t('epargne.disponible')}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={s.epMontant}>{formatMonnaie(ep.solde)}</Text>
                      {gainMensuel > 0 && (
                        <Text style={s.epGain}>+{ep.tauxRendement}%</Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Tontine */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitre}>{t('epargne.tontine')}</Text>
          </View>
          <TontineSection />
        </View>

        {/* Performance */}
        {epargnes.length > 0 && (
          <View style={s.section}>
            <View style={s.perfCard}>
              <View style={s.perfItem}>
                <Text style={s.perfLabel}>{t('epargne.gains_mois')}</Text>
                <Text style={s.perfValeur}>+ {formatMonnaie(gainMois)}</Text>
              </View>
              <View style={s.perfSep} />
              <View style={s.perfItem}>
                <Text style={s.perfLabel}>{t('epargne.taux_moyen')}</Text>
                <Text style={s.perfValeur}>
                  {epargnes.length > 0
                    ? (epargnes.reduce((sum, e) => sum + e.tauxRendement, 0) / epargnes.length).toFixed(1)
                    : '0'}%
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Besoin d'aide */}
        <View style={s.section}>
          <TouchableOpacity style={s.aideCard} onPress={() => Alert.alert('Les types d\'épargne', 'Classique (5%/an) : dépôts et retraits libres, constituez votre épargne à votre rythme.\nÀ terme (8%/an) : épargne bloquée sur une durée choisie, meilleur taux d\'intérêt.')} activeOpacity={0.7}>
            <Ionicons name="help-circle-outline" size={22} color={C.primaire} />
            <View style={{ flex: 1 }}>
              <Text style={s.aideTitre}>{t('epargne.aide_titre')}</Text>
              <Text style={s.aideSous}>{t('epargne.aide_sous')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.texteFaible} />
          </TouchableOpacity>
        </View>

        {/* Bouton nouvelle épargne */}
        <View style={{ paddingHorizontal: 16, marginTop: 4 }}>
          <TouchableOpacity style={s.nouvBtn} onPress={() => setVue('choisirType')} activeOpacity={0.85}>
            <Ionicons name="add-circle-outline" size={20} color="#fff" />
            <Text style={s.nouvBtnTxt}>{t('epargne.nouvelle')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal historique uniquement */}
      {detail && (
        <View />
      )}
    </View>
  );
}

// ══════════════════════════════════════════════
// TONTINE
// ══════════════════════════════════════════════

function TontineSection() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const tS = React.useMemo(() => creerTS(C), [C]);
  const [groupe, setGroupe] = useState<GroupeTontine | null>(null);
  const [chargement, setChargement] = useState(false);

  useFocusEffect(useCallback(() => {
    async function charger() {
      const groupes = await obtenirGroupes();
      setGroupe(groupes.find(g => !g.termine) ?? groupes[groupes.length - 1] ?? null);
    }
    charger();
  }, []));

  async function rafraichir() {
    const groupes = await obtenirGroupes();
    setGroupe(groupes.find(g => !g.termine) ?? groupes[groupes.length - 1] ?? null);
  }

  async function executerToggle(membreId: string) {
    if (!groupe) return;
    setChargement(true);
    try {
      await togglerCotisation({ groupeId: groupe.id, membreId });
      await rafraichir();
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Action impossible.');
    } finally {
      setChargement(false);
    }
  }

  function gererToggle(membre: MembreTontine, dejaPayee: boolean) {
    if (membre.estMoi && !dejaPayee && groupe) {
      Alert.alert(
        'Confirmer la cotisation',
        `Débiter ${groupe.montantCotisation.toLocaleString('fr-FR')} FCFA de votre compte pour cette tontine ?`,
        [{ text: 'Annuler', style: 'cancel' }, { text: 'Confirmer', onPress: () => executerToggle(membre.id) }]
      );
      return;
    }
    executerToggle(membre.id);
  }

  function gererSuppression() {
    if (!groupe) return;
    Alert.alert('Supprimer la tontine', `Voulez-vous vraiment supprimer "${groupe.nom}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await supprimerGroupe(groupe.id); setGroupe(null); } },
    ]);
  }

  if (!groupe) {
    return (
      <View style={s.tontineVide}>
        <View style={tS.videIcone}>
          <Ionicons name="people-outline" size={28} color={C.primaire} />
        </View>
        <Text style={s.videTexte}>Aucune tontine en cours</Text>
        <Text style={s.videSous}>
          Créez un groupe de cotisation à tour de rôle — chacun reçoit le pot commun une fois par cycle.
        </Text>
        <TouchableOpacity style={s.tontineBtn} onPress={() => router.push('/creation-tontine')}>
          <Text style={s.tontineBtnTxt}>Créer une tontine</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const tour = tourActuel(groupe);
  const pot = groupe.montantCotisation * groupe.membres.length;
  const beneficiaire = tour ? groupe.membres.find(m => m.id === tour.beneficiaireId) : undefined;
  const toursTermines = groupe.tours.filter(tt => tt.dateVersement).slice().reverse();

  return (
    <View>
      {groupe.termine && (
        <View style={tS.termineBox}>
          <Ionicons name="checkmark-circle" size={18} color={C.primaire} />
          <Text style={tS.termineTxt}>Cycle terminé — tous les membres ont reçu leur pot.</Text>
        </View>
      )}

      <View style={tS.enteteCard}>
        <View style={{ flex: 1 }}>
          <Text style={tS.nomGroupe}>{groupe.nom}</Text>
          <Text style={tS.sousInfo}>
            {groupe.montantCotisation.toLocaleString('fr-FR')} FCFA / membre · {groupe.frequence} · {groupe.membres.length} membres
          </Text>
        </View>
        <TouchableOpacity onPress={gererSuppression} hitSlop={10}>
          <Ionicons name="trash-outline" size={19} color={C.texteFaible} />
        </TouchableOpacity>
      </View>

      {tour && beneficiaire && (
        <>
          <View style={tS.tourCard}>
            <Text style={tS.tourLabel}>Tour {tour.numero} / {groupe.membres.length}</Text>
            <Text style={tS.potMontant}>{pot.toLocaleString('fr-FR')} FCFA</Text>
            <Text style={tS.potSousLabel}>Pot total de ce tour</Text>
            <View style={tS.beneficiaireBox}>
              <Ionicons name="gift-outline" size={16} color={C.primaire} />
              <Text style={tS.beneficiaireTxt}>
                Bénéficiaire : <Text style={{ fontWeight: '800' }}>{beneficiaire.estMoi ? 'Vous' : beneficiaire.nom}</Text>
              </Text>
            </View>
            <View style={tS.progressionFond}>
              <View style={[tS.progressionBarre, { width: `${(tour.membresPayes.length / groupe.membres.length) * 100}%` as any }]} />
            </View>
            <Text style={tS.progressionTxt}>{tour.membresPayes.length}/{groupe.membres.length} membres ont cotisé</Text>
          </View>

          <Text style={s.cotisationsTitre}>Cotisations de ce tour</Text>
          <View style={tS.membresListe}>
            {groupe.membres.map(m => {
              const paye = tour.membresPayes.includes(m.id);
              return (
                <TouchableOpacity key={m.id} style={tS.membreLigne} disabled={chargement}
                  onPress={() => gererToggle(m, paye)} activeOpacity={0.7}>
                  <View style={[tS.checkbox, paye && tS.checkboxCoche]}>
                    {paye && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={tS.membreNom}>{m.estMoi ? 'Vous' : m.nom}</Text>
                    {m.id === tour.beneficiaireId && <Text style={tS.membreBadgeBenef}>Bénéficiaire de ce tour</Text>}
                  </View>
                  <Text style={[tS.membreStatut, paye && { color: C.primaire }]}>
                    {paye ? 'Payé' : 'En attente'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {toursTermines.length > 0 && (
        <>
          <Text style={s.cotisationsTitre}>Historique des tours</Text>
          <View style={[tS.membresListe, { marginBottom: 8 }]}>
            {toursTermines.map(tt => {
              const benef = groupe.membres.find(m => m.id === tt.beneficiaireId);
              return (
                <View key={tt.numero} style={tS.historiqueLigne}>
                  <Ionicons name="checkmark-circle-outline" size={18} color={C.primaire} />
                  <View style={{ flex: 1 }}>
                    <Text style={tS.historiqueNom}>Tour {tt.numero} — {benef?.estMoi ? 'Vous' : benef?.nom}</Text>
                    <Text style={tS.historiqueDate}>
                      {new Date(tt.dateVersement!).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </Text>
                  </View>
                  <Text style={tS.historiqueMontant}>{pot.toLocaleString('fr-FR')} FCFA</Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

// ══════════════════════════════════════════════
// STYLES
// ══════════════════════════════════════════════

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 20, paddingVertical: 14,
      backgroundColor: C.entete, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    headerTitre: { fontSize: 20, fontWeight: '800', color: C.texte },

    gradientCard: { margin: 16, borderRadius: 20, padding: 24, overflow: 'hidden' },
    gradientRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    gradientLabel: { fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
    gradientMontant: { fontSize: 34, fontWeight: '900', color: '#fff', marginTop: 6 },
    gradientDevise: { fontSize: 16, fontWeight: '600' },
    gradientIconBox: { position: 'absolute', top: 16, right: 20 },
    gainBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start',
      borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginTop: 10,
    },
    gainTxt: { fontSize: 12, color: '#fff', fontWeight: '600' },

    section: { paddingHorizontal: 16, marginBottom: 8 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    sectionTitre: { fontSize: 16, fontWeight: '800', color: C.texte },
    voirPlus: { fontSize: 13, fontWeight: '600', color: C.primaire },

    videCard: { backgroundColor: C.surface, borderRadius: 16, padding: 30, alignItems: 'center' },
    videTexte: { fontSize: 14, fontWeight: '600', color: C.texteFaible, marginTop: 8 },
    videSous: { fontSize: 12, color: C.texteFaible, marginTop: 4, textAlign: 'center', lineHeight: 18 },

    epCard: {
      backgroundColor: C.surface, borderRadius: 14, padding: 16, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
    },
    epRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    epIconBox: {
      width: 42, height: 42, borderRadius: 12, backgroundColor: C.primaire + '22',
      justifyContent: 'center', alignItems: 'center',
    },
    epNom: { fontSize: 14, fontWeight: '700', color: C.texte },
    epSous: { fontSize: 11, color: C.texteFaible, marginTop: 2 },
    epMontant: { fontSize: 14, fontWeight: '800', color: C.texte },
    epGain: { fontSize: 11, fontWeight: '700', color: C.primaire, marginTop: 2 },

    perfCard: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, padding: 18 },
    perfItem: { flex: 1, alignItems: 'center' },
    perfSep: { width: 1, backgroundColor: C.bordure },
    perfLabel: { fontSize: 11, color: C.texteFaible, marginBottom: 6 },
    perfValeur: { fontSize: 16, fontWeight: '800', color: C.primaire },

    aideCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 14, padding: 16,
    },
    aideTitre: { fontSize: 14, fontWeight: '700', color: C.texte },
    aideSous: { fontSize: 12, color: C.texteFaible, marginTop: 2 },

    nouvBtn: {
      backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16,
      flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    },
    nouvBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },

    tontineVide: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 16 },
    tontineBtn: { backgroundColor: C.primaire, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10, marginTop: 10 },
    tontineBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },

    cotisationsTitre: { fontSize: 15, fontWeight: '700', color: C.texte, marginBottom: 8, paddingHorizontal: 2 },

    // Détail
    detailHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 14,
      backgroundColor: C.entete, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    detailHeaderTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    detailTop: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20, backgroundColor: C.surface },
    detailIconBox: {
      width: 56, height: 56, borderRadius: 28, backgroundColor: C.primaire + '22',
      justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    detailNom: { fontSize: 18, fontWeight: '800', color: C.texte },
    detailRef: { fontSize: 11, color: C.texteFaible, marginTop: 3 },
    detailLabelSolde: { fontSize: 12, color: C.texteFaible, marginTop: 16 },
    detailSolde: { fontSize: 32, fontWeight: '900', color: C.primaire, marginTop: 4 },
    detailGainBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: C.primaire + '22', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginTop: 10,
    },
    detailGainTxt: { fontSize: 12, color: C.primaire, fontWeight: '600' },

    detailActions: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 20, paddingHorizontal: 16, backgroundColor: C.surface },
    detailActionBtn: { alignItems: 'center', gap: 6 },
    detailActionIcon: {
      width: 48, height: 48, borderRadius: 14, backgroundColor: C.surface2,
      justifyContent: 'center', alignItems: 'center',
    },
    detailActionTxt: { fontSize: 11, fontWeight: '600', color: C.texteSecondaire },

    verrouBox: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: '#FFF3E0', borderRadius: 12, padding: 12, marginHorizontal: 16, marginTop: 12,
    },
    verrouBoxLibre: { backgroundColor: C.primaire + '18' },
    verrouTexte: { flex: 1, fontSize: 12, fontWeight: '600', lineHeight: 17 },

    detailInfoCard: { backgroundColor: C.surface, borderRadius: 16, padding: 18, marginHorizontal: 16, marginTop: 16 },
    detailInfoTitre: { fontSize: 15, fontWeight: '700', color: C.texte, marginBottom: 8 },
    detailInfoLigne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.bordure },
    detailInfoLabel: { fontSize: 13, color: C.texteFaible },
    detailInfoValeur: { fontSize: 13, fontWeight: '700', color: C.texte },

    detailProgCard: { backgroundColor: C.surface, borderRadius: 16, padding: 18, marginHorizontal: 16, marginTop: 12 },
    detailProgRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    detailProgLabel: { fontSize: 14, fontWeight: '700', color: C.texte },
    detailProgPct: { fontSize: 14, fontWeight: '800', color: C.primaire },
    detailProgBarFond: { height: 8, backgroundColor: C.surface2, borderRadius: 4, overflow: 'hidden' },
    detailProgBar: { height: '100%', backgroundColor: C.primaire, borderRadius: 4 },
    detailProgSous: { fontSize: 12, color: C.texteFaible, marginTop: 6, textAlign: 'center' },

    detailChartCard: { backgroundColor: C.surface, borderRadius: 16, padding: 18, marginHorizontal: 16, marginTop: 12 },
    detailChartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },

    astuceBox: {
      flexDirection: 'row', gap: 10, backgroundColor: C.schema === 'sombre' ? C.surface2 : '#FFFDE7', borderRadius: 14, padding: 14,
      marginHorizontal: 16, marginTop: 12,
    },
    astuceEmoji: { fontSize: 18 },
    astuceTitre: { fontSize: 13, fontWeight: '700', color: C.texte, marginBottom: 3 },
    astuceTxt: { fontSize: 12, color: C.texteSecondaire, lineHeight: 17 },

    // Écran choix type
    choixTitre: { fontSize: 20, fontWeight: '800', color: C.texte, marginBottom: 16 },
    typeChoixCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    },
    typeChoixIconBox: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    typeChoixNom: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 3 },
    typeChoixDesc: { fontSize: 12, color: C.texteFaible, lineHeight: 16 },
    typeChoixTaux: { fontSize: 12, fontWeight: '800' },

    // Objectif + durée
    objLabel: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, marginBottom: 8 },
    objInputBox: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
      borderWidth: 1.5, borderColor: C.bordure, marginBottom: 12,
    },
    objInput: { flex: 1, fontSize: 20, fontWeight: '700', color: C.texte },
    objDevise: { fontSize: 14, fontWeight: '800', marginLeft: 8 },
    objApercu: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 20,
    },
    objApercuTxt: { fontSize: 13, fontWeight: '700' },
    objChipsLbl: { marginTop: 4, marginBottom: 8 },
    objChip: {
      paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
      borderWidth: 1.5, borderColor: C.bordure, backgroundColor: C.surface2,
    },
    objChipTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },

    // Historique inline
    histoOverlay: {
      ...StyleSheet.absoluteFill, backgroundColor: C.overlay,
      justifyContent: 'flex-end', zIndex: 999,
    },
    histoCarte: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
    histoEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    histoTitre: { fontSize: 17, fontWeight: '700', color: C.texte },
    histoLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.bordure },
    histoIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center' },
    histoMois: { flex: 1, fontSize: 13, fontWeight: '600', color: C.texte },
    histoMontant: { fontSize: 13, fontWeight: '800', color: C.primaire },
  });
}

function creerTS(C: PaletteTheme) {
  return StyleSheet.create({
    videIcone: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    termineBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.primaire + '18', borderRadius: 12, padding: 12, marginBottom: 12 },
    termineTxt: { flex: 1, fontSize: 12, fontWeight: '600', color: C.primaire },

    enteteCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 14, padding: 16, marginBottom: 12 },
    nomGroupe: { fontSize: 16, fontWeight: '800', color: C.texte, marginBottom: 3 },
    sousInfo: { fontSize: 11, color: C.texteFaible },

    tourCard: { backgroundColor: C.surface, borderRadius: 18, padding: 22, marginBottom: 16, alignItems: 'center' },
    tourLabel: { fontSize: 12, color: C.texteFaible, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
    potMontant: { fontSize: 28, fontWeight: '900', color: C.primaire },
    potSousLabel: { fontSize: 11, color: C.texteFaible, marginBottom: 14 },
    beneficiaireBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.primaire + '18', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginBottom: 16 },
    beneficiaireTxt: { fontSize: 12, color: C.texte },
    progressionFond: { height: 8, backgroundColor: C.surface2, borderRadius: 4, overflow: 'hidden', width: '100%' },
    progressionBarre: { height: '100%', backgroundColor: C.accent, borderRadius: 4 },
    progressionTxt: { fontSize: 11, color: C.texteFaible, marginTop: 6 },

    membresListe: { backgroundColor: C.surface, borderRadius: 14, marginBottom: 16, overflow: 'hidden' },
    membreLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.bordure },
    checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.bordure, justifyContent: 'center', alignItems: 'center' },
    checkboxCoche: { backgroundColor: C.primaire, borderColor: C.primaire },
    membreNom: { fontSize: 13, fontWeight: '700', color: C.texte },
    membreBadgeBenef: { fontSize: 10, color: C.primaire, fontWeight: '600', marginTop: 2 },
    membreStatut: { fontSize: 11, fontWeight: '700', color: C.texteFaible },

    historiqueLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.bordure },
    historiqueNom: { fontSize: 13, fontWeight: '700', color: C.texte },
    historiqueDate: { fontSize: 11, color: C.texteFaible, marginTop: 2, textTransform: 'capitalize' },
    historiqueMontant: { fontSize: 13, fontWeight: '800', color: C.primaire },
  });
}
