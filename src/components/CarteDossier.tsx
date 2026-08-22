import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import ChampSaisie from './ChampSaisie';
import { comptesApi } from '../services/api/endpoints';
import { supprimerDossierEnAttenteSynchronisation } from '../services/serviceComptes';
import type { Compte, StatutCompte } from '../types';

const { width } = Dimensions.get('window');
const CARD_W = (width - 20 * 2 - 14) / 2;

const OPERATEURS = [
  { id: 'mtn',    label: 'MTN Mobile Money', ussd: '*126#',    couleur: '#FFCC00',
    logo: require('../../assets/images/mtn.png') as number },
  { id: 'orange', label: 'Orange Money',     ussd: '#150*50#', couleur: '#FF7900',
    logo: require('../../assets/images/orange.png') as number },
] as const;

type OperateurId = typeof OPERATEURS[number]['id'];

/**
 * Dossier d'ouverture en cours, vu par le sociétaire.
 *
 * Un dossier n'est pas un compte : il n'a ni solde ni carte. L'afficher comme
 * les autres, avec « 0 FCFA », laisserait croire à un compte vide alors que
 * rien n'a été versé — et surtout ne dirait pas au client ce qu'on attend de
 * lui. Cette carte répond à trois questions : où en est mon dossier, qu'est-ce
 * qu'on attend, et jusqu'à quand.
 */

const ETAPES: { statut: StatutCompte; libelle: string }[] = [
  { statut: 'en_attente', libelle: 'Vérification' },
  { statut: 'transmis_chef', libelle: 'Décision' },
  { statut: 'en_attente_paiement', libelle: 'Paiement' },
  { statut: 'actif', libelle: 'Actif' },
];

function fcfa(montant: number): string {
  return `${montant.toLocaleString('fr-FR')} FCFA`;
}

/** Restitue « encore 41 h » plutôt qu'une date à comparer mentalement. */
function tempsRestant(iso: string | null): string {
  if (!iso) return '';
  const restant = new Date(iso).getTime() - Date.now();
  if (restant <= 0) return 'délai dépassé';
  const heures = Math.floor(restant / 3_600_000);
  if (heures < 1) return `encore ${Math.ceil(restant / 60_000)} min`;
  if (heures < 24) return `encore ${heures} h`;
  return `encore ${Math.floor(heures / 24)} j`;
}

