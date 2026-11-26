RANG 62 — L36-4b : LE PIN ET LE VERROUILLAGE, À L'ÉCRAN (texte proposé par le relecteur le 26/11/2026, adopté par Ko tel quel)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D359, ordre des rangs, registre, DR5) et docs/preuves/D358/cadrage.md (§ 6 : L36-4b ; P4, P5, P6, P7, P11 ; ME-3, ME-4 ; § 9 : scénarios du lot b). Rapporte. Attendu : rang 61 CLOS (D359), compteur POUR MÉMOIRE QUARANTE, « RANG 62 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4b), origin/main = 56f9f2e (vérifié par le relecteur le 26/11/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker et zwadj-db lancés. Sur batterie : aucune porte (R-9 de D340).

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 62 = L36-4b, « le PIN et le verrouillage » (cadrage D358 § 6) : le choix du membre parmi ceux reconnus sur ce poste, le clavier du PIN (chiffres arabo-indiens convertis), l'écran de verrouillage, l'interrogation de K-17 toutes les 30 s et au retour de focus (S-296), la saisie gardée MASQUÉE, l'effacement de la saisie et du brouillon quand une AUTRE personne déverrouille. Numéro attendu : D360, pris EN LISANT le registre. Méthode NORMALE et forme C. Lot de code : il compte (D283), QUARANTE → QUARANTE ET UN.
b) Les décisions prises seule par la session de D359 (S-310 à S-320) sont ratifiées par adoption. L'écart de forme de l'extension 6 (neutralize-r37.py et neutralize-r47.py commités avant leur ligne de table à chemin complet) est accepté tel que rapporté ; la règle que tu proposes devient la règle : tout harnais désigné par lancer-touchees.py est déclaré par son chemin complet dès sa désignation.
c) Réponse de Ko à la question de D359 (le nom d'utilisateur Windows dans des pièces versées) : à partir de CE lot, il est masqué dans toute pièce NEUVE (par le masqueur, comme D357 l'a fait ; la pièce dit qu'elle est masquée et où, l'empreinte du brut reste hors dépôt). Les pièces DÉJÀ versées ne sont pas retouchées (D295) et l'historique git n'est pas réécrit (irréversible) : l'entrée de backlog le dit.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. Ce lot n'ouvre toujours AUCUNE porte (M06) : un pro dont la couche n'est pas allumée voit l'application exactement comme aujourd'hui — mesuré par la suite e2e entière, deux passes vertes de suite.
- R-2. AUCUNE ligne d'apps/api, de packages/api-client, de packages/types ni de packages/ui ; aucune migration ; aucun contrat neuf (K-17 et K-23 existent). Un besoin serveur : ARRÊT de ce point, tu rapportes.
- R-3. Rouges d'abord, dont la limite 2 du cadrage : que K-17 ne rende AUCUN membre après dix minutes d'inactivité est LU, pas joué — le premier test du lot l'écrit rouge (cadrage § 9-2). Puis : la saisie masquée jamais montrée à une autre personne (ME-3) ; le brouillon d'un client effacé quand un autre membre déverrouille ; deux onglets (ME-4 : la fenêtre écrite au cadrage reste écrite si elle n'est pas fermée, dis-le) ; trois PIN faux, l'aide permanente sans décompte, le verrou, le déblocage par mot de passe et le PIN neuf montré une fois ; un refus de l'API jamais lu comme une panne.
- R-4. Le PIN : jamais dans l'historique, le retour arrière, le stockage du navigateur, l'adresse ni le DOM après l'envoi ; un seul envoi par saisie (S-300) ; garde de source neutralisée.
- R-5. Textes FR ET AR sous la porte de parité ; clés arabes neuves listées « à relire par un humain » ; l'arabe à 360 px reste un geste de Ko.
- R-6. Les scénarios de Ko du lot b (cadrage § 9) écrits AVANT le code dans docs/preuves/D360/scenarios-ko.md ; comme au lot a, joués à la clôture du lot c si la couche ne s'allume pas avant ; tu n'inventes aucun moyen d'allumer la couche.
- R-7. HORS lot : c (activation), d, e, L36-3c.

3. FORME
Comme D359 : table seule au premier commit (harnais désignés par chemin complet, 1 b) ; lecture adverse avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant (rejeu unique d'une porte rouge hors lot ; un rouge du lot ⇒ correction et TOUT rejoué, première passe versée) ; rouges avant code ; neutralisation/neutralize-r62.py (empreinte en tête ; rejoué EN ENTIER s'il change ; assertion native) ; lancer-touchees.py sur le même arbre que les portes ; journaux masqués (jetons ET nom d'utilisateur, 1 c) ; audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`), push puis fetch, local = origin/main.
- Ordre des rangs : « RANG 62 : CLOS », puis « RANG 63 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4c, l'activation par le propriétaire).
- Gestes de Ko : différés au lot c (comme ceux du lot a) ; dis-le.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
