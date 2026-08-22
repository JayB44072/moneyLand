import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import ActionsEnTete from '../../components/ActionsEnTete';
import ModaleSecret from '../../components/ModaleSecret';
import { obtenirComptes } from '../../services/serviceComptes';
import { TYPES_INFO } from '../../constants/typesComptes';
import CarteDossier from '../../components/CarteDossier';
import SkeletonComptes from '../../components/skeletons/SkeletonComptes';
import type { Compte, StatutCompte } from '../../types';

function formaterSolde(n: number) {
  return n.toLocaleString('fr-FR');
}

function iconeCompte(type: string) {
  const t = type.toLowerCase();
  if (t.includes('épargne') || t.includes('epargne')) return 'wallet-outline';
  if (t.includes('devise') || t.includes('dollar')) return 'cash-outline';
  return 'card-outline';
}


/**
 * État du compte, tel que le serveur l'a décidé.
 *
 * Les couleurs portent la gravité : orange pour ce qui est en cours et
 * réversible, rouge pour un refus, vert pour un compte ouvert. Un dossier en
 * attente affiché en rouge ferait croire à un rejet.
 */
const LIBELLE_STATUT: Record<string, { texte: string; fond: string; encre: string }> = {
  en_attente: { texte: 'En attente au guichet', fond: '#FFF3E0', encre: '#E65100' },
  transmis_chef: { texte: "Chez le chef d'agence", fond: '#FFF3E0', encre: '#E65100' },
  en_attente_paiement: { texte: 'Paiement attendu', fond: '#FFF3E0', encre: '#C2410C' },
  actif: { texte: 'Actif', fond: '#E8F5E9', encre: '#2E7D32' },
  refuse: { texte: 'Refusé', fond: '#FFEBEE', encre: '#C62828' },
  expire: { texte: 'Délai dépassé', fond: '#FFEBEE', encre: '#C62828' },
  suspendu: { texte: 'Suspendu', fond: '#FFF3E0', encre: '#E65100' },
  ferme: { texte: 'Fermé', fond: '#EEEEEE', encre: '#616161' },
};

function BadgeStatut({ statut, styles }: { statut: string; styles: any }) {
  const t = LIBELLE_STATUT[statut] ?? LIBELLE_STATUT.en_attente;
  return (
    <View style={[styles.badgeActif, { backgroundColor: t.fond }]}>
      <Text style={[styles.badgeActifTxt, { color: t.encre }]}>{t.texte}</Text>
    </View>
  );
}

/**
 * Statuts pour lesquels le compte n'existe pas encore : c'est un dossier en
 * cours, sans solde ni carte, qui s'affiche différemment.
 */
const DOSSIERS: StatutCompte[] = [
  'en_attente', 'transmis_chef', 'en_attente_paiement', 'refuse', 'expire',
];

