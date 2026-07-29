import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SkeletonBox, SkeletonLine, SkeletonCard, SkeletonSep } from '../Skeleton';

export default function SkeletonProfil({ topPad }: { topPad: number }) {
  return (
    <View style={[s.conteneur, { paddingTop: topPad }]}>
      {/* Topbar */}
      <View style={s.topbar}>
        <View style={{ width: 38 }} />
        <SkeletonBox largeur={38} hauteur={38} rayon={19} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Avatar & identité */}
        <View style={s.avatarSection}>
          <SkeletonBox largeur={96} hauteur={96} rayon={48} />
          <SkeletonSep hauteur={12} />
          <SkeletonLine largeur={150} />
          <SkeletonSep hauteur={6} />
          <SkeletonLine largeur={110} />
          <SkeletonSep hauteur={8} />
          <SkeletonLine largeur={90} />
          <SkeletonSep hauteur={10} />
          <SkeletonBox largeur={110} hauteur={28} rayon={14} />
          <SkeletonSep hauteur={12} />
          <SkeletonBox largeur={150} hauteur={34} rayon={20} />
        </View>

        {/* Solde */}
        <SkeletonCard style={{ marginBottom: 24 }}>
          <View style={s.soldeLigne}>
            <View style={{ gap: 8 }}>
              <SkeletonLine largeur={70} />
              <SkeletonLine largeur={160} />
              <SkeletonBox largeur={90} hauteur={18} rayon={9} />
            </View>
            <SkeletonBox largeur={36} hauteur={36} rayon={18} />
          </View>
        </SkeletonCard>

        {/* Section comptes */}
        <View style={s.secHeader}>
          <SkeletonLine largeur={90} />
          <SkeletonLine largeur={50} />
        </View>
        {[0, 1].map(i => (
          <SkeletonCard key={i} style={{ marginBottom: 10, borderRadius: 14 }}>
            <View style={s.compteLigne}>
              <SkeletonBox largeur={38} hauteur={38} rayon={19} />
              <View style={{ flex: 1, gap: 5 }}>
                <SkeletonLine largeur="60%" />
                <SkeletonLine largeur="40%" />
              </View>
              <SkeletonLine largeur={80} />
            </View>
          </SkeletonCard>
        ))}

        <SkeletonSep />

        {/* Bannière parrainage */}
        <SkeletonBox largeur="100%" hauteur={80} rayon={18} style={{ marginBottom: 16 }} />

        {/* Carte Nos agences */}
        <SkeletonCard style={{ marginBottom: 20 }}>
          <View style={s.agenceRow}>
            <SkeletonBox largeur={52} hauteur={52} rayon={26} />
            <View style={{ flex: 1, gap: 6 }}>
              <SkeletonLine largeur="55%" />
              <SkeletonLine largeur="40%" />
            </View>
            <SkeletonBox largeur={32} hauteur={32} rayon={16} />
          </View>
        </SkeletonCard>

        {/* Bouton déconnexion */}
        <SkeletonBox largeur="100%" hauteur={48} rayon={14} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F0F2F5' },
  topbar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  scroll: { padding: 16, paddingBottom: 110 },
  avatarSection: { alignItems: 'center', marginBottom: 20 },
  soldeLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  compteLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  agenceRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
