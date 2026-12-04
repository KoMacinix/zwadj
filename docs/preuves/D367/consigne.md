# D367 — la consigne du rang 69, versée telle qu'elle a été envoyée par Ko (adoption du texte proposé par le relecteur le 04/12/2026)

RANG 69 — UN « ACCEPTER » REFUSÉ GARDE SON MESSAGE À L'ÉCRAN (LD-13) (texte proposé par le relecteur le 04/12/2026 ; copie seulement si tu adoptes ces points)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D366, ordre des rangs, registre), l'entrée LD-13 de ZWADJ_BACKLOG.md, docs/preuves/D366/construction/e1-trace-reseau.txt et apps/pro/src/venues/booking-requests-section.tsx (`run`). Rapporte. Attendu : rang 68 CLOS SUR LE CODE (D366), compteur POUR MÉMOIRE QUARANTE-SEPT, « RANG 69 : EN ATTENTE DE CADRAGE DU RELECTEUR », origin/main = 8542546 (vérifié par le relecteur le 04/12/2026 : périmètre = apps/api (6 fichiers), packages/api-client en commentaires seuls, e2e r68, harnais r61 à r68 ; rien dans packages/types, ui ni migrations ; aucune e2e existante modifiée ; API 1 797, Pro 1 361, client 583, int 1 053, e2e 131 + 1 ignoré deux fois), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker et zwadj-db lancés, versions. Sur batterie : aucune commande du lot. Tenir le poste éveillé : permis aux conditions de S-338.

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 69 = ce lot, AVANT L36-4e, qui devient le candidat du rang 70. Motif : la question de D366, réponse de Ko : OUI. Depuis le rang 68, « Accepter » refuse exactement ce que l'écran montre bloqué ; si le refus s'efface aussitôt, le pro voit seulement la demande rester « En attente », sans savoir pourquoi, et le même effacement touche le 409 « créneau déjà pris ». Numéro attendu : D367, pris EN LISANT le registre. Lot de code : il compte (D283), QUARANTE-SEPT → QUARANTE-HUIT.
b) S-369 à S-374 (D366) sont ratifiées par adoption.
c) Ce que Ko verra : quand « Accepter » (ou un autre geste de cette liste) est refusé, le message du refus reste affiché près de la demande jusqu'au geste suivant sur elle, même après la relecture de la liste ; une relecture réussie n'efface plus un échec.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. Périmètre : apps/pro seul (booking-requests-section.tsx et ce qu'il faut autour), ses tests, e2e, harnais ; textes FR et AR seulement si aucun texte existant ne convient (réemploi d'abord : le serveur renvoie déjà ses codes, BOOKING_BLOCKED_PERIOD et BOOKING_SLOT_TAKEN ont-ils leur texte ? mesure-le). AUCUNE ligne d'apps/api ni de packages/types, api-client, ui ; aucune migration. Un besoin serveur = ARRÊT, tu rapportes.
- R-2. Méthode NORMALE : l'écran n'écrit aucun statut ; le serveur décide, l'écran affiche sa réponse (D78). Pas de modes de défaillance obligatoires ; rouges avant code.
- R-3. Le message tient à la DEMANDE concernée (pas un bandeau global), il s'efface au geste suivant sur cette demande ou quand elle quitte la liste ; le refus de capacité de D362 garde son comportement. Il est annoncé au lecteur d'écran (région live existante si elle existe : mesure-le).
- R-4. Rouges d'abord : unitaires (refus BLOCKED_PERIOD puis relecture réussie : le message reste ; 409 SLOT_TAKEN : idem ; un geste réussi ensuite : le message part ; refus de capacité inchangé) ; e2e : le cas du geste 7 de D366 (fermeture du 13 de 00:00 à 02:00, « Accepter » la soirée du 12 dans une salle « une réservation par jour ») : le message est visible et le reste après la relecture. S-372 est revue : la spec r68 peut rester sur la réponse du serveur ; la nouvelle e2e guette le message.
- R-5. HORS lot : L36-4e, L36-3c (dont ME-15), la phrase de « Ma salle » (geste 10 de D365), les trois limites écrites par D366 au backlog, les couleurs de la légende, le mode lecture de la fiche de salle, r62 (PIN = port), le nom d'utilisateur dans les sorties d'audit.

3. FORME
Comme D366 : table seule au premier commit (harnais par chemin complet) ; lecture adverse avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant ; rouges avant code ; neutralisation/neutralize-r69.py (son contrôle de périmètre sur la plage CLOSE du lot, S-373) ; lancer-touchees.py sur le même arbre que les portes ; journaux masqués ; audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`). Push ; si GitHub refuse, Ko pousse lui-même, puis fetch et vérification.
- Ordre des rangs : « RANG 69 : CLOS », puis « RANG 70 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4e, la gestion des membres).
- Gestes de Ko, écrits dans docs/preuves/D367/scenarios-ko.md : rejouer le geste 7 de D366 et voir le message du refus rester affiché ; en arabe aussi.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
