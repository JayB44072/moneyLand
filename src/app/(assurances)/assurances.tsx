import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  Platform, StatusBar, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { formatMonnaie } from '../../utils/formatMonnaie';
import { obtenirAssurances } from '../../services/serviceAssurances';
import BadgeStatut from '../../components/BadgeStatut';
import type { Assurance } from '../../types';

const { width } = Dimensions.get('window');

const PRODUITS = [
  { type: 'Automobile',            description: 'Protégez votre véhicule',                              prixMois: 45000, image: require('../../../assets/images/automobile.png') },
  { type: 'Transport',             description: 'Protégez vos marchandises et vos moyens de transport', prixMois: 60000, image: require('../../../assets/images/transport.png') },
  { type: 'Maladie',               description: 'Des soins accessibles en toutes circonstances',         prixMois: 30000, image: require('../../../assets/images/maladie.png') },
  { type: 'Vie',                   description: "Sécurisez l'avenir de vos proches",                    prixMois: 25000, image: require('../../../assets/images/vie.png') },
  { type: 'Retraite',              description: 'Préparez votre avenir en toute sérénité',              prixMois: 25000, image: require('../../../assets/images/retraite.png') },
  { type: 'Incendie',              description: 'Protégez votre maison ou votre entreprise',            prixMois: 40000, image: require('../../../assets/images/incendie.png') },
  { type: 'Héritage',              description: 'Organisez et protégez votre héritage',                 prixMois: 35000, image: require('../../../assets/images/heritage.png') },
  { type: 'Voyage',                description: "Voyagez l'esprit tranquille où que vous soyez",        prixMois: 15000, image: require('../../../assets/images/voyage.png') },
  { type: 'Décès',                 description: 'Soulagez vos proches en cas de décès',                 prixMois: 15000, image: require('../../../assets/images/deces.png') },
  { type: 'Responsabilité Civile', description: 'Couvrez les dommages causés à des tiers',              prixMois: 25000, image: require('../../../assets/images/assurances responsabilite civile.png') },
  { type: 'Accident Individuel',   description: "Protégez-vous en cas d'accident",                      prixMois: 20000, image: require('../../../assets/images/accident individuel.png') },
];

const POPULAIRES = PRODUITS.slice(0, 4);

