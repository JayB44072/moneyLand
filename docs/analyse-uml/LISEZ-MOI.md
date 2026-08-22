# Modélisation UML — MyMOFI / MoneyLand Finances

Conforme à **UML 2.5.1** (OMG `formal/2017-12-05`).

---

## Les 25 diagrammes

Un fichier par diagramme, dans `diagrammes/`. Ouvrir avec [draw.io](https://app.diagrams.net)
(ou l'extension VS Code « Draw.io Integration »).

Le rendu est **monochrome** — la spécification UML ne prescrit aucune couleur,
et un modèle doit rester lisible imprimé en noir et blanc.

### Cas d'utilisation (7)

| Fichier | Contenu |
|---|---|
| `01-UC00-global.drawio` | Vue d'ensemble : tous les acteurs, tous les cas, les API externes |
| `02-UC01-ouverture-compte.drawio` | Demande, vérification des pièces, validation, activation |
| `03-UC02-operations.drawio` | Dépôt, retrait, virement, gel pour liquidité insuffisante |
| `04-UC03-tresorerie.drawio` | Coffres d'agence, approvisionnement, reprise des opérations gelées |
| `05-UC04-credit.drawio` | Demande, instruction en comité, escalade, décaissement |
| `06-UC05-epargne-parts.drawio` | Plans d'épargne, parts sociales, collecte journalière |
| `07-UC06-tontine.drawio` | Invitation, démarrage, cotisation, clôture, pénalité |

### Séquence (6)

`08` ouverture de compte · `09` dépôt · `10` retrait gelé faute de liquidité ·
`11` virement · `12` tontine · `13` crédit.

### Activité (6)

`14` ouverture de compte · `15` dépôt · `16` retrait et gel · `17` cycle du
crédit · `18` déroulement d'une tontine · `19` reprise des opérations saisies
hors ligne.

### Communication (4)

`20` dépôt · `21` approvisionnement d'un coffre · `22` invitation à une
tontine · `23` diffusion d'une notification.

### Classes (2)

| Fichier | Contenu |
|---|---|
| `24-CLS01-classes-noyau.drawio` | Sociétaires, comptes, transactions, coffres, caisses, crédits, synchronisation |
| `25-CLS02-classes-epargne.drawio` | Épargne, tontine, parts sociales, fonds de solidarité, collectes |

Le modèle est scindé parce qu'un seul rectangle de trente classes n'est
lisible sur aucun support.

---

## PowerAMC

`powerAMC/MyMOFI-modele-complet.xmi` — **XMI 2.1**, importable par
*Fichier > Importer > Fichier XMI*.

Il contient l'intégralité du modèle :

| Élément | Nombre |
|---|---|
| Acteurs | 18 |
| Cas d'utilisation | 56 |
| Classes | 30 |
| Associations | 89 |
| Généralisations | 5 |
| Inclusions (`«include»`) | 32 |
| Extensions (`«extend»`) | 10 |
| Énumérations | 10 (49 valeurs) |
| Attributs et rôles | 347 |
| Opérations | 36 |

### Ce que le XMI ne transporte pas

**La mise en page des diagrammes comportementaux.** XMI normalise le *modèle*,
pas la disposition des diagrammes de séquence, d'activité et de communication.
PowerAMC les redessinera à sa manière, ou ne les reprendra pas.

C'est pourquoi les 25 fichiers `.drawio` restent la référence visuelle : ils
portent la disposition exacte. Le XMI porte la matière que PowerAMC sait
exploiter — dictionnaire de données, génération de script SQL, contrôle de
cohérence.

### Pourquoi pas un `.oom` ?

Le format natif de PowerAMC est propriétaire et non documenté. Un fichier
écrit à la main serait refusé par l'outil, ou pire, ouvert à moitié. XMI est
la voie d'échange que l'OMG normalise et que PowerAMC lit.

---

## Conventions de notation

- **Héritage** : trait plein, pointe triangulaire creuse, **sans étiquette**.
  La flèche dit déjà que l'enfant reçoit tout du parent ; l'annoter en toutes
  lettres n'ajoute rien et alourdit le tracé.
- **Aucun acteur abstrait** : chaque acteur du modèle correspond à une
  personne ou à un système qui existe réellement dans le réseau.
- `«include»` : le cas inclus est **toujours** exécuté par le cas incluant.
- `«extend»` : le cas d'extension ne s'exécute **que si** la garde entre
  crochets est vérifiée — par exemple `[montant > 500 000 FCFA]`.
- Les acteurs primaires sont à gauche de la frontière du système, les
  systèmes externes à droite.

---

## Régénérer

Les diagrammes sont produits par script, jamais dessinés à la main : une règle
métier qui change se répercute ainsi partout d'un seul coup.

```bash
python generer.py <dossier-de-sortie>
python modele_xmi.py <dossier-de-sortie>
```
