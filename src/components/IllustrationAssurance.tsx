import React, { ReactElement } from 'react';
import Svg, { Circle, Ellipse, Path, Rect, Polygon, Line } from 'react-native-svg';
import type { TypeAssurance } from '../types';

const V = '#2E7D32';   // vert foncé
const L = '#4CAF50';   // vert clair
const A = '#A5D6A7';   // vert pâle
const B = '#E8F5E9';   // fond vert très pâle
const O = '#FF8F00';   // orange accent
const R = '#E53935';   // rouge
const W = '#FFFFFF';
const G2 = '#F5F5F5';  // gris clair
const S = '#5D4037';   // marron peau

// ─── AUTOMOBILE ───────────────────────────────────────────────────────────────
function Auto() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      {/* Fond cercle */}
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Route */}
      <Ellipse cx="90" cy="115" rx="55" ry="8" fill={A} opacity="0.5" />
      {/* Carrosserie */}
      <Path d="M40 85 Q45 70 65 65 L80 58 Q90 55 100 58 L115 65 Q135 70 140 85 Z" fill={L} />
      <Path d="M40 85 L40 95 Q40 100 46 100 L134 100 Q140 100 140 95 L140 85 Z" fill={V} />
      {/* Toit */}
      <Path d="M65 65 L70 50 L110 50 L115 65 Z" fill={L} />
      {/* Vitres */}
      <Path d="M72 64 L75 53 L105 53 L108 64 Z" fill="#B3E5FC" opacity="0.85" />
      {/* Roues */}
      <Circle cx="62" cy="100" r="14" fill="#424242" />
      <Circle cx="62" cy="100" r="8" fill="#757575" />
      <Circle cx="62" cy="100" r="4" fill={W} />
      <Circle cx="118" cy="100" r="14" fill="#424242" />
      <Circle cx="118" cy="100" r="8" fill="#757575" />
      <Circle cx="118" cy="100" r="4" fill={W} />
      {/* Phares */}
      <Rect x="136" y="80" width="8" height="6" rx="2" fill="#FFF59D" />
      <Rect x="36" y="80" width="8" height="6" rx="2" fill="#FF8F00" />
      {/* Bouclier */}
      <Path d="M148 25 L148 45 Q148 55 140 58 Q132 55 132 45 L132 25 L140 22 Z" fill={V} />
      <Path d="M140 32 L137 38 L140 42 L143 38 Z" fill={W} />
    </Svg>
  );
}

// ─── TRANSPORT ────────────────────────────────────────────────────────────────
function Transport() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      <Ellipse cx="90" cy="115" rx="55" ry="7" fill={A} opacity="0.5" />
      {/* Cabine */}
      <Rect x="110" y="62" width="38" height="38" rx="5" fill={L} />
      <Rect x="112" y="65" width="22" height="18" rx="3" fill="#B3E5FC" opacity="0.9" />
      {/* Remorque */}
      <Rect x="32" y="58" width="82" height="42" rx="4" fill={V} />
      <Rect x="36" y="62" width="74" height="34" rx="3" fill={L} />
      {/* Lignes remorque */}
      <Line x1="62" y1="62" x2="62" y2="96" stroke={V} strokeWidth="2" />
      <Line x1="84" y1="62" x2="84" y2="96" stroke={V} strokeWidth="2" />
      <Line x1="106" y1="62" x2="106" y2="96" stroke={V} strokeWidth="2" />
      {/* Roues */}
      <Circle cx="52" cy="100" r="13" fill="#424242" />
      <Circle cx="52" cy="100" r="7" fill="#757575" />
      <Circle cx="52" cy="100" r="3" fill={W} />
      <Circle cx="80" cy="100" r="13" fill="#424242" />
      <Circle cx="80" cy="100" r="7" fill="#757575" />
      <Circle cx="80" cy="100" r="3" fill={W} />
      <Circle cx="135" cy="100" r="13" fill="#424242" />
      <Circle cx="135" cy="100" r="7" fill="#757575" />
      <Circle cx="135" cy="100" r="3" fill={W} />
      {/* Phare */}
      <Rect x="144" y="72" width="7" height="5" rx="2" fill="#FFF59D" />
    </Svg>
  );
}

