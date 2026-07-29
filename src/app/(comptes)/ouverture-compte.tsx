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
import { TYPES_COMPTES } from '../../constants/typesComptes';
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
import { creerCompte, mettreAJourSolde, obtenirComptes } from '../../services/serviceComptes';

type Etape = 'selection' | 'apercu' | 'collecte' | 'paiement' | 'ussd' | 'traitement' | 'succes';

export default function EcranOuvertureCompte() {
  const router = useRouter();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const [permission, requestPermission] = useCameraPermissions();
  const [typeId, setTypeId] = useState('epargne');
  const [etape, setEtape] = useState<Etape>('selection');
  const [operateur, setOperateur] = useState<Operateur>('MTN');
  const [numeroPaiement, setNumeroPaiement] = useState('');
  const [reference, setReference] = useState('');
  const [typesExistants, setTypesExistants] = useState<string[]>([]);
  const [docIndex, setDocIndex] = useState(0);

  useEffect(() => { obtenirComptes().then(c => setTypesExistants(c.map(x => x.type))); }, []);

  const type = TYPES_COMPTES.find(t => t.id === typeId)!;
  const totalAPayer = type.fraisAdhesion + type.soldeMin;
  const dejaOuvert = typesExistants.includes(type.label);
  const etapeDoc = etape === 'collecte' ? type.etapes[docIndex] : null;

  // ── Navigation retour ──────────────────────────────────────
  function retour() {
    const retours: Partial<Record<Etape, Etape | 'back'>> = {
      selection: 'back', apercu: 'selection', collecte: 'apercu',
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
    setEtape('collecte');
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

  // ── Passer au document suivant ─────────────────────────────
  function etapeSuivante() {
    if (docIndex + 1 < type.etapes.length) setDocIndex(i => i + 1);
    else setEtape('paiement');
  }

  // ── Finaliser l'inscription ────────────────────────────────
  async function finaliserInscription() {
    setEtape('traitement');
    try {
      await new Promise(r => setTimeout(r, 2500));
      const ref = `ML-${Date.now()}`;
      const compte = await creerCompte(typeId, type.label);
      await mettreAJourSolde(compte.id, type.soldeMin);
      setReference(ref);
      setEtape('succes');
    } catch {
      Alert.alert('Erreur', 'La création a échoué. Réessayez.');
      setEtape('paiement');
    }
  }

  const titres: Record<Etape, string> = {
    selection: 'Ouvrir un compte', apercu: type.label,
    collecte: 'Documents', paiement: 'Paiement',
    ussd: 'Composer le code', traitement: 'Traitement', succes: 'Compte ouvert !',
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
            {type.etapes.map((_, i) => (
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
              dejaOuvert={typesExistants.includes(t.label)}
              onPress={() => !typesExistants.includes(t.label) && setTypeId(t.id)}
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
                  <Ionicons name="wallet-outline" size={14} color="#888" />
                  <Text style={s.detailLibelle}>Dépôt minimum</Text>
                  <Text style={s.detailVal}>{type.soldeMin.toLocaleString('fr-FR')} FCFA</Text>
                </View>
                <View style={s.detailLigne}>
                  <Ionicons name="people-outline" size={14} color={C.primaire} />
                  <Text style={[s.detailLibelle, { color: C.primaire }]}>Fonds de solidarité</Text>
                  <Text style={[s.detailVal, { color: C.primaire }]}>{type.fondsTrancheMin.toLocaleString('fr-FR')} FCFA</Text>
                </View>
                <View style={[s.detailLigne, s.detailTotal]}>
                  <Ionicons name="cash-outline" size={14} color={C.primaire} />
                  <Text style={s.detailTotalLibelle}>Total à verser</Text>
                  <Text style={s.detailTotalVal}>{(type.fraisAdhesion + type.soldeMin).toLocaleString('fr-FR')} FCFA</Text>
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
                Dépôt min. {type.soldeMin.toLocaleString('fr-FR')} FCFA (dont {type.fondsTrancheMin.toLocaleString('fr-FR')} FCFA fonds de solidarité)
              </Text>
            </View>
          </View>

          <RecapFinancier
            lignes={[
              { label: 'Frais d\'adhésion', montant: type.fraisAdhesion },
              { label: 'Dépôt initial (solde min.)', montant: type.soldeMin },
            ]}
            total={{ label: 'Total à payer', montant: totalAPayer }}
          />

          <Text style={s.sectionLabel}>Étapes de l'ouverture</Text>
          {type.etapes.map((e, i) => (
            <View key={e.id} style={s.etapeItem}>
              <View style={s.etapeNum}><Text style={s.etapeNumTxt}>{i + 1}</Text></View>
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
            <View style={s.etapeNum}><Text style={s.etapeNumTxt}>{type.etapes.length + 1}</Text></View>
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
              onValidate={(_, __, done) => { if (done) etapeSuivante(); }}
            />
          )}
          {etapeDoc.type === 'selfie' && (
            <ScannerSelfie key={`selfie-${docIndex}`} onValidate={() => etapeSuivante()} />
          )}
          {etapeDoc.type === 'texte' && (
            <SaisieTexteDoc key={`texte-${docIndex}`} icone={etapeDoc.icone} placeholder={etapeDoc.placeholder} onValidate={() => etapeSuivante()} />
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
              <Text style={s.apercuSous}>{type.fraisAdhesion.toLocaleString('fr-FR')} + {type.soldeMin.toLocaleString('fr-FR')} FCFA</Text>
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
          <Text style={s.succesTitre}>Compte {type.code} ouvert !</Text>
          <Text style={s.succesDesc}>
            Votre compte <Text style={{ fontWeight: '700' }}>{type.label}</Text> a été créé avec succès.
          </Text>

          <RecapFinancier
            lignes={[
              { label: 'Frais d\'adhésion payés', montant: -type.fraisAdhesion, couleur: '#E53935' },
              { label: 'dont fonds de solidarité', montant: -type.fondsTrancheMin, couleur: '#E53935' },
              { label: 'Solde initial crédité', montant: type.soldeMin, couleur: C.primaire },
            ]}
            total={{ label: 'Solde disponible', montant: type.soldeMin }}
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
