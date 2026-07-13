import React, { useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import WebView from 'react-native-webview';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Couleurs } from '../constants/couleurs';
import BoutonPrincipal from './BoutonPrincipal';

interface Marqueur { lat: number; lon: number; adresse: string; }
interface NominatimResult { display_name: string; lat: string; lon: string; }
interface Props { onValidate: (marqueur: Marqueur) => void; }

const HTML_CARTE = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>* {margin:0;padding:0;box-sizing:border-box} html,body,#map{width:100%;height:100%}</style>
</head>
<body>
<div id="map"></div>
<script>
var map = L.map('map', {zoomControl:true}).setView([5.3611, 10.2769], 13);
var marker = null;
var isSat = false;
var layerNormal = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});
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
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
        { headers: { 'User-Agent': 'MoneylandFinances/1.0' } }
      );
      const d = await r.json();
      setMarqueur({ lat, lon, adresse: d.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}` });
    } catch {
      setMarqueur({ lat, lon, adresse: `${lat.toFixed(5)}, ${lon.toFixed(5)}` });
    }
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
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(texte)}&format=json&limit=5`,
          { headers: { 'User-Agent': 'MoneylandFinances/1.0' } }
        );
        setSuggestions(await r.json());
      } catch {}
    }, 600);
  }

  function choisirSuggestion(item: NominatimResult) {
    const lat = parseFloat(item.lat), lon = parseFloat(item.lon);
    envoyer({ type: 'goTo', lat, lon });
    setMarqueur({ lat, lon, adresse: item.display_name });
    setRecherche(item.display_name);
    setSuggestions([]);
  }

  function valider() {
    if (!marqueur) { Alert.alert('Requis', 'Choisissez une position sur la carte.'); return; }
    onValidate(marqueur);
  }

  return (
    <View style={s.conteneur}>
      {/* Barre de recherche + position */}
      <View style={s.topBar}>
        <View style={s.rechercheBox}>
          <Ionicons name="search-outline" size={16} color="#888" />
          <TextInput
            style={s.rechercheInput}
            value={recherche}
            onChangeText={lancerRecherche}
            placeholder="Rechercher une adresse…"
            placeholderTextColor="#AAA"
          />
          {recherche.length > 0 && (
            <TouchableOpacity onPress={() => { setRecherche(''); setSuggestions([]); }}>
              <Ionicons name="close-circle" size={16} color="#CCC" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={s.btnPos} onPress={maPosition} disabled={geoChargement}>
          {geoChargement
            ? <ActivityIndicator size="small" color={Couleurs.primaire} />
            : <Ionicons name="navigate" size={18} color={Couleurs.primaire} />}
        </TouchableOpacity>
      </View>

      {/* Suggestions autocomplete */}
      {suggestions.length > 0 && (
        <View style={s.suggestionsBox}>
          {suggestions.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[s.suggestionItem, i < suggestions.length - 1 && { borderBottomWidth: 1, borderBottomColor: '#F0F0F0' }]}
              onPress={() => choisirSuggestion(item)}
            >
              <Ionicons name="location-outline" size={14} color={Couleurs.primaire} style={{ marginTop: 2 }} />
              <Text style={s.suggestionTxt} numberOfLines={2}>{item.display_name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Carte Leaflet */}
      <View style={s.mapWrap}>
        <WebView
          ref={webviewRef}
          source={{ html: HTML_CARTE }}
          style={StyleSheet.absoluteFill}
          originWhitelist={['*']}
          javaScriptEnabled
          onMessage={onMessage}
          scrollEnabled={false}
          mixedContentMode="always"
        />

        {/* Toggle satellite / normale */}
        <TouchableOpacity style={s.btnToggle} onPress={() => envoyer({ type: 'toggleLayer' })}>
          <Ionicons name={isSat ? 'map-outline' : 'earth-outline'} size={14} color="#333" />
          <Text style={s.btnToggleTxt}>{isSat ? 'Vue normale' : 'Satellite'}</Text>
        </TouchableOpacity>
      </View>

      {/* Adresse sélectionnée */}
      {marqueur && (
        <View style={s.adresseBox}>
          <Ionicons name="location" size={15} color={Couleurs.primaire} />
          <Text style={s.adresseTxt} numberOfLines={2}>{marqueur.adresse}</Text>
        </View>
      )}

      <View style={s.boutonWrap}>
        <BoutonPrincipal titre="Valider cette localisation" onPress={valider} desactive={!marqueur} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#fff' },

  topBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 10, zIndex: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  rechercheBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F5F6FA', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 9,
    borderWidth: 1, borderColor: '#E8E8E8',
  },
  rechercheInput: { flex: 1, fontSize: 13, color: '#111' },
  btnPos: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
  },

  suggestionsBox: {
    position: 'absolute', top: 62, left: 10, right: 10, zIndex: 20,
    backgroundColor: '#fff', borderRadius: 12,
    borderWidth: 1, borderColor: '#E0E0E0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.12, shadowRadius: 8, elevation: 10,
  },
  suggestionItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12 },
  suggestionTxt: { flex: 1, fontSize: 12, color: '#333', lineHeight: 17 },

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
    backgroundColor: '#F0F9F0', padding: 12, marginHorizontal: 10, marginTop: 8,
    borderRadius: 10, borderWidth: 1, borderColor: '#C8E6C9',
  },
  adresseTxt: { flex: 1, fontSize: 12, color: '#333', lineHeight: 17 },

  boutonWrap: { padding: 10 },
});
