import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SkeletonBox, SkeletonLine, SkeletonCard, SkeletonSep } from '../Skeleton';

export default function SkeletonComptes({ topPad }: { topPad: number }) {
  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Header gradient */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <SkeletonLine largeur={130} />
          <SkeletonBox largeur={36} hauteur={36} rayon={18} />
        </View>
        <SkeletonSep hauteur={12} />
        <SkeletonLine largeur={90} />
        <SkeletonSep hauteur={6} />
        <SkeletonLine largeur={180} />
        <SkeletonSep hauteur={10} />
        <SkeletonBox largeur={110} hauteur={22} rayon={11} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Cartes comptes */}
        {[0, 1].map(i => (
          <SkeletonCard key={i} style={s.compteCard}>
            <View style={s.compteLigne}>
              <SkeletonBox largeur={46} hauteur={46} rayon={23} />
              <View style={{ flex: 1, gap: 6 }}>
                <SkeletonLine largeur="60%" />
                <SkeletonLine largeur="40%" />
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <SkeletonLine largeur={80} />
                <SkeletonBox largeur={40} hauteur={18} rayon={8} />
              </View>
            </View>
          </SkeletonCard>
        ))}

        <SkeletonSep />

        {/* Actions rapides */}
        <SkeletonLine largeur={110} style={{ marginBottom: 14 }} />
        <View style={s.actionsRow}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={s.actionItem}>
              <SkeletonBox largeur={56} hauteur={56} rayon={16} />
              <SkeletonSep hauteur={6} />
              <SkeletonLine largeur={46} />
            </View>
          ))}
        </View>

        <SkeletonSep />
        <SkeletonBox largeur="100%" hauteur={52} rayon={14} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F0F2F5' },
  header: { backgroundColor: '#E8F5E9', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scroll: { padding: 16, paddingBottom: 110 },
  compteCard: { marginBottom: 12, borderRadius: 18 },
  compteLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  actionItem: { alignItems: 'center', flex: 1 },
});
