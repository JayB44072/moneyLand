import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  TouchableOpacity,
  Animated,
  Platform,
  Alert,
  Dimensions,
} from 'react-native';
import SelecteurDate from '../../components/SelecteurDate';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Couleurs, DegradeVert } from '../../constants/couleurs';
import { useAuth } from '../../contexts/AuthContext';
import ChampSaisie from '../../components/ChampSaisie';
import BoutonPrincipal from '../../components/BoutonPrincipal';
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
  // Identité
  prenom: string;
  nom: string;
  dateNaissance: string;
  lieuNaissance: string;
  nationalite: string;
  situationMatrimoniale: string;
  profession: string;
  adresse: string;
  // Pièce d'identité
  typePiece: string;
  numeroPiece: string;
  dateDelivrance: string;
  dateExpiration: string;
  lieuDelivrance: string;
  // Coordonnées
  telephone: string;
  telephoneSecondaire: string;
  // RIB
  codeBanque: string;
  codeGuichet: string;
  numeroCompte: string;
  cleRIB: string;
}

export default function EcranInscription() {
  const router = useRouter();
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

  // Sélecteur date
  const [afficherCalendrier, setAfficherCalendrier] = useState(false);

  function setChamp<K extends keyof DonneesInscription>(cle: K, val: DonneesInscription[K]) {
    setDonnees(d => ({ ...d, [cle]: val }));
    setErreurs(e => ({ ...e, [cle]: '' }));
  }

  function setChampExistant<K extends keyof DonneesExistant>(cle: K, val: string) {
    setDonneesExistant(d => ({ ...d, [cle]: val }));
    setErreursExistant(e => ({ ...e, [cle]: '' }));
  }

  function validerExistant(): boolean {
    const e: Record<string, string> = {};
    if (!donneesExistant.prenom?.trim()) e.prenom = 'Requis';
    if (!donneesExistant.nom?.trim()) e.nom = 'Requis';
    if (!donneesExistant.dateNaissance) e.dateNaissance = 'Requise';
    if (!donneesExistant.lieuNaissance?.trim()) e.lieuNaissance = 'Requis';
    if (!donneesExistant.nationalite?.trim()) e.nationalite = 'Requise';
    if (!donneesExistant.situationMatrimoniale) e.situationMatrimoniale = 'Requise';
    if (!donneesExistant.profession?.trim()) e.profession = 'Requise';
    if (!donneesExistant.adresse?.trim()) e.adresse = 'Requise';
    if (!donneesExistant.typePiece) e.typePiece = 'Requis';
    if (!donneesExistant.numeroPiece?.trim()) e.numeroPiece = 'Requis';
    if (!donneesExistant.dateDelivrance) e.dateDelivrance = 'Requise';
    if (!donneesExistant.dateExpiration) e.dateExpiration = 'Requise';
    if (!donneesExistant.lieuDelivrance?.trim()) e.lieuDelivrance = 'Requis';
    const tel = donneesExistant.telephone?.replace(/\D/g, '') || '';
    if (tel.length !== 9 || !/^[6-9]/.test(tel)) e.telephone = 'Numéro invalide';
    if (!donneesExistant.codeBanque?.trim()) e.codeBanque = 'Requis';
    if (!donneesExistant.codeGuichet?.trim()) e.codeGuichet = 'Requis';
    if (!donneesExistant.numeroCompte?.trim()) e.numeroCompte = 'Requis';
    if (!donneesExistant.cleRIB?.trim()) e.cleRIB = 'Requis';
    setErreursExistant(e);
    return Object.keys(e).length === 0;
  }

  async function gererLiaisonCompteExistant() {
    if (!validerExistant()) return;
    setChargement(true);
    try {
      Alert.alert('Demande envoyée', 'Votre demande de rattachement a été transmise. Notre équipe vous contactera dans les 24h.');
      router.replace('/(auth)/connexion');
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setChargement(false);
    }
  }

  function validerEtape(): boolean {
    const e: Record<string, string> = {};
    if (etape === 1) {
      if (!donnees.prenom?.trim()) e.prenom = 'Le prénom est requis';
      if (!donnees.nom?.trim()) e.nom = 'Le nom est requis';
      if (!donnees.dateNaissance) e.dateNaissance = 'La date de naissance est requise';
      const tel = donnees.telephone?.replace(/\D/g, '') || '';
      if (tel.length !== 9 || !/^[6-9]/.test(tel)) e.telephone = 'Numéro invalide (ex: 6 77 71 69 18)';
    }
    if (etape === 2) {
      if (!donnees.motDePasse || donnees.motDePasse.length < 6) e.motDePasse = 'Minimum 6 caractères';
      if (donnees.motDePasse !== confirmation) e.confirmation = 'Les mots de passe ne correspondent pas';
    }
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  function allerSuivant() {
    if (!validerEtape()) return;
    if (etape === 3) { gererInscription(); return; }
    const n = etape + 1;
    setEtape(n);
    Animated.timing(progressAnim, { toValue: n / 3, duration: 350, useNativeDriver: false }).start();
  }

  function allerPrecedent() {
    if (mode === 'existant') { setMode(null); return; }
    if (mode === 'nouveau' && etape === 1) { setMode(null); return; }
    if (etape === 1) { router.back(); return; }
    const n = etape - 1;
    setEtape(n);
    Animated.timing(progressAnim, { toValue: n / 3, duration: 350, useNativeDriver: false }).start();
  }

  async function gererInscription() {
    setChargement(true);
    try {
      await inscrire(donnees as DonneesInscription);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setChargement(false);
    }
  }

  const largeurBarre = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  // ── Écran de choix initial ──
  if (mode === null) {
    return (
      <View style={styles.conteneur}>
        <LinearGradient colors={DegradeVert} style={styles.entete}>
          <TouchableOpacity style={styles.retour} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.enteteTextes}>
            <Text style={styles.enteteTitre}>Créer un compte</Text>
            <Text style={styles.enteteEtape}>Bienvenue sur Moneyland</Text>
          </View>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.scrollContenu} showsVerticalScrollIndicator={false}>
          <Text style={styles.titreSection}>Avez-vous déjà un compte bancaire Moneyland ?</Text>
          <Text style={styles.sousTitreSection}>
            Si vous êtes déjà client de la banque Moneyland (compte physique), vous pouvez relier votre compte existant à l'application.
          </Text>

          <TouchableOpacity style={styles.choixCard} onPress={() => setMode('existant')} activeOpacity={0.85}>
            <View style={[styles.choixIconeBox, { backgroundColor: '#E8F5E9' }]}>
              <Ionicons name="business-outline" size={30} color={Couleurs.primaire} />
            </View>
            <View style={styles.choixTextes}>
              <Text style={styles.choixTitre}>Oui, j'ai déjà un compte</Text>
              <Text style={styles.choixDesc}>Relier mon compte bancaire Moneyland existant à l'application</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.choixCard} onPress={() => setMode('nouveau')} activeOpacity={0.85}>
            <View style={[styles.choixIconeBox, { backgroundColor: '#FFF3E0' }]}>
              <Ionicons name="person-add-outline" size={30} color={Couleurs.accent} />
            </View>
            <View style={styles.choixTextes}>
              <Text style={styles.choixTitre}>Non, je suis nouveau</Text>
              <Text style={styles.choixDesc}>Créer un nouveau compte membre Moneyland</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace('/(auth)/connexion')} style={styles.lienConnexion}>
            <Text style={styles.texteConnexion}>
              Déjà membre ?{' '}
              <Text style={styles.accentConnexion}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── Formulaire compte bancaire existant ──
  if (mode === 'existant') {
    return (
      <View style={styles.conteneur}>
        <LinearGradient colors={DegradeVert} style={styles.entete}>
          <TouchableOpacity style={styles.retour} onPress={() => setMode(null)}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.enteteTextes}>
            <Text style={styles.enteteTitre}>Compte existant</Text>
            <Text style={styles.enteteEtape}>Rattacher mon compte bancaire</Text>
          </View>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContenu}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {/* ── SECTION 1 : Identité ── */}
            <View style={styles.sectionEntete}>
              <View style={styles.sectionIcone}><Ionicons name="person-outline" size={18} color={Couleurs.primaire} /></View>
              <Text style={styles.sectionTitre}>Identité personnelle</Text>
            </View>

            <View style={styles.rangeeChamps}>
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

            <Text style={styles.labelDate}>Date de naissance</Text>
            <TouchableOpacity style={[styles.champDate, erreursExistant.dateNaissance && { borderColor: Couleurs.erreur }]}
              onPress={() => setCalDoc('naissance')} activeOpacity={0.7}>
              <Ionicons name="calendar-outline" size={20} color="#AAAAAA" style={{ marginRight: 10 }} />
              <Text style={[styles.texteDate, !donneesExistant.dateNaissance && { color: '#CCCCCC' }]}>
                {donneesExistant.dateNaissance || 'JJ / MM / AAAA'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#AAAAAA" />
            </TouchableOpacity>
            {erreursExistant.dateNaissance && <Text style={styles.texteErreur}>{erreursExistant.dateNaissance}</Text>}

            <ChampSaisie label="Lieu de naissance" icone="location-outline" value={donneesExistant.lieuNaissance || ''}
              onChangeText={v => setChampExistant('lieuNaissance', v)} erreur={erreursExistant.lieuNaissance}
              placeholder="Ex : Bafoussam" autoCapitalize="words" />

            <ChampSaisie label="Nationalité" icone="flag-outline" value={donneesExistant.nationalite || ''}
              onChangeText={v => setChampExistant('nationalite', v)} erreur={erreursExistant.nationalite}
              placeholder="Ex : Camerounaise" autoCapitalize="words" />

            <Text style={styles.labelDate}>Situation matrimoniale</Text>
            <View style={styles.selecteurGrille}>
              {SITUATIONS.map(s => (
                <TouchableOpacity key={s}
                  style={[styles.selecteurPill, donneesExistant.situationMatrimoniale === s && styles.selecteurPillActif]}
                  onPress={() => setChampExistant('situationMatrimoniale', s)}>
                  <Text style={[styles.selecteurPillTexte, donneesExistant.situationMatrimoniale === s && { color: '#fff' }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {erreursExistant.situationMatrimoniale && <Text style={styles.texteErreur}>{erreursExistant.situationMatrimoniale}</Text>}

            <ChampSaisie label="Profession" icone="briefcase-outline" value={donneesExistant.profession || ''}
              onChangeText={v => setChampExistant('profession', v)} erreur={erreursExistant.profession}
              placeholder="Ex : Enseignant, Commerçant..." autoCapitalize="words" />

            <ChampSaisie label="Adresse de résidence" icone="home-outline" value={donneesExistant.adresse || ''}
              onChangeText={v => setChampExistant('adresse', v)} erreur={erreursExistant.adresse}
              placeholder="Quartier, Ville" autoCapitalize="words" />

            {/* ── SECTION 2 : Pièce d'identité ── */}
            <View style={[styles.sectionEntete, { marginTop: 8 }]}>
              <View style={styles.sectionIcone}><Ionicons name="id-card-outline" size={18} color={Couleurs.primaire} /></View>
              <Text style={styles.sectionTitre}>Pièce d'identité</Text>
            </View>

            <Text style={styles.labelDate}>Type de pièce</Text>
            <View style={styles.selecteurGrille}>
              {TYPES_PIECE.map(t => (
                <TouchableOpacity key={t}
                  style={[styles.selecteurPill, donneesExistant.typePiece === t && styles.selecteurPillActif]}
                  onPress={() => setChampExistant('typePiece', t)}>
                  <Text style={[styles.selecteurPillTexte, donneesExistant.typePiece === t && { color: '#fff' }]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {erreursExistant.typePiece && <Text style={styles.texteErreur}>{erreursExistant.typePiece}</Text>}

            <ChampSaisie label="Numéro de la pièce" icone="barcode-outline" value={donneesExistant.numeroPiece || ''}
              onChangeText={v => setChampExistant('numeroPiece', v.toUpperCase())} erreur={erreursExistant.numeroPiece}
              placeholder="Ex : 123456789" autoCapitalize="characters" />

            <View style={styles.rangeeChamps}>
              <View style={{ flex: 1 }}>
                <Text style={styles.labelDate}>Date de délivrance</Text>
                <TouchableOpacity style={[styles.champDate, erreursExistant.dateDelivrance && { borderColor: Couleurs.erreur }]}
                  onPress={() => setCalDoc('delivrance')} activeOpacity={0.7}>
                  <Ionicons name="calendar-outline" size={18} color="#AAAAAA" style={{ marginRight: 8 }} />
                  <Text style={[styles.texteDate, { fontSize: 13 }, !donneesExistant.dateDelivrance && { color: '#CCCCCC' }]}>
                    {donneesExistant.dateDelivrance || 'JJ/MM/AAAA'}
                  </Text>
                </TouchableOpacity>
                {erreursExistant.dateDelivrance && <Text style={styles.texteErreur}>{erreursExistant.dateDelivrance}</Text>}
              </View>
              <View style={{ width: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.labelDate}>Date d'expiration</Text>
                <TouchableOpacity style={[styles.champDate, erreursExistant.dateExpiration && { borderColor: Couleurs.erreur }]}
                  onPress={() => setCalDoc('expiration')} activeOpacity={0.7}>
                  <Ionicons name="calendar-outline" size={18} color="#AAAAAA" style={{ marginRight: 8 }} />
                  <Text style={[styles.texteDate, { fontSize: 13 }, !donneesExistant.dateExpiration && { color: '#CCCCCC' }]}>
                    {donneesExistant.dateExpiration || 'JJ/MM/AAAA'}
                  </Text>
                </TouchableOpacity>
                {erreursExistant.dateExpiration && <Text style={styles.texteErreur}>{erreursExistant.dateExpiration}</Text>}
              </View>
            </View>

            <ChampSaisie label="Lieu de délivrance" icone="location-outline" value={donneesExistant.lieuDelivrance || ''}
              onChangeText={v => setChampExistant('lieuDelivrance', v)} erreur={erreursExistant.lieuDelivrance}
              placeholder="Ex : Préfecture de Bafoussam" autoCapitalize="words" />

            {/* ── SECTION 3 : Coordonnées ── */}
            <View style={[styles.sectionEntete, { marginTop: 8 }]}>
              <View style={styles.sectionIcone}><Ionicons name="call-outline" size={18} color={Couleurs.primaire} /></View>
              <Text style={styles.sectionTitre}>Coordonnées téléphoniques</Text>
            </View>

            <ChampSaisie label="Téléphone principal" icone="call-outline" value={donneesExistant.telephone || ''}
              onChangeText={v => setChampExistant('telephone', formaterTelephone(v))}
              keyboardType="phone-pad" erreur={erreursExistant.telephone} placeholder="6 XX XX XX XX" />

            <ChampSaisie label="Téléphone secondaire (optionnel)" icone="call-outline" value={donneesExistant.telephoneSecondaire || ''}
              onChangeText={v => setChampExistant('telephoneSecondaire', formaterTelephone(v))}
              keyboardType="phone-pad" placeholder="6 XX XX XX XX" />

            {/* ── SECTION 4 : RIB ── */}
            <View style={[styles.sectionEntete, { marginTop: 8 }]}>
              <View style={styles.sectionIcone}><Ionicons name="card-outline" size={18} color={Couleurs.primaire} /></View>
              <Text style={styles.sectionTitre}>Coordonnées bancaires (RIB)</Text>
            </View>

            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={16} color={Couleurs.primaire} />
              <Text style={styles.infoBoxTexte}>Ces informations figurent sur votre relevé de compte ou votre carnet bancaire Moneyland.</Text>
            </View>

            <View style={styles.rangeeChamps}>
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

            <View style={styles.rangeeChamps}>
              <View style={{ flex: 2 }}>
                <ChampSaisie label="Numéro de compte" icone="card-outline" value={donneesExistant.numeroCompte || ''}
                  onChangeText={v => setChampExistant('numeroCompte', v.replace(/\D/g, '').slice(0, 11))}
                  keyboardType="number-pad" erreur={erreursExistant.numeroCompte} placeholder="XXXXXXXXXXX" />
              </View>
              <View style={{ width: 10 }} />
              <View style={{ flex: 1 }}>
                <ChampSaisie label="Clé" icone="key-outline" value={donneesExistant.cleRIB || ''}
                  onChangeText={v => setChampExistant('cleRIB', v.replace(/\D/g, '').slice(0, 2))}
                  keyboardType="number-pad" erreur={erreursExistant.cleRIB} placeholder="XX" />
              </View>
            </View>

            {/* Calendriers mutualisés */}
            <SelecteurDate visible={calDoc === 'naissance'} onFermer={() => setCalDoc(null)}
              onValider={d => { setChampExistant('dateNaissance', d); setCalDoc(null); }} />
            <SelecteurDate visible={calDoc === 'delivrance'} onFermer={() => setCalDoc(null)}
              onValider={d => { setChampExistant('dateDelivrance', d); setCalDoc(null); }} />
            <SelecteurDate visible={calDoc === 'expiration'} onFermer={() => setCalDoc(null)}
              onValider={d => { setChampExistant('dateExpiration', d); setCalDoc(null); }} />

            <BoutonPrincipal titre="Envoyer la demande" onPress={gererLiaisonCompteExistant}
              chargement={chargement} style={styles.boutonSuivant} />
            <BoutonPrincipal titre="Retour" onPress={() => setMode(null)}
              variante="contour" style={styles.boutonRetour} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={styles.conteneur}>

      {/* ── En-tête vert fixe ── */}
      <LinearGradient colors={DegradeVert} style={styles.entete}>
        <TouchableOpacity style={styles.retour} onPress={allerPrecedent}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.enteteTextes}>
          <Text style={styles.enteteTitre}>Créer un compte</Text>
          <Text style={styles.enteteEtape}>Étape {etape} sur 3</Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      {/* ── Indicateur d'étapes ── */}
      <View style={styles.indicateurConteneur}>
        {[1, 2, 3].map((n, i) => (
          <React.Fragment key={n}>
            <View style={[styles.etapeCercle, etape >= n && styles.etapeCercleActif]}>
              {etape > n
                ? <Ionicons name="checkmark" size={16} color="#fff" />
                : <Text style={[styles.etapeNum, etape >= n && { color: '#fff' }]}>{n}</Text>
              }
            </View>
            {i < 2 && (
              <View style={styles.etapeLigne}>
                <Animated.View style={[
                  styles.etapeLigneProgres,
                  { width: etape > n ? '100%' : '0%' },
                ]} />
              </View>
            )}
          </React.Fragment>
        ))}
      </View>
      <View style={styles.etapeLabels}>
        <Text style={styles.etapeLabel}>Identité</Text>
        <Text style={styles.etapeLabel}>Sécurité</Text>
        <Text style={styles.etapeLabel}>Compte</Text>
      </View>

      {/* ── Contenu ── */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContenu}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      >
        {/* ÉTAPE 1 — Identité */}
        {etape === 1 && (
          <View>
            <Text style={styles.titreSection}>Informations personnelles</Text>
            <Text style={styles.sousTitreSection}>Renseignez vos informations d'identité</Text>

            <ChampSaisie
              label="Prénom"
              icone="person-outline"
              value={donnees.prenom || ''}
              onChangeText={v => setChamp('prenom', v)}
              erreur={erreurs.prenom}
              placeholder="Ex : Jean-Pierre"
              autoCapitalize="words"
            />
            <ChampSaisie
              label="Nom de famille"
              icone="person-outline"
              value={donnees.nom || ''}
              onChangeText={v => setChamp('nom', v)}
              erreur={erreurs.nom}
              placeholder="Ex : Kamga"
              autoCapitalize="words"
            />

            {/* Champ date de naissance */}
            <Text style={styles.labelDate}>Date de naissance</Text>
            <TouchableOpacity
              style={[styles.champDate, erreurs.dateNaissance && { borderColor: Couleurs.erreur }]}
              onPress={() => setAfficherCalendrier(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="calendar-outline" size={20} color="#AAAAAA" style={{ marginRight: 10 }} />
              <Text style={[styles.texteDate, !donnees.dateNaissance && { color: '#CCCCCC' }]}>
                {donnees.dateNaissance || 'JJ / MM / AAAA'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#AAAAAA" />
            </TouchableOpacity>
            {erreurs.dateNaissance && <Text style={styles.texteErreur}>{erreurs.dateNaissance}</Text>}

            <SelecteurDate
              visible={afficherCalendrier}
              onFermer={() => setAfficherCalendrier(false)}
              onValider={date => setChamp('dateNaissance', date)}
            />

            <ChampSaisie
              label="Numéro de téléphone"
              icone="call-outline"
              value={donnees.telephone || ''}
              onChangeText={v => setChamp('telephone', formaterTelephone(v))}
              keyboardType="phone-pad"
              erreur={erreurs.telephone}
              placeholder="6 XX XX XX XX"
            />
          </View>
        )}

        {/* ÉTAPE 2 — Sécurité */}
        {etape === 2 && (
          <View>
            <Text style={styles.titreSection}>Sécurité du compte</Text>
            <Text style={styles.sousTitreSection}>Choisissez un mot de passe sécurisé</Text>

            <ChampSaisie
              label="Mot de passe"
              icone="lock-closed-outline"
              value={donnees.motDePasse || ''}
              onChangeText={v => setChamp('motDePasse', v)}
              estMotDePasse
              erreur={erreurs.motDePasse}
              placeholder="Minimum 6 caractères"
            />
            <ChampSaisie
              label="Confirmer le mot de passe"
              icone="lock-closed-outline"
              value={confirmation}
              onChangeText={setConfirmation}
              estMotDePasse
              erreur={erreurs.confirmation}
              placeholder="Répétez votre mot de passe"
            />

            {/* Indicateur force mot de passe */}
            {!!donnees.motDePasse && (
              <View style={styles.forceConteneur}>
                <Text style={styles.forceLabel}>Force :</Text>
                {(['Faible', 'Moyen', 'Fort'] as const).map((niveau, i) => {
                  const force = (donnees.motDePasse?.length || 0) >= 6
                    ? (donnees.motDePasse?.length || 0) >= 10 ? 3 : 2 : 1;
                  return (
                    <View
                      key={niveau}
                      style={[
                        styles.forceBarre,
                        i < force && { backgroundColor: force === 1 ? Couleurs.erreur : force === 2 ? '#FF6F00' : Couleurs.succes },
                      ]}
                    />
                  );
                })}
                <Text style={styles.forceTexte}>
                  {(donnees.motDePasse?.length || 0) >= 10 ? 'Fort' : (donnees.motDePasse?.length || 0) >= 6 ? 'Moyen' : 'Faible'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ÉTAPE 3 — Type de compte */}
        {etape === 3 && (
          <View>
            <Text style={styles.titreSection}>Type de compte</Text>
            <Text style={styles.sousTitreSection}>Sélectionnez votre profil d'adhésion à Moneyland</Text>

            <View style={styles.typesGrille}>
              {TYPES_COMPTE.map(type => {
                const selectionne = donnees.typeCompte === type.valeur;
                return (
                  <TouchableOpacity
                    key={type.valeur}
                    style={[styles.typeCard, selectionne && styles.typeCardSelectionne]}
                    onPress={() => setChamp('typeCompte', type.valeur)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.typeIconeConteneur, selectionne && styles.typeIconeContSelectionne]}>
                      <Ionicons
                        name={type.icone}
                        size={28}
                        color={selectionne ? '#fff' : Couleurs.primaire}
                      />
                    </View>
                    <Text style={[styles.typeNom, selectionne && { color: Couleurs.primaire }]}>
                      {type.valeur}
                    </Text>
                    <Text style={styles.typeDesc}>{type.desc}</Text>
                    {selectionne && (
                      <View style={styles.typeCoche}>
                        <Ionicons name="checkmark-circle" size={20} color={Couleurs.primaire} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Résumé */}
            <View style={styles.resumeConteneur}>
              <Text style={styles.resumeTitre}>Récapitulatif</Text>
              <View style={styles.resumeLigne}>
                <Text style={styles.resumeLabel}>Prénom & Nom</Text>
                <Text style={styles.resumeValeur}>{donnees.prenom} {donnees.nom}</Text>
              </View>
              <View style={styles.resumeLigne}>
                <Text style={styles.resumeLabel}>Téléphone</Text>
                <Text style={styles.resumeValeur}>{donnees.telephone}</Text>
              </View>
              <View style={styles.resumeLigne}>
                <Text style={styles.resumeLabel}>Naissance</Text>
                <Text style={styles.resumeValeur}>{donnees.dateNaissance}</Text>
              </View>
              <View style={styles.resumeLigne}>
                <Text style={styles.resumeLabel}>Type</Text>
                <Text style={[styles.resumeValeur, { color: Couleurs.primaire, fontWeight: '700' }]}>
                  {donnees.typeCompte}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Boutons navigation */}
        <BoutonPrincipal
          titre={etape === 3 ? 'Créer mon compte' : 'Continuer'}
          onPress={allerSuivant}
          chargement={chargement}
          style={styles.boutonSuivant}
        />

        {etape > 1 && (
          <BoutonPrincipal
            titre="Retour"
            onPress={allerPrecedent}
            variante="contour"
            style={styles.boutonRetour}
          />
        )}

        <TouchableOpacity onPress={() => router.replace('/(auth)/connexion')} style={styles.lienConnexion}>
          <Text style={styles.texteConnexion}>
            Déjà membre ?{' '}
            <Text style={styles.accentConnexion}>Se connecter</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    backgroundColor: '#F5F6FA',
  },

  // En-tête vert
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  retour: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  enteteTextes: {
    flex: 1,
    alignItems: 'center',
  },
  enteteTitre: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  enteteEtape: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    marginTop: 2,
  },

  // Indicateur d'étapes
  indicateurConteneur: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingTop: 20,
    paddingBottom: 4,
    backgroundColor: '#F5F6FA',
  },
  etapeCercle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#DDDDDD',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  etapeCercleActif: {
    backgroundColor: Couleurs.primaire,
    borderColor: Couleurs.primaire,
  },
  etapeNum: {
    fontSize: 14,
    fontWeight: '700',
    color: '#AAAAAA',
  },
  etapeLigne: {
    flex: 1,
    height: 2,
    backgroundColor: '#DDDDDD',
    marginHorizontal: 4,
    overflow: 'hidden',
  },
  etapeLigneProgres: {
    height: '100%',
    backgroundColor: Couleurs.primaire,
  },
  etapeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginBottom: 8,
    backgroundColor: '#F5F6FA',
  },
  etapeLabel: {
    fontSize: 11,
    color: '#888888',
    fontWeight: '500',
    width: 60,
    textAlign: 'center',
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContenu: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
  },

  // Titres section
  titreSection: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111111',
    marginBottom: 6,
  },
  sousTitreSection: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 28,
    lineHeight: 20,
  },

  // Champ date personnalisé
  labelDate: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555555',
    marginBottom: 8,
  },
  champDate: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#FAFAFA',
    marginBottom: 6,
  },
  texteDate: {
    flex: 1,
    fontSize: 15,
    color: '#111111',
  },
  texteErreur: {
    color: '#D32F2F',
    fontSize: 12,
    marginBottom: 14,
    marginLeft: 4,
  },


  // Indicateur force mot de passe
  forceConteneur: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -8,
    marginBottom: 18,
    gap: 6,
  },
  forceLabel: {
    fontSize: 12,
    color: '#666666',
    marginRight: 4,
  },
  forceBarre: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
  },
  forceTexte: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 4,
    width: 40,
  },

  // Grille types de compte
  typesGrille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  typeCard: {
    width: (width - 60) / 2,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#EEEEEE',
    backgroundColor: '#fff',
    alignItems: 'center',
    position: 'relative',
  },
  typeCardSelectionne: {
    borderColor: Couleurs.primaire,
    backgroundColor: '#F0F8F0',
  },
  typeIconeConteneur: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0F8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  typeIconeContSelectionne: {
    backgroundColor: Couleurs.primaire,
  },
  typeNom: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111111',
    marginBottom: 4,
    textAlign: 'center',
  },
  typeDesc: {
    fontSize: 11,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 16,
  },
  typeCoche: {
    position: 'absolute',
    top: 10,
    right: 10,
  },

  // Résumé étape 3
  resumeConteneur: {
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    padding: 16,
    marginBottom: 24,
  },
  resumeTitre: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 12,
  },
  resumeLigne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  resumeLabel: {
    fontSize: 13,
    color: '#888888',
  },
  resumeValeur: {
    fontSize: 13,
    color: '#111111',
    fontWeight: '600',
  },

  // Choix initial
  choixCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#EEEEEE',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  choixIconeBox: {
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center',
  },
  choixTextes: { flex: 1 },
  choixTitre: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 4 },
  choixDesc: { fontSize: 12, color: '#888', lineHeight: 17 },

  // Sections
  sectionEntete: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 16, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: '#EBEBEB',
  },
  sectionIcone: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
  },
  sectionTitre: { fontSize: 14, fontWeight: '700', color: '#222' },

  // Sélecteur pills
  selecteurGrille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  selecteurPill: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1.5, borderColor: '#DDDDDD',
    backgroundColor: '#FAFAFA',
  },
  selecteurPillActif: { backgroundColor: Couleurs.primaire, borderColor: Couleurs.primaire },
  selecteurPillTexte: { fontSize: 12, fontWeight: '600', color: '#444' },

  // Rangée 2 champs côte à côte
  rangeeChamps: { flexDirection: 'row' },

  // Info box
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  infoBoxTexte: {
    flex: 1,
    fontSize: 12,
    color: '#2E7D32',
    lineHeight: 18,
  },

  // Boutons
  boutonSuivant: {
    marginBottom: 12,
  },
  boutonRetour: {
    marginBottom: 8,
  },
  lienConnexion: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  texteConnexion: {
    fontSize: 14,
    color: '#666666',
  },
  accentConnexion: {
    color: Couleurs.primaire,
    fontWeight: '700',
  },
});
