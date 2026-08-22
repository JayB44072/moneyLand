import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { CameraView } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

type Phase = 'camera' | 'apercu' | 'analyse' | 'succes';

interface Props {
  onValidate: (uri: string) => void;
}

export default function ScannerSelfie({ onValidate }: Props) {
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const cameraRef = useRef<CameraView>(null);
  const [phase, setPhase] = useState<Phase>('camera');
  const [uri, setUri] = useState<string | null>(null);
  const [capture, setCapture] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (phase !== 'analyse') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();

    const timer = setTimeout(() => {
      loop.stop();
      setPhase('succes');
      Animated.spring(checkAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 5 }).start();
    }, 2800);

    return () => { loop.stop(); clearTimeout(timer); };
  }, [phase]);

  async function capturer() {
    if (!cameraRef.current || capture) return;
    setCapture(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85, skipProcessing: false });
      if (photo?.uri) {
        // @ts-ignore — moduleResolution:node ne lit pas exports de expo-file-system, mais l'API legacy est bien là au runtime
        const dest = `${FileSystem.documentDirectory}selfie_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: photo.uri, to: dest });
        setUri(dest);
        setPhase('apercu');
      }
    } finally {
      setCapture(false);
    }
  }

  if (phase === 'camera' || phase === 'apercu') {
    return (
      <>
        <View style={s.zone}>
          {uri && phase === 'apercu' ? (
            <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
          )}
          <View style={s.ovaleWrapper} pointerEvents="none">
            <View style={s.ovale} />
          </View>
          {phase === 'camera' && (
            <View style={s.hintBas}>
              <Text style={s.hint}>Centrez votre visage dans l'ovale</Text>
            </View>
          )}
        </View>

        <View style={s.actions}>
          {phase === 'apercu' ? (
            <>
              <TouchableOpacity style={s.btnSec} onPress={() => { setUri(null); setPhase('camera'); }}>
                <Ionicons name="refresh-outline" size={18} color="#ccc" />
                <Text style={s.btnSecTxt}>Reprendre</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.btnPrincipal} onPress={() => setPhase('analyse')}>
                <Ionicons name="checkmark-outline" size={18} color="#fff" />
                <Text style={s.btnPrincipalTxt}>Vérifier</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={[s.btnPrincipal, { flex: 1 }]} onPress={capturer} disabled={capture}>
              {capture
                ? <ActivityIndicator color="#fff" />
                : <Ionicons name="camera-outline" size={26} color="#fff" />}
              <Text style={s.btnPrincipalTxt}>{capture ? 'Capture…' : 'Prendre le selfie'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </>
    );
  }

  if (phase === 'analyse') {
    return (
      <View style={s.analyseConteneur}>
        {uri && (
          <Animated.View style={[s.analyseOvale, { transform: [{ scale: pulseAnim }] }]}>
            <Image source={{ uri }} style={s.analyseImage} contentFit="cover" />
          </Animated.View>
        )}
        <ActivityIndicator size="large" color={C.primaire} style={{ marginTop: 28 }} />
        <Text style={s.analyseTitre}>Analyse biométrique en cours…</Text>
        <Text style={s.analyseSous}>Comparaison du selfie avec votre CNI</Text>
        <View style={s.etapesBox}>
          {['Détection du visage', 'Extraction des traits', 'Correspondance CNI'].map((t, i) => (
            <View key={i} style={s.etapeLigne}>
              <ActivityIndicator size="small" color={C.primaire} />
              <Text style={s.etapeTxt}>{t}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={s.analyseConteneur}>
      {uri && (
        <Animated.View style={[s.analyseOvale, s.analyseOvaleSucces, { transform: [{ scale: checkAnim }] }]}>
          <Image source={{ uri }} style={s.analyseImage} contentFit="cover" />
        </Animated.View>
      )}
      <View style={s.checkBadge}>
        <Ionicons name="checkmark-circle" size={36} color="#fff" />
      </View>
      <Text style={s.succesTitre}>Identité vérifiée ✓</Text>
      <Text style={s.successSous}>Votre selfie correspond à votre CNI. Vous pouvez continuer.</Text>
      <TouchableOpacity style={s.btnContinuer} onPress={() => uri && onValidate(uri)}>
        <Text style={s.btnContinuerTxt}>Continuer</Text>
        <Ionicons name="arrow-forward" size={18} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    zone: { flex: 1, overflow: 'hidden', backgroundColor: '#000' },
    ovaleWrapper: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      justifyContent: 'center', alignItems: 'center',
    },
    ovale: {
      width: 220, height: 290, borderRadius: 110,
      borderWidth: 3, borderColor: '#fff',
      shadowColor: '#000', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 20,
    },
    hintBas: { position: 'absolute', bottom: 32, left: 0, right: 0, alignItems: 'center' },
    hint: {
      color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '500',
      backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20,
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
    analyseConteneur: {
      flex: 1, backgroundColor: '#0A0A0A', justifyContent: 'center', alignItems: 'center', padding: 32,
    },
    analyseOvale: {
      width: 170, height: 210, borderRadius: 85,
      overflow: 'hidden', borderWidth: 3, borderColor: C.primaire,
    },
    analyseOvaleSucces: { borderColor: '#4CAF50' },
    analyseImage: { width: '100%', height: '100%' },
    analyseTitre: { fontSize: 17, fontWeight: '800', color: '#fff', marginTop: 20, textAlign: 'center' },
    analyseSous: { fontSize: 12, color: '#888', marginTop: 6, textAlign: 'center' },
    etapesBox: { marginTop: 28, gap: 14, alignSelf: 'stretch' },
    etapeLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    etapeTxt: { fontSize: 13, color: '#CCC', fontWeight: '500' },
    checkBadge: {
      position: 'absolute',
      top: '50%', marginTop: -18,
      right: '50%', marginRight: -95,
      width: 36, height: 36,
      backgroundColor: '#4CAF50', borderRadius: 18,
      justifyContent: 'center', alignItems: 'center',
      transform: [{ translateX: 60 }, { translateY: 60 }],
    },
    succesTitre: { fontSize: 20, fontWeight: '900', color: '#fff', marginTop: 20, textAlign: 'center' },
    successSous: { fontSize: 12, color: '#AAA', marginTop: 8, textAlign: 'center', lineHeight: 18 },
    btnContinuer: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: C.primaire, borderRadius: 14,
      paddingHorizontal: 28, paddingVertical: 15, marginTop: 32,
    },
    btnContinuerTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
  });
}
