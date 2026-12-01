RANG 64 — L36-4d : CE QU'UN EMPLOYÉ VOIT À L'ÉCRAN (LES CAPACITÉS) (texte proposé par le relecteur le 30/11/2026, adopté par Ko tel quel)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D361, ordre des rangs, registre, DR5), la section D354 (la table des capacités côté serveur, `packages/types/src/staff-capabilities.ts`, `peut(role, capacité, lire|écrire)`) et docs/preuves/D358/cadrage.md (§ P10, § 6 : L36-4d, § 8 : Q2, § 9 : scénario d, § 9-4). Rapporte. Attendu : rang 63 CLOS (D361), compteur POUR MÉMOIRE QUARANTE-DEUX, « RANG 64 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4d), origin/main = 1f55363 (vérifié par le relecteur le 30/11/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker et zwadj-db lancés, versions (node 22, pnpm 10.34.4). Sur batterie : aucune porte (R-9 de D340).

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 64 = L36-4d, « les capacités à l'écran » (cadrage D358 § P10, § 6) : la table « entrée → capacité » côté Pro, lue par `peut` ; ce que Ko a choisi à Q2 (a) : un employé ne VOIT PAS les entrées qu'il ne peut pas utiliser (cachées) ; le message d'un 403 qui arriverait quand même ; le relevé des actions d'écriture par écran. Numéro attendu : D362, pris EN LISANT le registre. Méthode NORMALE et forme C. Lot de code : il compte (D283), QUARANTE-DEUX → QUARANTE-TROIS.
b) Les décisions prises seule par la session de D361 (S-333 à S-338) sont ratifiées par adoption.
c) Réponse de Ko à la question de D361 (tenir le poste éveillé, S-338) : OUI, une session PEUT tenir le poste éveillé pendant ses mesures longues, aux conditions de S-338 : une demande limitée à UN processus de la session, aucun réglage d'alimentation de Windows modifié, arrêtée et vérifiée arrêtée à la fin, déclarée dans les pièces. Elle ne remplace pas le chargeur : sur batterie, l'arrêt de R-9 tient.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. D'abord le RELEVÉ, versé avant tout code (docs/preuves/D362/releve-ecritures.md) : pour CHAQUE écran que la navigation ouvre, chaque action qui écrit (bouton, formulaire, glisser) et la capacité serveur qu'elle exige (table de D354, mode « écrire »), tirée du code et de la garde serveur, jamais de mémoire. C'est la limite 4 du cadrage. Une action dont la capacité serveur est introuvable : écrite telle, et ARRÊT de ce point.
- R-2. UNE seule table côté Pro (entrée de navigation et action → capacité, mode), et une garde de SOURCE qui la confronte à la table du serveur (packages/types) : une ligne retirée ou une capacité qui diverge rougit. Neutralisée.
- R-3. Q2 (a) appliqué : une entrée ou une action qu'un employé ne peut pas utiliser n'est PAS rendue (ni grisée, ni visible avec un refus) ; un Manager voit tout ; la couche éteinte : rien ne change (le compte commun voit tout, comme aujourd'hui). Conséquence écrite au cadrage, à redire au rapport : un employé ne peut pas consulter la fiche de sa salle (l'assistant n'a pas de mode lecture).
- R-4. Un 403 qui arrive quand même (garde serveur plus stricte que l'écran, ou table en retard) s'affiche comme un REFUS, jamais comme une panne ni comme une action faite (patron MD-ADM-15).
- R-5. Preuve dans un navigateur : un EMPLOYÉ créé par l'API dans la base e2e (K-20, patron des fabriques de la suite ; aucun écran ne le crée avant le lot e) ouvre chaque écran de la navigation et n'y trouve AUCUNE action qui répond 403 (scénario d du cadrage) ; un Manager voit tout. Rouges d'abord.
- R-6. AUCUNE ligne d'apps/api, de packages/types (la table serveur est l'autorité, on la LIT), de packages/api-client, de packages/ui ; aucune migration ; aucun contrat neuf. Si la table serveur doit changer : ARRÊT, tu rapportes.
- R-7. Textes FR ET AR sous la porte de parité ; clés arabes neuves listées « à relire par un humain ».
- R-8. HORS lot : e (gestion des membres), L36-3c (dont ME-15), le mode lecture de l'assistant de salle, la montée de Node.

3. FORME
Comme D361 : table seule au premier commit (harnais par chemin complet) ; lecture adverse avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant ; le relevé (R-1) avant le code ; rouges avant code ; neutralisation/neutralize-r64.py (empreinte en tête ; rejoué EN ENTIER s'il change ; assertion native) ; lancer-touchees.py sur le même arbre que les portes ; journaux masqués ; audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`). Push ; si GitHub refuse l'authentification, tu demandes à Ko de pousser lui-même, puis fetch et vérification. Local = origin/main.
- Ordre des rangs : « RANG 64 : CLOS », puis « RANG 65 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4e, la gestion des membres).
- Gestes de Ko : le scénario d n'est jouable qu'avec un employé, donc au lot e ; dis-le.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
