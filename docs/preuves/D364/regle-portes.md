# D364 — règle des rouges, des mesures, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 66 (`docs/preuves/D364/consigne.md`), § 3 ; la table d'ouverture ; `docs/preuves/D363/regle-portes.md` (reprise, § 2 à § 6, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT ; une erreur de requête de Testing Library n'en est pas une) ; S-338 et la réponse de Ko du rang 64, 1 c (tenir le poste éveillé).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

⛔ **Le poste est sur BATTERIE à l'écriture de ce document** (03/12/2026, 00 h 32, `BatteryStatus` = 1, 81 %). **Rien n'est mesuré tant qu'il n'est pas sur secteur** : ni rouge, ni mesure R-6, ni campagne, ni porte. L'écriture des tests et du code peut avancer ; **l'ordre des commits ne bouge pas** : les rouges sont joués contre un arbre qui ne porte AUCUNE ligne du code (le code, s'il est préparé avant, vit hors des fichiers commités et hors du dossier mesuré — il n'est appliqué à l'arbre qu'après le commit des rouges).

## 1. Les rouges — contre l'état d'avant, versés AVANT le premier commit de code

Prédictions, par fichier (aucun de ces tests n'est joué à l'écriture) :

| fichier | ce qu'il mesure | prédiction contre `7cb68e6` |
|---|---|---|
| `venues/calendar-marks.test.tsx` (neuf) | la grille, dans les deux usages (« Calendrier » et le choix de date de « Nouvelle réservation ») : une marque par créneau, dans l'ordre reçu, à l'état reçu ; la case colorée seulement si tous les créneaux sont dans le même état, `is-mixed` sinon ; le texte pour lecteur d'écran qui nomme chaque créneau et son état ; les marques `aria-hidden` ; le détail du jour inchangé ; un jour sans créneau ; la relecture après un blocage | les cas qui attendent des marques, `is-mixed` ou un texte par créneau : rouges par **`AssertionError`**. Les cas « détail du jour inchangé » et « un jour sans créneau n'a ni statut ni marque » : **VERTS** dès aujourd'hui (gardes posées) |
| `venues/calendar-style.test.ts` (cas AJOUTÉS, aucun existant touché) | les règles de la feuille du Pro : la rangée des marques, la marque, la case mixte d'un week-end | les cas ajoutés rouges par **`AssertionError`** ; les cas existants verts |
| `dashboard/walkin-journey.test.tsx` (UNE assertion adaptée) | « l'étape date montre la grille, jamais les créneaux » : le motif `/Soirée/` devient `/^Soirée/` (un bouton de CRÉNEAU commence par son nom ; un bouton de JOUR commence par son numéro) | **VERT avant ET après** : c'est une adaptation, pas un rouge ; la lecture adverse dit pourquoi |
| `e2e/specs/r66-marques-calendrier.e2e.ts` (neuf) | une demande ACCEPTÉE sur un créneau d'un jour à deux créneaux : dans le Calendrier du Manager, la marque de ce créneau seul est « réservé », l'autre « libre », la case non colorée en entier ; la même grille au choix de date de « Nouvelle réservation » ; les couleurs résolues par le navigateur = celles de la légende ; à 360 px, rien ne déborde de la case | rouge par une assertion web-first expirée (aucune marque aujourd'hui), D323 |

- **Les tests existants qui lisent la grille** (`calendar-day-blocks.test.tsx`, `calendar-source.test.tsx`, `calendar-style.test.ts` existants, `walkin-journey.test.tsx`, `walkin-draft.test.tsx`) sont **joués AVANT le code et APRÈS** ; **prédiction : verts les deux fois**, sans modification hors les deux nommées ci-dessus.
- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué, la sortie brute MASQUÉE, la lecture contre l'état d'avant, la classification de chaque échec. Elles entrent dans un commit **ANTÉRIEUR au premier commit de code** (D334, point 5), avec les tests joués.
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif).

## 2. La mesure R-6 — la règle du jour, sans une ligne de la règle

