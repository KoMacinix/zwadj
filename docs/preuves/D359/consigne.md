RANG 61 — L36-4a : LE PORTILLON DU PERSONNEL, PAR MOT DE PASSE (texte proposé par le relecteur le 22/11/2026, adopté par Ko tel quel)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D358, ordre des rangs, registre, DR5) et docs/preuves/D358/cadrage.md EN ENTIER (§ 6 : L36-4a ; § 7 : S-294 à S-309 ; § 8 ; § 9 : scénarios de Ko). Rapporte. Attendu : rang 60 CLOS (D358, cadrage), compteur POUR MÉMOIRE TRENTE-NEUF, « RANG 61 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4a), origin/main = 2441c31 (vérifié par le relecteur le 22/11/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker et zwadj-db lancés. Sur batterie : aucune porte (R-9 de D340).

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 61 = L36-4a, « le portillon, par mot de passe », tel que le cadrage D358 § 6 le délimite (StaffLayerProvider, StaffGate, K-17, l'interrupteur de 401, le classement des erreurs, P2, P-PIN, P3, P8, la clé du brouillon (compte, membre) et son effacement, les textes, le client injectable par défaut `enabled:false`). Ordre des lots ratifié : a → b → c → d → e, puis L36-3c avant tout déploiement. Numéro attendu : D359, pris EN LISANT le registre. Méthode NORMALE et forme C (cadrage § 6). Lot de code : il compte (D283), TRENTE-NEUF → QUARANTE.
b) Les décisions prises seule par la session de D358 (S-294 à S-309) sont ratifiées par adoption.
c) Réponses de Ko aux questions du cadrage (§ 8), les recommandations : Q1 (a) pas de réactivation ni de changement de rôle pour le pilote, (b) avant le lancement — entrée de backlog ; Q2 (a) un employé ne VOIT PAS les menus qu'il ne peut pas utiliser (cachés) ; Q3 (a) la couche s'allume dans une section « Équipe » de la page Compte, SANS retour, et l'écran le dit avant la confirmation ; Q4 (a) le recours d'un Manager seul est Ko, en SQL, pour le pilote, (b) un écran admin avant le lancement — entrée de backlog ; Q5 (a) seuls les appels au serveur comptent pour l'inactivité, la saisie reste gardée sous l'écran de verrouillage.
d) Réponse de Ko à LA-13 (la rotation du secret doit écrire une fin de session, et aucune des cinq valeurs de `end_reason` ne dit « rotation ») : une VALEUR DE PLUS à l'énumération, migration autorisée par l'adoption de ce message (DR8) — mais dans le lot L36-3c, PAS dans ce lot. Motif : un journal qui ment est pire qu'une migration d'une ligne.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. Ce lot n'ouvre AUCUNE porte : aucun écran ne permet d'allumer la couche (M06, cadrage § 6) ; un pro dont la couche n'est pas allumée voit l'application EXACTEMENT comme aujourd'hui — mesuré (e2e de la suite entière, deux passes vertes, inchangées).
- R-2. AUCUNE ligne d'apps/api, aucune migration, aucun contrat d'API neuf (cadrage : « aucun contrat neuf n'est nécessaire »). Un besoin serveur découvert : ARRÊT de ce point, tu rapportes.
- R-3. Les secrets rendus une fois (PIN, P-PIN ; temporaire) : un seul écran, sans bouton copier (S-298), jamais dans l'historique, le retour arrière, le stockage du navigateur ni l'adresse ; gardes de SOURCE et tests, neutralisés.
- R-4. Le brouillon du parcours sur place (D345) porte désormais son propriétaire (compte, membre) et s'efface au changement de membre (backlog l. ≈ 2681) — rouge d'abord.
- R-5. Un refus de l'API (401 de session, 403) ne se lit jamais comme une panne, et une panne de K-17 ne se lit jamais « couche éteinte » (S-294, patron MD-ADM-15).
- R-6. Les textes FR ET AR sous la porte de parité ; les clés arabes neuves listées « à relire par un humain » (la relecture bloque la partie arabe des lots a à e, cadrage § 9-3).
- R-7. Les scénarios de Ko du lot a (cadrage § 9) écrits AVANT le code dans docs/preuves/D359/scenarios-ko.md. Si Ko ne peut pas les jouer tant que la couche ne s'allume pas par un écran (lot c), tu le dis, et ils sont joués à la clôture du lot c ; tu n'inventes aucun moyen d'allumer la couche.
- R-8. HORS lot : b (PIN et verrouillage), c (activation), d (capacités à l'écran), e (gestion des membres), L36-3c (déconnexion du compte commun et rotation qui ferment les sessions, + la valeur de 1 d).

3. FORME
Premier commit : docs/preuves/D359/table-ouverture.md SEUL ; lecture adverse de cette consigne ET du cadrage avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant (rejeu unique d'une porte rouge hors lot) ; rouges avant code ; neutralisation/neutralize-r61.py (empreinte en tête ; rejoué EN ENTIER s'il change ; assertion native seulement) ; lancer-touchees.py sur le même arbre que les portes ; journaux masqués ; audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`), push puis fetch, local = origin/main.
- Ordre des rangs : « RANG 61 : CLOS », puis « RANG 62 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4b, le PIN et le verrouillage).
- Gestes de Ko : ceux de R-7, ou « différés au lot c » ; dis-le.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
