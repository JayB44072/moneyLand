import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Platform, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { souscrireParts, VALEUR_UNITAIRE_PART } from '../../services/servicePartsSociales';
import { obtenirComptes } from '../../services/serviceComptes';
import { useAuth } from '../../contexts/AuthContext';
import { partagerPDF, telechargerPDF, STYLES_PDF } from '../../utils/documentPdf';
import SelecteurCompte from '../../components/SelecteurCompte';
import type { SouscriptionPart, Compte } from '../../types';

export default function EcranSouscrireParts() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const { utilisateur } = useAuth();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);

  const [nombre, setNombre] = useState(5);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [chargement, setChargement] = useState(false);
  const [resultat, setResultat] = useState<SouscriptionPart | null>(null);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
  }, []);

  const montantTotal = nombre * VALEUR_UNITAIRE_PART;
  const compteActif = comptes.find(c => c.id === compteId);
  const methodeLabel = compteActif ? `${compteActif.type} ****${compteActif.numero.slice(-4)}` : '';

  async function confirmer() {
    if (!compteId) { Alert.alert('Compte requis', 'Sélectionnez un compte pour débiter.'); return; }
    if (compteActif && montantTotal > compteActif.solde) {
      Alert.alert('Solde insuffisant', `Solde disponible : ${formatMonnaie(compteActif.solde)}`);
      return;
    }
    setChargement(true);
    try {
      const souscr = await souscrireParts(nombre, methodeLabel as any, compteId);
      setResultat(souscr);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setChargement(false);
    }
  }

  function recuHTML(r: SouscriptionPart): string {
    return `<html><head>${STYLES_PDF}</head><body>
      <div class="entete"><div class="logo">ML</div><div class="titre">REÇU DE SOUSCRIPTION</div></div>
      <div class="nom">${utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : 'Membre'}</div>
      <div class="sous">Parts sociales</div>
      <table>
        <tr><td class="cle">Référence</td><td class="val">${r.reference}</td></tr>
        <tr><td class="cle">Date</td><td class="val">${new Date(r.date).toLocaleDateString('fr-FR')}</td></tr>
        <tr><td class="cle">Nombre de parts</td><td class="val">${r.nombreParts}</td></tr>
        <tr><td class="cle">Valeur unitaire</td><td class="val">${formatMonnaie(r.valeurUnitaire)}</td></tr>
        <tr><td class="cle">Montant total</td><td class="val">${formatMonnaie(r.montantTotal)}</td></tr>
        <tr><td class="cle">Statut</td><td class="val">Validé</td></tr>
      </table>
      <div class="mention">Ce reçu atteste de votre souscription de parts sociales auprès de Moneyland Finances.</div>
    </body></html>`;
  }

  if (resultat) {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.succes}>
          <Ionicons name="checkmark-circle" size={72} color={C.primaire} />
          <Text style={s.succesTitre}>Souscription confirmée !</Text>
          <View style={s.recuCard}>
            <Text style={s.recuRef}>{resultat.reference}</Text>
            <View style={s.recuSep} />
            {[
              { k: 'Date',           v: new Date(resultat.date).toLocaleDateString('fr-FR') },
              { k: 'Nombre de parts',v: `${resultat.nombreParts} parts` },
              { k: 'Valeur unitaire',v: formatMonnaie(resultat.valeurUnitaire) },
              { k: 'Méthode',        v: resultat.methode },
              { k: 'Montant',        v: formatMonnaie(resultat.montantTotal) },
              { k: 'Statut',         v: '✓ Validé' },
            ].map(({ k, v }) => (
              <View key={k} style={s.recuLigne}>
                <Text style={s.recuCle}>{k}</Text>
                <Text style={[s.recuVal, k === 'Statut' && { color: C.succes }]}>{v}</Text>
              </View>
            ))}
          </View>
          <View style={s.btnsRow}>
            <TouchableOpacity style={s.btnSecondaire} onPress={() => partagerPDF(recuHTML(resultat), `Recu_${resultat.reference}`)}>
              <Ionicons name="share-outline" size={18} color={C.primaire} />
              <Text style={s.btnSecondaireTxt}>Partager</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnSecondaire} onPress={() => telechargerPDF(recuHTML(resultat), `Recu_${resultat.reference}`)}>
              <Ionicons name="download-outline" size={18} color={C.primaire} />
              <Text style={s.btnSecondaireTxt}>Télécharger</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={s.btnPrimaire} onPress={() => router.back()}>
            <Text style={s.btnPrimaireTxt}>Retour aux parts sociales</Text>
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
        <Text style={s.headerTitre}>Souscrire des parts</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={s.section}>
          <Text style={s.label}>Nombre de parts</Text>
          <View style={s.selecteurRow}>
            <TouchableOpacity style={s.btnQte} onPress={() => setNombre(Math.max(1, nombre - 1))}>
              <Ionicons name="remove" size={22} color={C.primaire} />
            </TouchableOpacity>
            <Text style={s.nbParts}>{nombre}</Text>
            <TouchableOpacity style={s.btnQte} onPress={() => setNombre(nombre + 1)}>
              <Ionicons name="add" size={22} color={C.primaire} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={s.recapCard}>
          <View style={s.recapLigne}>
            <Text style={s.recapLabel}>Valeur unitaire</Text>
            <Text style={s.recapVal}>{formatMonnaie(VALEUR_UNITAIRE_PART)}</Text>
          </View>
          <View style={s.recapLigne}>
            <Text style={s.recapLabel}>Montant total</Text>
            <Text style={[s.recapVal, { fontSize: 22, color: C.primaire }]}>{formatMonnaie(montantTotal)}</Text>
          </View>
        </View>

        <View style={s.section}>
          <SelecteurCompte
            comptes={comptes}
            compteSelectionne={compteId}
            onSelectionner={setCompteId}
            label="Compte à débiter"
          />
        </View>

        <TouchableOpacity
          style={[s.btnPrimaire, chargement && { opacity: 0.7 }]}
          onPress={confirmer}
          disabled={chargement}
        >
          <Text style={s.btnPrimaireTxt}>{chargement ? 'Traitement...' : 'Confirmer la souscription'}</Text>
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
    section: { marginBottom: 20 },
    label: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 12 },
    selecteurRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
    btnQte: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
      borderWidth: 1.5, borderColor: C.primaire,
    },
    nbParts: { fontSize: 36, fontWeight: '900', color: C.texte, minWidth: 60, textAlign: 'center' },
    recapCard: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    recapLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
    recapLabel: { fontSize: 14, color: C.texteSecondaire },
    recapVal: { fontSize: 16, fontWeight: '800', color: C.texte },
    btnPrimaire: {
      backgroundColor: C.primaire, borderRadius: 14, padding: 16, alignItems: 'center',
    },
    btnPrimaireTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
    succes: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    succesTitre: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 20, marginTop: 10 },
    recuCard: {
      width: '100%', backgroundColor: C.surface, borderRadius: 20, padding: 20, marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
    },
    recuRef: { fontSize: 14, fontWeight: '800', color: C.primaire, textAlign: 'center', marginBottom: 12 },
    recuSep: { height: 1, backgroundColor: C.bordure, marginBottom: 12 },
    recuLigne: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    recuCle: { fontSize: 13, color: C.texteSecondaire },
    recuVal: { fontSize: 13, fontWeight: '700', color: C.texte },
    btnsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    btnSecondaire: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      backgroundColor: C.surface, borderRadius: 12, padding: 12,
      borderWidth: 1.5, borderColor: C.primaire,
    },
    btnSecondaireTxt: { color: C.primaire, fontWeight: '700' },
  });
}
