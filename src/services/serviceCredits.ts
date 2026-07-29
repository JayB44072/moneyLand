import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Credit, TypeCredit } from '../types';
import { enregistrerMouvementCompte, obtenirComptes } from './serviceComptes';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_credits';

export const TYPES_CREDITS: TypeCredit[] = [
  'Scolaire', 'Agropastoral', 'Commercial', 'Moto-taxi', 'Immobilier', 'Divers',
];

// Taux annuels par type — cohérents avec « à partir de 8%/an » affiché
export const TAUX_PAR_TYPE: Record<TypeCredit, number> = {
  'Scolaire':     8,
  'Immobilier':   9,
  'Agropastoral': 10,
  'Moto-taxi':    12,
  'Commercial':   15,
  'Divers':       18,
};

// Délai simulé avant approbation d'une demande (remplace les « 48h ouvrées »)
const DELAI_APPROBATION_MS = 0;

export function calculerMensualite(montant: number, tauxAnnuel: number, dureesMois: number): number {
  const tauxMensuel = tauxAnnuel / 100 / 12;
  return Math.round(montant * tauxMensuel / (1 - Math.pow(1 + tauxMensuel, -dureesMois)));
}

// Total dû = mensualité × durée (capital + intérêts)
export function totalDu(credit: Credit): number {
  return credit.mensualite * credit.dureesMois;
}

export async function obtenirCredits(): Promise<Credit[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

export async function demanderCredit(params: {
  type: TypeCredit;
  montant: number;
  dureesMois: number;
  motif: string;
  compteId?: string;
}): Promise<{ succes: boolean; reference: string }> {
  await new Promise(r => setTimeout(r, 1000));

  if (params.montant <= 0) throw new Error('Montant invalide');
  if (params.dureesMois < 1) throw new Error('La durée minimum est de 1 mois');

  const comptes = await obtenirComptes();
  if (comptes.length === 0) {
    throw new Error('Vous devez d\'abord ouvrir un compte pour recevoir le crédit.');
  }
  const compteDestination = params.compteId && comptes.some(c => c.id === params.compteId)
    ? params.compteId
    : comptes[0].id;

  const tauxAnnuel = TAUX_PAR_TYPE[params.type];
  const mensualite = calculerMensualite(params.montant, tauxAnnuel, params.dureesMois);

  const reference = `CRD-${Date.now()}`;
  const maintenant = new Date();
  const dateFin = new Date(maintenant);
  dateFin.setMonth(dateFin.getMonth() + params.dureesMois);

  const nouveau: Credit = {
    id: reference,
    type: params.type,
    montant: params.montant,
    montantRembourse: 0,
    tauxInteret: tauxAnnuel,
    dureesMois: params.dureesMois,
    dateDebut: maintenant.toISOString(),
    dateFin: dateFin.toISOString(),
    statut: 'en_attente',
    mensualite,
    compteDestination,
  };

  const existants = await obtenirCredits();
  await AsyncStorage.setItem(CLE, JSON.stringify([...existants, nouveau]));

  await ajouterNotifCredit(
    'Demande de crédit soumise',
    `Votre demande de crédit ${params.type} de ${params.montant.toLocaleString('fr-FR')} FCFA est en cours d'examen (réf. ${reference}).`,
    'document-text-outline', '#1565C0',
  );
  await envoyerNotifLocale({
    titre: 'Demande de crédit soumise',
    message: `Crédit ${params.type} — ${params.montant.toLocaleString('fr-FR')} FCFA en cours d'examen`,
    canal: 'general',
  });
  return { succes: true, reference };
}

// Approuve les demandes en attente depuis assez longtemps et verse
// le montant sur le premier compte. Appelée au chargement des écrans crédits.
export async function traiterCreditsEnAttente(): Promise<boolean> {
  const credits = await obtenirCredits();
  const comptes = await obtenirComptes();
  if (comptes.length === 0) return false;

  let modifie = false;
  for (const credit of credits) {
    if (credit.statut !== 'en_attente') continue;
    const age = Date.now() - new Date(credit.dateDebut).getTime();
    if (age < DELAI_APPROBATION_MS) continue;

    // Décaissement sur le compte de destination choisi (ou le premier compte)
    const compteCible = comptes.find(c => c.id === credit.compteDestination) ?? comptes[0];
    await enregistrerMouvementCompte({
      compteId: compteCible.id,
      libelle: `Décaissement crédit ${credit.type}`,
      montant: credit.montant,
      sens: 'entrant',
    });
    credit.statut = 'actif';
    modifie = true;

    await ajouterNotifCredit(
      'Crédit approuvé 🎉',
      `Votre crédit ${credit.type} de ${credit.montant.toLocaleString('fr-FR')} FCFA a été approuvé et versé sur votre compte ${compteCible.type}.`,
      'checkmark-circle-outline', '#1A6B2F',
    );
    await envoyerNotifLocale({
      titre: 'Crédit approuvé 🎉',
      message: `+${credit.montant.toLocaleString('fr-FR')} FCFA versés sur votre compte`,
      canal: 'transactions',
    });
  }

  if (modifie) await AsyncStorage.setItem(CLE, JSON.stringify(credits));
  return modifie;
}

// Rembourse une mensualité depuis le compte indiqué.
export async function rembourserMensualite(creditId: string, compteId: string): Promise<Credit> {
  const credits = await obtenirCredits();
  const credit = credits.find(c => c.id === creditId);
  if (!credit) throw new Error('Crédit introuvable');
  if (credit.statut !== 'actif' && credit.statut !== 'en_retard') {
    throw new Error('Ce crédit ne peut pas être remboursé actuellement.');
  }

  const restant = totalDu(credit) - credit.montantRembourse;
  const paiement = Math.min(credit.mensualite, restant);

  // Débit du compte — échoue si solde insuffisant
  await enregistrerMouvementCompte({
    compteId,
    libelle: `Remboursement crédit ${credit.type}`,
    montant: paiement,
    sens: 'sortant',
  });

  credit.montantRembourse += paiement;
  if (credit.montantRembourse >= totalDu(credit)) {
    credit.statut = 'rembourse';
    await ajouterNotifCredit(
      'Crédit soldé 🎉',
      `Félicitations ! Votre crédit ${credit.type} est entièrement remboursé.`,
      'trophy-outline', '#1A6B2F',
    );
  } else {
    await ajouterNotifCredit(
      'Mensualité payée',
      `${paiement.toLocaleString('fr-FR')} FCFA remboursés sur votre crédit ${credit.type}. Restant dû : ${(totalDu(credit) - credit.montantRembourse).toLocaleString('fr-FR')} FCFA.`,
      'card-outline', '#1565C0',
    );
  }
  await AsyncStorage.setItem(CLE, JSON.stringify(credits));

  await envoyerNotifLocale({
    titre: credit.statut === 'rembourse' ? 'Crédit soldé 🎉' : 'Mensualité payée',
    message: `-${paiement.toLocaleString('fr-FR')} FCFA — Crédit ${credit.type}`,
    canal: 'transactions',
  });
  return credit;
}

async function ajouterNotifCredit(titre: string, message: string, icone: string, couleur: string) {
  try {
    const json = await AsyncStorage.getItem('@ml_notifs');
    const notifs = json ? JSON.parse(json) : [];
    notifs.unshift({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      titre, message, icone, couleur,
      date: new Date().toISOString(),
      lu: false,
    });
    await AsyncStorage.setItem('@ml_notifs', JSON.stringify(notifs));
  } catch {}
}
