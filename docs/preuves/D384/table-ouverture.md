# D384 — rang 86 — NB-6 : un devis daté avant aujourd'hui (heure d'Alger) est refusé — TABLE D'OUVERTURE

SHA de départ : `beab3e0` (local = `origin/main`, arbre propre, sans stash, sur `main`).
Cette table est le PREMIER commit du lot, SEUL. Chemins COMPLETS, un par ligne. Une extension s'ajoute par un commit propre, AVANT le fichier qu'elle couvre.
Aucun préfixe de dossier : « 0 fichier non déclaré » doit comparer, pas être vrai par construction.

## Pièces versées (docs/preuves/D384/)
- docs/preuves/D384/table-ouverture.md
- docs/preuves/D384/consigne.md
- docs/preuves/D384/lecture-adverse/lecture-adverse.md
- docs/preuves/D384/regle-de-la-mesure.md
- docs/preuves/D384/regle-des-portes.md
- docs/preuves/D384/mesure-avant/chemins-qui-ecrivent-la-date.md
- docs/preuves/D384/mesure-avant/ecrans-pro.md
- docs/preuves/D384/mesure-avant/tests-dependants-de-l-horloge.md
- docs/preuves/D384/mesure-avant/fonctions-aujourdhui-alger.md
- docs/preuves/D384/mesure-avant/defaut-sur-beab3e0.md
- docs/preuves/D384/rouges/rouges.md
- docs/preuves/D384/scenarios-ko.md
- docs/preuves/D384/rapport-final.md
- docs/preuves/D384/controle-fin-de-lot.md

## Code et tests (le lot)
- packages/types/src/quote.ts  (le code `QUOTE_EVENT_DATE_PAST` dans `QuoteErrorCode`)
- packages/i18n/messages/fr.json  (`quote.errors.eventDatePast`)
- packages/i18n/messages/ar.json  (`quote.errors.eventDatePast`)
- apps/api/src/venues/quote-event-date.ts  (NEUF — le module PUR de la décision)
- apps/api/src/venues/quote-event-date.spec.ts  (NEUF — ses cas réels, horloge figée, fuseau épinglé)
- apps/api/src/venues/quotes.service.ts  (l'appel dans `create` et `revise`, une lecture d'horloge)
- apps/api/src/venues/quotes.service.spec.ts  (l'ordre des refus ; ses dates en dur rendues indépendantes de l'horloge)
- apps/api/test/int/quote-event-date.int-spec.ts  (NEUF — création, révision, brouillon, ordre, minuit d'Alger, sur PostgreSQL réel)
- apps/api/test/int/quotes.int-spec.ts  (sa date en dur dérivée de l'horloge)
- apps/api/test/int/quote-numbering.int-spec.ts  (idem)
- apps/api/test/int/quote-document.int-spec.ts  (idem, pour ses créations et révisions seulement)
- apps/api/test/int/quote-promote-actor.int-spec.ts  (idem)
- apps/pro/src/venues/quotes-section.test.tsx  (le refus de date lu comme un REFUS à l'écran, faux serveur honnête)
- neutralisation/neutralize-r86.py  (NEUF — le harnais du lot)

## Autorité (écrite APRÈS la lecture adverse, arbitrages de Ko en première écriture)
- ZWADJ_CONTINUITE.md
- ZWADJ_BACKLOG.md
- AGENTS.md
- CLAUDE.md

## CONDITIONNELS (existent seulement si leur condition se réalise ; le rapport dit lesquels existent)
- apps/pro/src/dashboard/walkin-journey.test.tsx — SI la mesure R-1 (3) montre que le parcours « Nouvelle réservation » affiche le refus autrement que `quotes-section`.
- e2e/specs/r86-devis-date-passee.e2e.ts — SI un chemin d'écran envoie une date passée (R-1 (3)) et qu'un geste de Ko le provoque.
- apps/client/src/lib/phone-literal-guard.test.ts, apps/client/src/lib/login-path-guard.test.ts, ou toute garde de SOURCE qui rougirait sur une ligne neuve — SI la porte `test` le montre ; chacune s'ajoute par extension, seule.
- tout autre test qui crée ou révise un devis avec une date écrite à la main, SI la liste comptée de R-1 (4) en trouve un de plus ; chacun par extension, seule, avant son fichier.
- docs/preuves/D384/mesure-apres/ et docs/preuves/D384/portes/ — les pièces d'après, SI elles sont versées.

## Extension 1 — les pièces d'après, les portes, les audits et le contrôle (chemins COMPLETS ; commit propre, AVANT les fichiers qu'elle couvre)
- docs/preuves/D384/rouges/integration-sortie.txt
- docs/preuves/D384/rouges/unitaire-sortie.txt
- docs/preuves/D384/mesure-apres/campagnes-touchees.txt
- docs/preuves/D384/mesure-apres/neutralize-r86-int.txt
- docs/preuves/D384/mesure-apres/neutralize-r86-sans-int.txt
- docs/preuves/D384/mesure-apres/neutralize-s11b-int.txt
- docs/preuves/D384/portes/build-1797033513.txt
- docs/preuves/D384/portes/build.txt
- docs/preuves/D384/portes/codes.txt
- docs/preuves/D384/portes/codes2.txt
- docs/preuves/D384/portes/lint.txt
- docs/preuves/D384/portes/lint2.txt
- docs/preuves/D384/portes/test-1797033408.txt
- docs/preuves/D384/portes/test-int-premiere-passe.txt
- docs/preuves/D384/portes/test.txt
- docs/preuves/D384/portes/test_e2e-1797034093.txt
- docs/preuves/D384/portes/test_e2e-1797034486.txt
- docs/preuves/D384/portes/test_int-1797033535.txt
- docs/preuves/D384/portes/typecheck.txt
- docs/preuves/D384/portes/typecheck2.txt
- docs/preuves/D384/audit-secrets-d384a.txt
- docs/preuves/D384/tri-audit-d384a.txt
- docs/preuves/D384/audit-secrets-d384b.txt
- docs/preuves/D384/tri-audit-d384b.txt
- docs/preuves/D384/outils/controle-fin-de-lot.sh
- docs/preuves/D384/controle-fin-de-lot-avant-clotures.txt
