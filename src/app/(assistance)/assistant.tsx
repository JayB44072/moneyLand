import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import EnTete from '../../components/EnTete';
import { obtenirComptes } from '../../services/serviceComptes';
import { profilCourant } from '../../services/api/session';
import { AGENCES } from '../../constants/organisation';
import type { Compte } from '../../types';

/**
 * Assistant MyMOFI.
 *
 * Il ne prétend pas converser : il répond aux questions que les sociétaires
 * posent réellement au guichet, et il les oriente vers l'écran qui traite leur
 * cas. Les conseils tiennent compte de la situation du compte — proposer un
 * plan d'épargne à quelqu'un dont le dossier n'est pas encore validé n'aiderait
 * personne.
 */

interface Sujet {
  id: string;
  question: string;
  reponse: string;
  icone: string;
  /** Écran vers lequel diriger, quand la réponse appelle une action. */
  route?: string;
  libelleAction?: string;
}

const SUJETS: Sujet[] = [
  {
    id: 'ouverture',
    question: "Comment ouvrir un compte ?",
    icone: 'wallet-outline',
    reponse:
      "Depuis l'écran Comptes, choisissez « Ouvrir un compte » et laissez-vous guider : "
      + "vous photographiez vos pièces, vous relevez votre domicile, et la demande part au "
      + "guichet de votre agence. La guichetière vérifie vos pièces, puis le directeur "
      + "d'agence valide. Vous réglez enfin les frais d'adhésion depuis l'application.",
    route: '/(comptes)/ouverture-compte',
    libelleAction: 'Ouvrir un compte',
  },
  {
    id: 'delai',
    question: "Combien de temps prend la validation de mon dossier ?",
    icone: 'time-outline',
    reponse:
      "Cela dépend du passage au guichet : la guichetière contrôle vos pièces face aux "
      + "originaux, puis transmet au directeur d'agence. Vous recevez une notification à "
      + "chaque étape. Si une pièce est illisible, on vous en redemandera une — c'est la "
      + "cause la plus fréquente de retard.",
  },
  {
    id: 'retrait-attente',
    question: "Mon retrait est « en cours de traitement », pourquoi ?",
    icone: 'hourglass-outline',
    reponse:
      "Votre demande est enregistrée et votre compte n'a pas été débité. Elle sera "
      + "finalisée sous peu et vous recevrez une notification dès que votre argent sera "
      + "disponible. Vous n'avez rien à ressaisir.",
  },
  {
    id: 'solde-minimum',
    question: "Pourquoi je ne peux pas retirer tout mon solde ?",
    icone: 'shield-checkmark-outline',
    reponse:
      "Chaque produit impose un minimum à laisser en compte pour rester ouvert. Le montant "
      + "maximum réellement retirable vous est indiqué lorsque vous dépassez cette limite. "
      + "Ce minimum n'est pas perdu : il vous revient à la clôture du compte.",
  },
  {
    id: 'mobile-money',
    question: "Comment déposer par Mobile Money ?",
    icone: 'phone-portrait-outline',
    reponse:
      "Choisissez votre opérateur, saisissez votre numéro et le montant. L'application vous "
      + "affiche le code USSD à composer — *126# pour MTN, #150*50# pour Orange. Une fois le "
      + "paiement validé chez l'opérateur, revenez confirmer dans l'application : votre "
      + "compte est crédité immédiatement.",
    route: '/(paiements)/depot-mobile-money',
    libelleAction: 'Faire un dépôt',
  },
  {
    id: 'tontine',
    question: "Comment fonctionne une tontine ?",
    icone: 'people-outline',
    reponse:
      "Vous créez le groupe, vous fixez la mise et la fréquence, puis vous invitez des "
      + "membres MyMOFI. Chacun dispose d'un jour pour accepter les clauses. Ensuite, chaque "
      + "membre cotise depuis son propre téléphone, et la cagnotte est versée au bénéficiaire "
      + "du tour à la date d'échéance. Une cotisation en retard entraîne une pénalité de 8 % "
      + "de la mise, dont 5 % sont partagés entre ceux qui ont payé à temps.",
    route: '/(paiements)/creation-tontine',
    libelleAction: 'Créer une tontine',
  },
  {
    id: 'credit',
    question: "Quelles conditions pour obtenir un crédit ?",
    icone: 'trending-up-outline',
    reponse:
      "Il faut être sociétaire depuis un certain temps, détenir des parts sociales et "
      + "présenter un historique sans incident de remboursement. Votre demande est instruite "
      + "par le comité de crédit de votre agence ; au-delà d'un million de francs, elle "
      + "remonte au comité général.",
    route: '/(credits)/demande-credit',
    libelleAction: 'Demander un crédit',
  },
  {
    id: 'pin',
    question: "J'ai oublié mon code secret",
    icone: 'key-outline',
    reponse:
      "Depuis l'écran de connexion, utilisez « PIN oublié ». Si vous n'y parvenez pas, "
      + "présentez-vous à votre agence avec une pièce d'identité : seule la Direction "
      + "Générale peut réinitialiser un code, et jamais par téléphone.",
  },
  {
    id: 'securite',
    question: "Pourquoi me redemande-t-on mon code si souvent ?",
    icone: 'lock-closed-outline',
    reponse:
      "Votre solde et vos opérations engagent votre argent. Le code est redemandé avant "
      + "chaque action sensible pour qu'un téléphone laissé déverrouillé sur une table ne "
      + "suffise pas à consulter vos avoirs ou à lancer un virement.",
  },
];