export default function EcranComptes() {
  const router = useRouter();
  const { C } = useTheme();
  const { t } = useLangue();
  const insets = useSafeAreaInsets();
  const [comptes, setComptes] = useState<Compte[]>([]);
  // Masqué par défaut : le solde ne se dévoile qu'après saisie du code secret.
  const [soldeVisible, setSoldeVisible] = useState(false);
  const [demandePin, setDemandePin] = useState(false);
  const [chargement, setChargement] = useState(true);

  const s = React.useMemo(() => creerStyles(C), [C]);

  useFocusEffect(useCallback(() => {
    setChargement(true);
    obtenirComptes().then(setComptes).finally(() => setChargement(false));
  }, []));

  const soldeTotal = comptes.reduce((sum, c) => sum + c.solde, 0);
  const comptesActifs = comptes.filter(c => c.statut === 'actif');

  if (chargement) return <SkeletonComptes topPad={insets.top} />;

  const ACTIONS_RAPIDES = [
    { icone: 'swap-horizontal-outline',   cle: 'action.virement',   route: '/transfert' },
    { icone: 'arrow-down-circle-outline', cle: 'action.depot',      route: '/depot-mobile-money' },
    { icone: 'arrow-up-circle-outline',   cle: 'action.retrait',    route: '/retrait-mobile-money' },
    { icone: 'list-outline',              cle: 'action.historique', route: '/historique-transferts' },
  ] as const;

  const AVANTAGES = [
    { icone: 'shield-checkmark-outline', cle: 'comptes.avantage1' },
    { icone: 'flash-outline',            cle: 'comptes.avantage2' },
    { icone: 'phone-portrait-outline',   cle: 'comptes.avantage3' },
    { icone: 'trending-up-outline',      cle: 'comptes.avantage4' },
  ] as const;

  return (
    <View style={[s.conteneur, { paddingTop: insets.top }]}>
      {/* En-tête gradient */}
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC1} /><View style={s.decoC2} />

        <View style={s.enteteRangee}>
          <Text style={s.enteteTitre}>{t('accueil.mes_comptes')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ActionsEnTete couleur="#fff" surFondColore />
            <TouchableOpacity style={s.btnAjout} onPress={() => router.push('/ouverture-compte')}>
              <Ionicons name="add" size={22} color={C.primaire} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={s.soldeRow}>
          <View style={{ flex: 1 }}>
            <View style={s.soldeLabelRow}>
              <Text style={s.soldeLabel}>{t('accueil.solde_total')}</Text>
              <TouchableOpacity onPress={() => (soldeVisible ? setSoldeVisible(false) : setDemandePin(true))}>
                <Ionicons name={soldeVisible ? 'eye-outline' : 'eye-off-outline'} size={16} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </View>
            <Text style={s.soldeMontant}>
              {soldeVisible ? `${formaterSolde(soldeTotal)} XAF` : '••• ••• XAF'}
            </Text>
            {comptes.length > 0 && (
              <View style={s.badgeHausse}>
                <Ionicons name="trending-up-outline" size={11} color="#4CAF50" />
                <Text style={s.badgeHausseTxt}>+4,2% {t('profil.ce_mois')}</Text>
              </View>
            )}
          </View>
          <View style={s.iconeBanqueWrap}>
            <Ionicons name="business-outline" size={48} color="rgba(255,255,255,0.12)" />
          </View>
        </View>
      </LinearGradient>

      <ModaleSecret
        visible={demandePin}
        titre="Afficher votre solde"
        message="Saisissez votre code secret pour dévoiler le montant."
        onConfirme={() => { setDemandePin(false); setSoldeVisible(true); }}
        onAnnule={() => setDemandePin(false)}
      />

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>

        {/* Dossiers en cours d'ouverture : ils appellent une action du client,
            ils passent donc avant les comptes qui, eux, fonctionnent. */}
        {comptes.filter(c => DOSSIERS.includes(c.statut)).map(dossier => (
          <CarteDossier
            key={dossier.id}
            compte={dossier}
            onChangement={() => obtenirComptes().then(setComptes)}
          />
        ))}

        {/* Liste des comptes */}
        {comptes.filter(c => !DOSSIERS.includes(c.statut)).map(compte => (
          <TouchableOpacity
            key={compte.id}
            style={s.compteCard}
            activeOpacity={0.85}
            onPress={() => router.push({ pathname: '/detail-compte', params: { id: compte.id } })}
          >
            <View style={s.compteGauche}>
              <View style={s.compteIconeBox}>
                <Ionicons name={iconeCompte(compte.type) as any} size={20} color="#fff" />
              </View>
              <View style={s.compteTextes}>
                <Text style={s.compteType}>{compte.type}</Text>
                <Text style={s.compteNumero}>
                  {`ML${compte.numero.replace(/\D/g, '').slice(0, 4)} ${compte.numero.slice(-4)}`}
                </Text>
              </View>
            </View>
            <View style={s.compteDroit}>
              <Text style={s.compteSolde}>
                {compte.statut === 'en_attente' || compte.statut === 'transmis_chef'
                  ? '— XAF'
                  : soldeVisible ? `${formaterSolde(compte.solde)} XAF` : '••• XAF'}
              </Text>
              <View style={s.compteBasDroit}>
                <BadgeStatut statut={compte.statut} styles={s} />
                <Text style={s.detailsLien}>{t('comptes.details')} <Text style={s.fleche}>›</Text></Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {/* Bannière promo */}
        {comptes.length > 0 && !comptes.some(c => c.type.toLowerCase().includes('épargne')) && (
          <View style={s.bannierePromo}>
            <View style={s.banniereIcone}>
              <Text style={{ fontSize: 28 }}>🎯</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.banniereTitre}>{t('comptes.promo_titre')}</Text>
              <Text style={s.banniereDesc}>{t('comptes.promo_desc')}</Text>
            </View>
            <TouchableOpacity style={s.banniereBouton} onPress={() => router.push('/(tabs)/epargne')}>
              <Text style={s.banniereBoutonTxt}>{t('comptes.promo_bouton')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Actions rapides — nécessitent un compte actif : un dossier en
            cours n'a ni solde ni carte, aucune opération n'y est possible. */}
        {comptesActifs.length > 0 && (
          <>
            <Text style={s.titreSec}>{t('accueil.actions_rapides')}</Text>
            <View style={s.actionsGrille}>
              {ACTIONS_RAPIDES.map(a => (
                <TouchableOpacity
                  key={a.cle}
                  style={s.actionItem}
                  activeOpacity={0.7}
                  onPress={() => router.push(a.route as any)}
                >
                  <View style={s.actionIconeBox}>
                    <Ionicons name={a.icone as any} size={22} color={C.primaire} />
                  </View>
                  <Text style={s.actionLabel}>{t(a.cle)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Nouveau compte */}
        {comptes.length > 0 && (
          <TouchableOpacity style={s.btnNouveauCompte} onPress={() => router.push('/ouverture-compte')}>
            <Ionicons name="add-circle-outline" size={20} color={C.primaire} />
            <Text style={s.btnNouveauCompteTxt}>{t('comptes.nouveau')}</Text>
          </TouchableOpacity>
        )}

        {/* État vide */}
        {comptes.length === 0 && (
          <View style={s.vide}>
            <LinearGradient colors={DegradeVert} style={s.videIllus}>
              <Ionicons name="card-outline" size={44} color="#fff" />
            </LinearGradient>
            <Text style={s.videTitre}>{t('comptes.vide_titre')}</Text>
            <Text style={s.videDesc}>{t('comptes.vide_desc')}</Text>
            <BoutonPrincipal titre={t('comptes.vide_bouton')}
              onPress={() => router.push('/ouverture-compte')} style={{ width: '100%', marginBottom: 24 }} />
            <View style={s.avantages}>
              {AVANTAGES.map((a, i) => (
                <View key={i} style={s.avantage}>
                  <View style={s.avantageIcone}>
                    <Ionicons name={a.icone as any} size={18} color={C.primaire} />
                  </View>
                  <Text style={s.avantageTexte}>{t(a.cle)}</Text>
                </View>
              ))}
            </View>
            <Text style={s.typesTitre}>{t('comptes.types_titre')}</Text>
            <View style={s.typesGrille}>
              {TYPES_INFO.map(ti => (
                <View key={ti.code} style={[s.typeCard, { backgroundColor: ti.couleur }]}>
                  <Ionicons name={ti.icone as any} size={20} color={ti.texte} />
                  <Text style={[s.typeCode, { color: ti.texte }]}>{ti.code}</Text>
                  <Text style={[s.typeLabel, { color: ti.texte }]}>{ti.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    entete: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, overflow: 'hidden' },
    decoC1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40 },
    decoC2: { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -30, left: 60 },
    enteteRangee: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    enteteTitre: { fontSize: 20, fontWeight: '800', color: '#fff' },
    btnAjout: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },

    soldeRow: { flexDirection: 'row', alignItems: 'center' },
    soldeLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    soldeLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
    soldeMontant: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: 0.5, marginBottom: 10 },
    badgeHausse: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: 'rgba(76,175,80,0.2)', borderRadius: 12,
      paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start',
    },
    badgeHausseTxt: { color: '#4CAF50', fontSize: 11, fontWeight: '700' },
    iconeBanqueWrap: { justifyContent: 'center', alignItems: 'center', marginLeft: 8 },

    scroll: { flex: 1 },
    scrollContenu: { padding: 16, paddingBottom: 110 },

    compteCard: {
      backgroundColor: C.surface, borderRadius: 18, padding: 16,
      flexDirection: 'row', alignItems: 'center', marginBottom: 12,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
    },
    compteGauche: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
    compteIconeBox: {
      width: 46, height: 46, borderRadius: 23,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center',
    },
    compteTextes: { flex: 1 },
    compteType: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 3 },
    compteNumero: { fontSize: 12, color: C.texteFaible, letterSpacing: 0.3 },
    compteDroit: { alignItems: 'flex-end', gap: 6 },
    compteSolde: { fontSize: 15, fontWeight: '800', color: C.texte },
    compteBasDroit: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    badgeActif: { backgroundColor: C.primaire + '22', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    badgeInactif: { backgroundColor: '#FFF3E0' },
    badgeActifTxt: { fontSize: 10, fontWeight: '700', color: C.primaire },
    detailsLien: { fontSize: 12, color: C.texteFaible, fontWeight: '500' },
    fleche: { fontSize: 14, color: C.primaire, fontWeight: '700' },

    bannierePromo: {
      backgroundColor: C.surface, borderRadius: 18, padding: 16, marginBottom: 20,
      borderWidth: 1, borderColor: C.bordure,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    },
    banniereIcone: { marginBottom: 10 },
    banniereTitre: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 6, lineHeight: 20 },
    banniereDesc: { fontSize: 12, color: C.texteSecondaire, lineHeight: 17, marginBottom: 14 },
    banniereBouton: { backgroundColor: C.primaire, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
    banniereBoutonTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },

    titreSec: {
      fontSize: 13, fontWeight: '700', color: C.texteSecondaire,
      textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14,
    },
    actionsGrille: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    actionItem: { flex: 1, alignItems: 'center', gap: 8 },
    actionIconeBox: {
      width: 56, height: 56, borderRadius: 16,
      backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    actionLabel: { fontSize: 11, fontWeight: '600', color: C.texteSecondaire, textAlign: 'center' },

    btnNouveauCompte: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      paddingVertical: 15, backgroundColor: C.surface, borderRadius: 16,
      borderWidth: 1.5, borderColor: C.primaire, borderStyle: 'dashed',
    },
    btnNouveauCompteTxt: { fontSize: 14, fontWeight: '700', color: C.primaire },

    vide: { alignItems: 'center', paddingTop: 8 },
    videIllus: { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    videTitre: { fontSize: 18, fontWeight: '800', color: C.texte, textAlign: 'center', marginBottom: 10 },
    videDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20, marginBottom: 24, paddingHorizontal: 10 },
    avantages: { width: '100%', backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 12, marginBottom: 24 },
    avantage: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avantageIcone: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center' },
    avantageTexte: { fontSize: 13, color: C.texte, fontWeight: '500', flex: 1 },
    typesTitre: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, alignSelf: 'flex-start', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
    typesGrille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%' },
    typeCard: { width: '47%', borderRadius: 12, padding: 12, gap: 4 },
    typeCode: { fontSize: 11, fontWeight: '800', marginTop: 4 },
    typeLabel: { fontSize: 11, fontWeight: '500', lineHeight: 15 },
  });
}
