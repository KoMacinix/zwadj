RANG 63 — L36-4c : L'ACTIVATION PAR LE PROPRIÉTAIRE, LA SEULE PORTE DE LA COUCHE DU PERSONNEL (texte proposé par le relecteur le 30/11/2026, adopté par Ko tel quel)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier (dont la note de D360 : lancer vitest depuis `C:\`, pas `c:\`), puis ZWADJ_CONTINUITE.md (section D360, ordre des rangs, registre, DR5) et docs/preuves/D358/cadrage.md (§ 6 : L36-4c, P1 ; § 8 : Q3 ; § 9 : scénarios des lots a, b, c). Rapporte. Attendu : rang 62 CLOS (D360), compteur POUR MÉMOIRE QUARANTE ET UN, « RANG 63 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4c), origin/main = 588dfeb (vérifié par le relecteur le 30/11/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker et zwadj-db lancés, versions (node 22, pnpm 10.34.4). Sur batterie : aucune porte (R-9 de D340).

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 63 = L36-4c, « l'activation » (cadrage D358 § 6, P1) : la carte « Équipe » de la page Compte, l'avertissement AVANT la confirmation (la couche ne s'éteint plus : Q3 (a), adoptée au rang 61), K-14, la précondition « e-mail vérifié » (sinon une carte qui renvoie vers la section e-mail), le PIN du Manager montré UNE fois. C'est la PORTE : après ce lot, un pro peut allumer la couche. Numéro attendu : D361, pris EN LISANT le registre. Méthode NORMALE et forme C. Lot de code : il compte (D283), QUARANTE ET UN → QUARANTE-DEUX.
b) Les décisions prises seule par la session de D360 (S-321 à S-332) sont ratifiées par adoption. S-331 (limites de débit relâchées dans l'e2e seulement, par `THROTTLE_*` dans e2e/playwright.config.ts) : vérifié par le relecteur, aucune ligne d'apps/api.
c) La porte s'ouvre AVANT les lots d (capacités à l'écran) et e (gestion des membres), comme le cadrage l'ordonne : après ce lot, il n'existe que le Manager ; aucun employé ne peut encore être créé par un écran, donc aucun bouton ne répond 403 à un employé.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. AUCUNE ligne d'apps/api ni de packages/api-client, packages/types, packages/ui ; aucune migration ; aucun contrat neuf (K-14 existe). Un besoin serveur : ARRÊT de ce point, tu rapportes.
- R-2. Un pro qui N'allume PAS la couche voit l'application exactement comme aujourd'hui — mesuré par la suite e2e entière, deux passes vertes de suite.
- R-3. L'e2e du chemin RÉEL, de bout en bout, sur un compte pro à e-mail vérifié : Compte → « Équipe » → avertissement → confirmation → PIN montré une fois (puis impossible à revoir : retour arrière, rechargement, historique) → l'app marche entière pour le Manager → « Verrouiller » → PIN → « Quitter ce poste » → connexion par mot de passe ; et un pro à e-mail NON vérifié qui voit la carte vers la section e-mail. Rouges d'abord.
- R-4. La fenêtre ME-15, écrite au cadrage et non fermée : `/auth/logout` du compte commun ne ferme pas la session du personnel. Elle devient RÉELLE avec ce lot. Tu la mesures dans un navigateur (un test qui le montre, versé), tu ne la corriges pas (c'est L36-3c, côté serveur) et tu l'écris en tête de docs/preuves/D361/scenarios-ko.md pour que Ko la sache avant ses essais.
- R-5. Textes FR ET AR sous la porte de parité ; clés arabes neuves listées « à relire par un humain ».
- R-6. Les scénarios de Ko des lots a, b ET c (cadrage § 9, et docs/preuves/D359/, D360/scenarios-ko.md) réunis dans docs/preuves/D361/scenarios-ko.md, dans l'ordre où Ko les joue. Ils commencent par ce que Ko doit préparer sur SA base, VIDE depuis la réinitialisation de Windows du 28/11 : créer un compte pro (inscription), vérifier son e-mail (le lien s'affiche dans la console de l'API en développement), créer une salle si un parcours en a besoin. Tu n'écris RIEN dans sa base : tu écris les gestes.
- R-7. HORS lot : d, e, L36-3c (dont ME-15), la montée de Node, la relecture arabe.

3. FORME
Comme D360 : table seule au premier commit (harnais désignés par chemin complet) ; lecture adverse avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant ; rouges avant code ; neutralisation/neutralize-r63.py (empreinte en tête ; rejoué EN ENTIER s'il change ; assertion native) ; lancer-touchees.py sur le même arbre que les portes ; journaux masqués (jetons et nom d'utilisateur) ; audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`). Le push : si GitHub refuse l'authentification, tu t'arrêtes et tu demandes à Ko de pousser lui-même (`git push origin main`, Git Credential Manager), puis tu fais le fetch et la vérification. Local = origin/main.
- Ordre des rangs : « RANG 63 : CLOS », puis « RANG 64 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4d, les capacités à l'écran).
- Gestes de Ko : docs/preuves/D361/scenarios-ko.md (lots a, b, c) ; dis-le en tête du rapport.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
