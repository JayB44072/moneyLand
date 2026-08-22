import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import EnTete from '../../components/EnTete';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirInvitations, repondreInvitation, delaiRestant } from '../../services/serviceTontine';
import type { InvitationTontineApi } from '../../services/api/endpoints';

const LIBELLE_FREQUENCE: Record<string, string> = {
  hebdo: 'chaque semaine',
  mensuel: 'chaque mois',
};

/**
 * Invitations à rejoindre une tontine.
 *
 * Rien n'est accepté implicitement : le sociétaire lit les clauses qui
 * l'engagent — la mise, sa fréquence, la durée du cycle et la pénalité de
 * retard — avant de se prononcer. Un engagement récurrent sur son argent ne
 * peut pas se prendre par un simple appui sur « OK ».
 */
export default function EcranInvitationsTontine() {
  const router = useRouter();
  const { C } = useTheme();
  // Deux noms acceptes pour la meme chose : « tontineId » quand l'ecran est
  // ouvert depuis l'application, « id » quand il l'est depuis une
  // notification, qui ne connait qu'un nom generique de cible.
  const params = useLocalSearchParams<{ tontineId?: string; id?: string }>();
  const tontineId = params.tontineId ?? params.id;
  const s = useMemo(() => creerStyles(C), [C]);

  const [invitations, setInvitations] = useState<InvitationTontineApi[]>([]);
  const [chargement, setChargement] = useState(true);
  const [traitement, setTraitement] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setInvitations(await obtenirInvitations());
    setChargement(false);
  }, []);

  useFocusEffect(useCallback(() => { setChargement(true); charger(); }, [charger]));

  async function repondre(inv: InvitationTontineApi, reponse: 'accepte' | 'refuse') {
    const mise = Number(inv.tontine.miseParTour);
    const message = reponse === 'accepte'
      ? `Vous vous engagez à verser ${formatMonnaie(mise)} ${LIBELLE_FREQUENCE[inv.tontine.frequence]} `
        + `pendant ${inv.tontine.nombreMembres} tours. Une cotisation en retard entraîne une `
        + `pénalité de ${inv.tontine.tauxPenalite} % de la mise.`
      : "Vous serez écarté de cette tontine. Cette décision est définitive.";

    Alert.alert(
      reponse === 'accepte' ? 'Rejoindre la tontine ?' : 'Refuser l\'invitation ?',
      message,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: reponse === 'accepte' ? 'J\'accepte' : 'Refuser',
          style: reponse === 'refuse' ? 'destructive' : 'default',
          onPress: async () => {
            setTraitement(inv.tontineId);
            try {
              await repondreInvitation(inv.tontineId, reponse);
              await charger();
              if (reponse === 'accepte') {
                Alert.alert(
                  'Invitation acceptée',
                  'La tontine démarrera dès que tous les membres auront répondu, ou à la fin du délai.',
                );
              }
            } catch (e: any) {
              Alert.alert('Réponse impossible', e.message ?? 'Réessayez.');
            } finally {
              setTraitement(null);
            }
          },
        },
      ],
    );
  }

  // Une notification peut pointer une invitation précise : on la remonte en
  // tête pour que le sociétaire n'ait pas à la chercher dans la liste.
  const triees = tontineId
    ? [...invitations].sort((a, b) =>
        Number(b.tontineId === tontineId) - Number(a.tontineId === tontineId))
    : invitations;

  return (
    <View style={s.conteneur}>
      <EnTete titre="Invitations" afficherRetour />

      {chargement ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={C.primaire} />
      ) : triees.length === 0 ? (
        <View style={s.vide}>
          <Ionicons name="mail-open-outline" size={44} color={C.texteFaible} />
          <Text style={s.videTitre}>Aucune invitation en attente</Text>
          <Text style={s.videTxt}>
            Les invitations à rejoindre une tontine apparaîtront ici.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
          {triees.map(inv => {
            const t = inv.tontine;
            const mise = Number(t.miseParTour);
            const penalite = Math.round((mise * t.tauxPenalite) / 100);
            const createur = t.membres.find(m => m.clientId === t.createurId);
            const occupe = traitement === inv.tontineId;

            return (
              <View key={inv.id} style={s.carte}>
                <View style={s.entete}>
                  <View style={s.icone}>
                    <Ionicons name="people" size={20} color={C.primaire} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.nom}>{t.nom}</Text>
                    <Text style={s.invitePar}>
                      Invitation de {createur?.nom ?? 'un membre'}
                    </Text>
                  </View>
                </View>

                <View style={s.echeance}>
                  <Ionicons name="alarm-outline" size={14} color="#c2410c" />
                  <Text style={s.echeanceTxt}>
                    À répondre {delaiRestant(t.invitationsJusqua)}
                  </Text>
                </View>

                <Text style={s.sectionTitre}>Ce à quoi vous vous engagez</Text>

                <View style={s.clauses}>
                  <Clause
                    C={C}
                    icone="card-outline"
                    libelle="Cotisation"
                    valeur={`${formatMonnaie(mise)} ${LIBELLE_FREQUENCE[t.frequence]}`}
                  />
                  <Clause
                    C={C}
                    icone="people-outline"
                    libelle="Membres"
                    valeur={`${t.nombreMembres} participants`}
                  />
                  <Clause
                    C={C}
                    icone="repeat-outline"
                    libelle="Durée du cycle"
                    valeur={`${t.nombreMembres} tours`}
                  />
                  <Clause
                    C={C}
                    icone="wallet-outline"
                    libelle="Cagnotte par tour"
                    valeur={formatMonnaie(mise * t.nombreMembres)}
                  />
                  <Clause
                    C={C}
                    icone="warning-outline"
                    libelle="Pénalité de retard"
                    valeur={`${formatMonnaie(penalite)} (${t.tauxPenalite} %)`}
                    alerte
                  />
                </View>

                <View style={s.note}>
                  <Text style={s.noteTxt}>
                    Si vous ne cotisez pas avant l'échéance d'un tour, une pénalité de{' '}
                    {t.tauxPenalite} % de la mise vous est prélevée :{' '}
                    {t.tauxPartMembres} % sont partagés entre les membres à jour et{' '}
                    {t.tauxPartAgence} % reviennent à l'agence.
                  </Text>
                  <Text style={[s.noteTxt, { marginTop: 6 }]}>
                    La cagnotte est versée au bénéficiaire du tour à la date d'échéance,
                    même si tous les membres ont cotisé plus tôt.
                  </Text>
                </View>

                <View style={s.actions}>
                  <TouchableOpacity
                    style={[s.btnRefus, occupe && s.btnInactif]}
                    disabled={occupe}
                    onPress={() => repondre(inv, 'refuse')}
                  >
                    <Text style={s.btnRefusTxt}>Refuser</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.btnAccepte, occupe && s.btnInactif]}
                    disabled={occupe}
                    onPress={() => repondre(inv, 'accepte')}
                  >
                    {occupe
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={s.btnAccepteTxt}>J'accepte les clauses</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function Clause({
  C, icone, libelle, valeur, alerte,
}: {
  C: PaletteTheme; icone: string; libelle: string; valeur: string; alerte?: boolean;
}) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.bordure,
    }}>
      <Ionicons name={icone as never} size={16} color={alerte ? '#c2410c' : C.texteSecondaire} />
      <Text style={{ flex: 1, fontSize: 12.5, color: C.texteSecondaire }}>{libelle}</Text>
      <Text style={{
        fontSize: 12.5, fontWeight: '700',
        color: alerte ? '#c2410c' : C.texte,
      }}>
        {valeur}
      </Text>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    contenu: { padding: 16, paddingBottom: 40 },

    vide: { alignItems: 'center', marginTop: 70, gap: 10, paddingHorizontal: 40 },
    videTitre: { fontSize: 15, fontWeight: '700', color: C.texte },
    videTxt: { fontSize: 13, color: C.texteFaible, textAlign: 'center', lineHeight: 19 },

    carte: {
      backgroundColor: C.surface, borderRadius: 18, padding: 16, marginBottom: 16,
      borderWidth: 1.5, borderColor: C.primaire + '44',
    },
    entete: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    icone: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: C.primaire + '18',
      justifyContent: 'center', alignItems: 'center',
    },
    nom: { fontSize: 16, fontWeight: '800', color: C.texte },
    invitePar: { fontSize: 12, color: C.texteFaible, marginTop: 2 },

    echeance: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: '#ffedd5', borderRadius: 8,
      paddingHorizontal: 10, paddingVertical: 6,
      alignSelf: 'flex-start', marginTop: 12,
    },
    echeanceTxt: { fontSize: 11.5, fontWeight: '700', color: '#c2410c' },

    sectionTitre: {
      fontSize: 11, fontWeight: '800', color: C.texteFaible,
      textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 16, marginBottom: 4,
    },
    clauses: { marginBottom: 12 },

    note: {
      backgroundColor: '#fffbe6', borderRadius: 12, padding: 12,
      borderWidth: 1, borderColor: '#f0d98a', marginBottom: 14,
    },
    noteTxt: { fontSize: 11.5, color: '#7a5c00', lineHeight: 17 },

    actions: { flexDirection: 'row', gap: 10 },
    btnRefus: {
      paddingHorizontal: 20, paddingVertical: 14,
      borderRadius: 12, borderWidth: 1.5, borderColor: C.bordure,
    },
    btnRefusTxt: { fontSize: 13.5, fontWeight: '700', color: C.texteFaible },
    btnAccepte: {
      flex: 1, backgroundColor: C.primaire, borderRadius: 12,
      paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    },
    btnAccepteTxt: { fontSize: 13.5, fontWeight: '700', color: '#fff' },
    btnInactif: { opacity: 0.6 },
  });
}
