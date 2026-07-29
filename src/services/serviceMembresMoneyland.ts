// Base locale de membres Moneyland — simule une vraie recherche par numéro de téléphone.
// Dans une vraie app, ceci serait un appel API. Ici on cherche dans une liste en mémoire
// + le compte de l'utilisateur connecté stocké dans AsyncStorage.

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface MembreMoneylandTrouve {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  avatar?: string;
  numeroMembre: string;
}

// Annuaire local simulé (autres membres de la coopérative)
const ANNUAIRE_MOCK: MembreMoneylandTrouve[] = [
  { id: 'usr-002', prenom: 'Marie', nom: 'Ngoua', telephone: '655123456', numeroMembre: 'ML-2024-0015' },
  { id: 'usr-003', prenom: 'Paul', nom: 'Kamdem', telephone: '677987654', numeroMembre: 'ML-2024-0023' },
  { id: 'usr-004', prenom: 'Alice', nom: 'Tchoupo', telephone: '699001122', numeroMembre: 'ML-2024-0031' },
  { id: 'usr-005', prenom: 'Robert', nom: 'Fotso', telephone: '691557788', numeroMembre: 'ML-2024-0047' },
  { id: 'usr-006', prenom: 'Fatima', nom: 'Moussa', telephone: '670445566', numeroMembre: 'ML-2024-0058' },
  { id: 'usr-007', prenom: 'Christophe', nom: 'Ndi', telephone: '656889900', numeroMembre: 'ML-2024-0066' },
  { id: 'usr-008', prenom: 'Sylvie', nom: 'Biya', telephone: '693334455', numeroMembre: 'ML-2025-0004' },
  { id: 'usr-009', prenom: 'Emmanuel', nom: 'Nguele', telephone: '677112233', numeroMembre: 'ML-2025-0011' },
];

function normaliserTel(tel: string): string {
  // Supprime tout sauf les chiffres, retire le préfixe 237 ou +237
  return tel.replace(/\D/g, '').replace(/^237/, '').replace(/^0/, '');
}

export async function rechercherMembreMoneyland(
  telephone: string
): Promise<{ statut: 'trouve' | 'absent'; membre?: MembreMoneylandTrouve }> {
  // Délai simulé de recherche réseau
  await new Promise(r => setTimeout(r, 700));

  const saisi = normaliserTel(telephone);
  if (saisi.length < 9) return { statut: 'absent' };

  // Cherche d'abord dans l'annuaire mock
  const trouve = ANNUAIRE_MOCK.find(m => normaliserTel(m.telephone) === saisi);
  if (trouve) return { statut: 'trouve', membre: trouve };

  // Cherche ensuite dans le profil de l'utilisateur connecté
  try {
    const json = await AsyncStorage.getItem('@ml_utilisateur');
    if (json) {
      const utilisateur = JSON.parse(json);
      if (normaliserTel(utilisateur.telephone || '') === saisi) {
        return {
          statut: 'trouve',
          membre: {
            id: utilisateur.id,
            prenom: utilisateur.prenom,
            nom: utilisateur.nom,
            telephone: utilisateur.telephone,
            avatar: utilisateur.avatar,
            numeroMembre: utilisateur.numeroMembre,
          },
        };
      }
    }
  } catch {}

  return { statut: 'absent' };
}
