# -*- coding: utf-8 -*-
"""Export du modèle vers PowerAMC, au format XMI 2.1.

Pourquoi XMI et non `.oom`
--------------------------
Le format natif de PowerAMC est propriétaire et non documenté : l'écrire à la
main produirait un fichier que l'outil refuserait, ou pire, qu'il ouvrirait à
moitié. XMI 2.1 est la voie d'échange que l'OMG normalise et que PowerAMC sait
lire (« Fichier > Importer > Fichier XMI »).

Ce que XMI transporte, et ce qu'il ne transporte pas
----------------------------------------------------
XMI porte le **modèle** : acteurs, cas d'utilisation, classes, attributs,
opérations, associations, généralisations, inclusions et extensions. Il ne
porte **pas la mise en page** des diagrammes comportementaux — séquence,
activité, communication. PowerAMC les redessine à sa façon, ou n'en fait rien.

C'est pour cela que les vingt-cinq fichiers `.drawio` restent la référence
visuelle : ils portent la disposition exacte. Le XMI, lui, porte la matière
que PowerAMC peut ensuite exploiter — génération de script SQL, vérification
de cohérence, dictionnaire de données.
"""

import io
import os

NS = ('xmlns:xmi="http://schema.omg.org/spec/XMI/2.1" '
      'xmlns:uml="http://schema.omg.org/spec/UML/2.1"')


def ech(t):
    return (str(t).replace('&', '&amp;').replace('<', '&lt;')
            .replace('>', '&gt;').replace('"', '&quot;'))


class Modele:
    """Accumule les éléments puis écrit le fichier XMI."""

    def __init__(self, nom):
        self.nom = nom
        self.paquets = []
        self._n = 0
        # XMI veut que l'attribut « type » d'une propriete designe un element
        # du modele, pas une chaine libre. Un type ecrit en clair est ignore
        # a l'import — les classes arrivent alors sans types. On declare donc
        # chaque type rencontre comme PrimitiveType, une seule fois.
        self._types = {}

    def type_de(self, nom):
        """Identifiant du type nomme, cree au premier usage."""
        if not nom:
            return None
        if nom not in self._types:
            self._types[nom] = self._id('type')
        return self._types[nom]

    def _id(self, prefixe):
        self._n += 1
        return '%s_%d' % (prefixe, self._n)

    def paquet(self, nom):
        p = Paquet(self, nom)
        self.paquets.append(p)
        return p

    def _rendre_types(self, indent):
        """Déclare en un seul paquet les types primitifs rencontrés."""
        if not self._types:
            return ''
        p = ' ' * indent
        q = ' ' * (indent + 2)
        lignes = ['%s<packagedElement xmi:type="uml:Package" xmi:id="paquet_types" '
                  'name="Types primitifs">' % p]
        for nom, ident in sorted(self._types.items()):
            lignes.append('%s<packagedElement xmi:type="uml:PrimitiveType" '
                          'xmi:id="%s" name="%s"/>' % (q, ident, ech(nom)))
        lignes.append('%s</packagedElement>' % p)
        return '\n'.join(lignes)

    def ecrire(self, dossier, fichier):
        os.makedirs(dossier, exist_ok=True)
        # Les paquets sont rendus d'abord : c'est ce rendu qui peuple le
        # catalogue des types, lequel doit ensuite être écrit en tête.
        corps = '\n'.join(p.rendre(4) for p in self.paquets)
        corps = self._rendre_types(4) + '\n' + corps
        contenu = (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<!-- Modele MyMOFI - MoneyLand Finances.\n'
            '     Export XMI 2.1 (OMG formal/2007-12-02) pour PowerAMC.\n'
            '     Import : Fichier > Importer > Fichier XMI.\n'
            '     La mise en page des diagrammes reste dans les fichiers .drawio. -->\n'
            '<xmi:XMI xmi:version="2.1" %s>\n'
            '  <uml:Model xmi:id="modele_mymofi" name="%s">\n'
            '%s\n'
            '  </uml:Model>\n'
            '</xmi:XMI>\n' % (NS, ech(self.nom), corps))

        chemin = os.path.join(dossier, fichier)
        io.open(chemin, 'w', encoding='utf-8').write(contenu)
        return chemin