export default function CarteDossier({
  compte, onChangement,
}: {
  compte: Compte;
  onChangement: () => void;
}) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const [operateur, setOperateur] = useState<OperateurId>('mtn');
  const [telephone, setTelephone] = useState('');
  const [phase, setPhase] = useState<'bouton' | 'form' | 'ussd'>('bouton');
  const [enCours, setEnCours] = useState(false);

  const etape = ETAPES.findIndex(e => e.statut === compte.statut);
  const aRegler = compte.statut === 'en_attente_paiement';
  const refuse = compte.statut === 'refuse';
  const expire = compte.statut === 'expire';
  const synchronisationEnAttente = compte.numero.startsWith('HORS-LIGNE-');

  const op = OPERATEURS.find(o => o.id === operateur)!;

  function formaterTelephone(v: string): string {
    const c = v.replace(/\D/g, '').slice(0, 9);
    if (c.length <= 1) return c;
    if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
    if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
    if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
    return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
  }

  function allerUSSD() {
    if (!telephone || telephone.replace(/\D/g, '').length < 8) {
      Alert.alert('Numéro requis', 'Saisissez votre numéro Mobile Money (9 chiffres).');
      return;
    }
    setPhase('ussd');
  }

  async function confirmerPaiement() {
    setEnCours(true);
    try {
      const res = await comptesApi.reglerAdhesion(compte.id, telephone.replace(/\D/g, ''));
      if (!res.succes) {
        Alert.alert('Règlement refusé', res.erreur);
        return;
      }
      setPhase('bouton');
      setTelephone('');
      Alert.alert('Compte activé', 'Votre règlement est enregistré. Votre compte est actif.');
      onChangement();
    } finally {
      setEnCours(false);
    }
  }

  function confirmerSuppression() {
    Alert.alert(
      'Supprimer cette demande ?',
      "Elle sera supprimée de ce téléphone et ne sera pas envoyée à MyMOFI.",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive', onPress: async () => {
            await supprimerDossierEnAttenteSynchronisation(compte.id, compte.type);
            onChangement();
          },
        },
      ],
    );
  }

  return (
    <View style={[s.carte, aRegler && s.carteAction, refuse && s.carteRefus]}>
      <View style={s.entete}>
        <View style={[s.icone, aRegler && s.iconeAction]}>
          <Ionicons
            name={refuse || expire ? 'close-circle-outline' : aRegler ? 'card-outline' : 'time-outline'}
            size={20}
            color={refuse || expire ? '#b91c1c' : aRegler ? '#c2410c' : C.texteFaible}
          />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.titre}>{compte.type}</Text>
          <Text style={s.sousTitre}>
            {synchronisationEnAttente ? 'En attente de synchronisation' : `Dossier ${compte.numero}`}
          </Text>
        </View>
        {synchronisationEnAttente && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Options de la demande"
            onPress={confirmerSuppression}
            style={s.options}
          >
            <Ionicons name="ellipsis-vertical" size={20} color={C.texteFaible} />
          </TouchableOpacity>
        )}
      </View>

      {/* Fil des étapes — masqué quand le dossier est clos. */}
      {!refuse && !expire && (
        <View style={s.fil}>
          {ETAPES.map((e, i) => (
            <View key={e.statut} style={s.filItem}>
              <View style={[
                s.pastille,
                i < etape && s.pastilleFaite,
                i === etape && s.pastilleCourante,
              ]}>
                <Text style={[s.pastilleTxt, i <= etape && s.pastilleTxtActif]}>
                  {i < etape ? '✓' : i + 1}
                </Text>
              </View>
              <Text style={[s.filLabel, i <= etape && s.filLabelActif]}>{e.libelle}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={s.message}>
        {synchronisationEnAttente &&
          "Votre demande est enregistrée sur ce téléphone. Elle sera envoyée à l'agence dès le retour du réseau."}
        {compte.statut === 'en_attente' && !synchronisationEnAttente &&
          "Vos pièces sont au guichet de votre agence. La guichetière les vérifie."}
        {compte.statut === 'transmis_chef' &&
          "Vos pièces sont vérifiées. Le chef d'agence examine votre demande."}
        {aRegler &&
          `Votre demande est acceptée. Réglez ${fcfa(compte.montantAPayer)} pour activer votre compte.`}
        {refuse && `Demande refusée${compte.motifRefus ? ` : ${compte.motifRefus}` : '.'} Rapprochez-vous de votre agence.`}
        {expire && "Le délai de règlement est dépassé. Vous pouvez déposer une nouvelle demande."}
      </Text>

      {aRegler && compte.paiementAvant && (
        <View style={s.echeance}>
          <Ionicons name="alarm-outline" size={14} color="#c2410c" />
          <Text style={s.echeanceTxt}>{tempsRestant(compte.paiementAvant)} pour régler</Text>
        </View>
      )}

      {aRegler && phase === 'bouton' && (
        <TouchableOpacity style={s.bouton} onPress={() => setPhase('form')} activeOpacity={0.85}>
          <Ionicons name="card-outline" size={16} color="#fff" />
          <Text style={s.boutonTxt}>Régler {fcfa(compte.montantAPayer)}</Text>
        </TouchableOpacity>
      )}

      {aRegler && phase === 'form' && (
        <View style={s.saisie}>
          <View style={s.operateursRangee}>
            {OPERATEURS.map(o => (
              <TouchableOpacity
                key={o.id}
                onPress={() => setOperateur(o.id)}
                activeOpacity={0.88}
                style={[s.operateurCarte, operateur === o.id && { borderColor: o.couleur }]}
              >
                <Image source={o.logo} style={s.operateurLogo} contentFit="cover" />
                {operateur === o.id && (
                  <View style={s.operateurCoche}>
                    <Ionicons name="checkmark-circle" size={18} color={o.couleur} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
          <ChampSaisie
            label={`Numéro ${op.label}`}
            icone="phone-portrait-outline"
            value={telephone}
            onChangeText={v => setTelephone(formaterTelephone(v))}
            keyboardType="phone-pad"
            placeholder="6 XX XX XX XX"
          />
          <View style={s.saisieBoutons}>
            <TouchableOpacity
              style={[s.bouton, { flex: 1 }]}
              onPress={allerUSSD}
              activeOpacity={0.85}
            >
              <Text style={s.boutonTxt}>Continuer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.boutonSecondaire}
              onPress={() => { setPhase('bouton'); setTelephone(''); }}
            >
              <Text style={s.boutonSecondaireTxt}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {aRegler && phase === 'ussd' && (
        <View style={s.saisie}>
          <View style={[s.ussdBox, { borderColor: op.couleur }]}>
            <Text style={s.ussdCode}>{op.ussd}</Text>
          </View>
          <Text style={s.ussdEtape}>1. Composez <Text style={{ fontWeight: '800' }}>{op.ussd}</Text> depuis le {op.label}.</Text>
          <Text style={s.ussdEtape}>2. Suivez les instructions et validez le paiement de {fcfa(compte.montantAPayer)}.</Text>
          <Text style={s.ussdEtape}>3. Revenez ici et confirmez ci-dessous.</Text>
          <View style={s.saisieBoutons}>
            <TouchableOpacity
              style={[s.bouton, { flex: 1 }, enCours && s.boutonInactif]}
              onPress={confirmerPaiement}
              disabled={enCours}
              activeOpacity={0.85}
            >
              <Text style={s.boutonTxt}>{enCours ? 'Envoi…' : "J'ai payé"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.boutonSecondaire}
              onPress={() => setPhase('form')}
            >
              <Text style={s.boutonSecondaireTxt}>Retour</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    carte: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 12,
      borderWidth: 1.5, borderColor: C.bordure,
    },
    // Un règlement attendu appelle un geste : la carte se distingue.
    carteAction: { borderColor: '#fed7aa', backgroundColor: '#fff7ed' },
    carteRefus: { borderColor: '#fecaca' },

    entete: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    icone: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface2,
      justifyContent: 'center', alignItems: 'center',
    },
    iconeAction: { backgroundColor: '#ffedd5' },
    options: { padding: 6, marginRight: -6 },
    titre: { fontSize: 14, fontWeight: '800', color: C.texte },
    sousTitre: { fontSize: 11, color: C.texteFaible, marginTop: 2 },

    fil: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
    filItem: { alignItems: 'center', flex: 1 },
    pastille: {
      width: 22, height: 22, borderRadius: 11, backgroundColor: C.bordure,
      justifyContent: 'center', alignItems: 'center', marginBottom: 4,
    },
    pastilleFaite: { backgroundColor: C.primaire },
    pastilleCourante: { backgroundColor: '#c2410c' },
    pastilleTxt: { fontSize: 10, fontWeight: '800', color: C.texteFaible },
    pastilleTxtActif: { color: '#fff' },
    filLabel: { fontSize: 9, color: C.texteFaible, fontWeight: '600' },
    filLabelActif: { color: C.texte },

    message: { fontSize: 12, color: C.texteSecondaire, lineHeight: 18 },

    echeance: {
      flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10,
      backgroundColor: '#ffedd5', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
      alignSelf: 'flex-start',
    },
    echeanceTxt: { fontSize: 11, fontWeight: '700', color: '#c2410c' },

    bouton: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.primaire, borderRadius: 12, paddingVertical: 12, marginTop: 12,
    },
    boutonInactif: { opacity: 0.6 },
    boutonTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },

    saisie: { marginTop: 12 },
    champ: {
      backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.bordure,
      borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
      fontSize: 13, color: C.texte,
    },
    saisieBoutons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    boutonSecondaire: { paddingHorizontal: 16, paddingVertical: 12, marginTop: 12 },
    boutonSecondaireTxt: { fontSize: 13, fontWeight: '600', color: C.texteFaible },

    operateursRangee: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    operateurCarte: {
      width: CARD_W, height: 60, borderRadius: 12, overflow: 'hidden',
      borderWidth: 2, borderColor: 'transparent', backgroundColor: '#fff',
    },
    operateurLogo: { width: '100%', height: '100%' },
    operateurCoche: {
      position: 'absolute', top: 4, right: 4,
      backgroundColor: '#fff', borderRadius: 9,
    },

    ussdBox: {
      backgroundColor: C.surface, borderRadius: 14, paddingVertical: 16,
      alignItems: 'center', marginBottom: 12, borderWidth: 2,
    },
    ussdCode: { fontSize: 24, fontWeight: '900', color: C.texte, letterSpacing: 2 },
    ussdEtape: { fontSize: 12, color: C.texteSecondaire, lineHeight: 18, marginBottom: 6 },
  });
}
