import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, FlatList,
  StyleSheet,
} from 'react-native';
import { useTheme, PaletteTheme } from '../contexts/ThemeContext';

const ITEM_H = 44;

const JOURS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const MOIS = [
  '01 - Janvier', '02 - Février', '03 - Mars', '04 - Avril',
  '05 - Mai', '06 - Juin', '07 - Juillet', '08 - Août',
  '09 - Septembre', '10 - Octobre', '11 - Novembre', '12 - Décembre',
];
const ANNEES = Array.from(
  { length: new Date().getFullYear() - 1939 },
  (_, i) => String(new Date().getFullYear() - i)
);

interface ColonneProps {
  titre: string;
  items: string[];
  selectionne: number;
  onSelect: (i: number) => void;
  C: PaletteTheme;
}

function Colonne({ titre, items, selectionne, onSelect, C }: ColonneProps) {
  const col = React.useMemo(() => creerColStyles(C), [C]);
  return (
    <View style={col.conteneur}>
      <Text style={col.titre}>{titre}</Text>
      <FlatList
        data={items}
        keyExtractor={(_, i) => String(i)}
        showsVerticalScrollIndicator={false}
        initialScrollIndex={selectionne}
        getItemLayout={(_, index) => ({ length: ITEM_H, offset: ITEM_H * index, index })}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={[col.item, index === selectionne && col.itemActif]}
            onPress={() => onSelect(index)}
          >
            <Text style={[col.texte, index === selectionne && col.texteActif]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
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
  const s = React.useMemo(() => creerStyles(C), [C]);
  const [jour, setJour] = useState(0);
  const [mois, setMois] = useState(0);
  const [anneeIdx, setAnneeIdx] = useState(25);

  function valider() {
    const j = JOURS[jour];
    const m = String(mois + 1).padStart(2, '0');
    const a = ANNEES[anneeIdx];
    onValider(`${j}/${m}/${a}`);
    onFermer();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onFermer}
    >
      <View style={s.fond}>
        <TouchableOpacity style={s.fondTouchable} onPress={onFermer} />
        <View style={s.carte}>
          <View style={s.entete}>
            <TouchableOpacity onPress={onFermer} style={s.btnAction}>
              <Text style={s.txtAnnuler}>Annuler</Text>
            </TouchableOpacity>
            <Text style={s.titre}>Date de naissance</Text>
            <TouchableOpacity onPress={valider} style={s.btnAction}>
              <Text style={s.txtValider}>Valider</Text>
            </TouchableOpacity>
          </View>

          <View style={s.colonnes}>
            <Colonne titre="Jour"  items={JOURS}  selectionne={jour}     onSelect={setJour}     C={C} />
            <View style={s.separateur} />
            <Colonne titre="Mois"  items={MOIS}   selectionne={mois}     onSelect={setMois}     C={C} />
            <View style={s.separateur} />
            <Colonne titre="Année" items={ANNEES} selectionne={anneeIdx} onSelect={setAnneeIdx} C={C} />
          </View>

          <View style={s.apercu}>
            <Text style={s.apercuTexte}>
              {JOURS[jour]} / {String(mois + 1).padStart(2, '0')} / {ANNEES[anneeIdx]}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function creerColStyles(C: PaletteTheme) {
  return StyleSheet.create({
    conteneur: { flex: 1 },
    titre: {
      textAlign: 'center', fontSize: 11, fontWeight: '700',
      color: C.texteSecondaire, textTransform: 'uppercase', letterSpacing: 0.5,
      paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    item: { height: ITEM_H, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
    itemActif: { backgroundColor: C.primaire + '15', borderRadius: 8 },
    texte: { fontSize: 14, color: C.texteSecondaire, textAlign: 'center' },
    texteActif: { fontSize: 15, fontWeight: '700', color: C.primaire },
  });
}

function creerStyles(C: PaletteTheme) {
  return StyleSheet.create({
    fond: { flex: 1, justifyContent: 'flex-end' },
    fondTouchable: { flex: 1, backgroundColor: C.overlay },
    carte: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '70%' },
    entete: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingVertical: 16,
      borderBottomWidth: 1, borderBottomColor: C.bordure,
    },
    titre: { fontSize: 16, fontWeight: '700', color: C.texte },
    btnAction: { padding: 4, minWidth: 64 },
    txtAnnuler: { fontSize: 15, color: C.texteSecondaire },
    txtValider: { fontSize: 15, color: C.primaire, fontWeight: '700', textAlign: 'right' },
    colonnes: {
      flexDirection: 'row', height: 220, paddingHorizontal: 8, paddingVertical: 8,
    },
    separateur: { width: 1, backgroundColor: C.bordure, marginVertical: 8 },
    apercu: { alignItems: 'center', paddingVertical: 14, borderTopWidth: 1, borderTopColor: C.bordure },
    apercuTexte: { fontSize: 18, fontWeight: '700', color: C.primaire, letterSpacing: 1 },
  });
}
