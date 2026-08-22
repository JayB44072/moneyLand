# -*- coding: utf-8 -*-
"""Les six diagrammes d'activité.

Couloirs horizontaux : une bande par partenaire, le flux progresse de gauche
à droite et change de bande lorsque la responsabilité change.
"""

from base import Diagramme

X0 = 60
LARGE = 1560
H_LANE = 200


def couloirs(d, noms, y0=70):
    """Empile les couloirs et renvoie l'ordonnée du centre de chacun."""
    centres = []
    y = y0
    for nom in noms:
        d.couloir(nom, X0, y, LARGE, H_LANE)
        centres.append(y + H_LANE // 2)
        y += H_LANE
    return centres


def col(i, depart=130, pas=250):
    return depart + i * pas


def act01_ouverture(dossier):
    d = Diagramme('ACT01 - Ouverture de compte', largeur=1700, hauteur=920)
    d.titre("ACT01 - Ouverture d'un compte")
    soc, gui, dir_, sys_ = couloirs(
        d, ['Sociétaire', 'Guichetière', "Directeur d'agence", 'Système'], y0=70)

    debut = d.noeud_initial(col(0) - 45, soc - 13)
    saisir = d.action('Saisir la demande et joindre les pièces', col(0), soc - 23)
    localiser = d.action('Relever la localisation', col(1), soc - 23)
    enregistrer = d.action('Enregistrer la demande', col(1), sys_ - 23)
    verifier = d.action('Vérifier chaque pièce justificative', col(2), gui - 23)
    conforme = d.decision('Dossier\nconforme ?', col(3) + 30, gui - 33)
    transmettre = d.action('Transmettre le dossier', col(4), gui - 23)
    rejeter = d.action('Rejeter et motiver', col(4), soc - 23)
    statuer = d.decision('Décision ?', col(5) + 30, dir_ - 33)
    valider = d.action("Valider l'ouverture", col(5) + 20, sys_ - 23)
    frais = d.action("Régler les frais d'adhésion", col(4) + 30, soc + 40)
    activer = d.action('Activer le compte', col(5) + 20, sys_ + 45)
    notifier = d.action('Notifier le sociétaire', col(3), sys_ + 45)
    fin = d.noeud_final(col(2), sys_ + 55)

    d.flux(debut, saisir)
    d.flux(saisir, localiser)
    d.flux(localiser, enregistrer)
    d.flux(enregistrer, verifier)
    d.flux(verifier, conforme)
    d.flux(conforme, transmettre, 'oui')
    d.flux(conforme, rejeter, 'non')
    d.flux(rejeter, fin)
    d.flux(transmettre, statuer)
    d.flux(statuer, valider, 'accordée')
    d.flux(statuer, rejeter, 'refusée')
    d.flux(valider, frais)
    d.flux(frais, activer)
    d.flux(activer, notifier)
    d.flux(notifier, fin)
    return d.ecrire(dossier, '14-ACT01-ouverture-compte.drawio')


def act02_depot(dossier):
    d = Diagramme('ACT02 - Depot', largeur=1700, hauteur=720)
    d.titre('ACT02 - Dépôt sur un compte')
    soc, app, srv = couloirs(d, ['Sociétaire', 'Application mobile',
                                 'Service Transactions'], y0=70)

    debut = d.noeud_initial(col(0) - 45, soc - 13)
    saisir = d.action('Choisir le compte et le montant', col(0), soc - 23)
    canal = d.decision('Canal du\ndépôt ?', col(1) + 30, soc - 33)
    espece = d.action('Remettre les espèces au guichet', col(2), soc - 23)
    momo = d.action("Saisir l'opérateur et le numéro", col(2), app - 23)
    pin = d.action('Confirmer par le code PIN', col(3), app - 23)
    reseau = d.decision('Réseau\ndisponible ?', col(4) + 30, app - 33)
    file_ = d.action("Mettre en file d'attente locale", col(5), app - 23)
    envoyer = d.action('Transmettre la requête', col(4) + 20, srv - 23)
    verrou = d.action('Verrouiller le compte', col(5) + 20, srv - 23)
    ecrire = d.action('Créditer le compte et le coffre', col(5) + 20, srv + 50)
    journal = d.action("Journaliser l'événement de synchronisation",
                       col(4), srv + 50)
    recu = d.action('Afficher le reçu', col(3), app + 50)
    fin = d.noeud_final(col(2) + 80, app + 60)

    d.flux(debut, saisir)
    d.flux(saisir, canal)
    d.flux(canal, espece, 'espèces')
    d.flux(canal, momo, 'mobile money')
    d.flux(espece, envoyer)
    d.flux(momo, pin)
    d.flux(pin, reseau)
    d.flux(reseau, file_, 'non')
    d.flux(file_, envoyer, 'au retour du réseau')
    d.flux(reseau, envoyer, 'oui')
    d.flux(envoyer, verrou)
    d.flux(verrou, ecrire)
    d.flux(ecrire, journal)
    d.flux(journal, recu)
    d.flux(recu, fin)
    return d.ecrire(dossier, '15-ACT02-depot.drawio')


def act03_retrait(dossier):
    d = Diagramme('ACT03 - Retrait et gel', largeur=1700, hauteur=720)
    d.titre('ACT03 - Retrait et gel pour liquidité insuffisante')
    soc, srv, dg = couloirs(d, ['Sociétaire', 'Service Transactions',
                                'Direction Générale'], y0=70)

    debut = d.noeud_initial(col(0) - 45, soc - 13)
    demander = d.action('Demander un retrait', col(0), soc - 23)
    solde = d.decision('Solde du\ncompte suffisant ?', col(1) + 20, srv - 33)
    refus = d.action('Refuser et informer', col(1), soc - 23)
    seuil = d.decision('Montant\nau-delà du seuil ?', col(2) + 20, srv - 33)
    accord = d.action('Demander la validation du siège', col(2) + 10, dg - 23)
    coffre = d.decision('Coffre\nsuffisant ?', col(3) + 30, srv - 33)
    servir = d.action('Débiter le compte et le coffre', col(5), srv - 23)
    geler = d.action('Geler la transaction sans débiter le compte',
                     col(4), srv + 45)
    attente = d.action('Informer : opération en cours de traitement',
                       col(4), soc - 23)
    appro = d.action("Approvisionner l'agence", col(5), dg - 23)
    rejouer = d.action('Rejouer les opérations gelées', col(5), srv + 45)
    fin = d.noeud_final(col(5) + 230, srv - 13)

    d.flux(debut, demander)
    d.flux(demander, solde)
    d.flux(solde, refus, 'non')
    d.flux(refus, fin)
    d.flux(solde, seuil, 'oui')
    d.flux(seuil, accord, 'oui')
    d.flux(accord, coffre)
    d.flux(seuil, coffre, 'non')
    d.flux(coffre, servir, 'oui')
    d.flux(coffre, geler, 'non')
    d.flux(geler, attente)
    d.flux(geler, appro)
    d.flux(appro, rejouer)
    d.flux(rejouer, servir)
    d.flux(servir, fin)
    return d.ecrire(dossier, '16-ACT03-retrait-gele.drawio')


def act04_credit(dossier):
    d = Diagramme('ACT04 - Credit', largeur=1700, hauteur=920)
    d.titre("ACT04 - Cycle de vie d'un crédit")
    soc, srv, com, cai = couloirs(
        d, ['Sociétaire', 'Service Crédits', 'Comité de crédit', 'Caissière'],
        y0=70)

    debut = d.noeud_initial(col(0) - 45, soc - 13)
    demander = d.action('Constituer la demande', col(0), soc - 23)
    recevable = d.decision('Dossier\nrecevable ?', col(1) + 30, srv - 33)
    completer = d.action('Compléter les pièces', col(1), soc - 23)
    scorer = d.action('Évaluer la solvabilité', col(2), srv - 23)
    instruire = d.action('Instruire et voter', col(3), com - 23)
    quorum = d.decision('Quorum\natteint ?', col(4) + 30, com - 33)
    escalade = d.decision('Montant\nau-delà du seuil ?', col(3) + 20, com + 50)
    general = d.action('Statuer en comité général', col(2), com + 50)
    decision = d.decision('Décision ?', col(5) + 30, srv - 33)
    refuser = d.action('Notifier le refus et le motif', col(5), soc - 23)
    echeancier = d.action("Générer l'échéancier", col(5), srv + 50)
    decaisser = d.action('Décaisser le montant', col(4), cai - 23)
    rembourser = d.action('Rembourser chaque échéance', col(3), soc + 50)
    solde_ = d.decision('Crédit\nsoldé ?', col(2) + 30, srv + 45)
    fin = d.noeud_final(col(1), srv + 55)

    d.flux(debut, demander)
    d.flux(demander, recevable)
    d.flux(recevable, completer, 'non')
    d.flux(completer, recevable)
    d.flux(recevable, scorer, 'oui')
    d.flux(scorer, instruire)
    d.flux(instruire, quorum)
    d.flux(quorum, instruire, 'non')
    d.flux(quorum, escalade, 'oui')
    d.flux(escalade, general, 'oui')
    d.flux(general, decision)
    d.flux(escalade, decision, 'non')
    d.flux(decision, refuser, 'refusée')
    d.flux(refuser, fin)
    d.flux(decision, echeancier, 'accordée')
    d.flux(echeancier, decaisser)
    d.flux(decaisser, rembourser)
    d.flux(rembourser, solde_)
    d.flux(solde_, rembourser, 'non')
    d.flux(solde_, fin, 'oui')
    return d.ecrire(dossier, '17-ACT04-credit.drawio')


def act05_tontine(dossier):
    d = Diagramme('ACT05 - Tontine', largeur=1700, hauteur=920)
    d.titre("ACT05 - Déroulement d'une tontine")
    cre, mem, srv, tre = couloirs(
        d, ['Créateur', 'Membre invité', 'Service Cotisations',
            'Trésorerie'], y0=70)

    debut = d.noeud_initial(col(0) - 45, cre - 13)
    creer = d.action('Définir montant, périodicité et membres', col(0), cre - 23)
    inviter = d.action('Envoyer les invitations avec les clauses',
                       col(1), srv - 23)
    lire = d.action('Consulter les clauses', col(2), mem - 23)
    repondre = d.decision('Réponse\nsous 24 h ?', col(3) + 30, mem - 33)
    retirer = d.action('Retirer le membre de la liste', col(4), srv + 50)
    demarrer = d.action('Démarrer la tontine', col(4), srv - 23)
    ouvrir = d.action('Ouvrir le tour courant', col(5), srv - 23)
    cotiser = d.action('Choisir le compte et cotiser', col(5), mem - 23)
    echeance = d.decision('Échéance\natteinte ?', col(5) + 250, srv - 33)
    paye = d.decision('Cotisation\nreçue ?', col(5) + 250, srv + 45)
    penalite = d.action('Prélever 8 % de pénalité', col(4) + 40, tre - 23)
    repartir = d.action('Verser 3 % à l\'agence et 5 % aux membres à jour',
                        col(3), tre - 23)
    verser = d.action('Verser la cagnotte au bénéficiaire', col(2), tre - 23)
    dernier = d.decision('Dernier\ntour ?', col(1) + 30, srv + 45)
    fin = d.noeud_final(col(0), srv + 55)

    d.flux(debut, creer)
    d.flux(creer, inviter)
    d.flux(inviter, lire)
    d.flux(lire, repondre)
    d.flux(repondre, retirer, 'refus ou silence')
    d.flux(retirer, demarrer)
    d.flux(repondre, demarrer, 'acceptation')
    d.flux(demarrer, ouvrir)
    d.flux(ouvrir, cotiser)
    d.flux(cotiser, echeance)
    d.flux(echeance, cotiser, 'non')
    d.flux(echeance, paye, 'oui')
    d.flux(paye, penalite, 'non')
    d.flux(penalite, repartir)
    d.flux(repartir, verser)
    d.flux(paye, verser, 'oui')
    d.flux(verser, dernier)
    d.flux(dernier, ouvrir, 'non')
    d.flux(dernier, fin, 'oui')
    return d.ecrire(dossier, '18-ACT05-tontine.drawio')


def act06_synchronisation(dossier):
    d = Diagramme('ACT06 - Synchronisation', largeur=1700, hauteur=720)
    d.titre('ACT06 - Reprise des opérations saisies hors ligne')
    soc, app, srv = couloirs(d, ['Sociétaire', 'Application mobile',
                                 "Serveur d'agence"], y0=70)

    debut = d.noeud_initial(col(0) - 45, soc - 13)
    saisir = d.action("Valider une opération", col(0), soc - 23)
    cle = d.action("Figer la clé d'idempotence", col(1), app - 23)
    reseau = d.decision('Réseau\ndisponible ?', col(2) + 30, app - 33)
    empiler = d.action("Empiler dans la file locale", col(3), app + 50)
    veille = d.action('Attendre le retour du réseau, le premier plan '
                      'ou le battement', col(4), app + 50)
    envoyer = d.action("Transmettre l'opération", col(3), srv - 23)
    deja = d.decision('Clé déjà\ntraitée ?', col(4) + 30, srv - 33)
    reponse = d.action('Renvoyer le résultat déjà enregistré', col(5), srv + 45)
    executer = d.action("Exécuter l'opération", col(5), srv - 23)
    retirer = d.action('Retirer de la file et informer', col(5) + 250, app - 23)
    fin = d.noeud_final(col(5) + 250, soc - 13)

    d.flux(debut, saisir)
    d.flux(saisir, cle)
    d.flux(cle, reseau)
    d.flux(reseau, empiler, 'non')
    d.flux(empiler, veille)
    d.flux(veille, envoyer)
    d.flux(reseau, envoyer, 'oui')
    d.flux(envoyer, deja)
    d.flux(deja, reponse, 'oui')
    d.flux(deja, executer, 'non')
    d.flux(reponse, retirer)
    d.flux(executer, retirer)
    d.flux(retirer, fin)
    return d.ecrire(dossier, '19-ACT06-synchronisation.drawio')


TOUS = [act01_ouverture, act02_depot, act03_retrait, act04_credit,
        act05_tontine, act06_synchronisation]
