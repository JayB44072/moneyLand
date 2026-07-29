import React, { useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import WebView from 'react-native-webview';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import BoutonPrincipal from './BoutonPrincipal';

interface Marqueur { lat: number; lon: number; adresse: string; }
interface NominatimAddress {
  road?: string; neighbourhood?: string; suburb?: string; quarter?: string;
  village?: string; town?: string; city?: string; municipality?: string;
  county?: string; state?: string; country?: string;
}
interface NominatimResult { display_name: string; lat: string; lon: string; address?: NominatimAddress; }
interface Props { onValidate: (marqueur: Marqueur) => void; }

function nomCourt(item: NominatimResult): string {
  const a = item.address;
  if (!a) return item.display_name;
  const quartier = a.neighbourhood || a.suburb || a.quarter || a.road || '';
  const ville = a.city || a.town || a.village || a.municipality || a.county || '';
  const pays = a.country || '';
  const parties = [quartier, ville, pays].filter(Boolean);
  return parties.length > 0 ? parties.join(', ') : item.display_name;
}

const HTML_CARTE = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>* {margin:0;padding:0;box-sizing:border-box} html,body,#map{width:100%;height:100%} .leaflet-control-attribution{display:none!important} .leaflet-control-zoom{border:none!important}</style>
</head>
<body>
<div id="map"></div>
<script>
var map = L.map('map', {zoomControl:true}).setView([5.3611, 10.2769], 13);
var marker = null;
var isSat = false;
var layerNormal = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors © CARTO',subdomains:'abcd'});
var layerSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'© Esri'});
layerNormal.addTo(map);
map.on('click', function(e){ placeMarker(e.latlng.lat, e.latlng.lng); });
function placeMarker(lat, lng){
  if(marker) map.removeLayer(marker);
  marker = L.marker([lat, lng]).addTo(map);
  window.ReactNativeWebView.postMessage(JSON.stringify({type:'tap', lat:lat, lon:lng}));
}
document.addEventListener('message', handleMsg);
window.addEventListener('message', handleMsg);
function handleMsg(e){
  try {
    var msg = JSON.parse(e.data);
    if(msg.type==='goTo'){ map.setView([msg.lat,msg.lon],16); placeMarker(msg.lat,msg.lon); }
    if(msg.type==='toggleLayer'){
      if(isSat){ map.removeLayer(layerSat); layerNormal.addTo(map); }
      else { map.removeLayer(layerNormal); layerSat.addTo(map); }
      isSat=!isSat;
      window.ReactNativeWebView.postMessage(JSON.stringify({type:'layerChanged',isSat:isSat}));
    }
  } catch(err){}
}
</script>
</body>
</html>`;

export default function LocalisationDoc({ onValidate }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const webviewRef = useRef<WebView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [marqueur, setMarqueur] = useState<Marqueur | null>(null);
  const [isSat, setIsSat] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [geoChargement, setGeoChargement] = useState(false);

  function envoyer(msg: object) {
    webviewRef.current?.postMessage(JSON.stringify(msg));
  }

  function onMessage(e: any) {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'tap') reverseGeo(msg.lat, msg.lon);
      if (msg.type === 'layerChanged') setIsSat(msg.isSat);
    } catch {}
  }

  async function reverseGeo(lat: number, lon: number) {
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
        { headers: { 'User-Agent': 'MoneylandFinances/1.0 (contact@moneyland.cm)', 'Accept-Language': 'fr' } }
      );
      if (r.ok) {
        const d: NominatimResult = await r.json();
        setMarqueur({ lat, lon, adresse: nomCourt(d) });
        return;
      }
    } catch {}
    try {
      const [geo] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
      if (geo) {
        const parties = [geo.street, geo.district, geo.city || geo.subregion, geo.country].filter(Boolean);
        setMarqueur({ lat, lon, adresse: parties.join(', ') || geo.name || `${lat.toFixed(4)}, ${lon.toFixed(4)}` });
        return;
      }
    } catch {}
    setMarqueur({ lat, lon, adresse: `${lat.toFixed(4)}, ${lon.toFixed(4)}` });
  }

  async function maPosition() {
    setGeoChargement(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permission refusée', 'Autorisez la localisation.'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude: lat, longitude: lon } = pos.coords;
      envoyer({ type: 'goTo', lat, lon });
      await reverseGeo(lat, lon);
    } catch { Alert.alert('Erreur', 'Impossible d\'obtenir votre position.'); }
    finally { setGeoChargement(false); }
  }

  function lancerRecherche(texte: string) {
    setRecherche(texte);
    if (timer.current) clearTimeout(timer.current);
    if (texte.length < 3) { setSuggestions([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(texte)}&format=json&limit=5&addressdetails=1`,
          { headers: { 'User-Agent': 'MoneylandFinances/1.0 (contact@moneyland.cm)', 'Accept-Language': 'fr' } }
        );
        if (!r.ok) return;
        const data = await r.json();
        if (Array.isArray(data)) setSuggestions(data);
      } catch {}
    }, 600);
  }

  function choisirSuggestion(item: NominatimResult) {
    const lat = parseFloat(item.lat), lon = parseFloat(item.lon);
    const adresse = nomCourt(item);
    envoyer({ type: 'goTo', lat, lon });
    setMarqueur({ lat, lon, adresse });
    setRecherche(adresse);
    setSuggestions([]);
  }

  function valider() {
    if (!marqueur) { Alert.alert('Requis', 'Choisissez une position sur la carte.'); return; }
    onValidate(marqueur);
  }

  return (
    <View style={s.conteneur}>
      <View style={s.topBar}>
        <View style={s.rechercheBox}>
          <Ionicons name="search-outline" size={16} color={C.texteSecondaire} />
          <TextInput
            style={s.rechercheInput}
            value={recherche}
            onChangeText={lancerRecherche}
            placeholder="Rechercher une adresse…"
            placeholderTextColor={C.texteFaible}
          />
          {recherche.length > 0 && (
            <TouchableOpacity onPress={() => { setRecherche(''); setSuggestions([]); }}>
              <Ionicons name="close-circle" size={16} color={C.texteFaible} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={s.btnPos} onPress={maPosition} disabled={geoChargement}>
          {geoChargement
            ? <ActivityIndicator size="small" color={C.primaire} />
            : <Ionicons name="location-outline" size={20} color={C.primaire} />}
        </TouchableOpacity>
      </View>

      {suggestions.length > 0 && (
        <View style={s.suggestionsBox}>
          {suggestions.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[s.suggestionItem, i < suggestions.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.bordure }]}
              onPress={() => choisirSuggestion(item)}
            >
              <Ionicons name="location-outline" size={14} color={C.primaire} style={{ marginTop: 2 }} />
              <Text style={s.suggestionTxt} numberOfLines={2}>{item.display_name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={s.mapWrap}>
        <WebView
          ref={webviewRef}
          source={{ html: HTML_CARTE, baseUrl: 'https://openstreetmap.org' }}
          style={StyleSheet.absoluteFill}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          cacheEnabled
          cacheMode="LOAD_CACHE_ELSE_NETWORK"
          mixedContentMode="always"
          onMessage={onMessage}
          scrollEnabled={false}
          androidLayerType="hardware"
          onHttpError={() => {}}
        />
        <TouchableOpacity style={s.btnToggle} onPress={() => envoyer({ type: 'toggleLayer' })}>
          <Ionicons name={isSat ? 'map-outline' : 'earth-outline'} size={14} color="#333" />
          <Text style={s.btnToggleTxt}>{isSat ? 'Vue normale' : 'Satellite'}</Text>
        </TouchableOpacity>
      </View>

      {marqueur && (
        <View style={s.adresseBox}>
          <Ionicons name="location" size={15} color={C.primaire} />
          <Text style={s.adresseTxt} numberOfLines={2}>{marqueur.adresse}</Text>
        </View>
      )}

      <View style={s.boutonWrap}>
        <BoutonPrincipal titre="Valider cette localisation" onPress={valider} desactive={!marqueur} />
      </View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1, backgroundColor: C.surface },
    topBar: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      padding: 10, zIndex: 10,
      backgroundColor: C.surface,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    rechercheBox: {
      flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: C.fond, borderRadius: 10,
      paddingHorizontal: 10, paddingVertical: 9,
      borderWidth: 1, borderColor: C.bordure,
    },
    rechercheInput: { flex: 1, fontSize: 13, color: C.texte },
    btnPos: {
      width: 40, height: 40, borderRadius: 10,
      backgroundColor: C.primaire + '15', justifyContent: 'center', alignItems: 'center',
    },
    suggestionsBox: {
      position: 'absolute', top: 62, left: 10, right: 10, zIndex: 20,
      backgroundColor: C.surface, borderRadius: 12,
      borderWidth: 1, borderColor: C.bordure,
      shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.12, shadowRadius: 8, elevation: 10,
    },
    suggestionItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12 },
    suggestionTxt: { flex: 1, fontSize: 12, color: C.texte, lineHeight: 17 },
    mapWrap: { flex: 1, position: 'relative' },
    btnToggle: {
      position: 'absolute', top: 10, right: 10,
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 20,
      paddingHorizontal: 10, paddingVertical: 7,
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 6,
    },
    btnToggleTxt: { fontSize: 12, color: '#333', fontWeight: '600' },
    adresseBox: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 8,
      backgroundColor: C.succes + '15', padding: 12, marginHorizontal: 10, marginTop: 8,
      borderRadius: 10, borderWidth: 1, borderColor: C.succes + '40',
    },
    adresseTxt: { flex: 1, fontSize: 12, color: C.texte, lineHeight: 17 },
    boutonWrap: { padding: 10 },
  });
}
