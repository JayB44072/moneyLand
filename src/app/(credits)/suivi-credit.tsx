import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import EnTete from '../../components/EnTete';
import BadgeStatut from '../../components/BadgeStatut';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirCredits, traiterCreditsEnAttente, rembourserMensualite, totalDu } from '../../services/serviceCredits';
import { obtenirComptes } from '../../services/serviceComptes';
import type { Credit, Compte } from '../../types';

function formaterDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function EcranSuiviCredit() {
  const { C } = useTheme();
  const styles = React.useMemo(() => creerStyles(C), [C]);
  const { creditId } = useLocalSearchParams<{ creditId?: string }>();
  const [credits, setCredits] = useState<Credit[]>([]);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [paiement, setPaiement] = useState(false);

  const charger = useCallback(async () => {
    await traiterCreditsEnAttente(); // approbation simulée des demandes en attente
    setCredits(await obtenirCredits());
    setComptes(await obtenirComptes());
  }, []);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const creditActif = creditId
    ? (credits.find(c => c.id === creditId) ?? credits.find(c => c.statut === 'actif'))
    : credits.find(c => c.statut === 'actif') ?? credits.find(c => c.statut === 'en_attente');

  async function payerMensualite() {
    if (!creditActif) return;
    const compte = comptes[0];
    if (!compte) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte pour rembourser votre crédit.");
      return;
    }
    const restant = totalDu(creditActif) - creditActif.montantRembourse;
    const aPayes = Math.min(creditActif.mensualite, restant);
    Alert.alert(
      'Payer une mensualité',
      `${formatMonnaie(aPayes)} seront débités de votre compte ${compte.type} (solde : ${formatMonnaie(compte.solde)}).`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            setPaiement(true);
            try {
              const maj = await rembourserMensualite(creditActif.id, compte.id);
              await charger();
              if (maj.statut === 'rembourse') {
                Alert.alert('Crédit soldé 🎉', 'Félicitations, votre crédit est entièrement remboursé !');
              }
            } catch (e: any) {
              Alert.alert('Erreur', e.message || 'Le paiement a échoué.');
            } finally {
              setPaiement(false);
            }
          },
        },
      ]
    );
  }

  const total = creditActif ? totalDu(creditActif) : 0;
  const pct = creditActif && total > 0 ? Math.min(100, Math.round((creditActif.montantRembourse / total) * 100)) : 0;

  return (
    <View style={styles.conteneur}>
      <EnTete titre="Suivi de crédit" afficherRetour />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {creditActif ? (
          <>
            {creditActif.statut === 'en_attente' && (
              <View style={styles.attenteBox}>
                <Ionicons name="hourglass-outline" size={18} color="#E65100" />
                <Text style={styles.attenteTexte}>
                  Demande en cours d'examen. Le montant sera versé sur votre compte dès l'approbation.
                </Text>
              </View>
            )}

            <View style={styles.carte}>
              <View style={styles.entete}>
                <Text style={styles.type}>{creditActif.type}</Text>
                <BadgeStatut statut={creditActif.statut} />
              </View>
              <Text style={styles.montantTotal}>{formatMonnaie(creditActif.montant)}</Text>
              <Text style={styles.label}>Montant emprunté</Text>

              <View style={styles.separateur} />

              <View style={styles.progression}>
                <Text style={styles.progressionLabel}>Progression du remboursement</Text>
                <View style={styles.barreConteneur}>
                  <View style={[styles.barre, { width: `${pct}%` as any }]} />
                </View>
                <Text style={styles.progressionTexte}>
                  {formatMonnaie(creditActif.montantRembourse)} / {formatMonnaie(total)} ({pct}%)
                </Text>
              </View>
            </View>

            <View style={styles.infos}>
              {[
                { label: 'Mensualité', valeur: formatMonnaie(creditActif.mensualite) },
                { label: 'Taux d\'intérêt', valeur: `${creditActif.tauxInteret}% /an` },
                { label: 'Durée', valeur: `${creditActif.dureesMois} mois` },
                { label: 'Total à rembourser', valeur: formatMonnaie(total) },
                { label: 'Date de début', valeur: formaterDate(creditActif.dateDebut) },
                { label: 'Date d\'échéance', valeur: formaterDate(creditActif.dateFin) },
                { label: 'Restant dû', valeur: formatMonnaie(Math.max(0, total - creditActif.montantRembourse)) },
              ].map(info => (
                <View key={info.label} style={styles.infoLigne}>
                  <Text style={styles.infoLabel}>{info.label}</Text>
                  <Text style={styles.infoValeur}>{info.valeur}</Text>
                </View>
              ))}
            </View>

            {(creditActif.statut === 'actif' || creditActif.statut === 'en_retard') && (
              <BoutonPrincipal
                titre="Payer une mensualité"
                onPress={payerMensualite}
                chargement={paiement}
                style={{ marginBottom: 30 }}
              />
            )}
          </>
        ) : (
          <Text style={styles.vide}>Aucun crédit actif en ce moment.</Text>
        )}
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    scroll: { flex: 1, padding: 16 },
    attenteBox: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.schema === 'sombre' ? '#3E2800' : '#FFF3E0',
      borderRadius: 12, padding: 14, marginBottom: 16,
    },
    attenteTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },
    carte: {
      backgroundColor: C.surface,
      borderRadius: 20,
      padding: 20,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4,
    },
    entete: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    type: { fontSize: 16, fontWeight: '700', color: C.texte },
    montantTotal: { fontSize: 32, fontWeight: '800', color: C.primaire },
    label: { fontSize: 12, color: C.texteSecondaire, marginTop: 2 },
    separateur: { height: 1, backgroundColor: C.bordure, marginVertical: 16 },
    progression: {},
    progressionLabel: { fontSize: 14, fontWeight: '600', color: C.texte, marginBottom: 10 },
    barreConteneur: { height: 10, backgroundColor: C.bordure, borderRadius: 5, overflow: 'hidden', marginBottom: 6 },
    barre: { height: '100%', backgroundColor: C.succes, borderRadius: 5 },
    progressionTexte: { fontSize: 12, color: C.texteSecondaire },
    infos: {
      backgroundColor: C.surface,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
    },
    infoLigne: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.bordure,
    },
    infoLabel: { fontSize: 14, color: C.texteSecondaire },
    infoValeur: { fontSize: 14, fontWeight: '700', color: C.texte },
    vide: { textAlign: 'center', color: C.texteSecondaire, padding: 40, fontSize: 15 },
  });
}
