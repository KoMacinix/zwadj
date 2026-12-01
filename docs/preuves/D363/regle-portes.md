# D363 — règle des rouges, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 65 (`docs/preuves/D363/consigne.md`), § 3 ; la table d'ouverture ; `docs/preuves/D362/regle-portes.md` (reprise, § 2 à § 6, sauf ce qui est écrit ici) ; R-9 de D340 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT ; une erreur de requête de Testing Library n'en est pas une) ; S-338 et la réponse de Ko du rang 64, 1 c (tenir le poste éveillé).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre l'état d'avant, versés AVANT le premier commit de code

Aucun de ces tests n'est joué à l'écriture de ce document. Prédictions, par fichier :

| fichier | ce qu'il mesure | prédiction contre `28dc35d` |
|---|---|---|
| `venues/block-day.spec.ts` (neuf) | les helpers purs d'une DATE : quels blocages la touchent (l'enveloppe jusqu'à la fin du dernier créneau, minuit franchi), lequel la couvre en entier, lequel la dépasse, la charge utile de « Bloquer cette date » | rouge d'ABSENCE : les exports neufs de `block-time.ts` n'existent pas, chaque appel lève un `TypeError` (« is not a function ») — **un plantage, pas une morsure** ; la lecture le classe ainsi |
| `venues/calendar-day-blocks.test.tsx` (neuf) | l'application ENTIÈRE sur `/calendrier` : le geste (« Bloquer cette date », « Débloquer ») pour un employé, un Manager et la couche éteinte ; le blocage (la charge utile), la levée, le refus (409 et 403), le rechargement et le jour qui reste choisi ; le parcours « Nouvelle réservation » sans geste ; la table qui refuse d'écrire l'agenda | les cas qui ATTENDENT le geste rouges par **`AssertionError`** (aucun geste aujourd'hui, `elementAttendu` expire sur une assertion) ; les cas « absent du parcours » et « la table refuse » **VERTS** dès aujourd'hui (gardes posées, pas des rouges) |
| `e2e/specs/r65-blocage-calendrier.e2e.ts` (neuf) | un employé créé par l'API bloque puis débloque une date depuis le Calendrier, le Manager la voit bloquée dans le Calendrier et dans « Ma salle », un jour réservé refuse, aucune réponse 401 ni 403 | le premier test rouge par une assertion web-first expirée (« Bloquer cette date » n'existe pas) — une morsure lue (D323) ; la lecture du Manager de « Ma salle » seule serait verte (le volet existe) mais elle suit le geste, donc rouge avec lui |

- **Les tests existants de « Ma salle » (R-2)** : `blocks-section.test.tsx`, `a3-unexpected-responses.test.tsx`, les tests de l'assistant et du Calendrier sont **joués AVANT le code et APRÈS, sans une modification** ; **prédiction : verts les deux fois**. Un de ces tests modifié est un écart déclaré (R-2 le dit : « tests existants inchangés »).
- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, la sortie brute MASQUÉE, la lecture contre l'état d'avant, la classification de chaque échec. Elles entrent dans un commit **ANTÉRIEUR au premier commit de code** (D334, point 5), avec les tests joués.
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif).

## 2. Préparation, état machine, ce qu'on fait d'un rouge des portes

Repris de `docs/preuves/D362/regle-portes.md`, § 2 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : aucune porte, aucune campagne** (R-9 de D340) ; aucun fichier n'est édité pendant qu'une porte ou une campagne le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). L'intermittence d'amorçage (D355) dort ; si elle revient, sa trace est versée. **Le test instable de D362** (`staff-lock.test.tsx`, sous charge, avant comme après D362) n'est pas du lot : s'il rougit, un seul rejeu, dit comme tel.

**Tenir le poste éveillé** (Ko, S-338) : autorisé pendant les mesures longues, par une requête d'exécution **limitée à UN processus** de la session (`docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel), aucun réglage d'alimentation modifié, **arrêtée et VÉRIFIÉE arrêtée** à la fin, déclarée dans les pièces. Elle ne remplace pas le chargeur.

## 3. Les campagnes

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r65.py`** (et `--e2e`) : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée) ; empreinte du harnais en tête de chaque journal ; un harnais modifié en cours de campagne ⇒ campagne rejouée EN ENTIER ; assertion native seulement. Les cibles couvrent : chaque helper pur (l'enveloppe, la couverture de la journée entière, la dépassée, la charge utile), le crochet commun (la création, la levée, la lecture des refus, la garde de forme d'une liste), le panneau (le filtre des blocages du jour, le geste masqué par la table, la levée masquée, le geste absent d'un jour bloqué en entier, la confirmation étendue, l'attente du chargement avant d'offrir le geste), le rechargement et le jour qui reste choisi, le paramètre `blocking` (le parcours sans geste), le texte du Calendrier, les catalogues, le navigateur.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 28dc35d …`, rejouée telle quelle. **Prédiction** : une douzaine de campagnes (celles qui lisent `venue-calendar.tsx`, `blocks-section.tsx`, `calendar-page.tsx` ou les catalogues) ; une ancre périmée est déclarée (avant / après), le harnais ajouté à la table par son chemin complet AVANT son commit, et la campagne rejouée EN ENTIER. Les campagnes qui demandent `--int` ou `--e2e` sont jouées en mode complet, à part.
4. Les empreintes sha256 de TOUS les harnais avant et après : identiques sauf ceux que le lot modifie et `neutralize-r65.py`.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.
6. **Le contrôle d'invariance du harnais** (R-1 de la consigne) : aucun chemin d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, ni `apps/pro/src/staff/staff-access.ts`, entre `28dc35d` et l'arbre — une COMPARAISON, calibrée sur deux bras, rejouée à chaque campagne.

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) : typecheck, lint, test, build, test:int, test:e2e, **après la DERNIÈRE modification de code** ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS (jetons : `docs/preuves/D355/neutralisation/masquer-jetons.py` ; nom d'utilisateur : `docs/preuves/D360/masquage/masquer-utilisateur.py`). **Prédiction** : six portes à 0 à la première passe. **`test:int` ne mesure pas ce lot** (aucune ligne d'`apps/api`) ; la suite e2e liste **121 passés + 1 ignoré** avant le lot, plus les tests de la spec du lot.

**La suite existante, inchangée, mesure le reste** : « Ma salle » (`r37`, `r64`), le parcours « Nouvelle réservation » (`r49`) et le calendrier de l'assistant (`r30`) restent verts sans modification de leurs assertions.

## 5. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié. Aucune migration. La requête d'éveil, limitée à un processus.

## 6. Ce que ce lot n'écrit pas

La gestion des membres (L36-4e) ; L36-3c ; un mode lecture de la fiche de salle ; un motif, une plage horaire ou une période de plusieurs jours posés depuis le Calendrier ; le blocage ou la levée d'une date PASSÉE depuis le Calendrier ; un changement de l'effet de minuit (LA-11) ; une ligne d'`apps/api` ou d'un paquet partagé autre que les catalogues ; l'outil d'audit et le masqueur du nom d'utilisateur (la faisabilité est une pièce) ; la montée de Node.
