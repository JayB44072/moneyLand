import {
  appelApi, appelFichierNatif, definirJeton, definirJetonRafraichissement,
  effacerJeton, nouvelleCleIdempotence, type Resultat,
} from './client';
import { empiler } from './fileAttente';
import { stockerProfil, effacerProfil } from './session';

/**
 * Exécute une écriture d'argent, avec repli sur la file d'attente hors-ligne.
 *
 * La clé d'idempotence est générée UNE fois puis réutilisée : par l'appel
 * direct, puis par toutes les reprises de la file. C'est ce qui garantit qu'un
 * dépôt dont la réponse s'est perdue ne sera jamais crédité deux fois.
 */
async function ecritureAvecReprise<T>(
  chemin: string,
  body: Record<string, unknown>,
  libelle: string,
): Promise<Resultat<T>> {
  const cleIdempotence = nouvelleCleIdempotence();

  const res = await appelApi<T>(chemin, { method: 'POST', body, cleIdempotence });

  if (!res.succes && res.horsLigne) {
    await empiler({ chemin, method: 'POST', body, libelle, cleIdempotence });
  }
  return res;
}

function fcfa(montant: number): string {
  return `${montant.toLocaleString('fr-FR')} FCFA`;
}

/**
 * Endpoints de l'API MyMOFI.
 *
 * Les lectures échouent proprement hors ligne — l'appelant se rabat sur le
 * cache local. Les écritures sensibles (dépôt, retrait, collecte) sont
 * empilées dans la file d'attente et rejouées au retour du réseau.
 */

// ─── Authentification ────────────────────────────────────────────────────────

export interface UtilisateurApi {
  id: string;
  telephone: string;
  email: string | null;
  nomComplet: string;
  prenom: string;
  nom: string;
  role: string;
  agenceCode: string;
  /** Identifiant attribué par MyMOFI à l'inscription. */
  numeroSocietaire?: string | null;
  /** Numéro d'Identifiant Unique délivré par l'administration fiscale. */
  niu?: string | null;
  /** Date de naissance normalisée par le serveur au format AAAA-MM-JJ. */
  dateNaissance?: string | null;
  /** Parts sociales acquises, en FCFA. */
  partsSociales?: number;
  /** Calculée par le serveur à partir des parts sociales. */
  qualite?: 'usager' | 'membre';
  createdAt?: string;

  /** Faux quand l'agence a désactivé le compte du sociétaire. */
  actif?: boolean;
  /**
   * Restriction posée par l'agence : le sociétaire consulte, mais n'opère
   * plus. Le serveur refuse déjà toute écriture ; l'application s'en sert
   * pour geler les boutons au lieu de laisser saisir une opération entière
   * avant de la refuser.
   */
  enLectureSeule?: boolean;
  motifRestriction?: string | null;
}

interface ReponseConnexion {
  token: string;
  /** Échangé contre un nouveau jeton d'accès à l'expiration de celui-ci. */
  jetonRafraichissement: string;
  utilisateur: UtilisateurApi;
  expireLe: string;
}