class Paquet:
    def __init__(self, modele, nom):
        self.m = modele
        self.nom = nom
        self.id = modele._id('paquet')
        self.elements = []
        self.associations = []

    # ── Cas d'utilisation ─────────────────────────────────────────────────

    def acteur(self, nom):
        e = Element(self.m, 'uml:Actor', nom, 'acteur')
        self.elements.append(e)
        return e

    def cas(self, nom):
        e = Element(self.m, 'uml:UseCase', nom, 'cas')
        self.elements.append(e)
        return e

    # ── Classes ───────────────────────────────────────────────────────────

    def classe(self, nom, attributs=(), operations=()):
        e = Element(self.m, 'uml:Class', nom, 'classe')
        for a in attributs:
            e.attribut(a)
        for o in operations:
            e.operation(o)
        self.elements.append(e)
        return e

    def enumeration(self, nom, valeurs):
        e = Element(self.m, 'uml:Enumeration', nom, 'enum')
        for v in valeurs:
            e.litteral(v)
        self.elements.append(e)
        return e

    # ── Liens ─────────────────────────────────────────────────────────────

    def association(self, a, b, nom='', mult_a='1', mult_b='1', agregation=None):
        """Association binaire. `agregation` vaut None ou 'composite'."""
        self.associations.append(Association(self.m, a, b, nom, mult_a, mult_b, agregation))

    def rendre(self, indent):
        p = ' ' * indent
        lignes = ['%s<packagedElement xmi:type="uml:Package" xmi:id="%s" name="%s">'
                  % (p, self.id, ech(self.nom))]
        for e in self.elements:
            lignes.append(e.rendre(indent + 2))
        for a in self.associations:
            lignes.append(a.rendre(indent + 2))
        lignes.append('%s</packagedElement>' % p)
        return '\n'.join(lignes)


class Element:
    def __init__(self, modele, type_xmi, nom, prefixe):
        self.m = modele
        self.type = type_xmi
        self.nom = nom
        self.id = modele._id(prefixe)
        self.attributs = []
        self.operations = []
        self.litteraux = []
        self.generalisations = []
        self.inclusions = []
        self.extensions = []

    # ── Contenu ───────────────────────────────────────────────────────────

    def attribut(self, signature):
        """Accepte « - solde : Entier » ou simplement « solde »."""
        visibilite, nom, type_ = decouper(signature)
        self.attributs.append((self.m._id('att'), nom, type_, visibilite))
        return self

    def operation(self, signature):
        visibilite, nom, type_ = decouper(signature)
        # Les parenthèses de la signature ne font pas partie du nom UML.
        nom = nom.split('(')[0].strip()
        self.operations.append((self.m._id('op'), nom, type_, visibilite))
        return self

    def litteral(self, nom):
        self.litteraux.append((self.m._id('lit'), nom))
        return self

    # ── Liens portés par l'élément ────────────────────────────────────────

    def herite_de(self, parent):
        """Généralisation, sans étiquette : la flèche suffit."""
        self.generalisations.append((self.m._id('gen'), parent.id))
        return self

    def inclut(self, cible):
        self.inclusions.append((self.m._id('inc'), cible.id))
        return self

    def etend(self, cible):
        self.extensions.append((self.m._id('ext'), cible.id))
        return self

    def rendre(self, indent):
        p = ' ' * indent
        q = ' ' * (indent + 2)
        interne = []

        for gid, parent in self.generalisations:
            interne.append('%s<generalization xmi:type="uml:Generalization" '
                           'xmi:id="%s" general="%s"/>' % (q, gid, parent))
        for iid, cible in self.inclusions:
            interne.append('%s<include xmi:type="uml:Include" xmi:id="%s" '
                           'addition="%s"/>' % (q, iid, cible))
        for eid, cible in self.extensions:
            interne.append('%s<extend xmi:type="uml:Extend" xmi:id="%s" '
                           'extendedCase="%s"/>' % (q, eid, cible))

        for aid, nom, type_, vis in self.attributs:
            tid = self.m.type_de(type_)
            t = ' type="%s"' % tid if tid else ''
            interne.append('%s<ownedAttribute xmi:type="uml:Property" xmi:id="%s" '
                           'name="%s" visibility="%s"%s/>' % (q, aid, ech(nom), vis, t))

        for oid, nom, type_, vis in self.operations:
            interne.append('%s<ownedOperation xmi:type="uml:Operation" xmi:id="%s" '
                           'name="%s" visibility="%s"/>' % (q, oid, ech(nom), vis))

        for lid, nom in self.litteraux:
            interne.append('%s<ownedLiteral xmi:type="uml:EnumerationLiteral" '
                           'xmi:id="%s" name="%s"/>' % (q, lid, ech(nom)))

        ouverture = ('%s<packagedElement xmi:type="%s" xmi:id="%s" name="%s"'
                     % (p, self.type, self.id, ech(self.nom)))
        if not interne:
            return ouverture + '/>'
        return ouverture + '>\n' + '\n'.join(interne) + '\n%s</packagedElement>' % p


