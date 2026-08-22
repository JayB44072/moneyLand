import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Share, Image, Modal, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import { obtenirComptes } from '../../services/serviceComptes';
import ActionsEnTete from '../../components/ActionsEnTete';
import { authApi } from '../../services/api/endpoints';
import { urlGateway } from '../../services/api/client';
import { AGENCES, AGENCES_OUVERTES, agenceParCode } from '../../constants/organisation';
import SkeletonProfil from '../../components/skeletons/SkeletonProfil';
import type { Compte } from '../../types';

function formaterSolde(n: number) {
  return n.toLocaleString('fr-FR');
}

function iconeCompte(type: string) {
  const t = type.toLowerCase();
  if (t.includes('épargne') || t.includes('epargne')) return 'wallet-outline';
  if (t.includes('devise') || t.includes('dollar')) return 'cash-outline';
  return 'card-outline';
}

export default function EcranProfil() {
  const { utilisateur, deconnecter, mettreAJourProfil } = useAuth();
  const { C } = useTheme();
  const { t } = useLangue();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [soldeVisible, setSoldeVisible] = useState(true);
  const [modalAgencesVisible, setModalAgencesVisible] = useState(false);
  const [localisation, setLocalisation] = useState<string>('Détection...');
  const [chargement, setChargement] = useState(true);

  const s = React.useMemo(() => creerStyles(C), [C]);

  useFocusEffect(useCallback(() => {
    setChargement(true);
    obtenirComptes().then(setComptes).finally(() => setChargement(false));
  }, []));

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') { setLocalisation('Localisation non autorisée'); return; }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const [adresse] = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
        let texte: string;
        if (adresse) {
          const parts = [adresse.city ?? adresse.subregion, adresse.region, adresse.country].filter(Boolean);
          texte = parts.join(', ');
        } else {
          texte = `${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)}`;
        }
        setLocalisation(texte);
        // Persiste la localisation pour l'afficher dans Informations personnelles
        mettreAJourProfil({ localisation: texte }).catch(() => {});
      } catch { setLocalisation('Localisation indisponible'); }
    })();
  }, []);

  if (chargement) return <SkeletonProfil topPad={insets.top} />;

  const initiales = utilisateur ? `${utilisateur.prenom[0]}${utilisateur.nom[0]}`.toUpperCase() : 'ML';
  const soldeTotal = comptes.reduce((sum, c) => sum + c.solde, 0);
  // La qualité vient du serveur, qui seul connaît les parts sociales acquises.
  const estMembre = utilisateur?.qualite === 'membre';
  const agenceRattachement = utilisateur?.agenceCode
    ? agenceParCode(utilisateur.agenceCode)
    : undefined;
  const dateInscription = utilisateur?.createdAt
    ? new Date(utilisateur.createdAt).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '';

  async function changerAvatar() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', "Autorisez l'accès à vos photos pour changer votre avatar.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    if (res.canceled || !res.assets[0]) return;

    // Affichage immédiat depuis le fichier local le temps de l'envoi : sans
    // ça, l'utilisateur voit son ancien avatar pendant tout l'upload.
    await mettreAJourProfil({ avatar: res.assets[0].uri });

    const envoi = await authApi.deposerPhotoProfil(res.assets[0].uri);
    if (!envoi.succes) {
      Alert.alert('Échec de l\'envoi', "Votre photo n'a pas pu être envoyée au serveur : " + envoi.erreur);
      return;
    }
    // Remplace l'aperçu local par l'URL serveur : c'est elle que verront le
    // desktop et les autres appareils, l'URI locale ne leur étant pas accessible.
    const base = await urlGateway();
    await mettreAJourProfil({ avatar: `${base}/auth/photo/${utilisateur?.id}?t=${Date.now()}` });
  }

  function partagerParrainage() {
    Share.share({
      message: `Rejoins-moi sur MyMOFI ! Une app bancaire simple et sécurisée.`,
    });
  }

  function gererDeconnexion() {
    Alert.alert(t('profil.deconnexion'), t('profil.deconnexion_confirm'), [
      { text: t('commun.annuler'), style: 'cancel' },
      { text: t('profil.deconnexion'), style: 'destructive', onPress: deconnecter },
    ]);
  }

  return (
    <View style={[s.conteneur, { paddingTop: insets.top }]}>
      {/* Barre haute */}
      <View style={s.topbar}>
        <ActionsEnTete couleur={C.texteSecondaire} />
        <TouchableOpacity style={s.gearBtn} onPress={() => router.push('/parametres')}>
          <Ionicons name="settings-outline" size={20} color={C.texteSecondaire} />
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>

        {/* Avatar & identité */}
        <View style={s.avatarSection}>
          <View style={s.avatarWrap}>
            {utilisateur?.avatar ? (
              <Image source={{ uri: utilisateur.avatar }} style={s.avatarImg} />
            ) : (
              <View style={s.avatar}>
                <Text style={s.avatarTxt}>{initiales}</Text>
              </View>
            )}
            <View style={s.badgeVerifie}>
              <Ionicons name="checkmark" size={12} color="#fff" />
            </View>
            <TouchableOpacity style={s.btnCamera} onPress={changerAvatar}>
              <Ionicons name="camera" size={14} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={s.nom}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
          {!!dateInscription && <Text style={s.clientDepuis}>{t('profil.client_depuis', { date: dateInscription })}</Text>}

          <View style={s.locRow}>
            <Ionicons name="location-outline" size={13} color={C.texteFaible} />
            <Text style={s.locTxt}>{localisation}</Text>
          </View>

          {/* Agence de rattachement et qualité : les deux informations qu'un
              sociétaire cherche en premier, et qu'il devait jusqu'ici aller
              chercher dans un sous-écran. */}
          <View style={s.pillRangee}>
            <View style={s.pillVerifie}>
              <Ionicons name="shield-checkmark" size={12} color={C.primaire} />
              <Text style={s.pillVerifieTxt}>{t('profil.compte_verifie')}</Text>
            </View>

            <View style={[s.pillQualite, estMembre && s.pillMembre]}>
              <Ionicons
                name={estMembre ? 'ribbon' : 'person-outline'}
                size={12}
                color={estMembre ? '#a16207' : C.texteFaible}
              />
              <Text style={[s.pillQualiteTxt, estMembre && s.pillMembreTxt]}>
                {estMembre ? 'Membre' : 'Usager'}
              </Text>
            </View>
          </View>

          {!!agenceRattachement && (
            <TouchableOpacity
              style={s.agenceRattach}
              onPress={() => setModalAgencesVisible(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="business-outline" size={13} color={C.primaire} />
              <Text style={s.agenceRattachTxt}>{agenceRattachement.nom}</Text>
              <Ionicons name="chevron-forward" size={13} color={C.texteFaible} />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={s.btnModifier} onPress={() => router.push('/modifier-profil')} activeOpacity={0.85}>
            <Ionicons name="create-outline" size={17} color={C.primaire} />
            <Text style={s.btnModifierTxt}>{t('profil.modifier')}</Text>
          </TouchableOpacity>
        </View>

        {/* Solde total */}
        <View style={s.soldeCard}>
          <View style={{ flex: 1 }}>
            <View style={s.soldeLabelRow}>
              <Text style={s.soldeLabel}>{t('profil.solde_total')}</Text>
              <TouchableOpacity onPress={() => setSoldeVisible(v => !v)}>
                <Ionicons name={soldeVisible ? 'eye-outline' : 'eye-off-outline'} size={15} color={C.texteFaible} />
              </TouchableOpacity>
            </View>
            <Text style={s.soldeMontant}>
              {soldeVisible ? `${formaterSolde(soldeTotal)} XAF` : '••• ••• XAF'}
            </Text>
            {comptes.length > 0 && (
              <View style={s.badgeHausse}>
                <Ionicons name="trending-up-outline" size={11} color={C.primaire} />
                <Text style={s.badgeHausseTxt}>+4,2% {t('profil.ce_mois')}</Text>
              </View>
            )}
          </View>
          <Ionicons name="stats-chart-outline" size={36} color={C.bordure} />
        </View>

        {/* Mes comptes */}
        <View style={s.sectionEntete}>
          <Text style={s.sectionTitre}>{t('profil.mes_comptes')}</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/comptes')}>
            <Text style={s.voirTout}>{t('commun.voir_tout')}</Text>
          </TouchableOpacity>
        </View>

        {comptes.length === 0 ? (
          <TouchableOpacity style={s.comptesVide} onPress={() => router.push('/ouverture-compte')} activeOpacity={0.8}>
            <Ionicons name="add-circle-outline" size={22} color={C.primaire} />
            <Text style={s.comptesVideTxt}>{t('profil.ouvrir_premier')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.comptesListe}>
            {comptes.slice(0, 3).map(c => (
              <TouchableOpacity
                key={c.id}
                style={s.compteLigne}
                activeOpacity={0.8}
                onPress={() => router.push({ pathname: '/detail-compte', params: { id: c.id } })}
              >
                <View style={s.compteIconeBox}>
                  <Ionicons name={iconeCompte(c.type) as any} size={17} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.compteType}>{c.type}</Text>
                  <Text style={s.compteNumero}>•••• {c.numero.replace(/\D/g, '').slice(-4)}</Text>
                </View>
                <Text style={s.compteSolde}>
                  {soldeVisible ? `${formaterSolde(c.solde)} XAF` : '••• XAF'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Bannière parrainage */}
        <View style={s.banniereParrainage}>
          <View style={{ flex: 1 }}>
            <Text style={s.banniereTitre}>{t('profil.inviter_titre')}</Text>
            <Text style={s.banniereDesc}>{t('profil.inviter_desc')}</Text>
          </View>
          <TouchableOpacity style={s.btnInviter} onPress={partagerParrainage}>
            <Text style={s.btnInviterTxt}>{t('profil.inviter')}</Text>
          </TouchableOpacity>
        </View>

        {/* Carte Nos Agences */}
        <TouchableOpacity style={s.agencesCard} onPress={() => setModalAgencesVisible(true)} activeOpacity={0.85}>
          <View style={s.agencesIconeBox}>
            <Ionicons name="location" size={26} color={C.primaire} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.agencesTitre}>{t('profil.nos_agences')}</Text>
            <Text style={s.agencesSous}>{t('profil.agences_dispo', { n: AGENCES_OUVERTES.length })}</Text>
          </View>
          <View style={s.agencesBadge}>
            <Ionicons name="chevron-forward" size={16} color={C.primaire} />
          </View>
        </TouchableOpacity>

        {/* Déconnexion */}
        <TouchableOpacity style={s.btnDeconnexion} onPress={gererDeconnexion}>
          <Text style={s.btnDeconnexionTxt}>{t('profil.deconnexion')}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Nos agences */}
      <Modal visible={modalAgencesVisible} transparent animationType="slide" onRequestClose={() => setModalAgencesVisible(false)}>
        <View style={s.mFond}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setModalAgencesVisible(false)} />
          <View style={s.mCarte}>
            <View style={s.mEntete}>
              <Text style={s.mTitre}>{t('profil.nos_agences')}</Text>
              <TouchableOpacity onPress={() => setModalAgencesVisible(false)}>
                <Ionicons name="close-outline" size={24} color={C.texteSecondaire} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {AGENCES.map(agence => {
                const bientot = agence.statut === 'en_ouverture';
                return (
                  <TouchableOpacity
                    key={agence.code}
                    style={s.mAgenceItem}
                    disabled={bientot}
                    onPress={() => Linking.openURL(`tel:${agence.telephone.replace(/\s/g, '')}`)}
                  >
                    <View style={s.mAgenceIcone}>
                      <Ionicons
                        name={agence.type === 'siege' ? 'business-outline' : 'location-outline'}
                        size={19}
                        color={bientot ? C.texteFaible : C.primaire}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={s.mAgenceLigne}>
                        <Text style={[s.mAgenceNom, bientot && { color: C.texteFaible }]}>{agence.nom}</Text>
                        {agence.type === 'siege' && (
                          <View style={s.mBadgeSiege}>
                            <Text style={s.mBadgeSiegeTxt}>{t('profil.siege')}</Text>
                          </View>
                        )}
                        {bientot && (
                          <View style={s.mBadgeBientot}>
                            <Text style={s.mBadgeBientotTxt}>{t('profil.bientot')}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={s.mAgenceTel}>
                        {agence.lieu ? `${agence.lieu}, ${agence.ville}` : agence.ville}
                      </Text>
                      {/* Douala et Penka-Michel ont deux lignes : n'en montrer
                          qu'une laisserait un client devant un numéro occupé
                          sans savoir qu'il en existe un second. */}
                      <View style={s.mAgenceTels}>
                        <Text style={s.mAgenceTel}>{agence.telephone}</Text>
                        {!!agence.telephoneSecondaire && (
                          <>
                            <Text style={s.mAgenceTelSep}>·</Text>
                            <Text
                              style={s.mAgenceTelSecond}
                              onPress={() => Linking.openURL(
                                `tel:${agence.telephoneSecondaire!.replace(/\s/g, '')}`,
                              )}
                            >
                              {agence.telephoneSecondaire}
                            </Text>
                          </>
                        )}
                      </View>
                    </View>
                    {!bientot && <Ionicons name="call-outline" size={18} color={C.primaire} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.fond },
    topbar: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 16, paddingVertical: 8,
    },
    gearBtn: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    scroll: { flex: 1 },
    scrollContenu: { padding: 16, paddingBottom: 110 },

    avatarSection: { alignItems: 'center', marginBottom: 20 },
    avatarWrap: { position: 'relative', marginBottom: 14 },
    avatar: {
      width: 96, height: 96, borderRadius: 48,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center',
    },
    avatarImg: { width: 96, height: 96, borderRadius: 48 },
    avatarTxt: { color: '#fff', fontSize: 32, fontWeight: '800' },
    badgeVerifie: {
      position: 'absolute', bottom: 2, left: 0,
      width: 22, height: 22, borderRadius: 11,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center',
      borderWidth: 2, borderColor: C.fond,
    },
    btnCamera: {
      position: 'absolute', bottom: 2, right: 0,
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: '#333', justifyContent: 'center', alignItems: 'center',
      borderWidth: 2, borderColor: C.fond,
    },
    nom: { fontSize: 19, fontWeight: '800', color: C.texte, marginBottom: 4 },
    clientDepuis: { fontSize: 12, color: C.texteFaible, marginBottom: 8 },
    locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
    locTxt: { fontSize: 12, color: C.texteFaible },
    pillRangee: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
    pillVerifie: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: C.primaire + '22', borderRadius: 20,
      paddingHorizontal: 12, paddingVertical: 5,
    },
    pillVerifieTxt: { fontSize: 11, fontWeight: '700', color: C.primaire },
    // Usager : neutre. Membre : l'or de la part sociale complétée.
    pillQualite: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: C.surface2, borderRadius: 20,
      borderWidth: 1, borderColor: C.bordure,
      paddingHorizontal: 12, paddingVertical: 5,
    },
    pillQualiteTxt: { fontSize: 11, fontWeight: '700', color: C.texteFaible },
    pillMembre: { backgroundColor: '#fef9c3', borderColor: '#fde047' },
    pillMembreTxt: { color: '#a16207' },
    agenceRattach: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: C.surface2, borderRadius: 20,
      borderWidth: 1, borderColor: C.bordure,
      paddingHorizontal: 12, paddingVertical: 6, marginBottom: 14,
    },
    agenceRattachTxt: { fontSize: 12, fontWeight: '700', color: C.texte },
    btnModifier: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      borderWidth: 1.5, borderColor: C.primaire,
      borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8,
    },
    btnModifierTxt: { fontSize: 13, fontWeight: '700', color: C.primaire },

    soldeCard: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 18, padding: 18, marginBottom: 24,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    soldeLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    soldeLabel: { fontSize: 12, color: C.texteFaible },
    soldeMontant: { fontSize: 24, fontWeight: '900', color: C.texte, marginBottom: 8 },
    badgeHausse: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: C.primaire + '22', borderRadius: 10,
      paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start',
    },
    badgeHausseTxt: { fontSize: 10, fontWeight: '700', color: C.primaire },

    sectionEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    sectionTitre: { fontSize: 14, fontWeight: '800', color: C.texte },
    voirTout: { fontSize: 12, fontWeight: '700', color: C.primaire },
    comptesListe: { gap: 10, marginBottom: 24 },
    compteLigne: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.surface, borderRadius: 14, padding: 13,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
    },
    compteIconeBox: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center',
    },
    compteType: { fontSize: 13, fontWeight: '700', color: C.texte, marginBottom: 2 },
    compteNumero: { fontSize: 11, color: C.texteFaible },
    compteSolde: { fontSize: 13, fontWeight: '800', color: C.texte },
    comptesVide: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: C.surface, borderRadius: 14, paddingVertical: 16, marginBottom: 24,
      borderWidth: 1.5, borderColor: C.primaire, borderStyle: 'dashed',
    },
    comptesVideTxt: { fontSize: 13, fontWeight: '700', color: C.primaire },

    banniereParrainage: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: C.primaire, borderRadius: 18, padding: 18, marginBottom: 16,
    },
    banniereTitre: { fontSize: 14, fontWeight: '800', color: '#fff', marginBottom: 3 },
    banniereDesc: { fontSize: 11, color: 'rgba(255,255,255,0.85)', lineHeight: 15 },
    btnInviter: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
    btnInviterTxt: { fontSize: 12, fontWeight: '800', color: C.primaire },

    agencesCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: C.surface, borderRadius: 18, padding: 18, marginBottom: 20,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
      borderWidth: 1, borderColor: C.bordure,
    },
    agencesIconeBox: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center',
    },
    agencesTitre: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 3 },
    agencesSous: { fontSize: 12, color: C.texteFaible },
    agencesBadge: {
      width: 32, height: 32, borderRadius: 16,
      backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center',
    },

    btnDeconnexion: {
      backgroundColor: C.primaire, borderRadius: 14,
      paddingVertical: 15, alignItems: 'center',
    },
    btnDeconnexionTxt: { color: '#fff', fontSize: 14, fontWeight: '800' },

    mFond: { flex: 1, backgroundColor: C.overlay, justifyContent: 'flex-end' },
    mCarte: {
      backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
      padding: 24, paddingBottom: 40,
    },
    mEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    mTitre: { fontSize: 17, fontWeight: '700', color: C.texte },
    mAgenceItem: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    mAgenceIcone: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center',
    },
    mAgenceNom: { fontSize: 14, fontWeight: '700', color: C.texte },
    mAgenceTel: { fontSize: 12, color: C.texteFaible, marginTop: 2 },
    mAgenceTels: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    mAgenceTelSep: { fontSize: 12, color: C.texteFaible, marginTop: 2 },
    mAgenceTelSecond: { fontSize: 12, color: C.primaire, fontWeight: '600', marginTop: 2 },
    mAgenceLigne: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    mBadgeSiege: {
      backgroundColor: C.primaire, borderRadius: 6,
      paddingHorizontal: 6, paddingVertical: 2,
    },
    mBadgeSiegeTxt: { fontSize: 9, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.3 },
    mBadgeBientot: {
      backgroundColor: C.accent + '22', borderRadius: 6,
      paddingHorizontal: 6, paddingVertical: 2,
    },
    mBadgeBientotTxt: { fontSize: 9, fontWeight: '800', color: C.accent, letterSpacing: 0.3 },
  });
}
