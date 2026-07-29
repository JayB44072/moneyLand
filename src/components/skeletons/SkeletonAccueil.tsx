import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SkeletonBox, SkeletonLine, SkeletonCard, SkeletonSep } from '../Skeleton';

const { width } = Dimensions.get('window');
const ITEM_W = (width - 32 - 12) / 2;
const SVC_W = (width - 32 - 20) / 3;

export default function SkeletonAccueil({ topPad }: { topPad: number }) {
  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header gradient simulé */}
      <View style={s.header}>
        <View style={s.headerGauche}>
          <SkeletonBox largeur={40} hauteur={40} rayon={20} />
          <View style={{ gap: 6 }}>
            <SkeletonLine largeur={130} />
            <SkeletonLine largeur={80} />
          </View>
        </View>
        <SkeletonBox largeur={36} hauteur={36} rayon={18} />
      </View>

      {/* Solde */}
      <View style={s.soldeZone}>
        <SkeletonLine largeur={90} />
        <SkeletonSep hauteur={8} />
        <SkeletonLine largeur={160} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Titre section */}
        <SkeletonLine largeur={120} style={{ marginBottom: 12 }} />

        {/* Grille 2x2 actions rapides */}
        <View style={s.grille}>
          {[0, 1, 2, 3].map(i => (
            <SkeletonBox key={i} largeur={ITEM_W} hauteur={80} rayon={16} />
          ))}
        </View>

        <SkeletonSep />

        {/* Titre + carousel comptes */}
        <View style={s.secHeader}>
          <SkeletonLine largeur={100} />
          <SkeletonLine largeur={50} />
        </View>
        <SkeletonBox largeur={width - 48} hauteur={110} rayon={16} style={{ marginBottom: 20 }} />

        {/* Titre + transactions */}
        <View style={s.secHeader}>
          <SkeletonLine largeur={140} />
          <SkeletonLine largeur={50} />
        </View>
        {[0, 1, 2].map(i => (
          <SkeletonCard key={i} style={{ marginBottom: 10 }}>
            <View style={s.txnLigne}>
              <SkeletonBox largeur={40} hauteur={40} rayon={20} />
              <View style={{ flex: 1, gap: 6 }}>
                <SkeletonLine largeur="75%" />
                <SkeletonLine largeur="40%" />
              </View>
              <SkeletonLine largeur={60} />
            </View>
          </SkeletonCard>
        ))}

        <SkeletonSep />

        {/* Services */}
        <SkeletonLine largeur={90} style={{ marginBottom: 12 }} />
        <View style={s.services}>
          {[0, 1, 2, 3, 4, 5, 6].map(i => (
            <SkeletonBox key={i} largeur={SVC_W} hauteur={80} rayon={14} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#E8F5E9',
  },
  headerGauche: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  soldeZone: { alignItems: 'center', backgroundColor: '#E8F5E9', paddingBottom: 24, paddingTop: 8 },
  scroll: { padding: 16, paddingBottom: 100 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  txnLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  services: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
