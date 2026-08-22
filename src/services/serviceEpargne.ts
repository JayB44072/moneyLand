import type { PlanEpargne } from '../types';
import { cotisationsApi, transactionsApi } from './api/endpoints';
import { clientIdCourant } from './api/session';
import { envoyerNotifLocale } from './serviceNotifications';

/**
 * Épargne — câblée sur le vrai backend (service Cotisations).
 *
 * Le plan et son solde vivent en base, pas sur le téléphone : un client qui
 * change d'appareil ou réinstalle l'application doit retrouver son épargne
 * intacte. Un dépôt/retrait épargne bouge aussi le compte bancaire lié — les
 * deux soldes doivent rester cohérents l'un avec l'autre.
 */

type TypeBackend = 'classique' | 'a_terme';

function versTypeBackend(type: PlanEpargne['type']): TypeBackend {
  return type === 'À Terme' ? 'a_terme' : 'classique';
}

function versTypeMobile(type: string): PlanEpargne['type'] {
  return type === 'a_terme' ? 'À Terme' : 'Classique';
}

interface OperationBrute {
  type: 'depot' | 'retrait';
  montant: number | string;
  soldeApres: number | string;
  createdAt: string;
}

interface PlanBrut {
  id: string;
  type: string;
  tauxInteret: number | string;
  montantObjectif: number | string | null;
  dateEcheance: string | null;
  createdAt: string;
  operations?: OperationBrute[];
}

function versPlanMobile(brut: PlanBrut, solde: number): PlanEpargne {
  return {
    id: brut.id,
    type: versTypeMobile(brut.type),
    solde,
    objectif: brut.montantObjectif != null ? Number(brut.montantObjectif) : undefined,
    tauxRendement: Number(brut.tauxInteret),
    dateDebut: brut.createdAt,
    dateEcheance: brut.dateEcheance ?? undefined,
    historique: (brut.operations ?? []).slice().reverse().map(op => ({
      mois: new Date(op.createdAt).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
      montant: Number(op.soldeApres),
    })),
  };
}

// ─── Lecture ──────────────────────────────────────────────────

export async function obtenirEpargnes(): Promise<PlanEpargne[]> {
  const clientId = await clientIdCourant();
  if (!clientId) return [];

  const res = await cotisationsApi.mesEpargnes(clientId);
  if (!res.succes) return [];

  const plans = res.donnees as PlanBrut[];
  return plans.map(p => {
    const dernier = p.operations?.[0];
    const solde = dernier ? Number(dernier.soldeApres) : 0;
    return versPlanMobile(p, solde);
  });
}

// ─── Création ─────────────────────────────────────────────────

export async function creerEpargne(
  type: PlanEpargne['type'],
  options?: { dureeMois?: number; objectif?: number; compteId?: string },
): Promise<PlanEpargne> {
  const clientId = await clientIdCourant();
  if (!clientId) throw new Error('Session expirée, reconnectez-vous.');
  if (!options?.compteId) throw new Error("Un compte doit être rattaché au plan d'épargne.");

  const existants = await obtenirEpargnes();
  if (existants.some(e => e.type === type)) {
    throw new Error(`Vous avez déjà un plan d'épargne ${type}.`);
  }

  const res = await cotisationsApi.creerPlanEpargne({
    clientId,
    compteId: options.compteId,
    type: versTypeBackend(type),
    montantObjectif: options?.objectif,
    dureeMois: type === 'À Terme' ? (options?.dureeMois && options.dureeMois > 0 ? options.dureeMois : 12) : undefined,
  });
  if (!res.succes) throw new Error(res.erreur);

  return versPlanMobile(res.donnees as PlanBrut, 0);
}

// ─── Dépôt ────────────────────────────────────────────────────

export async function effectuerDepotEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  // Le compte est débité d'abord. Une mise en file (horsLigne) n'est pas un
  // échec confirmé : le débit peut avoir lieu plus tard sans qu'on le sache
  // ici, donc on refuse l'enchaînement plutôt que de créditer l'épargne avant
  // que l'argent ait réellement quitté le compte.
  const debit = await transactionsApi.retrait({
    compteId: params.compteId,
    montant: params.montant,
    description: 'Dépôt vers épargne',
  });
  if (!debit.succes) {
    throw new Error(debit.horsLigne
      ? 'Pas de connexion : réessayez le dépôt quand le réseau sera revenu.'
      : debit.erreur);
  }

  const operation = await cotisationsApi.operationEpargne(params.epargneId, {
    type: 'depot',
    montant: params.montant,
  });
  if (!operation.succes) {
    if (operation.horsLigne) {
      throw new Error(
        'Pas de connexion : votre dépôt est en file d\'attente et partira au retour du réseau.',
      );
    }
    // Échec confirmé après un débit confirmé : restituer le compte plutôt
    // que de laisser l'argent bloqué entre les deux services.
    await transactionsApi.depot({
      compteId: params.compteId,
      montant: params.montant,
      description: 'Annulation — dépôt épargne échoué',
    });
    throw new Error(operation.erreur);
  }

  await envoyerNotifLocale({
    titre: 'Épargne alimentée',
    message: `+${params.montant.toLocaleString('fr-FR')} FCFA`,
    canal: 'transactions',
  });
  return { succes: true };
}

// ─── Retrait ──────────────────────────────────────────────────

export async function effectuerRetraitEpargne(params: {
  epargneId: string;
  montant: number;
  compteId: string;
}): Promise<{ succes: boolean }> {
  const operation = await cotisationsApi.operationEpargne(params.epargneId, {
    type: 'retrait',
    montant: params.montant,
  });
  if (!operation.succes) {
    throw new Error(operation.horsLigne
      ? 'Pas de connexion : réessayez le retrait quand le réseau sera revenu.'
      : operation.erreur);
  }

  const credit = await transactionsApi.depot({
    compteId: params.compteId,
    montant: params.montant,
    description: 'Retrait depuis épargne',
  });
  if (!credit.succes && !credit.horsLigne) throw new Error(credit.erreur);

  await envoyerNotifLocale({
    titre: 'Retrait épargne effectué',
    message: `-${params.montant.toLocaleString('fr-FR')} FCFA`,
    canal: 'transactions',
  });
  return { succes: true };
}