class Association:
    def __init__(self, modele, a, b, nom, mult_a, mult_b, agregation):
        self.id = modele._id('assoc')
        self.a, self.b = a, b
        self.nom = nom
        self.mult_a, self.mult_b = mult_a, mult_b
        self.agregation = agregation
        self.bout_a = modele._id('bout')
        self.bout_b = modele._id('bout')

    def rendre(self, indent):
        p = ' ' * indent
        q = ' ' * (indent + 2)
        nom = ' name="%s"' % ech(self.nom) if self.nom else ''
        lignes = ['%s<packagedElement xmi:type="uml:Association" xmi:id="%s"%s '
                  'memberEnd="%s %s">' % (p, self.id, nom, self.bout_a, self.bout_b)]

        for bout, cible, mult, agr in (
            (self.bout_a, self.a, self.mult_a, self.agregation),
            (self.bout_b, self.b, self.mult_b, None),
        ):
            a_attr = ' aggregation="composite"' if agr == 'composite' else ''
            lignes.append('%s<ownedEnd xmi:type="uml:Property" xmi:id="%s" type="%s" '
                          'association="%s"%s>' % (q, bout, cible.id, self.id, a_attr))
            bas, haut = bornes(mult)
            lignes.append('%s  <lowerValue xmi:type="uml:LiteralInteger" xmi:id="%s_bas" '
                          'value="%s"/>' % (q, bout, bas))
            lignes.append('%s  <upperValue xmi:type="uml:LiteralUnlimitedNatural" '
                          'xmi:id="%s_haut" value="%s"/>' % (q, bout, haut))
            lignes.append('%s</ownedEnd>' % q)

        lignes.append('%s</packagedElement>' % p)
        return '\n'.join(lignes)


# ── Utilitaires ────────────────────────────────────────────────────────────

VISIBILITE = {'-': 'private', '+': 'public', '#': 'protected', '~': 'package'}


def decouper(signature):
    """« - solde : Entier » → ('private', 'solde', 'Entier »)."""
    s = signature.strip()
    visibilite = 'private'
    if s and s[0] in VISIBILITE:
        visibilite = VISIBILITE[s[0]]
        s = s[1:].strip()
    if ':' in s:
        nom, type_ = s.split(':', 1)
        return visibilite, nom.strip(), type_.strip()
    return visibilite, s, ''


def bornes(mult):
    """« 0..* » → ('0', '*') ; « 1 » → ('1', '1') ; « 1..* » → ('1', '*')."""
    m = (mult or '1').strip()
    if '..' in m:
        bas, haut = m.split('..', 1)
        return bas.strip(), haut.strip()
    return m, m
