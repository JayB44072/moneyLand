import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import EnTete from '../../components/EnTete';
import { serveurJoignable } from '../../services/api/client';
import { operationsEnAttente, retirer, type OperationEnAttente } from '../../services/api/fileAttente';
import { tenterReprise, observerReprise, type EtatReprise } from '../../services/serviceReprise';

/**
 * Opérations en attente de réseau.
 *
 * Un dépôt saisi dans une zone sans couverture n'est ni perdu ni encaissé : il
 * attend. Sans cet écran, le sociétaire n'aurait aucun moyen de savoir lequel
 * de ses gestes a réellement abouti — il verrait un solde inchangé sans
 * comprendre pourquoi, et referait l'opération.
 *
 * L'écran répond donc à trois questions : qu'est-ce qui attend, pourquoi, et
 * que puis-je faire.
 */

/** Devine la nature de l'opération d'après le chemin appelé. */
function apparence(chemin: string): { icone: string; famille: string } {
  if (chemin.includes('/depot')) return { icone: 'arrow-down-circle-outline', famille: 'Dépôt' };
  if (chemin.includes('/retrait')) return { icone: 'arrow-up-circle-outline', famille: 'Retrait' };
  if (chemin.includes('/virement')) return { icone: 'swap-horizontal-outline', famille: 'Virement' };
  if (chemin.includes('/comptes/ouverture')) return { icone: 'wallet-outline', famille: 'Ouverture de compte' };
  if (chemin.includes('/cotisations/tontines')) return { icone: 'people-outline', famille: 'Tontine' };
  if (chemin.includes('/epargnes')) return { icone: 'trending-up-outline', famille: 'Épargne' };
  if (chemin.includes('/credits')) return { icone: 'card-outline', famille: 'Crédit' };
  if (chemin.includes('/collectes')) return { icone: 'briefcase-outline', famille: 'Collecte' };
  return { icone: 'document-outline', famille: 'Opération' };
}