export const authApi = {
  /** Connexion client : code PIN uniquement, pas de mot de passe. */
  async connexionClient(telephone: string, codePin: string): Promise<Resultat<UtilisateurApi>> {
    const res = await appelApi<ReponseConnexion>('/auth/connexion-client', {
      method: 'POST',
      body: { telephone, codePin },
      sansAuth: true,
    });
    if (!res.succes) return res;

    await definirJeton(res.donnees.token);
    await definirJetonRafraichissement(res.donnees.jetonRafraichissement);
    await stockerProfil(res.donnees.utilisateur);
    return { succes: true, donnees: res.donnees.utilisateur };
  },

  /**
   * Inscription d'un nouveau client. L'email est facultatif : un client sans
   * adresse peut s'inscrire avec son seul numéro de téléphone. L'inscription
   * réussie connecte immédiatement.
   */
  async inscriptionClient(charge: {
    prenom: string;
    nom: string;
    telephone: string;
    email?: string;
    dateNaissance: string;
    codePin: string;
    agenceCode: string;
  }): Promise<Resultat<UtilisateurApi>> {
    const res = await appelApi<ReponseConnexion>('/auth/inscription-client', {
      method: 'POST',
      body: charge,
      sansAuth: true,
    });
    if (!res.succes) return res;

    await definirJeton(res.donnees.token);
    await definirJetonRafraichissement(res.donnees.jetonRafraichissement);
    await stockerProfil(res.donnees.utilisateur);
    return { succes: true, donnees: res.donnees.utilisateur };
  },

  async definirPin(telephone: string, codePin: string): Promise<Resultat<{ message: string }>> {
    return appelApi('/auth/definir-pin', {
      method: 'POST',
      body: { telephone, codePin },
      sansAuth: true,
    });
  },

  /**
   * Revérifie le code secret du sociétaire connecté, sans ouvrir de nouvelle
   * session. À appeler avant toute action sensible — consultation d'un solde,
   * virement, cotisation — pour qu'un téléphone laissé déverrouillé ne suffise
   * pas à engager de l'argent.
   */
  async verifierCodePin(codePin: string): Promise<Resultat<{ valide: boolean }>> {
    return appelApi('/auth/verifier-mot-de-passe', {
      method: 'POST',
      body: { codePin },
    });
  },

  async changerPin(ancienPin: string, nouveauPin: string): Promise<Resultat<{ message: string }>> {
    return appelApi('/auth/changer-pin', { method: 'POST', body: { ancienPin, nouveauPin } });
  },

  async moi(): Promise<Resultat<UtilisateurApi>> {
    return appelApi('/auth/moi');
  },

  async deconnexion(): Promise<void> {
    await appelApi('/auth/deconnexion', { method: 'POST' });
    await effacerJeton();
    await effacerProfil();
  },

  /**
   * Dépose la photo de profil sur le serveur — sans cet envoi, le fichier
   * reste local au téléphone et personne d'autre (desktop, autre appareil)
   * ne peut jamais la voir.
   */
  async deposerPhotoProfil(uri: string): Promise<Resultat<{ photoProfil: string }>> {
    return appelFichierNatif('/auth/moi/photo', uri, {});
  },
};

// ─── Comptes ─────────────────────────────────────────────────────────────────

export interface CompteApi {
  id: string;
  clientId: string;
  numeroCompte: string;
  type: string;
  solde: number;
  statut: string;
  agenceCode: string;
  createdAt: string;
  montantAPayer?: number;
  paiementAvant?: string | null;
  motifRefus?: string | null;
}

export interface ClientApi {
  id: string;
  numeroSocietaire: string;
  prenom: string;
  nom: string;
  telephone: string;
  email: string | null;
  agenceRattachement: string;
  verifieIa: boolean;
}

