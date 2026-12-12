D384 - controle de fin de lot (final) · 12/12/2026 00:30:39 · HEAD f8053bbef3d9387d3e6cd8a3d198e6071e6358b4
== les commits du lot (--first-parent) : 18
  8f750ce docs(rang-86): D384 - table d'ouverture seule (NB-6, un devis date avant aujourd'hui a Alger est refuse)
  bc271c5 docs(rang-86): D384 - la consigne, la lecture adverse d'ouverture, la regle de la mesure et celle des portes
  d28d568 docs(rang-86): D384 - la mesure d'avant (5 pieces) et les rouges lus contre beab3e0, avec l'empreinte des fichiers de test
  22394ae test(rang-86): D384 - les rouges de NB-6 (module pur et integration sur PostgreSQL reel), avant le code
  81e006f feat(rang-86): D384 - un devis date avant aujourd'hui (heure d'Alger) est refuse a la creation et a la revision (QUOTE_EVENT_DATE_PAST, 400)
  a1fae1a test(rang-86): D384 - le harnais neutralize-r86 et la correction du test creux trouve par sa cible N-14
  4326ccb fix(rang-86): D384 - l'import du type VenueProDTO du test d'ecran (attrape par typecheck et build)
  b075df5 docs(rang-86): D384 - extension 1 de la table : les pieces d'apres, les portes, les audits, le controle
  8cf9768 docs(rang-86): D384 - les pieces d'apres (campagnes, harnais --int), les portes masquees, l'audit (a) et son tri, les scenarios de Ko, le co
  ba0bd25 docs(rang-86): D384 - le controle de fin de lot joue avant les ecritures d'autorite (0 manquee) et la correction de sa base de depart
  eec3397 docs(rang-86): D384 - premiere ecriture d'autorite : l'arbitrage de Ko du rang 86
  60a6d1f docs(rang-86): D384 - le backlog : NB-6 fait, cinq reports (quatre formules d'aujourd'hui, intermittence hors lot, arabe non relu, tri sans 
  9332447 docs(rang-86): D384 - l'entree NB-6 / A-13 du backlog annotee FAIT
  d28a535 docs(rang-86): D384 - la section du lot, l'etat de cloture, l'ordre des rangs (86 clos, 87 en attente), le registre, l'invariant et l'entree
  2e68c4b docs(rang-86): D384 - le rapport final (S-573 a S-586), apres la section du lot et avant la poussee
  501f45c docs(rang-86): D384 - l'audit de secrets (b) et son tri
  1815a1b docs(rang-86): D384 - le controle de fin de lot : la section se borne au prochain titre de session (le tableau recopie porte des titres de n
  f8053bb docs(rang-86): D384 - l'ecart du controle (condition 7) declare dans la section
== 1. le premier commit du lot ne contient que la table
  ✓ fichiers de 8f750ce : docs/preuves/D384/table-ouverture.md (attendu docs/preuves/D384/table-ouverture.md)
== 2. tout fichier du diff est declare par un chemin COMPLET de la table (extensions comprises)
  ✓ fichiers non declares sur 56 examines : 0 (attendu 0)
== 3. le perimetre : ni apps/client, ni migration, ni booking-admission.ts, ni e2e/
  ✓ fichiers interdits touches : 0 (attendu 0)
    fichiers hors docs et hors autorites (a lire, pas a compter) :
      apps/api/src/venues/quote-event-date.spec.ts
      apps/api/src/venues/quote-event-date.ts
      apps/api/src/venues/quotes.service.spec.ts
      apps/api/src/venues/quotes.service.ts
      apps/api/test/int/quote-document.int-spec.ts
      apps/api/test/int/quote-event-date.int-spec.ts
      apps/api/test/int/quote-numbering.int-spec.ts
      apps/api/test/int/quote-promote-actor.int-spec.ts
      apps/api/test/int/quotes.int-spec.ts
      apps/pro/src/venues/quotes-section.test.tsx
      neutralisation/neutralize-r86.py
      packages/i18n/messages/ar.json
      packages/i18n/messages/fr.json
      packages/types/src/quote.ts
== 4. l'ordre
  ✓ regle de la mesure (bc271c5) avant la mesure d'avant (d28d568) : oui (attendu oui)
  ✓ la mesure d'avant (defaut, d28d568) commitee AVANT le premier test (22394ae) : oui (attendu oui)
  ✓ D334 item 5 : les pieces des rouges (d28d568) AVANT le premier commit de test (22394ae) : oui (attendu oui)
  ✓ les tests rouges (22394ae) AVANT le code de production (81e006f) : oui (attendu oui)
  ✓ le code (81e006f) avant le harnais (a1fae1a) : oui (attendu oui)
  ✓ le harnais (a1fae1a) avant les pieces d'apres (8cf9768) : oui (attendu oui)
  ✓ l'audit (a) (8cf9768) commite avec ou avant les pieces d'apres (8cf9768) : oui (attendu oui)
    ECART DECLARE (S-n du rapport) : l'audit (a) n'a PAS precede la mesure d'avant (d28d568) : position audit 9, mesure d'avant 3 (pieces de texte seulement, couvertes ensuite par l'audit)
  ✓ regle des portes (bc271c5) avant les portes (8cf9768) : oui (attendu oui)
  ✓ lecture adverse (bc271c5) avant le premier .md d'autorite (eec3397) : oui (attendu oui)
  ✓ consigne versee (bc271c5) avant le premier .md d'autorite : oui (attendu oui)
  ✓ la premiere ecriture d'autorite est SEULE : ZWADJ_CONTINUITE.md (attendu ZWADJ_CONTINUITE.md)
  ✓ elle porte l'arbitrage du rang 86 : 1 (attendu 1)
  ✓ calibration, bras negatif : le commit d'avant ne l'ouvre pas : 0 (attendu 0)
== 5. les extensions de la table : chacune SEULE (attendu : toutes ; les ecarts sont ECRITS au rapport, pas masques)
  ✓ extensions (commits qui touchent la table apres le premier) SEULES : 1 (attendu 1)
== 6. la table recopiee dans ZWADJ_CONTINUITE.md est identique a la table finale
  ✓ table recopiee (lignes 78 contre 78) : identique (attendu identique)
== 7. regle 1 d) : les S-n de la session (a partir de S-573) du rapport et de la section D384 sont deux listes egales
    section : [573 574 575 576 577 578 579 580 581 582 583 584 585 586] ; rapport : [573 574 575 576 577 578 579 580 581 582 583 584 585 586]
  ✓ S-n du rapport (examines : 14) = S-n de la section (examines : 14) : 573 574 575 576 577 578 579 580 581 582 583 584 585 586 (attendu 573 574 575 576 577 578 579 580 581 582 583 584 585 586)
  ✓ la liste n'est pas vide (un zero sur zero element n'est pas une mesure, D290) : non-vide (attendu non-vide)
== 8. bilan : 0 condition(s) manquee(s)
== 9. l'arbre
  ✓ lignes de git status --short : 0 (attendu 0)
  ✓ stash : 0 (attendu 0)
