# -*- coding: utf-8 -*-
"""Produit les vingt-cinq diagrammes, un fichier par diagramme."""

import os
import sys

import cas_utilisation
import sequences
import activites
import communication
import classes

SORTIE = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    'sortie',
)


def main(dossier):
    familles = [
        ("Cas d'utilisation", cas_utilisation.TOUS),
        ('Sequence', sequences.TOUS),
        ('Activite', activites.TOUS),
        ('Communication', communication.TOUS),
        ('Classes', classes.TOUS),
    ]

    total = 0
    for nom, fonctions in familles:
        print('\n%s (%d)' % (nom, len(fonctions)))
        for f in fonctions:
            chemin = f(dossier)
            taille = os.path.getsize(chemin)
            print('  %-42s %6d o' % (os.path.basename(chemin), taille))
            total += 1

    print('\n%d diagrammes ecrits dans %s' % (total, dossier))
    return total


if __name__ == '__main__':
    cible = sys.argv[1] if len(sys.argv) > 1 else SORTIE
    n = main(cible)
    sys.exit(0 if n == 25 else 1)
