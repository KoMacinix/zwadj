RANG 65 — L'EMPLOYÉ RETROUVE LE BLOCAGE DES DATES : « BLOQUER CETTE DATE » DEPUIS LE CALENDRIER (texte proposé par le relecteur le 01/12/2026, adopté par Ko tel quel)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D362, ordre des rangs, registre), docs/preuves/D362/releve-ecritures.md, et la table packages/types/src/staff-capabilities.ts. Rapporte. Attendu : rang 64 CLOS (D362), compteur POUR MÉMOIRE QUARANTE-TROIS, « RANG 65 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4e), origin/main = 28dc35d (vérifié par le relecteur le 01/12/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker et zwadj-db lancés, versions. Sur batterie : aucune porte. Tenir le poste éveillé : permis aux conditions de S-338.

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 65 = « bloquer une date depuis le Calendrier », AVANT L36-4e (réponse de Ko à la question de D362 : AVANT). Motif : la table des capacités adoptée par Ko (rang 56, 1 c) dit qu'un EMPLOYÉ peut l'AGENDA ; constat du relecteur au dépôt (28dc35d) : `agenda: ligne(WRITE, WRITE)` (staff-capabilities.ts l. 36) et availability-blocks.controller.ts porte `@RequiresStaffCapability("agenda")` (l. 34) — le serveur le permet, mais le seul écran qui pose un blocage est « Ma salle », que D362 cache à l'employé (Q2 a). L'écran contredit donc la décision de Ko : c'est un trou à fermer, pas un choix neuf. L36-4e devient le candidat du rang 66. Numéro attendu : D363, pris EN LISANT le registre. Lot de code : il compte (D283), QUARANTE-TROIS → QUARANTE-QUATRE.
b) Les décisions prises seule par la session de D362 (S-339 à S-345) sont ratifiées par adoption.
c) Le geste, du point de vue de Ko : dans le Calendrier, un jour (ou un créneau, si le blocage est par créneau : mesure-le) offre « Bloquer cette date » et, s'il est bloqué, « Débloquer » ; même effet, même règle et mêmes refus que le blocage de « Ma salle » aujourd'hui. Pour le Manager ET l'employé. « Ma salle » garde son blocage tel quel.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. AUCUNE ligne d'apps/api ni de packages/types, packages/api-client, packages/ui ; aucune migration ; aucun contrat neuf : le Calendrier appelle les MÊMES routes que « Ma salle » (availability-blocks), par le client d'API qui existe. Un besoin serveur : ARRÊT, tu rapportes.
- R-2. Pas de deuxième copie de la règle : le blocage du Calendrier et celui de « Ma salle » passent par le MÊME code d'appel et de lecture d'erreur (extrais-le si nécessaire, sans changer le comportement de « Ma salle », mesuré par ses tests existants inchangés). Un jour qui porte une réservation ou une demande se comporte comme aujourd'hui dans « Ma salle » (refus du serveur lu comme un refus, R-4 de D362).
- R-3. La table côté Pro de D362 reçoit la ligne de ce geste (capacité `agenda`, écrire) ; sa garde de source contre la table serveur reste verte. Un employé VOIT le geste ; la couche éteinte, le compte commun le voit aussi.
- R-4. Rouges d'abord : unitaires (le geste présent pour un employé et un Manager, absent nulle part) ; e2e : un EMPLOYÉ créé par l'API (patron D362) bloque puis débloque une date depuis le Calendrier, et le jour apparaît bloqué dans le Calendrier ET dans « Ma salle » du Manager ; un jour réservé refuse.
- R-5. Textes FR ET AR sous la porte de parité ; clés arabes neuves listées « à relire par un humain » ; si un texte de « Ma salle » convient, il est réemployé.
- R-6. HORS lot : L36-4e, L36-3c (dont ME-15), le mode lecture de la fiche de salle, `staff-lock.test.tsx` instable sous charge (backlog, D362), le nom d'utilisateur dans les rapports d'audit (backlog : le masqueur doit aussi passer sur la sortie des audits — dis-le si c'est faisable sans toucher l'outil d'audit lui-même).

3. FORME
Comme D362 : table seule au premier commit (harnais par chemin complet) ; lecture adverse avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant ; rouges avant code ; neutralisation/neutralize-r65.py ; lancer-touchees.py sur le même arbre que les portes ; journaux masqués ; audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`). Push ; si GitHub refuse, Ko pousse lui-même, puis fetch et vérification.
- Ordre des rangs : « RANG 65 : CLOS », puis « RANG 66 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4e, la gestion des membres).
- Gestes de Ko : bloquer et débloquer une date depuis le Calendrier en Manager (jouable dès maintenant sur sa base, après la préparation de docs/preuves/D361/scenarios-ko.md § 0) ; en employé : au lot e. Écrits dans docs/preuves/D363/scenarios-ko.md.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
