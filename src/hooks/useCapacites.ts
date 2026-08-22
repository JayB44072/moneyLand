import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { obtenirComptes } from '../services/serviceComptes';
import type { Compte } from '../types';

/**
 * Ce que le sociétaire a le droit de faire, ici et maintenant.
 *
 * Trois situations gèlent les opérations, et elles se ressemblent assez pour
 * qu'on les traite au même endroit :
 *
 *  — aucun compte actif : il n'y a rien à débiter ni à créditer ;
 *  — compte désactivé par l'agence : l'accès est coupé ;
 *  — lecture seule : le sociétaire consulte, mais n'opère plus.
 *
 * Le serveur refuse déjà ces opérations. Le but n'est pas de le doubler mais
 * d'éviter le pire scénario côté client : laisser saisir un dépôt, un
 * destinataire, un montant, un code PIN, pour opposer un refus au bout. La
 * règle vit ici plutôt que recopiée dans chaque écran, faute de quoi elle
 * divergerait au premier oubli.
 */

export interface Capacites {
  /** Comptes du sociétaire, tous statuts confondus. */
  comptes: Compte[];
  /** Comptes réellement utilisables. */
  comptesActifs: Compte[];
  /** Vrai tant que les comptes n'ont pas été chargés. */
  chargement: boolean;

  /** Faux si aucune opération n'est possible, quelle qu'en soit la raison. */
  peutOperer: boolean;
  /** Vrai s'il existe un dossier en cours, mais aucun compte encore actif. */
  dossierEnCours: boolean;

  /**
   * Raison du gel, rédigée pour le sociétaire. Nulle quand il peut opérer.
   * Jamais de jargon : « votre dossier est en cours de vérification » plutôt
   * que « statut = en_attente ».
   */
  motifGel: { titre: string; message: string } | null;
}

export function useCapacites(): Capacites {
  const { utilisateur } = useAuth();
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [chargement, setChargement] = useState(true);

  useFocusEffect(useCallback(() => {
    let actif = true;
    setChargement(true);
    obtenirComptes()
      .then(cs => { if (actif) setComptes(cs); })
      .finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, []));

  const comptesActifs = comptes.filter(c => c.statut === 'actif');
  const dossierEnCours = comptesActifs.length === 0 && comptes.length > 0;

  let motifGel: Capacites['motifGel'] = null;

  // L'ordre compte : une restriction posée par l'agence prime sur l'absence
  // de compte, car elle demande une démarche différente.
  if (utilisateur && utilisateur.actif === false) {
    motifGel = {
      titre: 'Compte désactivé',
      message: "Votre compte a été désactivé par votre agence. "
        + 'Rapprochez-vous de votre agence pour le rétablir.',
    };
  } else if (utilisateur?.enLectureSeule) {
    motifGel = {
      titre: 'Opérations suspendues',
      message: utilisateur.motifRestriction
        ? `Votre agence a suspendu vos opérations. Motif : ${utilisateur.motifRestriction}`
        : 'Votre agence a suspendu vos opérations. Vous pouvez consulter vos '
          + 'comptes, mais aucune écriture n\'est possible pour le moment.',
    };
  } else if (comptesActifs.length === 0) {
    motifGel = dossierEnCours
      ? {
          titre: 'Dossier en cours',
          message: "Votre dossier d'ouverture est en cours de traitement. "
            + "Cette opération sera disponible dès l'activation de votre compte.",
        }
      : {
          titre: 'Aucun compte',
          message: 'Cette opération nécessite un compte actif. '
            + 'Ouvrez un compte pour commencer.',
        };
  }

  return {
    comptes,
    comptesActifs,
    chargement,
    peutOperer: motifGel === null,
    dossierEnCours,
    motifGel,
  };
}
