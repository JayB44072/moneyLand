/**
 * SelecteurAgenceCarte
 *
 * Carte Leaflet (OpenStreetMap / Nominatim) embarquée dans un WebView.
 * - Géolocalise l'utilisateur via expo-location
 * - Envoie la position au WebView → Leaflet trace des lignes animées vers chaque agence
 * - Nominatim inverse-géocode la position pour afficher l'adresse lisible
 * - L'utilisateur sélectionne une agence depuis la carte ou la liste
 * - Aucune clé API requise
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Dimensions, ActivityIndicator,
} from 'react-native';
import WebView from 'react-native-webview';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, type PaletteTheme } from '../contexts/ThemeContext';
import { AGENCES_OUVERTES, type Agence } from '../constants/organisation';

const { width, height } = Dimensions.get('window');
const HAUTEUR_CARTE = height * 0.40;

// ── Haversine ────────────────────────────────────────────────────────────────

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formaterDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

// Palette identique carte + cartes — index = rang de proximité.
const PALETTE = ['#3b82f6', '#0ca750', '#f59e0b', '#a855f7', '#ef4444', '#06b6d4'];

function couleurRang(rang: number): string {
  return PALETTE[rang] ?? '#64748b';
}

// ── HTML Leaflet ──────────────────────────────────────────────────────────────

function genererHTML(agences: Agence[]): string {
  const agencesJson = JSON.stringify(agences.map(a => ({
    code: a.code,
    nom: a.nom,
    lieu: a.lieu ?? a.ville,
    lat: a.latitude,
    lon: a.longitude,
  })));

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body, #carte { width: 100%; height: 100%; }
  body { background: #0f172a; font-family: -apple-system, sans-serif; }
  .leaflet-control-attribution { display: none; }
  .leaflet-control-zoom a { background: #1e293b !important; color: #94a3b8 !important; border-color: #334155 !important; }
  .marqueur-agence {
    display: flex; align-items: center; justify-content: center;
    width: 38px; height: 38px; border-radius: 50%;
    border: 3px solid; cursor: pointer;
    box-shadow: 0 2px 14px rgba(0,0,0,0.5);
    transition: transform 0.2s, box-shadow 0.2s;
    font-size: 17px;
  }
  .marqueur-agence:hover { transform: scale(1.15); }
  .marqueur-agence.selectionne { transform: scale(1.35); }
  .marqueur-user {
    width: 16px; height: 16px; border-radius: 50%;
    background: #fff; border: 3px solid #3b82f6;
    box-shadow: 0 0 0 5px rgba(59,130,246,0.3), 0 0 0 10px rgba(59,130,246,0.1);
  }
  .label-dist {
    background: rgba(15,23,42,0.88);
    color: #f1f5f9;
    font-size: 11px; font-weight: 700;
    padding: 3px 8px; border-radius: 20px;
    border: 1.5px solid;
    white-space: nowrap;
    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    pointer-events: none;
  }
  .popup-agence {
    font-size: 13px; min-width: 150px;
    background: #1e293b; color: #f1f5f9; border-radius: 10px;
    padding: 10px 14px; border: 1px solid #334155; line-height: 1.6;
  }
  .popup-agence strong { display: block; margin-bottom: 2px; font-size: 13px; }
  .popup-agence .dist { font-size: 11px; opacity: 0.7; }
  .leaflet-popup-content-wrapper { background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; }
  .leaflet-popup-content { margin: 0 !important; }
  .leaflet-popup-tip-container { display: none; }
</style>
</head>
<body>
<div id="carte"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const AGENCES_BASE = ${agencesJson};
const PALETTE = ['#3b82f6','#0ca750','#f59e0b','#a855f7','#ef4444','#06b6d4'];

const carte = L.map('carte', { zoomControl: true, attributionControl: false }).setView([4.5, 10.5], 6);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(carte);

let marqueurUser = null;
let marqueurAgences = {};
let lignes = {};
let labelsLigne = {};
let agenceSelectionnee = null;
let agencesOrdonnees = [];

function couleur(rang) { return PALETTE[rang] || '#64748b'; }

function creerIconeAgence(c, selectionne) {
  const bg = selectionne ? c : '#1e293b';
  const shadow = selectionne ? '0 4px 20px ' + c + '80' : '0 2px 14px rgba(0,0,0,0.5)';
  return L.divIcon({
    className: '',
    html: '<div class="marqueur-agence' + (selectionne ? ' selectionne' : '') + '" style="background:' + bg + ';border-color:' + c + ';box-shadow:' + shadow + '">🏦</div>',
    iconSize: [38, 38], iconAnchor: [19, 19],
  });
}

function creerIconeUser() {
  return L.divIcon({
    className: '',
    html: '<div class="marqueur-user"></div>',
    iconSize: [16, 16], iconAnchor: [8, 8],
  });
}

function creerLabelDist(texte, c) {
  return L.divIcon({
    className: '',
    html: '<div class="label-dist" style="border-color:' + c + ';color:' + c + '">' + texte + '</div>',
    iconSize: null, iconAnchor: [0, 0],
  });
}

function milieu(a, b) {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

function animerLigne(posUser, posAgence, c, epaisseur, dash, cb) {
  const PAS = 24;
  const pts = [];
  for (let i = 0; i <= PAS; i++) {
    pts.push([
      posUser[0] + (posAgence[0] - posUser[0]) * i / PAS,
      posUser[1] + (posAgence[1] - posUser[1]) * i / PAS,
    ]);
  }
  let i = 1;
  const poly = L.polyline([pts[0]], { color: c, weight: epaisseur, opacity: 0.9, dashArray: dash }).addTo(carte);
  function etape() {
    if (i > PAS) { if (cb) cb(); return; }
    poly.addLatLng(pts[i]); i++;
    setTimeout(etape, 28);
  }
  etape();
  return poly;
}

window.addEventListener('message', function(e) {
  let msg; try { msg = JSON.parse(e.data); } catch { return; }

  if (msg.type === 'POSITION') {
    const { lat, lon, agences, adresse } = msg;
    agencesOrdonnees = agences;

    // Nettoyer
    if (marqueurUser) marqueurUser.remove();
    Object.values(marqueurAgences).forEach(function(m) { m.remove(); });
    Object.values(lignes).forEach(function(l) { l.remove(); });
    Object.values(labelsLigne).forEach(function(l) { l.remove(); });
    marqueurAgences = {}; lignes = {}; labelsLigne = {};

    // Marqueur utilisateur
    marqueurUser = L.marker([lat, lon], { icon: creerIconeUser(), zIndexOffset: 1000 }).addTo(carte);
    if (adresse) marqueurUser.bindPopup('<div class="popup-agence"><strong style="color:#3b82f6">Votre position</strong>' + adresse + '</div>');

    const bounds = [[lat, lon]];
    agences.forEach(function(a, rang) {
      bounds.push([a.lat, a.lon]);
      const c = couleur(rang);
      const estPrincipal = rang === 0;

      setTimeout(function() {
        // Marqueur agence
        const m = L.marker([a.lat, a.lon], { icon: creerIconeAgence(c, false), zIndexOffset: 500 - rang }).addTo(carte);
        m.bindPopup('<div class="popup-agence"><strong style="color:' + c + '">' + a.nom + '</strong>' + a.lieu + '<br><span class="dist">↔ ' + a.dist + '</span></div>');
        m.on('click', function() { selectionner(a.code); });
        marqueurAgences[a.code] = m;

        // Trait animé
        const epaisseur = estPrincipal ? 3.5 : 2;
        const dash = estPrincipal ? '10 6' : '6 8';
        lignes[a.code] = animerLigne([lat, lon], [a.lat, a.lon], c, epaisseur, dash, function() {
          // Label distance au milieu du trait
          const mid = milieu([lat, lon], [a.lat, a.lon]);
          labelsLigne[a.code] = L.marker(mid, {
            icon: creerLabelDist(a.dist, c),
            interactive: false,
            zIndexOffset: 200,
          }).addTo(carte);

          // Auto-sélection du plus proche
          if (rang === 0 && !agenceSelectionnee) selectionner(a.code);
        });
      }, rang * 480);
    });

    setTimeout(function() { carte.fitBounds(bounds, { padding: [48, 48], maxZoom: 9 }); }, 150);
  }

  if (msg.type === 'SELECTIONNER') { selectionner(msg.code); }
});

function selectionner(code) {
  agenceSelectionnee = code;
  // Met à jour les marqueurs
  agencesOrdonnees.forEach(function(a, rang) {
    if (marqueurAgences[a.code]) {
      marqueurAgences[a.code].setIcon(creerIconeAgence(couleur(rang), a.code === code));
    }
    // Renforce le trait de l'agence sélectionnée
    if (lignes[a.code]) {
      lignes[a.code].setStyle({
        weight: a.code === code ? 4 : 2,
        opacity: a.code === code ? 1 : 0.55,
      });
    }
  });
  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'AGENCE_CHOISIE', code: code }));
}
</script>
</body>
</html>`;
}

// ── Types ────────────────────────────────────────────────────────────────────

interface AgenceAvecDistance extends Agence {
  distanceKm: number;
}

interface Props {
  valeur: string | undefined;
  onChange: (code: string) => void;
  erreur?: string;
}

// ── Composant ────────────────────────────────────────────────────────────────

export default function SelecteurAgenceCarte({ valeur, onChange, erreur }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const webviewRef = useRef<WebView>(null);

  const [phase, setPhase] = useState<'localisation' | 'calcul' | 'resultat' | 'erreur'>('localisation');
  const [agencesTriees, setAgencesTriees] = useState<AgenceAvecDistance[]>([]);
  const [agenceSelectionnee, setAgenceSelectionnee] = useState<string | undefined>(valeur);
  const [adresseUser, setAdresseUser] = useState<string>('');

  const animsCompteurs = useRef(AGENCES_OUVERTES.map(() => new Animated.Value(0))).current;
  const animsCartes = useRef(AGENCES_OUVERTES.map(() => new Animated.Value(0))).current;
  const [valeursCompteurs, setValeursCompteurs] = useState<number[]>(AGENCES_OUVERTES.map(() => 0));

  // Stocke le dernier message de position pour le renvoyer quand le WebView est prêt.
  const msgEnAttente = useRef<string | null>(null);
  const webviewPret = useRef(false);

  function envoyerPosition(msg: string) {
    msgEnAttente.current = msg;
    if (webviewPret.current) webviewRef.current?.postMessage(msg);
  }

  function onWebviewPret() {
    webviewPret.current = true;
    if (msgEnAttente.current) webviewRef.current?.postMessage(msgEnAttente.current);
  }

  // ── Géolocalisation + envoi à Leaflet ────────────────────────────────────

  const localiser = useCallback(async () => {
    setPhase('localisation');
    msgEnAttente.current = null;
    animsCompteurs.forEach(a => a.setValue(0));
    animsCartes.forEach(a => a.setValue(0));
    setValeursCompteurs(AGENCES_OUVERTES.map(() => 0));

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { setPhase('erreur'); return; }

    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const { latitude: lat, longitude: lon } = loc.coords;

    const avecDist: AgenceAvecDistance[] = AGENCES_OUVERTES.map(a => ({
      ...a,
      distanceKm: distanceKm(lat, lon, a.latitude, a.longitude),
    })).sort((a, b) => a.distanceKm - b.distanceKm);

    setAgencesTriees(avecDist);
    setPhase('calcul');

    // Nominatim — reverse geocoding
    let adresse = '';
    try {
      const rep = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=fr`,
        { headers: { 'User-Agent': 'MyMOFI-MoneyLand/1.0' } },
      );
      const json = await rep.json();
      const a = json.address ?? {};
      adresse = [a.road, a.suburb, a.city ?? a.town ?? a.village].filter(Boolean).join(', ');
      setAdresseUser(adresse);
    } catch { /* pas critique */ }

    // Envoyer à Leaflet
    const msgLeaflet = JSON.stringify({
      type: 'POSITION',
      lat, lon,
      adresse,
      agences: avecDist.map((a, i) => ({
        code: a.code,
        nom: a.nom,
        lieu: a.lieu ?? a.ville,
        lat: a.latitude,
        lon: a.longitude,
        dist: formaterDistance(a.distanceKm),
        rang: i,
      })),
    });
    envoyerPosition(msgLeaflet);

    // Animations des compteurs + cartes
    const sequences = avecDist.map((agence, i) => {
      const idx = AGENCES_OUVERTES.findIndex(a => a.code === agence.code);
      return Animated.sequence([
        Animated.delay(i * 500 + 300),
        Animated.parallel([
          Animated.timing(animsCompteurs[idx], { toValue: agence.distanceKm, duration: 600, useNativeDriver: false }),
          Animated.timing(animsCartes[idx], { toValue: 1, duration: 400, useNativeDriver: true }),
        ]),
      ]);
    });

    avecDist.forEach(agence => {
      const idx = AGENCES_OUVERTES.findIndex(a => a.code === agence.code);
      animsCompteurs[idx].addListener(({ value }) => {
        setValeursCompteurs(prev => { const n = [...prev]; n[idx] = value; return n; });
      });
    });

    Animated.stagger(0, sequences).start(() => setPhase('resultat'));
  }, [valeur]);

  useEffect(() => { localiser(); }, []);

  // ── Messages depuis Leaflet ───────────────────────────────────────────────

  function onMessageLeaflet(event: { nativeEvent: { data: string } }) {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'AGENCE_CHOISIE') {
        setAgenceSelectionnee(msg.code);
        onChange(msg.code);
      }
    } catch { /* ignore */ }
  }

  // ── Sélection depuis la liste ─────────────────────────────────────────────

  function selectionner(agence: AgenceAvecDistance) {
    setAgenceSelectionnee(agence.code);
    onChange(agence.code);
    webviewRef.current?.postMessage(JSON.stringify({ type: 'SELECTIONNER', code: agence.code }));
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────

  return (
    <View style={s.conteneur}>
      {/* Carte Leaflet */}
      <View style={s.carteEnveloppe}>
        <WebView
          ref={webviewRef}
          style={s.carte}
          source={{ html: genererHTML(AGENCES_OUVERTES) }}
          onMessage={onMessageLeaflet}
          onLoadEnd={onWebviewPret}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          mixedContentMode="always"
          scrollEnabled={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        />

        {/* Overlay de phase */}
        {(phase === 'localisation' || phase === 'calcul') && (
          <View style={s.overlayPhase} pointerEvents="none">
            <View style={s.badgePhase}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={s.badgeTexte}>
                {phase === 'localisation' ? 'Localisation en cours…' : 'Calcul des distances…'}
              </Text>
            </View>
          </View>
        )}

        {/* Adresse utilisateur */}
        {adresseUser !== '' && phase === 'resultat' && (
          <View style={s.bandeauAdresse} pointerEvents="none">
            <Ionicons name="location" size={13} color="#3b82f6" />
            <Text style={s.bandeauAdresseTexte} numberOfLines={1}>{adresseUser}</Text>
          </View>
        )}

        {/* Bouton relocaliser */}
        <TouchableOpacity style={s.boutonRelocaliser} onPress={localiser}>
          <Ionicons name="locate" size={18} color={C.primaire} />
        </TouchableOpacity>
      </View>

      {/* Phase erreur */}
      {phase === 'erreur' && (
        <View style={s.erreurConteneur}>
          <Ionicons name="location-outline" size={32} color={C.texteFaible} />
          <Text style={s.erreurTexte}>Localisation refusée. Choisissez votre agence manuellement.</Text>
          <TouchableOpacity style={s.boutonReessayer} onPress={localiser}>
            <Text style={s.boutonReessayerTexte}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Liste animée */}
      {agencesTriees.length > 0 && (
        <View style={{ marginTop: 16 }}>
          <Text style={s.listeTitre}>
            {phase === 'resultat' ? 'Agences par proximité' : 'Calcul en cours…'}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.listeScroll}
            style={s.listeConteneur}
          >
            {agencesTriees.map((agence, rang) => {
              const idx = AGENCES_OUVERTES.findIndex(a => a.code === agence.code);
              const selectionnee = agenceSelectionnee === agence.code;
              const couleur = couleurRang(rang);

              return (
                <Animated.View key={agence.code} style={[s.carteAgence, { opacity: animsCartes[idx] }]}>
                  <TouchableOpacity
                    style={[s.carteAgenceInterne, selectionnee && { borderColor: couleur, borderWidth: 2 }]}
                    onPress={() => selectionner(agence)}
                    activeOpacity={0.85}
                  >
                    {rang === 0 && (
                      <LinearGradient colors={[couleur, couleur + 'cc']} style={s.badgePlusProche}>
                        <Ionicons name="star" size={10} color="#fff" />
                        <Text style={s.badgePlusProcheTexte}>La plus proche</Text>
                      </LinearGradient>
                    )}

                    <View style={[s.rangCercle, { backgroundColor: couleur + '20', borderColor: couleur }]}>
                      <Text style={[s.rangTexte, { color: couleur }]}>#{rang + 1}</Text>
                    </View>

                    <Text style={s.agenceNom} numberOfLines={1}>{agence.nom}</Text>
                    <Text style={s.agenceLieu} numberOfLines={1}>{agence.lieu ?? agence.ville}</Text>

                    <View style={s.distanceConteneur}>
                      <Ionicons name="navigate-outline" size={13} color={couleur} />
                      <Text style={[s.distanceTexte, { color: couleur }]}>
                        {formaterDistance(valeursCompteurs[idx])}
                      </Text>
                    </View>

                    {selectionnee && (
                      <View style={[s.cocheSelectionnee, { backgroundColor: couleur }]}>
                        <Ionicons name="checkmark" size={12} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </ScrollView>

          {erreur && <Text style={[s.texteErreur, { color: C.erreur }]}>{erreur}</Text>}

          {agenceSelectionnee && phase === 'resultat' && (
            <View style={s.confirmationBandeau}>
              <Ionicons name="checkmark-circle" size={16} color={C.primaire} />
              <Text style={s.confirmationTexte}>
                Agence sélectionnée :{' '}
                <Text style={{ fontWeight: '700', color: C.primaire }}>
                  {agencesTriees.find(a => a.code === agenceSelectionnee)?.nom}
                </Text>
                {' '}— vous pouvez la changer ci-dessus.
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { marginBottom: 8 },

    carteEnveloppe: {
      height: HAUTEUR_CARTE,
      borderRadius: 20,
      overflow: 'hidden',
      position: 'relative',
    },
    carte: { flex: 1, backgroundColor: '#0f172a' },

    overlayPhase: {
      position: 'absolute',
      top: 0, left: 0, right: 0, bottom: 0,
      justifyContent: 'flex-end',
      alignItems: 'flex-start',
      padding: 12,
    },
    badgePhase: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 20,
      paddingHorizontal: 14, paddingVertical: 8,
    },
    badgeTexte: { color: '#fff', fontSize: 13, fontWeight: '600' },

    bandeauAdresse: {
      position: 'absolute', bottom: 12, left: 12,
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: 'rgba(15,23,42,0.82)', borderRadius: 20,
      paddingHorizontal: 12, paddingVertical: 6, maxWidth: width - 80,
    },
    bandeauAdresseTexte: { color: '#e2e8f0', fontSize: 11, fontWeight: '500', flex: 1 },

    boutonRelocaliser: {
      position: 'absolute', top: 12, right: 12,
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
    },

    erreurConteneur: {
      alignItems: 'center', padding: 24, gap: 12,
      backgroundColor: C.surface, borderRadius: 16,
      borderWidth: 1, borderColor: C.bordure, marginBottom: 16,
    },
    erreurTexte: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center', lineHeight: 20 },
    boutonReessayer: {
      paddingHorizontal: 20, paddingVertical: 10,
      backgroundColor: C.primaire + '18', borderRadius: 20,
    },
    boutonReessayerTexte: { color: C.primaire, fontWeight: '700', fontSize: 14 },

    listeTitre: {
      fontSize: 12, fontWeight: '700', color: C.texteSecondaire,
      marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5,
    },
    listeConteneur: { marginHorizontal: -24 },
    listeScroll: { paddingHorizontal: 24, gap: 12 },

    carteAgence: { width: 152 },
    carteAgenceInterne: {
      backgroundColor: C.surface, borderRadius: 16,
      padding: 14, borderWidth: 1.5, borderColor: C.bordure,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
      position: 'relative', overflow: 'hidden',
    },

    badgePlusProche: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      alignSelf: 'flex-start', borderRadius: 10,
      paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8,
    },
    badgePlusProcheTexte: { color: '#fff', fontSize: 10, fontWeight: '700' },

    rangCercle: {
      width: 30, height: 30, borderRadius: 15,
      borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginBottom: 8,
    },
    rangTexte: { fontSize: 11, fontWeight: '800' },

    agenceNom: { fontSize: 12, fontWeight: '700', color: C.texte, marginBottom: 2 },
    agenceLieu: { fontSize: 11, color: C.texteSecondaire, marginBottom: 8 },

    distanceConteneur: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    distanceTexte: { fontSize: 13, fontWeight: '800' },

    cocheSelectionnee: {
      position: 'absolute', top: 10, right: 10,
      width: 20, height: 20, borderRadius: 10,
      justifyContent: 'center', alignItems: 'center',
    },

    texteErreur: { fontSize: 12, marginTop: 8, marginLeft: 4 },

    confirmationBandeau: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 8,
      backgroundColor: C.primaire + '12', borderRadius: 12,
      padding: 12, marginTop: 12,
    },
    confirmationTexte: { flex: 1, fontSize: 13, color: C.texteSecondaire, lineHeight: 18 },
  });
}
