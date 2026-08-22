import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { Image } from 'expo-image';
import { CameraView } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

interface Props {
  rectoVerso?: boolean;
  onValidate: (uri: string, face: 'recto' | 'verso', done: boolean) => void;
}

export default function ScannerDoc({ rectoVerso, onValidate }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const cameraRef = useRef<CameraView>(null);
  const [apercu, setApercu] = useState<string | null>(null);
  const [capture, setCapture] = useState(false);
  const [face, setFace] = useState<'recto' | 'verso'>('recto');

  async function capturer() {
    if (!cameraRef.current || capture) return;
    setCapture(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85, skipProcessing: false });
      if (photo?.uri) {
        // Copie vers documentDirectory : le cache caméra est purgé dès que
        // le composant démonte, ce qui rend les URIs précédentes invalides
        // au moment de l'envoi groupé en fin de parcours.
        // @ts-ignore — moduleResolution:node ne lit pas exports de expo-file-system, mais l'API legacy est bien là au runtime
        const dest = `${FileSystem.documentDirectory}scan_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: photo.uri, to: dest });
        setApercu(dest);
      }
    } catch {
      Alert.alert('Erreur', 'Impossible de capturer. Réessayez.');
    } finally {
      setCapture(false);
    }
  }

  function valider() {
    if (!apercu) return;
    const estDerniere = !rectoVerso || face === 'verso';
    onValidate(apercu, face, estDerniere);
    if (rectoVerso && face === 'recto') {
      setFace('verso');
      setApercu(null);
    }
  }

  return (
    <>
      {rectoVerso && (
        <View style={[s.faceBadge, { backgroundColor: face === 'recto' ? '#1565C0' : '#6A1B9A' }]}>
          <Text style={s.faceTexte}>{face === 'recto' ? 'RECTO' : 'VERSO'}</Text>
        </View>
      )}

      <View style={s.scanZone}>
        {apercu ? (
          <Image source={{ uri: apercu }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
        )}
        {!apercu && (
          <>
            <View style={[s.coin, s.coinTL]} />
            <View style={[s.coin, s.coinTR]} />
            <View style={[s.coin, s.coinBL]} />
            <View style={[s.coin, s.coinBR]} />
            <View style={s.hintBas}>
              <Text style={s.hint}>Placez le document dans le cadre</Text>
            </View>
          </>
        )}
      </View>

      <View style={s.actions}>
        {apercu ? (
          <>
            <TouchableOpacity style={s.btnSec} onPress={() => setApercu(null)}>
              <Ionicons name="refresh-outline" size={18} color="#ccc" />
              <Text style={s.btnSecTxt}>Reprendre</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnPrincipal} onPress={valider}>
              <Ionicons name="checkmark-outline" size={18} color="#fff" />
              <Text style={s.btnPrincipalTxt}>
                {rectoVerso && face === 'recto' ? 'Valider le recto →' : 'Valider'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity style={[s.btnPrincipal, { flex: 1 }]} onPress={capturer} disabled={capture}>
            {capture ? <ActivityIndicator color="#fff" /> : <Ionicons name="camera-outline" size={26} color="#fff" />}
            <Text style={s.btnPrincipalTxt}>{capture ? 'Capture…' : 'Scanner'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    faceBadge: {
      alignSelf: 'flex-end', marginHorizontal: 16, marginVertical: 8,
      paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8,
    },
    faceTexte: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
    scanZone: { flex: 1, overflow: 'hidden' },
    coin: { position: 'absolute', width: 32, height: 32, borderColor: '#fff', borderWidth: 3 },
    coinTL: { top: 16, left: 16, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 5 },
    coinTR: { top: 16, right: 16, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 5 },
    coinBL: { bottom: 80, left: 16, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 5 },
    coinBR: { bottom: 80, right: 16, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 5 },
    hintBas: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center' },
    hint: {
      color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '500',
      backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20,
    },
    actions: {
      backgroundColor: '#1a1a1a', paddingVertical: 18, paddingHorizontal: 20,
      flexDirection: 'row', gap: 12, alignItems: 'center',
    },
    btnPrincipal: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: C.primaire, borderRadius: 14, paddingVertical: 16,
    },
    btnPrincipalTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
    btnSec: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#2a2a2a', borderRadius: 14, paddingVertical: 16,
    },
    btnSecTxt: { color: '#ccc', fontSize: 14, fontWeight: '600' },
  });
}