// ─── MALADIE ──────────────────────────────────────────────────────────────────
function Maladie() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Croix médicale fond */}
      <Rect x="70" y="38" width="40" height="64" rx="8" fill={A} />
      <Rect x="54" y="54" width="72" height="32" rx="8" fill={A} />
      {/* Croix médicale */}
      <Rect x="75" y="42" width="30" height="56" rx="6" fill={W} />
      <Rect x="58" y="58" width="64" height="24" rx="6" fill={W} />
      <Rect x="80" y="48" width="20" height="44" rx="4" fill={L} />
      <Rect x="64" y="64" width="52" height="12" rx="4" fill={L} />
      {/* Cœur */}
      <Path d="M83 68 Q83 62 90 62 Q97 62 97 68 Q97 74 90 80 Q83 74 83 68 Z" fill={R} />
      {/* Stéthoscope */}
      <Path d="M108 88 Q118 88 118 78 Q118 70 112 70" stroke={V} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Circle cx="112" cy="68" r="5" fill="none" stroke={V} strokeWidth="3" />
      <Circle cx="112" cy="68" r="2" fill={V} />
    </Svg>
  );
}

// ─── VIE ──────────────────────────────────────────────────────────────────────
function Vie() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Soleil */}
      <Circle cx="90" cy="38" r="12" fill="#FFF59D" />
      {/* Papa */}
      <Circle cx="68" cy="62" r="9" fill={S} />
      <Path d="M58 100 Q58 78 68 78 Q78 78 78 100 Z" fill={L} />
      {/* Maman */}
      <Circle cx="112" cy="62" r="9" fill={S} />
      <Path d="M100 100 Q100 78 112 78 Q122 78 122 100 Z" fill={V} />
      {/* Enfant */}
      <Circle cx="90" cy="72" r="7" fill={S} />
      <Path d="M82 100 Q82 84 90 84 Q98 84 98 100 Z" fill={O} />
      {/* Cœur */}
      <Path d="M82 48 Q82 42 90 42 Q98 42 98 48 Q98 55 90 62 Q82 55 82 48 Z" fill={R} />
      {/* Sol */}
      <Ellipse cx="90" cy="110" rx="45" ry="6" fill={A} opacity="0.6" />
    </Svg>
  );
}

// ─── RETRAITE ─────────────────────────────────────────────────────────────────
function Retraite() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Parapluie */}
      <Path d="M90 38 Q68 38 60 55 Q68 50 76 52 Q82 45 90 48 Q98 45 104 52 Q112 50 120 55 Q112 38 90 38 Z" fill={V} />
      <Line x1="90" y1="38" x2="90" y2="85" stroke={V} strokeWidth="3" strokeLinecap="round" />
      <Path d="M90 85 Q88 92 92 92" stroke={V} strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Personnes âgées */}
      <Circle cx="75" cy="72" r="8" fill={S} />
      <Path d="M67 105 Q67 85 75 85 Q83 85 83 105 Z" fill={L} />
      <Circle cx="105" cy="72" r="8" fill={S} />
      <Path d="M97 105 Q97 85 105 85 Q113 85 113 105 Z" fill={V} />
      {/* Cannes */}
      <Line x1="66" y1="92" x2="60" y2="108" stroke={S} strokeWidth="3" strokeLinecap="round" />
      <Line x1="114" y1="92" x2="120" y2="108" stroke={S} strokeWidth="3" strokeLinecap="round" />
      {/* Sol */}
      <Ellipse cx="90" cy="112" rx="45" ry="6" fill={A} opacity="0.5" />
    </Svg>
  );
}

// ─── INCENDIE ─────────────────────────────────────────────────────────────────
function Incendie() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Maison */}
      <Polygon points="90,35 50,65 130,65" fill={V} />
      <Rect x="55" y="65" width="70" height="45" rx="2" fill={L} />
      {/* Porte */}
      <Rect x="78" y="82" width="24" height="28" rx="4" fill={V} />
      <Circle cx="98" cy="97" r="2" fill={W} />
      {/* Fenêtre */}
      <Rect x="60" y="72" width="16" height="14" rx="2" fill="#B3E5FC" />
      <Line x1="68" y1="72" x2="68" y2="86" stroke={L} strokeWidth="1.5" />
      <Line x1="60" y1="79" x2="76" y2="79" stroke={L} strokeWidth="1.5" />
      {/* Flammes */}
      <Path d="M108 68 Q112 58 108 50 Q116 56 118 50 Q124 58 120 68 Z" fill={O} opacity="0.9" />
      <Path d="M112 68 Q115 60 113 54 Q119 60 117 68 Z" fill={R} opacity="0.8" />
      {/* Extincteur */}
      <Rect x="28" y="78" width="14" height="22" rx="5" fill={R} />
      <Rect x="30" y="72" width="10" height="8" rx="3" fill="#757575" />
      <Line x1="38" y1="76" x2="50" y2="70" stroke="#757575" strokeWidth="2" strokeLinecap="round" />
      {/* Sol */}
      <Ellipse cx="90" cy="113" rx="48" ry="6" fill={A} opacity="0.5" />
    </Svg>
  );
}

