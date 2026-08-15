import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import { comptesApi } from '../services/api/endpoints';
import type { Compte, StatutCompte } from '../types';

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
  const [reference, setReference] = useState('');
  const [saisieOuverte, setSaisieOuverte] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const etape = ETAPES.findIndex(e => e.statut === compte.statut);
  const aRegler = compte.statut === 'en_attente_paiement';
  const refuse = compte.statut === 'refuse';
  const expire = compte.statut === 'expire';

  async function regler() {
    if (reference.trim().length < 3) {
      Alert.alert('Référence requise', 'Saisissez la référence de votre paiement Mobile Money.');
      return;
    }
    setEnCours(true);
    try {
      const res = await comptesApi.reglerAdhesion(compte.id, reference.trim());
      if (!res.succes) {
        Alert.alert('Règlement refusé', res.erreur);
        return;
      }
      setSaisieOuverte(false);
      setReference('');
      Alert.alert('Compte activé', 'Votre règlement est enregistré. Votre compte est actif.');
      onChangement();
    } finally {
      setEnCours(false);
    }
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
          <Text style={s.sousTitre}>Dossier {compte.numero}</Text>
        </View>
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
        {compte.statut === 'en_attente' &&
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

      {aRegler && !saisieOuverte && (
        <TouchableOpacity style={s.bouton} onPress={() => setSaisieOuverte(true)} activeOpacity={0.85}>
          <Ionicons name="card-outline" size={16} color="#fff" />
          <Text style={s.boutonTxt}>Régler {fcfa(compte.montantAPayer)}</Text>
        </TouchableOpacity>
      )}

      {aRegler && saisieOuverte && (
        <View style={s.saisie}>
          <TextInput
            style={s.champ}
            value={reference}
            onChangeText={setReference}
            placeholder="Référence de votre paiement Mobile Money"
            placeholderTextColor={C.texteFaible}
            autoFocus
          />
          <View style={s.saisieBoutons}>
            <TouchableOpacity
              style={[s.bouton, { flex: 1 }, enCours && s.boutonInactif]}
              onPress={regler}
              disabled={enCours}
              activeOpacity={0.85}
            >
              <Text style={s.boutonTxt}>{enCours ? 'Envoi…' : 'Confirmer'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.boutonSecondaire}
              onPress={() => { setSaisieOuverte(false); setReference(''); }}
            >
              <Text style={s.boutonSecondaireTxt}>Annuler</Text>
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
  });
}
