import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { obtenirComptes } from '../../services/serviceComptes';
import { creerTontine } from '../../services/serviceTontine';
import { rechercherMembreMoneyland } from '../../services/serviceMembresMoneyland';
import type { Compte } from '../../types';
import type { MembreMoneylandTrouve } from '../../services/serviceMembresMoneyland';

const FREQUENCES = ['Mensuelle', 'Hebdomadaire'] as const;
type Frequence = typeof FREQUENCES[number];
const MONTANTS_RAPIDES = [5_000, 10_000, 25_000, 50_000, 100_000];

// ── Indicateur d'étapes ─────────────────────────────────────────────────────

function IndicateurEtapes({ etape, total }: { etape: number; total: number }) {
  const { C } = useTheme();
  return (
    <View style={ie.conteneur}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={ie.segmentWrapper}>
          <View style={[ie.segment, { backgroundColor: i < etape ? C.primaire : C.bordure }]} />
        </View>
      ))}
    </View>
  );
}

const ie = StyleSheet.create({
  conteneur: { flexDirection: 'row', gap: 6, marginHorizontal: 20, marginBottom: 8 },
  segmentWrapper: { flex: 1 },
  segment: { height: 4, borderRadius: 2 },
});

// ── Avatar initiales ─────────────────────────────────────────────────────────

function AvatarInitiales({ prenom, nom, taille = 44 }: { prenom: string; nom: string; taille?: number }) {
  const { C } = useTheme();
  const initiales = `${prenom[0] ?? ''}${nom[0] ?? ''}`.toUpperCase();
  return (
    <View style={{
      width: taille, height: taille, borderRadius: taille / 2,
      backgroundColor: C.primaire + '33', justifyContent: 'center', alignItems: 'center',
    }}>
      <Text style={{ fontSize: taille * 0.38, fontWeight: '800', color: C.primaire }}>{initiales}</Text>
    </View>
  );
}

// ════════════════════════════════════════════════════════════
// ÉCRAN PRINCIPAL
// ════════════════════════════════════════════════════════════

