import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GroupeTontine, MembreTontine } from '../types';
import { enregistrerMouvementCompte } from './serviceComptes';
import { envoyerNotifLocale } from './serviceNotifications';

const CLE = '@ml_tontines';

export async function obtenirGroupes(): Promise<GroupeTontine[]> {
  const json = await AsyncStorage.getItem(CLE);
  return json ? JSON.parse(json) : [];
}

export function tourActuel(groupe: GroupeTontine) {
  return groupe.tours.find(t => !t.dateVersement);
}

export async function creerGroupe(params: {
  nom: string;
  montantCotisation: number;
  frequence: GroupeTontine['frequence'];
  membres: MembreTontine[]; // dans l'ordre de réception souhaité, "Vous" inclus
  compteId: string;
}): Promise<GroupeTontine> {
  const existants = await obtenirGroupes();
  if (existants.some(g => !g.termine)) {
    throw new Error('Vous avez déjà une tontine en cours. Terminez-la avant d\'en créer une nouvelle.');
  }
  if (params.membres.length < 2) throw new Error('Une tontine nécessite au moins 2 membres.');

  const groupe: GroupeTontine = {
    id: `tnt-${Date.now()}`,
    nom: params.nom,
    montantCotisation: params.montantCotisation,
    frequence: params.frequence,
    membres: params.membres,
    compteId: params.compteId,
    dateCreation: new Date().toISOString(),
    termine: false,
    tours: [{
      numero: 1,
      beneficiaireId: params.membres[0].id,
      membresPayes: [],
      dateDebut: new Date().toISOString(),
    }],
  };

  await AsyncStorage.setItem(CLE, JSON.stringify([...existants, groupe]));
  return groupe;
}

// Coche/décoche la cotisation d'un membre pour le tour en cours.
// Seul le membre "Vous" déclenche un vrai débit/crédit du compte Moneyland lié.
// Dès que tout le monde a payé, le tour se clôture automatiquement : le pot
// est versé au bénéficiaire (crédité réellement si c'est "Vous"), puis le
// tour suivant démarre automatiquement — ou la tontine se termine si c'était
// le dernier bénéficiaire.
export async function togglerCotisation(params: { groupeId: string; membreId: string }): Promise<GroupeTontine> {
  const groupes = await obtenirGroupes();
  const groupe = groupes.find(g => g.id === params.groupeId);
  if (!groupe) throw new Error('Tontine introuvable');
  if (groupe.termine) throw new Error('Cette tontine est déjà terminée.');

  const tour = tourActuel(groupe);
  if (!tour) throw new Error('Aucun tour en cours');

  const membre = groupe.membres.find(m => m.id === params.membreId);
  if (!membre) throw new Error('Membre introuvable');

  const dejaPayee = tour.membresPayes.includes(membre.id);

  if (!dejaPayee) {
    if (membre.estMoi) {
      await enregistrerMouvementCompte({
        compteId: groupe.compteId,
        libelle: `Cotisation tontine ${groupe.nom} — Tour ${tour.numero}`,
        montant: groupe.montantCotisation,
        sens: 'sortant',
      });
    }
    tour.membresPayes.push(membre.id);
  } else {
    if (membre.estMoi) {
      await enregistrerMouvementCompte({
        compteId: groupe.compteId,
        libelle: `Annulation cotisation tontine ${groupe.nom} — Tour ${tour.numero}`,
        montant: groupe.montantCotisation,
        sens: 'entrant',
      });
    }
    tour.membresPayes = tour.membresPayes.filter(id => id !== membre.id);
  }

  // Clôture automatique du tour dès que tous les membres ont cotisé
  if (tour.membresPayes.length === groupe.membres.length) {
    await cloturerTour(groupe, tour);
  }

  await AsyncStorage.setItem(CLE, JSON.stringify(groupes));
  return groupe;
}

async function cloturerTour(groupe: GroupeTontine, tour: GroupeTontine['tours'][number]) {
  tour.dateVersement = new Date().toISOString();
  const pot = groupe.montantCotisation * groupe.membres.length;
  const beneficiaire = groupe.membres.find(m => m.id === tour.beneficiaireId)!;

  if (beneficiaire.estMoi) {
    await enregistrerMouvementCompte({
      compteId: groupe.compteId,
      libelle: `Pot tontine ${groupe.nom} reçu — Tour ${tour.numero}`,
      montant: pot,
      sens: 'entrant',
    });
  }

  await envoyerNotifLocale({
    titre: 'Tour de tontine terminé',
    message: beneficiaire.estMoi
      ? `Vous avez reçu le pot de ${pot.toLocaleString('fr-FR')} FCFA — ${groupe.nom}`
      : `${beneficiaire.nom} a reçu le pot de ${pot.toLocaleString('fr-FR')} FCFA — ${groupe.nom}`,
    canal: 'transactions',
  });

  const indexSuivant = tour.numero; // 0-based index du prochain bénéficiaire dans l'ordre des membres
  if (indexSuivant < groupe.membres.length) {
    groupe.tours.push({
      numero: tour.numero + 1,
      beneficiaireId: groupe.membres[indexSuivant].id,
      membresPayes: [],
      dateDebut: new Date().toISOString(),
    });
  } else {
    groupe.termine = true;
    await envoyerNotifLocale({
      titre: 'Tontine terminée 🎉',
      message: `Tous les membres de "${groupe.nom}" ont reçu leur pot. Le cycle est terminé.`,
      canal: 'transactions',
    });
  }
}

export async function supprimerGroupe(groupeId: string): Promise<void> {
  const groupes = await obtenirGroupes();
  await AsyncStorage.setItem(CLE, JSON.stringify(groupes.filter(g => g.id !== groupeId)));
}