// ─── HÉRITAGE ─────────────────────────────────────────────────────────────────
function Heritage() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Tronc */}
      <Rect x="82" y="85" width="16" height="28" rx="4" fill={S} />
      <Path d="M74 96 Q80 90 90 88 Q100 90 106 96" fill="#8D6E63" />
      {/* Feuillage */}
      <Circle cx="90" cy="68" r="28" fill={L} />
      <Circle cx="68" cy="75" r="18" fill={A} />
      <Circle cx="112" cy="75" r="18" fill={A} />
      <Circle cx="90" cy="50" r="16" fill={V} />
      {/* Feuilles dorées */}
      <Circle cx="78" cy="60" r="7" fill="#FFF59D" opacity="0.7" />
      <Circle cx="102" cy="65" r="6" fill="#FFE082" opacity="0.7" />
      <Circle cx="88" cy="72" r="5" fill="#FFF59D" opacity="0.6" />
      {/* Pièces */}
      <Circle cx="58" cy="106" r="8" fill="#FFD600" />
      <Circle cx="58" cy="106" r="5" fill="#FFC107" />
      <Circle cx="74" cy="112" r="8" fill="#FFD600" />
      <Circle cx="74" cy="112" r="5" fill="#FFC107" />
      <Circle cx="90" cy="115" r="8" fill="#FFD600" />
      <Circle cx="90" cy="115" r="5" fill="#FFC107" />
      <Ellipse cx="80" cy="118" rx="30" ry="5" fill={A} opacity="0.5" />
    </Svg>
  );
}

// ─── VOYAGE ───────────────────────────────────────────────────────────────────
function Voyage() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Globe */}
      <Circle cx="90" cy="80" r="36" fill="#B3E5FC" />
      <Path d="M54 80 Q68 72 90 75 Q112 78 126 80 Q112 88 90 85 Q68 82 54 80 Z" fill={L} opacity="0.6" />
      <Ellipse cx="90" cy="80" rx="14" ry="36" fill="none" stroke="#81D4FA" strokeWidth="1.5" />
      <Ellipse cx="90" cy="80" rx="36" ry="9" fill="none" stroke="#81D4FA" strokeWidth="1.5" />
      {/* Continents simplifiés */}
      <Path d="M75 68 Q82 64 88 66 Q86 72 80 73 Z" fill={L} />
      <Path d="M95 75 Q105 72 110 76 Q108 82 102 82 Z" fill={L} />
      {/* Avion */}
      <Path d="M35 42 L80 56 L100 50 Q110 48 110 54 Q110 60 100 58 L80 64 L35 56 Z" fill={W} />
      <Path d="M55 56 L58 48 L70 52 Z" fill={W} />
      <Path d="M52 56 L50 62 L60 60 Z" fill={W} />
      <Rect x="100" y="51" width="14" height="6" rx="2" fill={V} />
    </Svg>
  );
}

