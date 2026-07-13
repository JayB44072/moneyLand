import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs, DegradeVert } from '../../constants/couleurs';
import CarteSolde from '../../components/CarteSolde';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { obtenirComptes } from '../../services/serviceComptes';
import { TYPES_INFO } from '../../constants/typesComptes';
import type { Compte } from '../../types';

export default function EcranComptes() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [comptes, setComptes] = useState<Compte[]>([]);

  useFocusEffect(
    useCallback(() => {
      obtenirComptes().then(setComptes);
    }, [])
  );

  return (
    <View style={[s.conteneur, { paddingTop: insets.top }]}>
      {/* En-tête */}
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC} />
        <View style={s.enteteRangee}>
          <Text style={s.enteteTitre}>Mes Comptes</Text>
          <TouchableOpacity style={s.boutonAjout} onPress={() => router.push('/ouverture-compte')}>
            <Ionicons name="add" size={20} color={Couleurs.primaire} />
          </TouchableOpacity>
        </View>
        <Text style={s.enteteSous}>
          {comptes.length === 0
            ? 'Aucun compte ouvert pour le moment'
            : `${comptes.length} compte${comptes.length > 1 ? 's' : ''} actif${comptes.length > 1 ? 's' : ''}`}
        </Text>
      </LinearGradient>

      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContenu}
      >
        {/* ── Comptes existants ── */}
        {comptes.map(compte => (
          <TouchableOpacity key={compte.id} style={s.compteConteneur} activeOpacity={0.9}
            onPress={() => router.push({ pathname: '/detail-compte', params: { id: compte.id } })}>
            <CarteSolde compte={compte} />
            <View style={s.actions}>
              <TouchableOpacity style={s.action} onPress={() => router.push({ pathname: '/depot-mobile-money', params: { compteId: compte.id } })}>
                <Ionicons name="arrow-down-circle-outline" size={20} color={Couleurs.primaire} />
                <Text style={s.actionTexte}>Dépôt</Text>
              </TouchableOpacity>
              <View style={s.sep} />
              <TouchableOpacity style={s.action} onPress={() => router.push({ pathname: '/retrait-mobile-money', params: { compteId: compte.id } })}>
                <Ionicons name="arrow-up-circle-outline" size={20} color={Couleurs.primaire} />
                <Text style={s.actionTexte}>Retrait</Text>
              </TouchableOpacity>
              <View style={s.sep} />
              <TouchableOpacity style={s.action} onPress={() => router.push({ pathname: '/transfert', params: { compteId: compte.id } })}>
                <Ionicons name="swap-horizontal-outline" size={20} color={Couleurs.primaire} />
                <Text style={s.actionTexte}>Transfert</Text>
              </TouchableOpacity>
              <View style={s.sep} />
              <TouchableOpacity style={s.action} onPress={() => router.push({ pathname: '/historique-transferts', params: { compteId: compte.id } })}>
                <Ionicons name="list-outline" size={20} color={Couleurs.primaire} />
                <Text style={s.actionTexte}>Historique</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}

        {/* ── État vide ── */}
        {comptes.length === 0 && (
          <View style={s.vide}>
            {/* Illustration */}
            <View style={s.videIllus}>
              <LinearGradient colors={DegradeVert} style={s.videIllusGrad}>
                <Ionicons name="card-outline" size={44} color="#fff" />
              </LinearGradient>
            </View>

            <Text style={s.videTitre}>Vous n'avez pas encore de compte</Text>
            <Text style={s.videDesc}>
              Ouvrez votre premier compte Moneyland et commencez à épargner, recevoir et envoyer de l'argent.
            </Text>

            {/* CTA en haut */}
            <BoutonPrincipal
              titre="Ouvrir mon premier compte"
              onPress={() => router.push('/ouverture-compte')}
              style={{ width: '100%', marginBottom: 24 }}
            />

            {/* Avantages */}
            <View style={s.avantages}>
              {[
                { icone: 'shield-checkmark-outline', texte: 'Compte sécurisé et certifié' },
                { icone: 'flash-outline',            texte: 'Ouverture en quelques minutes' },
                { icone: 'phone-portrait-outline',   texte: 'Dépôt et retrait via Mobile Money' },
                { icone: 'trending-up-outline',      texte: 'Intérêts jusqu\'à 8% par an' },
              ].map((a, i) => (
                <View key={i} style={s.avantage}>
                  <View style={s.avantageIcone}>
                    <Ionicons name={a.icone as any} size={18} color={Couleurs.primaire} />
                  </View>
                  <Text style={s.avantageTexte}>{a.texte}</Text>
                </View>
              ))}
            </View>

            {/* Types de comptes disponibles */}
            <Text style={s.typesTitre}>Nos types de comptes</Text>
            <View style={s.typesGrille}>
              {TYPES_INFO.map(t => (
                <View key={t.code} style={[s.typeCard, { backgroundColor: t.couleur }]}>
                  <Ionicons name={t.icone as any} size={20} color={t.texte} />
                  <Text style={[s.typeCode, { color: t.texte }]}>{t.code}</Text>
                  <Text style={[s.typeLabel, { color: t.texte }]}>{t.label}</Text>
                </View>
              ))}
            </View>

            {/* Info frais */}
            <View style={s.fraisInfo}>
              <Ionicons name="information-circle-outline" size={15} color="#888" />
              <Text style={s.fraisInfoTexte}>
                Frais d'adhésion à partir de 2 500 FCFA · Solde minimum 5 000 FCFA
              </Text>
            </View>
          </View>
        )}

        {/* Bouton ajouter un compte (quand il y en a déjà) */}
        {comptes.length > 0 && (
          <TouchableOpacity style={s.boutonNouveauCompte} onPress={() => router.push('/ouverture-compte')}>
            <Ionicons name="add-circle-outline" size={22} color={Couleurs.primaire} />
            <Text style={s.boutonNouveauCompteTexte}>Ouvrir un nouveau compte</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F0F2F5' },

  entete: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 12,
    overflow: 'hidden',
  },
  decoC: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -40,
  },
  enteteRangee: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 6,
  },
  enteteTitre: { fontSize: 20, fontWeight: '800', color: '#fff' },
  boutonAjout: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
  },
  enteteSous: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },

  scroll: { flex: 1 },
  scrollContenu: { padding: 16, paddingBottom: 100 },

  /* Carte compte */
  compteConteneur: {
    marginBottom: 16, borderRadius: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
  },
  actions: {
    flexDirection: 'row', backgroundColor: '#fff', paddingVertical: 12,
  },
  action: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  actionTexte: { fontSize: 10, color: Couleurs.primaire, fontWeight: '600' },
  sep: { width: 1, backgroundColor: '#E0E0E0', marginVertical: 6 },

  /* État vide */
  vide: { alignItems: 'center', paddingTop: 16 },

  videIllus: { marginBottom: 20 },
  videIllusGrad: {
    width: 90, height: 90, borderRadius: 45,
    justifyContent: 'center', alignItems: 'center',
  },

  videTitre: {
    fontSize: 18, fontWeight: '800', color: '#111',
    textAlign: 'center', marginBottom: 10,
  },
  videDesc: {
    fontSize: 13, color: '#777', textAlign: 'center',
    lineHeight: 20, marginBottom: 24, paddingHorizontal: 10,
  },

  avantages: {
    width: '100%', backgroundColor: '#fff',
    borderRadius: 16, padding: 16, gap: 12, marginBottom: 24,
  },
  avantage: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avantageIcone: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
  },
  avantageTexte: { fontSize: 13, color: '#333', fontWeight: '500', flex: 1 },

  typesTitre: {
    fontSize: 13, fontWeight: '700', color: '#555',
    alignSelf: 'flex-start', marginBottom: 12,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  typesGrille: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 8, width: '100%', marginBottom: 20,
  },
  typeCard: {
    width: '47%', borderRadius: 12, padding: 12, gap: 4,
  },
  typeCode: { fontSize: 11, fontWeight: '800', marginTop: 4 },
  typeLabel: { fontSize: 11, fontWeight: '500', lineHeight: 15 },

  fraisInfo: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    marginTop: 14, paddingHorizontal: 10,
  },
  fraisInfoTexte: {
    fontSize: 11, color: '#999', lineHeight: 16, flex: 1, textAlign: 'center',
  },

  /* Bouton nouveau compte */
  boutonNouveauCompte: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16,
    backgroundColor: '#fff', borderRadius: 16,
    borderWidth: 1.5, borderColor: Couleurs.primaire,
    borderStyle: 'dashed',
  },
  boutonNouveauCompteTexte: {
    fontSize: 14, fontWeight: '700', color: Couleurs.primaire,
  },
});
