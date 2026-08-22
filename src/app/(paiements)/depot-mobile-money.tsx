import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, Platform, KeyboardAvoidingView, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { effectuerDepot, obtenirComptes } from '../../services/serviceComptes';
import type { Compte } from '../../types';

const { width } = Dimensions.get('window');
const CARD_W = (width - 20 * 2 - 14) / 2;

const LOGO_H = 100;

function LogoMTN({ actif }: { actif: boolean }) {
  return (
    <View style={[logoS.carte, actif && logoS.mtnActif]}>
      <Image
        source={require('../../../assets/images/mtn.png')}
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
        source={require('../../../assets/images/orange.png')}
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
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2.5, borderColor: 'transparent',
    backgroundColor: '#fff',
  },
  img: {
    width: '100%',
    height: '100%',
  },
  mtnActif: { borderColor: '#FFCC00' },
  omActif:  { borderColor: '#FF7900' },
  cocheMtn: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: '#000', borderRadius: 10,
  },
  cocheOm: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: '#fff', borderRadius: 10,
  },
});

/* ─────────────────────────────────────────────────────────────
   Formatage
───────────────────────────────────────────────────────────── */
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
  { id: 'mtn',    label: 'MTN Mobile Money', Logo: LogoMTN,    ussd: '*126#',    couleur: '#FFCC00' },
  { id: 'orange', label: 'Orange Money',     Logo: LogoOrange, ussd: '#150*50#', couleur: '#FF7900' },
];

