import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, Alert, Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { obtenirAssurances } from '../../services/serviceAssurances';
import { formatMonnaie } from '../../utils/formatMonnaie';
import IMAGES_ASSURANCES from '../../constants/imagesAssurances';
import type { Assurance } from '../../types';

export default function EcranMonAssurance() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const params = useLocalSearchParams<{ id?: string; police?: string }>();
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [assurance, setAssurance] = useState<Assurance | null>(null);

  useEffect(() => {
    obtenirAssurances().then(list => {
      const trouvee = list.find(a => a.id === params.id || a.numeroPolice === params.police);
      if (trouvee) setAssurance(trouvee);
      else if (list.length > 0) setAssurance(list[0]);
    });
  }, [params.id, params.police]);

  if (!assurance) {
    return (
      <View style={[s.conteneur, { paddingTop: topPad }]}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="arrow-back" size={24} color={C.texte} />
          </TouchableOpacity>
          <Text style={s.headerTitre}>Mon assurance</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Ionicons name="shield-outline" size={60} color={C.bordure} />
          <Text style={{ color: C.texteFaible, marginTop: 12 }}>Aucune assurance trouvée</Text>
        </View>
      </View>
    );
  }

  const dateDebut = new Date(assurance.dateDebut).toLocaleDateString('fr-FR');
  const dateFin = new Date(assurance.dateFin).toLocaleDateString('fr-FR');

  const ACTIONS = [
    { id: 'contrat',      label: 'Voir mon contrat',        icone: 'document-text-outline',  couleur: C.primaire },
    { id: 'sinistre',     label: 'Déclarer un sinistre',    icone: 'alert-circle-outline',   couleur: '#E53935' },
    { id: 'historique',   label: 'Historique des paiements',icone: 'time-outline',           couleur: '#1565C0' },
    { id: 'infos',        label: 'Informations véhicule',   icone: 'car-outline',            couleur: '#E65100' },
  ];

  function action(id: string) {
    if (id === 'sinistre') {
      router.push({ pathname: '/declarer-sinistre', params: { assuranceId: assurance!.id, type: assurance!.type } });
      return;
    }
    if (id === 'contrat') {
      Alert.alert(
        'Contrat',
        `Police : ${assurance!.numeroPolice}\nType : ${assurance!.type}\nDate effet : ${dateDebut}\nDate échéance : ${dateFin}\nPrime mensuelle : ${formatMonnaie(assurance!.primeMensuelle)} FCFA`,
        [{ text: 'Fermer', style: 'cancel' }]
      );
      return;
    }
    if (id === 'historique') {
      Alert.alert('Historique', 'Dernière prime prélevée le ' + dateDebut + '\nMontant : ' + formatMonnaie(assurance!.primeMensuelle) + ' FCFA', [{ text: 'OK' }]);
      return;
    }
    Alert.alert('Information', 'Cette fonctionnalité sera disponible prochainement.', [{ text: 'OK' }]);
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={C.texte} />
        </TouchableOpacity>
        <Text style={s.headerTitre}>Mon assurance</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContenu}>

        {/* Carte principale */}
        <View style={s.carteTop}>
          <View style={s.carteBadge}>
            <View style={[s.statutDot, { backgroundColor: assurance.statut === 'active' ? '#4CAF50' : '#FF9800' }]} />
            <Text style={[s.statutTxt, { color: assurance.statut === 'active' ? '#4CAF50' : '#FF9800' }]}>
              {assurance.statut === 'active' ? 'Active' : assurance.statut === 'expiree' ? 'Expirée' : 'Suspendue'}
            </Text>
          </View>
          <Text style={s.carteType}>{assurance.type}</Text>
          <Text style={s.cartePolice}>{assurance.numeroPolice}</Text>
          <View style={s.carteIllus}>
            <Image source={IMAGES_ASSURANCES[assurance.type]} style={s.carteIllusImg} resizeMode="contain" />
          </View>
        </View>

        {/* Infos contrat */}
        <View style={s.infoBox}>
          <View style={s.infoLigne}>
            <View style={s.infoItem}>
              <Text style={s.infoLabel}>Date d'effet</Text>
              <Text style={s.infoVal}>{dateDebut}</Text>
            </View>
            <View style={[s.infoItem, { alignItems: 'flex-end' }]}>
              <Text style={s.infoLabel}>Échéance</Text>
              <Text style={s.infoVal}>{dateFin}</Text>
            </View>
          </View>
          <View style={s.infoSep} />
          <View style={s.infoLigne}>
            <Text style={s.infoLabel}>Prime mensuelle</Text>
            <Text style={[s.infoVal, { color: C.primaire, fontSize: 18, fontWeight: '900' }]}>
              {formatMonnaie(assurance.primeMensuelle)} FCFA
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={s.actionsBox}>
          {ACTIONS.map((a, i) => (
            <React.Fragment key={a.id}>
              {i > 0 && <View style={s.actionSep} />}
              <TouchableOpacity style={s.actionRow} onPress={() => action(a.id)} activeOpacity={0.7}>
                <View style={[s.actionIcon, { backgroundColor: a.couleur + '18' }]}>
                  <Ionicons name={a.icone as any} size={20} color={a.couleur} />
                </View>
                <Text style={[s.actionLabel, a.id === 'sinistre' && { color: '#E53935' }]}>{a.label}</Text>
                <Ionicons name="chevron-forward" size={16} color={C.texteFaible} />
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* Résilier */}
        <TouchableOpacity style={s.resilierBtn} onPress={() => Alert.alert('Résiliation', 'Souhaitez-vous vraiment résilier ce contrat ? Vous perdrez toute couverture.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Résilier', style: 'destructive', onPress: () => router.back() }])}>
          <Text style={s.resilierTxt}>Résilier le contrat</Text>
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
    scrollContenu: { padding: 16, paddingBottom: 50 },

    carteTop: {
      backgroundColor: C.surface, borderRadius: 20, padding: 20, marginBottom: 14,
      borderWidth: 1, borderColor: C.bordure,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
    },
    carteBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
    statutDot: { width: 8, height: 8, borderRadius: 4 },
    statutTxt: { fontSize: 13, fontWeight: '700' },
    carteType: { fontSize: 22, fontWeight: '900', color: C.texte, marginBottom: 4 },
    cartePolice: { fontSize: 12, color: C.texteFaible, marginBottom: 16 },
    carteIllus: { alignItems: 'center', backgroundColor: '#F0F9F0', borderRadius: 16, paddingVertical: 12 },
    carteIllusImg: { width: 180, height: 140 },

    infoBox: {
      backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 14,
      borderWidth: 1, borderColor: C.bordure,
    },
    infoLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    infoItem: {},
    infoLabel: { fontSize: 11, color: C.texteFaible, marginBottom: 3 },
    infoVal: { fontSize: 14, fontWeight: '700', color: C.texte },
    infoSep: { height: 1, backgroundColor: C.bordure, marginVertical: 12 },

    actionsBox: {
      backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden', marginBottom: 14,
      borderWidth: 1, borderColor: C.bordure,
    },
    actionSep: { height: 1, backgroundColor: C.fond, marginLeft: 64 },
    actionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    actionIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    actionLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: C.texte },

    resilierBtn: { alignItems: 'center', padding: 16 },
    resilierTxt: { fontSize: 14, fontWeight: '700', color: '#E53935' },
  });
}
