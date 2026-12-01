# D362 — règle des rouges, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 64 (`docs/preuves/D362/consigne.md`), § 2 et § 3 ; la table d'ouverture ; `docs/preuves/D361/regle-portes.md` (reprise, § 2, § 3, § 5 et § 6, sauf ce qui est écrit ici) ; R-9 de D340 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT ; une erreur de requête de Testing Library n'en est pas une) ; S-338 et la réponse de Ko du rang 64, 1 c (tenir le poste éveillé).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre l'état d'avant, versés AVANT le premier commit de code

Aucun de ces tests n'est joué à l'écriture de ce document. Prédictions, par fichier :

| fichier | ce qu'il mesure | prédiction contre `1f55363` |
|---|---|---|
| `staff/staff-access.test.ts` (neuf) | la table, `canUse`, ce que chaque rôle voit | **tombe à la COLLECTE** (importe `staff-access.ts`, absent) — rouge d'ABSENCE |
| `staff/staff-access-source-guard.test.ts` (neuf) | la table contre les contrôleurs et les clients d'API ; chaque route Pro sous `StaffScreen` | **tombe à la COLLECTE** (même module absent) — rouge d'ABSENCE |
| `staff/staff-capabilities-screens.test.tsx` (neuf) | l'employé ne voit ni « Ma salle », ni « Ajouter une salle », ni « Paramètres » ; l'adresse fermée montre un refus sans monter la page ; le Manager et la couche éteinte voient tout ; le verrou garde la saisie | les cas de l'EMPLOYÉ rouges par **`AssertionError`** (tout est rendu aujourd'hui) ; les cas Manager et couche éteinte **VERTS** dès aujourd'hui (gardes posées, pas des rouges) |
| `staff/staff-capabilities-actions.test.tsx` (neuf) | chaque geste d'écriture disparaît quand la table le refuse (`peut` remplacé) | rouges par **`AssertionError`** (les boutons restent aujourd'hui) |
| `staff/staff-capability-refusal.test.tsx` (neuf) | chaque endroit de LD-13 montre le refus et pas la panne | rouges par **`AssertionError`** |
| `staff/staff-layer-state.test.ts` (existant, étendu) | `lastRole` | rouges par **`AssertionError`** (clé absente) |
| `e2e/specs/r64-employe-capacites.e2e.ts` (neuf) | scénario d : l'employé, chaque écran, aucune réponse 403 ; le Manager voit tout | le test de l'employé rouge par une assertion web-first expirée (« Ma salle » présente alors qu'on l'attend absente) — une morsure lue (D323) ; le test du Manager **VERT** |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, la sortie brute MASQUÉE, la lecture contre l'état d'avant, la classification de chaque échec. Elles entrent dans un commit **ANTÉRIEUR au premier commit de code** (D334, point 5), avec les tests joués.
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif).

## 2. Préparation, état machine, ce qu'on fait d'un rouge des portes

Repris de `docs/preuves/D361/regle-portes.md`, § 2 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : aucune porte, aucune campagne** (R-9 de D340) ; aucun fichier n'est édité pendant qu'une porte ou une campagne le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). L'intermittence d'amorçage (D355) dort ; si elle revient, sa trace est versée.

**Tenir le poste éveillé** (Ko, 1 c) : autorisé pendant les mesures longues, par une requête d'exécution **limitée à UN processus** de la session (`docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel ou copié), aucun réglage d'alimentation modifié, **arrêtée et VÉRIFIÉE arrêtée** à la fin, déclarée dans les pièces. Elle ne remplace pas le chargeur.

## 3. Les campagnes

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r64.py`** (et `--e2e`) : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée) ; empreinte du harnais en tête de chaque journal ; un harnais modifié en cours de campagne ⇒ campagne rejouée EN ENTIER ; assertion native seulement. Les cibles couvrent : chaque ligne de la table (retirée, capacité changée), `canUse` (rôle nul, rôle employé), le rôle retenu sous le verrou, chaque entrée masquée (navigation, menu, panneau, portée), l'écran de refus (monté sans la page), chaque geste masqué, chaque endroit du refus (R-4), la garde de source, les catalogues, le navigateur.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 1f55363 …`, rejouée telle quelle. **Prédiction** : de l'ordre de 26 campagnes sur 77 (relevé avant le code) ; une ancre périmée est déclarée (avant / après), le harnais ajouté à la table par son chemin complet AVANT son commit, et la campagne rejouée EN ENTIER. Les campagnes qui demandent `--int` ou `--e2e` sont jouées en mode complet, à part.
4. Les empreintes sha256 de TOUS les harnais avant et après : identiques sauf ceux que le lot modifie et `neutralize-r64.py`.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) : typecheck, lint, test, build, test:int, test:e2e, **après la DERNIÈRE modification de code** ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS (jetons : `docs/preuves/D355/neutralisation/masquer-jetons.py` ; nom d'utilisateur : `docs/preuves/D360/masquage/masquer-utilisateur.py`). **Prédiction** : six portes à 0 à la première passe. **`test:int` ne mesure pas ce lot** (aucune ligne d'`apps/api`).

**La suite existante, inchangée, mesure la couche éteinte** (R-3) : les fichiers qui montent `AppProviders` et les specs e2e d'avant restent verts sans modification de leurs assertions.

## 5. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié (le NOM du secret compté). Aucune migration. La requête d'éveil, limitée à un processus.

## 6. Ce que ce lot n'écrit pas

La gestion des membres (lot e) ; L36-3c ; un mode lecture de l'assistant ; le déplacement des blocages de dates ; un changement de la table du serveur ; une ligne d'`apps/api` ou d'un paquet partagé autre que les catalogues ; la montée de Node.
