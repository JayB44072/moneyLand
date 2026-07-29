import React, { useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform,
  ScrollView, KeyboardAvoidingView, Share,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { DegradeVert } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import ChampSaisie from '../../components/ChampSaisie';

function formaterMontant(v: string): string {
  const n = v.replace(/\D/g, '');
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export default function EcranMonQRCode() {
  const router = useRouter();
  const { utilisateur } = useAuth();
  const { C } = useTheme();
  const { t } = useLangue();
  const [demanderMontant, setDemanderMontant] = useState(false);
  const [montant, setMontant] = useState('');
  const [description, setDescription] = useState('');
  const refFixe = useRef(`MLQR-${Date.now()}`).current;
  const s = useMemo(() => creerStyles(C), [C]);

  const telNormalise = utilisateur?.telephone.replace(/\D/g, '') || '';
  const montantNum = parseInt(montant.replace(/\s/g, ''), 10) || 0;

  const payload = useMemo(() => {
    const data: Record<string, any> = {
      app: 'moneyland',
      v: 1,
      prenom: utilisateur?.prenom || '',
      nom: utilisateur?.nom || '',
      telephone: telNormalise,
      ref: refFixe,
    };
    if (demanderMontant && montantNum > 0) data.montant = montantNum;
    if (demanderMontant && description.trim()) data.description = description.trim();
    return JSON.stringify(data);
  }, [utilisateur, telNormalise, refFixe, demanderMontant, montantNum, description]);

  function partager() {
    Share.share({
      message: `Payez-moi sur Moneyland Finances : ${utilisateur?.prenom} ${utilisateur?.nom} — ${formaterMontant(telNormalise)}${montantNum > 0 ? `\nMontant demandé : ${montantNum.toLocaleString('fr-FR')} FCFA` : ''}`,
    });
  }

  return (
    <View style={s.conteneur}>
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC} />
        <View style={s.enteteRangee}>
          <TouchableOpacity style={s.retour} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.enteteTitre}>{t('qr.mon_titre')}</Text>
          <TouchableOpacity style={s.retour} onPress={partager}>
            <Ionicons name="share-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* ── Carte QR ── */}
          <View style={s.carteQR}>
            <View style={s.qrWrap}>
              <QRCode value={payload} size={220} color={C.primaire} backgroundColor="#fff" />
            </View>
            <Text style={s.nomUtilisateur}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
            <Text style={s.telUtilisateur}>{formaterMontant(telNormalise)}</Text>

            {demanderMontant && montantNum > 0 && (
              <View style={s.badgeMontant}>
                <Ionicons name="cash-outline" size={14} color={C.primaire} />
                <Text style={s.badgeMontantTxt}>{montantNum.toLocaleString('fr-FR')} FCFA {t('qr.demandes')}</Text>
              </View>
            )}
          </View>

          <View style={s.infoBox}>
            <Ionicons name="information-circle-outline" size={16} color={C.primaire} />
            <Text style={s.infoTxt}>{t('qr.info')}</Text>
          </View>

          {/* ── Toggle montant fixe (mode commerçant) ── */}
          <TouchableOpacity style={s.toggleLigne} onPress={() => setDemanderMontant(v => !v)} activeOpacity={0.7}>
            <View style={{ flex: 1 }}>
              <Text style={s.toggleTitre}>{t('qr.demander_montant')}</Text>
              <Text style={s.toggleSous}>{t('qr.demander_sous')}</Text>
            </View>
            <View style={[s.switchTrack, demanderMontant && s.switchTrackActif]}>
              <View style={[s.switchThumb, demanderMontant && s.switchThumbActif]} />
            </View>
          </TouchableOpacity>

          {demanderMontant && (
            <View style={s.formeMontant}>
              <ChampSaisie
                label={t('qr.montant_demande')}
                icone="cash-outline"
                value={montant}
                onChangeText={v => setMontant(formaterMontant(v))}
                keyboardType="numeric"
                placeholder="Ex : 5 000"
              />
              <ChampSaisie
                label={t('qr.description')}
                icone="document-text-outline"
                value={description}
                onChangeText={setDescription}
                placeholder="Ex : Facture boutique, Vente de mangues…"
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
 return StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: C.fond },

  entete: { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 20, paddingHorizontal: 20, overflow: 'hidden' },
  decoC: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.06)', top: -70, right: -60 },
  enteteRangee: { flexDirection: 'row', alignItems: 'center' },
  retour: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },
  enteteTitre: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 17, fontWeight: '700' },

  scrollContenu: { padding: 20, paddingBottom: 60 },

  // Carte QR volontairement blanche : indispensable pour que le code reste scannable
  carteQR: {
    backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5,
  },
  qrWrap: {
    padding: 16, backgroundColor: '#fff', borderRadius: 16,
    borderWidth: 1.5, borderColor: '#F0F0F0', marginBottom: 16,
  },
  nomUtilisateur: { fontSize: 17, fontWeight: '800', color: '#111', marginBottom: 4 },
  telUtilisateur: { fontSize: 13, color: '#888', letterSpacing: 0.5 },
  badgeMontant: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#E8F5E9', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7, marginTop: 14,
  },
  badgeMontantTxt: { fontSize: 12, fontWeight: '700', color: C.primaire },

  infoBox: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start',
    backgroundColor: C.primaire + '18', borderRadius: 12, padding: 14, marginBottom: 20,
  },
  infoTxt: { flex: 1, fontSize: 12, color: C.primaire, lineHeight: 18 },

  toggleLigne: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.surface, borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  toggleTitre: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 3 },
  toggleSous: { fontSize: 11, color: C.texteFaible, lineHeight: 15 },
  switchTrack: {
    width: 46, height: 26, borderRadius: 13, backgroundColor: C.bordure, padding: 3, justifyContent: 'center',
  },
  switchTrackActif: { backgroundColor: C.primaire },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  switchThumbActif: { transform: [{ translateX: 20 }] },

  formeMontant: { marginTop: 16 },
 });
}
