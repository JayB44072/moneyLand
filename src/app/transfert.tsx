import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Animated, Platform, KeyboardAvoidingView, Linking, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Couleurs, DegradeVert } from '../constants/couleurs';
import ChampSaisie from '../components/ChampSaisie';
import BoutonPrincipal from '../components/BoutonPrincipal';
import { obtenirComptes, mettreAJourSolde } from '../services/serviceComptes';
import { verifierPIN, pinDefini } from '../services/serviceSecurite';
import { useAuth } from '../contexts/AuthContext';
import type { Compte, Transaction } from '../types';

/* ── Frais ─────────────────────────────────────────────────── */
const FRAIS_INTERNE  = 0.005; // 0.5% si destinataire sur Moneyland
const FRAIS_EXTERNE  = 0.03;  // 3%   si destinataire hors Moneyland
const FRAIS_MIN_INT  = 100;
const FRAIS_MIN_EXT  = 500;
const FRAIS_MAX_INT  = 1000;

function calculerFrais(montant: number, interne: boolean): number {
  if (interne) {
    return Math.min(Math.max(Math.round(montant * FRAIS_INTERNE), FRAIS_MIN_INT), FRAIS_MAX_INT);
  }
  return Math.max(Math.round(montant * FRAIS_EXTERNE), FRAIS_MIN_EXT);
}

/* ── Simulation recherche destinataire ─────────────────────── */
async function rechercherDestinataire(telephone: string, monPropre: string): Promise<{
  trouve: boolean; nom?: string;
}> {
  await new Promise(r => setTimeout(r, 1200));
  if (telephone === monPropre) return { trouve: false };
  // Simulation : numéro pair → membre Moneyland, impair → externe
  const dernier = parseInt(telephone.replace(/\D/g, '').slice(-1), 10);
  if (dernier % 2 === 0) {
    return { trouve: true, nom: 'Client Moneyland' };
  }
  return { trouve: false };
}

