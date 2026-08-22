# -*- coding: utf-8 -*-
"""Les sept diagrammes de cas d'utilisation."""

from base import Diagramme

SORTIE = None  # renseigné par generer.py


def uc00_global(dossier):
    d = Diagramme('UC00 - Cas d utilisation global', largeur=2000, hauteur=1500)
    d.titre("Diagramme de cas d'utilisation global")

    # Acteurs internes, à gauche.
    societaire = d.acteur('Sociétaire', 90, 250)
    guichetiere = d.acteur('Guichetière', 90, 430)
    caissiere = d.acteur('Caissière', 90, 550)
    collecte = d.acteur('Agent de collecte', 90, 670)
    directeur = d.acteur("Directeur d'agence", 90, 830)
    representant = d.acteur('Représentant du directeur', 250, 950)
    dg = d.acteur('Direction Générale', 250, 1090)
    comite_ag = d.acteur("Comité de crédit d'agence", 90, 1230)
    comite_gen = d.acteur('Comité de crédit général', 250, 1350)

    d.generalisation(representant, directeur)
    d.generalisation(dg, directeur)
    d.generalisation(comite_gen, comite_ag)

    # Frontière.
    d.frontiere('MyMOFI', 520, 90, 900, 1380)

    connecter = d.cas('Se connecter', 780, 130)
    inscrire = d.cas("S'inscrire", 560, 210)
    ouvrir = d.cas("Demander l'ouverture d'un compte", 560, 290)
    verifier = d.cas('Vérifier les pièces justificatives', 560, 370)
    valider_cpt = d.cas("Valider l'ouverture du compte", 560, 450)
    regler = d.cas("Régler les frais d'adhésion", 560, 530)
    depot = d.cas('Effectuer un dépôt', 560, 610)
    retrait = d.cas('Effectuer un retrait', 560, 690)
    virement = d.cas('Effectuer un virement', 560, 770)
    valider_dg = d.cas('Valider un retrait au-delà du seuil', 560, 850)
    caisse = d.cas('Tenir sa caisse', 560, 930)
    collecter = d.cas('Enregistrer une collecte', 560, 1010)
    tresorerie = d.cas('Consulter la trésorerie', 1010, 290)
    appro = d.cas('Approvisionner une agence', 1010, 370)
    credit = d.cas('Demander un crédit', 1010, 450)
    instruire = d.cas('Instruire une demande de crédit', 1010, 530)
    rembourser = d.cas('Rembourser un crédit', 1010, 610)
    epargne = d.cas("Souscrire un plan d'épargne", 1010, 690)
    tontine = d.cas('Créer une tontine', 1010, 770)
    cotiser = d.cas('Cotiser à une tontine', 1010, 850)
    parts = d.cas('Souscrire des parts sociales', 1010, 930)
    personnel = d.cas('Gérer le personnel', 1010, 1010)

    for a, c in [
        (societaire, inscrire), (societaire, ouvrir), (societaire, regler),
        (societaire, depot), (societaire, retrait), (societaire, virement),
        (societaire, credit), (societaire, epargne), (societaire, tontine),
        (societaire, cotiser), (societaire, parts),
        (guichetiere, verifier), (guichetiere, ouvrir),
        (caissiere, depot), (caissiere, retrait), (caissiere, caisse),
        (caissiere, rembourser),
        (collecte, collecter),
        (directeur, valider_cpt), (directeur, tresorerie),
        (dg, appro), (dg, valider_dg), (dg, personnel),
        (comite_ag, instruire),
    ]:
        d.association(a, c)

    for c in (ouvrir, depot, retrait, credit, tresorerie, tontine):
        d.inclusion(c, connecter)

    d.extension(valider_dg, retrait, 'montant > seuil')

    # Acteurs externes, à droite.
    mtn = d.acteur('MTN Mobile Money', 1560, 620)
    orange = d.acteur('Orange Money', 1560, 740)
    sms = d.acteur('Passerelle SMS', 1560, 200)
    smtp = d.acteur('Service de messagerie', 1560, 320)
    push = d.acteur('Notifications push', 1560, 440)
    maps = d.acteur('Google Maps', 1560, 860)
    siege = d.acteur('Serveur du siège', 1560, 980)
    ia = d.acteur('Service IA', 1560, 1100)

    for c, a in [(depot, mtn), (retrait, orange), (inscrire, sms), (inscrire, smtp),
                 (valider_cpt, push), (ouvrir, maps), (appro, siege), (verifier, ia)]:
        d.association(c, a)

    return d.ecrire(dossier, '01-UC00-global.drawio')


