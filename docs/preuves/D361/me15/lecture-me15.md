# D361 — ME-15, mesurée dans un navigateur (consigne du rang 63, R-4) — la lecture

**Ce qui a été joué** : `docs/preuves/D361/me15/me15-deconnexion.e2e.ts` (empreinte sha256 `640fe434a9ae9045b0c7dcafcd6805e053e530f8b67d0d130762e69796faecbd`), copié sous `e2e/specs/zz-d361-me15-deconnexion.e2e.ts` le temps du jeu puis retiré (vérifié : « copie retirée : True »), par `docs/preuves/D361/me15/jouer-me15.py`, le 30/11/2026, poste sur secteur (`BatteryStatus` = 2), Chromium de Playwright, la pile e2e démarrée par Playwright (API compilée, Pro et Client en serveurs de développement), base jetable `zwadj_e2e`. La couche est allumée par l'API (un moyen de la mesure) ; le code du lot est en place (commit du code avant la mesure). Sortie : `sortie-me15.txt`, MASQUÉE (4 jetons de vérification d'une base jetable, 1 occurrence du nom d'utilisateur), code de sortie 0, `3 passed` (le préchauffage et les deux bras).

## Ce qui est mesuré

| bras | le geste | prédiction (règle des portes, § 4, écrite avant) | mesuré |
|---|---|---|---|
| **(a) la fenêtre** | le Manager actif ; `POST /api/v1/pro/staff/logout` (K-16) interrompu par le navigateur de test ; « Quitter ce poste » ; le compte de la salle se déconnecte ; le MÊME compte se reconnecte sur le MÊME navigateur (formulaire de connexion de l'app) | l'application s'ouvre comme le Manager, sans PIN ; K-17 rend le Manager | **conforme** : l'en-tête de l'application est visible, aucun champ de PIN, aucun « Me connecter avec mon mot de passe », aucun « Profil du personnel » ; le menu du compte offre « Verrouiller » (l'écran tient le Manager pour actif) ; K-16 a été tenté UNE fois ; **K-17 rend `Responsable me15`** |
| **(b) le témoin** | le même chemin, K-16 laissé passer | l'écran du choix du membre et du PIN ; K-17 ne rend aucun membre | **conforme** : le champ du PIN est visible, l'en-tête de l'application est caché ; **K-17 rend `member: null`** |

## Ce que cela veut dire

**La fenêtre est RÉELLE** (LC-8 était une lecture, c'est maintenant une mesure) : `/auth/logout` du compte de la salle **ne ferme pas** la session du membre du personnel ; si K-16 échoue au moment de « Quitter ce poste » (réseau coupé, serveur qui ne répond pas), **quiconque se reconnecte au même compte de salle, sur le même navigateur, se retrouve dans l'application au nom du membre précédent, sans PIN** — jusqu'à dix minutes sans activité (douze heures au plus). Le bras (b) montre que le chemin normal la ferme : c'est K-16, appelé d'abord par « Quitter ce poste » (S-303), qui tient — pas la déconnexion du compte. **Fermer le navigateur sans « Quitter ce poste »** laisse la même fenêtre (non joué ici : le cookie de session survit dans un profil de navigateur qui le garde ; c'est la limite écrite du cadrage, ME-15).

## Ce que ce lot n'en fait pas

**Rien n'est corrigé** (R-4, R-7) : la correction est côté serveur — `/auth/logout` qui ferme la session du personnel et efface son cookie (`end_reason = LOGOUT` existe, sans migration) — c'est le lot **L36-3c**, pas encore arbitré. L'avertissement est écrit **en tête** de `docs/preuves/D361/scenarios-ko.md` pour que Ko le sache avant ses essais. La mesure n'entre pas dans la suite e2e (un test de la suite qui EXIGE un défaut rougirait le jour où on le corrige) : quand L36-3c sera codé, ce bras (a) est le rouge tout prêt de son lot.
