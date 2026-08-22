# -*- coding: utf-8 -*-
"""Primitives de dessin UML 2.5.1 pour draw.io.

Un seul diagramme par fichier : les onglets multiples se voient mal selon
l'outil, et un fichier par diagramme lève toute ambiguïté.

Rendu monochrome. La spécification UML ne prescrit aucune couleur ; la teinte
n'ajoute rien à la lecture d'un modèle et disparaît à l'impression en noir et
blanc, où le diagramme doit rester intelligible.
"""

import io
import os

TRAIT = '#000000'
FOND = 'none'


def echapper(t):
    return (str(t).replace('&', '&amp;').replace('<', '&lt;')
            .replace('>', '&gt;').replace('"', '&quot;'))


class Diagramme:
    """Accumule les cellules puis écrit le fichier .drawio."""

    def __init__(self, nom, largeur=1654, hauteur=1169):
        self.nom = nom
        self.largeur = largeur
        self.hauteur = hauteur
        self.cellules = []
        self._n = 0

    def _id(self, prefixe='c'):
        self._n += 1
        return '%s%d' % (prefixe, self._n)

    # ── Primitives ────────────────────────────────────────────────────────

    def forme(self, valeur, style, x, y, l, h, ident=None):
        i = ident or self._id()
        self.cellules.append(
            '<mxCell id="%s" value="%s" style="%s" vertex="1" parent="1">'
            '<mxGeometry x="%s" y="%s" width="%s" height="%s" as="geometry"/></mxCell>'
            % (i, echapper(valeur), style, x, y, l, h))
        return i

    def lien(self, source, cible, style, valeur='', points=None):
        i = self._id('e')
        geo = '<mxGeometry relative="1" as="geometry">'
        if points:
            geo += '<Array as="points">'
            geo += ''.join('<mxPoint x="%s" y="%s"/>' % (px, py) for px, py in points)
            geo += '</Array>'
        geo += '</mxGeometry>'
        self.cellules.append(
            '<mxCell id="%s" value="%s" style="%s" edge="1" parent="1" '
            'source="%s" target="%s">%s</mxCell>'
            % (i, echapper(valeur), style, source, cible, geo))
        return i

    def lien_libre(self, x1, y1, x2, y2, style, valeur=''):
        i = self._id('e')
        self.cellules.append(
            '<mxCell id="%s" value="%s" style="%s" edge="1" parent="1">'
            '<mxGeometry relative="1" as="geometry">'
            '<mxPoint x="%s" y="%s" as="sourcePoint"/>'
            '<mxPoint x="%s" y="%s" as="targetPoint"/></mxGeometry></mxCell>'
            % (i, echapper(valeur), style, x1, y1, x2, y2))
        return i

    # ── Éléments UML ──────────────────────────────────────────────────────

    def titre(self, texte, y=20):
        return self.forme(
            texte,
            'text;html=1;fontSize=16;fontStyle=1;align=center;'
            'fillColor=none;strokeColor=none;',
            0, y, self.largeur, 28)

    def acteur(self, nom, x, y):
        return self.forme(
            nom,
            'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;'
            'outlineConnect=0;fontSize=11;strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, 30, 60)

    def cas(self, nom, x, y, l=190, h=48):
        return self.forme(
            nom,
            'ellipse;whiteSpace=wrap;html=1;fontSize=11;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def frontiere(self, nom, x, y, l, h):
        return self.forme(
            nom,
            'rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;fontSize=12;'
            'fontStyle=1;strokeColor=%s;fillColor=%s;spacingTop=4;' % (TRAIT, FOND),
            x, y, l, h)

    def association(self, a, b):
        return self.lien(a, b, 'endArrow=none;html=1;edgeStyle=orthogonalEdgeStyle;'
                               'strokeColor=%s;' % TRAIT)

    def generalisation(self, enfant, parent):
        """Trait plein, pointe triangulaire creuse, sans étiquette."""
        return self.lien(enfant, parent,
                         'endArrow=block;endFill=0;endSize=12;html=1;'
                         'edgeStyle=orthogonalEdgeStyle;strokeColor=%s;' % TRAIT)

    def inclusion(self, source, cible):
        return self.lien(source, cible,
                         'endArrow=open;endSize=10;dashed=1;html=1;'
                         'edgeStyle=orthogonalEdgeStyle;fontSize=10;strokeColor=%s;' % TRAIT,
                         '&laquo;include&raquo;')

    def extension(self, source, cible, garde=''):
        etiquette = '&laquo;extend&raquo;'
        if garde:
            etiquette += '&#10;[' + garde + ']'
        return self.lien(source, cible,
                         'endArrow=open;endSize=10;dashed=1;html=1;'
                         'edgeStyle=orthogonalEdgeStyle;fontSize=10;strokeColor=%s;' % TRAIT,
                         etiquette)

    # ── Séquence ──────────────────────────────────────────────────────────

    def ligne_de_vie(self, nom, x, y, l=140, h=800):
        return self.forme(
            nom,
            'shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;'
            'container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fontSize=11;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def message(self, x1, x2, y, texte, retour=False, asynchrone=False):
        if retour:
            style = ('html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;'
                     'fontSize=10;strokeColor=%s;' % TRAIT)
        elif asynchrone:
            style = ('html=1;verticalAlign=bottom;endArrow=open;endFill=0;endSize=10;'
                     'fontSize=10;strokeColor=%s;' % TRAIT)
        else:
            style = ('html=1;verticalAlign=bottom;endArrow=block;endFill=1;'
                     'fontSize=10;strokeColor=%s;' % TRAIT)
        return self.lien_libre(x1, y, x2, y, style, texte)

    def fragment(self, operateur, x, y, l, h, garde=''):
        i = self.forme(
            operateur,
            'shape=umlFrame;whiteSpace=wrap;html=1;fontSize=11;fontStyle=1;'
            'width=55;height=24;strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)
        if garde:
            self.forme('[' + garde + ']',
                       'text;html=1;fontSize=10;align=left;fillColor=none;strokeColor=none;',
                       x + 62, y + 2, l - 70, 18)
        return i

    def separateur(self, x, y, l, garde=''):
        self.lien_libre(x, y, x + l, y,
                        'endArrow=none;dashed=1;html=1;strokeColor=%s;' % TRAIT)
        if garde:
            self.forme('[' + garde + ']',
                       'text;html=1;fontSize=10;align=left;fillColor=none;strokeColor=none;',
                       x + 8, y + 3, l - 16, 18)

    # ── Activité ──────────────────────────────────────────────────────────

    def couloir(self, nom, x, y, l, h):
        return self.forme(
            nom,
            'swimlane;html=1;startSize=26;horizontal=0;fontSize=11;fontStyle=1;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def noeud_initial(self, x, y):
        return self.forme('', 'ellipse;html=1;fillColor=%s;strokeColor=%s;'
                              % (TRAIT, TRAIT), x, y, 26, 26)

    def noeud_final(self, x, y):
        return self.forme('', 'ellipse;html=1;shape=endState;fillColor=%s;strokeColor=%s;'
                              % (TRAIT, TRAIT), x, y, 26, 26)

    def fin_de_flux(self, x, y):
        return self.forme('', 'ellipse;html=1;shape=xor;strokeWidth=1.5;'
                              'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND), x, y, 26, 26)

    def action(self, nom, x, y, l=200, h=46):
        return self.forme(
            nom,
            'rounded=1;arcSize=40;whiteSpace=wrap;html=1;fontSize=11;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def decision(self, nom, x, y, l=140, h=66):
        return self.forme(
            nom,
            'rhombus;whiteSpace=wrap;html=1;fontSize=10;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def fusion(self, x, y):
        return self.forme('', 'rhombus;whiteSpace=wrap;html=1;'
                              'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND), x, y, 34, 34)

    def barre(self, x, y, l):
        return self.forme('', 'shape=line;direction=north;strokeWidth=5;html=1;'
                              'strokeColor=%s;' % TRAIT, x, y, l, 8)

    def objet(self, nom, x, y, l=200, h=42):
        return self.forme(
            nom,
            'rounded=0;whiteSpace=wrap;html=1;fontSize=10;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def signal_envoi(self, nom, x, y, l=190, h=40):
        return self.forme(
            nom,
            'shape=step;perimeter=stepPerimeter;whiteSpace=wrap;html=1;fixedSize=1;'
            'fontSize=10;strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def signal_reception(self, nom, x, y, l=190, h=40):
        return self.forme(
            nom,
            'shape=step;perimeter=stepPerimeter;whiteSpace=wrap;html=1;fixedSize=1;'
            'direction=west;fontSize=10;strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def flux(self, a, b, garde='', points=None):
        return self.lien(a, b,
                         'endArrow=open;endSize=10;html=1;edgeStyle=orthogonalEdgeStyle;'
                         'fontSize=10;strokeColor=%s;' % TRAIT,
                         '[' + garde + ']' if garde else '', points)

    def flux_objet(self, a, b):
        return self.lien(a, b,
                         'endArrow=open;endSize=10;dashed=1;html=1;'
                         'edgeStyle=orthogonalEdgeStyle;strokeColor=%s;' % TRAIT)

    # ── Communication ─────────────────────────────────────────────────────

    def noeud_objet(self, nom, x, y, l=200, h=40):
        return self.forme(
            nom,
            'rounded=0;whiteSpace=wrap;html=1;fontSize=11;'
            'strokeColor=%s;fillColor=%s;' % (TRAIT, FOND),
            x, y, l, h)

    def msg_com(self, a, b, texte, asynchrone=False, points=None):
        pointe = 'endArrow=open;endFill=0;' if asynchrone else 'endArrow=block;endFill=1;'
        return self.lien(a, b,
                         '%shtml=1;fontSize=10;verticalAlign=bottom;strokeColor=%s;'
                         % (pointe, TRAIT),
                         texte, points)

    # ── Classes ───────────────────────────────────────────────────────────

    def classe(self, nom, attributs, operations, x, y, l=250):
        """Rectangle à trois compartiments."""
        h_att = 14 * len(attributs) + 8
        h_op = 14 * len(operations) + 8 if operations else 0
        h = 26 + h_att + (8 + h_op if operations else 0)

        i = self._id('cl')
        self.cellules.append(
            '<mxCell id="%s" value="%s" style="swimlane;fontStyle=1;childLayout=stackLayout;'
            'horizontal=1;startSize=26;horizontalStack=0;resizeParent=0;resizeLast=1;'
            'collapsible=0;marginBottom=0;html=1;fontSize=11;strokeColor=%s;fillColor=%s;" '
            'vertex="1" parent="1"><mxGeometry x="%s" y="%s" width="%s" height="%s" '
            'as="geometry"/></mxCell>' % (i, echapper(nom), TRAIT, FOND, x, y, l, h))

        ia = self._id('a')
        self.cellules.append(
            '<mxCell id="%s" value="%s" style="text;strokeColor=none;fillColor=none;'
            'align=left;verticalAlign=top;spacingLeft=5;overflow=hidden;rotatable=0;'
            'points=[[0,0.5],[1,0.5]];portConstraint=eastwest;html=1;fontSize=10;" '
            'vertex="1" parent="%s"><mxGeometry y="26" width="%s" height="%s" '
            'as="geometry"/></mxCell>'
            % (ia, echapper('&#10;'.join(attributs)).replace('&amp;#10;', '&#10;'),
               i, l, h_att))

        if operations:
            isep = self._id('s')
            self.cellules.append(
                '<mxCell id="%s" value="" style="line;strokeWidth=1;fillColor=none;'
                'align=left;verticalAlign=middle;rotatable=0;labelPosition=right;'
                'points=[];portConstraint=eastwest;strokeColor=%s;" vertex="1" parent="%s">'
                '<mxGeometry y="%s" width="%s" height="8" as="geometry"/></mxCell>'
                % (isep, TRAIT, i, 26 + h_att, l))
            io_ = self._id('o')
            self.cellules.append(
                '<mxCell id="%s" value="%s" style="text;strokeColor=none;fillColor=none;'
                'align=left;verticalAlign=top;spacingLeft=5;overflow=hidden;rotatable=0;'
                'points=[[0,0.5],[1,0.5]];portConstraint=eastwest;html=1;fontSize=10;" '
                'vertex="1" parent="%s"><mxGeometry y="%s" width="%s" height="%s" '
                'as="geometry"/></mxCell>'
                % (io_, echapper('&#10;'.join(operations)).replace('&amp;#10;', '&#10;'),
                   i, 34 + h_att, l, h_op))
        return i

    def assoc_classe(self, a, b, nom='', mult_a='', mult_b=''):
        i = self.lien(a, b, 'endArrow=none;html=1;edgeStyle=orthogonalEdgeStyle;'
                            'fontSize=10;strokeColor=%s;' % TRAIT, nom)
        for m, pos in ((mult_a, -0.75), (mult_b, 0.75)):
            if m:
                self.cellules.append(
                    '<mxCell id="%s" value="%s" style="edgeLabel;html=1;fontSize=10;" '
                    'vertex="1" connectable="0" parent="%s">'
                    '<mxGeometry x="%s" relative="1" as="geometry"><mxPoint as="offset"/>'
                    '</mxGeometry></mxCell>' % (self._id('m'), echapper(m), i, pos))
        return i

    def composition(self, partie, tout, nom='', mult=''):
        i = self.lien(partie, tout,
                      'endArrow=diamondThin;endFill=1;endSize=12;html=1;'
                      'edgeStyle=orthogonalEdgeStyle;fontSize=10;strokeColor=%s;' % TRAIT,
                      nom)
        if mult:
            self.cellules.append(
                '<mxCell id="%s" value="%s" style="edgeLabel;html=1;fontSize=10;" '
                'vertex="1" connectable="0" parent="%s">'
                '<mxGeometry x="-0.7" relative="1" as="geometry"><mxPoint as="offset"/>'
                '</mxGeometry></mxCell>' % (self._id('m'), echapper(mult), i))
        return i

    def dependance(self, a, b, nom=''):
        return self.lien(a, b, 'endArrow=open;endSize=10;dashed=1;html=1;'
                               'edgeStyle=orthogonalEdgeStyle;fontSize=10;strokeColor=%s;'
                               % TRAIT, nom)

    # ── Écriture ──────────────────────────────────────────────────────────

    def ecrire(self, dossier, fichier):
        os.makedirs(dossier, exist_ok=True)
        contenu = (
            '<mxfile host="app.diagrams.net" type="device">\n'
            '  <diagram id="d1" name="%s">\n'
            '    <mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" '
            'tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" '
            'pageWidth="%s" pageHeight="%s" math="0" shadow="0">\n'
            '      <root>\n'
            '        <mxCell id="0"/>\n'
            '        <mxCell id="1" parent="0"/>\n'
            '        %s\n'
            '      </root>\n'
            '    </mxGraphModel>\n'
            '  </diagram>\n'
            '</mxfile>\n'
            % (echapper(self.nom), self.largeur, self.hauteur,
               '\n        '.join(self.cellules)))
        chemin = os.path.join(dossier, fichier)
        io.open(chemin, 'w', encoding='utf-8').write(contenu)
        return chemin