export default function EcranAssurances() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const insets = useSafeAreaInsets();
  const topPad = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 20);
  const [assurances, setAssurances] = useState<Assurance[]>([]);

  useEffect(() => {
    obtenirAssurances().then(setAssurances);
  }, []);

  const typesSouscrits = new Set<string>(
    assurances.filter(a => a.statut === 'active').map(a => a.type)
  );

  function naviguerSouscrire(type: string) {
    if (typesSouscrits.has(type)) {
      router.push('/mon-assurance' as any);
      return;
    }
    router.push({ pathname: '/souscription-assurance', params: { type } } as any);
  }

  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header */}
      <LinearGradient colors={['#1A6B2F', '#0D4A1F']} style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={s.headerCentre}>
          <Text style={s.headerTitre}>Assurances</Text>
          <Text style={s.headerSous}>Protégez ce qui compte pour vous et vos proches</Text>
        </View>
        <TouchableOpacity hitSlop={10}>
          <Ionicons name="notifications-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* ── 1. MES ASSURANCES SOUSCRITES ── */}
        {assurances.length > 0 && (
          <View style={s.section}>
            <Text style={s.titreSec}>Mes assurances</Text>
            {assurances.map(a => {
              const produit = PRODUITS.find(p => p.type === a.type);
              return (
                <TouchableOpacity
                  key={a.id}
                  style={s.carteActive}
                  onPress={() => router.push('/mon-assurance' as any)}
                  activeOpacity={0.85}
                >
                  {produit && (
                    <Image source={produit.image} style={s.carteActiveImg} resizeMode="contain" />
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={s.carteActiveRow}>
                      <Text style={s.carteActiveType}>{a.type}</Text>
                      <BadgeStatut statut={a.statut} />
                    </View>
                    <Text style={s.carteActivePolice}>{a.numeroPolice}</Text>
                    <Text style={s.carteActivePrix}>{formatMonnaie(a.primeMensuelle)} / mois</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.texteFaible} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── 2. LISTE COMPLÈTE DES ASSURANCES ── */}
        <View style={s.section}>
          <Text style={s.titreSec}>Souscrire une assurance</Text>
          {PRODUITS.map(p => {
            const souscrit = typesSouscrits.has(p.type);
            return (
              <TouchableOpacity
                key={p.type}
                style={s.ligne}
                onPress={() => naviguerSouscrire(p.type)}
                activeOpacity={0.85}
              >
                <Image source={p.image} style={s.ligneImg} resizeMode="contain" />
                <View style={s.ligneInfo}>
                  <View style={s.ligneTypeRow}>
                    <Text style={s.ligneType}>{p.type}</Text>
                    {souscrit && (
                      <View style={s.badgeSouscrit}>
                        <Text style={s.badgeSouscritTxt}>Souscrit</Text>
                      </View>
                    )}
                  </View>
                  <Text style={s.ligneDesc}>{p.description}</Text>
                  <Text style={s.lignePrix}>À partir de {formatMonnaie(p.prixMois)} / mois</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={C.texteFaible} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── 3. GRILLE 2×2 ASSURANCES POPULAIRES ── */}
        <View style={s.section}>
          <Text style={s.titreSec}>Les plus populaires</Text>
          <View style={s.grille}>
            {POPULAIRES.map(p => {
              const souscrit = typesSouscrits.has(p.type);
              return (
                <View key={p.type} style={s.grilleCard}>
                  <Image source={p.image} style={s.grilleImg} resizeMode="contain" />
                  <Text style={s.grilleType}>{p.type}</Text>
                  <Text style={s.grilleDesc} numberOfLines={2}>{p.description}</Text>
                  <Text style={s.grillePrix}>À partir de{'\n'}{formatMonnaie(p.prixMois)} / mois</Text>
                  <TouchableOpacity
                    style={[s.btnSouscrire, souscrit && s.btnSouscritDesactive]}
                    onPress={() => naviguerSouscrire(p.type)}
                  >
                    <Text style={[s.btnSouscrireTxt, souscrit && s.btnSouscritDesactiveTxt]}>
                      {souscrit ? 'Déjà souscrit' : 'Souscrire'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const CARD_W = Math.floor((width - 32 - 12) / 2);

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    header: {
      flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingBottom: 20, paddingTop: 12, gap: 12,
    },
    headerCentre: { flex: 1 },
    headerTitre: { fontSize: 20, fontWeight: '900', color: '#fff' },
    headerSous: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 4, lineHeight: 16 },

    section: { paddingHorizontal: 16, paddingTop: 20 },
    titreSec: { fontSize: 16, fontWeight: '800', color: C.texte, marginBottom: 12 },

    carteActive: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    carteActiveImg: { width: 44, height: 44, marginRight: 12 },
    carteActiveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
    carteActiveType: { fontSize: 14, fontWeight: '800', color: C.texte },
    carteActivePolice: { fontSize: 12, color: C.texteSecondaire, marginBottom: 2 },
    carteActivePrix: { fontSize: 13, fontWeight: '700', color: C.primaire },

    ligne: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 16, padding: 14, marginBottom: 10,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    ligneImg: { width: 56, height: 56, marginRight: 14 },
    ligneInfo: { flex: 1 },
    ligneTypeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
    ligneType: { fontSize: 15, fontWeight: '800', color: C.texte },
    ligneDesc: { fontSize: 12, color: C.texteSecondaire, lineHeight: 16, marginBottom: 6 },
    lignePrix: { fontSize: 13, fontWeight: '700', color: C.primaire },
    badgeSouscrit: {
      backgroundColor: C.primaire + '18', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2,
    },
    badgeSouscritTxt: { fontSize: 10, fontWeight: '700', color: C.primaire },

    grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    grilleCard: {
      width: CARD_W,
      backgroundColor: C.surface, borderRadius: 16, padding: 14,
      alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    grilleImg: { width: 64, height: 64, marginBottom: 10 },
    grilleType: { fontSize: 14, fontWeight: '800', color: C.texte, textAlign: 'center', marginBottom: 4 },
    grilleDesc: { fontSize: 11, color: C.texteSecondaire, textAlign: 'center', lineHeight: 15, marginBottom: 8 },
    grillePrix: { fontSize: 12, fontWeight: '700', color: C.primaire, textAlign: 'center', marginBottom: 12 },
    btnSouscrire: {
      backgroundColor: C.primaire, borderRadius: 10,
      paddingHorizontal: 20, paddingVertical: 10, width: '100%', alignItems: 'center',
    },
    btnSouscrireTxt: { color: '#fff', fontSize: 13, fontWeight: '800' },
    btnSouscritDesactive: { backgroundColor: C.surface2 },
    btnSouscritDesactiveTxt: { color: C.texteFaible },
  });
}