def uc01_ouverture(dossier):
    d = Diagramme('UC01 - Ouverture de compte')
    d.titre("UC01 - Ouverture d'un compte")

    societaire = d.acteur('Sociétaire', 90, 220)
    guichetiere = d.acteur('Guichetière', 90, 400)
    directeur = d.acteur("Directeur d'agence", 90, 580)
    representant = d.acteur('Représentant du directeur', 90, 740)
    d.generalisation(representant, directeur)

    d.frontiere('MyMOFI', 400, 80, 780, 720)

    connecter = d.cas('Se connecter', 690, 110)
    demander = d.cas("Demander l'ouverture d'un compte", 440, 190)
    deposer = d.cas('Déposer les pièces justificatives', 700, 190)
    localiser = d.cas('Relever la localisation', 950, 190)
    verifier = d.cas('Vérifier les pièces', 440, 330)
    authenticite = d.cas("Contrôler l'authenticité des pièces", 700, 330)
    transmettre = d.cas('Transmettre le dossier', 440, 440)
    valider = d.cas('Valider ou rejeter la demande', 440, 550)
    notifier = d.cas('Notifier le sociétaire', 700, 550)
    regler = d.cas("Régler les frais d'adhésion", 440, 660)
    activer = d.cas('Activer le compte', 700, 660)

    for a, c in [(societaire, demander), (societaire, regler),
                 (guichetiere, verifier), (guichetiere, transmettre),
                 (directeur, valider)]:
        d.association(a, c)

    for s, c in [(demander, connecter), (verifier, connecter), (valider, connecter),
                 (demander, deposer), (demander, localiser),
                 (verifier, authenticite), (valider, notifier), (regler, activer)]:
        d.inclusion(s, c)

    d.extension(transmettre, verifier, 'toutes les pièces vérifiées')

    maps = d.acteur('Google Maps', 1290, 195)
    ia = d.acteur('Service IA', 1290, 335)
    push = d.acteur('Notifications push', 1290, 555)
    momo = d.acteur('Mobile Money', 1290, 665)
    for c, a in [(localiser, maps), (authenticite, ia), (notifier, push), (regler, momo)]:
        d.association(c, a)

    return d.ecrire(dossier, '02-UC01-ouverture-compte.drawio')


def uc02_operations(dossier):
    d = Diagramme('UC02 - Operations financieres')
    d.titre('UC02 - Dépôt, retrait et virement')

    societaire = d.acteur('Sociétaire', 90, 220)
    caissiere = d.acteur('Caissière', 90, 400)
    dg = d.acteur('Direction Générale', 90, 600)

    d.frontiere('MyMOFI', 400, 80, 760, 660)

    connecter = d.cas('Se connecter', 670, 110)
    depot = d.cas('Effectuer un dépôt', 440, 190)
    retrait = d.cas('Effectuer un retrait', 440, 280)
    virement = d.cas('Effectuer un virement', 440, 370)
    solde = d.cas('Contrôler le solde disponible', 700, 280)
    coffre = d.cas('Mouvementer le coffre', 700, 190)
    notifier = d.cas("Notifier l'opération", 700, 460)
    valider = d.cas('Valider un retrait au-delà du seuil', 440, 570)
    geler = d.cas("Geler l'opération", 700, 570)
    historique = d.cas("Consulter l'historique", 440, 660)

    for a, c in [(societaire, depot), (societaire, retrait), (societaire, virement),
                 (societaire, historique), (caissiere, depot), (caissiere, retrait),
                 (dg, valider)]:
        d.association(a, c)

    for s, c in [(depot, connecter), (retrait, connecter), (virement, connecter),
                 (retrait, solde), (depot, coffre), (retrait, coffre), (depot, notifier)]:
        d.inclusion(s, c)

    d.extension(valider, retrait, 'montant > 500 000 FCFA')
    d.extension(geler, retrait, 'coffre insuffisant')

    mtn = d.acteur('MTN Mobile Money', 1270, 195)
    orange = d.acteur('Orange Money', 1270, 285)
    sms = d.acteur('Passerelle SMS', 1270, 400)
    push = d.acteur('Notifications push', 1270, 510)
    for c, a in [(depot, mtn), (retrait, orange), (notifier, sms), (notifier, push)]:
        d.association(c, a)

    return d.ecrire(dossier, '03-UC02-operations.drawio')


