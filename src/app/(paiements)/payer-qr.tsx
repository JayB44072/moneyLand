import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Animated, Platform, KeyboardAvoidingView,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useLangue } from '../../contexts/LangueContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import { obtenirComptes, effectuerTransfertCompte } from '../../services/serviceComptes';
import { rechercherMembreMoneyland } from '../../services/serviceMembresMoneyland';
import { verifierPIN, pinDefini, stockerPIN, authentifierBiometrie } from '../../services/serviceSecurite';
import { useAuth } from '../../contexts/AuthContext';
import type { Compte } from '../../types';

interface PayloadQR {
  app: string;
  v: number;
  prenom: string;
  nom: string;
  telephone: string;
  montant?: number;
  description?: string;
  ref: string;
}

function formaterMontant(v: string): string {
  const n = v.replace(/\D/g, '');
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formaterTelephone(v: string): string {
  const c = v.replace(/\D/g, '').slice(0, 9);
  if (c.length <= 1) return c;
  if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
  if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
  if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

type Etape = 'scan' | 'confirmation' | 'pin' | 'succes';

export default function EcranPayerQR() {
  const router = useRouter();
  const { utilisateur, biometrieActivee } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();

  const [etape, setEtape] = useState<Etape>('scan');
  const [scanBloque, setScanBloque] = useState(false);
  const [destinataire, setDestinataire] = useState<PayloadQR | null>(null);

  const [comptes, setComptes] = useState<Compte[]>([]);
  const [compteId, setCompteId] = useState('');
  const [montant, setMontant] = useState('');
  const [pin, setPin] = useState('');
  const [chargement, setChargement] = useState(false);
  const [reference, setReference] = useState('');
  const [aPIN, setAPIN] = useState(true);
  const checkAnim = useRef(new Animated.Value(0)).current;
  const { C } = useTheme();
  const { t } = useLangue();
  const s = React.useMemo(() => creerStyles(C), [C]);

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(c[0].id);
    });
    pinDefini().then(setAPIN);
  }, []);

  function gererScan({ data }: { data: string }) {
    if (scanBloque) return;
    setScanBloque(true);

    let payload: PayloadQR;
    try {
      payload = JSON.parse(data);
    } catch {
      Alert.alert('QR code invalide', "Ce code n'est pas reconnu par MyMOFI.", [
        { text: 'Réessayer', onPress: () => setScanBloque(false) },
      ]);
      return;
    }

    if (payload.app !== 'moneyland' || !payload.telephone) {
      Alert.alert('QR code invalide', "Ce code n'est pas un code de paiement MyMOFI.", [
        { text: 'Réessayer', onPress: () => setScanBloque(false) },
      ]);
      return;
    }

    const monTel = utilisateur?.telephone.replace(/\D/g, '') || '';
    if (payload.telephone === monTel) {
      Alert.alert('Action impossible', 'Vous ne pouvez pas vous payer vous-même.', [
        { text: 'Réessayer', onPress: () => setScanBloque(false) },
      ]);
      return;
    }

    setDestinataire(payload);
    setMontant(payload.montant ? formaterMontant(String(payload.montant)) : '');
    setEtape('confirmation');
  }

  function retourScan() {
    setEtape('scan');
    setScanBloque(false);
    setDestinataire(null);
    setMontant('');
    setPin('');
  }

  const montantNum = parseInt(montant.replace(/\s/g, ''), 10) || 0;
  const montantFixe = !!destinataire?.montant;
  const compteActif = comptes.find(c => c.id === compteId);

  function validerConfirmation() {
    if (!montantNum || montantNum <= 0) {
      Alert.alert('Montant requis', 'Veuillez saisir un montant valide.');
      return;
    }
    if (montantNum < 100) {
      Alert.alert('Montant minimum', 'Le montant minimum est de 100 FCFA.');
      return;
    }
    if (!compteId) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte depuis l'accueil.");
      return;
    }
    if (compteActif && montantNum > compteActif.solde) {
      Alert.alert('Solde insuffisant', `Votre solde est de ${compteActif.solde.toLocaleString('fr-FR')} FCFA.`);
      return;
    }
    passerConfirmation();
  }

  async function passerConfirmation() {
    if (biometrieActivee) {
      setChargement(true);
      const ok = await authentifierBiometrie().catch(() => false);
      setChargement(false);
      if (ok) { executerPaiement(); return; }
      Alert.alert('Authentification échouée', 'Réessayez ou utilisez votre code PIN.');
    }
    setEtape('pin');
  }

  async function confirmerAvecPIN() {
    if (pin.length !== 4) return;
    setChargement(true);
    try {
      const hasPIN = await pinDefini();
      if (hasPIN) {
        const ok = await verifierPIN(pin);
        if (!ok) {
          Alert.alert('PIN incorrect', 'Code PIN invalide. Veuillez réessayer.');
          setChargement(false);
          return;
        }
      } else {
        // Aucun PIN encore défini : on le crée maintenant
        await stockerPIN(pin);
        setAPIN(true);
      }
      await executerPaiement();
    } finally {
      setChargement(false);
    }
  }

  async function executerPaiement() {
    if (!destinataire) return;
    setChargement(true);
    try {
      // Le QR ne porte que le téléphone du destinataire : son compte à
      // créditer se résout ici, au moment de payer.
      const trouve = await rechercherMembreMoneyland(destinataire.telephone);
      if (trouve.statut !== 'trouve' || !trouve.membre?.compteActifId) {
        throw new Error("Ce destinataire n'a pas de compte actif pour recevoir ce paiement.");
      }
      const res = await effectuerTransfertCompte({
        compteId,
        compteDestinationId: trouve.membre.compteActifId,
        destinataire: formaterTelephone(destinataire.telephone),
        montant: montantNum,
        frais: 0,
        motif: destinataire.description || `Paiement QR — ${destinataire.prenom} ${destinataire.nom}`,
      });
      setReference(res.reference);
      setEtape('succes');
      Animated.spring(checkAnim, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }).start();
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Le paiement a échoué. Réessayez.');
    } finally {
      setChargement(false);
    }
  }

  /* ── Écran permission caméra ── */
  if (etape === 'scan' && !permission?.granted) {
    return (
      <View style={s.conteneur}>
        <LinearGradient colors={DegradeVert} style={s.entete}>
          <View style={s.enteteRangee}>
            <TouchableOpacity style={s.retour} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
            <Text style={s.enteteTitre}>{t('qr.payer')}</Text>
            <View style={{ width: 38 }} />
          </View>
        </LinearGradient>
        <View style={s.permissionBox}>
          <View style={s.permissionIcone}>
            <Ionicons name="camera-outline" size={40} color={C.primaire} />
          </View>
          <Text style={s.permissionTitre}>{t('qr.permission_titre')}</Text>
          <Text style={s.permissionDesc}>{t('qr.permission_desc')}</Text>
          <BoutonPrincipal titre={t('qr.autoriser')} onPress={requestPermission} style={{ marginTop: 20, width: '100%' }} />
          <TouchableOpacity onPress={() => router.push('/mon-qr-code')} style={{ marginTop: 16 }}>
            <Text style={s.lienMonCode}>{t('qr.lien_mon_code')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  /* ── Écran scan ── */
  if (etape === 'scan') {
    return (
      <View style={s.scanConteneur}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanBloque ? undefined : gererScan}
        />

        <View style={s.scanEnteteOverlay}>
          <TouchableOpacity style={s.scanRetour} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.scanTitre}>{t('qr.scanner_titre')}</Text>
          <View style={{ width: 38 }} />
        </View>

        <View style={s.scanCadre}>
          <View style={[s.coin, s.coinTL]} />
          <View style={[s.coin, s.coinTR]} />
          <View style={[s.coin, s.coinBL]} />
          <View style={[s.coin, s.coinBR]} />
        </View>

        <View style={s.scanBas}>
          <Text style={s.scanHint}>{t('qr.scan_hint')}</Text>
          <TouchableOpacity style={s.btnMonCode} onPress={() => router.push('/mon-qr-code')}>
            <Ionicons name="qr-code-outline" size={18} color="#fff" />
            <Text style={s.btnMonCodeTxt}>{t('qr.afficher_mon_code')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  /* ── Confirmation / PIN / Succès ── */
  return (
    <View style={s.conteneur}>
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC} />
        <View style={s.enteteRangee}>
          <TouchableOpacity style={s.retour} onPress={etape === 'confirmation' ? retourScan : () => setEtape('confirmation')}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.enteteTitre}>
            {etape === 'confirmation' ? t('qr.confirmer_paiement') : etape === 'pin' ? t('transfert.pin_titre') : t('qr.paiement_reussi')}
          </Text>
          <View style={{ width: 38 }} />
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* ── CONFIRMATION ── */}
          {etape === 'confirmation' && destinataire && (
            <View>
              <View style={s.destCard}>
                <View style={s.destAvatar}>
                  <Text style={s.destAvatarTxt}>{destinataire.prenom.charAt(0)}{destinataire.nom.charAt(0)}</Text>
                </View>
                <Text style={s.destNom}>{destinataire.prenom} {destinataire.nom}</Text>
                <Text style={s.destTel}>{formaterTelephone(destinataire.telephone)}</Text>
                {destinataire.description && (
                  <View style={s.destDescBox}>
                    <Ionicons name="document-text-outline" size={13} color="#888" />
                    <Text style={s.destDescTxt}>{destinataire.description}</Text>
                  </View>
                )}
              </View>

              <View style={s.gratuitBox}>
                <Ionicons name="flash-outline" size={14} color={C.primaire} />
                <Text style={s.gratuitTxt}>{t('qr.gratuit')}</Text>
              </View>

              <Text style={s.titreSec}>{t('transfert.compte_debiter')}</Text>
              {comptes.length === 0 ? (
                <View style={s.avertissement}>
                  <Ionicons name="alert-circle-outline" size={18} color="#E65100" />
                  <Text style={s.avertissementTexte}>{t('transfert.aucun_compte')}</Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
                  {comptes.map(c => (
                    <TouchableOpacity
                      key={c.id}
                      style={[s.compteCard, compteId === c.id && s.compteCardActif]}
                      onPress={() => setCompteId(c.id)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="card-outline" size={20} color={compteId === c.id ? '#fff' : C.primaire} />
                      <Text style={[s.compteCardType, compteId === c.id && { color: '#fff' }]}>{c.type}</Text>
                      <Text style={[s.compteCardSolde, compteId === c.id && { color: 'rgba(255,255,255,0.85)' }]}>
                        {c.solde.toLocaleString('fr-FR')} FCFA
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              <Text style={s.titreSec}>{t('transfert.montant')}</Text>
              {montantFixe ? (
                <View style={s.montantFixeBox}>
                  <Text style={s.montantFixeLabel}>{t('qr.montant_demande_label')}</Text>
                  <Text style={s.montantFixeVal}>{montantNum.toLocaleString('fr-FR')} FCFA</Text>
                </View>
              ) : (
                <>
                  <ChampSaisie
                    label={t('qr.montant_payer')}
                    icone="cash-outline"
                    value={montant}
                    onChangeText={v => setMontant(formaterMontant(v))}
                    keyboardType="numeric"
                    placeholder="Ex : 5 000"
                  />
                  <View style={s.raccourcis}>
                    {[1000, 2000, 5000, 10000].map(m => (
                      <TouchableOpacity key={m} style={s.raccourciBtn} onPress={() => setMontant(formaterMontant(String(m)))}>
                        <Text style={s.raccourciTexte}>{`${m / 1000}k`}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              <BoutonPrincipal
                titre={biometrieActivee ? t('qr.confirmer_bio') : t('commun.continuer')}
                onPress={validerConfirmation}
                chargement={chargement}
                desactive={!montantNum || comptes.length === 0}
                style={{ marginTop: 12 }}
              />
            </View>
          )}

          {/* ── PIN ── */}
          {etape === 'pin' && (
            <View style={s.pinConteneur}>
              <View style={s.pinIconeWrap}>
                <Ionicons name="lock-closed" size={32} color={C.primaire} />
              </View>
              <Text style={s.pinTitre}>{aPIN ? t('transfert.pin_titre') : t('transfert.pin_definir')}</Text>
              <Text style={s.pinSous}>
                {aPIN
                  ? <>Saisissez votre code PIN à 4 chiffres pour valider le paiement de{' '}
                      <Text style={{ fontWeight: '800', color: C.texte }}>{montantNum.toLocaleString('fr-FR')} FCFA</Text></>
                  : t('transfert.pin_definir_sous')}
              </Text>
              <View style={{ width: '100%' }}>
                <ChampSaisie
                  label={aPIN ? t('transfert.pin_titre') : t('transfert.nouveau_pin')}
                  icone="keypad-outline"
                  value={pin}
                  onChangeText={v => setPin(v.replace(/\D/g, '').slice(0, 4))}
                  keyboardType="numeric"
                  maxLength={4}
                  autoFocus
                />
                <BoutonPrincipal
                  titre={aPIN ? t('qr.valider_paiement') : t('transfert.definir_valider')}
                  onPress={confirmerAvecPIN}
                  chargement={chargement}
                  desactive={pin.length !== 4}
                  style={{ marginTop: 8 }}
                />
              </View>
            </View>
          )}

          {/* ── SUCCÈS ── */}
          {etape === 'succes' && destinataire && (
            <View style={s.succesConteneur}>
              <Animated.View style={[s.succesCheck, { transform: [{ scale: checkAnim }] }]}>
                <LinearGradient colors={DegradeVert} style={s.succesCheckGrad}>
                  <Ionicons name="checkmark" size={48} color="#fff" />
                </LinearGradient>
              </Animated.View>
              <Text style={s.succesTitre}>{t('qr.effectue')}</Text>
              <Text style={s.succesDesc}>
                {montantNum.toLocaleString('fr-FR')} {t('qr.envoyes_a')}{'\n'}{destinataire.prenom} {destinataire.nom}
              </Text>
              <View style={s.succesRef}>
                <Text style={s.succesRefLabel}>{t('transfert.reference')}</Text>
                <Text style={s.succesRefVal}>{reference}</Text>
              </View>
              <BoutonPrincipal titre={t('transfert.terminer')} onPress={() => router.back()} style={{ marginTop: 24, width: '100%' }} />
              <TouchableOpacity onPress={retourScan} style={{ marginTop: 14 }}>
                <Text style={s.lienNouveauPaiement}>{t('qr.autre_paiement')}</Text>
              </TouchableOpacity>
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

  /* Permission */
  permissionBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  permissionIcone: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  permissionTitre: { fontSize: 18, fontWeight: '800', color: C.texte, marginBottom: 10, textAlign: 'center' },
  permissionDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20 },
  lienMonCode: { fontSize: 13, fontWeight: '700', color: C.primaire },

  /* Scanner plein écran */
  scanConteneur: { flex: 1, backgroundColor: '#000' },
  scanEnteteOverlay: {
    position: 'absolute', top: Platform.OS === 'ios' ? 56 : 40, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, zIndex: 10,
  },
  scanRetour: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  scanTitre: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 16, fontWeight: '700' },
  scanCadre: {
    position: 'absolute', top: '32%', left: '15%', right: '15%', aspectRatio: 1,
  },
  coin: { position: 'absolute', width: 32, height: 32, borderColor: '#fff', borderWidth: 3 },
  coinTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 8 },
  coinTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 8 },
  coinBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 8 },
  coinBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 8 },
  scanBas: { position: 'absolute', bottom: 50, left: 0, right: 0, alignItems: 'center', gap: 16, paddingHorizontal: 30 },
  scanHint: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '500', textAlign: 'center' },
  btnMonCode: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 24,
    paddingHorizontal: 20, paddingVertical: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  btnMonCodeTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Corps */
  scrollContenu: { padding: 20, paddingBottom: 60 },
  titreSec: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },

  /* Carte destinataire */
  destCard: {
    backgroundColor: C.surface, borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  destAvatar: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: C.primaire,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  destAvatarTxt: { color: '#fff', fontSize: 22, fontWeight: '800' },
  destNom: { fontSize: 17, fontWeight: '800', color: C.texte, marginBottom: 4 },
  destTel: { fontSize: 13, color: C.texteFaible },
  destDescBox: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, backgroundColor: C.surface2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  destDescTxt: { fontSize: 12, color: C.texteSecondaire },

  gratuitBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.primaire + '18', borderRadius: 12, padding: 12, marginBottom: 20,
  },
  gratuitTxt: { fontSize: 12, color: C.primaire, fontWeight: '600', flex: 1 },

  /* Comptes */
  compteCard: {
    backgroundColor: C.surface, borderRadius: 14, padding: 14, marginRight: 10, minWidth: 140,
    borderWidth: 2, borderColor: 'transparent', gap: 4,
  },
  compteCardActif: { backgroundColor: C.primaire, borderColor: C.primaire },
  compteCardType: { fontSize: 12, fontWeight: '700', color: C.texte, marginTop: 4 },
  compteCardSolde: { fontSize: 11, color: C.texteFaible },

  /* Montant fixe */
  montantFixeBox: {
    backgroundColor: C.surface, borderRadius: 14, padding: 18, alignItems: 'center', marginBottom: 20,
    borderWidth: 1.5, borderColor: C.bordure,
  },
  montantFixeLabel: { fontSize: 12, color: C.texteFaible, marginBottom: 6 },
  montantFixeVal: { fontSize: 28, fontWeight: '900', color: C.primaire },

  raccourcis: { flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 16 },
  raccourciBtn: { flex: 1, paddingVertical: 9, backgroundColor: C.surface, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: C.bordure },
  raccourciTexte: { fontSize: 13, fontWeight: '700', color: C.primaire },

  avertissement: { flexDirection: 'row', gap: 10, backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginBottom: 20 },
  avertissementTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },

  /* PIN */
  pinConteneur: { alignItems: 'center', paddingTop: 20 },
  pinIconeWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.primaire + '22', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  pinTitre: { fontSize: 22, fontWeight: '800', color: C.texte, marginBottom: 8 },
  pinSous: { fontSize: 13, color: C.texteFaible, textAlign: 'center', marginBottom: 28, lineHeight: 20 },

  /* Succès */
  succesConteneur: { alignItems: 'center', paddingTop: 30 },
  succesCheck: { marginBottom: 24 },
  succesCheckGrad: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  succesTitre: { fontSize: 24, fontWeight: '800', color: C.texte, marginBottom: 10 },
  succesDesc: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  succesRef: { backgroundColor: C.primaire + '18', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, alignItems: 'center' },
  succesRefLabel: { fontSize: 11, color: C.texteFaible, fontWeight: '600', marginBottom: 4 },
  succesRefVal: { fontSize: 14, fontWeight: '800', color: C.primaire },
  lienNouveauPaiement: { fontSize: 13, fontWeight: '700', color: C.primaire },
 });
}