// ─── DÉCÈS ────────────────────────────────────────────────────────────────────
function Deces() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Colombe */}
      <Path d="M90 55 Q80 50 70 55 Q65 65 75 68 Q80 70 85 68 L90 75 L95 68 Q100 70 105 68 Q115 65 110 55 Q100 50 90 55 Z" fill={W} />
      <Path d="M72 58 Q68 52 62 55 Q65 60 72 60 Z" fill={W} />
      <Path d="M108 58 Q112 52 118 55 Q115 60 108 60 Z" fill={W} />
      <Circle cx="82" cy="60" r="2" fill="#424242" />
      <Path d="M78 63 L74 67" stroke="#FFCA28" strokeWidth="2" strokeLinecap="round" />
      {/* Branche d'olivier */}
      <Path d="M90 75 Q95 85 88 95 Q82 105 85 115" stroke={L} strokeWidth="3" fill="none" strokeLinecap="round" />
      <Ellipse cx="96" cy="88" rx="8" ry="5" fill={L} transform="rotate(-30 96 88)" />
      <Ellipse cx="86" cy="100" rx="8" ry="5" fill={V} transform="rotate(20 86 100)" />
      <Ellipse cx="92" cy="108" rx="6" ry="4" fill={L} transform="rotate(-10 92 108)" />
      {/* Nuages */}
      <Circle cx="42" cy="50" r="10" fill={W} opacity="0.7" />
      <Circle cx="52" cy="46" r="12" fill={W} opacity="0.7" />
      <Circle cx="62" cy="50" r="10" fill={W} opacity="0.7" />
      <Circle cx="128" cy="48" r="8" fill={W} opacity="0.5" />
      <Circle cx="136" cy="44" r="10" fill={W} opacity="0.5" />
      <Circle cx="144" cy="48" r="8" fill={W} opacity="0.5" />
    </Svg>
  );
}

// ─── RESPONSABILITÉ CIVILE ────────────────────────────────────────────────────
function ResponsabiliteCivile() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Personne gauche */}
      <Circle cx="62" cy="52" r="10" fill={S} />
      <Path d="M50 95 Q50 72 62 72 Q74 72 74 95 Z" fill={L} />
      {/* Personne droite */}
      <Circle cx="118" cy="52" r="10" fill={S} />
      <Path d="M106 95 Q106 72 118 72 Q130 72 130 95 Z" fill={V} />
      {/* Mains qui se serrent */}
      <Path d="M72 82 Q80 79 88 82 Q86 88 80 88 Q74 88 72 82 Z" fill={S} />
      <Path d="M108 82 Q100 79 92 82 Q94 88 100 88 Q106 88 108 82 Z" fill={S} />
      <Rect x="86" y="80" width="8" height="10" rx="3" fill={S} />
      {/* Étoiles / étincelles */}
      <Path d="M90 60 L91 56 L92 60 L96 61 L92 62 L91 66 L90 62 L86 61 Z" fill="#FFD600" />
      <Path d="M70 45 L71 42 L72 45 L75 46 L72 47 L71 50 L70 47 L67 46 Z" fill="#FFD600" opacity="0.7" />
      <Path d="M110 45 L111 42 L112 45 L115 46 L112 47 L111 50 L110 47 L107 46 Z" fill="#FFD600" opacity="0.7" />
      <Ellipse cx="90" cy="110" rx="45" ry="6" fill={A} opacity="0.5" />
    </Svg>
  );
}

// ─── ACCIDENT INDIVIDUEL ──────────────────────────────────────────────────────
function AccidentIndividuel() {
  return (
    <Svg width="180" height="140" viewBox="0 0 180 140">
      <Circle cx="90" cy="70" r="60" fill={B} />
      {/* Bouclier grand */}
      <Path d="M90 28 L90 28 L128 42 L128 72 Q128 100 90 115 Q52 100 52 72 L52 42 Z" fill={A} />
      <Path d="M90 35 L90 35 L122 47 L122 72 Q122 96 90 108 Q58 96 58 72 L58 47 Z" fill={L} />
      <Path d="M90 42 L90 42 L116 52 L116 72 Q116 90 90 100 Q64 90 64 72 L64 52 Z" fill={V} />
      {/* Personne dans le bouclier */}
      <Circle cx="90" cy="62" r="10" fill={S} />
      <Path d="M78 98 Q78 78 90 78 Q102 78 102 98 Z" fill={W} />
      {/* Coche */}
      <Path d="M80 72 L87 79 L102 64" stroke={W} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const ILLUSTRATIONS: Record<string, () => ReactElement> = {
  'Automobile': Auto,
  'Transport': Transport,
  'Maladie': Maladie,
  'Vie': Vie,
  'Retraite': Retraite,
  'Incendie': Incendie,
  'Héritage': Heritage,
  'Voyage': Voyage,
  'Décès': Deces,
  'Responsabilité Civile': ResponsabiliteCivile,
  'Accident Individuel': AccidentIndividuel,
};

export function IllustrationStandalone({ type }: { type: string }) {
  const Comp = ILLUSTRATIONS[type] ?? Auto;
  return <Comp />;
}
