# -*- coding: utf-8 -*-
"""Les deux diagrammes de classes.

Le modèle est scindé parce qu'un seul rectangle de trente classes n'est
lisible sur aucun support. Le premier porte le cœur — sociétaires, comptes,
mouvements d'argent, crédits. Le second porte l'épargne collective, dont les
règles propres (invitation, tour, pénalité) encombreraient le premier sans
l'éclairer.
"""

from base import Diagramme


def cls01_noyau(dossier):
    d = Diagramme('CLS01 - Modele du noyau', largeur=2100, hauteur=1500)
    d.titre('CLS01 - Diagramme de classes : sociétaires, comptes et opérations')

    agence = d.classe('Agence', [
        '- code : String',
        '- nom : String',
        '- ville : String',
        '- estSiege : Booleen',
        '- latitude : Reel',
        '- longitude : Reel',
    ], [
        '+ estSiegeSocial() : Booleen',
    ], 80, 90, 250)

    utilisateur = d.classe('Utilisateur', [
        '- id : UUID',
        '- telephone : String',
        '- email : String',
        '- prenom : String',
        '- nom : String',
        '- motDePasse : String',
        '- codePin : String',
        '- actif : Booleen',
        '- lectureSeuleJusqua : Date',
        '- motifRestriction : String',
    ], [
        '+ nomComplet() : String',
        '+ estBloque() : Booleen',
        '+ enLectureSeule() : Booleen',
    ], 80, 400, 250)

    societaire = d.classe('Societaire', [
        '- numeroSocietaire : String',
        '- niu : String',
        '- partsSociales : Entier',
        '- dateNaissance : Date',
    ], [
        '+ qualite() : Qualite',
    ], 80, 830, 250)

    personnel = d.classe('Personnel', [
        '- role : Role',
        '- matricule : String',
    ], [
        '+ aLaPermission(p) : Booleen',
    ], 80, 1120, 250)

    d.generalisation(societaire, utilisateur)
    d.generalisation(personnel, utilisateur)

    compte = d.classe('CompteBancaire', [
        '- id : UUID',
        '- numeroCompte : String',
        '- type : CodeProduit',
        '- solde : Entier',
        '- statut : StatutCompte',
        '- montantAPayer : Entier',
        '- paiementAvant : Date',
        '- localisation : String',
    ], [
        '+ soldeDisponible() : Entier',
        '+ estActif() : Booleen',
        '+ peutSupporter(m) : Booleen',
    ], 480, 400, 260)

    document = d.classe('DocumentKyc', [
        '- id : UUID',
        '- typeDocument : String',
        '- chemin : String',
        '- verifie : Booleen',
        '- scoreIa : Reel',
    ], [
        '+ estConforme() : Booleen',
    ], 480, 90, 260)

    transaction = d.classe('Transaction', [
        '- id : UUID',
        '- reference : String',
        '- type : TypeTransaction',
        '- canal : CanalTransaction',
        '- statut : StatutTransaction',
        '- montant : Entier',
        '- frais : Entier',
        '- soldeAvant : Entier',
        '- soldeApres : Entier',
        '- operateurMobile : String',
        '- telephoneMobile : String',
        '- referenceExterne : String',
        '- necessiteValidation : Booleen',
    ], [
        '+ estCreditrice() : Booleen',
        '+ empreinte() : String',
    ], 880, 400, 280)

    coffre = d.classe('CoffreAgence', [
        '- agenceCode : String',
        '- solde : Entier',
        '- seuilAlerte : Entier',
    ], [
        '+ peutServir(m) : Booleen',
        '+ sousLeSeuil() : Booleen',
    ], 880, 90, 260)

    mouvement = d.classe('MouvementCoffre', [
        '- id : UUID',
        '- sens : SensMouvement',
        '- motif : String',
        '- montant : Entier',
    ], [], 1280, 90, 250)

    appro = d.classe('DemandeApprovisionnement', [
        '- id : UUID',
        '- agenceCode : String',
        '- montantDemande : Entier',
        '- statut : StatutDemande',
        '- sourceAgence : String',
    ], [
        '+ traiter(decision)',
    ], 1660, 90, 280)

    caisse = d.classe('SessionCaisse', [
        '- id : UUID',
        '- ouvertePar : UUID',
        '- fondCaisse : Entier',
        '- soldeTheorique : Entier',
        '- soldeReel : Entier',
        '- statut : StatutSession',
    ], [
        '+ ecart() : Entier',
        '+ arreter(soldeReel)',
    ], 1280, 400, 260)

    credit = d.classe('Credit', [
        '- id : UUID',
        '- reference : String',
        '- capital : Entier',
        '- taux : Reel',
        '- dureeMois : Entier',
        '- statut : StatutCredit',
        '- scoreIa : Reel',
    ], [
        '+ mensualite() : Entier',
        '+ resteDu() : Entier',
    ], 480, 830, 260)

    echeance = d.classe('EcheanceCredit', [
        '- numero : Entier',
        '- dateEcheance : Date',
        '- capitalDu : Entier',
        '- interetDu : Entier',
        '- payeLe : Date',
    ], [
        '+ estEnRetard() : Booleen',
    ], 880, 830, 260)

    vote = d.classe('VoteComite', [
        '- id : UUID',
        '- sens : SensVote',
        '- motif : String',
        '- voteLe : Date',
    ], [], 480, 1160, 260)

    notification = d.classe('Notification', [
        '- id : UUID',
        '- titre : String',
        '- message : String',
        '- type : TypeNotification',
        '- lien : String',
        '- cibleId : UUID',
        '- lu : Booleen',
    ], [
        '+ marquerLue()',
    ], 1660, 400, 260)

    jeton = d.classe('JetonPush', [
        '- jeton : String',
        '- plateforme : String',
    ], [], 1660, 700, 260)

    queue = d.classe('OperationSync', [
        '- id : UUID',
        '- agenceCode : String',
        '- typeOperation : String',
        '- charge : Json',
        '- statut : StatutSync',
        '- tentatives : Entier',
    ], [
        '+ estConfirmee() : Booleen',
    ], 1280, 830, 260)

    audit = d.classe('EntreeAudit', [
        '- id : UUID',
        '- action : String',
        '- schemaCible : String',
        '- details : Json',
        '- ip : String',
    ], [], 1280, 1160, 260)

    # ── Relations ──────────────────────────────────────────────────────────
    d.assoc_classe(utilisateur, agence, 'rattache a', '0..*', '1')
    d.composition(compte, societaire, 'detient', '0..*')
    d.composition(document, compte, 'justifie', '0..*')
    d.composition(transaction, compte, 'mouvemente', '0..*')
    d.assoc_classe(transaction, compte, 'destination', '0..*', '0..1')
    d.composition(mouvement, coffre, 'retrace', '0..*')
    d.assoc_classe(mouvement, transaction, 'origine', '0..1', '0..1')
    d.composition(coffre, agence, 'detient', '1')
    d.assoc_classe(appro, coffre, 'alimente', '0..*', '1')
    d.assoc_classe(transaction, caisse, 'rattachee a', '0..*', '0..1')
    d.assoc_classe(caisse, personnel, 'tenue par', '0..*', '1')
    d.composition(credit, societaire, 'souscrit', '0..*')
    d.composition(echeance, credit, 'echelonne', '1..*')
    d.composition(vote, credit, 'statue sur', '0..*')
    d.assoc_classe(vote, personnel, 'emis par', '0..*', '1')
    d.composition(notification, utilisateur, 'adressee a', '0..*')
    d.composition(jeton, utilisateur, 'appareil de', '0..*')
    d.dependance(transaction, queue, '&laquo;publie&raquo;')
    d.dependance(transaction, audit, '&laquo;journalise&raquo;')

    return d.ecrire(dossier, '24-CLS01-classes-noyau.drawio')


