import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SkeletonBox, SkeletonLine, SkeletonCard, SkeletonSep } from '../Skeleton';

export default function SkeletonCredits({ topPad }: { topPad: number }) {
  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={s.header}>
        <SkeletonLine largeur={120} />
        <SkeletonBox largeur={28} hauteur={28} rayon={14} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Carte gradient crédit disponible */}
        <View style={s.gradCard}>
          <SkeletonLine largeur={140} />
          <SkeletonSep hauteur={10} />
          <SkeletonBox largeur={200} hauteur={40} rayon={8} />
          <SkeletonSep hauteur={8} />
          <SkeletonLine largeur={160} />
          <SkeletonSep hauteur={14} />
          <SkeletonBox largeur="100%" hauteur={6} rayon={3} />
          <SkeletonSep hauteur={18} />
          <SkeletonBox largeur="100%" hauteur={44} rayon={10} />
        </View>

        <SkeletonSep />

        {/* Section crédits en cours */}
        <View style={s.secHeader}>
          <SkeletonLine largeur={130} />
        </View>

        {[0, 1].map(i => (
          <SkeletonCard key={i} style={{ marginBottom: 12 }}>
            <View style={s.creditRow}>
              <SkeletonBox largeur={42} hauteur={42} rayon={12} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={s.rowBetween}>
                  <SkeletonLine largeur="50%" />
                  <SkeletonLine largeur={70} />
                </View>
                <View style={s.rowBetween}>
                  <SkeletonLine largeur="35%" />
                  <SkeletonLine largeur={50} />
                </View>
              </View>
            </View>
            <SkeletonSep hauteur={12} />
            <SkeletonBox largeur="100%" hauteur={5} rayon={3} />
          </SkeletonCard>
        ))}

        <SkeletonSep />

        {/* Échéances */}
        <View style={s.secHeader}>
          <SkeletonLine largeur={120} />
        </View>
        <SkeletonCard>
          {[0, 1, 2].map(i => (
            <View key={i} style={[s.echeanceLigne, i < 2 && s.bordure]}>
              <SkeletonBox largeur={38} hauteur={38} rayon={10} />
              <View style={{ flex: 1, gap: 5 }}>
                <SkeletonLine largeur="65%" />
                <SkeletonLine largeur="45%" />
              </View>
              <SkeletonLine largeur={70} />
            </View>
          ))}
        </SkeletonCard>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  scroll: { paddingBottom: 110 },
  gradCard: { margin: 16, backgroundColor: '#C8E6C9', borderRadius: 20, padding: 24 },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingHorizontal: 16 },
  creditRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  echeanceLigne: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  bordure: { borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
});
