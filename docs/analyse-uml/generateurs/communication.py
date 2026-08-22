# -*- coding: utf-8 -*-
"""Les quatre diagrammes de communication.

Mêmes interactions que les diagrammes de séquence, vues sous l'angle des
liens entre objets : la numérotation porte l'ordre, la position ne signifie
rien.
"""

from base import Diagramme


def com01_depot(dossier):
    d = Diagramme('COM01 - Depot', largeur=1500, hauteur=900)
    d.titre('COM01 - Dépôt sur un compte')

    soc = d.acteur('Sociétaire', 120, 400)
    app = d.noeud_objet('m : Application mobile', 300, 380)
    pas = d.noeud_objet('p : Passerelle', 620, 380)
    trx = d.noeud_objet('t : Service Transactions', 940, 380)
    cpt = d.noeud_objet('c : Compte', 940, 150)
    cof = d.noeud_objet("co : Coffre d'agence", 940, 620)
    mmo = d.noeud_objet('mm : Mobile Money', 620, 150)
    not_ = d.noeud_objet('n : Notifications', 620, 620)
    syn = d.noeud_objet('q : File de synchronisation', 1250, 620)

    d.msg_com(soc, app, '1 : saisirDepot(compte, montant, opérateur)')
    d.msg_com(app, pas, '2 : POST /transactions/depot')
    d.msg_com(pas, trx, '3 : deposer(requête, cléIdempotence)')
    d.msg_com(trx, mmo, '4 : encaisser(téléphone, montant)')
    d.msg_com(trx, cpt, '5 : verrouiller() 6 : crediter(montant)')
    d.msg_com(trx, cof, '7 : crediter(montant)')
    d.msg_com(trx, syn, '8 : publier(événement)')
    d.msg_com(trx, not_, '9 : notifier(sociétaire)', asynchrone=True)
    d.msg_com(app, soc, '10 : afficherRecu()')
    return d.ecrire(dossier, '20-COM01-depot.drawio')


def com02_approvisionnement(dossier):
    d = Diagramme('COM02 - Approvisionnement', largeur=1500, hauteur=900)
    d.titre("COM02 - Approvisionnement d'un coffre d'agence")

    cai = d.acteur('Caissière', 120, 400)
    trx = d.noeud_objet('t : Service Transactions', 300, 380)
    cof = d.noeud_objet("co : Coffre d'agence", 640, 380)
    dem = d.noeud_objet("a : Demande d'approvisionnement", 640, 150, 240)
    dg = d.acteur('Direction Générale', 1120, 150)
    res = d.noeud_objet('r : Réserve du siège', 1000, 380)
    aut = d.noeud_objet("cx : Coffre d'une autre agence", 1000, 620, 240)
    gel = d.noeud_objet('g : Opérations gelées', 300, 620)
    not_ = d.noeud_objet('n : Notifications', 640, 620)

    d.msg_com(cai, trx, '1 : retirer(montant)')
    d.msg_com(trx, cof, '2 : soldeDisponible()')
    d.msg_com(trx, dem, '3 : creer(agence, besoin)')
    d.msg_com(dem, dg, '4 : soumettre()', asynchrone=True)
    d.msg_com(dg, res, '5 : preleverSurReserve(montant)')
    d.msg_com(dg, aut, "6 : preleverSurUneAutreAgence(montant)")
    d.msg_com(res, cof, '7 : crediter(montant)')
    d.msg_com(trx, gel, '8 : rejouerOperationsGelees(agence)')
    d.msg_com(gel, cof, '9 : debiter(montant)')
    d.msg_com(trx, not_, '10 : notifier(sociétaire)', asynchrone=True)
    return d.ecrire(dossier, '21-COM02-approvisionnement.drawio')


def com03_tontine(dossier):
    d = Diagramme('COM03 - Invitation tontine', largeur=1500, hauteur=900)
    d.titre('COM03 - Invitation et démarrage de la tontine')

    cre = d.acteur('Créateur', 120, 400)
    srv = d.noeud_objet('co : Service Cotisations', 300, 380)
    ton = d.noeud_objet('t : Tontine', 640, 380)
    inv = d.noeud_objet('i : Invitation', 640, 150)
    mem = d.noeud_objet('m : MembreTontine', 1000, 150)
    soc = d.acteur('Membre', 1300, 150)
    tour = d.noeud_objet('to : Tour', 1000, 380)
    not_ = d.noeud_objet('n : Notifications', 640, 620)
    hor = d.acteur('Horloge', 300, 640)

    d.msg_com(cre, srv, '1 : creerTontine(paramètres, membres)')
    d.msg_com(srv, ton, '2 : creer()')
    d.msg_com(ton, inv, '3 : emettre(clauses, délai = 24 h)')
    d.msg_com(inv, not_, '4 : diffuser()', asynchrone=True)
    d.msg_com(not_, soc, '5 : invitation', asynchrone=True)
    d.msg_com(soc, mem, '6 : repondre(accepté ou refusé)')
    d.msg_com(hor, srv, '7 : delaiEcoule()', asynchrone=True)
    d.msg_com(srv, ton, '8 : demarrer()')
    d.msg_com(ton, tour, '9 : ouvrirPremierTour()')
    d.msg_com(ton, not_, '10 : notifier(membres)', asynchrone=True)
    return d.ecrire(dossier, '22-COM03-tontine.drawio')


def com04_notification(dossier):
    d = Diagramme('COM04 - Notification', largeur=1500, hauteur=900)
    d.titre("COM04 - Diffusion d'une notification")

    src = d.noeud_objet('s : Service émetteur', 200, 380)
    nsv = d.noeud_objet('n : Service Notifications', 560, 380)
    pre = d.noeud_objet('p : Préférences du destinataire', 560, 150, 240)
    push = d.noeud_objet('fcm : Notifications push', 950, 150)
    sms = d.noeud_objet('sms : Passerelle SMS', 950, 320)
    mail = d.noeud_objet('mel : Service de messagerie', 950, 490, 230)
    jour = d.noeud_objet('j : Journal des notifications', 560, 620, 240)
    des = d.acteur('Destinataire', 1300, 320)
    app = d.noeud_objet("a : Application", 950, 660)

    d.msg_com(src, nsv, '1 : notifier(destinataire, type, données)')
    d.msg_com(nsv, pre, '2 : lireCanauxActifs()')
    d.msg_com(nsv, jour, '3 : enregistrer(notification)')
    d.msg_com(nsv, push, '4 : envoyer(jeton, message)', asynchrone=True)
    d.msg_com(nsv, sms, '5 : envoyer(téléphone, message)', asynchrone=True)
    d.msg_com(nsv, mail, '6 : envoyer(courriel, message)', asynchrone=True)
    d.msg_com(push, des, '7 : afficher()', asynchrone=True)
    d.msg_com(des, app, '8 : ouvrirNotification()')
    d.msg_com(app, jour, '9 : marquerCommeLue()')
    return d.ecrire(dossier, '23-COM04-notification.drawio')


TOUS = [com01_depot, com02_approvisionnement, com03_tontine, com04_notification]
