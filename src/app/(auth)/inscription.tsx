import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, KeyboardAvoidingView,
  TouchableOpacity, Animated, Platform, Alert, Dimensions,
  StatusBar,
} from 'react-native';
import SelecteurDate from '../../components/SelecteurDate';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { DegradeVert } from '../../constants/couleurs';
import { AGENCES_OUVERTES } from '../../constants/organisation';
import SelecteurAgenceCarte from '../../components/SelecteurAgenceCarte';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import FormesDecoratives from '../../components/FormesDecoratives';
import type { DonneesInscription } from '../../types';

const { width } = Dimensions.get('window');

const TYPES_COMPTE = [
  { valeur: 'Usager',       icone: 'person-outline',      desc: 'Accès aux services de base' },
  { valeur: 'Membre',       icone: 'people-outline',       desc: 'Membre actif avec dividendes' },
  { valeur: 'Entreprise',   icone: 'business-outline',     desc: 'Compte professionnel' },
  { valeur: 'Association',  icone: 'ribbon-outline',       desc: 'GIC, coopérative, ONG' },
] as const;

function formaterTelephone(v: string): string {
  const c = v.replace(/\D/g, '').slice(0, 9);
  if (c.length <= 1) return c;
  if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
  if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
  if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
  return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
}

type Mode = null | 'existant' | 'nouveau';

const TYPES_PIECE = ['CNI', 'Passeport', 'Titre de séjour', 'Carte de résident'] as const;
const SITUATIONS = ['Célibataire', 'Marié(e)', 'Divorcé(e)', 'Veuf/Veuve'] as const;

interface DonneesExistant {
  prenom: string; nom: string; dateNaissance: string; lieuNaissance: string;
  nationalite: string; situationMatrimoniale: string; profession: string; adresse: string;
  typePiece: string; numeroPiece: string; dateDelivrance: string;
  dateExpiration: string; lieuDelivrance: string;
  telephone: string; telephoneSecondaire: string;
  codeBanque: string; codeGuichet: string; numeroCompte: string; cleRIB: string;
}