def uc03_tresorerie(dossier):
    d = Diagramme('UC03 - Tresorerie')
    d.titre('UC03 - Trésorerie du réseau')

    caissiere = d.acteur('Caissière', 90, 200)
    directeur = d.acteur("Directeur d'agence", 90, 360)
    dg = d.acteur('Direction Générale', 90, 540)
    representant = d.acteur('Représentant du directeur', 90, 700)
    d.generalisation(representant, dg)

    d.frontiere('MyMOFI', 400, 80, 760, 620)

    connecter = d.cas('Se connecter', 670, 110)
    consulter = d.cas("Consulter le coffre de l'agence", 440, 190)
    reseau = d.cas('Consulter les coffres du réseau', 700, 190)
    demander = d.cas('Demander un approvisionnement', 440, 290)
    alerter = d.cas('Alerter le siège sous le seuil', 700, 290)
    approuver = d.cas('Approuver ou refuser la demande', 440, 390)
    transferer = d.cas('Transférer depuis une autre agence', 700, 390)
    ajuster = d.cas('Ajuster un coffre', 440, 490)
    reprendre = d.cas('Reprendre les opérations gelées', 700, 490)
    livre = d.cas('Consulter le grand livre', 440, 590)

    for a, c in [(caissiere, consulter), (directeur, demander), (directeur, livre),
                 (dg, approuver), (dg, ajuster), (dg, reseau)]:
        d.association(a, c)

    for s, c in [(consulter, connecter), (approuver, connecter), (approuver, reprendre)]:
        d.inclusion(s, c)

    d.extension(alerter, demander, 'solde < 500 000 FCFA')
    d.extension(transferer, approuver, 'réserve du siège insuffisante')

    siege = d.acteur('Serveur du siège', 1270, 395)
    push = d.acteur('Notifications push', 1270, 295)
    d.association(transferer, siege)
    d.association(alerter, push)

    return d.ecrire(dossier, '04-UC03-tresorerie.drawio')


def uc04_credit(dossier):
    d = Diagramme('UC04 - Credit')
    d.titre('UC04 - Cycle du crédit')

    societaire = d.acteur('Sociétaire', 90, 210)
    comite_ag = d.acteur("Comité de crédit d'agence", 90, 380)
    comite_gen = d.acteur('Comité de crédit général', 90, 550)
    caissiere = d.acteur('Caissière', 90, 720)
    d.generalisation(comite_gen, comite_ag)

    d.frontiere('MyMOFI', 400, 80, 760, 660)

    connecter = d.cas('Se connecter', 670, 110)
    demander = d.cas('Demander un crédit', 440, 190)
    evaluer = d.cas('Évaluer la solvabilité', 700, 190)
    instruire = d.cas('Instruire le dossier', 440, 300)
    voter = d.cas('Voter en comité', 700, 300)
    statuer = d.cas('Statuer en comité général', 440, 410)
    notifier = d.cas('Notifier la décision', 700, 410)
    decaisser = d.cas('Décaisser le crédit', 440, 520)
    rembourser = d.cas('Rembourser une échéance', 700, 520)
    suivre = d.cas("Suivre l'échéancier", 440, 630)

    for a, c in [(societaire, demander), (societaire, suivre), (societaire, rembourser),
                 (comite_ag, instruire), (comite_ag, voter), (comite_gen, statuer),
                 (caissiere, decaisser)]:
        d.association(a, c)

    for s, c in [(demander, connecter), (instruire, connecter), (demander, evaluer),
                 (instruire, voter), (instruire, notifier)]:
        d.inclusion(s, c)

    d.extension(statuer, instruire, 'montant > 1 000 000 FCFA')

    ia = d.acteur('Service IA', 1270, 195)
    push = d.acteur('Notifications push', 1270, 415)
    d.association(evaluer, ia)
    d.association(notifier, push)

    return d.ecrire(dossier, '05-UC04-credit.drawio')


