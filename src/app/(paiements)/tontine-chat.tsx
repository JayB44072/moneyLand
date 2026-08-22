import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import EnTete from '../../components/EnTete';
import { obtenirFilTontine, envoyerMessageTontine } from '../../services/serviceTontine';
import type { MessageTontineApi } from '../../services/api/endpoints';

/**
 * Fil de discussion d'une tontine.
 *
 * Une tontine se tient autant par la parole que par les versements : on
 * rappelle une échéance, on explique un retard, on convient d'un report.
 * Sans espace prévu pour cela, ces échanges migrent vers WhatsApp et le
 * groupe perd la trace de ce qui a été convenu — au moment précis où un
 * litige la réclamerait.
 *
 * Les messages du système s'intercalent dans le même fil, au centre : ce sont
 * eux qui donnent le contexte des échanges (« Tour 2 clôturé », « X a
 * cotisé »), et les séparer obligerait à lire deux histoires en parallèle.
 */

/** Cadence de rafraîchissement tant que l'écran est ouvert. */
const INTERVALLE_MS = 15_000;

function heure(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function jour(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const aujourdhui = new Date();
  const hier = new Date(aujourdhui.getTime() - 86_400_000);
  const memeJour = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (memeJour(d, aujourdhui)) return "Aujourd'hui";
  if (memeJour(d, hier)) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function EcranChatTontine() {
  const { id, nom } = useLocalSearchParams<{ id: string; nom?: string }>();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  const [messages, setMessages] = useState<MessageTontineApi[]>([]);
  const [peutEcrire, setPeutEcrire] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [brouillon, setBrouillon] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const liste = useRef<FlatList<MessageTontineApi>>(null);

  const charger = useCallback(async () => {
    if (!id) return;
    const fil = await obtenirFilTontine(id);
    setMessages(fil.messages);
    setPeutEcrire(fil.peutEcrire);
  }, [id]);

  useFocusEffect(useCallback(() => {
    let actif = true;
    setChargement(true);
    charger().finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, [charger]));

  // Sondage périodique plutôt qu'une connexion permanente : le fil d'une
  // tontine ne bouge que quelques fois par jour, et tenir un socket ouvert
  // pour cela viderait la batterie sans rien apporter.
  useEffect(() => {
    const minuteur = setInterval(() => { charger().catch(() => {}); }, INTERVALLE_MS);
    return () => clearInterval(minuteur);
  }, [charger]);

  async function envoyer() {
    const texte = brouillon.trim();
    if (!texte || !id || envoi) return;

    setEnvoi(true);
    // Le champ se vide tout de suite : le rendre au message en cas d'échec
    // vaut mieux que de le laisser plein et de laisser croire à un envoi
    // manqué alors qu'il est parti.
    setBrouillon('');
    try {
      const message = await envoyerMessageTontine(id, texte);
      setMessages(anciens => [...anciens, message]);
      setTimeout(() => liste.current?.scrollToEnd({ animated: true }), 60);
    } catch (e) {
      setBrouillon(texte);
      Alert.alert('Message non envoyé',
        e instanceof Error ? e.message : 'Réessayez dans un instant.');
    } finally {
      setEnvoi(false);
    }
  }

  function rendre({ item, index }: { item: MessageTontineApi; index: number }) {
    const precedent = index > 0 ? messages[index - 1] : null;
    const nouveauJour = !precedent || jour(precedent.createdAt) !== jour(item.createdAt);

    if (item.systeme) {
      return (
        <>
          {nouveauJour && <Text style={s.separateurJour}>{jour(item.createdAt)}</Text>}
          <View style={s.systemeLigne}>
            <Text style={s.systemeTxt}>{item.texte}</Text>
          </View>
        </>
      );
    }

    // Un même auteur qui enchaîne plusieurs messages n'a pas besoin de voir
    // son nom répété à chaque ligne.
    const memeAuteurQuAvant = precedent
      && !precedent.systeme
      && precedent.auteurId === item.auteurId
      && !nouveauJour;

    return (
      <>
        {nouveauJour && <Text style={s.separateurJour}>{jour(item.createdAt)}</Text>}
        <View style={[s.bulleLigne, item.estMoi ? s.aDroite : s.aGauche]}>
          <View style={[s.bulle, item.estMoi ? s.bulleMoi : s.bulleAutre]}>
            {!item.estMoi && !memeAuteurQuAvant && (
              <Text style={s.auteur}>{item.auteurNom ?? 'Membre'}</Text>
            )}
            <Text style={[s.texte, item.estMoi && s.texteMoi]}>{item.texte}</Text>
            <Text style={[s.heure, item.estMoi && s.heureMoi]}>{heure(item.createdAt)}</Text>
          </View>
        </View>
      </>
    );
  }

  return (
    <KeyboardAvoidingView
      style={s.conteneur}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <EnTete titre={nom ? `${nom}` : 'Discussion'} afficherRetour />

      {chargement ? (
        <View style={s.centre}><ActivityIndicator color={C.primaire} /></View>
      ) : (
        <FlatList
          ref={liste}
          data={messages}
          keyExtractor={m => m.id}
          renderItem={rendre}
          contentContainerStyle={s.fil}
          onContentSizeChange={() => liste.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={s.vide}>
              <Ionicons name="chatbubbles-outline" size={44} color={C.texteFaible} />
              <Text style={s.videTitre}>Aucun message</Text>
              <Text style={s.videTxt}>
                Ouvrez la discussion : rappelez une échéance, proposez un report,
                signalez un empêchement. Tout reste consigné pour le groupe.
              </Text>
            </View>
          }
        />
      )}

      {peutEcrire ? (
        <View style={s.barre}>
          <TextInput
            style={s.champ}
            value={brouillon}
            onChangeText={setBrouillon}
            placeholder="Votre message…"
            placeholderTextColor={C.texteFaible}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={[s.envoyer, (!brouillon.trim() || envoi) && s.envoyerInactif]}
            onPress={envoyer}
            disabled={!brouillon.trim() || envoi}
            accessibilityRole="button"
            accessibilityLabel="Envoyer le message"
          >
            {envoi
              ? <ActivityIndicator size="small" color="#fff" />
              : <Ionicons name="send" size={17} color="#fff" />}
          </TouchableOpacity>
        </View>
      ) : (
        !chargement && (
          <View style={s.barreInactive}>
            <Ionicons name="lock-closed-outline" size={15} color={C.texteFaible} />
            <Text style={s.barreInactiveTxt}>
              Acceptez l&apos;invitation pour participer à la discussion.
            </Text>
          </View>
        )
      )}
    </KeyboardAvoidingView>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    centre: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    fil: { padding: 14, paddingBottom: 20, flexGrow: 1 },

    separateurJour: {
      alignSelf: 'center', fontSize: 11, fontWeight: '700', color: C.texteFaible,
      backgroundColor: C.surface2, paddingHorizontal: 10, paddingVertical: 3,
      borderRadius: 8, marginVertical: 10, overflow: 'hidden',
    },

    systemeLigne: { alignItems: 'center', marginVertical: 5 },
    systemeTxt: {
      fontSize: 11.5, color: C.texteSecondaire, textAlign: 'center',
      backgroundColor: C.surface, paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 10, overflow: 'hidden', maxWidth: '88%', lineHeight: 16,
    },

    bulleLigne: { flexDirection: 'row', marginVertical: 2.5 },
    aGauche: { justifyContent: 'flex-start' },
    aDroite: { justifyContent: 'flex-end' },
    bulle: { maxWidth: '80%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
    bulleMoi: { backgroundColor: C.primaire, borderBottomRightRadius: 4 },
    bulleAutre: { backgroundColor: C.surface, borderBottomLeftRadius: 4 },
    auteur: { fontSize: 11.5, fontWeight: '800', color: C.primaire, marginBottom: 2 },
    texte: { fontSize: 14, color: C.texte, lineHeight: 19 },
    texteMoi: { color: '#fff' },
    heure: { fontSize: 9.5, color: C.texteFaible, alignSelf: 'flex-end', marginTop: 3 },
    heureMoi: { color: 'rgba(255,255,255,0.75)' },

    vide: { alignItems: 'center', justifyContent: 'center', flex: 1, gap: 8, paddingHorizontal: 34 },
    videTitre: { fontSize: 15, fontWeight: '700', color: C.texte },
    videTxt: { fontSize: 12.5, color: C.texteSecondaire, textAlign: 'center', lineHeight: 18 },

    barre: {
      flexDirection: 'row', alignItems: 'flex-end', gap: 8,
      paddingHorizontal: 12, paddingVertical: 10, paddingBottom: 22,
      backgroundColor: C.surface, borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: C.bordure,
    },
    champ: {
      flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 20,
      paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10,
      backgroundColor: C.fond, color: C.texte, fontSize: 14,
    },
    envoyer: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: C.primaire,
      justifyContent: 'center', alignItems: 'center',
    },
    envoyerInactif: { opacity: 0.4 },

    barreInactive: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 24,
      backgroundColor: C.surface, borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: C.bordure,
    },
    barreInactiveTxt: { fontSize: 12.5, color: C.texteSecondaire, flex: 1 },
  });
}