export default function EcranInscription() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { inscrire } = useAuth();
  const [mode, setMode] = useState<Mode>(null);
  const [etape, setEtape] = useState(1);
  const [chargement, setChargement] = useState(false);
  const progressAnim = useRef(new Animated.Value(1 / 3)).current;

  const [donnees, setDonnees] = useState<Partial<DonneesInscription>>({ typeCompte: 'Usager' });
  const [confirmation, setConfirmation] = useState('');
  const [erreurs, setErreurs] = useState<Record<string, string>>({});

  const [donneesExistant, setDonneesExistant] = useState<Partial<DonneesExistant>>({});
  const [erreursExistant, setErreursExistant] = useState<Record<string, string>>({});
  const [calDoc, setCalDoc] = useState<'naissance' | 'delivrance' | 'expiration' | null>(null);
  const [etapeExistant, setEtapeExistant] = useState(1);
  const progExistantAnim = useRef(new Animated.Value(1 / 4)).current;
  const [afficherCalendrier, setAfficherCalendrier] = useState(false);

  function setChamp<K extends keyof DonneesInscription>(cle: K, val: DonneesInscription[K]) {
    setDonnees(d => ({ ...d, [cle]: val }));
    setErreurs(e => ({ ...e, [cle]: '' }));
  }

  function setChampExistant<K extends keyof DonneesExistant>(cle: K, val: string) {
    setDonneesExistant(d => ({ ...d, [cle]: val }));
    setErreursExistant(e => ({ ...e, [cle]: '' }));
  }

  function validerEtapeExistant(etape: number): boolean {
    const e: Record<string, string> = {};
    if (etape === 1) {
      if (!donneesExistant.prenom?.trim()) e.prenom = 'Requis';
      if (!donneesExistant.nom?.trim()) e.nom = 'Requis';
      if (!donneesExistant.dateNaissance) e.dateNaissance = 'Requise';
      if (!donneesExistant.lieuNaissance?.trim()) e.lieuNaissance = 'Requis';
      if (!donneesExistant.nationalite?.trim()) e.nationalite = 'Requise';
    }
    if (etape === 2) {
      if (!donneesExistant.situationMatrimoniale) e.situationMatrimoniale = 'Requise';
      if (!donneesExistant.profession?.trim()) e.profession = 'Requise';
      if (!donneesExistant.adresse?.trim()) e.adresse = 'Requise';
    }
    if (etape === 3) {
      if (!donneesExistant.typePiece) e.typePiece = 'Requis';
      if (!donneesExistant.numeroPiece?.trim()) e.numeroPiece = 'Requis';
      if (!donneesExistant.dateDelivrance) e.dateDelivrance = 'Requise';
      if (!donneesExistant.dateExpiration) e.dateExpiration = 'Requise';
      if (!donneesExistant.lieuDelivrance?.trim()) e.lieuDelivrance = 'Requis';
    }
    if (etape === 4) {
      const tel = donneesExistant.telephone?.replace(/\D/g, '') || '';
      if (tel.length !== 9 || !/^[6-9]/.test(tel)) e.telephone = 'Numéro invalide';
      if (!donneesExistant.codeBanque?.trim()) e.codeBanque = 'Requis';
      if (!donneesExistant.codeGuichet?.trim()) e.codeGuichet = 'Requis';
      if (!donneesExistant.numeroCompte?.trim()) e.numeroCompte = 'Requis';
      if (!donneesExistant.cleRIB?.trim()) e.cleRIB = 'Requis';
    }
    setErreursExistant(e);
    return Object.keys(e).length === 0;
  }

  function allerSuivantExistant() {
    if (!validerEtapeExistant(etapeExistant)) return;
    if (etapeExistant === 4) { gererLiaisonCompteExistant(); return; }
    const n = etapeExistant + 1;
    setEtapeExistant(n);
    Animated.timing(progExistantAnim, { toValue: n / 4, duration: 350, useNativeDriver: false }).start();
  }

  function allerPrecedentExistant() {
    if (etapeExistant === 1) { setMode(null); return; }
    const n = etapeExistant - 1;
    setEtapeExistant(n);
    Animated.timing(progExistantAnim, { toValue: n / 4, duration: 350, useNativeDriver: false }).start();
  }

  async function gererLiaisonCompteExistant() {
    setChargement(true);
    try {
      Alert.alert('Demande envoyée', 'Votre demande de rattachement a été transmise. Notre équipe vous contactera dans les 24h.');
      router.replace('/(auth)/connexion');
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally { setChargement(false); }
  }

  function validerEtape(): boolean {
    const e: Record<string, string> = {};
    if (etape === 1) {
      if (!donnees.prenom?.trim()) e.prenom = 'Le prénom est requis';
      if (!donnees.nom?.trim()) e.nom = 'Le nom est requis';
      if (!donnees.dateNaissance) e.dateNaissance = 'La date de naissance est requise';
    }
    if (etape === 2) {
      const tel = donnees.telephone?.replace(/\D/g, '') || '';
      if (tel.length !== 9 || !/^[6-9]/.test(tel)) e.telephone = 'Numéro invalide (ex: 6 77 71 69 18)';
      const pin = donnees.motDePasse || '';
      if (!/^\d{4}$/.test(pin)) e.motDePasse = 'Le code PIN doit contenir exactement 4 chiffres';
      if (pin !== confirmation) e.confirmation = 'Les codes PIN ne correspondent pas';
      const email = donnees.email?.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Adresse email invalide';
    }
    if (etape === 3) {
      if (!donnees.agenceCode) e.agenceCode = 'Choisissez votre agence MoneyLand';
    }
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  function allerSuivant() {
    if (!validerEtape()) return;
    if (etape === 4) { gererInscription(); return; }
    const n = etape + 1;
    setEtape(n);
    Animated.timing(progressAnim, { toValue: n / 4, duration: 350, useNativeDriver: false }).start();
  }

  function allerPrecedent() {
    if (mode === 'existant') { setMode(null); return; }
    if (mode === 'nouveau' && etape === 1) { setMode(null); return; }
    if (etape === 1) { router.back(); return; }
    const n = etape - 1;
    setEtape(n);
    Animated.timing(progressAnim, { toValue: n / 4, duration: 350, useNativeDriver: false }).start();
  }

  async function gererInscription() {
    setChargement(true);
    try {
      await inscrire(donnees as DonneesInscription);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally { setChargement(false); }
  }

  // ── Écran de choix initial ──
  if (mode === null) {
    return (
      <View style={s.conteneur}>
        <FormesDecoratives couleur={C.primaire} />
        <StatusBar barStyle="light-content" backgroundColor={C.primaire} />
        <LinearGradient colors={DegradeVert} style={s.enteteGradient}>
          <TouchableOpacity style={s.retourGradient} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={s.enteteTextes}>
            <Text style={s.enteteTitreGradient}>Créer un compte</Text>
            <Text style={s.enteteEtapeGradient}>Bienvenue sur Moneyland</Text>
          </View>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <ScrollView contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
          <Text style={s.titreSection}>Avez-vous déjà un compte bancaire Moneyland ?</Text>
          <Text style={s.sousTitreSection}>
            Si vous êtes déjà client, vous pouvez relier votre compte existant.
          </Text>

          <TouchableOpacity style={s.choixCard} onPress={() => setMode('existant')} activeOpacity={0.85}>
            <View style={[s.choixIconeBox, { backgroundColor: C.primaire + '12' }]}>
              <Ionicons name="business-outline" size={26} color={C.primaire} />
            </View>
            <View style={s.choixTextes}>
              <Text style={s.choixTitre}>Oui, j'ai déjà un compte</Text>
              <Text style={s.choixDesc}>Relier mon compte bancaire existant</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity style={s.choixCard} onPress={() => setMode('nouveau')} activeOpacity={0.85}>
            <View style={[s.choixIconeBox, { backgroundColor: C.primaire + '12' }]}>
              <Ionicons name="person-add-outline" size={26} color={C.primaire} />
            </View>
            <View style={s.choixTextes}>
              <Text style={s.choixTitre}>Non, je suis nouveau</Text>
              <Text style={s.choixDesc}>Créer un nouveau compte membre</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace('/(auth)/connexion')} style={s.lienConnexion}>
            <Text style={s.texteConnexion}>
              Déjà membre ?{' '}
              <Text style={s.accentConnexion}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── Formulaire compte bancaire existant (multi-étapes) ──
  if (mode === 'existant') {
    const ETAPES_EX = [
      { label: 'Identité',  icone: 'person-outline'    },
      { label: 'Profil',    icone: 'briefcase-outline'  },
      { label: 'Pièce',     icone: 'id-card-outline'   },
      { label: 'Banque',    icone: 'card-outline'       },
    ] as const;

    const TITRES_EX = [
      { titre: 'Qui êtes-vous ?',     sous: 'Renseignez votre état civil' },
      { titre: 'Votre profil',         sous: 'Situation et adresse de résidence' },
      { titre: "Pièce d'identité",     sous: 'Document officiel en cours de validité' },
      { titre: 'Coordonnées & RIB',    sous: 'Numéro de téléphone et infos bancaires' },
    ];

    const largeurBarreEx = progExistantAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

    return (
      <View style={s.conteneur}>
        <FormesDecoratives couleur={C.primaire} />
        <StatusBar barStyle="light-content" backgroundColor={C.primaire} />
        <LinearGradient colors={DegradeVert} style={s.enteteGradient}>
          <TouchableOpacity style={s.retourGradient} onPress={allerPrecedentExistant}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={s.enteteTextes}>
            <Text style={s.enteteTitreGradient}>Compte existant</Text>
            <Text style={s.enteteEtapeGradient}>Étape {etapeExistant} sur 4</Text>
          </View>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <View style={s.indicateurConteneur}>
          {ETAPES_EX.map((e, i) => {
            const n = i + 1;
            const actif = etapeExistant >= n;
            const fait = etapeExistant > n;
            return (
              <React.Fragment key={n}>
                <View style={[s.etapeCercle, actif && s.etapeCercleActif]}>
                  {fait
                    ? <Ionicons name="checkmark" size={14} color="#fff" />
                    : <Ionicons name={e.icone as any} size={14} color={actif ? '#fff' : C.texteFaible} />}
                </View>
                {i < 3 && (
                  <View style={s.etapeLigne}>
                    <Animated.View style={[s.etapeLigneProgres, { width: fait ? '100%' : '0%' }]} />
                  </View>
                )}
              </React.Fragment>
            );
          })}
        </View>
        <View style={s.etapeLabels}>
          {ETAPES_EX.map(e => (
            <Text key={e.label} style={[s.etapeLabel, { width: 'auto', flex: 1, textAlign: 'center' }]}>{e.label}</Text>
          ))}
        </View>

        <View style={s.exBarreTrack}>
          <Animated.View style={[s.exBarreFill, { width: largeurBarreEx }]} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu}
            showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">

            <Text style={s.titreSection}>{TITRES_EX[etapeExistant - 1].titre}</Text>
            <Text style={s.sousTitreSection}>{TITRES_EX[etapeExistant - 1].sous}</Text>

            {etapeExistant === 1 && (
              <View>
                <View style={s.rangeeChamps}>
                  <View style={{ flex: 1 }}>
                    <ChampSaisie label="Prénom" icone="person-outline" value={donneesExistant.prenom || ''}
                      onChangeText={v => setChampExistant('prenom', v)} erreur={erreursExistant.prenom}
                      placeholder="Jean-Pierre" autoCapitalize="words" />
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <ChampSaisie label="Nom" icone="person-outline" value={donneesExistant.nom || ''}
                      onChangeText={v => setChampExistant('nom', v)} erreur={erreursExistant.nom}
                      placeholder="Kamga" autoCapitalize="words" />
                  </View>
                </View>

                <Text style={s.labelDate}>Date de naissance</Text>
                <TouchableOpacity style={[s.champDate, erreursExistant.dateNaissance && { borderColor: C.erreur }]}
                  onPress={() => setCalDoc('naissance')} activeOpacity={0.7}>
                  <Ionicons name="calendar-outline" size={20} color={C.texteFaible} style={{ marginRight: 10 }} />
                  <Text style={[s.texteDate, !donneesExistant.dateNaissance && { color: C.texteFaible }]}>
                    {donneesExistant.dateNaissance || 'JJ / MM / AAAA'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={C.texteFaible} />
                </TouchableOpacity>
                {erreursExistant.dateNaissance && <Text style={s.texteErreur}>{erreursExistant.dateNaissance}</Text>}

                <ChampSaisie label="Lieu de naissance" icone="location-outline" value={donneesExistant.lieuNaissance || ''}
                  onChangeText={v => setChampExistant('lieuNaissance', v)} erreur={erreursExistant.lieuNaissance}
                  placeholder="Ex : Bafoussam" autoCapitalize="words" />
                <ChampSaisie label="Nationalité" icone="flag-outline" value={donneesExistant.nationalite || ''}
                  onChangeText={v => setChampExistant('nationalite', v)} erreur={erreursExistant.nationalite}
                  placeholder="Ex : Camerounaise" autoCapitalize="words" />
              </View>
            )}

            {etapeExistant === 2 && (
              <View>
                <Text style={s.labelDate}>Situation matrimoniale</Text>
                <View style={s.exPillsGrille}>
                  {SITUATIONS.map(sit => (
                    <TouchableOpacity key={sit}
                      style={[s.exPill, donneesExistant.situationMatrimoniale === sit && s.exPillActif]}
                      onPress={() => setChampExistant('situationMatrimoniale', sit)}>
                      <Text style={[s.exPillTxt, donneesExistant.situationMatrimoniale === sit && { color: '#fff' }]}>{sit}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {erreursExistant.situationMatrimoniale && <Text style={s.texteErreur}>{erreursExistant.situationMatrimoniale}</Text>}

                <ChampSaisie label="Profession / Activité" icone="briefcase-outline" value={donneesExistant.profession || ''}
                  onChangeText={v => setChampExistant('profession', v)} erreur={erreursExistant.profession}
                  placeholder="Ex : Enseignant, Commerçant…" autoCapitalize="words" />
                <ChampSaisie label="Adresse de résidence" icone="home-outline" value={donneesExistant.adresse || ''}
                  onChangeText={v => setChampExistant('adresse', v)} erreur={erreursExistant.adresse}
                  placeholder="Quartier, Ville" autoCapitalize="words" />
              </View>
            )}

            {etapeExistant === 3 && (
              <View>
                <Text style={s.labelDate}>Type de pièce</Text>
                <View style={s.exPillsGrille}>
                  {TYPES_PIECE.map(tp => (
                    <TouchableOpacity key={tp}
                      style={[s.exPill, donneesExistant.typePiece === tp && s.exPillActif]}
                      onPress={() => setChampExistant('typePiece', tp)}>
                      <Text style={[s.exPillTxt, donneesExistant.typePiece === tp && { color: '#fff' }]}>{tp}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {erreursExistant.typePiece && <Text style={s.texteErreur}>{erreursExistant.typePiece}</Text>}

                <ChampSaisie label="Numéro de la pièce" icone="barcode-outline" value={donneesExistant.numeroPiece || ''}
                  onChangeText={v => setChampExistant('numeroPiece', v.toUpperCase())} erreur={erreursExistant.numeroPiece}
                  placeholder="Ex : 123456789" autoCapitalize="characters" />

                <View style={s.rangeeChamps}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.labelDate}>Délivrance</Text>
                    <TouchableOpacity style={[s.champDate, erreursExistant.dateDelivrance && { borderColor: C.erreur }]}
                      onPress={() => setCalDoc('delivrance')} activeOpacity={0.7}>
                      <Ionicons name="calendar-outline" size={18} color={C.texteFaible} style={{ marginRight: 8 }} />
                      <Text style={[s.texteDate, { fontSize: 13 }, !donneesExistant.dateDelivrance && { color: C.texteFaible }]}>
                        {donneesExistant.dateDelivrance || 'JJ/MM/AAAA'}
                      </Text>
                    </TouchableOpacity>
                    {erreursExistant.dateDelivrance && <Text style={s.texteErreur}>{erreursExistant.dateDelivrance}</Text>}
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.labelDate}>Expiration</Text>
                    <TouchableOpacity style={[s.champDate, erreursExistant.dateExpiration && { borderColor: C.erreur }]}
                      onPress={() => setCalDoc('expiration')} activeOpacity={0.7}>
                      <Ionicons name="calendar-outline" size={18} color={C.texteFaible} style={{ marginRight: 8 }} />
                      <Text style={[s.texteDate, { fontSize: 13 }, !donneesExistant.dateExpiration && { color: C.texteFaible }]}>
                        {donneesExistant.dateExpiration || 'JJ/MM/AAAA'}
                      </Text>
                    </TouchableOpacity>
                    {erreursExistant.dateExpiration && <Text style={s.texteErreur}>{erreursExistant.dateExpiration}</Text>}
                  </View>
                </View>

                <ChampSaisie label="Lieu de délivrance" icone="location-outline" value={donneesExistant.lieuDelivrance || ''}
                  onChangeText={v => setChampExistant('lieuDelivrance', v)} erreur={erreursExistant.lieuDelivrance}
                  placeholder="Ex : Préfecture de Bafoussam" autoCapitalize="words" />
              </View>
            )}

            {etapeExistant === 4 && (
              <View>
                <ChampSaisie label="Téléphone principal" icone="call-outline" value={donneesExistant.telephone || ''}
                  onChangeText={v => setChampExistant('telephone', formaterTelephone(v))}
                  keyboardType="phone-pad" erreur={erreursExistant.telephone} placeholder="6 XX XX XX XX" />
                <ChampSaisie label="Téléphone secondaire (optionnel)" icone="call-outline" value={donneesExistant.telephoneSecondaire || ''}
                  onChangeText={v => setChampExistant('telephoneSecondaire', formaterTelephone(v))}
                  keyboardType="phone-pad" placeholder="6 XX XX XX XX" />

                <View style={s.exRibTitre}>
                  <Ionicons name="card-outline" size={15} color={C.primaire} />
                  <Text style={s.exRibTitreTxt}>Coordonnées bancaires (RIB)</Text>
                </View>
                <View style={s.exInfoRib}>
                  <Ionicons name="information-circle-outline" size={15} color={C.primaire} />
                  <Text style={s.exInfoRibTxt}>Ces informations figurent sur votre relevé de compte ou carnet bancaire Moneyland.</Text>
                </View>

                <View style={s.rangeeChamps}>
                  <View style={{ flex: 1 }}>
                    <ChampSaisie label="Code banque" icone="business-outline" value={donneesExistant.codeBanque || ''}
                      onChangeText={v => setChampExistant('codeBanque', v.replace(/\D/g, '').slice(0, 5))}
                      keyboardType="number-pad" erreur={erreursExistant.codeBanque} placeholder="XXXXX" />
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <ChampSaisie label="Code guichet" icone="git-branch-outline" value={donneesExistant.codeGuichet || ''}
                      onChangeText={v => setChampExistant('codeGuichet', v.replace(/\D/g, '').slice(0, 5))}
                      keyboardType="number-pad" erreur={erreursExistant.codeGuichet} placeholder="XXXXX" />
                  </View>
                </View>
                <View style={s.rangeeChamps}>
                  <View style={{ flex: 2 }}>
                    <ChampSaisie label="Numéro de compte" icone="card-outline" value={donneesExistant.numeroCompte || ''}
                      onChangeText={v => setChampExistant('numeroCompte', v.replace(/\D/g, '').slice(0, 11))}
                      keyboardType="number-pad" erreur={erreursExistant.numeroCompte} placeholder="XXXXXXXXXXX" />
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <ChampSaisie label="Clé RIB" icone="key-outline" value={donneesExistant.cleRIB || ''}
                      onChangeText={v => setChampExistant('cleRIB', v.replace(/\D/g, '').slice(0, 2))}
                      keyboardType="number-pad" erreur={erreursExistant.cleRIB} placeholder="XX" />
                  </View>
                </View>
              </View>
            )}

            <SelecteurDate visible={calDoc === 'naissance'} onFermer={() => setCalDoc(null)}
              onValider={d => { setChampExistant('dateNaissance', d); setCalDoc(null); }} />
            <SelecteurDate visible={calDoc === 'delivrance'} onFermer={() => setCalDoc(null)}
              onValider={d => { setChampExistant('dateDelivrance', d); setCalDoc(null); }} />
            <SelecteurDate visible={calDoc === 'expiration'} onFermer={() => setCalDoc(null)}
              onValider={d => { setChampExistant('dateExpiration', d); setCalDoc(null); }} />

            <BoutonPrincipal titre={etapeExistant === 4 ? 'Envoyer la demande' : 'Continuer'}
              onPress={allerSuivantExistant} chargement={etapeExistant === 4 && chargement} style={s.boutonSuivant} />
            <BoutonPrincipal titre={etapeExistant === 1 ? 'Retour au choix' : 'Étape précédente'}
              onPress={allerPrecedentExistant} variante="contour" style={s.boutonRetour} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={s.conteneur}>
      <FormesDecoratives couleur={C.primaire} />
      <StatusBar barStyle="light-content" backgroundColor={C.primaire} />
      <LinearGradient colors={DegradeVert} style={s.enteteGradient}>
        <TouchableOpacity style={s.retourGradient} onPress={allerPrecedent}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={s.enteteTextes}>
          <Text style={s.enteteTitreGradient}>Nouveau compte</Text>
          <Text style={s.enteteEtapeGradient}>Étape {etape} sur 4</Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <View style={s.indicateurConteneur}>
        {[1, 2, 3, 4].map((n, i) => (
          <React.Fragment key={n}>
            <View style={[s.etapeCercle, etape >= n && s.etapeCercleActif]}>
              {etape > n
                ? <Ionicons name="checkmark" size={16} color="#fff" />
                : <Text style={[s.etapeNum, etape >= n && { color: '#fff' }]}>{n}</Text>
              }
            </View>
            {i < 3 && (
              <View style={s.etapeLigne}>
                <Animated.View style={[s.etapeLigneProgres, { width: etape > n ? '100%' : '0%' }]} />
              </View>
            )}
          </React.Fragment>
        ))}
      </View>
      <View style={s.etapeLabels}>
        <Text style={s.etapeLabel}>Identité</Text>
        <Text style={s.etapeLabel}>Sécurité</Text>
        <Text style={s.etapeLabel}>Agence</Text>
        <Text style={s.etapeLabel}>Compte</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu}
          showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}>

          {etape === 1 && (
            <View>
              <Text style={s.titreSection}>Informations personnelles</Text>
              <Text style={s.sousTitreSection}>Renseignez vos informations d'identité</Text>

              <ChampSaisie label="Prénom" icone="person-outline" value={donnees.prenom || ''}
                onChangeText={v => setChamp('prenom', v)} erreur={erreurs.prenom}
                placeholder="Ex : Jean-Pierre" autoCapitalize="words" />
              <ChampSaisie label="Nom de famille" icone="person-outline" value={donnees.nom || ''}
                onChangeText={v => setChamp('nom', v)} erreur={erreurs.nom}
                placeholder="Ex : Kamga" autoCapitalize="words" />

              <TouchableOpacity
                style={[s.champDate, erreurs.dateNaissance && { borderColor: C.erreur }]}
                onPress={() => setAfficherCalendrier(true)} activeOpacity={0.8}>
                <View style={[s.champDateIcone, donnees.dateNaissance ? { backgroundColor: C.primaire + '12' } : {}]}>
                  <Ionicons name="calendar-outline" size={18} color={donnees.dateNaissance ? C.primaire : '#BDBDBD'} />
                </View>
                <View style={s.champDateTextes}>
                  <Text style={s.champDateLabel}>Date de naissance</Text>
                  {donnees.dateNaissance ? (
                    <Text style={s.champDateValeur}>{donnees.dateNaissance}</Text>
                  ) : (
                    <Text style={s.champDatePlaceholder}>JJ / MM / AAAA</Text>
                  )}
                </View>
                <Ionicons name="chevron-down" size={16} color="#BDBDBD" />
              </TouchableOpacity>
              {erreurs.dateNaissance && (
                <View style={s.erreurDateLigne}>
                  <Ionicons name="alert-circle" size={13} color={C.erreur} />
                  <Text style={[s.texteErreur, { marginBottom: 0, marginLeft: 0 }]}>{erreurs.dateNaissance}</Text>
                </View>
              )}

              <SelecteurDate visible={afficherCalendrier} onFermer={() => setAfficherCalendrier(false)}
                onValider={date => setChamp('dateNaissance', date)} />

            </View>
          )}

          {etape === 2 && (
            <View>
              <Text style={s.titreSection}>Sécurité du compte</Text>
              <Text style={s.sousTitreSection}>Protégez votre compte et ajoutez vos coordonnées</Text>

              <ChampSaisie label="Numéro de téléphone" icone="call-outline" value={donnees.telephone || ''}
                onChangeText={v => setChamp('telephone', formaterTelephone(v))}
                keyboardType="phone-pad" erreur={erreurs.telephone} placeholder="6 XX XX XX XX" />

              <ChampSaisie label="Code PIN (4 chiffres)" icone="lock-closed-outline" value={donnees.motDePasse || ''}
                onChangeText={v => setChamp('motDePasse', v.replace(/\D/g, '').slice(0, 4))} estMotDePasse
                keyboardType="number-pad"
                erreur={erreurs.motDePasse} placeholder="• • • •" />
              <ChampSaisie label="Confirmer le code PIN" icone="lock-closed-outline" value={confirmation}
                onChangeText={v => setConfirmation(v.replace(/\D/g, '').slice(0, 4))} estMotDePasse
                keyboardType="number-pad"
                erreur={erreurs.confirmation} placeholder="• • • •" />

              <ChampSaisie label="Adresse email (facultatif)" icone="mail-outline" value={donnees.email || ''}
                onChangeText={v => setChamp('email', v)} erreur={erreurs.email}
                keyboardType="email-address" autoCapitalize="none"
                placeholder="exemple@email.com" />
              <Text style={s.aideEmail}>
                L'email sert à recevoir vos relevés. Vous pourrez l'ajouter plus tard.
              </Text>
            </View>
          )}

          {etape === 3 && (
            <View>
              <Text style={s.titreSection}>Votre agence</Text>
              <Text style={s.sousTitreSection}>
                Nous calculons l'agence la plus proche de vous. Vous pouvez la modifier.
              </Text>
              <SelecteurAgenceCarte
                valeur={donnees.agenceCode}
                onChange={code => setChamp('agenceCode', code)}
                erreur={erreurs.agenceCode}
              />
            </View>
          )}

          {etape === 4 && (
            <View>
              <Text style={s.titreSection}>Type de compte</Text>
              <Text style={s.sousTitreSection}>Sélectionnez votre profil d'adhésion à Moneyland</Text>

              <View style={s.typesGrille}>
                {TYPES_COMPTE.map(type => {
                  const selectionne = donnees.typeCompte === type.valeur;
                  return (
                    <TouchableOpacity key={type.valeur}
                      style={[s.typeCard, selectionne && s.typeCardSelectionne]}
                      onPress={() => setChamp('typeCompte', type.valeur)} activeOpacity={0.8}>
                      <View style={[s.typeIconeConteneur, selectionne && s.typeIconeContSelectionne]}>
                        <Ionicons name={type.icone} size={28} color={selectionne ? '#fff' : C.primaire} />
                      </View>
                      <Text style={[s.typeNom, selectionne && { color: C.primaire }]}>{type.valeur}</Text>
                      <Text style={s.typeDesc}>{type.desc}</Text>
                      {selectionne && (
                        <View style={s.typeCoche}>
                          <Ionicons name="checkmark-circle" size={20} color={C.primaire} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={s.resumeConteneur}>
                <Text style={s.resumeTitre}>Récapitulatif</Text>
                <View style={s.resumeLigne}>
                  <Text style={s.resumeLabel}>Prénom & Nom</Text>
                  <Text style={s.resumeValeur}>{donnees.prenom} {donnees.nom}</Text>
                </View>
                <View style={s.resumeLigne}>
                  <Text style={s.resumeLabel}>Téléphone</Text>
                  <Text style={s.resumeValeur}>{donnees.telephone}</Text>
                </View>
                <View style={s.resumeLigne}>
                  <Text style={s.resumeLabel}>Naissance</Text>
                  <Text style={s.resumeValeur}>{donnees.dateNaissance}</Text>
                </View>
                <View style={s.resumeLigne}>
                  <Text style={s.resumeLabel}>Agence</Text>
                  <Text style={s.resumeValeur}>
                    {AGENCES_OUVERTES.find(a => a.code === donnees.agenceCode)?.nom ?? '—'}
                  </Text>
                </View>
                <View style={s.resumeLigne}>
                  <Text style={s.resumeLabel}>Type</Text>
                  <Text style={[s.resumeValeur, { color: C.primaire, fontWeight: '700' }]}>{donnees.typeCompte}</Text>
                </View>
              </View>
            </View>
          )}

          <BoutonPrincipal titre={etape === 4 ? 'Créer mon compte' : 'Continuer'}
            onPress={allerSuivant} chargement={chargement} style={s.boutonSuivant} />

          {etape > 1 && (
            <BoutonPrincipal titre="Retour" onPress={allerPrecedent} variante="contour" style={s.boutonRetour} />
          )}

          <TouchableOpacity onPress={() => router.replace('/(auth)/connexion')} style={s.lienConnexion}>
            <Text style={s.texteConnexion}>
              Déjà membre ?{' '}
              <Text style={s.accentConnexion}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  const blanc = '#FFFFFF';
  const gris50 = '#FAFAFA';
  const gris100 = '#F5F5F5';
  const gris200 = '#EEEEEE';
  const gris400 = '#BDBDBD';
  const gris600 = '#757575';
  const noir = '#1A1A1A';
  const vert = C.primaire;

  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: blanc },

    enteteGradient: {
      flexDirection: 'row', alignItems: 'center',
      paddingTop: Platform.OS === 'ios' ? 56 : 44,
      paddingBottom: 20, paddingHorizontal: 16,
    },
    retourGradient: {
      width: 40, height: 40, justifyContent: 'center', alignItems: 'center',
      borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)',
    },
    enteteTextes: { flex: 1, alignItems: 'center' },
    enteteTitreGradient: { color: '#fff', fontSize: 18, fontWeight: '700' },
    enteteEtapeGradient: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 2 },

    indicateurConteneur: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 40, paddingTop: 18, paddingBottom: 4, backgroundColor: blanc,
    },
    etapeCercle: {
      width: 32, height: 32, borderRadius: 16,
      borderWidth: 1.5, borderColor: gris200, backgroundColor: blanc,
      justifyContent: 'center', alignItems: 'center',
    },
    etapeCercleActif: { backgroundColor: vert, borderColor: vert },
    etapeNum: { fontSize: 13, fontWeight: '700', color: gris400 },
    etapeLigne: { flex: 1, height: 1.5, backgroundColor: gris200, marginHorizontal: 6, overflow: 'hidden' },
    etapeLigneProgres: { height: '100%', backgroundColor: vert },
    etapeLabels: {
      flexDirection: 'row', justifyContent: 'space-between',
      paddingHorizontal: 22, marginBottom: 6, backgroundColor: blanc,
    },
    etapeLabel: { fontSize: 10, color: gris600, fontWeight: '500', width: 60, textAlign: 'center' },

    scroll: { flex: 1, backgroundColor: blanc },
    scrollContenu: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 },

    titreSection: { fontSize: 22, fontWeight: '800', color: noir, marginBottom: 6 },
    sousTitreSection: { fontSize: 14, color: gris600, marginBottom: 28, lineHeight: 21 },

    labelDate: { fontSize: 13, fontWeight: '600', color: gris600, marginBottom: 8 },
    champDate: {
      flexDirection: 'row', alignItems: 'center',
      borderWidth: 1, borderColor: gris200, borderRadius: 16,
      paddingHorizontal: 14, minHeight: 56, backgroundColor: blanc, marginBottom: 6,
    },
    champDateIcone: {
      width: 34, height: 34, borderRadius: 10,
      backgroundColor: gris100, justifyContent: 'center', alignItems: 'center',
      marginRight: 12,
    },
    champDateTextes: { flex: 1, justifyContent: 'center' },
    champDateLabel: { fontSize: 11, fontWeight: '600', color: gris600, letterSpacing: 0.2 },
    champDateValeur: { fontSize: 15, fontWeight: '500', color: noir, marginTop: 1 },
    champDatePlaceholder: { fontSize: 15, color: '#BDBDBD', marginTop: 1 },
    erreurDateLigne: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, marginLeft: 6, marginBottom: 14 },
    texteDate: { flex: 1, fontSize: 15, color: noir },
    texteErreur: { color: C.erreur, fontSize: 12, marginBottom: 14, marginLeft: 4 },
    aideEmail: { fontSize: 12, color: gris600, marginTop: -6, marginBottom: 12, marginLeft: 4, lineHeight: 17 },

    forceConteneur: { flexDirection: 'row', alignItems: 'center', marginTop: -8, marginBottom: 18, gap: 6 },
    forceLabel: { fontSize: 12, color: gris600, marginRight: 4 },
    forceBarre: { flex: 1, height: 4, borderRadius: 2, backgroundColor: gris200 },
    forceTexte: { fontSize: 12, color: gris600, marginLeft: 4, width: 40 },

    typesGrille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
    typeCard: {
      width: (width - 60) / 2, borderRadius: 18, padding: 16,
      borderWidth: 1, borderColor: gris200, backgroundColor: blanc,
      alignItems: 'center', position: 'relative',
    },
    typeCardSelectionne: { borderColor: vert, backgroundColor: vert + '08' },
    typeIconeConteneur: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: vert + '10', justifyContent: 'center', alignItems: 'center', marginBottom: 10,
    },
    typeIconeContSelectionne: { backgroundColor: vert },
    typeNom: { fontSize: 14, fontWeight: '700', color: noir, marginBottom: 4, textAlign: 'center' },
    typeDesc: { fontSize: 11, color: gris600, textAlign: 'center', lineHeight: 16 },
    typeCoche: { position: 'absolute', top: 10, right: 10 },

    resumeConteneur: {
      borderRadius: 18, backgroundColor: gris50,
      borderWidth: 1, borderColor: gris200, padding: 16, marginBottom: 24,
    },
    resumeTitre: { fontSize: 14, fontWeight: '700', color: noir, marginBottom: 12 },
    resumeLigne: {
      flexDirection: 'row', justifyContent: 'space-between',
      paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: gris200,
    },
    resumeLabel: { fontSize: 13, color: gris600 },
    resumeValeur: { fontSize: 13, color: noir, fontWeight: '600' },

    choixCard: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: blanc,
      borderRadius: 18, padding: 16, marginBottom: 12,
      borderWidth: 1, borderColor: gris200, gap: 14,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1,
    },
    choixIconeBox: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
    choixTextes: { flex: 1 },
    choixTitre: { fontSize: 15, fontWeight: '700', color: noir, marginBottom: 3 },
    choixDesc: { fontSize: 12, color: gris600, lineHeight: 17 },

    rangeeChamps: { flexDirection: 'row' },
    boutonSuivant: { marginTop: 12, marginBottom: 12 },
    boutonRetour: { marginBottom: 8 },
    lienConnexion: { alignItems: 'center', paddingVertical: 16 },
    texteConnexion: { fontSize: 14, color: gris600 },
    accentConnexion: { color: vert, fontWeight: '700' },

    exBarreTrack: { height: 2, backgroundColor: gris200 },
    exBarreFill: { height: 2, backgroundColor: vert },
    exPillsGrille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
    exPill: {
      paddingHorizontal: 16, paddingVertical: 10,
      borderRadius: 24, borderWidth: 1, borderColor: gris200, backgroundColor: gris50,
    },
    exPillActif: { backgroundColor: vert, borderColor: vert },
    exPillTxt: { fontSize: 13, fontWeight: '600', color: gris600 },
    exRibTitre: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      marginTop: 16, marginBottom: 10, paddingBottom: 10, borderBottomWidth: 0.5, borderBottomColor: gris200,
    },
    exRibTitreTxt: { fontSize: 14, fontWeight: '700', color: noir },
    exInfoRib: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 8,
      backgroundColor: vert + '08', borderRadius: 12, padding: 12, marginBottom: 16,
    },
    exInfoRibTxt: { flex: 1, fontSize: 12, color: vert, lineHeight: 17 },
  });
}
