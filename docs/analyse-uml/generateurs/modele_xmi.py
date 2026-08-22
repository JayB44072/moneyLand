# -*- coding: utf-8 -*-
"""Le modèle MyMOFI, tel que PowerAMC le recevra."""

import os
import sys

from powerAmc import Modele


def construire():
    m = Modele('MyMOFI - MoneyLand Finances')

    # ══ Acteurs ═══════════════════════════════════════════════════════════
    pa = m.paquet('Acteurs')

    societaire = pa.acteur('Societaire')
    guichetiere = pa.acteur('Guichetiere')
    caissiere = pa.acteur('Caissiere')
    collecte = pa.acteur('Agent de collecte')
    directeur = pa.acteur("Directeur d'agence")
    representant = pa.acteur('Representant du directeur')
    dg = pa.acteur('Direction Generale')
    comite_ag = pa.acteur("Comite de credit d'agence")
    comite_gen = pa.acteur('Comite de credit general')
    horloge = pa.acteur('Horloge')

    # Heritage seul, sans etiquette : la fleche porte tout le sens.
    representant.herite_de(directeur)
    dg.herite_de(directeur)
    comite_gen.herite_de(comite_ag)

    # ══ Acteurs externes ══════════════════════════════════════════════════
    pe = m.paquet('Systemes externes')
    mtn = pe.acteur('MTN Mobile Money')
    orange = pe.acteur('Orange Money')
    sms = pe.acteur('Passerelle SMS')
    smtp = pe.acteur('Service de messagerie')
    push = pe.acteur('Notifications push')
    maps = pe.acteur('Google Maps')
    siege = pe.acteur('Serveur du siege')
    ia = pe.acteur('Service IA')

    # ══ Cas d'utilisation ═════════════════════════════════════════════════
    pu = m.paquet("Cas d'utilisation")

    connecter = pu.cas('Se connecter')
    inscrire = pu.cas("S'inscrire")
    ouvrir = pu.cas("Demander l'ouverture d'un compte")
    deposer_pieces = pu.cas('Deposer les pieces justificatives')
    localiser = pu.cas('Relever la localisation')
    verifier = pu.cas('Verifier les pieces justificatives')
    authenticite = pu.cas("Controler l'authenticite des pieces")
    transmettre = pu.cas('Transmettre le dossier')
    valider_cpt = pu.cas("Valider l'ouverture du compte")
    notifier = pu.cas('Notifier le societaire')
    regler = pu.cas("Regler les frais d'adhesion")
    activer = pu.cas('Activer le compte')

    depot = pu.cas('Effectuer un depot')
    retrait = pu.cas('Effectuer un retrait')
    virement = pu.cas('Effectuer un virement')
    solde = pu.cas('Controler le solde disponible')
    coffre_mvt = pu.cas('Mouvementer le coffre')
    valider_dg = pu.cas('Valider un retrait au-dela du seuil')
    geler = pu.cas("Geler l'operation")
    historique = pu.cas("Consulter l'historique")
    imprimer = pu.cas('Editer le recu')
    caisse = pu.cas('Tenir sa caisse')
    collecter = pu.cas('Enregistrer une collecte')

    tresorerie = pu.cas('Consulter la tresorerie')
    reseau = pu.cas('Consulter les coffres du reseau')
    demander_appro = pu.cas('Demander un approvisionnement')
    alerter = pu.cas('Alerter le siege sous le seuil')
    approuver = pu.cas('Approuver ou refuser la demande')
    transferer = pu.cas('Transferer depuis une autre agence')
    ajuster = pu.cas('Ajuster un coffre')
    reprendre = pu.cas('Reprendre les operations gelees')

    credit = pu.cas('Demander un credit')
    evaluer = pu.cas('Evaluer la solvabilite')
    instruire = pu.cas('Instruire une demande de credit')
    voter = pu.cas('Voter en comite')
    statuer = pu.cas('Statuer en comite general')
    decaisser = pu.cas('Decaisser le credit')
    rembourser = pu.cas('Rembourser une echeance')

    epargne = pu.cas("Souscrire un plan d'epargne")
    alimenter = pu.cas('Alimenter son epargne')
    retirer_ep = pu.cas('Retirer de son epargne')
    parts = pu.cas('Souscrire des parts sociales')
    fonds = pu.cas('Contribuer au fonds de solidarite')

    tontine = pu.cas('Creer une tontine')
    inviter = pu.cas('Inviter des membres')
    clauses = pu.cas('Consulter les clauses')
    repondre = pu.cas("Accepter ou refuser l'invitation")
    demarrer = pu.cas('Demarrer la tontine')
    cotiser = pu.cas('Cotiser au tour en cours')
    choisir = pu.cas('Choisir le compte a debiter')
    cloturer = pu.cas("Cloturer le tour a l'echeance")
    verser = pu.cas('Verser la cagnotte')
    penalite = pu.cas('Prelever la penalite de retard')
    repartir = pu.cas('Repartir la penalite')
    discuter = pu.cas('Echanger dans le fil du groupe')

    personnel = pu.cas('Gerer le personnel')

    # ── Inclusions ────────────────────────────────────────────────────────
    for c in (ouvrir, depot, retrait, virement, credit, tresorerie, tontine,
              repondre, cotiser, verifier, valider_cpt, epargne, parts, discuter):
        c.inclut(connecter)

    ouvrir.inclut(deposer_pieces)
    ouvrir.inclut(localiser)
    verifier.inclut(authenticite)
    valider_cpt.inclut(notifier)
    regler.inclut(activer)
    retrait.inclut(solde)
    depot.inclut(coffre_mvt)
    retrait.inclut(coffre_mvt)
    depot.inclut(notifier)
    historique.inclut(imprimer)
    credit.inclut(evaluer)
    instruire.inclut(voter)
    instruire.inclut(notifier)
    tontine.inclut(inviter)
    repondre.inclut(clauses)
    cotiser.inclut(choisir)
    cloturer.inclut(verser)
    approuver.inclut(reprendre)

    # ── Extensions ────────────────────────────────────────────────────────
    valider_dg.etend(retrait)
    geler.etend(retrait)
    transmettre.etend(verifier)
    alerter.etend(demander_appro)
    transferer.etend(approuver)
    statuer.etend(instruire)
    retirer_ep.etend(alimenter)
    demarrer.etend(repondre)
    penalite.etend(cloturer)
    repartir.etend(penalite)

    # ── Associations acteur / cas ─────────────────────────────────────────
    liens = [
        (societaire, inscrire), (societaire, ouvrir), (societaire, regler),
        (societaire, depot), (societaire, retrait), (societaire, virement),
        (societaire, historique), (societaire, imprimer),
        (societaire, credit), (societaire, rembourser),
        (societaire, epargne), (societaire, alimenter), (societaire, parts),
        (societaire, fonds), (societaire, tontine), (societaire, clauses),
        (societaire, repondre), (societaire, cotiser), (societaire, discuter),
        (guichetiere, verifier), (guichetiere, transmettre), (guichetiere, ouvrir),
        (guichetiere, epargne),
        (caissiere, depot), (caissiere, retrait), (caissiere, caisse),
        (caissiere, decaisser), (caissiere, tresorerie),
        (collecte, collecter),
        (directeur, valider_cpt), (directeur, tresorerie), (directeur, demander_appro),
        (representant, approuver),
        (dg, approuver), (dg, valider_dg), (dg, personnel), (dg, ajuster), (dg, reseau),
        (comite_ag, instruire), (comite_ag, voter),
        (comite_gen, statuer),
        (horloge, demarrer), (horloge, cloturer),
        # Systemes externes
        (mtn, depot), (orange, retrait), (sms, notifier), (smtp, inscrire),
        (push, notifier), (maps, localiser), (siege, transferer), (ia, authenticite),
        (ia, evaluer),
    ]
    for acteur, cas in liens:
        pu.association(acteur, cas, '', '1', '0..*')

    # ══ Enumerations ══════════════════════════════════════════════════════
    pn = m.paquet('Enumerations')
    pn.enumeration('Role', [
        'client', 'guichetiere', 'caissiere', 'agent_collecte',
        'directeur_agence', 'representant_directeur', 'direction_generale',
        'comite_credit_agence', 'comite_credit_general',
    ])
    pn.enumeration('CodeProduit', ['EAV', 'EAT', 'EAP', 'CC', 'CS', 'CA', 'CE'])
    pn.enumeration('StatutCompte', [
        'en_attente', 'transmis_chef', 'en_attente_paiement', 'actif',
        'refuse', 'expire', 'suspendu', 'ferme',
    ])
    pn.enumeration('TypeTransaction', [
        'depot', 'retrait', 'transfert_envoi', 'transfert_reception',
    ])
    pn.enumeration('CanalTransaction', ['guichet', 'mobile_money', 'virement'])
    pn.enumeration('StatutTransaction', [
        'confirme', 'en_attente_validation', 'en_attente_fonds', 'annule', 'rejete',
    ])
    pn.enumeration('StatutTontine', ['en_attente', 'active', 'terminee', 'annulee'])
    pn.enumeration('StatutInvitation', ['en_attente', 'accepte', 'refuse'])
    pn.enumeration('Frequence', ['hebdo', 'mensuel'])
    pn.enumeration('StatutSync', ['en_attente', 'envoye', 'confirme', 'echoue'])

    # ══ Classes du noyau ══════════════════════════════════════════════════
    pc = m.paquet('Classes - Noyau')

    c_agence = pc.classe('Agence', [
        '- code : String', '- nom : String', '- ville : String',
        '- estSiege : Booleen', '- latitude : Reel', '- longitude : Reel',
    ], ['+ estSiegeSocial() : Booleen'])

    c_utilisateur = pc.classe('Utilisateur', [
        '- id : UUID', '- telephone : String', '- email : String',
        '- prenom : String', '- nom : String', '- motDePasse : String',
        '- codePin : String', '- actif : Booleen',
        '- lectureSeuleJusqua : Date', '- motifRestriction : String',
    ], [
        '+ nomComplet() : String', '+ estBloque() : Booleen',
        '+ enLectureSeule() : Booleen',
    ])

    c_societaire = pc.classe('Societaire', [
        '- numeroSocietaire : String', '- niu : String',
        '- partsSociales : Entier', '- dateNaissance : Date',
    ], ['+ qualite() : Qualite'])

    c_personnel = pc.classe('Personnel', [
        '- role : Role', '- matricule : String',
    ], ['+ aLaPermission(p) : Booleen'])

    c_societaire.herite_de(c_utilisateur)
    c_personnel.herite_de(c_utilisateur)

    c_compte = pc.classe('CompteBancaire', [
        '- id : UUID', '- numeroCompte : String', '- type : CodeProduit',
        '- solde : Entier', '- statut : StatutCompte',
        '- montantAPayer : Entier', '- paiementAvant : Date',
        '- localisation : String',
    ], [
        '+ soldeDisponible() : Entier', '+ estActif() : Booleen',
        '+ peutSupporter(m) : Booleen',
    ])

    c_document = pc.classe('DocumentKyc', [
        '- id : UUID', '- typeDocument : String', '- chemin : String',
        '- verifie : Booleen', '- scoreIa : Reel',
    ], ['+ estConforme() : Booleen'])

    c_transaction = pc.classe('Transaction', [
        '- id : UUID', '- reference : String', '- type : TypeTransaction',
        '- canal : CanalTransaction', '- statut : StatutTransaction',
        '- montant : Entier', '- frais : Entier', '- soldeAvant : Entier',
        '- soldeApres : Entier', '- operateurMobile : String',
        '- telephoneMobile : String', '- referenceExterne : String',
        '- necessiteValidation : Booleen',
    ], ['+ estCreditrice() : Booleen', '+ empreinte() : String'])

    c_coffre = pc.classe('CoffreAgence', [
        '- agenceCode : String', '- solde : Entier', '- seuilAlerte : Entier',
    ], ['+ peutServir(m) : Booleen', '+ sousLeSeuil() : Booleen'])

    c_mouvement = pc.classe('MouvementCoffre', [
        '- id : UUID', '- sens : SensMouvement', '- motif : String',
        '- montant : Entier',
    ])

    c_appro = pc.classe('DemandeApprovisionnement', [
        '- id : UUID', '- agenceCode : String', '- montantDemande : Entier',
        '- statut : StatutDemande', '- sourceAgence : String',
    ], ['+ traiter(decision)'])

    c_caisse = pc.classe('SessionCaisse', [
        '- id : UUID', '- ouvertePar : UUID', '- fondCaisse : Entier',
        '- soldeTheorique : Entier', '- soldeReel : Entier',
        '- statut : StatutSession',
    ], ['+ ecart() : Entier', '+ arreter(soldeReel)'])

    c_credit = pc.classe('Credit', [
        '- id : UUID', '- reference : String', '- capital : Entier',
        '- taux : Reel', '- dureeMois : Entier', '- statut : StatutCredit',
        '- scoreIa : Reel',
    ], ['+ mensualite() : Entier', '+ resteDu() : Entier'])

    c_echeance = pc.classe('EcheanceCredit', [
        '- numero : Entier', '- dateEcheance : Date', '- capitalDu : Entier',
        '- interetDu : Entier', '- payeLe : Date',
    ], ['+ estEnRetard() : Booleen'])

    c_vote = pc.classe('VoteComite', [
        '- id : UUID', '- sens : SensVote', '- motif : String', '- voteLe : Date',
    ])

    c_notification = pc.classe('Notification', [
        '- id : UUID', '- titre : String', '- message : String',
        '- type : TypeNotification', '- lien : String', '- cibleId : UUID',
        '- lu : Booleen',
    ], ['+ marquerLue()'])

    c_jeton = pc.classe('JetonPush', ['- jeton : String', '- plateforme : String'])

    c_queue = pc.classe('OperationSync', [
        '- id : UUID', '- agenceCode : String', '- typeOperation : String',
        '- charge : Json', '- statut : StatutSync', '- tentatives : Entier',
    ], ['+ estConfirmee() : Booleen'])

    c_audit = pc.classe('EntreeAudit', [
        '- id : UUID', '- action : String', '- schemaCible : String',
        '- details : Json', '- ip : String',
    ])

    pc.association(c_utilisateur, c_agence, 'rattache a', '0..*', '1')
    pc.association(c_societaire, c_compte, 'detient', '1', '0..*', 'composite')
    pc.association(c_compte, c_document, 'justifie par', '1', '0..*', 'composite')
    pc.association(c_compte, c_transaction, 'mouvemente par', '1', '0..*', 'composite')
    pc.association(c_transaction, c_compte, 'destination', '0..*', '0..1')
    pc.association(c_agence, c_coffre, 'detient', '1', '1', 'composite')
    pc.association(c_coffre, c_mouvement, 'retrace', '1', '0..*', 'composite')
    pc.association(c_mouvement, c_transaction, 'origine', '0..1', '0..1')
    pc.association(c_coffre, c_appro, 'alimente par', '1', '0..*')
    pc.association(c_caisse, c_transaction, 'regroupe', '0..1', '0..*')
    pc.association(c_personnel, c_caisse, 'tient', '1', '0..*')
    pc.association(c_societaire, c_credit, 'souscrit', '1', '0..*', 'composite')
    pc.association(c_credit, c_echeance, 'echelonne en', '1', '1..*', 'composite')
    pc.association(c_credit, c_vote, 'statue par', '1', '0..*', 'composite')
    pc.association(c_personnel, c_vote, 'emet', '1', '0..*')
    pc.association(c_utilisateur, c_notification, 'recoit', '1', '0..*', 'composite')
    pc.association(c_utilisateur, c_jeton, 'utilise', '1', '0..*', 'composite')
    pc.association(c_transaction, c_queue, 'publie', '1', '0..*')
    pc.association(c_transaction, c_audit, 'journalise', '1', '0..*')

    # ══ Classes de l'epargne collective ═══════════════════════════════════
    pt = m.paquet('Classes - Epargne collective')

    c_plan = pt.classe('PlanEpargne', [
        '- id : UUID', '- type : TypeEpargne', '- solde : Entier',
        '- montantObjectif : Entier', '- tauxRendement : Reel',
        '- dureeMois : Entier', '- dateEcheance : Date',
    ], ['+ interetsCourus() : Entier', '+ estEchu() : Booleen'])

    c_tontine = pt.classe('Tontine', [
        '- id : UUID', '- nom : String', '- miseParTour : Entier',
        '- frequence : Frequence', '- nombreMembres : Entier',
        '- tourActuel : Entier', '- statut : StatutTontine',
        '- invitationsJusqua : Date', '- echeanceTour : Date',
        '- tauxPenalite : Entier', '- tauxPartMembres : Entier',
        '- tauxPartAgence : Entier',
    ], [
        '+ cagnotte() : Entier', '+ demarrer()', '+ cloturerTour()',
        '+ beneficiaireDuTour() : MembreTontine',
    ])

    c_membre = pt.classe('MembreTontine', [
        '- id : UUID', '- ordreReception : Entier', '- aRecu : Booleen',
        '- statutInvitation : StatutInvitation', '- inviteLe : Date',
        '- reponduLe : Date',
    ], ['+ repondre(reponse)', '+ aCotise(tour) : Booleen'])

    c_cotisation = pt.classe('CotisationTontine', [
        '- id : UUID', '- numeroTour : Entier', '- montant : Entier',
        '- statut : StatutCotisation', '- compteDebiteId : UUID',
        '- referenceDebit : String', '- payeLe : Date',
    ], ['+ estAlHeure() : Booleen'])

    c_penalite = pt.classe('PenaliteTontine', [
        '- id : UUID', '- numeroTour : Entier', '- montant : Entier',
        '- partMembres : Entier', '- partAgence : Entier',
        '- preleveLe : Date', '- repartieLe : Date',
    ], ['+ estRecouvree() : Booleen', '+ repartir()'])

    c_message = pt.classe('MessageTontine', [
        '- id : UUID', '- auteurId : UUID', '- systeme : Booleen',
        '- texte : String', '- createdAt : Date',
    ])

    c_parts = pt.classe('SouscriptionParts', [
        '- id : UUID', '- nombreParts : Entier', '- valeurUnitaire : Entier',
        '- montantTotal : Entier',
    ], ['+ ouvreQualiteMembre() : Booleen'])

    c_dividende = pt.classe('Dividende', [
        '- exercice : Entier', '- montant : Entier', '- verseLe : Date',
    ])

    c_fonds = pt.classe('ContributionFonds', [
        '- id : UUID', '- montant : Entier', '- verseeLe : Date',
    ])

    c_demande = pt.classe('DemandeFonds', [
        '- id : UUID', '- motif : String', '- montantDemande : Entier',
        '- montantAccorde : Entier', '- statut : StatutDemande',
    ], ['+ traiter(decision)'])

    c_planColl = pt.classe('PlanCollecte', [
        '- id : UUID', '- montantJournalier : Entier',
        '- frequence : Frequence', '- actif : Booleen',
    ])

    c_collecte = pt.classe('Collecte', [
        '- id : UUID', '- dateCollecte : Date', '- montant : Entier',
        '- statut : StatutCollecte',
    ], ['+ valider()'])

    pt.association(c_societaire, c_plan, 'souscrit', '1', '0..*', 'composite')
    pt.association(c_plan, c_compte, 'alimente par', '1', '1')
    pt.association(c_societaire, c_tontine, 'cree', '1', '0..*')
    pt.association(c_tontine, c_membre, 'reunit', '1', '2..*', 'composite')
    pt.association(c_societaire, c_membre, 'participe comme', '1', '0..*')
    pt.association(c_tontine, c_cotisation, 'percoit', '1', '0..*', 'composite')
    pt.association(c_membre, c_cotisation, 'verse', '1', '0..*')
    pt.association(c_compte, c_cotisation, 'debite pour', '1', '0..*')
    pt.association(c_tontine, c_penalite, 'sanctionne par', '1', '0..*', 'composite')
    pt.association(c_membre, c_penalite, 'supporte', '1', '0..*')
    pt.association(c_penalite, c_coffre, 'verse la part agence', '0..*', '1')
    pt.association(c_tontine, c_message, 'porte', '1', '0..*', 'composite')
    pt.association(c_societaire, c_parts, 'souscrit', '1', '0..*', 'composite')
    pt.association(c_parts, c_dividende, 'remunere par', '1', '0..*', 'composite')
    pt.association(c_societaire, c_fonds, 'contribue', '1', '0..*', 'composite')
    pt.association(c_societaire, c_demande, 'sollicite', '1', '0..*', 'composite')
    pt.association(c_societaire, c_planColl, 'suit', '1', '0..*')
    pt.association(c_planColl, c_collecte, 'execute par', '1', '0..*', 'composite')

    return m


if __name__ == '__main__':
    dossier = sys.argv[1] if len(sys.argv) > 1 else '.'
    chemin = construire().ecrire(dossier, 'MyMOFI-modele-complet.xmi')
    print('%s  (%d octets)' % (os.path.basename(chemin), os.path.getsize(chemin)))