def uc05_epargne(dossier):
    d = Diagramme('UC05 - Epargne et parts')
    d.titre('UC05 - Épargne, parts sociales et collecte')

    societaire = d.acteur('Sociétaire', 90, 240)
    guichetiere = d.acteur('Guichetière', 90, 430)
    collecte = d.acteur('Agent de collecte', 90, 610)

    d.frontiere('MyMOFI', 400, 80, 760, 560)

    connecter = d.cas('Se connecter', 670, 110)
    souscrire = d.cas("Souscrire un plan d'épargne", 440, 190)
    alimenter = d.cas('Alimenter son épargne', 700, 190)
    retirer = d.cas('Retirer de son épargne', 700, 280)
    parts = d.cas('Souscrire des parts sociales', 440, 320)
    fonds = d.cas('Contribuer au fonds de solidarité', 440, 420)
    enregistrer = d.cas('Enregistrer une collecte', 440, 520)
    tournee = d.cas('Consulter sa tournée', 700, 520)

    for a, c in [(societaire, souscrire), (societaire, alimenter), (societaire, parts),
                 (societaire, fonds), (guichetiere, souscrire),
                 (collecte, enregistrer), (collecte, tournee)]:
        d.association(a, c)

    for s, c in [(souscrire, connecter), (parts, connecter)]:
        d.inclusion(s, c)

    d.extension(retirer, alimenter, 'plan à terme échu')

    momo = d.acteur('Mobile Money', 1270, 195)
    d.association(alimenter, momo)

    return d.ecrire(dossier, '06-UC05-epargne-parts.drawio')


def uc06_tontine(dossier):
    d = Diagramme('UC06 - Tontine')
    d.titre('UC06 - Cycle de la tontine')

    createur = d.acteur('Sociétaire créateur', 90, 200)
    membre = d.acteur('Sociétaire membre', 90, 420)
    horloge = d.acteur('Horloge', 90, 660)
    d.generalisation(createur, membre)

    d.frontiere('MyMOFI', 400, 80, 760, 700)

    connecter = d.cas('Se connecter', 670, 110)
    creer = d.cas('Créer une tontine', 440, 190)
    inviter = d.cas('Inviter des membres', 700, 190)
    clauses = d.cas('Consulter les clauses', 440, 300)
    repondre = d.cas("Accepter ou refuser l'invitation", 440, 390)
    demarrer = d.cas('Démarrer la tontine', 700, 390)
    cotiser = d.cas('Cotiser au tour en cours', 440, 490)
    choisir = d.cas('Choisir le compte à débiter', 700, 490)
    cloturer = d.cas("Clôturer le tour à l'échéance", 440, 600)
    verser = d.cas('Verser la cagnotte', 700, 600)
    penalite = d.cas('Prélever la pénalité de retard', 440, 700)
    repartir = d.cas('Répartir la pénalité', 700, 700)

    for a, c in [(createur, creer), (membre, clauses), (membre, repondre),
                 (membre, cotiser), (horloge, demarrer), (horloge, cloturer)]:
        d.association(a, c)

    for s, c in [(creer, connecter), (repondre, connecter), (cotiser, connecter),
                 (creer, inviter), (repondre, clauses), (cotiser, choisir),
                 (cloturer, verser)]:
        d.inclusion(s, c)

    d.extension(demarrer, repondre, 'tous ont répondu ou délai écoulé')
    d.extension(penalite, cloturer, "cotisation absente à l'échéance")
    d.extension(repartir, penalite, 'pénalité encaissée')

    push = d.acteur('Notifications push', 1270, 195)
    coffre = d.acteur("Coffre d'agence", 1270, 705)
    d.association(inviter, push)
    d.association(repartir, coffre)

    return d.ecrire(dossier, '07-UC06-tontine.drawio')


TOUS = [uc00_global, uc01_ouverture, uc02_operations, uc03_tresorerie,
        uc04_credit, uc05_epargne, uc06_tontine]
