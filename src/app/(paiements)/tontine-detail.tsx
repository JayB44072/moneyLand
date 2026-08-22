import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import EnTete from '../../components/EnTete';
import ModaleSecret from '../../components/ModaleSecret';
import SelecteurCompte from '../../components/SelecteurCompte';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirTontine, cotiser, delaiRestant, type TontineVue } from '../../services/serviceTontine';
import { obtenirComptes } from '../../services/serviceComptes';
import { clientIdCourant } from '../../services/api/session';
import type { Compte } from '../../types';

const LIBELLE_FREQUENCE: Record<string, string> = {
  hebdo: 'Hebdomadaire',
  mensuel: 'Mensuelle',
};

/**
 * Détail d'une tontine.
 *
 * L'écran doit répondre à trois questions dans cet ordre : où en est le cycle,
 * qui a payé, et qu'est-ce qu'on attend de moi. Le bouton de cotisation n'est
 * proposé qu'au membre lui-même, et seulement s'il n'a pas déjà réglé son
 * tour : personne ne cotise à la place d'un autre.
 */
export default function EcranTontineDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { C } = useTheme();
  const router = useRouter();
  const s = useMemo(() => creerStyles(C), [C]);

  const [tontine, setTontine] = useState<TontineVue | null>(null);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [monId, setMonId] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);

  const [compteChoisi, setCompteChoisi] = useState('');
  const [choixOuvert, setChoixOuvert] = useState(false);
  const [demandePin, setDemandePin] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [toutMembres, setToutMembres] = useState(false);

  const charger = useCallback(async () => {
    if (!id) return;
    const [t, cs, moi] = await Promise.all([
      obtenirTontine(id),
      obtenirComptes(),
      clientIdCourant(),
    ]);
    setTontine(t);
    setMonId(moi);
    const actifs = cs.filter(c => c.statut === 'actif');
    setComptes(actifs);
    if (actifs.length > 0) setCompteChoisi(prev => prev || actifs[0].id);

    setChargement(false);
  }, [id]);

  useFocusEffect(useCallback(() => { setChargement(true); charger(); }, [charger]));

  async function confirmerCotisation() {
    if (!tontine) return;
    setEnCours(true);
    try {
      await cotiser(tontine, compteChoisi);
      setChoixOuvert(false);
      Alert.alert(
        'Cotisation enregistrée',
        `${formatMonnaie(tontine.mise)} ont été prélevés. La cagnotte sera versée au `
        + 'bénéficiaire à la date d\'échéance.',
      );
      await charger();
    } catch (e: any) {
      Alert.alert('Cotisation impossible', e.message ?? 'Réessayez.');
    } finally {
      setEnCours(false);
    }
  }

  if (chargement) {
    return (
      <View style={s.conteneur}>
        <EnTete titre="Tontine" afficherRetour />
        <ActivityIndicator style={{ marginTop: 40 }} color={C.primaire} />
      </View>
    );
  }

  if (!tontine) {
    return (
      <View style={s.conteneur}>
        <EnTete titre="Tontine" afficherRetour />
        <View style={s.vide}>
          <Ionicons name="alert-circle-outline" size={40} color={C.texteFaible} />
          <Text style={s.videTxt}>Cette tontine est introuvable.</Text>
        </View>
      </View>
    );
  }

  const membresTries = [...tontine.membres].sort(
    (a, b) => (a.ordreReception ?? 99) - (b.ordreReception ?? 99),
  );
  const beneficiaire = membresTries.find(m => m.ordreReception === tontine.tourActuel);
  const progression = tontine.nombreMembres > 0
    ? Math.round((tontine.tourActuel / tontine.nombreMembres) * 100)
    : 0;

  const enAttenteDemarrage = tontine.statut === 'en_attente';
  const terminee = tontine.statut === 'terminee';
  const peutCotiser =
    tontine.statut === 'active' && !!tontine.moi && !tontine.aCotiseCeTour;

  const visibles = toutMembres ? membresTries : membresTries.slice(0, 4);

  return (
    <View style={s.conteneur}>
      {/* La discussion est dans l'en-tete plutot qu'en bas de page : c'est
          la ou l'on va quand on veut joindre le groupe, pas apres avoir
          fait defiler l'echeancier. */}
      <EnTete
        titre={tontine.nom}
        afficherRetour
        actionDroite={
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Discussion du groupe"
            hitSlop={10}
            onPress={() => router.push({
              pathname: '/tontine-chat',
              params: { id: tontine.id, nom: tontine.nom },
            } as never)}
            style={s.boutonChat}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={22} color={C.texte} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
        {/* ── Progression du cycle ── */}
        <View style={s.carteCycle}>
          <Text style={s.eyebrow}>PROGRESSION DU CYCLE</Text>

          {enAttenteDemarrage ? (
            <>
              <Text style={s.cycleTitre}>En attente des réponses</Text>
              <Text style={s.cycleSous}>
                La tontine démarrera {delaiRestant(tontine.invitationsJusqua)} avec les
                membres ayant accepté.
              </Text>
            </>
          ) : terminee ? (
            <>
              <Text style={s.cycleTitre}>Cycle terminé</Text>
              <Text style={s.cycleSous}>Tous les membres ont reçu leur cagnotte.</Text>
            </>
          ) : (
            <>
              <Text style={s.cycleLabel}>Prochain bénéficiaire</Text>
              <View style={s.cycleRangee}>
                <Text style={s.cycleNom}>
                  {beneficiaire
                    ? (beneficiaire.clientId === monId ? 'Vous' : beneficiaire.nom ?? 'Membre')
                    : '—'}
                </Text>
                <Text style={s.cycleDelai}>{delaiRestant(tontine.echeanceTour)}</Text>
              </View>

              <View style={s.barreRangee}>
                <Text style={s.barreLabel}>
                  Tour {tontine.tourActuel} sur {tontine.nombreMembres}
                </Text>
                <Text style={s.barrePct}>{progression} %</Text>
              </View>
              <View style={s.barreFond}>
                <View style={[s.barrePleine, { width: `${progression}%` }]} />
              </View>
            </>
          )}
        </View>

        {/* ── Chiffres clés ── */}
        <View style={s.statsRangee}>
          <View style={[s.stat, s.statPrincipal]}>
            <Ionicons name="card-outline" size={18} color={C.primaire} />
            <Text style={s.statLabel}>Cotisation</Text>
            <Text style={s.statValeur}>{formatMonnaie(tontine.mise)}</Text>
            <Text style={s.statNote}>{LIBELLE_FREQUENCE[tontine.frequence]}</Text>
          </View>
          <View style={s.stat}>
            <Ionicons name="people-outline" size={18} color={C.texteSecondaire} />
            <Text style={s.statLabel}>Membres</Text>
            <Text style={s.statValeur}>{tontine.nombreMembres}</Text>
            <Text style={s.statNote}>Cagnotte {formatMonnaie(tontine.cagnotte)}</Text>
          </View>
        </View>

        {/* ── Clauses ── */}
        <View style={s.clauses}>
          <View style={s.clausesHaut}>
            <Ionicons name="document-text-outline" size={16} color={C.texteSecondaire} />
            <Text style={s.clausesTitre}>Règles du groupe</Text>
          </View>
          <Text style={s.clausesTxt}>
            Une cotisation non réglée à l'échéance du tour entraîne une pénalité de{' '}
            {tontine.tauxPenalite} % de la mise, soit{' '}
            {formatMonnaie(Math.round((tontine.mise * tontine.tauxPenalite) / 100))}.
            {' '}{tontine.tauxPartMembres} % sont partagés entre les membres à jour et{' '}
            {tontine.tauxPartAgence} % reviennent à l'agence.
          </Text>
          <Text style={[s.clausesTxt, { marginTop: 6 }]}>
            La cagnotte est versée au bénéficiaire à la date d'échéance, même si tous
            les membres ont cotisé plus tôt.
          </Text>
        </View>

        {/* ── Membres ── */}
        <View style={s.membres}>
          <View style={s.membresHaut}>
            <Text style={s.membresTitre}>Membres</Text>
            <View style={s.compteur}>
              <Text style={s.compteurTxt}>
                {tontine.membresAJour.length}/{tontine.nombreMembres}
              </Text>
            </View>
          </View>

          {visibles.map(m => {
            const estMoi = m.clientId === monId;
            const aPaye = tontine.membresAJour.includes(m.id);
            const recoitCeTour = m.ordreReception === tontine.tourActuel;
            const nom = estMoi ? 'Vous' : (m.nom ?? 'Membre');
            const initiale = (nom === 'Vous' ? 'V' : nom[0] ?? 'M').toUpperCase();

            return (
              <View key={m.id} style={s.ligneMembre}>
                <View style={[s.avatar, estMoi && s.avatarMoi]}>
                  <Text style={[s.avatarTxt, estMoi && s.avatarTxtMoi]}>{initiale}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={s.membreNom}>{nom}</Text>
                  <Text style={s.membreSous}>
                    {m.aRecu
                      ? 'A déjà reçu'
                      : recoitCeTour
                        ? 'Tour actuel'
                        : `Tour ${m.ordreReception ?? '—'}`}
                  </Text>
                </View>

                {enAttenteDemarrage ? (
                  <View style={[s.puce, m.statutInvitation === 'accepte' ? s.puceOk
                    : m.statutInvitation === 'refuse' ? s.puceRefus : s.puceAttente]}>
                    <Text style={[s.puceTxt, m.statutInvitation === 'accepte' ? s.puceTxtOk
                      : m.statutInvitation === 'refuse' ? s.puceTxtRefus : s.puceTxtAttente]}>
                      {m.statutInvitation === 'accepte' ? 'A accepté'
                        : m.statutInvitation === 'refuse' ? 'A refusé' : 'En attente'}
                    </Text>
                  </View>
                ) : (
                  <View style={s.puces}>
                    {recoitCeTour && (
                      <View style={[s.puce, s.puceBenef]}>
                        <Text style={[s.puceTxt, s.puceTxtBenef]}>Reçoit</Text>
                      </View>
                    )}
                    <View style={[s.puce, aPaye ? s.puceOk : s.puceAttente]}>
                      <Text style={[s.puceTxt, aPaye ? s.puceTxtOk : s.puceTxtAttente]}>
                        {aPaye ? 'Payé' : 'En attente'}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })}

          {membresTries.length > 4 && (
            <TouchableOpacity style={s.voirPlus} onPress={() => setToutMembres(v => !v)}>
              <Text style={s.voirPlusTxt}>
                {toutMembres
                  ? 'Réduire la liste'
                  : `Voir les ${membresTries.length - 4} autres membres`}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Choix du compte à débiter ── */}
        {choixOuvert && (
          <View style={s.choix}>
            <Text style={s.choixTitre}>Compte à débiter</Text>
            <SelecteurCompte
              comptes={comptes}
              compteSelectionne={compteChoisi}
              onSelectionner={setCompteChoisi}
            />
          </View>
        )}
      </ScrollView>

      {/* ── Action ── */}
      {peutCotiser && (
        <View style={s.pied}>
          {!choixOuvert ? (
            <TouchableOpacity
              style={s.bouton}
              activeOpacity={0.85}
              onPress={() => {
                if (comptes.length === 0) {
                  Alert.alert('Aucun compte actif',
                    "Vous devez disposer d'un compte actif pour cotiser.");
                  return;
                }
                setChoixOuvert(true);
              }}
            >
              <Ionicons name="card-outline" size={18} color="#fff" />
              <Text style={s.boutonTxt}>
                Payer la cotisation — {formatMonnaie(tontine.mise)}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={s.piedRangee}>
              <TouchableOpacity
                style={[s.bouton, { flex: 1 }, enCours && s.boutonInactif]}
                disabled={enCours || !compteChoisi}
                activeOpacity={0.85}
                onPress={() => setDemandePin(true)}
              >
                {enCours
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.boutonTxt}>Confirmer</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={s.boutonSec} onPress={() => setChoixOuvert(false)}>
                <Text style={s.boutonSecTxt}>Annuler</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {tontine.statut === 'active' && tontine.aCotiseCeTour && (
        <View style={s.pied}>
          <View style={s.dejaPaye}>
            <Ionicons name="checkmark-circle" size={18} color={C.succes} />
            <Text style={s.dejaPayeTxt}>
              Votre cotisation du tour {tontine.tourActuel} est réglée.
            </Text>
          </View>
        </View>
      )}

      <ModaleSecret
        visible={demandePin}
        titre="Confirmer la cotisation"
        message={`${formatMonnaie(tontine.mise)} vont être prélevés sur le compte choisi.`}
        onConfirme={() => { setDemandePin(false); confirmerCotisation(); }}
        onAnnule={() => setDemandePin(false)}
      />
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    boutonChat: { width: 38, height: 38, justifyContent: 'center', alignItems: 'center' },
    contenu: { padding: 16, paddingBottom: 40 },
    vide: { alignItems: 'center', marginTop: 60, gap: 10 },
    videTxt: { fontSize: 14, color: C.texteFaible },

    carteCycle: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16,
      borderWidth: 1, borderColor: C.bordure, marginBottom: 14,
    },
    eyebrow: {
      fontSize: 10, fontWeight: '700', color: C.texteFaible,
      letterSpacing: 0.8, marginBottom: 10,
    },
    cycleTitre: { fontSize: 18, fontWeight: '800', color: C.texte },
    cycleSous: { fontSize: 12.5, color: C.texteSecondaire, marginTop: 6, lineHeight: 18 },
    cycleLabel: { fontSize: 12, color: C.texteSecondaire },
    cycleRangee: {
      flexDirection: 'row', alignItems: 'baseline',
      justifyContent: 'space-between', marginTop: 2,
    },
    cycleNom: { fontSize: 24, fontWeight: '800', color: C.primaire },
    cycleDelai: { fontSize: 12, color: C.texteSecondaire },
    barreRangee: {
      flexDirection: 'row', justifyContent: 'space-between',
      alignItems: 'center', marginTop: 16, marginBottom: 6,
    },
    barreLabel: { fontSize: 11.5, color: C.texteSecondaire },
    barrePct: { fontSize: 11.5, fontWeight: '700', color: C.texte },
    barreFond: { height: 8, borderRadius: 99, backgroundColor: C.surface2, overflow: 'hidden' },
    barrePleine: { height: '100%', borderRadius: 99, backgroundColor: C.primaire },

    statsRangee: { flexDirection: 'row', gap: 12, marginBottom: 14 },
    stat: {
      flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 14,
      borderWidth: 1, borderColor: C.bordure, gap: 2,
    },
    statPrincipal: { backgroundColor: C.primaire + '14', borderColor: C.primaire + '33' },
    statLabel: { fontSize: 11, color: C.texteSecondaire, marginTop: 6 },
    statValeur: { fontSize: 17, fontWeight: '800', color: C.texte },
    statNote: { fontSize: 10.5, color: C.texteFaible },

    clauses: {
      backgroundColor: '#fffbe6', borderRadius: 14, padding: 14,
      borderWidth: 1, borderColor: '#f0d98a', marginBottom: 14,
    },
    clausesHaut: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
    clausesTitre: { fontSize: 13, fontWeight: '800', color: '#7a5c00' },
    clausesTxt: { fontSize: 12, color: '#7a5c00', lineHeight: 18 },

    membres: {
      backgroundColor: C.surface, borderRadius: 16,
      borderWidth: 1, borderColor: C.bordure, overflow: 'hidden',
    },
    membresHaut: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 14, backgroundColor: C.surface2,
    },
    membresTitre: { fontSize: 15, fontWeight: '800', color: C.texte },
    compteur: {
      backgroundColor: C.surface, borderRadius: 99,
      paddingHorizontal: 9, paddingVertical: 3,
    },
    compteurTxt: { fontSize: 11, fontWeight: '700', color: C.texteSecondaire },

    ligneMembre: {
      flexDirection: 'row', alignItems: 'center', gap: 11,
      paddingHorizontal: 14, paddingVertical: 12,
      borderTopWidth: 1, borderTopColor: C.bordure,
    },
    avatar: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: C.surface2, justifyContent: 'center', alignItems: 'center',
    },
    avatarMoi: { backgroundColor: C.primaire },
    avatarTxt: { fontSize: 13, fontWeight: '800', color: C.texteSecondaire },
    avatarTxtMoi: { color: '#fff' },
    membreNom: { fontSize: 13.5, fontWeight: '700', color: C.texte },
    membreSous: { fontSize: 11, color: C.texteFaible, marginTop: 1 },

    puces: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    puce: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 },
    puceTxt: { fontSize: 10, fontWeight: '800' },
    puceOk: { backgroundColor: '#d1fae5' },
    puceTxtOk: { color: '#047857' },
    puceAttente: { backgroundColor: '#fee2e2' },
    puceTxtAttente: { color: '#b91c1c' },
    puceRefus: { backgroundColor: C.surface2 },
    puceTxtRefus: { color: C.texteFaible },
    puceBenef: { backgroundColor: C.primaire + '22' },
    puceTxtBenef: { color: C.primaire },

    voirPlus: {
      paddingVertical: 13, alignItems: 'center',
      borderTopWidth: 1, borderTopColor: C.bordure,
    },
    voirPlusTxt: { fontSize: 12.5, fontWeight: '700', color: C.primaire },

    choix: { marginTop: 16 },
    choixTitre: {
      fontSize: 12, fontWeight: '800', color: C.texteFaible,
      textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10,
    },

    pied: {
      padding: 16, paddingBottom: 26,
      borderTopWidth: 1, borderTopColor: C.bordure,
      backgroundColor: C.surface,
    },
    piedRangee: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bouton: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 15,
    },
    boutonInactif: { opacity: 0.6 },
    boutonTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
    boutonSec: { paddingHorizontal: 18, paddingVertical: 15 },
    boutonSecTxt: { fontSize: 13.5, fontWeight: '600', color: C.texteFaible },

    dejaPaye: { flexDirection: 'row', alignItems: 'center', gap: 9, justifyContent: 'center' },
    dejaPayeTxt: { fontSize: 13, fontWeight: '600', color: C.texteSecondaire },
  });
}
