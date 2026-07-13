import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Switch, Alert, ActivityIndicator, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import EnTete from '../components/EnTete';
import { useAuth } from '../contexts/AuthContext';
import {
  changerMotDePasse, stockerPIN, verifierPIN, pinDefini,
  biometrieDisponible, getBiometrieActivee, testerBiometrie, obtenirTypesBiometrie,
} from '../services/serviceSecurite';

type TypeModal = 'infos' | 'mdp' | 'pin' | 'biometrie' | null;

function ChampModal({
  label, valeur, onChange, secret = false, clavier = 'default',
}: {
  label: string; valeur: string; onChange: (v: string) => void;
  secret?: boolean; clavier?: any;
}) {
  const [visible, setVisible] = useState(!secret);
  return (
    <View style={m.champWrap}>
      <Text style={m.champLabel}>{label}</Text>
      <View style={m.champBox}>
        <TextInput
          style={m.champInput}
          value={valeur}
          onChangeText={onChange}
          secureTextEntry={!visible}
          keyboardType={clavier}
          autoCapitalize="none"
          placeholderTextColor="#AAA"
        />
        {secret && (
          <TouchableOpacity onPress={() => setVisible(!visible)}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={18} color="#888" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function EcranParametres() {
  const { utilisateur, biometrieActivee, biometrieDispo, mettreAJourProfil, toggleBiometrie } = useAuth();

  const [modal, setModal] = useState<TypeModal>(null);
  const [chargement, setChargement] = useState(false);
  const [aPIN, setAPIN] = useState(false);
  const [typeBiometrie, setTypeBiometrie] = useState('Biométrie');

  // Infos perso
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');

  // Mot de passe
  const [ancienMdp, setAncienMdp] = useState('');
  const [nouveauMdp, setNouveauMdp] = useState('');
  const [confirmMdp, setConfirmMdp] = useState('');

  // PIN
  const [ancienPIN, setAncienPIN] = useState('');
  const [nouveauPIN, setNouveauPIN] = useState('');
  const [confirmPIN, setConfirmPIN] = useState('');

  useEffect(() => {
    pinDefini().then(setAPIN);
    obtenirTypesBiometrie().then(setTypeBiometrie);
  }, []);

  function ouvrirInfos() {
    setPrenom(utilisateur?.prenom ?? '');
    setNom(utilisateur?.nom ?? '');
    setEmail(utilisateur?.email ?? '');
    setModal('infos');
  }

  function ouvrirMdp() {
    setAncienMdp(''); setNouveauMdp(''); setConfirmMdp('');
    setModal('mdp');
  }

  function ouvrirPIN() {
    setAncienPIN(''); setNouveauPIN(''); setConfirmPIN('');
    setModal('pin');
  }

  async function sauvegarderInfos() {
    if (!prenom.trim() || !nom.trim()) {
      Alert.alert('Champs requis', 'Le prénom et le nom sont obligatoires.'); return;
    }
    setChargement(true);
    try {
      await mettreAJourProfil({ prenom: prenom.trim(), nom: nom.trim(), email: email.trim() || undefined });
      setModal(null);
      Alert.alert('Succès', 'Vos informations ont été mises à jour.');
    } catch {
      Alert.alert('Erreur', 'Impossible de mettre à jour les informations.');
    } finally { setChargement(false); }
  }

  async function sauvegarderMdp() {
    if (nouveauMdp.length < 6) { Alert.alert('Erreur', 'Le nouveau mot de passe doit faire au moins 6 caractères.'); return; }
    if (nouveauMdp !== confirmMdp) { Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.'); return; }
    setChargement(true);
    try {
      await changerMotDePasse(utilisateur!.telephone, ancienMdp, nouveauMdp);
      setModal(null);
      Alert.alert('Succès', 'Mot de passe modifié avec succès.');
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Erreur lors du changement de mot de passe.');
    } finally { setChargement(false); }
  }

  async function sauvegarderPIN() {
    if (nouveauPIN.length < 4) { Alert.alert('Erreur', 'Le code PIN doit faire au moins 4 chiffres.'); return; }
    if (nouveauPIN !== confirmPIN) { Alert.alert('Erreur', 'Les codes PIN ne correspondent pas.'); return; }
    if (aPIN) {
      const ok = await verifierPIN(ancienPIN);
      if (!ok) { Alert.alert('Erreur', 'Ancien code PIN incorrect.'); return; }
    }
    setChargement(true);
    try {
      await stockerPIN(nouveauPIN);
      setAPIN(true);
      setModal(null);
      Alert.alert('Succès', 'Code PIN défini avec succès.');
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder le PIN.');
    } finally { setChargement(false); }
  }

  async function gererBiometrie(activer: boolean) {
    if (activer) {
      if (!biometrieDispo) {
        Alert.alert(
          'Non disponible',
          'Aucune biométrie n\'est configurée sur cet appareil. Veuillez d\'abord enregistrer votre empreinte ou Face ID dans les paramètres système.'
        );
        return;
      }
      // Utiliser testerBiometrie() qui ne vérifie pas la préférence stockée
      const ok = await testerBiometrie().catch(() => false);
      if (!ok) {
        Alert.alert('Échec', `Activation de ${typeBiometrie} annulée ou échouée. Réessayez.`);
        return;
      }
    }
    await toggleBiometrie(activer);
    Alert.alert(
      activer ? `${typeBiometrie} activée` : `${typeBiometrie} désactivée`,
      activer
        ? `Vous pourrez désormais vous connecter avec votre ${typeBiometrie.toLowerCase()}.`
        : 'La connexion biométrique a été désactivée.'
    );
  }

  const initiales = `${utilisateur?.prenom?.[0] ?? ''}${utilisateur?.nom?.[0] ?? ''}`.toUpperCase();

  return (
    <View style={s.conteneur}>
      <EnTete titre="Paramètres" afficherRetour />
      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Profil rapide */}
        <View style={s.profilCard}>
          <View style={s.avatar}>
            <Text style={s.avatarTxt}>{initiales || '?'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.nom}>{utilisateur?.prenom} {utilisateur?.nom}</Text>
            <Text style={s.membre}>{utilisateur?.numeroMembre}</Text>
            {utilisateur?.email ? <Text style={s.email}>{utilisateur.email}</Text> : null}
          </View>
          <TouchableOpacity style={s.editBtn} onPress={ouvrirInfos}>
            <Ionicons name="pencil-outline" size={16} color={Couleurs.primaire} />
          </TouchableOpacity>
        </View>

        {/* Sécurité */}
        <Text style={s.titreSec}>Sécurité</Text>
        <View style={s.section}>
          <ItemParam icone="lock-closed-outline" label="Changer le mot de passe" onPress={ouvrirMdp} />
          <View style={s.sep} />
          <ItemParam icone="keypad-outline" label={aPIN ? 'Modifier le code PIN' : 'Définir un code PIN'} onPress={ouvrirPIN} />
          <View style={s.sep} />
          <View style={s.itemSwitch}>
            <View style={s.itemGauche}>
              <View style={s.itemIconeBox}>
                <Ionicons name="finger-print-outline" size={20} color={Couleurs.primaire} />
              </View>
              <View>
                <Text style={s.itemLabel}>Connexion biométrique</Text>
                <Text style={s.itemSous}>
                  {biometrieDispo
                    ? (biometrieActivee ? `${typeBiometrie} — Activée` : `${typeBiometrie} — Désactivée`)
                    : 'Non disponible sur cet appareil'}
                </Text>
              </View>
            </View>
            <Switch
              value={biometrieActivee}
              onValueChange={gererBiometrie}
              disabled={!biometrieDispo}
              trackColor={{ false: '#E0E0E0', true: Couleurs.primaire + '60' }}
              thumbColor={biometrieActivee ? Couleurs.primaire : '#fff'}
            />
          </View>
        </View>

        {/* Mon compte */}
        <Text style={s.titreSec}>Mon compte</Text>
        <View style={s.section}>
          <ItemParam icone="person-outline" label="Informations personnelles" onPress={ouvrirInfos} />
          <View style={s.sep} />
          <ItemParam icone="card-outline" label="Mes comptes bancaires" onPress={() => {}} />
          <View style={s.sep} />
          <ItemParam icone="document-text-outline" label="Mes documents" onPress={() => {}} />
        </View>

        {/* Préférences */}
        <Text style={s.titreSec}>Préférences</Text>
        <View style={s.section}>
          <ItemParam icone="notifications-outline" label="Notifications" onPress={() => {}} />
          <View style={s.sep} />
          <ItemParam icone="language-outline" label="Langue : Français" onPress={() => {}} />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Modal Informations personnelles ── */}
      <Modal visible={modal === 'infos'} animationType="slide" transparent>
        <View style={m.fond}>
          <View style={m.boite}>
            <View style={m.enTete}>
              <Text style={m.titre}>Informations personnelles</Text>
              <TouchableOpacity onPress={() => setModal(null)}>
                <Ionicons name="close-outline" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <ChampModal label="Prénom" valeur={prenom} onChange={setPrenom} />
            <ChampModal label="Nom" valeur={nom} onChange={setNom} />
            <ChampModal label="Email (optionnel)" valeur={email} onChange={setEmail} clavier="email-address" />
            <TouchableOpacity style={m.btn} onPress={sauvegarderInfos} disabled={chargement}>
              {chargement ? <ActivityIndicator color="#fff" /> : <Text style={m.btnTxt}>Enregistrer</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Modal Mot de passe ── */}
      <Modal visible={modal === 'mdp'} animationType="slide" transparent>
        <View style={m.fond}>
          <View style={m.boite}>
            <View style={m.enTete}>
              <Text style={m.titre}>Changer le mot de passe</Text>
              <TouchableOpacity onPress={() => setModal(null)}>
                <Ionicons name="close-outline" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <ChampModal label="Mot de passe actuel" valeur={ancienMdp} onChange={setAncienMdp} secret />
            <ChampModal label="Nouveau mot de passe" valeur={nouveauMdp} onChange={setNouveauMdp} secret />
            <ChampModal label="Confirmer le nouveau mot de passe" valeur={confirmMdp} onChange={setConfirmMdp} secret />
            <TouchableOpacity style={m.btn} onPress={sauvegarderMdp} disabled={chargement}>
              {chargement ? <ActivityIndicator color="#fff" /> : <Text style={m.btnTxt}>Modifier</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Modal PIN ── */}
      <Modal visible={modal === 'pin'} animationType="slide" transparent>
        <View style={m.fond}>
          <View style={m.boite}>
            <View style={m.enTete}>
              <Text style={m.titre}>{aPIN ? 'Modifier le code PIN' : 'Définir un code PIN'}</Text>
              <TouchableOpacity onPress={() => setModal(null)}>
                <Ionicons name="close-outline" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            {aPIN && (
              <ChampModal label="Code PIN actuel" valeur={ancienPIN} onChange={setAncienPIN} secret clavier="number-pad" />
            )}
            <ChampModal label="Nouveau code PIN (4-6 chiffres)" valeur={nouveauPIN} onChange={setNouveauPIN} secret clavier="number-pad" />
            <ChampModal label="Confirmer le code PIN" valeur={confirmPIN} onChange={setConfirmPIN} secret clavier="number-pad" />
            <TouchableOpacity style={m.btn} onPress={sauvegarderPIN} disabled={chargement}>
              {chargement ? <ActivityIndicator color="#fff" /> : <Text style={m.btnTxt}>Enregistrer</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ItemParam({ icone, label, onPress }: { icone: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.item} onPress={onPress} activeOpacity={0.7}>
      <View style={s.itemIconeBox}>
        <Ionicons name={icone as any} size={20} color={Couleurs.primaire} />
      </View>
      <Text style={s.itemLabel}>{label}</Text>
      <Ionicons name="chevron-forward-outline" size={16} color="#CCC" />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#F5F6FA' },
  scroll: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  profilCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Couleurs.primaire, justifyContent: 'center', alignItems: 'center',
  },
  avatarTxt: { color: '#fff', fontSize: 20, fontWeight: '800' },
  nom: { fontSize: 16, fontWeight: '700', color: '#111' },
  membre: { fontSize: 12, color: '#888', marginTop: 2 },
  email: { fontSize: 12, color: Couleurs.primaire, marginTop: 2 },
  editBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
  },
  titreSec: {
    fontSize: 12, fontWeight: '700', color: '#999',
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginBottom: 8, marginLeft: 4,
  },
  section: {
    backgroundColor: '#fff', borderRadius: 16, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    overflow: 'hidden',
  },
  sep: { height: 1, backgroundColor: '#F5F5F5', marginHorizontal: 16 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  itemSwitch: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10,
  },
  itemGauche: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  itemIconeBox: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#F0F9F0', justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  itemLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: '#222' },
  itemSous: { fontSize: 11, color: '#999', marginTop: 1 },
});

const m = StyleSheet.create({
  fond: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  boite: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  enTete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  titre: { fontSize: 17, fontWeight: '700', color: '#111' },
  champWrap: { marginBottom: 14 },
  champLabel: { fontSize: 12, color: '#888', fontWeight: '600', marginBottom: 6 },
  champBox: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  champInput: { flex: 1, fontSize: 14, color: '#111' },
  btn: {
    backgroundColor: Couleurs.primaire, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center', marginTop: 8,
  },
  btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