Un instrument versé dans `docs/preuves/D364/mesures/pieces/` (une spec Playwright et sa configuration, hors de la suite : le patron de `docs/preuves/D325/navigateur/`), sur la base jetable `zwadj_e2e`, **par les routes existantes seulement** (aucune ligne d'`apps/`). Salle publiée `MULTI_SLOT` à deux créneaux : « Matin » 10:00–15:00 et « Soirée » 20:00–02:00. Prédictions (dérivées de la lecture du code, § LA de la lecture adverse) :

| n° | geste (routes existantes) | prédiction |
|---|---|---|
| M1 | bloquer le 13, minuit → minuit (la règle d'aujourd'hui), sans réservation | 201 ; le 12 : Matin disponible, **Soirée BLOQUÉE** ; le 13 : les deux BLOQUÉS ; le 14 : disponibles ; la route publique rend la même chose |
| M2 | avec M1 en place, accepter une demande sur la soirée du 12 | 409 `BOOKING_BLOCKED_PERIOD` |
| M3 | blocage de M1 levé, la soirée du 12 acceptée, bloquer le 13 minuit → minuit | 409 `AVAILABILITY_BLOCK_CONFLICT` |
| M4 | **façon (B)** : la même route, la plage qui ENVELOPPE les créneaux du 13 (13 10:00 → 14 02:00), la soirée du 12 acceptée | 201 ; le 12 : Matin disponible, Soirée réservée ; le 13 : les deux bloqués ; le 14 : disponibles |
| M5 | (B), un créneau AJOUTÉ après le blocage, hors de l'enveloppe (07:00–09:00) | le 13 : le créneau neuf **DISPONIBLE** (le blocage ne le ferme pas) |
| M6 | (B), relire le blocage dans l'écran « Calendrier » du 13 et dans « Ma salle » | la période se lit avec ses HEURES (« du 13 10:00 au 14 02:00 »), pas « le 13 » ; « Bloquer cette date » reste offert (le blocage ne couvre pas la journée civile) |
| M7 | la garantie : une seconde demande sur la soirée du 12 déjà acceptée, sans aucun blocage, acceptée | 409 `BOOKING_SLOT_TAKEN` (l'`EXCLUDE` de la base) |

La façon (A) ne se mesure pas sans écrire la règle : ses effets sont **LUS au code**, et écrits comme lus, jamais comme mesurés.

## 3. Préparation, état machine, ce qu'on fait d'un rouge des portes

Repris de `docs/preuves/D363/regle-portes.md`, § 2 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : aucune porte, aucune campagne** ; aucun fichier n'est édité pendant qu'une porte ou une campagne le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). L'intermittence d'amorçage (D355) dort ; si elle revient, sa trace est versée. **L'intermittence connue de `r62`** (un PIN tiré égal au port « 5273 », D363) n'est pas du lot : si elle revient, un seul rejeu, dit comme tel ; **`staff-lock.test.tsx`** (D362) de même.

**Tenir le poste éveillé** (S-338) : autorisé pendant les mesures longues, par une requête d'exécution **limitée à UN processus** de la session (`docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel), aucun réglage d'alimentation modifié, **arrêtée et VÉRIFIÉE arrêtée** à la fin, déclarée dans les pièces. Elle ne remplace pas le chargeur.

## 4. Les campagnes

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r66.py`** (et `--e2e`) : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée) ; empreinte du harnais en tête de chaque journal ; un harnais modifié en cours de campagne ⇒ campagne rejouée EN ENTIER ; assertion native seulement. Les cibles couvrent : une marque par créneau, leur ordre, leur état (jamais le « pire » à la place de chacun), la case uniforme colorée, la case mixte (`is-mixed`, jamais la couleur du plus grave), le jour sans créneau, le texte pour lecteur d'écran (chaque créneau, son état, le séparateur), les marques `aria-hidden`, les feuilles de style (la rangée, la marque, le week-end mixte), les catalogues, le choix de date du parcours, le navigateur.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 7cb68e6 …`, rejouée telle quelle. **Prédiction** : une dizaine de campagnes (celles qui lisent `venue-calendar.tsx`, `theme.css`, `walkin-journey.test.tsx`, `calendar-style.test.ts` ou les catalogues) ; une ancre périmée est déclarée (avant / après), le harnais ajouté à la table par son chemin complet AVANT son commit, et la campagne rejouée EN ENTIER. Les campagnes qui demandent `--int` ou `--e2e` sont jouées en mode complet, à part.
4. Les empreintes sha256 de TOUS les harnais avant et après : identiques sauf ceux que le lot modifie et `neutralize-r66.py`.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.
6. **Le contrôle d'invariance du harnais** (R-1 de la consigne) : aucun chemin d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, entre `7cb68e6` et l'arbre — une COMPARAISON, calibrée sur deux bras, rejouée à chaque campagne.

## 5. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) : typecheck, lint, test, build, test:int, test:e2e, **après la DERNIÈRE modification de code** ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe. **`test:int` ne mesure pas ce lot** (aucune ligne d'`apps/api`) ; la suite e2e liste **125 passés + 1 ignoré** avant le lot, plus les tests de la spec du lot.

**La suite existante, inchangée, mesure le reste** : le Calendrier (`r30`, `r64`, `r65`) et « Nouvelle réservation » (`r33`, `r41`, `r43`, `r47`, `r49`) restent verts **sans modification** (leurs salles n'ont qu'UN créneau : la case reste uniforme, sa classe ne change pas).

## 6. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié. Aucune migration. La requête d'éveil, limitée à un processus.

## 7. Ce que ce lot n'écrit pas

La règle du jour (1 d : mesurée, pas codée) ; L36-4e ; L36-3c ; un mode lecture de la fiche de salle ; un changement du détail du jour ou de la légende ; une ligne d'`apps/api` ou d'un paquet partagé autre que les catalogues ; la spec `r62` ; l'outil d'audit et le masqueur ; la montée de Node.
