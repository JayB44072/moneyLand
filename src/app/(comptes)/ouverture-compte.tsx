import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert,
  Platform, Linking, ActivityIndicator, TouchableOpacity, TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { DegradeVert } from '../../constants/couleurs';
import { useTheme, PaletteTheme } from '../../contexts/ThemeContext';
import {
  TYPES_COMPTES, etapesSignataires, SIGNATAIRES_MAX,
} from '../../constants/typesComptes';
import BoutonPrincipal from '../../components/BoutonPrincipal';
import CarteTypeCompte from '../../components/CarteTypeCompte';
import RecapFinancier from '../../components/RecapFinancier';
import ScannerDoc from '../../components/ScannerDoc';
import ScannerSelfie from '../../components/ScannerSelfie';
import SaisieTexteDoc from '../../components/SaisieTexteDoc';
import LocalisationDoc from '../../components/LocalisationDoc';
import SelecteurOperateur, {
  logoOperateur, ussdOperateur, instructionsOperateur,
  type Operateur,
} from '../../components/SelecteurOperateur';
import { obtenirComptes } from '../../services/serviceComptes';
import { comptesApi } from '../../services/api/endpoints';
import { useAuth } from '../../contexts/AuthContext';

type Etape =
  | 'selection' | 'apercu' | 'signataires' | 'collecte'
  | 'paiement' | 'ussd' | 'traitement' | 'succes';

