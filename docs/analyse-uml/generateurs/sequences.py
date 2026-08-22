# -*- coding: utf-8 -*-
"""Les six diagrammes de séquence."""

from base import Diagramme

LARGEUR_LDV = 150


def poser(d, noms, x0=80, y=80, pas=250, hauteur=900):
    """Aligne les lignes de vie et renvoie l'abscisse de chaque axe."""
    axes = []
    x = x0
    for nom in noms:
        d.ligne_de_vie(nom, x, y, LARGEUR_LDV, hauteur)
        axes.append(x + LARGEUR_LDV // 2)
        x += pas
    return axes


def seq01_ouverture(dossier):
    d = Diagramme('SEQ01 - Ouverture de compte', largeur=1700, hauteur=1120)
    d.titre("SEQ01 - Ouverture et activation d'un compte")
    s, m, p, c, g, n = poser(
        d, ['s : Sociétaire', 'm : Application mobile', 'p : Passerelle',
            'c : Service Comptes', 'g : Guichetière', 'n : Notifications'],
        x0=70, y=70, pas=265, hauteur=980)

    d.message(s, m, 160, 'saisirDemande(type, pièces)')
    d.message(m, m, 195, 'releverLocalisation()')
    d.message(m, p, 235, 'POST /comptes/demandes')
    d.message(p, c, 270, 'creerDemande(dossier)')
    d.message(c, c, 305, 'genererNumeroUnique()')
    d.message(c, p, 340, 'demande{statut = en_attente}', retour=True)
    d.message(p, m, 375, '201 Created', retour=True)
    d.message(c, n, 415, 'notifier(guichetière, nouvelle_demande)', asynchrone=True)

    d.fragment('loop', 300, 455, 900, 135, 'pour chaque pièce')
    d.message(g, c, 520, 'verifierPiece(pieceId, avis)')
    d.message(c, g, 558, 'etatVerification', retour=True)

    d.fragment('alt', 300, 610, 1100, 305, 'toutes les pièces conformes')
    d.message(g, c, 665, 'transmettreDossier(demandeId)')
    d.message(c, n, 700, 'notifier(directeur, dossier_transmis)', asynchrone=True)
    d.message(c, c, 735, 'validerOuverture(demandeId)')
    d.message(c, n, 770, 'notifier(sociétaire, compte_ouvert)', asynchrone=True)
    d.separateur(300, 800, 1100, 'une pièce rejetée')
    d.message(g, c, 845, 'rejeterDossier(demandeId, motif)')
    d.message(c, n, 885, 'notifier(sociétaire, dossier_rejeté)', asynchrone=True)

    d.message(s, p, 950, 'reglerFraisAdhesion(montant)')
    d.message(p, c, 985, 'activerCompte(compteId)')
    d.message(c, s, 1020, 'compte{statut = actif}', retour=True)
    return d.ecrire(dossier, '08-SEQ01-ouverture-compte.drawio')


def seq02_depot(dossier):
    d = Diagramme('SEQ02 - Depot', largeur=1700, hauteur=1010)
    d.titre('SEQ02 - Dépôt sur un compte')
    s, m, p, t, bd, mm, n = poser(
        d, ['s : Sociétaire', 'm : Application mobile', 'p : Passerelle',
            't : Service Transactions', 'bd : Base de données',
            'mm : Mobile Money', 'n : Notifications'],
        x0=60, y=70, pas=235, hauteur=850)

    d.message(s, m, 150, 'saisirDepot(compte, montant, opérateur, téléphone)')
    d.message(m, m, 185, 'confirmerParCodePin()')
    d.message(m, p, 225, 'POST /transactions/depot')
    d.message(p, p, 260, 'verifierJeton()')
    d.message(p, t, 300, 'deposer(requête, cléIdempotence)')

    d.fragment('opt', 380, 335, 900, 115, 'opérateur renseigné')
    d.message(t, mm, 398, 'encaisser(téléphone, montant)')
    d.message(mm, t, 435, 'referenceExterne', retour=True)

    d.fragment('critical', 380, 470, 900, 250, 'transaction')
    d.message(t, bd, 522, 'SELECT ... FOR UPDATE (compte)')
    d.message(bd, t, 557, 'compte verrouillé', retour=True)
    d.message(t, bd, 592, 'INSERT transaction(statut = validée)')
    d.message(t, bd, 627, 'UPDATE compte SET solde = solde + montant')
    d.message(t, bd, 662, 'UPDATE coffre SET solde = solde + montant')
    d.message(t, bd, 697, 'INSERT queue_sync(événement)')

    d.message(t, t, 750, 'rejouerOperationsGelees(agence)')
    d.message(t, n, 790, 'notifier(sociétaire, depot_effectué)', asynchrone=True)
    d.message(t, p, 830, 'transaction{référence, soldeAprès}', retour=True)
    d.message(p, m, 865, '201 Created', retour=True)
    d.message(m, s, 900, 'afficherRecu()', retour=True)
    return d.ecrire(dossier, '09-SEQ02-depot.drawio')


def seq03_retrait_gele(dossier):
    d = Diagramme('SEQ03 - Retrait gele', largeur=1700, hauteur=1070)
    d.titre('SEQ03 - Retrait lorsque le coffre est insuffisant')
    s, p, t, co, dg, n = poser(
        d, ['s : Sociétaire', 'p : Passerelle', 't : Service Transactions',
            'co : Coffre agence', 'dg : Direction Générale', 'n : Notifications'],
        x0=80, y=70, pas=265, hauteur=900)

    d.message(s, p, 150, 'retirer(compte, montant, codePin)')
    d.message(p, t, 185, 'retirer(requête, cléIdempotence)')
    d.message(t, t, 220, 'verifierSoldeCompte()')
    d.message(t, co, 260, 'soldeDisponible()')
    d.message(co, t, 297, 'solde', retour=True)

    d.fragment('alt', 330, 330, 1050, 565, 'solde du coffre >= montant')
    d.message(t, co, 390, 'debiter(montant)')
    d.message(t, t, 425, 'debiterCompte(montant)')
    d.message(t, s, 462, 'transaction{statut = validée}', retour=True)

    d.separateur(330, 500, 1050, 'solde du coffre < montant')
    d.message(t, t, 545, 'enregistrer(statut = en_attente_fonds)')
    d.message(t, t, 580, 'le compte n\'est pas débité')
    d.message(t, dg, 620, 'creerDemandeApprovisionnement(agence, besoin)', asynchrone=True)
    d.message(t, s, 660, 'transaction{statut = en_cours_de_traitement}', retour=True)
    d.message(t, n, 700, 'notifier(sociétaire, opération_en_cours)', asynchrone=True)
    d.message(dg, co, 745, 'approvisionner(montant)')
    d.message(co, t, 787, 'coffreCrédité', asynchrone=True)
    d.message(t, t, 822, 'rejouerOperationsGelees(agence)')
    d.message(t, n, 862, 'notifier(sociétaire, retrait_exécuté)', asynchrone=True)

    d.forme("Le manque de liquidité n'est jamais annoncé au sociétaire.",
            'text;html=1;fontSize=10;align=left;fillColor=none;strokeColor=none;',
            330, 920, 760, 20)
    return d.ecrire(dossier, '10-SEQ03-retrait-gele.drawio')


def seq04_virement(dossier):
    d = Diagramme('SEQ04 - Virement', largeur=1600, hauteur=930)
    d.titre('SEQ04 - Virement entre deux comptes')
    s, p, t, ce, cb, n = poser(
        d, ['s : Sociétaire', 'p : Passerelle', 't : Service Transactions',
            'ce : Compte émetteur', 'cb : Compte bénéficiaire', 'n : Notifications'],
        x0=80, y=70, pas=255, hauteur=770)

    d.message(s, p, 150, 'virer(source, destinataire, montant, fraisALaCharge)')
    d.message(p, t, 185, 'virer(requête, cléIdempotence)')
    d.message(t, cb, 222, 'resoudre(numéro de compte ou téléphone)')
    d.message(cb, t, 258, 'compteBénéficiaire', retour=True)

    d.fragment('alt', 330, 292, 1000, 425, 'bénéficiaire introuvable')
    d.message(t, s, 348, 'erreur{destinataire_inconnu}', retour=True)
    d.separateur(330, 382, 1000, 'solde insuffisant')
    d.message(t, s, 428, 'erreur{solde_insuffisant}', retour=True)
    d.separateur(330, 462, 1000, 'sinon')
    d.message(t, ce, 508, 'verrouiller() puis debiter(montant + frais)')
    d.message(t, cb, 548, 'crediter(montant)')
    d.message(t, t, 583, 'INSERT transaction(type = virement)')
    d.message(t, t, 618, 'INSERT queue_sync(événement)')
    d.message(t, n, 658, 'notifier(émetteur, bénéficiaire)', asynchrone=True)
    d.message(t, s, 695, 'transaction{référence}', retour=True)
    return d.ecrire(dossier, '11-SEQ04-virement.drawio')


def seq05_tontine(dossier):
    d = Diagramme('SEQ05 - Tontine', largeur=1760, hauteur=1130)
    d.titre("SEQ05 - Cotisation et clôture d'un tour de tontine")
    cr, me, p, co, t, ca, n = poser(
        d, ['cr : Créateur', 'me : Membre', 'p : Passerelle',
            'co : Service Cotisations', 't : Service Transactions',
            'ca : Coffre agence', 'n : Notifications'],
        x0=60, y=70, pas=240, hauteur=990)

    d.message(cr, p, 150, 'creerTontine(montant, périodicité, membres)')
    d.message(p, co, 185, 'creer(tontine)')
    d.message(co, co, 220, 'fixerDelaiInvitation(24 h)')
    d.message(co, n, 260, 'inviter(membres, clauses)', asynchrone=True)
    d.message(n, me, 297, 'invitation', asynchrone=True)

    d.fragment('alt', 330, 330, 1150, 205, 'le membre accepte')
    d.message(me, co, 388, 'repondre(tontineId, accepté)')
    d.message(co, co, 423, 'verifierReponsesCompletes()')
    d.separateur(330, 452, 1150, 'refus ou délai dépassé')
    d.message(co, co, 498, 'retirerMembre(tontineId, membreId)')

    d.message(co, n, 562, 'notifier(membres, tontine_démarrée)', asynchrone=True)

    d.fragment('loop', 330, 597, 1150, 135, 'pour chaque tour')
    d.message(me, co, 658, 'cotiser(tontineId, compteDébitéId)')
    d.message(co, t, 695, 'POST /interne/mouvements/debit')

    d.fragment('alt', 330, 750, 1150, 300, "cotisation absente à l'échéance")
    d.message(co, t, 803, 'debiter(pénalité = 8 %)')
    d.message(t, ca, 838, 'crediter(part agence = 3 %)')
    d.message(co, co, 873, 'repartir(part membres = 5 %)')
    d.separateur(330, 903, 1150, 'cotisation reçue')
    d.message(co, t, 948, 'verserCagnotte(bénéficiaireDuTour)')
    d.message(co, n, 988, 'notifier(membres, tour_clôturé)', asynchrone=True)
    d.message(co, co, 1023, 'ouvrirTourSuivant()')
    return d.ecrire(dossier, '12-SEQ05-tontine.drawio')


def seq06_credit(dossier):
    d = Diagramme('SEQ06 - Credit', largeur=1700, hauteur=1070)
    d.titre("SEQ06 - Instruction et décaissement d'un crédit")
    s, p, cr, ia, ca, cg, n = poser(
        d, ['s : Sociétaire', 'p : Passerelle', 'cr : Service Crédits',
            'ia : Service IA', 'ca : Comité agence', 'cg : Comité général',
            'n : Notifications'],
        x0=60, y=70, pas=238, hauteur=910)

    d.message(s, p, 150, 'demanderCredit(montant, durée, objet, garanties)')
    d.message(p, cr, 185, 'creerDemande(dossier)')
    d.message(cr, ia, 222, 'evaluerSolvabilite(historique, revenus)')
    d.message(ia, cr, 258, 'score, avis', retour=True)
    d.message(cr, n, 297, 'notifier(comité, dossier_à_instruire)', asynchrone=True)

    d.fragment('loop', 300, 330, 1150, 135, 'pour chaque membre du comité')
    d.message(ca, cr, 392, 'voter(dossierId, sens, motif)')
    d.message(cr, ca, 428, 'quorumAtteint', retour=True)

    d.fragment('alt', 300, 482, 1150, 405, "montant > seuil du comité d'agence")
    d.message(cr, cg, 538, 'escalader(dossierId)')
    d.message(cg, cr, 573, 'décision', retour=True)
    d.separateur(300, 602, 1150, 'sinon')
    d.message(cr, cr, 648, 'arreterDecision(quorum)')
    d.separateur(300, 678, 1150, 'décision favorable')
    d.message(cr, cr, 722, 'genererEcheancier(capital, taux, durée)')
    d.message(cr, s, 758, 'crédit{statut = accordé}', retour=True)
    d.message(cr, cr, 793, 'decaisser(compteBénéficiaire)')
    d.separateur(300, 823, 1150, 'décision défavorable')
    d.message(cr, s, 868, 'crédit{statut = refusé, motif}', retour=True)

    d.message(cr, n, 915, 'notifier(sociétaire, décision)', asynchrone=True)
    return d.ecrire(dossier, '13-SEQ06-credit.drawio')


TOUS = [seq01_ouverture, seq02_depot, seq03_retrait_gele, seq04_virement,
        seq05_tontine, seq06_credit]
