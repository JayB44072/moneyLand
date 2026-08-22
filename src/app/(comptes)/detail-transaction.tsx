import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Pressable,
  Share, Alert, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import EnTete from '../../components/EnTete';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirTransaction, obtenirComptes } from '../../services/serviceComptes';
import {
  construireRecuHtml, construireRecuTexte, empreinteTransaction,
  formaterTelephone, LIBELLE_TYPE, LIBELLE_STATUT,
} from '../../utils/recuTransaction';
import type { Transaction, Compte } from '../../types';

/**
 * Détail d'une opération.
 *
 * La ligne d'historique ne peut pas tout porter — la référence complète, le
 * numéro Mobile Money, les soldes avant et après, les frais. Or c'est
 * exactement ce qu'on demande au sociétaire lorsqu'il conteste une opération.
 * D'où cet écran, et le reçu imprimable qui va avec.
 */

function ligneDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/**
 * Charge `expo-print` et `expo-sharing` à la demande.
 *
 * Un client de développement fabriqué avant l'ajout de ces dépendances n'en
 * contient pas le module natif. Les importer en tête de fichier ferait échouer
 * l'écran entier ; ici, leur absence ne coûte qu'un message explicite.
 */
function chargerImpression(): { print: any; sharing: any } | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const print = require('expo-print');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sharing = require('expo-sharing');
    if (typeof print?.printToFileAsync !== 'function') return null;
    return { print, sharing };
  } catch {
    return null;
  }
}

function Rangee({ C, cle, valeur, mono }: {
  C: PaletteTheme; cle: string; valeur: string; mono?: boolean;
}) {
  return (
    <View style={[st.rangee, { borderBottomColor: C.bordure }]}>
      <Text style={[st.cle, { color: C.texteSecondaire }]}>{cle}</Text>
      <Text
        style={[st.valeur, { color: C.texte }, mono && st.mono]}
        selectable
      >
        {valeur}
      </Text>
    </View>
  );
}