export default function EcranAssistant() {
  const { C } = useTheme();
  const router = useRouter();
  const s = useMemo(() => creerStyles(C), [C]);

  const [ouvert, setOuvert] = useState<string | null>(null);
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [agenceCode, setAgenceCode] = useState<string>('');
  const [prenom, setPrenom] = useState('');

  useFocusEffect(useCallback(() => {
    let actif = true;
    obtenirComptes().then(c => { if (actif) setComptes(c); });
    profilCourant().then(p => {
      if (!actif || !p) return;
      setAgenceCode(p.agenceCode);
      setPrenom(p.nomComplet.split(' ')[0] ?? '');
    });
    return () => { actif = false; };
  }, []));

  const agence = AGENCES.find(a => a.code === agenceCode);

  // Le conseil du haut d'écran dépend de l'état réel des comptes : c'est ce
  // qui distingue une aide utile d'une liste de généralités.
  const conseil = useMemo(() => {
    if (comptes.length === 0) {
      return {
        icone: 'add-circle-outline',
        titre: "Vous n'avez pas encore de compte",
        texte: "Ouvrez votre premier compte depuis l'écran Comptes. La demande se fait "
          + "entièrement depuis votre téléphone.",
        route: '/(comptes)/ouverture-compte',
        action: 'Commencer',
      };
    }
    const aRegler = comptes.find(c => c.statut === 'en_attente_paiement');
    if (aRegler) {
      return {
        icone: 'card-outline',
        titre: 'Un règlement vous attend',
        texte: `Votre compte ${aRegler.type} est accepté. Réglez les frais d'adhésion pour `
          + "l'activer et commencer à l'utiliser.",
        route: '/(tabs)/comptes',
        action: 'Régler maintenant',
      };
    }
    const enCours = comptes.find(c => c.statut === 'en_attente' || c.statut === 'transmis_chef');
    if (enCours) {
      return {
        icone: 'hourglass-outline',
        titre: 'Votre dossier suit son cours',
        texte: `Votre demande de compte ${enCours.type} est en cours d'examen à votre agence. `
          + 'Vous serez notifié à chaque étape.',
        route: '/(tabs)/comptes',
        action: 'Voir le dossier',
      };
    }
    const actif = comptes.find(c => c.statut === 'actif');
    if (actif && actif.solde === 0) {
      return {
        icone: 'arrow-down-circle-outline',
        titre: 'Alimentez votre compte',
        texte: 'Votre compte est actif mais son solde est à zéro. Un premier dépôt par '
          + 'Mobile Money prend moins d\'une minute.',
        route: '/(paiements)/depot-mobile-money',
        action: 'Faire un dépôt',
      };
    }
    return null;
  }, [comptes]);

  function appelerAgence() {
    if (!agence?.telephone) {
      Alert.alert('Coordonnées indisponibles', "Le numéro de votre agence n'est pas renseigné.");
      return;
    }
    const numero = agence.telephone.replace(/\s/g, '');
    Linking.openURL(`tel:${numero}`).catch(() =>
      Alert.alert('Appel impossible', "Impossible de lancer l'appel depuis cet appareil."));
  }

  return (
    <View style={s.conteneur}>
      <EnTete titre="Assistance" afficherRetour />

      <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
        <View style={s.entete}>
          <View style={s.enteteIcone}>
            <MaterialIcons name="support-agent" size={24} color={C.primaire} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.enteteTitre}>
              {prenom ? `Bonjour ${prenom}` : 'Bonjour'}
            </Text>
            <Text style={s.enteteSous}>
              Posez votre question, je vous oriente vers la bonne démarche.
            </Text>
          </View>
        </View>

        {conseil && (
          <TouchableOpacity
            style={s.conseil}
            activeOpacity={0.85}
            onPress={() => router.push(conseil.route as never)}
          >
            <View style={s.conseilHaut}>
              <Ionicons name={conseil.icone as never} size={19} color={C.primaire} />
              <Text style={s.conseilTitre}>{conseil.titre}</Text>
            </View>
            <Text style={s.conseilTexte}>{conseil.texte}</Text>
            <View style={s.conseilAction}>
              <Text style={s.conseilActionTxt}>{conseil.action}</Text>
              <Ionicons name="arrow-forward" size={14} color={C.primaire} />
            </View>
          </TouchableOpacity>
        )}

        <Text style={s.section}>Questions fréquentes</Text>

        {SUJETS.map(sujet => {
          const deplie = ouvert === sujet.id;
          return (
            <View key={sujet.id} style={s.sujet}>
              <TouchableOpacity
                style={s.sujetHaut}
                activeOpacity={0.7}
                onPress={() => setOuvert(deplie ? null : sujet.id)}
              >
                <View style={s.sujetIcone}>
                  <Ionicons name={sujet.icone as never} size={17} color={C.primaire} />
                </View>
                <Text style={s.sujetQuestion}>{sujet.question}</Text>
                <Ionicons
                  name={deplie ? 'chevron-up' : 'chevron-down'}
                  size={17}
                  color={C.texteFaible}
                />
              </TouchableOpacity>

              {deplie && (
                <View style={s.sujetCorps}>
                  <Text style={s.sujetReponse}>{sujet.reponse}</Text>
                  {sujet.route && (
                    <TouchableOpacity
                      style={s.sujetBouton}
                      onPress={() => router.push(sujet.route as never)}
                    >
                      <Text style={s.sujetBoutonTxt}>{sujet.libelleAction}</Text>
                      <Ionicons name="arrow-forward" size={14} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          );
        })}

        <Text style={s.section}>Toujours bloqué ?</Text>
        <TouchableOpacity style={s.contact} activeOpacity={0.85} onPress={appelerAgence}>
          <View style={s.contactIcone}>
            <Ionicons name="call-outline" size={19} color={C.primaire} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.contactTitre}>
              {agence ? agence.nom : 'Votre agence'}
            </Text>
            <Text style={s.contactSous}>
              {agence?.telephone ?? 'Numéro indisponible'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={C.texteFaible} />
        </TouchableOpacity>

        <Text style={s.mention}>
          L'assistant répond aux questions courantes. Pour un point précis sur votre
          dossier, votre agence reste votre interlocuteur.
        </Text>
      </ScrollView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    contenu: { padding: 16, paddingBottom: 50 },

    entete: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
    enteteIcone: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: C.primaire + '18',
      justifyContent: 'center', alignItems: 'center',
    },
    enteteTitre: { fontSize: 16, fontWeight: '800', color: C.texte },
    enteteSous: { fontSize: 12, color: C.texteSecondaire, marginTop: 2, lineHeight: 17 },

    conseil: {
      backgroundColor: C.primaire + '10',
      borderWidth: 1, borderColor: C.primaire + '33',
      borderRadius: 16, padding: 14, marginBottom: 22,
    },
    conseilHaut: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    conseilTitre: { fontSize: 14, fontWeight: '800', color: C.texte, flex: 1 },
    conseilTexte: { fontSize: 12.5, color: C.texteSecondaire, marginTop: 6, lineHeight: 18 },
    conseilAction: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },
    conseilActionTxt: { fontSize: 13, fontWeight: '700', color: C.primaire },

    section: {
      fontSize: 12, fontWeight: '800', color: C.texteFaible,
      textTransform: 'uppercase', letterSpacing: 0.6,
      marginBottom: 10, marginTop: 6,
    },

    sujet: {
      backgroundColor: C.surface, borderRadius: 14,
      marginBottom: 8, overflow: 'hidden',
      borderWidth: 1, borderColor: C.bordure,
    },
    sujetHaut: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
    sujetIcone: {
      width: 32, height: 32, borderRadius: 16,
      backgroundColor: C.primaire + '14',
      justifyContent: 'center', alignItems: 'center',
    },
    sujetQuestion: { flex: 1, fontSize: 13.5, fontWeight: '600', color: C.texte },
    sujetCorps: {
      paddingHorizontal: 14, paddingBottom: 14,
      borderTopWidth: 1, borderTopColor: C.bordure, paddingTop: 12,
    },
    sujetReponse: { fontSize: 12.5, color: C.texteSecondaire, lineHeight: 19 },
    sujetBouton: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
      backgroundColor: C.primaire, borderRadius: 11,
      paddingVertical: 11, marginTop: 12,
    },
    sujetBoutonTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },

    contact: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 14, padding: 14,
      borderWidth: 1, borderColor: C.bordure,
    },
    contactIcone: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: C.primaire + '14',
      justifyContent: 'center', alignItems: 'center',
    },
    contactTitre: { fontSize: 14, fontWeight: '700', color: C.texte },
    contactSous: { fontSize: 12, color: C.texteFaible, marginTop: 2 },

    mention: {
      fontSize: 11, color: C.texteFaible, textAlign: 'center',
      marginTop: 20, lineHeight: 16, fontStyle: 'italic',
    },
  });
}