export default function EcranCreationTontine() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { utilisateur } = useAuth();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);

  const [etape, setEtape] = useState(1);
  const [comptes, setComptes] = useState<Compte[]>([]);

  // Étape 1 — infos
  const [nom, setNom] = useState('');
  const [montant, setMontant] = useState<number | null>(null);
  const [montantPerso, setMontantPerso] = useState('');
  const [frequence, setFrequence] = useState<Frequence>('Mensuelle');
  const [compteId, setCompteId] = useState('');

  // Étape 2 — membres
  const [membres, setMembres] = useState<{ id: string; nom: string; telephone?: string; estMoi?: boolean; trouveSur?: MembreMoneylandTrouve }[]>(() => {
    if (!utilisateur) return [];
    return [{ id: utilisateur.id, nom: `${utilisateur.prenom} ${utilisateur.nom}`, estMoi: true }];
  });
  const [recherche, setRecherche] = useState('');
  const [etatRecherche, setEtatRecherche] = useState<'idle' | 'recherche' | 'trouve' | 'absent'>('idle');
  const [membreTrouve, setMembreTrouve] = useState<MembreMoneylandTrouve | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Étape 3 — confirmation
  const [creation, setCreation] = useState(false);

  useEffect(() => {
    obtenirComptes().then(cpts => {
      setComptes(cpts);
      if (cpts.length > 0) setCompteId(cpts[0].id);
    });
  }, []);

  // Recherche en temps réel (debounce 800 ms)
  useEffect(() => {
    const chiffres = recherche.replace(/\D/g, '');
    if (chiffres.length < 9) {
      setEtatRecherche('idle');
      setMembreTrouve(null);
      return;
    }
    setEtatRecherche('recherche');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const res = await rechercherMembreMoneyland(recherche);
      if (res.statut === 'trouve' && res.membre) {
        setMembreTrouve(res.membre);
        setEtatRecherche('trouve');
      } else {
        setMembreTrouve(null);
        setEtatRecherche('absent');
      }
    }, 800);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [recherche]);

  const montantFinal = montantPerso ? parseInt(montantPerso.replace(/\s/g, ''), 10) || 0 : (montant ?? 0);

  // ── Navigation entre étapes ──────────────────────────────────────────────

  function allerEtape2() {
    if (!nom.trim()) { Alert.alert('Nom requis', 'Donnez un nom à votre tontine.'); return; }
    if (montantFinal <= 0) { Alert.alert('Montant requis', 'Choisissez un montant de cotisation.'); return; }
    if (!compteId && comptes.length > 0) { Alert.alert('Compte requis', 'Choisissez un compte lié.'); return; }
    if (comptes.length === 0) { Alert.alert('Aucun compte', "Ouvrez d'abord un compte avant de créer une tontine."); return; }
    setEtape(2);
  }

  function allerEtape3() {
    if (membres.length < 2) { Alert.alert('Membres insuffisants', 'Ajoutez au moins un autre membre.'); return; }
    setEtape(3);
  }

  function ajouterTrouve() {
    if (!membreTrouve) return;
    if (membres.some(m => m.id === membreTrouve.id || (m as any).trouveSur?.id === membreTrouve.id)) {
      Alert.alert('Déjà ajouté', 'Ce membre est déjà dans votre tontine.');
      return;
    }
    setMembres(prev => [...prev, {
      id: membreTrouve.id,
      nom: `${membreTrouve.prenom} ${membreTrouve.nom}`,
      telephone: membreTrouve.telephone,
      trouveSur: membreTrouve,
    }]);
    setRecherche('');
    setEtatRecherche('idle');
    setMembreTrouve(null);
  }

  function inviterExterieur() {
    const numero = recherche.replace(/\D/g, '');
    const msg = encodeURIComponent(`Rejoins-moi sur MyMOFI pour notre tontine ! Télécharge l'application et inscris-toi.`);
    Alert.alert(
      'Inviter ce membre',
      `Ce numéro n'est pas encore sur MyMOFI. Comment voulez-vous l'inviter ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'WhatsApp',
          onPress: () => Linking.openURL(`whatsapp://send?phone=${numero}&text=${msg}`).catch(() =>
            Alert.alert('WhatsApp indisponible', "WhatsApp n'est pas installé sur cet appareil.")
          ),
        },
        {
          text: 'SMS',
          onPress: () => Linking.openURL(`sms:${recherche}${Platform.OS === 'ios' ? '&' : '?'}body=${msg}`),
        },
      ]
    );
    setRecherche('');
    setEtatRecherche('idle');
  }

  function retirerMembre(id: string) {
    setMembres(prev => prev.filter(m => m.id !== id));
  }

  function deplacer(index: number, direction: -1 | 1) {
    setMembres(prev => {
      const cible = index + direction;
      if (cible < 0 || cible >= prev.length) return prev;
      const copie = [...prev];
      [copie[index], copie[cible]] = [copie[cible], copie[index]];
      return copie;
    });
  }

  async function confirmerCreation() {
    setCreation(true);
    try {
      // Le créateur est ajouté côté service : ici on ne transmet que les
      // sociétaires invités, identifiés par leur compte MyMOFI.
      const invites = membres.filter(m => !m.estMoi).map(m => m.id);
      await creerTontine({
        nom: nom.trim(),
        miseParTour: montantFinal,
        frequence: frequence === 'Hebdomadaire' ? 'hebdo' : 'mensuel',
        membresIds: invites,
      });
      Alert.alert(
        'Invitations envoyées',
        "Chaque membre dispose d'un jour pour accepter les clauses. La tontine "
        + 'démarrera ensuite avec ceux qui ont accepté.',
      );
      router.replace('/(tabs)/epargne');
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Impossible de créer la tontine.');
      setCreation(false);
    }
  }

  const titreEtape = ['Votre groupe', 'Les membres', 'Confirmation'][etape - 1];

  // ════════════════════════════════════════════════════════════
  // RENDU
  // ════════════════════════════════════════════════════════════

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.conteneur, { paddingTop: insets.top }]}>
        {/* Header */}
        <LinearGradient colors={[DegradeVert[0], DegradeVert[1]]} style={s.header}>
          <TouchableOpacity onPress={() => etape > 1 ? setEtape(e => e - 1) : router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.headerLabel}>Nouvelle tontine · Étape {etape}/3</Text>
            <Text style={s.headerTitre}>{titreEtape}</Text>
          </View>
        </LinearGradient>

        <IndicateurEtapes etape={etape} total={3} />

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        >

          {/* ══ ÉTAPE 1 : GROUPE ══════════════════════════════════════════ */}
          {etape === 1 && (
            <>
              <Text style={s.label}>Nom du groupe</Text>
              <TextInput
                style={s.input}
                value={nom}
                onChangeText={setNom}
                placeholder="Ex : Tontine Famille Kamga"
                placeholderTextColor={C.texteFaible}
                returnKeyType="done"
              />

              <Text style={s.label}>Montant de cotisation par membre (FCFA)</Text>
              <View style={s.chipsRow}>
                {MONTANTS_RAPIDES.map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[s.chip, montant === m && !montantPerso && s.chipActif]}
                    onPress={() => { setMontant(m); setMontantPerso(''); }}
                  >
                    <Text style={[s.chipTxt, montant === m && !montantPerso && s.chipTxtActif]}>
                      {m.toLocaleString('fr-FR')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={[s.input, { marginTop: 8 }]}
                value={montantPerso}
                onChangeText={v => { setMontantPerso(v.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')); setMontant(null); }}
                keyboardType="numeric"
                placeholder="Ou saisissez un montant personnalisé…"
                placeholderTextColor={C.texteFaible}
              />
              {montantFinal > 0 && (
                <Text style={s.infoVert}>
                  Pot total par tour : {(montantFinal * Math.max(2, membres.length)).toLocaleString('fr-FR')} FCFA
                  ({membres.length} membre{membres.length > 1 ? 's' : ''} estimé{membres.length > 1 ? 's' : ''})
                </Text>
              )}

              <Text style={s.label}>Fréquence des cotisations</Text>
              <View style={s.chipsRow}>
                {FREQUENCES.map(f => (
                  <TouchableOpacity key={f} style={[s.chip, s.chipLarge, frequence === f && s.chipActif]} onPress={() => setFrequence(f)}>
                    <Ionicons name={f === 'Mensuelle' ? 'calendar-outline' : 'time-outline'} size={15} color={frequence === f ? '#fff' : '#888'} />
                    <Text style={[s.chipTxt, frequence === f && s.chipTxtActif]}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.label}>Compte MyMOFI lié</Text>
              {comptes.length === 0 ? (
                <View style={s.alerteBox}>
                  <Ionicons name="alert-circle-outline" size={18} color="#E65100" />
                  <Text style={s.alerteTxt}>Vous devez ouvrir un compte pour créer une tontine.</Text>
                </View>
              ) : (
                comptes.map(c => (
                  <TouchableOpacity key={c.id} style={[s.compteItem, compteId === c.id && s.compteItemActif]}
                    onPress={() => setCompteId(c.id)}>
                    <View style={[s.compteIconBox, compteId === c.id && { backgroundColor: 'rgba(255,255,255,0.3)' }]}>
                      <Ionicons name="card-outline" size={18} color={compteId === c.id ? '#fff' : C.primaire} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.compteNom, compteId === c.id && { color: '#fff' }]}>{c.type}</Text>
                      <Text style={[s.compteSolde, compteId === c.id && { color: 'rgba(255,255,255,0.8)' }]}>
                        {c.solde.toLocaleString('fr-FR')} FCFA disponibles
                      </Text>
                    </View>
                    {compteId === c.id && <Ionicons name="checkmark-circle" size={20} color="#fff" />}
                  </TouchableOpacity>
                ))
              )}

              <TouchableOpacity style={s.btnSuivant} onPress={allerEtape2}>
                <Text style={s.btnSuivantTxt}>Suivant — Ajouter les membres</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            </>
          )}

          {/* ══ ÉTAPE 2 : MEMBRES ════════════════════════════════════════ */}
          {etape === 2 && (
            <>
              <View style={s.rechercheBox}>
                <View style={s.rechercheRow}>
                  <Ionicons name="search-outline" size={18} color="#AAA" style={{ marginLeft: 14 }} />
                  <TextInput
                    style={s.rechercheInput}
                    value={recherche}
                    onChangeText={setRecherche}
                    placeholder="Numéro de compte ou téléphone MyMOFI…"
                    placeholderTextColor={C.texteFaible}
                    keyboardType="phone-pad"
                    returnKeyType="search"
                  />
                  {recherche.length > 0 && (
                    <TouchableOpacity onPress={() => { setRecherche(''); setEtatRecherche('idle'); setMembreTrouve(null); }} hitSlop={8}>
                      <Ionicons name="close-circle" size={18} color="#CCC" style={{ marginRight: 14 }} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Résultat de recherche */}
                {etatRecherche === 'recherche' && (
                  <View style={s.rechercheResultat}>
                    <ActivityIndicator size="small" color={C.primaire} />
                    <Text style={s.rechercheEnCours}>Vérification en cours…</Text>
                  </View>
                )}

                {etatRecherche === 'trouve' && membreTrouve && (
                  <View style={s.membreTrouveCard}>
                    <View style={s.membreTrouveLeft}>
                      <AvatarInitiales prenom={membreTrouve.prenom} nom={membreTrouve.nom} taille={48} />
                      <View style={{ flex: 1 }}>
                        <View style={s.membreTrouveRow}>
                          <Text style={s.membreTrouveNom}>{membreTrouve.prenom} {membreTrouve.nom}</Text>
                          <View style={s.badgeML}>
                            <Ionicons name="shield-checkmark" size={11} color={C.primaire} />
                            <Text style={s.badgeMLTxt}>MyMOFI</Text>
                          </View>
                        </View>
                        <Text style={s.membreTrouveTel}>{membreTrouve.telephone}</Text>
                        <Text style={s.membreTrouveRef}>{membreTrouve.numeroSocietaire}</Text>
                      </View>
                    </View>
                    <TouchableOpacity style={s.btnAjouter} onPress={ajouterTrouve}>
                      <Ionicons name="person-add-outline" size={16} color="#fff" />
                      <Text style={s.btnAjouterTxt}>Ajouter</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {etatRecherche === 'absent' && (
                  <View style={s.membreAbsentCard}>
                    <View style={s.membreAbsentLeft}>
                      <View style={s.avatarAbsent}>
                        <Ionicons name="person-outline" size={22} color="#BBB" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.membreAbsentTxt}>Numéro non trouvé sur MyMOFI</Text>
                        <Text style={s.membreAbsentSous}>Ce numéro n'est pas encore membre de MyMOFI.</Text>
                      </View>
                    </View>
                    <TouchableOpacity style={s.btnInviter} onPress={inviterExterieur}>
                      <Text style={s.btnInviterTxt}>Inviter</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Liste des membres ajoutés */}
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitre}>Membres ({membres.length})</Text>
                <Text style={s.sectionSous}>L'ordre de la liste = ordre de réception du pot</Text>
              </View>

              {membres.map((mb, i) => (
                <View key={mb.id} style={s.membreLigne}>
                  <View style={s.membreRang}>
                    <Text style={s.membreRangTxt}>{i + 1}</Text>
                  </View>
                  {mb.trouveSur ? (
                    <AvatarInitiales prenom={mb.trouveSur.prenom} nom={mb.trouveSur.nom} taille={40} />
                  ) : (
                    <View style={s.avatarVous}>
                      <Ionicons name="person" size={18} color={C.primaire} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={s.membreNom}>{mb.estMoi ? `${mb.nom} (Vous)` : mb.nom}</Text>
                    {mb.telephone && <Text style={s.membreTel}>{mb.telephone}</Text>}
                    {!mb.telephone && !mb.estMoi && <Text style={s.membreTel}>Numéro non communiqué</Text>}
                    {mb.trouveSur && (
                      <View style={s.badgeMLSmall}>
                        <Ionicons name="shield-checkmark" size={10} color={C.primaire} />
                        <Text style={s.badgeMLSmallTxt}>Vérifié sur MyMOFI</Text>
                      </View>
                    )}
                  </View>
                  <View style={s.membreActions}>
                    <TouchableOpacity onPress={() => deplacer(i, -1)} disabled={i === 0} hitSlop={8}>
                      <Ionicons name="chevron-up" size={18} color={i === 0 ? '#EEE' : '#888'} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deplacer(i, 1)} disabled={i === membres.length - 1} hitSlop={8}>
                      <Ionicons name="chevron-down" size={18} color={i === membres.length - 1 ? '#EEE' : '#888'} />
                    </TouchableOpacity>
                    {!mb.estMoi && (
                      <TouchableOpacity onPress={() => retirerMembre(mb.id)} hitSlop={8}>
                        <Ionicons name="close-circle" size={18} color="#E57373" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}

              <View style={s.infoConfiance}>
                <Ionicons name="information-circle-outline" size={18} color={C.primaire} />
                <Text style={s.infoConfianceTxt}>
                  La tontine est basée sur la confiance. Assurez-vous de bien connaître tous les membres avant de les ajouter.
                </Text>
              </View>

              <TouchableOpacity style={s.btnSuivant} onPress={allerEtape3}>
                <Text style={s.btnSuivantTxt}>Suivant — Confirmer</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            </>
          )}

          {/* ══ ÉTAPE 3 : CONFIRMATION ══════════════════════════════════ */}
          {etape === 3 && (
            <>
              <View style={s.confirmCard}>
                <View style={s.confirmIconBox}>
                  <Ionicons name="people" size={32} color={C.primaire} />
                </View>
                <Text style={s.confirmNom}>{nom}</Text>
                <Text style={s.confirmFreq}>{frequence}</Text>
              </View>

              <View style={s.recapCard}>
                {[
                  { label: 'Cotisation par membre', valeur: `${montantFinal.toLocaleString('fr-FR')} FCFA` },
                  { label: 'Pot total par tour', valeur: `${(montantFinal * membres.length).toLocaleString('fr-FR')} FCFA` },
                  { label: 'Nombre de membres', valeur: `${membres.length}` },
                  { label: 'Nombre de tours', valeur: `${membres.length} au total` },
                  { label: 'Fréquence', valeur: frequence },
                  { label: 'Compte lié', valeur: comptes.find(c => c.id === compteId)?.type ?? '—' },
                ].map(info => (
                  <View key={info.label} style={s.recapLigne}>
                    <Text style={s.recapLabel}>{info.label}</Text>
                    <Text style={s.recapValeur}>{info.valeur}</Text>
                  </View>
                ))}
              </View>

              <Text style={s.ordreLabel}>Ordre de réception du pot</Text>
              <View style={s.ordreListe}>
                {membres.map((mb, i) => {
                  const estBenef1 = i === 0;
                  return (
                    <View key={mb.id} style={[s.ordreLigne, i < membres.length - 1 && s.ordreSep]}>
                      <View style={[s.ordreNum, estBenef1 && s.ordreNum1]}>
                        <Text style={[s.ordreNumTxt, estBenef1 && { color: '#fff' }]}>{i + 1}</Text>
                      </View>
                      {mb.trouveSur ? (
                        <AvatarInitiales prenom={mb.trouveSur.prenom} nom={mb.trouveSur.nom} taille={36} />
                      ) : (
                        <View style={[s.avatarVous, { width: 36, height: 36, borderRadius: 18 }]}>
                          <Ionicons name="person" size={16} color={C.primaire} />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={s.ordreNom}>{mb.estMoi ? `${mb.nom} (Vous)` : mb.nom}</Text>
                        {mb.telephone && <Text style={s.ordreTel}>{mb.telephone}</Text>}
                      </View>
                      {estBenef1 && (
                        <View style={s.premierBadge}>
                          <Text style={s.premierBadgeTxt}>1er tour</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              <View style={s.infoConfiance}>
                <Ionicons name="lock-closed-outline" size={18} color={C.primaire} />
                <Text style={s.infoConfianceTxt}>
                  Une fois créée, l'ordre de passage est définitif et ne peut plus être modifié.
                </Text>
              </View>

              <TouchableOpacity style={[s.btnSuivant, creation && { opacity: 0.7 }]} onPress={confirmerCreation} disabled={creation}>
                {creation ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                    <Text style={s.btnSuivantTxt}>Créer la tontine</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

// ════════════════════════════════════════════════════════════
// STYLES
// ════════════════════════════════════════════════════════════

function creerStyles(C: PaletteTheme) {
 return StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: C.fond },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, paddingBottom: 20 },
  headerLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  headerTitre: { fontSize: 20, fontWeight: '900', color: '#fff', marginTop: 2 },

  label: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire, marginBottom: 10, marginTop: 4 },

  input: {
    backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: C.texte, borderWidth: 1.5, borderColor: C.bordure, marginBottom: 6,
  },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20,
    borderWidth: 1.5, borderColor: C.bordure, backgroundColor: C.surface,
  },
  chipLarge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipActif: { backgroundColor: C.primaire, borderColor: C.primaire },
  chipTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
  chipTxtActif: { color: '#fff' },

  infoVert: { fontSize: 12, color: C.primaire, fontWeight: '600', marginTop: 4, marginBottom: 18 },

  alerteBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginBottom: 12,
  },
  alerteTxt: { flex: 1, fontSize: 13, color: '#E65100' },

  compteItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 10,
    borderWidth: 1.5, borderColor: C.bordure,
  },
  compteItemActif: { backgroundColor: C.primaire, borderColor: C.primaire },
  compteIconBox: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: C.primaire + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  compteNom: { fontSize: 14, fontWeight: '700', color: C.texte },
  compteSolde: { fontSize: 12, color: C.texteFaible, marginTop: 2 },

  btnSuivant: {
    backgroundColor: C.primaire, borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 20,
  },
  btnSuivantTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },

  // Recherche membre
  rechercheBox: { backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  rechercheRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.bordure },
  rechercheInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 14, fontSize: 14, color: C.texte },
  rechercheResultat: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  rechercheEnCours: { fontSize: 13, color: C.texteFaible, fontStyle: 'italic' },

  membreTrouveCard: { padding: 14, gap: 12 },
  membreTrouveLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  membreTrouveRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  membreTrouveNom: { fontSize: 15, fontWeight: '800', color: C.texte },
  membreTrouveTel: { fontSize: 12, color: C.texteFaible, marginTop: 2 },
  membreTrouveRef: { fontSize: 10, color: C.texteFaible, marginTop: 1 },

  badgeML: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: C.primaire + '22', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3,
  },
  badgeMLTxt: { fontSize: 10, fontWeight: '700', color: C.primaire },

  btnAjouter: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.primaire, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9, alignSelf: 'flex-start',
  },
  btnAjouterTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },

  membreAbsentCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  membreAbsentLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatarAbsent: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface2,
    justifyContent: 'center', alignItems: 'center',
  },
  membreAbsentTxt: { fontSize: 13, fontWeight: '700', color: C.texteSecondaire },
  membreAbsentSous: { fontSize: 11, color: C.texteFaible, marginTop: 3 },
  btnInviter: {
    borderWidth: 1.5, borderColor: C.primaire, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9,
  },
  btnInviterTxt: { fontSize: 13, fontWeight: '700', color: C.primaire },

  // Liste membres
  sectionHeader: { marginBottom: 12, marginTop: 4 },
  sectionTitre: { fontSize: 15, fontWeight: '800', color: C.texte },
  sectionSous: { fontSize: 11, color: C.texteFaible, marginTop: 3 },

  membreLigne: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 8,
  },
  membreRang: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: C.surface2,
    justifyContent: 'center', alignItems: 'center',
  },
  membreRangTxt: { fontSize: 12, fontWeight: '800', color: C.texteSecondaire },
  avatarVous: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: C.primaire + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  membreNom: { fontSize: 13, fontWeight: '700', color: C.texte },
  membreTel: { fontSize: 11, color: C.texteFaible, marginTop: 1 },
  badgeMLSmall: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  badgeMLSmallTxt: { fontSize: 10, fontWeight: '600', color: C.primaire },
  membreActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },

  infoConfiance: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: C.primaire + '18', borderRadius: 12, padding: 14, marginTop: 12,
  },
  infoConfianceTxt: { flex: 1, fontSize: 12, color: C.primaire, lineHeight: 17 },

  // Confirmation
  confirmCard: { alignItems: 'center', backgroundColor: C.surface, borderRadius: 20, padding: 24, marginBottom: 16 },
  confirmIconBox: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: C.primaire + '22',
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  confirmNom: { fontSize: 20, fontWeight: '900', color: C.texte },
  confirmFreq: { fontSize: 13, color: C.texteFaible, marginTop: 4 },

  recapCard: { backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 16 },
  recapLigne: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11,
    borderBottomWidth: 1, borderBottomColor: C.bordure,
  },
  recapLabel: { fontSize: 13, color: C.texteFaible },
  recapValeur: { fontSize: 13, fontWeight: '700', color: C.texte },

  ordreLabel: { fontSize: 15, fontWeight: '800', color: C.texte, marginBottom: 10 },
  ordreListe: { backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden', marginBottom: 4 },
  ordreLigne: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  ordreSep: { borderBottomWidth: 1, borderBottomColor: C.bordure },
  ordreNum: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: C.surface2,
    justifyContent: 'center', alignItems: 'center',
  },
  ordreNum1: { backgroundColor: C.primaire },
  ordreNumTxt: { fontSize: 12, fontWeight: '800', color: C.texteSecondaire },
  ordreNom: { fontSize: 13, fontWeight: '700', color: C.texte },
  ordreTel: { fontSize: 11, color: C.texteFaible, marginTop: 1 },
  premierBadge: {
    backgroundColor: C.primaire + '22', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4,
  },
  premierBadgeTxt: { fontSize: 10, fontWeight: '700', color: C.primaire },
 });
}