function formaterTelephone(v: string): string {
  const c = v.replace(/\D/g, '').slice(0, 9);
  if (c.length <= 1) return c;
  if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
  if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
  if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

function formaterMontant(v: string): string {
  const n = v.replace(/\D/g, '');
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

const MOTIFS_RAPIDES = ['Remboursement', 'Loyer', 'Aide familiale', 'Achat', 'Autre'];

type Etape = 'saisie' | 'recapitulatif' | 'pin' | 'succes';
type StatutDestinataire = 'idle' | 'recherche' | 'interne' | 'externe' | 'moi';

/* ── Écran principal ───────────────────────────────────────── */
export default function EcranTransfert() {
  const router = useRouter();
  const { compteId: paramCompteId } = useLocalSearchParams<{ compteId?: string }>();
  const { utilisateur } = useAuth();

  const [etape, setEtape]               = useState<Etape>('saisie');
  const [comptes, setComptes]           = useState<Compte[]>([]);
  const [compteId, setCompteId]         = useState('');
  const [telephone, setTelephone]       = useState('');
  const [statutDest, setStatutDest]     = useState<StatutDestinataire>('idle');
  const [nomDest, setNomDest]           = useState('');
  const [montant, setMontant]           = useState('');
  const [motif, setMotif]               = useState('');
  const [pin, setPin]                   = useState('');
  const [chargement, setChargement]     = useState(false);
  const [reference, setReference]       = useState('');
  const checkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    obtenirComptes().then(c => {
      setComptes(c);
      if (c.length > 0) setCompteId(paramCompteId && c.some(x => x.id === paramCompteId) ? paramCompteId : c[0].id);
    });
  }, [paramCompteId]);

  // Recherche automatique dès 9 chiffres saisis
  useEffect(() => {
    const chiffres = telephone.replace(/\D/g, '');
    if (chiffres.length < 9) {
      setStatutDest('idle');
      setNomDest('');
      return;
    }
    const monTel = utilisateur?.telephone?.replace(/\D/g, '') ?? '';
    if (chiffres === monTel) {
      setStatutDest('moi');
      return;
    }
    setStatutDest('recherche');
    rechercherDestinataire(chiffres, monTel).then(res => {
      if (res.trouve) {
        setStatutDest('interne');
        setNomDest(res.nom ?? 'Client Moneyland');
      } else {
        setStatutDest('externe');
        setNomDest('');
      }
    });
  }, [telephone]);

  function inviterSMS() {
    const tel = telephone.replace(/\D/g, '');
    Linking.openURL(`sms:+237${tel}?body=Je t'invite à rejoindre Moneyland Finances ! Télécharge l'application et rejoins-moi.`);
  }

  function inviterWhatsApp() {
    const tel = telephone.replace(/\D/g, '');
    const msg = encodeURIComponent('Je t\'invite à rejoindre Moneyland Finances ! Télécharge l\'application et rejoins-moi.');
    Linking.openURL(`whatsapp://send?phone=237${tel}&text=${msg}`);
  }

  function validerSaisie() {
    const chiffres = telephone.replace(/\D/g, '');
    if (chiffres.length < 9) {
      Alert.alert('Numéro invalide', 'Entrez un numéro à 9 chiffres.');
      return;
    }
    if (statutDest === 'moi') {
      Alert.alert('Erreur', 'Vous ne pouvez pas vous transférer à vous-même.');
      return;
    }
    if (statutDest === 'recherche') return;
    const montantNum = parseInt(montant.replace(/\s/g, ''), 10);
    if (!montant || isNaN(montantNum) || montantNum <= 0) {
      Alert.alert('Montant requis', 'Veuillez saisir un montant valide.');
      return;
    }
    if (montantNum < 500) {
      Alert.alert('Montant minimum', 'Le montant minimum est de 500 FCFA.');
      return;
    }
    if (!compteId) {
      Alert.alert('Aucun compte', "Ouvrez d'abord un compte depuis l'accueil.");
      return;
    }
    const compte = comptes.find(c => c.id === compteId);
    const frais = calculerFrais(montantNum, statutDest === 'interne');
    if (compte && montantNum + frais > compte.solde) {
      Alert.alert('Solde insuffisant', `Votre solde (${compte.solde.toLocaleString('fr-FR')} FCFA) ne couvre pas le montant + frais.`);
      return;
    }
    setEtape('recapitulatif');
  }

  async function confirmerTransfert() {
    if (pin.length !== 4) return;
    setChargement(true);
    try {
      const hasPIN = await pinDefini();
      if (hasPIN) {
        const pinOk = await verifierPIN(pin);
        if (!pinOk) {
          Alert.alert('PIN incorrect', 'Code PIN invalide. Veuillez réessayer.');
          setChargement(false);
          return;
        }
      }
      await new Promise(r => setTimeout(r, 800));
      const montantNum = parseInt(montant.replace(/\s/g, ''), 10);
      const frais = calculerFrais(montantNum, statutDest === 'interne');
      const total = montantNum + frais;
      await mettreAJourSolde(compteId, -total);
      const json = await AsyncStorage.getItem('@ml_transactions');
      const toutes: Transaction[] = json ? JSON.parse(json) : [];
      const ref = `REF-${Date.now()}`;
      const t: Transaction = {
        id: `txn-${Date.now()}`,
        libelle: `Transfert vers ${telephone}${motif ? ' — ' + motif : ''}`,
        montant: montantNum,
        sens: 'sortant',
        compteId,
        date: new Date().toISOString().split('T')[0],
        statut: 'effectue',
        reference: ref,
      };
      await AsyncStorage.setItem('@ml_transactions', JSON.stringify([t, ...toutes]));
      // Notification
      const notifJson = await AsyncStorage.getItem('@ml_notifs');
      const notifs = notifJson ? JSON.parse(notifJson) : [];
      notifs.unshift({
        id: `notif-${Date.now()}`,
        titre: 'Transfert effectué',
        message: `${montantNum.toLocaleString('fr-FR')} FCFA envoyés au ${telephone}${motif ? ' — ' + motif : ''}. Réf: ${ref}`,
        date: new Date().toISOString(), lu: false,
        icone: 'swap-horizontal-outline', couleur: '#FF6F00',
      });
      await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
      setReference(ref);
      setEtape('succes');
      Animated.spring(checkAnim, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }).start();
    } catch {
      Alert.alert('Erreur', 'Le transfert a échoué. Réessayez.');
    } finally {
      setChargement(false);
    }
  }

  const montantNum   = parseInt(montant.replace(/\s/g, ''), 10) || 0;
  const interne      = statutDest === 'interne';
  const frais        = montantNum > 0 ? calculerFrais(montantNum, interne) : 0;
  const total        = montantNum + frais;
  const compteActif  = comptes.find(c => c.id === compteId);

  return (
    <View style={s.conteneur}>
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC} />
        <View style={s.enteteRangee}>
          <TouchableOpacity style={s.retour} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.enteteTitre}>Transfert d'argent</Text>
          <View style={{ width: 40 }} />
        </View>
        {/* Indicateur d'étapes */}
        <View style={s.etapes}>
          {(['saisie', 'recapitulatif', 'pin', 'succes'] as Etape[]).map((e, i) => (
            <View key={e} style={s.etapeItem}>
              <View style={[s.etapePuces, etape === e && s.etapePucesActif,
                (['saisie','recapitulatif','pin','succes'].indexOf(etape) > i) && s.etapePucesDone]}>
                {(['saisie','recapitulatif','pin','succes'].indexOf(etape) > i)
                  ? <Ionicons name="checkmark" size={12} color="#fff" />
                  : <Text style={s.etapeNum}>{i + 1}</Text>
                }
              </View>
              {i < 3 && <View style={[s.etapeLigne,
                (['saisie','recapitulatif','pin','succes'].indexOf(etape) > i) && s.etapeLigneDone]} />}
            </View>
          ))}
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.scrollContenu}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >

          {/* ══ ÉTAPE 1 : SAISIE ══ */}
          {etape === 'saisie' && (
            <View>
              {/* Compte source */}
              <Text style={s.titreSec}>Compte à débiter</Text>
              {comptes.length === 0 ? (
                <View style={s.avertissement}>
                  <Ionicons name="alert-circle-outline" size={18} color="#E65100" />
                  <Text style={s.avertissementTexte}>Aucun compte disponible. Ouvrez d'abord un compte.</Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
                  {comptes.map(c => (
                    <TouchableOpacity
                      key={c.id}
                      style={[s.compteCard, compteId === c.id && s.compteCardActif]}
                      onPress={() => setCompteId(c.id)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="card-outline" size={20} color={compteId === c.id ? '#fff' : Couleurs.primaire} />
                      <Text style={[s.compteCardType, compteId === c.id && { color: '#fff' }]}>{c.type}</Text>
                      <Text style={[s.compteCardSolde, compteId === c.id && { color: 'rgba(255,255,255,0.85)' }]}>
                        {c.solde.toLocaleString('fr-FR')} FCFA
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {/* Destinataire */}
              <Text style={s.titreSec}>Destinataire</Text>
              <ChampSaisie
                label="Numéro de téléphone"
                icone="person-outline"
                value={telephone}
                onChangeText={v => setTelephone(formaterTelephone(v))}
                keyboardType="phone-pad"
                placeholder="6 XX XX XX XX"
              />

              {/* Statut destinataire */}
              {statutDest === 'recherche' && (
                <View style={s.statutBox}>
                  <ActivityIndicator size="small" color={Couleurs.primaire} />
                  <Text style={s.statutTexte}>Recherche en cours...</Text>
                </View>
              )}

              {statutDest === 'interne' && (
                <View style={[s.statutBox, s.statutInterne]}>
                  <Ionicons name="checkmark-circle" size={18} color="#2E7D32" />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.statutTexte, { color: '#2E7D32', fontWeight: '700' }]}>{nomDest}</Text>
                    <Text style={[s.statutSous, { color: '#2E7D32' }]}>Membre Moneyland · Frais réduits (0,5%)</Text>
                  </View>
                </View>
              )}

              {statutDest === 'externe' && (
                <View>
                  <View style={[s.statutBox, s.statutExterne]}>
                    <Ionicons name="person-remove-outline" size={18} color="#B71C1C" />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.statutTexte, { color: '#B71C1C', fontWeight: '700' }]}>Non inscrit sur Moneyland</Text>
                      <Text style={[s.statutSous, { color: '#B71C1C' }]}>Frais externes appliqués (3%)</Text>
                    </View>
                  </View>
                  {/* Invitation */}
                  <View style={s.invitationBox}>
                    <Text style={s.invitationTitre}>Inviter cette personne à rejoindre Moneyland</Text>
                    <View style={s.invitationBtns}>
                      <TouchableOpacity style={s.invitSMS} onPress={inviterSMS}>
                        <Ionicons name="chatbubble-outline" size={16} color="#fff" />
                        <Text style={s.invitBtnTexte}>SMS</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.invitWA} onPress={inviterWhatsApp}>
                        <Ionicons name="logo-whatsapp" size={16} color="#fff" />
                        <Text style={s.invitBtnTexte}>WhatsApp</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {statutDest === 'moi' && (
                <View style={[s.statutBox, s.statutExterne]}>
                  <Ionicons name="alert-circle-outline" size={18} color="#B71C1C" />
                  <Text style={[s.statutTexte, { color: '#B71C1C' }]}>Vous ne pouvez pas vous transférer à vous-même</Text>
                </View>
              )}

              {/* Montant */}
              <Text style={[s.titreSec, { marginTop: 8 }]}>Montant</Text>
              <ChampSaisie
                label="Montant à envoyer (FCFA)"
                icone="cash-outline"
                value={montant}
                onChangeText={v => setMontant(formaterMontant(v))}
                keyboardType="numeric"
                placeholder="Ex : 10 000"
              />

              {/* Raccourcis */}
              <View style={s.raccourcis}>
                {[5000, 10000, 25000, 50000].map(m => (
                  <TouchableOpacity key={m} style={s.raccourciBtn} onPress={() => setMontant(formaterMontant(String(m)))}>
                    <Text style={s.raccourciTexte}>{`${m / 1000}k`}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Aperçu frais */}
              {montantNum > 0 && (statutDest === 'interne' || statutDest === 'externe') && (
                <View style={s.fraisBox}>
                  <View style={s.fraisLigne}>
                    <Text style={s.fraisLabel}>Montant envoyé</Text>
                    <Text style={s.fraisValeur}>{montantNum.toLocaleString('fr-FR')} FCFA</Text>
                  </View>
                  <View style={s.fraisLigne}>
                    <Text style={s.fraisLabel}>Frais ({interne ? '0,5%' : '3%'})</Text>
                    <Text style={[s.fraisValeur, { color: interne ? Couleurs.primaire : '#B71C1C' }]}>
                      + {frais.toLocaleString('fr-FR')} FCFA
                    </Text>
                  </View>
                  <View style={[s.fraisLigne, { borderTopWidth: 1, borderTopColor: '#E0E0E0', paddingTop: 8, marginTop: 4 }]}>
                    <Text style={[s.fraisLabel, { fontWeight: '700', color: '#111' }]}>Total débité</Text>
                    <Text style={[s.fraisValeur, { fontWeight: '800', fontSize: 15, color: '#111' }]}>
                      {total.toLocaleString('fr-FR')} FCFA
                    </Text>
                  </View>
                </View>
              )}

              {/* Motif */}
              <Text style={[s.titreSec, { marginTop: 8 }]}>Motif <Text style={{ fontWeight: '400', textTransform: 'none', fontSize: 11, color: '#999' }}>(optionnel)</Text></Text>
              <View style={s.motifsRapides}>
                {MOTIFS_RAPIDES.map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[s.motifBtn, motif === m && s.motifBtnActif]}
                    onPress={() => setMotif(prev => prev === m ? '' : m)}
                  >
                    <Text style={[s.motifTexte, motif === m && s.motifTexteActif]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {motif === 'Autre' && (
                <ChampSaisie
                  label="Précisez le motif"
                  icone="document-text-outline"
                  value={motif === 'Autre' ? '' : motif}
                  onChangeText={setMotif}
                  placeholder="Ex : facture électricité"
                />
              )}

              <BoutonPrincipal
                titre="Continuer"
                onPress={validerSaisie}
                desactive={!montant || statutDest === 'idle' || statutDest === 'recherche' || statutDest === 'moi' || comptes.length === 0}
                style={{ marginTop: 12 }}
              />
            </View>
          )}

          {/* ══ ÉTAPE 2 : RÉCAPITULATIF ══ */}
          {etape === 'recapitulatif' && (
            <View>
              <Text style={s.etapeTitre}>Récapitulatif</Text>
              <Text style={s.etapeSous}>Vérifiez les informations avant de confirmer</Text>

              <View style={s.recap}>
                {[
                  { label: 'Depuis le compte', valeur: compteActif?.type ?? '' },
                  { label: 'Destinataire', valeur: telephone },
                  { label: 'Statut', valeur: interne ? 'Membre Moneyland' : 'Hors Moneyland' },
                  { label: 'Montant', valeur: `${montantNum.toLocaleString('fr-FR')} FCFA` },
                  { label: 'Frais', valeur: `${frais.toLocaleString('fr-FR')} FCFA` },
                  { label: 'Total débité', valeur: `${total.toLocaleString('fr-FR')} FCFA` },
                  { label: 'Motif', valeur: motif || 'Non renseigné' },
                ].map((item, i) => (
                  <View key={i} style={[s.recapLigne, i === 5 && s.recapLigneTotal]}>
                    <Text style={s.recapLabel}>{item.label}</Text>
                    <Text style={[s.recapValeur, i === 5 && { color: Couleurs.primaire, fontSize: 15 }]}>{item.valeur}</Text>
                  </View>
                ))}
              </View>

              <BoutonPrincipal titre="Confirmer" onPress={() => setEtape('pin')} style={{ marginBottom: 12 }} />
              <BoutonPrincipal titre="Modifier" onPress={() => setEtape('saisie')} variante="contour" />
            </View>
          )}

          {/* ══ ÉTAPE 3 : PIN ══ */}
          {etape === 'pin' && (
            <View style={s.pinConteneur}>
              <View style={s.pinIcôneWrap}>
                <Ionicons name="lock-closed" size={32} color={Couleurs.primaire} />
              </View>
              <Text style={s.pinTitre}>Code PIN</Text>
              <Text style={s.pinSous}>Saisissez votre code PIN à 4 chiffres pour valider le transfert</Text>
              <ChampSaisie
                label="Code PIN"
                icone="keypad-outline"
                value={pin}
                onChangeText={v => setPin(v.replace(/\D/g, '').slice(0, 4))}
                keyboardType="numeric"
                estMotDePasse
                maxLength={4}
              />
              <BoutonPrincipal
                titre="Valider le transfert"
                onPress={confirmerTransfert}
                chargement={chargement}
                desactive={pin.length !== 4}
                style={{ marginTop: 8 }}
              />
            </View>
          )}

          {/* ══ ÉTAPE 4 : SUCCÈS ══ */}
          {etape === 'succes' && (
            <View style={s.succesConteneur}>
              <Animated.View style={[s.succesCheck, { transform: [{ scale: checkAnim }] }]}>
                <LinearGradient colors={DegradeVert} style={s.succesCheckGrad}>
                  <Ionicons name="checkmark" size={48} color="#fff" />
                </LinearGradient>
              </Animated.View>
              <Text style={s.succesTitre}>Transfert effectué !</Text>
              <Text style={s.succesDesc}>
                {montantNum.toLocaleString('fr-FR')} FCFA envoyés vers{'\n'}{telephone}
              </Text>
              <View style={s.succesRef}>
                <Text style={s.succesRefLabel}>Référence</Text>
                <Text style={s.succesRefVal}>{reference}</Text>
              </View>
              <BoutonPrincipal titre="Terminer" onPress={() => router.back()} style={{ marginTop: 24 }} />
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F0F2F5' },

  /* En-tête */
  entete: {
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 20, paddingHorizontal: 20,
    overflow: 'hidden',
  },
  decoC: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.06)', top: -70, right: -60,
  },
  enteteRangee: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  retour: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
  },
  enteteTitre: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 17, fontWeight: '700' },

  /* Indicateur étapes */
  etapes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  etapeItem: { flexDirection: 'row', alignItems: 'center' },
  etapePuces: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center', alignItems: 'center',
  },
  etapePucesActif: { backgroundColor: '#fff' },
  etapePucesDone: { backgroundColor: 'rgba(255,255,255,0.6)' },
  etapeNum: { fontSize: 11, fontWeight: '700', color: '#fff' },
  etapeLigne: { width: 32, height: 2, backgroundColor: 'rgba(255,255,255,0.25)', marginHorizontal: 4 },
  etapeLigneDone: { backgroundColor: 'rgba(255,255,255,0.6)' },

  /* Corps */
  scroll: { flex: 1 },
  scrollContenu: { padding: 20, paddingBottom: 60 },
  titreSec: {
    fontSize: 13, fontWeight: '700', color: '#555',
    marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5,
  },

  /* Comptes */
  compteCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    marginRight: 10, minWidth: 140,
    borderWidth: 2, borderColor: 'transparent',
    gap: 4,
  },
  compteCardActif: { backgroundColor: Couleurs.primaire, borderColor: Couleurs.primaire },
  compteCardType: { fontSize: 12, fontWeight: '700', color: '#333', marginTop: 4 },
  compteCardSolde: { fontSize: 11, color: '#888' },

  /* Statut destinataire */
  statutBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F5F5F5', borderRadius: 12, padding: 12, marginBottom: 16,
  },
  statutInterne: { backgroundColor: '#E8F5E9' },
  statutExterne: { backgroundColor: '#FFEBEE' },
  statutTexte: { fontSize: 13, color: '#555' },
  statutSous: { fontSize: 11, marginTop: 2 },

  /* Invitation */
  invitationBox: {
    backgroundColor: '#FFF8E1', borderRadius: 12, padding: 14,
    marginBottom: 16, gap: 10,
  },
  invitationTitre: { fontSize: 12, color: '#795548', fontWeight: '600' },
  invitationBtns: { flexDirection: 'row', gap: 10 },
  invitSMS: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#546E7A', borderRadius: 10, paddingVertical: 9,
  },
  invitWA: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#25D366', borderRadius: 10, paddingVertical: 9,
  },
  invitBtnTexte: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Raccourcis */
  raccourcis: { flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 16 },
  raccourciBtn: {
    flex: 1, paddingVertical: 9, backgroundColor: '#fff',
    borderRadius: 10, alignItems: 'center',
    borderWidth: 1, borderColor: '#E0E0E0',
  },
  raccourciTexte: { fontSize: 13, fontWeight: '700', color: Couleurs.primaire },

  /* Frais */
  fraisBox: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    marginBottom: 16, gap: 8,
  },
  fraisLigne: { flexDirection: 'row', justifyContent: 'space-between' },
  fraisLabel: { fontSize: 13, color: '#666' },
  fraisValeur: { fontSize: 13, fontWeight: '600', color: '#333' },

  /* Motifs */
  motifsRapides: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  motifBtn: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E0E0E0',
  },
  motifBtnActif: { backgroundColor: Couleurs.primaire, borderColor: Couleurs.primaire },
  motifTexte: { fontSize: 12, fontWeight: '600', color: '#555' },
  motifTexteActif: { color: '#fff' },

  /* Avertissement */
  avertissement: {
    flexDirection: 'row', gap: 10,
    backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginBottom: 20,
  },
  avertissementTexte: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },

  /* Récapitulatif */
  etapeTitre: { fontSize: 20, fontWeight: '800', color: '#111', marginBottom: 4 },
  etapeSous: { fontSize: 13, color: '#888', marginBottom: 20 },
  recap: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 20, gap: 4 },
  recapLigne: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  recapLigneTotal: { borderBottomWidth: 0, marginTop: 4 },
  recapLabel: { fontSize: 13, color: '#888' },
  recapValeur: { fontSize: 13, fontWeight: '700', color: '#111' },

  /* PIN */
  pinConteneur: { alignItems: 'center', paddingTop: 20 },
  pinIcôneWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
  },
  pinTitre: { fontSize: 22, fontWeight: '800', color: '#111', marginBottom: 8 },
  pinSous: { fontSize: 13, color: '#888', textAlign: 'center', marginBottom: 28, lineHeight: 20 },

  /* Succès */
  succesConteneur: { alignItems: 'center', paddingTop: 30 },
  succesCheck: { marginBottom: 24 },
  succesCheckGrad: {
    width: 100, height: 100, borderRadius: 50,
    justifyContent: 'center', alignItems: 'center',
  },
  succesTitre: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 10 },
  succesDesc: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  succesRef: {
    backgroundColor: '#E8F5E9', borderRadius: 12,
    paddingHorizontal: 24, paddingVertical: 12, alignItems: 'center',
  },
  succesRefLabel: { fontSize: 11, color: '#888', fontWeight: '600', marginBottom: 4 },
  succesRefVal: { fontSize: 14, fontWeight: '800', color: Couleurs.primaire },
});