/* ─────────────────────────────────────────────────────────────
   Écran principal
───────────────────────────────────────────────────────────── */
export default function EcranDepotMobileMoney() {
  const router = useRouter();
  const { compteId: paramCompteId } = useLocalSearchParams<{ compteId?: string }>();
  const [operateur, setOperateur]   = useState('mtn');
  const [telephone, setTelephone]   = useState('');
  const [montant, setMontant]       = useState('');
  const [comptes, setComptes]       = useState<Compte[]>([]);
  const [compteId, setCompteId]     = useState('');
  const [chargement, setChargement] = useState(false);
  const [phase, setPhase]           = useState<'form' | 'ussd'>('form');
  const { C } = useTheme();
  const { t } = useLangue();
  const s = React.useMemo(() => creerStyles(C), [C]);

  useEffect(() => {
    // Seuls les comptes actifs peuvent recevoir un dépôt : un dossier encore
    // en attente de vérification ou de paiement n'a pas de solde à créditer.
    obtenirComptes().then(tous => {
      const c = tous.filter(x => x.statut === 'actif');
      setComptes(c);
      if (c.length > 0) setCompteId(paramCompteId && c.some(x => x.id === paramCompteId) ? paramCompteId : c[0].id);
    });
  }, [paramCompteId]);

  // Valide le formulaire puis passe à l'étape du code USSD à composer
  function allerUSSD() {
    const montantNum = parseInt(montant.replace(/\s/g, ''), 10);
    if (!telephone || !montant || isNaN(montantNum) || montantNum <= 0) {
      Alert.alert('Champs requis', 'Veuillez renseigner le numéro et le montant.');
      return;
    }
    if (!compteId) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte depuis l'accueil.");
      return;
    }
    if (montantNum < 500) {
      Alert.alert('Montant minimum', 'Le montant minimum est de 500 FCFA.');
      return;
    }
    setPhase('ussd');
  }

  // Confirme que le paiement Mobile Money a été effectué et crédite le compte
  async function confirmerPaiement() {
    const montantNum = parseInt(montant.replace(/\s/g, ''), 10);
    setChargement(true);
    try {
      const res = await effectuerDepot({ compteId, operateur: op.label, montant: montantNum, telephone });
      Alert.alert(
        'Dépôt effectué',
        `${montant} FCFA ont été crédités sur votre compte.\n\nRéf : ${res.reference}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erreur', 'Le dépôt a échoué. Réessayez.');
    } finally {
      setChargement(false);
    }
  }

  const op = OPERATEURS.find(o => o.id === operateur)!;

  return (
    <View style={s.conteneur}>

      {/* ── En-tête dégradé vert avec décorations ── */}
      <LinearGradient colors={DegradeVert} style={s.entete}>
        {/* Cercles décoratifs */}
        <View style={s.decoC1} />
        <View style={s.decoC2} />
        <View style={s.decoC3} />

        <View style={s.enteteRangee}>
          <TouchableOpacity style={s.retour} onPress={() => phase === 'ussd' ? setPhase('form') : router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.enteteTitre}>{t('depot.titre')}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Badge opérateur actif */}
        <View style={s.badgeOp}>
          <Ionicons name="phone-portrait-outline" size={14} color="rgba(255,255,255,0.8)" />
          <Text style={s.badgeOpTexte}>{t('depot.selectionne', { op: op.label })}</Text>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.scrollContenu}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >

          {phase === 'form' && (<>
          {/* ── Sélection opérateur ── */}
          <Text style={s.titreSec}>{t('depot.choisir_operateur')}</Text>
          <View style={s.operateursRangee}>
            {OPERATEURS.map(({ id, Logo }) => (
              <TouchableOpacity
                key={id}
                onPress={() => setOperateur(id)}
                activeOpacity={0.88}
                style={s.operateurWrap}
              >
                <Logo actif={operateur === id} />
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Compte de destination ── */}
          {comptes.length > 0 && (
            <>
              <Text style={s.titreSec}>{t('depot.compte_destination')}</Text>
              <View style={s.comptesListe}>
                {comptes.map(c => (
                  <TouchableOpacity
                    key={c.id}
                    style={[s.compteItem, compteId === c.id && s.compteItemActif]}
                    onPress={() => setCompteId(c.id)}
                    activeOpacity={0.8}
                  >
                    <View style={[s.compteIcone, compteId === c.id && s.compteIconeActif]}>
                      <Ionicons name="card-outline" size={17} color={compteId === c.id ? '#fff' : C.primaire} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.compteType, compteId === c.id && { color: C.primaire }]}>{c.type}</Text>
                    </View>
                    {compteId === c.id && <Ionicons name="checkmark-circle" size={20} color={C.primaire} />}
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {comptes.length === 0 && (
            <View style={s.avertissement}>
              <Ionicons name="alert-circle-outline" size={20} color="#E65100" />
              <Text style={s.avertissementTexte}>{t('depot.aucun_compte')}</Text>
            </View>
          )}

          {/* ── Formulaire ── */}
          <Text style={s.titreSec}>{t('depot.infos')}</Text>

          <ChampSaisie
            label={t('depot.numero', { op: op.label })}
            icone="phone-portrait-outline"
            value={telephone}
            onChangeText={v => setTelephone(formaterTelephone(v))}
            keyboardType="phone-pad"
            placeholder="6 XX XX XX XX"
          />

          <ChampSaisie
            label={t('depot.montant')}
            icone="cash-outline"
            value={montant}
            onChangeText={v => setMontant(formaterMontant(v))}
            keyboardType="numeric"
            placeholder="Ex : 10 000"
          />

          {/* Raccourcis */}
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
            titre={t('commun.continuer')}
            onPress={allerUSSD}
            desactive={!telephone || !montant || comptes.length === 0}
            style={{ marginTop: 8 }}
          />
          </>)}

          {/* ── ÉTAPE USSD ── */}
          {phase === 'ussd' && (<>
            <View style={s.ussdRecap}>
              <op.Logo actif />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={s.ussdRecapNom}>{op.label}</Text>
                <Text style={s.ussdRecapMontant}>{montant} FCFA</Text>
              </View>
            </View>

            <Text style={s.titreSec}>{t('depot.composez')}</Text>
            <View style={[s.ussdBox, { borderColor: op.couleur }]}>
              <Text style={s.ussdCode}>{op.ussd}</Text>
            </View>

            <View style={s.ussdEtapes}>
              <Text style={s.ussdEtape}>1. Composez <Text style={{ fontWeight: '800' }}>{op.ussd}</Text> depuis le {op.label}.</Text>
              <Text style={s.ussdEtape}>2. Suivez les instructions et validez le paiement de {montant} FCFA.</Text>
              <Text style={s.ussdEtape}>3. Revenez ici et confirmez ci-dessous.</Text>
            </View>

            <View style={[s.avertissement, { backgroundColor: C.primaire + '18' }]}>
              <Ionicons name="information-circle-outline" size={18} color={C.primaire} />
              <Text style={[s.avertissementTexte, { color: C.primaire }]}>
                {t('depot.credit_apres')}
              </Text>
            </View>

            <BoutonPrincipal
              titre={t('depot.jai_paye')}
              onPress={confirmerPaiement}
              chargement={chargement}
              style={{ marginTop: 8 }}
            />
          </>)}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
 return StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: C.fond },

  /* En-tête */
  entete: {
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 28,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  decoC1: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -60, right: -50,
  },
  decoC2: {
    position: 'absolute', width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: 20, right: 80,
  },
  decoC3: {
    position: 'absolute', width: 70, height: 70, borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -20, left: 30,
  },
  enteteRangee: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 14,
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
  badgeOp: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 20,
  },
  badgeOpTexte: {
    color: '#fff', fontSize: 12, fontWeight: '600',
  },

  /* Corps */
  scroll: { flex: 1 },
  scrollContenu: { padding: 20, paddingBottom: 60 },

  titreSec: {
    fontSize: 13, fontWeight: '700',
    color: C.texteSecondaire, marginBottom: 12, marginTop: 4,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },

  /* Opérateurs */
  operateursRangee: {
    flexDirection: 'row', gap: 14, marginBottom: 28,
  },
  operateurWrap: { flex: 1 },

  /* Comptes */
  comptesListe: { gap: 10, marginBottom: 24 },
  compteItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: C.bordure,
    gap: 12,
  },
  compteItemActif: { borderColor: C.primaire, backgroundColor: C.primaire + '12' },
  compteIcone: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: C.primaire + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  compteIconeActif: { backgroundColor: C.primaire },
  compteType: { fontSize: 13, fontWeight: '700', color: C.texte },
  compteNum: { fontSize: 11, color: C.texteFaible, marginTop: 1 },

  /* Avertissement */
  avertissement: {
    flexDirection: 'row', gap: 10,
    backgroundColor: '#FFF3E0',
    borderRadius: 12, padding: 14, marginBottom: 20,
  },
  avertissementTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },

  /* Raccourcis */
  raccourcis: {
    flexDirection: 'row', gap: 8,
    marginTop: -6, marginBottom: 20,
  },
  raccourciBtn: {
    flex: 1, paddingVertical: 9,
    backgroundColor: C.surface,
    borderRadius: 10, alignItems: 'center',
    borderWidth: 1, borderColor: C.bordure,
  },
  raccourciTexte: {
    fontSize: 13, fontWeight: '700', color: C.primaire,
  },

  /* USSD */
  ussdRecap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 24,
    borderWidth: 1, borderColor: C.bordure,
  },
  ussdRecapNom: { fontSize: 14, fontWeight: '800', color: C.texte },
  ussdRecapMontant: { fontSize: 13, fontWeight: '700', color: C.primaire, marginTop: 2 },
  ussdBox: {
    backgroundColor: C.surface, borderRadius: 16, paddingVertical: 22,
    alignItems: 'center', marginBottom: 20, borderWidth: 2,
  },
  ussdCode: { fontSize: 30, fontWeight: '900', color: C.texte, letterSpacing: 2 },
  ussdEtapes: { gap: 10, marginBottom: 20 },
  ussdEtape: { fontSize: 13, color: C.texteSecondaire, lineHeight: 19 },
 });
}