def cls02_epargne(dossier):
    d = Diagramme('CLS02 - Modele epargne collective', largeur=2000, hauteur=1400)
    d.titre("CLS02 - Diagramme de classes : épargne, tontine et solidarité")

    societaire = d.classe('Societaire', [
        '- id : UUID',
        '- numeroSocietaire : String',
    ], [], 80, 620, 230)

    compte = d.classe('CompteBancaire', [
        '- id : UUID',
        '- numeroCompte : String',
        '- type : CodeProduit',
        '- solde : Entier',
    ], [
        '+ estCompteCheque() : Booleen',
    ], 80, 260, 230)

    plan = d.classe('PlanEpargne', [
        '- id : UUID',
        '- type : TypeEpargne',
        '- solde : Entier',
        '- montantObjectif : Entier',
        '- tauxRendement : Reel',
        '- dureeMois : Entier',
        '- dateEcheance : Date',
    ], [
        '+ interetsCourus() : Entier',
        '+ estEchu() : Booleen',
    ], 430, 90, 260)

    tontine = d.classe('Tontine', [
        '- id : UUID',
        '- nom : String',
        '- miseParTour : Entier',
        '- frequence : Frequence',
        '- nombreMembres : Entier',
        '- tourActuel : Entier',
        '- statut : StatutTontine',
        '- invitationsJusqua : Date',
        '- echeanceTour : Date',
        '- tauxPenalite : Entier',
        '- tauxPartMembres : Entier',
        '- tauxPartAgence : Entier',
    ], [
        '+ cagnotte() : Entier',
        '+ demarrer()',
        '+ cloturerTour()',
        '+ beneficiaireDuTour() : MembreTontine',
    ], 430, 480, 280)

    membre = d.classe('MembreTontine', [
        '- id : UUID',
        '- ordreReception : Entier',
        '- aRecu : Booleen',
        '- statutInvitation : StatutInvitation',
        '- inviteLe : Date',
        '- reponduLe : Date',
    ], [
        '+ repondre(reponse)',
        '+ aCotise(tour) : Booleen',
    ], 850, 480, 270)

    cotisation = d.classe('CotisationTontine', [
        '- id : UUID',
        '- numeroTour : Entier',
        '- montant : Entier',
        '- statut : StatutCotisation',
        '- compteDebiteId : UUID',
        '- referenceDebit : String',
        '- payeLe : Date',
    ], [
        '+ estAlHeure() : Booleen',
    ], 1250, 260, 270)

    penalite = d.classe('PenaliteTontine', [
        '- id : UUID',
        '- numeroTour : Entier',
        '- montant : Entier',
        '- partMembres : Entier',
        '- partAgence : Entier',
        '- preleveLe : Date',
        '- repartieLe : Date',
    ], [
        '+ estRecouvree() : Booleen',
        '+ repartir()',
    ], 1250, 620, 270)

    message = d.classe('MessageTontine', [
        '- id : UUID',
        '- auteurId : UUID',
        '- systeme : Booleen',
        '- texte : String',
        '- createdAt : Date',
    ], [], 850, 900, 270)

    parts = d.classe('SouscriptionParts', [
        '- id : UUID',
        '- nombreParts : Entier',
        '- valeurUnitaire : Entier',
        '- montantTotal : Entier',
    ], [
        '+ ouvreQualiteMembre() : Booleen',
    ], 430, 900, 260)

    dividende = d.classe('Dividende', [
        '- exercice : Entier',
        '- montant : Entier',
        '- verseLe : Date',
    ], [], 80, 900, 230)

    fonds = d.classe('ContributionFonds', [
        '- id : UUID',
        '- montant : Entier',
        '- verseeLe : Date',
    ], [], 430, 1180, 260)

    demande = d.classe('DemandeFonds', [
        '- id : UUID',
        '- motif : String',
        '- montantDemande : Entier',
        '- montantAccorde : Entier',
        '- statut : StatutDemande',
    ], [
        '+ traiter(decision)',
    ], 850, 1180, 270)

    collecte = d.classe('PlanCollecte', [
        '- id : UUID',
        '- montantJournalier : Entier',
        '- frequence : Frequence',
        '- actif : Booleen',
    ], [], 1250, 900, 260)

    versement = d.classe('Collecte', [
        '- id : UUID',
        '- dateCollecte : Date',
        '- montant : Entier',
        '- statut : StatutCollecte',
    ], [
        '+ valider()',
    ], 1250, 1180, 260)

    coffre = d.classe('CoffreAgence', [
        '- agenceCode : String',
        '- solde : Entier',
    ], [], 1650, 620, 230)

    # ── Relations ──────────────────────────────────────────────────────────
    d.composition(compte, societaire, 'detient', '1..*')
    d.composition(plan, societaire, 'souscrit', '0..*')
    d.assoc_classe(plan, compte, 'alimente par', '1', '1')
    d.assoc_classe(tontine, societaire, 'creee par', '0..*', '1')
    d.composition(membre, tontine, 'reunit', '2..*')
    d.assoc_classe(membre, societaire, 'est', '0..*', '1')
    d.composition(cotisation, tontine, 'perçoit', '0..*')
    d.assoc_classe(cotisation, membre, 'versee par', '0..*', '1')
    d.assoc_classe(cotisation, compte, 'debite', '0..*', '1')
    d.composition(penalite, tontine, 'sanctionne', '0..*')
    d.assoc_classe(penalite, membre, 'supportee par', '0..*', '1')
    d.dependance(penalite, coffre, '&laquo;verse la part agence&raquo;')
    d.composition(message, tontine, 'echange dans', '0..*')
    d.composition(parts, societaire, 'souscrit', '0..*')
    d.composition(dividende, parts, 'remunere', '0..*')
    d.composition(fonds, societaire, 'contribue', '0..*')
    d.composition(demande, societaire, 'sollicite', '0..*')
    d.composition(collecte, societaire, 'concerne', '0..*')
    d.composition(versement, collecte, 'execute', '0..*')

    return d.ecrire(dossier, '25-CLS02-classes-epargne.drawio')


TOUS = [cls01_noyau, cls02_epargne]