export const comptesApi = {
  async mesComptes(clientId: string): Promise<Resultat<CompteApi[]>> {
    return appelApi(`/comptes?clientId=${clientId}`);
  },

  /**
   * Demande d'ouverture d'un compte. Le dossier part au guichet de l'agence :
   * la guichetière vérifie les pièces, puis le chef d'agence valide. Le client
   * est notifié à chaque étape.
   */
  async demanderOuverture(charge: {
    prenom: string;
    nom: string;
    telephone: string;
    email?: string;
    lieuNaissance?: string;
    profession?: string;
    adresse?: string;
    typeCompte: string;
    versementInitial: number;
    dateNaissance?: string;
    /**
     * Numéro d'Identifiant Unique délivré par l'administration fiscale. Saisi
     * par le sociétaire lors de la collecte — jamais généré par MyMOFI.
     */
    niu?: string;
    /**
     * Association et entreprise : une photo 4x4 et une CNI recto-verso sont
     * attendues par signataire. Le serveur crée les emplacements de pièces
     * correspondants.
     */
    nombreSignataires?: number;
    /** Adresse et coordonnées GPS transmises par LocalisationDoc. */
    localisation?: string;
  }): Promise<Resultat<{ client: ClientApi; compte: CompteApi }>> {
    return ecritureAvecReprise('/comptes/ouverture', charge,
      `Ouverture compte ${charge.typeCompte}`);
  },

  async detail(compteId: string): Promise<Resultat<{ compte: CompteApi; client: ClientApi }>> {
    return appelApi(`/comptes/${compteId}`);
  },

  /**
   * Téléverse une pièce scannée.
   *
   * Le fichier part en multipart : l'API JSON ne transporterait qu'un chemin
   * local au téléphone, que le guichet ne pourrait pas ouvrir. Le serveur
   * range le fichier et ne conserve en base que sa référence.
   */
  async televerserDocument(charge: {
    utilisateurId: string;
    compteId?: string;
    typeDocument: string;
    /** URI local renvoyé par la caméra (file://…). */
    uri: string;
  }): Promise<Resultat<{ id: string; cheminFichier: string }>> {
    const champs: Record<string, string> = {
      utilisateurId: charge.utilisateurId,
      typeDocument: charge.typeDocument,
    };
    if (charge.compteId) champs.compteId = charge.compteId;

    return appelFichierNatif('/comptes/documents/televersement', charge.uri, champs);
  },

  /**
   * Règlement des modalités d'adhésion, après approbation du dossier.
   *
   * Passe par la file d'attente hors-ligne comme toute écriture d'argent : un
   * paiement dont la réponse s'est perdue ne doit pas être encaissé deux fois.
   */
  async reglerAdhesion(compteId: string, reference: string): Promise<Resultat<CompteApi>> {
    return ecritureAvecReprise(`/comptes/${compteId}/paiement`, { reference },
      "Règlement des modalités d'adhésion");
  },

  /** Dépôt d'une pièce scannée depuis l'application. */
  async deposerDocument(charge: {
    clientId: string;
    compteId?: string;
    typeDocument: string;
    cheminFichier: string;
  }): Promise<Resultat<unknown>> {
    return appelApi('/comptes/documents', { method: 'POST', body: charge });
  },
};

// ─── Transactions ────────────────────────────────────────────────────────────

export interface TransactionApi {
  id: string;
  reference: string;
  compteId: string;
  compteDestinationId: string | null;
  type: string;
  canal: string;
  montant: number;
  frais: number;
  soldeAvant: number;
  soldeApres: number;
  statut: string;
  description: string | null;
  operateurMobile: string | null;
  telephoneMobile: string | null;
  referenceExterne: string | null;
  createdAt: string;
}

export const transactionsApi = {
  async historique(compteId?: string, limite = 50): Promise<Resultat<TransactionApi[]>> {
    const params = new URLSearchParams({ limite: String(limite) });
    if (compteId) params.set('compteId', compteId);
    return appelApi(`/transactions?${params}`);
  },

  /**
   * Une transaction seule, par son identifiant.
   *
   * L'historique est plafonné : rééditer le reçu d'une opération vieille de
   * six mois suppose de pouvoir la demander directement.
   */
  async detail(id: string): Promise<Resultat<TransactionApi>> {
    return appelApi(`/transactions/${id}`);
  },

  /**
   * Dépôt. Si le réseau manque, l'opération est mise en file : le client ne
   * perd pas sa saisie et l'argent sera crédité à la reconnexion, une seule
   * fois quelle que soit le nombre de reprises.
   */
  async depot(charge: {
    compteId: string;
    montant: number;
    description?: string;
    /** Renseignés pour un dépôt Mobile Money : ils sont conservés avec
     *  l'opération et restitués dans l'historique du client. */
    operateurMobile?: string;
    telephone?: string;
    referenceExterne?: string;
  }): Promise<Resultat<TransactionApi>> {
    return ecritureAvecReprise('/transactions/depot', charge, `Dépôt de ${fcfa(charge.montant)}`);
  },

  async retrait(charge: {
    compteId: string;
    montant: number;
    description?: string;
    operateurMobile?: string;
    telephone?: string;
    referenceExterne?: string;
  }): Promise<Resultat<TransactionApi>> {
    return ecritureAvecReprise('/transactions/retrait', charge, `Retrait de ${fcfa(charge.montant)}`);
  },

  async virement(charge: {
    compteSourceId: string;
    compteDestinationId: string;
    montant: number;
    description?: string;
  }): Promise<Resultat<TransactionApi>> {
    return ecritureAvecReprise('/transactions/virement', charge, `Virement de ${fcfa(charge.montant)}`);
  },
};

