import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SkeletonBox, SkeletonLine, SkeletonCard, SkeletonSep } from '../Skeleton';

export default function SkeletonEpargne({ topPad }: { topPad: number }) {
  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      <View style={s.header}>
        <SkeletonLine largeur={120} />
        <SkeletonBox largeur={28} hauteur={28} rayon={14} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Carte solde gradient */}
        <View style={s.gradCard}>
          <SkeletonLine largeur={150} />
          <SkeletonSep hauteur={10} />
          <SkeletonBox largeur={200} hauteur={40} rayon={8} />
          <SkeletonSep hauteur={10} />
          <SkeletonBox largeur={140} hauteur={22} rayon={11} />
        </View>

        <View style={s.section}>
          <View style={s.secHeader}>
            <SkeletonLine largeur={160} />
            <SkeletonLine largeur={50} />
          </View>
          {/* Plans épargne */}
          {[0, 1].map(i => (
            <SkeletonCard key={i} style={{ marginBottom: 10, borderRadius: 14 }}>
              <View style={s.epRow}>
                <SkeletonBox largeur={42} hauteur={42} rayon={12} />
                <View style={{ flex: 1, gap: 6 }}>
                  <SkeletonLine largeur="55%" />
                  <SkeletonLine largeur="35%" />
                </View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  <SkeletonLine largeur={80} />
                  <SkeletonLine largeur={40} />
                </View>
              </View>
            </SkeletonCard>
          ))}
        </View>

        {/* Tontine */}
        <View style={s.section}>
          <View style={s.secHeader}>
            <SkeletonLine largeur={70} />
          </View>
          <SkeletonCard style={{ borderRadius: 14 }}>
            <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
              <SkeletonBox largeur={56} hauteur={56} rayon={28} />
              <SkeletonLine largeur={140} />
              <SkeletonLine largeur={200} />
              <SkeletonLine largeur={180} />
              <SkeletonBox largeur={130} hauteur={36} rayon={10} style={{ marginTop: 4 }} />
            </View>
          </SkeletonCard>
        </View>

        {/* Performance */}
        <View style={s.section}>
          <SkeletonCard style={{ borderRadius: 14 }}>
            <View style={s.perfRow}>
              <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <SkeletonLine largeur={80} />
                <SkeletonLine largeur={60} />
              </View>
              <View style={s.perfSep} />
              <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <SkeletonLine largeur={70} />
                <SkeletonLine largeur={40} />
              </View>
            </View>
          </SkeletonCard>
        </View>

        {/* Bouton */}
        <View style={s.section}>
          <SkeletonBox largeur="100%" hauteur={52} rayon={14} />
        </View>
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
  section: { paddingHorizontal: 16, marginBottom: 12 },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  epRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  perfRow: { flexDirection: 'row', alignItems: 'center' },
  perfSep: { width: 1, height: 40, backgroundColor: '#F0F0F0' },
});
