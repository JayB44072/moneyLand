import { membresApi } from './api/endpoints';
import { profilCourant } from './api/session';

export interface MembreMoneylandTrouve {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  avatar?: string;
  numeroSocietaire: string;
  compteActifId?: string | null;
}

function normaliserTel(tel: string): string {
  return tel.replace(/\D/g, '').replace(/^237/, '').replace(/^0/, '');
}

export async function rechercherMembreMoneyland(
  telephone: string,
): Promise<{ statut: 'trouve' | 'absent'; membre?: MembreMoneylandTrouve }> {
  const saisi = normaliserTel(telephone);
  if (saisi.length < 9) return { statut: 'absent' };

  // Vérifie d'abord si c'est le numéro du client connecté
  const profil = await profilCourant();
  if (profil && normaliserTel(profil.telephone) === saisi) {
    return {
      statut: 'trouve',
      membre: {
        id: profil.id,
        prenom: profil.nomComplet.split(' ')[0] ?? profil.nomComplet,
        nom: profil.nomComplet.split(' ').slice(1).join(' ') ?? '',
        telephone: profil.telephone,
        numeroSocietaire: '',
      },
    };
  }

  const res = await membresApi.rechercherParTelephone(telephone);
  if (!res.succes || !res.donnees) return { statut: 'absent' };

  return {
    statut: 'trouve',
    membre: {
      id: res.donnees.id,
      prenom: res.donnees.prenom,
      nom: res.donnees.nom,
      telephone: res.donnees.telephone,
      numeroSocietaire: res.donnees.numeroSocietaire,
      compteActifId: res.donnees.compteActifId,
    },
  };
}
