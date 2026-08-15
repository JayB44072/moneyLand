import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, Modal, TouchableOpacity, StyleSheet,
  Animated, Platform, NativeSyntheticEvent, NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

const ITEM_H = 44;
const VISIBLE = 5;
const PICKER_H = ITEM_H * VISIBLE;
const PAD = ITEM_H * Math.floor(VISIBLE / 2);

const JOURS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const NOMS_MOIS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];
const ANNEES = Array.from(
  { length: new Date().getFullYear() - 1939 },
  (_, i) => String(new Date().getFullYear() - i),
);

interface RoueProps {
  items: string[];
  index: number;
  onChange: (i: number) => void;
  largeur: number;
  C: PaletteTheme;
}

function Roue({ items, index, onChange, largeur, C }: RoueProps) {
  const scrollRef = useRef<Animated.FlatList>(null);
  const scrollY = useRef(new Animated.Value(index * ITEM_H)).current;
  const momentum = useRef(false);

  const snap = useCallback((y: number) => {
    const idx = Math.round(y / ITEM_H);
    const clamped = Math.max(0, Math.min(idx, items.length - 1));
    if (clamped !== index) onChange(clamped);
  }, [index, items.length, onChange]);

  const onMomentumEnd = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    momentum.current = false;
    snap(e.nativeEvent.contentOffset.y);
  }, [snap]);

  const onScrollEnd = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!momentum.current) snap(e.nativeEvent.contentOffset.y);
  }, [snap]);

  const onBeginDrag = useCallback(() => { momentum.current = false; }, []);
  const onEndDrag = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (e.nativeEvent.velocity && Math.abs(e.nativeEvent.velocity.y) > 0.3) {
      momentum.current = true;
    }
  }, []);

  const renderItem = useCallback(({ item, index: i }: { item: string; index: number }) => {
    const inputRange = [(i - 2) * ITEM_H, (i - 1) * ITEM_H, i * ITEM_H, (i + 1) * ITEM_H, (i + 2) * ITEM_H];

    const scale = scrollY.interpolate({
      inputRange,
      outputRange: [0.75, 0.88, 1, 0.88, 0.75],
      extrapolate: 'clamp',
    });
    const opacity = scrollY.interpolate({
      inputRange,
      outputRange: [0.25, 0.5, 1, 0.5, 0.25],
      extrapolate: 'clamp',
    });
    const rotateX = scrollY.interpolate({
      inputRange,
      outputRange: ['-50deg', '-25deg', '0deg', '25deg', '50deg'],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View
        style={{
          height: ITEM_H,
          justifyContent: 'center',
          alignItems: 'center',
          transform: [{ scale }, { perspective: 800 }, { rotateX }],
          opacity,
        }}
      >
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: '#1A1A1A',
          textAlign: 'center',
        }}>
          {item}
        </Text>
      </Animated.View>
    );
  }, [scrollY]);

  return (
    <View style={{ width: largeur, height: PICKER_H }}>
      <Animated.FlatList
        ref={scrollRef}
        data={items}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        bounces={false}
        contentContainerStyle={{ paddingVertical: PAD }}
        getItemLayout={(_, i) => ({ length: ITEM_H, offset: ITEM_H * i, index: i })}
        initialScrollIndex={index}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        onScrollBeginDrag={onBeginDrag}
        onScrollEndDrag={onEndDrag}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        onScrollToIndexFailed={() => {}}
      />
    </View>
  );
}

interface Props {
  visible: boolean;
  onFermer: () => void;
  onValider: (date: string) => void;
}

export default function SelecteurDate({ visible, onFermer, onValider }: Props) {
  const { C } = useTheme();
  const [jour, setJour] = useState(0);
  const [mois, setMois] = useState(0);
  const [anneeIdx, setAnneeIdx] = useState(25);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 1, damping: 22, stiffness: 220, mass: 0.8, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      slideAnim.setValue(0);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  function valider() {
    const j = JOURS[jour];
    const m = String(mois + 1).padStart(2, '0');
    const a = ANNEES[anneeIdx];
    onValider(`${j}/${m}/${a}`);
    onFermer();
  }

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [400, 0],
  });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onFermer}>
      <View style={s.fond}>
        <Animated.View style={[s.overlay, { opacity: fadeAnim }]}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onFermer} activeOpacity={1} />
        </Animated.View>

        <Animated.View style={[s.carte, { transform: [{ translateY }] }]}>
          <View style={s.poignee} />

          <View style={s.entete}>
            <TouchableOpacity onPress={onFermer} style={s.btnAction}>
              <Text style={s.txtAnnuler}>Annuler</Text>
            </TouchableOpacity>
            <Text style={[s.titre, { color: C.primaire }]}>Date de naissance</Text>
            <TouchableOpacity onPress={valider} style={s.btnAction}>
              <View style={[s.btnValider, { backgroundColor: C.primaire }]}>
                <Ionicons name="checkmark" size={18} color="#fff" />
                <Text style={s.txtValider}>OK</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={s.pickerZone}>
            <View style={s.indicateur} />

            <View style={s.roues}>
              <Roue items={JOURS} index={jour} onChange={setJour} largeur={70} C={C} />
              <Roue items={NOMS_MOIS} index={mois} onChange={setMois} largeur={140} C={C} />
              <Roue items={ANNEES} index={anneeIdx} onChange={setAnneeIdx} largeur={80} C={C} />
            </View>
          </View>

          <View style={s.apercu}>
            <View style={[s.apercuBadge, { backgroundColor: C.primaire + '10' }]}>
              <Ionicons name="calendar" size={16} color={C.primaire} />
              <Text style={[s.apercuTexte, { color: C.primaire }]}>
                {JOURS[jour]} {NOMS_MOIS[mois]} {ANNEES[anneeIdx]}
              </Text>
            </View>
          </View>

          <View style={{ height: Platform.OS === 'ios' ? 34 : 16 }} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  fond: { flex: 1, justifyContent: 'flex-end' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  carte: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 12,
  },
  poignee: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  titre: { fontSize: 16, fontWeight: '700' },
  btnAction: { minWidth: 64 },
  txtAnnuler: { fontSize: 15, color: '#999', fontWeight: '500' },
  btnValider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  txtValider: { fontSize: 14, color: '#fff', fontWeight: '700' },
  pickerZone: {
    height: PICKER_H,
    marginHorizontal: 20,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#FAFAFA',
  },
  indicateur: {
    position: 'absolute',
    top: PAD,
    left: 12,
    right: 12,
    height: ITEM_H,
    borderRadius: 12,
    backgroundColor: 'rgba(26, 107, 47, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(26, 107, 47, 0.15)',
    zIndex: 1,
    pointerEvents: 'none',
  },
  roues: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: PICKER_H,
    zIndex: 2,
  },
  apercu: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  apercuBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
  },
  apercuTexte: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