export default function EcranOuvertureCompte() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const { utilisateur } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [typeId, setTypeId] = useState('cheque');
  const [etape, setEtape] = useState<Etape>('selection');
  const [operateur, setOperateur] = useState<Operateur>('MTN');
  const [numeroPaiement, setNumeroPaiement] = useState('');
  const [reference, setReference] = useState('');
  const [typesExistants, setTypesExistants] = useState<string[]>([]);
  const [docIndex, setDocIndex] = useState(0);
  const [nombreSignataires, setNombreSignataires] = useState(2);
  const [niu, setNiu] = useState('');
  // Pièces scannées, en attente d'envoi : le compte doit exister avant de
  // pouvoir leur être rattachées.
  const [pieces, setPieces] = useState<Record<string, string>>({});

  useEffect(() => {
    // On ne retient que les dossiers vivants : un compte refusé ou fermé
    // n'interdit pas de retenter.
    obtenirComptes().then(c => setTypesExistants(
      c.filter(x => x.statut !== 'refuse' && x.statut !== 'ferme').map(x => x.type),
    ));
  }, []);

  const type = TYPES_COMPTES.find(t => t.id === typeId)!;
  const totalAPayer = type.totalAPayer;
  const dejaOuvert = typesExistants.includes(type.code);

  // Association et entreprise : les pièces de chaque signataire s'ajoutent à
  // celles du dossier, une fois leur nombre connu.
  const etapesCollecte = React.useMemo(
    () => type.aSignataires
      ? [...type.etapes, ...etapesSignataires(nombreSignataires)]
      : type.etapes,
    [type, nombreSignataires],
  );
  const etapeDoc = etape === 'collecte' ? etapesCollecte[docIndex] : null;

  // ── Navigation retour ──────────────────────────────────────
  function retour() {
    const retours: Partial<Record<Etape, Etape | 'back'>> = {
      selection: 'back', apercu: 'selection',
      signataires: 'apercu',
      collecte: type.aSignataires ? 'signataires' : 'apercu',
      paiement: 'collecte', ussd: 'paiement', succes: 'back',
    };
    const dest = retours[etape];
    if (!dest || dest === 'back') { router.back(); return; }
    setEtape(dest);
  }

  // ── Démarrer la collecte ───────────────────────────────────
  async function demarrerCollecte() {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Caméra requise', 'Autorisez l\'accès à la caméra pour scanner vos documents.');
        return;
      }
    }
    setDocIndex(0);
    // Le nombre de signataires détermine les pièces à collecter : on le demande
    // avant d'ouvrir la caméra.
    setEtape(type.aSignataires ? 'signataires' : 'collecte');
  }

  function formaterTelephone(v: string): string {
    const c = v.replace(/\D/g, '').slice(0, 9);
    if (c.length <= 1) return c;
    if (c.length <= 3) return `${c[0]} ${c.slice(1)}`;
    if (c.length <= 5) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3)}`;
    if (c.length <= 7) return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5)}`;
    return `${c[0]} ${c.slice(1, 3)} ${c.slice(3, 5)} ${c.slice(5, 7)} ${c.slice(7)}`;
  }

  function validerEtAllerUSSD() {
    const tel = numeroPaiement.replace(/\D/g, '');
    if (tel.length !== 9 || !/^[6-9]/.test(tel)) {
      Alert.alert('Numéro invalide', 'Entrez un numéro Mobile Money valide (ex: 6 77 XX XX XX).');
      return;
    }
    setEtape('ussd');
  }

  /**
   * Traduit l'étape de collecte vers le type attendu par le serveur.
   *
   * L'application découpe le parcours pour le client (« 1ère photo », « 2ème
   * photo ») là où le dossier ne connaît qu'une pièce ; la CNI, elle, se scanne
   * en deux faces qui deviennent deux pièces distinctes.
   */
  function typeServeur(idEtape: string, face?: 'recto' | 'verso'): string {
    const signataire = idEtape.match(/^signataire(\d+)_(photo|cni)$/);
    if (signataire) {
      const [, numero, genre] = signataire;
      return genre === 'photo'
        ? `signataire${numero}_photo_4x4`
        : `signataire${numero}_cni_${face ?? 'recto'}`;
    }

    const correspondances: Record<string, string> = {
      cni: `cni_${face ?? 'recto'}`,
      photo1: 'photo_4x4',
      photo2: 'photo_4x4',
      selfie_verification: 'selfie',
      localisation: 'plan_localisation',
      contribuable: 'carte_contribuable',
      non_redevance: 'attestation_non_redevance',
      registre: 'registre_commerce',
    };
    return correspondances[idEtape] ?? idEtape;
  }

  function enregistrerPiece(idEtape: string, uri: string, face?: 'recto' | 'verso') {
    setPieces(p => ({ ...p, [typeServeur(idEtape, face)]: uri }));
  }

  // ── Passer au document suivant ─────────────────────────────
  function etapeSuivante() {
    if (docIndex + 1 < etapesCollecte.length) setDocIndex(i => i + 1);
    else setEtape('paiement');
  }

  // ── Finaliser la demande ───────────────────────────────────
  // La demande part au guichet de l'agence : la guichetière vérifie les
  // pièces, le chef d'agence valide. Le compte n'est PAS actif tout de suite.
  async function finaliserInscription() {
    setEtape('traitement');
    try {
      if (!utilisateur) throw new Error('Session expirée, reconnectez-vous');

      const res = await comptesApi.demanderOuverture({
        prenom: utilisateur.prenom,
        nom: utilisateur.nom,
        telephone: utilisateur.telephone,
        email: utilisateur.email || undefined,
        dateNaissance: utilisateur.dateNaissance ?? '',
        typeCompte: type.code,
        versementInitial: totalAPayer,
        ...(niu.trim() ? { niu: niu.trim() } : {}),
        ...(type.aSignataires ? { nombreSignataires } : {}),
      });

      if (!res.succes) {
        if (res.horsLigne) {
          setReference('En file d\'attente — partira au retour du réseau');
          setEtape('succes');
          return;
        }
        throw new Error(res.erreur);
      }

      // Les pièces ne peuvent être rattachées qu'une fois le compte créé.
      // L'échec d'un envoi ne remet pas le dossier en cause : la guichetière
      // verra la pièce manquante et la redemandera au guichet.
      const compteId = res.donnees.compte.id;
      const envois = Object.entries(pieces).map(([typeDocument, uri]) =>
        comptesApi.televerserDocument({
          utilisateurId: utilisateur.id,
          compteId,
          typeDocument,
          uri,
        }),
      );
      const resultats = await Promise.all(envois);
      const echecs = resultats.filter(r => !r.succes).length;
      if (echecs > 0) {
        Alert.alert(
          'Pièces à redéposer',
          `${echecs} pièce${echecs > 1 ? 's' : ''} n'a pas pu être envoyée. ` +
          'Votre demande est bien enregistrée : présentez-vous au guichet avec les originaux.',
        );
      }

      setReference(res.donnees.compte.numeroCompte);
      setEtape('succes');
    } catch (e) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'La demande a échoué. Réessayez.');
      setEtape('paiement');
    }
  }

  const titres: Record<Etape, string> = {
    selection: 'Ouvrir un compte', apercu: type.label,
    signataires: 'Signataires', collecte: 'Documents', paiement: 'Paiement',
    ussd: 'Composer le code', traitement: 'Traitement', succes: 'Demande envoyée',
  };

  return (
    <View style={s.conteneur}>
      {/* En-tête */}
      <LinearGradient colors={DegradeVert} style={s.entete}>
        <View style={s.decoC} />
        <View style={s.enteteRangee}>
          {etape !== 'traitement' && (
            <TouchableOpacity style={s.retour} onPress={retour}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
          )}
          <Text style={s.enteteTitre}>{titres[etape]}</Text>
          <View style={{ width: 40 }} />
        </View>
        {etape === 'collecte' && (
          <View style={s.progresBar}>
            {etapesCollecte.map((_, i) => (
              <View key={i} style={[s.progresSeg, { backgroundColor: i <= docIndex ? '#fff' : 'rgba(255,255,255,0.3)' }]} />
            ))}
          </View>
        )}
      </LinearGradient>

      {/* ── SÉLECTION ── */}
      {etape === 'selection' && (
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
          {TYPES_COMPTES.map(t => (
            <CarteTypeCompte
              key={t.id}
              type={t}
              selectionne={typeId === t.id}
              dejaOuvert={typesExistants.includes(t.code)}
              onPress={() => !typesExistants.includes(t.code) && setTypeId(t.id)}
            />
          ))}

          {/* ── Détails du compte sélectionné ── */}
          {!dejaOuvert && (
            <View style={s.detailBox}>
              <View style={s.detailEntete}>
                <View style={[s.icone, { backgroundColor: type.couleur }]}>
                  <Ionicons name={type.icone as any} size={22} color={type.couleurTexte} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.detailNom}>{type.label}</Text>
                  <Text style={s.detailDesc}>{type.desc}</Text>
                </View>
              </View>

              {/* Frais */}
              <View style={s.detailLignes}>
                <View style={s.detailLigne}>
                  <Ionicons name="receipt-outline" size={14} color="#888" />
                  <Text style={s.detailLibelle}>Frais d'adhésion</Text>
                  <Text style={s.detailVal}>{type.fraisAdhesion.toLocaleString('fr-FR')} FCFA</Text>
                </View>
                <View style={s.detailLigne}>
                  <Ionicons name="people-circle-outline" size={14} color="#888" />
                  <Text style={s.detailLibelle}>Part sociale (minimum)</Text>
                  <Text style={s.detailVal}>{type.partSocialeMin.toLocaleString('fr-FR')} FCFA</Text>
                </View>
                <View style={s.detailLigne}>
                  <Ionicons name="people-outline" size={14} color={C.primaire} />
                  <Text style={[s.detailLibelle, { color: C.primaire }]}>Fonds de solidarité</Text>
                  <Text style={[s.detailVal, { color: C.primaire }]}>{type.fondsTrancheMin.toLocaleString('fr-FR')} FCFA</Text>
                </View>
                {type.soldeMin > 0 && (
                  <View style={s.detailLigne}>
                    <Ionicons name="wallet-outline" size={14} color="#888" />
                    <Text style={s.detailLibelle}>Minimum à laisser en compte</Text>
                    <Text style={s.detailVal}>{type.soldeMin.toLocaleString('fr-FR')} FCFA</Text>
                  </View>
                )}
                <View style={[s.detailLigne, s.detailTotal]}>
                  <Ionicons name="cash-outline" size={14} color={C.primaire} />
                  <Text style={s.detailTotalLibelle}>Total à verser</Text>
                  <Text style={s.detailTotalVal}>{type.totalAPayer.toLocaleString('fr-FR')} FCFA</Text>
                </View>
              </View>

              {/* Documents requis */}
              <Text style={s.detailDocsLabel}>
                {type.etapes.length} étape{type.etapes.length > 1 ? 's' : ''} requise{type.etapes.length > 1 ? 's' : ''}
              </Text>
              <View style={s.detailDocs}>
                {type.etapes.map(e => (
                  <View key={e.id} style={s.detailDocItem}>
                    <Ionicons
                      name={e.type === 'scan' ? 'scan-outline' : e.type === 'texte' ? 'create-outline' : 'location-outline'}
                      size={13}
                      color={e.type === 'scan' ? '#1565C0' : e.type === 'texte' ? '#6A1B9A' : C.primaire}
                    />
                    <Text style={s.detailDocTxt} numberOfLines={1}>{e.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {!dejaOuvert
            ? <BoutonPrincipal titre={`Ouvrir un compte ${type.code}`} onPress={() => setEtape('apercu')} style={{ marginTop: 4 }} />
            : <View style={s.alerteBox}>
                <Ionicons name="warning-outline" size={18} color="#E65100" />
                <Text style={s.alerteTxt}>Vous avez déjà un compte {type.label}.</Text>
              </View>
          }
        </ScrollView>
      )}

      {/* ── APERÇU DES ÉTAPES ── */}
      {etape === 'apercu' && (
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
          <View style={s.apercuEntete}>
            <View style={[s.icone, { backgroundColor: type.couleur }]}>
              <Ionicons name={type.icone as any} size={26} color={type.couleurTexte} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={s.apercuNom}>{type.label}</Text>
              <Text style={s.apercuSous}>
                {type.totalAPayer.toLocaleString('fr-FR')} FCFA à l'ouverture
                {type.soldeMin > 0 && ` · ${type.soldeMin.toLocaleString('fr-FR')} FCFA restent sur le compte`}
              </Text>
            </View>
          </View>

          <RecapFinancier
            lignes={[
              { label: 'Frais d\'adhésion', montant: type.fraisAdhesion },
              { label: 'Souscription en part sociale', montant: type.partSocialeMin },
              { label: 'Fonds de solidarité', montant: type.fondsTrancheMin },
              ...(type.soldeMin > 0
                ? [{ label: 'Minimum à laisser en compte', montant: type.soldeMin }]
                : []),
            ]}
            total={{ label: 'Total à payer', montant: totalAPayer }}
          />

          <Text style={s.sectionLabel}>Étapes de l'ouverture</Text>
          {type.aSignataires && (
            <View style={s.etapeItem}>
              <View style={s.etapeNum}><Text style={s.etapeNumTxt}>1</Text></View>
              <View style={[s.etapeIconeBox, { backgroundColor: '#FCE4EC' }]}>
                <Ionicons name="people-outline" size={18} color="#880E4F" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.etapeLabel}>Signataires du compte</Text>
                <Text style={s.etapeType}>Photo 4×4 et CNI recto-verso de chacun</Text>
              </View>
            </View>
          )}
          {type.etapes.map((e, i) => (
            <View key={e.id} style={s.etapeItem}>
              <View style={s.etapeNum}>
                <Text style={s.etapeNumTxt}>{i + 1 + (type.aSignataires ? 1 : 0)}</Text>
              </View>
              <View style={[s.etapeIconeBox, {
                backgroundColor: e.type === 'scan' ? '#E3F2FD' : e.type === 'texte' ? '#F3E5F5' : '#E8F5E9',
              }]}>
                <Ionicons name={e.icone as any} size={18} color={
                  e.type === 'scan' ? '#1565C0' : e.type === 'texte' ? '#6A1B9A' : C.primaire
                } />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.etapeLabel}>{e.label}</Text>
                <Text style={s.etapeType}>
                  {e.type === 'scan' ? (e.rectoVerso ? 'Scan recto + verso' : 'Scan document')
                    : e.type === 'texte' ? 'Saisie manuelle' : 'Localisation sur carte'}
                </Text>
              </View>
            </View>
          ))}
          <View style={s.etapeItem}>
            <View style={s.etapeNum}>
              <Text style={s.etapeNumTxt}>{type.etapes.length + 1 + (type.aSignataires ? 1 : 0)}</Text>
            </View>
            <View style={[s.etapeIconeBox, { backgroundColor: '#FFF8E1' }]}>
              <Ionicons name="phone-portrait-outline" size={18} color="#F57F17" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.etapeLabel}>Paiement Mobile Money</Text>
              <Text style={s.etapeType}>MTN MoMo ou Orange Money · {totalAPayer.toLocaleString('fr-FR')} FCFA</Text>
            </View>
          </View>

          <BoutonPrincipal titre="Commencer la procédure" onPress={demarrerCollecte} style={{ marginTop: 16 }} />
        </ScrollView>
      )}

      {/* ── SIGNATAIRES ── */}
      {etape === 'signataires' && (
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
          <View style={s.infoBox}>
            <Ionicons name="information-circle-outline" size={14} color={C.primaire} />
            <Text style={s.infoTxt}>
              Chaque signataire du compte doit fournir une photo 4×4 et sa CNI recto-verso.
              Indiquez leur nombre : les pièces vous seront demandées une personne à la fois.
            </Text>
          </View>

          <Text style={[s.sectionLabel, { marginTop: 18 }]}>Nombre de signataires</Text>
          <View style={s.compteurBox}>
            <TouchableOpacity
              style={[s.compteurBtn, nombreSignataires <= 1 && s.compteurBtnInactif]}
              onPress={() => setNombreSignataires(n => Math.max(1, n - 1))}
              disabled={nombreSignataires <= 1}
            >
              <Ionicons name="remove" size={22} color={nombreSignataires <= 1 ? C.texteFaible : C.primaire} />
            </TouchableOpacity>
            <Text style={s.compteurVal}>{nombreSignataires}</Text>
            <TouchableOpacity
              style={[s.compteurBtn, nombreSignataires >= SIGNATAIRES_MAX && s.compteurBtnInactif]}
              onPress={() => setNombreSignataires(n => Math.min(SIGNATAIRES_MAX, n + 1))}
              disabled={nombreSignataires >= SIGNATAIRES_MAX}
            >
              <Ionicons name="add" size={22} color={nombreSignataires >= SIGNATAIRES_MAX ? C.texteFaible : C.primaire} />
            </TouchableOpacity>
          </View>

          <Text style={[s.sectionLabel, { marginTop: 20 }]}>Pièces à préparer</Text>
          {Array.from({ length: nombreSignataires }, (_, i) => (
            <View key={i} style={s.signataireCarte}>
              <View style={s.signataireNum}>
                <Text style={s.signataireNumTxt}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.signataireTitre}>Signataire {i + 1}</Text>
                <Text style={s.signataireDetail}>Photo 4×4 · CNI recto & verso</Text>
              </View>
            </View>
          ))}

          <BoutonPrincipal
            titre={`Collecter les pièces (${etapesCollecte.length} étapes)`}
            onPress={() => { setDocIndex(0); setEtape('collecte'); }}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      )}

      {/* ── COLLECTE DOCUMENTS ── */}
      {etape === 'collecte' && etapeDoc && (
        <View style={s.collecteConteneur}>
          <View style={s.collecteEntete}>
            <Text style={s.collecteNom} numberOfLines={2}>{etapeDoc.label}</Text>
          </View>
          {etapeDoc.type === 'scan' && (
            <ScannerDoc
              key={`scan-${docIndex}`}
              rectoVerso={etapeDoc.rectoVerso}
              onValidate={(uri, face, done) => {
                enregistrerPiece(etapeDoc.id, uri, face);
                if (done) etapeSuivante();
              }}
            />
          )}
          {etapeDoc.type === 'selfie' && (
            <ScannerSelfie
              key={`selfie-${docIndex}`}
              onValidate={uri => { enregistrerPiece(etapeDoc.id, uri); etapeSuivante(); }}
            />
          )}
          {etapeDoc.type === 'texte' && (
            <SaisieTexteDoc
              key={`texte-${docIndex}`}
              icone={etapeDoc.icone}
              placeholder={etapeDoc.placeholder}
              onValidate={valeur => {
                // Le NIU est délivré par l'administration fiscale : il est saisi
                // par le sociétaire, jamais généré. On le conserve pour l'envoyer
                // avec la demande d'ouverture.
                if (etapeDoc.id === 'numero_societaire') setNiu(valeur);
                etapeSuivante();
              }}
            />
          )}
          {etapeDoc.type === 'localisation' && (
            <LocalisationDoc key={`loc-${docIndex}`} onValidate={() => etapeSuivante()} />
          )}
        </View>
      )}

      {/* ── PAIEMENT ── */}
      {etape === 'paiement' && (
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
          <View style={s.paiementRecap}>
            <View style={[s.icone, { backgroundColor: type.couleur }]}>
              <Ionicons name={type.icone as any} size={22} color={type.couleurTexte} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.apercuNom}>{type.label}</Text>
              <Text style={s.apercuSous}>
                {type.fraisAdhesion.toLocaleString('fr-FR')} d'adhésion
                + {type.partSocialeMin.toLocaleString('fr-FR')} de part sociale
                + {type.fondsTrancheMin.toLocaleString('fr-FR')} de fonds de solidarité
                {type.soldeMin > 0 && ` + ${type.soldeMin.toLocaleString('fr-FR')} en compte`}
              </Text>
            </View>
            <View style={s.totalBadge}>
              <Text style={s.totalBadgeLbl}>Total</Text>
              <Text style={s.totalBadgeVal}>{totalAPayer.toLocaleString('fr-FR')}</Text>
              <Text style={s.totalBadgeDev}>FCFA</Text>
            </View>
          </View>

          <Text style={s.sectionLabel}>Choisissez votre opérateur</Text>
          <SelecteurOperateur valeur={operateur} onChange={op => { setOperateur(op); setNumeroPaiement(''); }} />

          <Text style={[s.sectionLabel, { marginTop: 16 }]}>
            Numéro {operateur === 'MTN' ? 'MTN MoMo' : 'Orange Money'}
          </Text>
          <View style={s.champTel}>
            <Ionicons name="phone-portrait-outline" size={18} color={C.primaire} />
            <TextInput
              style={s.champTelInput}
              value={numeroPaiement}
              onChangeText={v => setNumeroPaiement(formaterTelephone(v))}
              placeholder="6 XX XX XX XX"
              placeholderTextColor={C.texteFaible}
              keyboardType="phone-pad"
            />
          </View>

          <View style={s.infoBox}>
            <Ionicons name="information-circle-outline" size={14} color={C.primaire} />
            <Text style={s.infoTxt}>
              Vous recevrez un code USSD à composer pour effectuer le paiement de{' '}
              <Text style={{ fontWeight: '800' }}>{totalAPayer.toLocaleString('fr-FR')} FCFA</Text>.
            </Text>
          </View>
          <BoutonPrincipal titre="Valider et obtenir le code de paiement" onPress={validerEtAllerUSSD} style={{ marginTop: 12 }} />
        </ScrollView>
      )}

      {/* ── USSD ── */}
      {etape === 'ussd' && (
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContenu} showsVerticalScrollIndicator={false}>
          <View style={s.paiementRecap}>
            <Image source={logoOperateur(operateur)} style={s.opLogo} contentFit="contain" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.apercuNom}>{operateur === 'MTN' ? 'MTN Mobile Money' : 'Orange Money'}</Text>
              <Text style={s.apercuSous}>
                Montant :{' '}
                <Text style={{ fontWeight: '800', color: C.primaire }}>{totalAPayer.toLocaleString('fr-FR')} FCFA</Text>
              </Text>
            </View>
          </View>

          <Text style={s.sectionLabel}>Composez ce code USSD</Text>
          <View style={s.ussdBox}>
            <View style={s.ussdRangee}>
              <Text style={s.ussdCode}>{ussdOperateur(operateur)}</Text>
            </View>
            <Text style={s.ussdInstr}>{instructionsOperateur(operateur)}</Text>
          </View>

          <View style={s.infoBox}>
            <Ionicons name="information-circle-outline" size={14} color={C.primaire} />
            <Text style={s.infoTxt}>Effectuez le paiement via votre téléphone, puis appuyez sur "J'ai payé".</Text>
          </View>
          <BoutonPrincipal titre="J'ai effectué le paiement" onPress={finaliserInscription} style={{ marginTop: 12 }} />
        </ScrollView>
      )}

      {/* ── TRAITEMENT ── */}
      {etape === 'traitement' && (
        <View style={s.centre}>
          <ActivityIndicator size="large" color={C.primaire} />
          <Text style={s.traitementTxt}>Traitement en cours…</Text>
          <Text style={s.traitementSous}>Veuillez confirmer la notification Mobile Money</Text>
        </View>
      )}

      {/* ── SUCCÈS ── */}
      {etape === 'succes' && (
        <ScrollView style={s.scroll} contentContainerStyle={[s.scrollContenu, { alignItems: 'center' }]} showsVerticalScrollIndicator={false}>
          <LinearGradient colors={DegradeVert} style={s.succesIllus}>
            <Ionicons name="checkmark" size={48} color="#fff" />
          </LinearGradient>
          <Text style={s.succesTitre}>Demande envoyée !</Text>
          <Text style={s.succesDesc}>
            Votre demande de <Text style={{ fontWeight: '700' }}>{type.label}</Text> est
            au guichet de votre agence. La guichetière vérifie vos pièces, puis le chef
            d'agence valide : vous serez notifié à chaque étape.
          </Text>

          <RecapFinancier
            lignes={[
              { label: 'Versé', montant: totalAPayer, couleur: C.primaire },
              { label: 'Frais d\'adhésion', montant: -type.fraisAdhesion, couleur: '#E53935' },
              { label: 'Souscription en part sociale', montant: -type.partSocialeMin, couleur: '#E53935' },
              { label: 'Fonds de solidarité', montant: -type.fondsTrancheMin, couleur: '#E53935' },
            ]}
            total={{ label: 'Solde à l\'activation', montant: type.soldeMin }}
          />

          <View style={s.refBox}>
            <Text style={s.refLabel}>Référence</Text>
            <Text style={s.refVal}>{reference}</Text>
          </View>
          <BoutonPrincipal titre="Voir mes comptes" onPress={() => router.back()} style={{ width: '100%', marginTop: 8 }} />
        </ScrollView>
      )}
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
 return StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: C.fond },
  entete: { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 16, paddingHorizontal: 20, overflow: 'hidden' },
  decoC: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -50 },
  enteteRangee: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  retour: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },
  enteteTitre: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 17, fontWeight: '700' },
  progresBar: { flexDirection: 'row', gap: 4, marginTop: 4 },
  progresSeg: { flex: 1, height: 3, borderRadius: 2 },

  scroll: { flex: 1 },
  scrollContenu: { padding: 14, paddingBottom: 32 },

  alerteBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FFF3E0', borderRadius: 12, padding: 14, marginTop: 4,
    borderWidth: 1, borderColor: '#FFB74D',
  },
  alerteTxt: { flex: 1, fontSize: 12, color: '#E65100', lineHeight: 18 },

  // Détails sélection
  detailBox: {
    backgroundColor: C.surface, borderRadius: 16, padding: 16,
    marginTop: 4, marginBottom: 12,
    borderWidth: 1.5, borderColor: C.bordure,
  },
  detailEntete: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  detailNom: { fontSize: 14, fontWeight: '800', color: C.texte, marginBottom: 2 },
  detailDesc: { fontSize: 11, color: C.texteFaible, lineHeight: 15 },
  detailLignes: { gap: 8, marginBottom: 14 },
  detailLigne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailLibelle: { flex: 1, fontSize: 12, color: C.texteSecondaire },
  detailVal: { fontSize: 12, fontWeight: '700', color: C.texte },
  detailTotal: {
    backgroundColor: C.primaire + '18', borderRadius: 10, padding: 10, marginTop: 4,
  },
  detailTotalLibelle: { flex: 1, fontSize: 13, fontWeight: '700', color: C.primaire },
  detailTotalVal: { fontSize: 14, fontWeight: '900', color: C.primaire },
  detailDocsLabel: {
    fontSize: 11, fontWeight: '700', color: C.texteFaible,
    textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 8,
  },
  detailDocs: { gap: 6 },
  detailDocItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailDocTxt: { flex: 1, fontSize: 11, color: C.texteSecondaire, lineHeight: 16 },

  apercuEntete: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 14 },
  icone: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  apercuNom: { fontSize: 14, fontWeight: '700', color: C.texte, marginBottom: 2 },
  apercuSous: { fontSize: 11, color: C.texteSecondaire, lineHeight: 16 },

  sectionLabel: { fontSize: 12, fontWeight: '700', color: C.texteSecondaire, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  etapeItem: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8 },
  etapeNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.primaire, justifyContent: 'center', alignItems: 'center' },
  etapeNumTxt: { color: '#fff', fontSize: 10, fontWeight: '800' },
  etapeIconeBox: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  etapeLabel: { fontSize: 12, fontWeight: '600', color: C.texte, lineHeight: 17 },
  etapeType: { fontSize: 10, color: C.texteFaible, marginTop: 1 },

  compteurBox: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24,
    backgroundColor: C.surface, borderRadius: 16, paddingVertical: 18,
    borderWidth: 1.5, borderColor: C.bordure,
  },
  compteurBtn: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: C.primaire,
  },
  compteurBtnInactif: { borderColor: C.bordure },
  compteurVal: { fontSize: 30, fontWeight: '900', color: C.primaire, minWidth: 54, textAlign: 'center' },
  signataireCarte: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.surface, borderRadius: 12, padding: 12, marginBottom: 8,
  },
  signataireNum: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: C.primaire,
    justifyContent: 'center', alignItems: 'center',
  },
  signataireNumTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  signataireTitre: { fontSize: 13, fontWeight: '700', color: C.texte },
  signataireDetail: { fontSize: 11, color: C.texteFaible, marginTop: 2 },

  collecteConteneur: { flex: 1, backgroundColor: '#000' },
  collecteEntete: { backgroundColor: '#1a1a1a', paddingHorizontal: 20, paddingVertical: 12 },
  collecteNom: { color: '#fff', fontSize: 13, fontWeight: '600' },

  paiementRecap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  totalBadge: { alignItems: 'center', backgroundColor: C.primaire + '22', borderRadius: 12, padding: 10, minWidth: 80 },
  totalBadgeLbl: { fontSize: 9, color: C.primaire, fontWeight: '700', textTransform: 'uppercase' },
  totalBadgeVal: { fontSize: 16, fontWeight: '900', color: C.primaire },
  totalBadgeDev: { fontSize: 9, color: C.primaire, fontWeight: '600' },
  infoBox: { flexDirection: 'row', gap: 8, backgroundColor: C.primaire + '18', borderRadius: 10, padding: 10 },
  infoTxt: { flex: 1, fontSize: 11, color: C.primaire, lineHeight: 16 },

  champTel: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14,
    borderWidth: 1.5, borderColor: C.bordure, marginBottom: 16,
  },
  champTelInput: { flex: 1, fontSize: 15, fontWeight: '600', color: C.texte },
  opLogo: { width: 60, height: 40 },
  ussdBox: { backgroundColor: C.surface, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1.5, borderColor: C.bordure },
  ussdRangee: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  ussdCode: { fontSize: 28, fontWeight: '900', color: C.texte, letterSpacing: 1 },
  ussdInstr: { fontSize: 12, color: C.texteSecondaire, lineHeight: 17 },

  centre: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, gap: 16 },
  traitementTxt: { fontSize: 16, fontWeight: '700', color: C.texte, textAlign: 'center' },
  traitementSous: { fontSize: 13, color: C.texteFaible, textAlign: 'center', lineHeight: 20 },

  succesIllus: { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  succesTitre: { fontSize: 22, fontWeight: '800', color: C.texte, marginBottom: 8, textAlign: 'center' },
  succesDesc: { fontSize: 13, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  refBox: { backgroundColor: C.surface2, borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 16, width: '100%' },
  refLabel: { fontSize: 10, color: C.texteFaible, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 },
  refVal: { fontSize: 13, fontWeight: '700', color: C.texte },
 });
}
