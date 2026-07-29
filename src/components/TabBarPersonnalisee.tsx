import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';
import { useLangue } from '../contexts/LangueContext';

const { width } = Dimensions.get('window');

const TABS = [
  { name: 'index',   cle: 'tab.accueil', iconeA: 'home',        iconeI: 'home-outline' },
  { name: 'comptes', cle: 'tab.comptes', iconeA: 'card',        iconeI: 'card-outline' },
  { name: 'epargne', cle: 'tab.epargne', iconeA: 'trending-up', iconeI: 'trending-up-outline' },
  { name: 'credits', cle: 'tab.credits', iconeA: 'cash',        iconeI: 'cash-outline' },
  { name: 'profil',  cle: 'tab.profil',  iconeA: 'person',      iconeI: 'person-outline' },
];

const PILULE_W = width - 32;
const TAB_W    = PILULE_W / TABS.length;
const INDIC_W  = TAB_W - 10;
const INDIC_H  = 52;

interface Props {
  state: any;
  navigation: any;
}

export default function TabBarPersonnalisee({ state, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useLangue();
  const { C } = useTheme();
  const s = React.useMemo(() => creerStyles(C), [C]);
  const indicX  = useRef(new Animated.Value(state.index * TAB_W + 5)).current;
  const echelles = useRef(TABS.map((_, i) => new Animated.Value(i === state.index ? 1 : 0.85))).current;

  useEffect(() => {
    Animated.spring(indicX, {
      toValue: state.index * TAB_W + 5,
      useNativeDriver: true,
      tension: 75,
      friction: 11,
    }).start();

    echelles.forEach((e, i) => {
      Animated.spring(e, {
        toValue: i === state.index ? 1 : 0.85,
        useNativeDriver: true,
        tension: 100,
        friction: 10,
      }).start();
    });
  }, [state.index]);

  return (
    <View style={[s.enveloppe, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={s.pilule}>
        <Animated.View
          style={[
            s.indicateur,
            { width: INDIC_W, transform: [{ translateX: indicX }] },
          ]}
        />

        {TABS.map((tab, index) => {
          const focused = state.index === index;
          const route   = state.routes[index];

          return (
            <TouchableOpacity
              key={tab.name}
              style={s.tab}
              onPress={() => navigation.navigate(route.name)}
              activeOpacity={0.85}
            >
              <Animated.View
                style={[s.tabContenu, { transform: [{ scale: echelles[index] }] }]}
              >
                <Ionicons
                  name={(focused ? tab.iconeA : tab.iconeI) as any}
                  size={21}
                  color={focused ? C.primaire : 'rgba(255,255,255,0.6)'}
                />
                <Text
                  style={[s.label, focused ? s.labelActif : s.labelInactif]}
                  numberOfLines={1}
                >
                  {t(tab.cle)}
                </Text>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    enveloppe: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingTop: 8,
      backgroundColor: 'transparent',
    },
    pilule: {
      width: PILULE_W,
      height: 62,
      backgroundColor: C.primaire,
      borderRadius: 31,
      flexDirection: 'row',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 14,
      elevation: 14,
      overflow: 'hidden',
    },
    indicateur: {
      position: 'absolute',
      height: INDIC_H,
      backgroundColor: '#fff',
      borderRadius: INDIC_H / 2,
      top: (62 - INDIC_H) / 2,
      left: 0,
      zIndex: 0,
    },
    tab: {
      width: TAB_W,
      height: 62,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },
    tabContenu: { alignItems: 'center', justifyContent: 'center' },
    label: { fontSize: 9, fontWeight: '700', marginTop: 2 },
    labelActif: { color: C.primaire },
    labelInactif: { color: 'rgba(255,255,255,0.6)' },
  });
}