export default function EcranDetailTransaction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { C } = useTheme();
  const { utilisateur } = useAuth();
  const s = React.useMemo(() => creerStyles(C), [C]);

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [chargement, setChargement] = useState(true);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [travail, setTravail] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let actif = true;
    setChargement(true);
    Promise.all([
      id ? obtenirTransaction(id) : Promise.resolve(null),
      obtenirComptes(),
    ]).then(([t, cs]) => {
      if (!actif) return;
      setTransaction(t);
      setComptes(cs);
    }).finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, [id]));

  const compte = comptes.find(c => c.id === transaction?.compteId);
  const contexte = {
    titulaire: utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : 'Sociétaire',
    compteNumero: compte?.numero,
    agence: utilisateur?.agenceCode,
  };

  async function imprimer(partager: boolean) {
    if (!transaction) return;
    setMenuOuvert(false);

    const modules = chargerImpression();
    if (!modules) {
      Alert.alert(
        'Impression indisponible',
        "Cette version de l'application ne contient pas le module d'impression. "
        + 'Mettez-la à jour, ou partagez le reçu en texte depuis le même menu.',
      );
      return;
    }

    setTravail(partager ? 'Préparation du reçu…' : 'Impression…');
    try {
      const html = construireRecuHtml(transaction, contexte);

      if (!partager) {
        await modules.print.printAsync({ html });
        return;
      }

      // Le nom du fichier porte la référence : un reçu enregistré parmi
      // vingt autres doit se reconnaître sans être ouvert.
      const { uri } = await modules.print.printToFileAsync({ html, base64: false });

      const dispo = await modules.sharing?.isAvailableAsync?.();
      if (dispo) {
        await modules.sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Reçu ${transaction.reference ?? ''}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Reçu enregistré', `Le fichier PDF a été créé :\n${uri}`);
      }
    } catch (e) {
      Alert.alert('Impression impossible',
        e instanceof Error ? e.message : "Le reçu n'a pas pu être produit.");
    } finally {
      setTravail(null);
    }
  }

  async function partagerTexte() {
    if (!transaction) return;
    setMenuOuvert(false);
    try {
      await Share.share({ message: construireRecuTexte(transaction, contexte) });
    } catch { /* l'utilisateur a fermé la feuille de partage */ }
  }

  function signaler() {
    setMenuOuvert(false);
    router.push({
      pathname: '/nous-joindre',
      params: {
        sujet: `Contestation — ${transaction?.reference ?? ''}`,
        message: transaction
          ? `Je conteste l'opération ${transaction.reference ?? transaction.id} `
            + `du ${ligneDate(transaction.date)}, d'un montant de `
            + `${formatMonnaie(transaction.montant)}.`
          : '',
      },
    } as never);
  }

  if (chargement) {
    return (
      <View style={s.conteneur}>
        <EnTete titre="Détail de l'opération" afficherRetour />
        <View style={s.centre}><ActivityIndicator color={C.primaire} /></View>
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={s.conteneur}>
        <EnTete titre="Détail de l'opération" afficherRetour />
        <View style={s.centre}>
          <Ionicons name="alert-circle-outline" size={44} color={C.texteFaible} />
          <Text style={s.vide}>Cette opération est introuvable.</Text>
        </View>
      </View>
    );
  }

  const entrant = transaction.sens === 'entrant';
  const enAttente = transaction.statut === 'en_attente';
  const echoue = transaction.statut === 'echoue';
  const teinte = echoue ? C.texteFaible : enAttente ? '#c2410c' : entrant ? C.succes : C.erreur;
  const destination = transaction.compteDestinationId
    ? comptes.find(c => c.id === transaction.compteDestinationId)
    : undefined;

  return (
    <View style={s.conteneur}>
      <EnTete
        titre="Détail de l'opération"
        afficherRetour
        actionDroite={
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Actions sur cette opération"
            hitSlop={10}
            onPress={() => setMenuOuvert(true)}
            style={s.troisPoints}
          >
            <Ionicons name="ellipsis-vertical" size={22} color={C.texte} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
        <View style={[s.entete, { backgroundColor: C.surface }]}>
          <View style={[s.pastille, { backgroundColor: teinte + '22' }]}>
            <Ionicons
              name={(entrant ? 'arrow-down-outline' : 'arrow-up-outline') as never}
              size={26}
              color={teinte}
            />
          </View>
          <Text style={[s.montant, { color: teinte }]}>
            {entrant ? '+' : '−'} {formatMonnaie(transaction.montant)}
          </Text>
          <Text style={s.libelle}>{transaction.libelle}</Text>

          {/* Le statut vient en toutes lettres : « en attente » ne se devine
              pas d'une couleur, et c'est l'information qui compte le plus
              quand le solde n'a pas bougé. */}
          <View style={[s.badge, { backgroundColor: teinte + '1a' }]}>
            <Text style={[s.badgeTxt, { color: teinte }]}>
              {LIBELLE_STATUT[transaction.statut] ?? transaction.statut}
            </Text>
          </View>
        </View>

        <View style={[s.bloc, { backgroundColor: C.surface }]}>
          <Text style={s.titreBloc}>Opération</Text>
          <Rangee C={C} cle="Nature"
            valeur={LIBELLE_TYPE[transaction.type ?? ''] ?? transaction.libelle} />
          <Rangee C={C} cle="Date" valeur={ligneDate(transaction.date)} />
          <Rangee C={C} cle="Référence" mono
            valeur={transaction.reference ?? transaction.id} />
          {transaction.frais !== undefined && transaction.frais > 0 && (
            <Rangee C={C} cle="Frais" valeur={formatMonnaie(transaction.frais)} />
          )}
        </View>

        {(transaction.operateurMobile || transaction.telephoneMobile
          || transaction.canal === 'guichet' || transaction.referenceExterne) && (
          <View style={[s.bloc, { backgroundColor: C.surface }]}>
            <Text style={s.titreBloc}>Canal</Text>
            {transaction.canal === 'guichet' && (
              <Rangee C={C} cle="Canal" valeur="Guichet" />
            )}
            {transaction.operateurMobile && (
              <Rangee C={C} cle="Opérateur" valeur={transaction.operateurMobile} />
            )}
            {transaction.telephoneMobile && (
              <Rangee C={C} cle="Numéro utilisé"
                valeur={formaterTelephone(transaction.telephoneMobile)} />
            )}
            {transaction.referenceExterne && (
              <Rangee C={C} cle="Référence opérateur" mono
                valeur={transaction.referenceExterne} />
            )}
          </View>
        )}

        <View style={[s.bloc, { backgroundColor: C.surface }]}>
          <Text style={s.titreBloc}>Comptes</Text>
          <Rangee C={C} cle="Compte mouvementé"
            valeur={compte ? `${compte.type} · ${compte.numero}` : '—'} />
          {transaction.compteDestinationId && (
            <Rangee C={C} cle="Vers"
              valeur={destination
                ? `${destination.type} · ${destination.numero}`
                : 'Un autre compte'} />
          )}
          <Rangee C={C} cle="Titulaire" valeur={contexte.titulaire} />
        </View>

        <View style={[s.bloc, { backgroundColor: C.surface }]}>
          <Text style={s.titreBloc}>Contrôle</Text>
          <Rangee C={C} cle="Empreinte" mono
            valeur={empreinteTransaction(transaction)} />
          <Text style={s.note}>
            Cette empreinte figure aussi sur le reçu imprimé. L'agence peut la
            rapprocher de son propre enregistrement en cas de contestation.
          </Text>
        </View>

        <TouchableOpacity
          style={[s.boutonPdf, { backgroundColor: C.primaire }]}
          onPress={() => imprimer(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="document-text-outline" size={19} color="#fff" />
          <Text style={s.boutonPdfTxt}>Reçu en PDF</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Menu des trois points ─────────────────────────────────────── */}
      <Modal
        visible={menuOuvert}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOuvert(false)}
      >
        <Pressable style={s.voile} onPress={() => setMenuOuvert(false)}>
          <Pressable style={[s.menu, { backgroundColor: C.surface }]} onPress={e => e.stopPropagation()}>
            <ArticleMenu C={C} icone="document-text-outline"
              label="Enregistrer le reçu en PDF" onPress={() => imprimer(true)} />
            <ArticleMenu C={C} icone="print-outline"
              label="Imprimer le reçu" onPress={() => imprimer(false)} />
            <ArticleMenu C={C} icone="share-social-outline"
              label="Partager en texte" onPress={partagerTexte} />
            <ArticleMenu C={C} icone="warning-outline"
              label="Signaler une erreur" onPress={signaler} />
            {compte && (
              <ArticleMenu C={C} icone="wallet-outline" label="Voir le compte"
                onPress={() => {
                  setMenuOuvert(false);
                  router.push({ pathname: '/detail-compte', params: { id: compte.id } } as never);
                }} />
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {travail && (
        <View style={s.voileTravail}>
          <View style={[s.carteTravail, { backgroundColor: C.surface }]}>
            <ActivityIndicator color={C.primaire} />
            <Text style={[s.travailTxt, { color: C.texte }]}>{travail}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function ArticleMenu({ C, icone, label, onPress }: {
  C: PaletteTheme; icone: string; label: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={st.article} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icone as never} size={20} color={C.texteSecondaire} />
      <Text style={[st.articleTxt, { color: C.texte }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  rangee: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, gap: 16,
  },
  cle: { fontSize: 12.5, flexShrink: 0 },
  valeur: { fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },
  mono: { fontFamily: 'monospace', fontSize: 12, letterSpacing: 0.3 },
  article: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18 },
  articleTxt: { fontSize: 14.5, fontWeight: '500' },
});

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    contenu: { padding: 16, paddingBottom: 48, gap: 14 },
    centre: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
    vide: { color: C.texteSecondaire, fontSize: 14 },
    troisPoints: { width: 38, height: 38, justifyContent: 'center', alignItems: 'center' },

    entete: { borderRadius: 16, padding: 22, alignItems: 'center', gap: 8 },
    pastille: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
    montant: { fontSize: 27, fontWeight: '800', letterSpacing: -0.5 },
    libelle: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center' },
    badge: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 8, marginTop: 2 },
    badgeTxt: { fontSize: 11.5, fontWeight: '800' },

    bloc: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 6 },
    titreBloc: {
      fontSize: 11, fontWeight: '800', color: C.texteFaible,
      textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 10, marginBottom: 2,
    },
    note: { fontSize: 11.5, color: C.texteFaible, lineHeight: 17, paddingVertical: 10 },

    boutonPdf: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
      borderRadius: 14, paddingVertical: 15, marginTop: 4,
    },
    boutonPdfTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },

    voile: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
    menu: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingVertical: 10, paddingBottom: 28 },

    voileTravail: {
      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
      backgroundColor: 'rgba(0,0,0,0.25)', justifyContent: 'center', alignItems: 'center',
    },
    carteTravail: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingHorizontal: 22, paddingVertical: 16, borderRadius: 14,
    },
    travailTxt: { fontSize: 14, fontWeight: '600' },
  });
}
