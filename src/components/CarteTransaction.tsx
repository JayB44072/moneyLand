import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../contexts/ThemeContext';
import { formatMonnaie } from '../utils/formatMonnaie';
import type { Transaction, Compte } from '../types';

interface Props {
  transaction: Transaction;
  /**
   * Comptes du sociétaire, pour nommer la destination d'un transfert.
   * Facultatif : sans eux, la carte affiche le numéro de compte brut plutôt
   * que rien.
   */
  comptes?: Compte[];
  /**
   * Rend la carte inerte. À n'utiliser que là où l'opération n'a pas encore
   * d'existence côté serveur — une saisie en file d'attente, par exemple :
   * ouvrir son détail mènerait à un écran vide.
   */
  inerte?: boolean;
}

function formaterDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/** Restitue « 6 51 74 30 03 » à partir de « 651743003 ». */
function formaterTelephone(tel: string): string {
  const c = tel.replace(/\D/g, '');
  if (c.length !== 9) return tel;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

const ICONE_PAR_TYPE: Record<string, string> = {
  depot: 'arrow-down-outline',
  retrait: 'arrow-up-outline',
  transfert_envoi: 'arrow-forward-outline',
  transfert_reception: 'arrow-back-outline',
};

/**
 * Une ligne d'historique doit permettre de retrouver l'opération.
 *
 * Un libellé et un montant ne suffisent pas : le sociétaire qui possède deux
 * numéros Mobile Money, ou plusieurs comptes, ne peut pas dire laquelle de ses
 * opérations il a sous les yeux. La carte porte donc le numéro utilisé, le
 * compte destinataire d'un transfert et la référence — c'est aussi ce qu'on
 * lui demandera en cas de réclamation.
 */
export default function CarteTransaction({ transaction, comptes, inerte }: Props) {
  const { C } = useTheme();
  const router = useRouter();
  const estEntrant = transaction.sens === 'entrant';
  const enAttente = transaction.statut === 'en_attente';
  const echoue = transaction.statut === 'echoue';

  const teinte = echoue ? C.texteFaible : enAttente ? '#c2410c' : estEntrant ? C.succes : C.erreur;

  // Détails du contexte, dans l'ordre de ce que le client cherche en premier.
  const details: string[] = [];

  if (transaction.operateurMobile) {
    details.push(
      transaction.telephoneMobile
        ? `${transaction.operateurMobile} · ${formaterTelephone(transaction.telephoneMobile)}`
        : transaction.operateurMobile,
    );
  } else if (transaction.canal === 'guichet') {
    details.push('Au guichet');
  }

  if (transaction.compteDestinationId) {
    const dest = comptes?.find(c => c.id === transaction.compteDestinationId);
    details.push(`Vers ${dest ? `${dest.type} · ${dest.numero}` : 'un autre compte'}`);
  }

  if (transaction.frais && transaction.frais > 0) {
    details.push(`Frais ${formatMonnaie(transaction.frais)}`);
  }

  // Toute la carte est cliquable : c'est là que le sociétaire retrouve la
  // référence complète, le numéro utilisé et le reçu imprimable.
  const Enveloppe: React.ElementType = inerte ? View : TouchableOpacity;
  const proprietesTactiles = inerte ? {} : {
    activeOpacity: 0.75,
    accessibilityRole: 'button' as const,
    accessibilityLabel: `${transaction.libelle}, ${formatMonnaie(transaction.montant)}`
      + '. Ouvrir le détail.',
    onPress: () => router.push({
      pathname: '/detail-transaction',
      params: { id: transaction.id },
    } as never),
  };

  return (
    <Enveloppe style={[styles.carte, { backgroundColor: C.surface }]} {...proprietesTactiles}>
      <View style={[styles.iconeConteneur, { backgroundColor: teinte + '22' }]}>
        <Ionicons
          name={(ICONE_PAR_TYPE[transaction.type ?? ''] ??
            (estEntrant ? 'arrow-down-outline' : 'arrow-up-outline')) as never}
          size={20}
          color={teinte}
        />
      </View>

      <View style={styles.info}>
        <Text style={[styles.libelle, { color: C.texte }]} numberOfLines={1}>
          {transaction.libelle}
        </Text>

        {details.length > 0 && (
          <Text style={[styles.detail, { color: C.texteSecondaire }]} numberOfLines={1}>
            {details.join('  ·  ')}
          </Text>
        )}

        <Text style={[styles.date, { color: C.texteFaible }]} numberOfLines={1}>
          {formaterDate(transaction.date)}
          {transaction.reference ? `  ·  ${transaction.reference}` : ''}
        </Text>
      </View>

      <View style={styles.droite}>
        <Text style={[styles.montant, { color: teinte }]}>
          {estEntrant ? '+' : '-'} {formatMonnaie(transaction.montant)}
        </Text>
        {/* Une opération en attente ne doit pas se lire comme une opération
            passée : le solde n'a pas encore bougé. */}
        {enAttente && (
          <View style={[styles.badge, { backgroundColor: '#ffedd5' }]}>
            <Text style={[styles.badgeTxt, { color: '#c2410c' }]}>En attente</Text>
          </View>
        )}
        {echoue && (
          <View style={[styles.badge, { backgroundColor: C.surface2 }]}>
            <Text style={[styles.badgeTxt, { color: C.texteFaible }]}>Échouée</Text>
          </View>
        )}
      </View>

      {!inerte && (
        <Ionicons
          name="chevron-forward"
          size={16}
          color={C.texteFaible}
          style={styles.chevron}
        />
      )}
    </Enveloppe>
  );
}

const styles = StyleSheet.create({
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  iconeConteneur: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  info: { flex: 1 },
  libelle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  detail: {
    fontSize: 11.5,
    fontWeight: '500',
    marginBottom: 2,
  },
  date: {
    fontSize: 11,
  },
  droite: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  montant: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    maxWidth: 130,
  },
  badge: {
    marginTop: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeTxt: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  chevron: { marginLeft: 4, marginRight: -4 },
});
