import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, FlatList,
  StyleSheet,
} from 'react-native';
import { Couleurs } from '../constants/couleurs';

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
}

function Colonne({ titre, items, selectionne, onSelect }: ColonneProps) {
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

const col = StyleSheet.create({
  conteneur: { flex: 1 },
  titre: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  item: {
    height: ITEM_H,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  itemActif: {
    backgroundColor: '#F0F8F0',
    borderRadius: 8,
  },
  texte: {
    fontSize: 14,
    color: '#888888',
    textAlign: 'center',
  },
  texteActif: {
    fontSize: 15,
    fontWeight: '700',
    color: Couleurs.primaire,
  },
});

interface Props {
  visible: boolean;
  onFermer: () => void;
  onValider: (date: string) => void;
}

export default function SelecteurDate({ visible, onFermer, onValider }: Props) {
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
      <View style={styles.fond}>
        <TouchableOpacity style={styles.fondTouchable} onPress={onFermer} />
        <View style={styles.carte}>

          {/* En-tête */}
          <View style={styles.entete}>
            <TouchableOpacity onPress={onFermer} style={styles.btnAction}>
              <Text style={styles.txtAnnuler}>Annuler</Text>
            </TouchableOpacity>
            <Text style={styles.titre}>Date de naissance</Text>
            <TouchableOpacity onPress={valider} style={styles.btnAction}>
              <Text style={styles.txtValider}>Valider</Text>
            </TouchableOpacity>
          </View>

          {/* Colonnes */}
          <View style={styles.colonnes}>
            <Colonne
              titre="Jour"
              items={JOURS}
              selectionne={jour}
              onSelect={setJour}
            />
            <View style={styles.separateur} />
            <Colonne
              titre="Mois"
              items={MOIS}
              selectionne={mois}
              onSelect={setMois}
            />
            <View style={styles.separateur} />
            <Colonne
              titre="Année"
              items={ANNEES}
              selectionne={anneeIdx}
              onSelect={setAnneeIdx}
            />
          </View>

          {/* Aperçu */}
          <View style={styles.apercu}>
            <Text style={styles.apercuTexte}>
              {JOURS[jour]} / {String(mois + 1).padStart(2, '0')} / {ANNEES[anneeIdx]}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fond: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  fondTouchable: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  carte: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titre: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  btnAction: { padding: 4, minWidth: 64 },
  txtAnnuler: { fontSize: 15, color: '#888' },
  txtValider: {
    fontSize: 15,
    color: Couleurs.primaire,
    fontWeight: '700',
    textAlign: 'right',
  },
  colonnes: {
    flexDirection: 'row',
    height: 220,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  separateur: {
    width: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 8,
  },
  apercu: {
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  apercuTexte: {
    fontSize: 18,
    fontWeight: '700',
    color: Couleurs.primaire,
    letterSpacing: 1,
  },
});
