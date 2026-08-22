import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { notificationsApi } from '../services/api/endpoints';
import { observerReprise } from '../services/serviceReprise';

/**
 * Assistant et notifications, présents dans l'en-tête de tous les écrans
 * principaux.
 *
 * Ces deux accès ne dépendent pas de l'écran sur lequel se trouve le
 * sociétaire : une question peut surgir n'importe où, et une notification
 * arrivée pendant qu'il consulte ses crédits doit rester visible. Les reléguer
 * au seul écran d'accueil obligerait à revenir en arrière pour les atteindre.
 */
export default function ActionsEnTete({
  couleur = '#1a1a1a',
  surFondColore = false,
}: {
  /** Teinte des icônes — claire sur un en-tête coloré, sombre sinon. */
  couleur?: string;
  /** Ajoute un fond translucide derrière les icônes, lisible sur un dégradé. */
  surFondColore?: boolean;
}) {
  const router = useRouter();
  const [nonLues, setNonLues] = useState(0);
  const [enAttente, setEnAttente] = useState(0);

  // Une opération bloquée hors réseau doit se voir depuis n'importe quel
  // écran : la reléguer à un sous-menu ferait croire au sociétaire que son
  // dépôt est passé.
  useEffect(() => observerReprise(e => setEnAttente(e.enAttente)), []);

  // Le compteur se rafraîchit à chaque retour sur l'écran : une notification
  // lue ailleurs ne doit pas continuer à être signalée ici.
  useFocusEffect(
    useCallback(() => {
      let actif = true;
      notificationsApi.liste(1).then(res => {
        if (actif && res.succes) setNonLues(res.donnees.nonLues);
      });
      return () => { actif = false; };
    }, []),
  );

  const fond = surFondColore ? styles.pastilleColoree : null;

  return (
    <View style={styles.rangee}>
      {/* Toujours présent, même file vide : c'est un voyant d'état, pas une
          alerte. Le masquer quand tout est synchronisé priverait le
          sociétaire du seul endroit où vérifier que rien ne traîne — et
          c'est précisément ce qu'il vient chercher après une coupure. */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={
          enAttente > 0
            ? `${enAttente} opération${enAttente > 1 ? 's' : ''} en attente de réseau`
            : 'Opérations synchronisées'
        }
        hitSlop={8}
        style={[styles.bouton, fond]}
        onPress={() => router.push('/file-attente')}
      >
        <Ionicons
          name={enAttente > 0 ? 'cloud-upload-outline' : 'cloud-done-outline'}
          size={21}
          color={couleur}
          style={enAttente > 0 ? undefined : styles.attenue}
        />
        {enAttente > 0 && (
          <View style={[styles.badge, styles.badgeAttente]}>
            <Text style={styles.badgeTxt}>{enAttente > 9 ? '9+' : enAttente}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Une personne au casque, et non une étincelle : le sociétaire cherche
          quelqu'un à qui parler, pas une fonctionnalité. */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Assistance MyMOFI"
        hitSlop={8}
        style={[styles.bouton, fond]}
        onPress={() => router.push('/assistant')}
      >
        <MaterialIcons name="support-agent" size={23} color={couleur} />
      </TouchableOpacity>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={
          nonLues > 0
            ? `Notifications, ${nonLues} non lue${nonLues > 1 ? 's' : ''}`
            : 'Notifications'
        }
        hitSlop={8}
        style={[styles.bouton, fond]}
        onPress={() => router.push('/notifications')}
      >
        <Ionicons name="notifications-outline" size={21} color={couleur} />
        {nonLues > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeTxt}>{nonLues > 9 ? '9+' : nonLues}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  rangee: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bouton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pastilleColoree: { backgroundColor: 'rgba(255,255,255,0.18)' },
  badge: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // L'orange distingue « en attente » de « non lu » : l'un appelle de la
  // patience, l'autre une lecture.
  badgeAttente: { backgroundColor: '#c2410c' },
  // File vide : le voyant reste visible mais s'efface, pour ne pas rivaliser
  // avec l'assistance et les notifications.
  attenue: { opacity: 0.55 },
  badgeTxt: { color: '#fff', fontSize: 9, fontWeight: '800' },
});