function ilYA(iso: string): string {
  const ecoule = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(ecoule / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  const jours = Math.floor(heures / 24);
  return `il y a ${jours} j`;
}

export default function EcranFileAttente() {
  const { C } = useTheme();
  const s = useMemo(() => creerStyles(C), [C]);

  const [operations, setOperations] = useState<OperationEnAttente[]>([]);
  const [chargement, setChargement] = useState(true);
  const [reprise, setReprise] = useState<EtatReprise>({ enAttente: 0, enCours: false });
  const [enLigne, setEnLigne] = useState<boolean | null>(null);

  const charger = useCallback(async () => {
    setOperations(await operationsEnAttente());
    setChargement(false);
  }, []);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  useEffect(() => observerReprise(e => {
    setReprise(e);
    // Le compteur a bougé : la liste doit suivre, sinon elle montre des
    // opérations déjà parties.
    if (!e.enCours) charger();
  }), [charger]);

  // L'état de la connexion vient du module natif s'il est disponible ; sinon
  // on interroge simplement le serveur. Mieux vaut une information obtenue
  // autrement qu'un écran qui refuse de s'ouvrir.
  useEffect(() => {
    let actif = true;
    let desabonner: (() => void) | undefined;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const module = require('@react-native-community/netinfo');
      const net = module?.default ?? module;
      if (typeof net?.addEventListener === 'function') {
        desabonner = net.addEventListener(
          (r: { isConnected: boolean | null; isInternetReachable: boolean | null }) => {
            if (actif) setEnLigne(!!r.isConnected && r.isInternetReachable !== false);
          },
        );
      }
    } catch {
      desabonner = undefined;
    }

    if (!desabonner) {
      serveurJoignable().then(ok => { if (actif) setEnLigne(ok); }).catch(() => {});
    }

    return () => { actif = false; desabonner?.(); };
  }, []);

  async function relancer() {
    const res = await tenterReprise();
    await charger();

    if (res.envoyees === 0 && res.restantes > 0) {
      Alert.alert(
        'Toujours en attente',
        "Le serveur n'est pas joignable pour l'instant. Vos opérations restent "
        + 'enregistrées et repartiront dès le retour du réseau.',
      );
      return;
    }
    if (res.envoyees > 0) {
      Alert.alert(
        'Opérations envoyées',
        `${res.envoyees} opération${res.envoyees > 1 ? 's ont' : ' a'} été transmise`
        + `${res.envoyees > 1 ? 's' : ''}.`
        + (res.restantes > 0 ? ` ${res.restantes} attend${res.restantes > 1 ? 'ent' : ''} encore.` : ''),
      );
    }
  }

  function confirmerRetrait(op: OperationEnAttente) {
    const { famille } = apparence(op.chemin);
    Alert.alert(
      'Abandonner cette opération ?',
      `« ${op.libelle} » ne sera pas envoyée à MyMOFI et disparaîtra de cette liste. `
      + 'Cette action est définitive.',
      [
        { text: 'Conserver', style: 'cancel' },
        {
          text: 'Abandonner',
          style: 'destructive',
          onPress: async () => { await retirer(op.id); await charger(); },
        },
      ],
    );
    void famille;
  }

  const enEchec = operations.filter(op => op.tentatives > 0);

  return (
    <View style={s.conteneur}>
      <EnTete titre="En attente de réseau" afficherRetour />

      <ScrollView
        contentContainerStyle={s.contenu}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={chargement} onRefresh={charger} tintColor={C.primaire} />
        }
      >
        {/* État de la connexion — la première chose que le sociétaire cherche. */}
        <View style={[s.bandeau, enLigne === false ? s.bandeauHorsLigne : s.bandeauEnLigne]}>
          <Ionicons
            name={enLigne === false ? 'cloud-offline-outline' : 'cloud-done-outline'}
            size={20}
            color={enLigne === false ? '#c2410c' : C.succes}
          />
          <View style={{ flex: 1 }}>
            <Text style={[s.bandeauTitre, enLigne === false ? s.txtHorsLigne : s.txtEnLigne]}>
              {enLigne === false ? 'Aucune connexion' : 'Connexion disponible'}
            </Text>
            <Text style={[s.bandeauSous, enLigne === false ? s.txtHorsLigne : s.txtEnLigne]}>
              {enLigne === false
                ? 'Vos opérations partiront automatiquement au retour du réseau.'
                : operations.length > 0
                  ? "L'envoi se fait tout seul ; vous pouvez aussi le relancer."
                  : 'Tout est à jour.'}
            </Text>
          </View>
        </View>

        {chargement && operations.length === 0 && (
          <ActivityIndicator color={C.primaire} style={{ marginTop: 30 }} />
        )}

        {!chargement && operations.length === 0 && (
          <View style={s.vide}>
            <View style={s.videIcone}>
              <Ionicons name="checkmark-done-outline" size={38} color={C.succes} />
            </View>
            <Text style={s.videTitre}>Aucune opération en attente</Text>
            <Text style={s.videTxt}>
              Toutes vos opérations ont été transmises à MyMOFI. Celles que vous
              effectuerez sans réseau apparaîtront ici jusqu'à leur envoi.
            </Text>
          </View>
        )}

        {operations.length > 0 && (
          <>
            <View style={s.resume}>
              <Text style={s.resumeChiffre}>{operations.length}</Text>
              <Text style={s.resumeTxt}>
                opération{operations.length > 1 ? 's' : ''} en attente d'envoi
              </Text>
            </View>

            <View style={s.rassurance}>
              <Ionicons name="shield-checkmark-outline" size={16} color={C.primaire} />
              <Text style={s.rassuranceTxt}>
                Rien n'est perdu. Chaque opération porte une empreinte unique : même
                envoyée plusieurs fois, elle ne sera comptée qu'une seule.
              </Text>
            </View>

            {operations.map(op => {
              const { icone, famille } = apparence(op.chemin);
              const bloquee = op.tentatives > 0;

              return (
                <View key={op.id} style={[s.carte, bloquee && s.carteBloquee]}>
                  <View style={s.carteHaut}>
                    <View style={[s.icone, bloquee && s.iconeBloquee]}>
                      <Ionicons
                        name={icone as never}
                        size={19}
                        color={bloquee ? '#c2410c' : C.primaire}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.libelle} numberOfLines={2}>{op.libelle}</Text>
                      <Text style={s.meta}>
                        {famille} · saisie {ilYA(op.creeLe)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      hitSlop={8}
                      onPress={() => confirmerRetrait(op)}
                      accessibilityLabel="Abandonner cette opération"
                    >
                      <Ionicons name="close-circle-outline" size={21} color={C.texteFaible} />
                    </TouchableOpacity>
                  </View>

                  {bloquee && (
                    <View style={s.echec}>
                      <Text style={s.echecTitre}>
                        {op.tentatives} tentative{op.tentatives > 1 ? 's' : ''} sans succès
                      </Text>
                      {!!op.derniereErreur && (
                        <Text style={s.echecTxt}>{op.derniereErreur}</Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              style={[s.bouton, reprise.enCours && s.boutonInactif]}
              disabled={reprise.enCours}
              activeOpacity={0.85}
              onPress={relancer}
            >
              {reprise.enCours
                ? <ActivityIndicator color="#fff" />
                : (
                  <>
                    <Ionicons name="refresh-outline" size={17} color="#fff" />
                    <Text style={s.boutonTxt}>Envoyer maintenant</Text>
                  </>
                )}
            </TouchableOpacity>

            {enEchec.length > 0 && (
              <Text style={s.note}>
                Une opération refusée par MyMOFI est réessayée plusieurs fois, puis
                abandonnée pour ne pas bloquer les suivantes. Le motif du refus est
                indiqué sous l'opération concernée.
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    contenu: { padding: 16, paddingBottom: 40 },

    bandeau: {
      flexDirection: 'row', alignItems: 'center', gap: 11,
      borderRadius: 14, padding: 13, marginBottom: 16, borderWidth: 1,
    },
    bandeauEnLigne: { backgroundColor: C.succes + '14', borderColor: C.succes + '44' },
    bandeauHorsLigne: { backgroundColor: '#fff7ed', borderColor: '#fed7aa' },
    bandeauTitre: { fontSize: 13.5, fontWeight: '800' },
    bandeauSous: { fontSize: 11.5, marginTop: 2, lineHeight: 16 },
    txtEnLigne: { color: C.texteSecondaire },
    txtHorsLigne: { color: '#9a3412' },

    resume: { alignItems: 'center', marginBottom: 14 },
    resumeChiffre: { fontSize: 34, fontWeight: '900', color: C.primaire },
    resumeTxt: { fontSize: 12.5, color: C.texteSecondaire, marginTop: -2 },

    rassurance: {
      flexDirection: 'row', gap: 9, alignItems: 'flex-start',
      backgroundColor: C.primaire + '10', borderRadius: 12,
      padding: 12, marginBottom: 16,
    },
    rassuranceTxt: { flex: 1, fontSize: 11.5, color: C.texteSecondaire, lineHeight: 17 },

    carte: {
      backgroundColor: C.surface, borderRadius: 14, padding: 13, marginBottom: 10,
      borderWidth: 1, borderColor: C.bordure,
    },
    carteBloquee: { borderColor: '#fed7aa', backgroundColor: '#fffbf7' },
    carteHaut: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    icone: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.primaire + '16',
      justifyContent: 'center', alignItems: 'center',
    },
    iconeBloquee: { backgroundColor: '#ffedd5' },
    libelle: { fontSize: 13.5, fontWeight: '700', color: C.texte },
    meta: { fontSize: 11, color: C.texteFaible, marginTop: 2 },

    echec: {
      marginTop: 11, paddingTop: 10,
      borderTopWidth: 1, borderTopColor: '#fed7aa',
    },
    echecTitre: { fontSize: 11.5, fontWeight: '700', color: '#c2410c' },
    echecTxt: { fontSize: 11.5, color: '#9a3412', marginTop: 3, lineHeight: 16 },

    bouton: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.primaire, borderRadius: 13, paddingVertical: 14, marginTop: 6,
    },
    boutonInactif: { opacity: 0.6 },
    boutonTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },

    note: {
      fontSize: 11, color: C.texteFaible, lineHeight: 16,
      marginTop: 14, textAlign: 'center', fontStyle: 'italic',
    },

    vide: { alignItems: 'center', marginTop: 50, paddingHorizontal: 30, gap: 10 },
    videIcone: {
      width: 72, height: 72, borderRadius: 36,
      backgroundColor: C.succes + '18',
      justifyContent: 'center', alignItems: 'center', marginBottom: 4,
    },
    videTitre: { fontSize: 15, fontWeight: '800', color: C.texte },
    videTxt: { fontSize: 12.5, color: C.texteFaible, textAlign: 'center', lineHeight: 18 },
  });
}