// ─── Crédits ─────────────────────────────────────────────────────────────────

export interface CreditApi {
  id: string;
  typeCredit: string;
  montant: number;
  tauxInteret: number;
  dureeMois: number;
  mensualite: number;
  totalARembourser: number;
  montantRembourse: number;
  statut: string;
  dateDebut: string;
  dateFin: string;
  compteDestinationId?: string;
}

export interface EcheanceApi {
  id: string;
  numero: number;
  dateEcheance: string;
  montantTotalDu: number;
  montantPaye: number;
  statut: string;
}

export const creditsApi = {
  async mesCredits(clientId: string): Promise<Resultat<CreditApi[]>> {
    return appelApi(`/credits?clientId=${clientId}`);
  },

  async echeancier(creditId: string): Promise<Resultat<EcheanceApi[]>> {
    return appelApi(`/credits/${creditId}/echeancier`);
  },

  async mesDemandes(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/credits/demandes?clientId=${clientId}`);
  },

  /** Simulation avant soumission — le client voit ce qu'il devra rembourser. */
  async simuler(
    typeCredit: string,
    montant: number,
    dureeMois: number,
  ): Promise<Resultat<{
    mensualite: number;
    totalARembourser: number;
    totalInterets: number;
    tauxInteret: number;
  }>> {
    const params = new URLSearchParams({
      typeCredit,
      montant: String(montant),
      dureeMois: String(dureeMois),
    });
    return appelApi(`/credits/simulation?${params}`);
  },

  async deposerDemande(charge: {
    clientId: string;
    typeCredit: string;
    montantDemande: number;
    dureeMois: number;
    objet?: string;
  }): Promise<Resultat<{ id: string; reference: string; statut: string }>> {
    return ecritureAvecReprise('/credits/demandes', charge, `Demande crédit ${charge.typeCredit}`);
  },

  async rembourserMensualite(
    creditId: string,
    charge: { echeanceId: string; montant: number },
  ): Promise<Resultat<EcheanceApi>> {
    return ecritureAvecReprise(
      `/credits/${creditId}/remboursements`,
      charge,
      'Remboursement mensualité',
    );
  },
};

// ─── Membres ─────────────────────────────────────────────────

export interface MembreApi {
  id: string;
  numeroSocietaire: string;
  prenom: string;
  nom: string;
  telephone: string;
  agenceRattachement: string;
  /** Compte actif du membre trouvé — absent s'il n'en a aucun. */
  compteActifId?: string | null;
}

export const membresApi = {
  async rechercherParTelephone(telephone: string): Promise<Resultat<MembreApi | null>> {
    return appelApi(`/comptes/membres/recherche?telephone=${encodeURIComponent(telephone)}`);
  },
};

// ─── Cotisations ─────────────────────────────────────────────────────────────

/** Membre d'une tontine, tel que le serveur le restitue. */
export interface MembreTontineApi {
  id: string;
  tontineId: string;
  clientId: string;
  ordreReception: number | null;
  aRecu: boolean;
  statutInvitation: 'en_attente' | 'accepte' | 'refuse';
  inviteLe: string;
  reponduLe: string | null;
  /** Nom complet, ajouté par le serveur pour les seuls membres du groupe. */
  nom?: string;
}

export interface CotisationTontineApi {
  id: string;
  membreId: string;
  numeroTour: number;
  montant: string | number;
  statut: 'paye' | 'en_attente' | 'retard';
  compteDebiteId: string | null;
  referenceDebit: string | null;
  payeLe: string | null;
}

export interface PenaliteTontineApi {
  id: string;
  membreId: string;
  numeroTour: number;
  montant: string | number;
  partMembres: string | number;
  partAgence: string | number;
  repartieLe: string | null;
}

export interface TontineApi {
  id: string;
  nom: string;
  createurId: string;
  miseParTour: string | number;
  frequence: 'hebdo' | 'mensuel';
  nombreMembres: number;
  tourActuel: number;
  statut: 'en_attente' | 'active' | 'terminee' | 'annulee';
  agenceCode: string;
  /** Fin du délai laissé aux invités pour se prononcer. */
  invitationsJusqua: string | null;
  /** Date à laquelle la cagnotte du tour revient au bénéficiaire. */
  echeanceTour: string | null;
  tauxPenalite: number;
  tauxPartMembres: number;
  tauxPartAgence: number;
  createdAt: string;
  membres: MembreTontineApi[];
  cotisations?: CotisationTontineApi[];
  penalites?: PenaliteTontineApi[];
}

/** Invitation en attente : le membre, accompagné de la tontine et de ses clauses. */
export interface InvitationTontineApi extends MembreTontineApi {
  tontine: TontineApi;
}

export const cotisationsApi = {
  async mesEpargnes(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/cotisations/epargnes?clientId=${clientId}`);
  },

  async mesParts(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/cotisations/parts?clientId=${clientId}`);
  },

  async situationParts(clientId: string): Promise<Resultat<{
    totalParts: number;
    totalVerse: number;
    resteAVerser: number;
    membreComplet: boolean;
    message: string;
  }>> {
    return appelApi(`/cotisations/parts/situation/${clientId}`);
  },

  async mesTontines(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/cotisations/tontines?clientId=${clientId}`);
  },

  async mesDemandesFonds(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/cotisations/fonds/demandes?clientId=${clientId}`);
  },

  /** Tournée du jour d'un agent de collecte. */
  async maTournee(): Promise<Resultat<unknown[]>> {
    return appelApi('/cotisations/plans-collecte');
  },

  /**
   * Collecte saisie sur le terrain, souvent sans réseau.
   *
   * C'est le cas d'usage où l'idempotence compte le plus : un agent de
   * collecte passe sa journée hors couverture, et toutes ses saisies partent
   * d'un coup au retour en agence.
   */
  async enregistrerCollecte(charge: {
    planId: string;
    montant: number;
    dateCollecte: string;
  }): Promise<Resultat<unknown>> {
    return ecritureAvecReprise(
      '/cotisations/collectes',
      charge,
      `Collecte de ${fcfa(charge.montant)}`,
    );
  },

  // ── Épargnes ──
  async creerPlanEpargne(charge: {
    clientId: string;
    compteId: string;
    type: 'classique' | 'a_terme';
    montantObjectif?: number;
    dureeMois?: number;
  }): Promise<Resultat<unknown>> {
    return appelApi('/cotisations/epargnes', { method: 'POST', body: charge });
  },

  async operationEpargne(planId: string, charge: {
    type: 'depot' | 'retrait';
    montant: number;
  }): Promise<Resultat<unknown>> {
    return ecritureAvecReprise(
      `/cotisations/epargnes/${planId}/operations`,
      charge,
      `${charge.type === 'depot' ? 'Dépôt' : 'Retrait'} épargne de ${fcfa(charge.montant)}`,
    );
  },

  // ── Parts sociales ──
  async souscrireParts(charge: {
    clientId: string;
    nombreParts: number;
    compteId?: string;
  }): Promise<Resultat<unknown>> {
    return ecritureAvecReprise(
      '/cotisations/parts',
      charge,
      `Souscription de ${charge.nombreParts} part(s)`,
    );
  },

  async mesDividendes(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/cotisations/parts/dividendes?clientId=${clientId}`);
  },

  // ── Fonds de solidarité ──
  async contribuerFonds(charge: {
    clientId: string;
    compteId: string;
    montant: number;
  }): Promise<Resultat<unknown>> {
    return ecritureAvecReprise(
      '/cotisations/fonds/contributions',
      charge,
      `Contribution au fonds de ${fcfa(charge.montant)}`,
    );
  },

  async mesContributionsFonds(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/cotisations/fonds/contributions?clientId=${clientId}`);
  },

  async situationFonds(clientId: string): Promise<Resultat<unknown>> {
    return appelApi(`/cotisations/fonds/situation?clientId=${clientId}`);
  },

  async demanderFonds(charge: {
    clientId: string;
    motif: string;
    montantDemande: number;
  }): Promise<Resultat<unknown>> {
    return appelApi('/cotisations/fonds/demandes', { method: 'POST', body: charge });
  },

  // ── Tontines ──
  async mesTontinesDetaillees(clientId: string): Promise<Resultat<TontineApi[]>> {
    return appelApi(`/cotisations/tontines?clientId=${clientId}`);
  },

  async creerTontine(charge: {
    nom: string;
    createurId: string;
    miseParTour: number;
    frequence: 'hebdo' | 'mensuel';
    membres: { clientId: string }[];
  }): Promise<Resultat<unknown>> {
    return appelApi('/cotisations/tontines', {
      method: 'POST',
      body: { ...charge, membresIds: charge.membres.map(m => m.clientId) },
    });
  },

  async detailTontine(id: string): Promise<Resultat<TontineApi>> {
    return appelApi(`/cotisations/tontines/${id}`);
  },

  /** Invitations que le sociétaire doit accepter ou refuser. */
  async mesInvitationsTontine(): Promise<Resultat<InvitationTontineApi[]>> {
    return appelApi('/cotisations/tontines/invitations');
  },

  /** Accepte ou refuse une invitation. Seul l'invité peut répondre pour lui-même. */
  async repondreInvitationTontine(
    id: string,
    reponse: 'accepte' | 'refuse',
  ): Promise<Resultat<unknown>> {
    return appelApi(`/cotisations/tontines/${id}/reponse`, {
      method: 'POST',
      body: { reponse },
    });
  },

  /**
   * Cotise au tour en cours depuis le compte choisi.
   *
   * Le serveur débite lui-même le compte avant d'enregistrer la cotisation :
   * l'application n'a pas à orchestrer les deux, ce qui écarte le cas où le
   * débit passe mais l'enregistrement échoue.
   */
  async cotiserTontine(id: string, compteId: string, description: string): Promise<Resultat<unknown>> {
    return ecritureAvecReprise(
      `/cotisations/tontines/${id}/cotisations`,
      { compteId },
      description,
    );
  },

  /** Fil de discussion du groupe, messages du système compris. */
  async messagesTontine(id: string): Promise<Resultat<FilTontineApi>> {
    return appelApi(`/cotisations/tontines/${id}/messages`);
  },

  /**
   * Poste un message dans le fil.
   *
   * Volontairement hors de la file d'attente hors ligne : un message rejoué
   * une heure plus tard, après que la discussion a avancé, arriverait à
   * contretemps. Mieux vaut échouer tout de suite et laisser le membre
   * décider de le renvoyer.
   */
  async envoyerMessageTontine(id: string, texte: string): Promise<Resultat<MessageTontineApi>> {
    return appelApi(`/cotisations/tontines/${id}/messages`, {
      method: 'POST',
      body: { texte },
    });
  },
};

/** Message du fil d'une tontine. */
export interface MessageTontineApi {
  id: string;
  tontineId: string;
  auteurId: string | null;
  /** Trace posée par le système : démarrage, cotisation, clôture d'un tour. */
  systeme: boolean;
  texte: string;
  createdAt: string;
  /** Joint par le serveur ; nul pour un message du système. */
  auteurNom: string | null;
  estMoi: boolean;
}

export interface FilTontineApi {
  /** Faux tant que l'invitation n'est pas acceptée : on lit, on n'écrit pas. */
  peutEcrire: boolean;
  messages: MessageTontineApi[];
}

// ─── Assurances ──────────────────────────────────────────────────────────────

export const assurancesApi = {
  async produits(): Promise<Resultat<unknown[]>> {
    return appelApi('/assurances/produits');
  },

  async mesSouscriptions(clientId: string): Promise<Resultat<unknown[]>> {
    return appelApi(`/assurances/souscriptions?clientId=${clientId}`);
  },

  async souscrire(charge: {
    type: string;
    montantCouverture: number;
    compteId: string;
    formule?: string;
    primeMensuelle?: number;
  }): Promise<Resultat<{ numeroPolice: string; dateDebut: string; dateFin: string }>> {
    return ecritureAvecReprise('/assurances/souscriptions', charge, `Souscription assurance ${charge.type}`);
  },

  async declarerSinistre(charge: {
    souscriptionId: string;
    dateSinistre: string;
    description: string;
    montantReclame: number;
  }): Promise<Resultat<unknown>> {
    return appelApi('/assurances/sinistres', { method: 'POST', body: charge });
  },
};

// ─── Notifications ───────────────────────────────────────────────────────────

export interface NotificationApi {
  id: string;
  titre: string;
  message: string;
  type: string;
  lu: boolean;
  cibleId: string | null;
  /**
   * Écran à ouvrir au clic, décidé par le service émetteur.
   *
   * Toujours un chemin interne à l'application — le serveur refuse toute
   * URL externe : une notification ne doit pas pouvoir emmener son
   * destinataire hors de MyMOFI.
   */
  lien: string | null;
  createdAt: string;
}

export const notificationsApi = {
  async liste(limite = 50): Promise<Resultat<{ notifications: NotificationApi[]; nonLues: number }>> {
    return appelApi(`/notifications?limite=${limite}`);
  },

  async marquerLue(id: string): Promise<Resultat<NotificationApi>> {
    return appelApi(`/notifications/${id}/lue`, { method: 'PATCH' });
  },

  async toutMarquerLu(): Promise<Resultat<{ fait: boolean }>> {
    return appelApi('/notifications/tout-lu', { method: 'PATCH' });
  },

  /** Enregistre le jeton Expo Push de cet appareil, à chaque démarrage. */
  async enregistrerJeton(jeton: string, plateforme: 'android' | 'ios'): Promise<Resultat<{ id: string }>> {
    return appelApi('/notifications/jeton', {
      method: 'POST',
      body: { jeton, plateforme },
    });
  },
};

// ─── Préférences ─────────────────────────────────────────────────────────────

export interface PreferencesApi {
  theme: 'clair' | 'sombre' | 'systeme';
  langue: 'fr' | 'en';
  notifPushActive: boolean;
  notifTransactions: boolean;
  notifOffres: boolean;
  notifRappels: boolean;
  notifMisesAJour: boolean;
  notifSecurite: boolean;
}

export const preferencesApi = {
  async lire(): Promise<Resultat<PreferencesApi>> {
    return appelApi('/preferences');
  },

  async modifier(champs: Partial<PreferencesApi>): Promise<Resultat<PreferencesApi>> {
    return appelApi('/preferences', { method: 'PATCH', body: champs });
  },
};

// ─── Configuration publique ──────────────────────────────────────────────────

export const configApi = {
  /** Seuils et taux affichés au client, lisibles avant connexion. */
  async publique(): Promise<Resultat<Array<{ cle: string; valeur: string; typeValeur: string }>>> {
    return appelApi('/config/publique', { sansAuth: true });
  },
};
