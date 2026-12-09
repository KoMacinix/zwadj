# D377 — rang 79 — table d'ouverture

Lot : **MFA-5, le code de la MFA avant l'approbation irréversible d'une suppression de compte** — (1) le corps de `POST /admin/deletion-requests/:id/approve` gagne **`mfaCode`**, obligatoire **drapeau levé**, vérifié par **le même vérificateur** que la connexion (même réservation sous verrou, même protection contre le rejeu, même compteur de pause et de verrou ; un code de secours est accepté et consommé) **avant** la transaction d'approbation ; (2) une ligne d'audit `mfa.stepup` (ni code, ni haché) écrite **dans** la transaction d'approbation, seulement si l'approbation a lieu ; (3) dans l'application Pro, la boîte de confirmation de l'approbation gagne le champ du code ; (4) `ADMIN_MFA_STEPUP_AVAILABLE` passe à `true`. **Drapeau fermé : l'approbation est identique à aujourd'hui.**

## A. Le départ

- **SHA de départ** : `ae25ba04ecf34bb447487518021943c24afd655d` (clôture de D376), relevé par `git rev-parse HEAD` et `git rev-parse origin/main` (identiques, après `git fetch`), arbre propre, 0 stash, branche `main`.
- **Numéro** : D377, à prendre en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D376 ; relevé à l'ouverture).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 78 CLOS SUR LE CODE (D376) ; compteur POUR MÉMOIRE CINQUANTE-SIX ; « RANG 79 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat MFA-5) ; `ADMIN_MFA_ENFORCEMENT_AVAILABLE = true`, `ADMIN_MFA_STEPUP_AVAILABLE = false` exigée en production (lu dans `apps/api/src/config/env.ts`). **Aucun écart.**
- **Poste à l'ouverture** (09/12/2026) : sur secteur (`Win32_Battery.BatteryStatus` = 2, charge 100 %), RAM libre 7 923 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node` ; Docker Desktop (démon 29.10.1) ET `zwadj-db` en marche (« Up 8 hours »), **non démarrés par la session**. Aucune lecture, aucune écriture de la base de Ko ni d'un `.env`.
- **Ce que la consigne décide** (texte : `consigne.md`) : **1 a** — rang 79 = MFA-5 tel que le cadrage § 6.2 et MD-8 le délimitent ; lot de code, il compte (D283) : CINQUANTE-SIX → CINQUANTE-SEPT ; **1 b** — le champ `mfaCode` au corps d'`approve`, « et rien de plus » (CLAUDE.md : nouveau contrat) ; **1 c** — S-484 à S-491 ratifiées par adoption ; **1 d** — `r45` hors lot ; **R-1** méthode RENFORCÉE ; **R-2** aucune anonymisation sans un code vérifié dans la même requête ; **R-3** « session ouverte, aucun code ⇒ refus, rien d'écrit » ; **R-4** l'écran ; **R-5** la constante à `true`, D-7 « codée, levée à la condition des gestes de Ko » ; **R-6** les campagnes touchées ; **R-7** le hors-lot.
- **Aucune migration** : `mfa.stepup` est une ligne d'`audit_logs` (aucune colonne de plus) ; le constructeur `mfaStepUpEntry` existe depuis D372. Un besoin de colonne = ARRÊT (DR8).
- **Contrats** : le champ `mfaCode` du corps d'`approve` et ce que le client d'API en fait, RIEN de plus. `reject` et `list` ne changent pas (le schéma du rejet reste strict : une clé `mfaCode` y reste refusée).
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; une migration, un contrat au-delà de `mfaCode`, une ligne d'`apps/client` ⇒ arrêt ; poste sur batterie ⇒ aucune commande du lot (R-9 de D340) ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée AVANT le commit du fichier qu'elle couvre.
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (AVANT toute passe), la lecture adverse, les modes de défaillance ; (3) les tests ; (4) les pièces des rouges, lues contre `ae25ba0` (AVANT le premier commit de code) ; (5) le code ; (6) l'e2e et le harnais ; (7) les pièces d'après le code ; (8) l'arbitrage de Ko, première écriture d'autorité, seule ; (9) les écritures de clôture ; (10) le contrôle de fin de lot. Les audits de secrets (a) et (b) AVANT les commits de pièces qu'ils couvrent.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code de production — l'API** :

```
apps/api/src/config/env.ts
apps/api/src/mfa/mfa-session.ts
apps/api/src/auth/admin-mfa-login.service.ts
apps/api/src/auth/auth.module.ts
apps/api/src/auth/auth.service.ts
apps/api/src/auth/mfa-invalid.ts
apps/api/src/account/account-admin.controller.ts
apps/api/src/account/account-deletion.service.ts
```

- `env.ts` : `ADMIN_MFA_STEPUP_AVAILABLE` passe à `true` (R-5) ; les commentaires disent ce qui était vrai AVANT. `apps/api/.env.example` n'est PAS touché (aucune variable neuve).
- `mfa-session.ts` (module PUR, déjà dans la liste fermée de la garde de source de `src/mfa/`) : la décision de l'étape supplémentaire — drapeau fermé : aucun code demandé, aucun code lu ; drapeau levé : code absent ⇒ refus SANS réservation (un calcul factice est payé) ; code présent ⇒ vérifié par `verifyCodeWithClaim` (le MÊME chemin que la connexion) ; verdict `{ ok, verified }`.
- `admin-mfa-login.service.ts` : une méthode `stepUp(userId, code)` qui câble les ports (le magasin, les clés, le drapeau — les mêmes que la connexion). `auth.module.ts` : `AdminMfaLoginService` est **exporté** (aucun fournisseur neuf). `mfa-invalid.ts` (neuf) : **UNE formule** du 401 `MFA_INVALID` ; `auth.service.ts` la rappelle au lieu de la porter (même corps à l'octet, aucune copie).
- `account-admin.controller.ts` : le corps d'`approve` est validé par le schéma neuf ; l'identifiant passé au vérificateur est celui de l'ADMIN du jeton, jamais celui du sujet de la demande. `account-deletion.service.ts` : `approve` vérifie AVANT d'ouvrir la transaction ; `mfa.stepup` s'écrit DANS elle, après la ligne d'approbation, seulement si un code a été vérifié ; le contrôle de statut reste le check-and-set de D350.
- `apps/api/src/account/account.module.ts` n'est PAS touché (`AuthModule` est déjà importé).

**Le code de production — les paquets** :

```
packages/types/src/account.ts
packages/api-client/src/admin-client.ts
```

- `account.ts` : `deletionApproveSchema` (la note facultative et `mfaCode` facultatif, `.strict()`, la borne du code est celle du schéma de la connexion, jamais recopiée) ; `deletionDecisionSchema` (le rejet) ne change pas. `admin-client.ts` : `approveDeletion(requestId, decisionNote?, mfaCode?)` ; sans code le corps est inchangé ; `rejectDeletion` ne porte jamais de code.

**Le code de production — l'application Pro** :

```
apps/pro/src/admin/deletion-requests-page.tsx
apps/pro/src/admin/approve-deletion-dialog.tsx
apps/pro/src/admin/stepup-errors.ts
apps/pro/src/admin/admin-texts.ts
apps/pro/src/admin/admin.css
```

- `approve-deletion-dialog.tsx` (neuf) : la boîte de confirmation de l'approbation, **dans l'application Pro** (`@zwadj/ui` n'est PAS touché : son `ConfirmDialog` ne porte pas de champ) ; elle dit l'irréversible, nomme le nombre de salles, et **le champ du code n'y paraît que lorsque le serveur l'a exigé** (le client ne connaît pas le drapeau et aucun contrat ne l'expose) ; la saisie passe par `checkMfaCode` (le module de MFA-4, importé). `stepup-errors.ts` (neuf, pur) : reconnaît un 401 `MFA_INVALID` ; tout autre refus de l'approbation reste celui de D350. `deletion-requests-page.tsx` : la boîte reste OUVERTE sur un refus de code ; « fait » ne s'affiche qu'à la réponse. `admin-texts.ts` : les textes neufs, en français seul (exemption D-2). `admin.css` : la mise en page de la boîte, propriétés logiques.

**Les tests — neufs** :

```
apps/api/test/int/admin-mfa-stepup.int-spec.ts
apps/pro/src/admin/approve-deletion-dialog.test.tsx
apps/pro/src/admin/stepup-errors.test.ts
```

**Les tests — existants, modifiés (déclarés)** :

```
apps/api/src/mfa/mfa-session.spec.ts
apps/api/src/account/account-deletion.service.spec.ts
apps/api/src/config/env.spec.ts
packages/api-client/src/admin-client.test.ts
apps/pro/src/admin/deletion-requests-page.test.tsx
apps/pro/src/admin/admin-texts.test.ts
```

- `account-deletion.service.spec.ts` : le constructeur gagne le port du second facteur (un double) ; les cas existants passent drapeau FERMÉ, inchangés. `env.spec.ts` : « la production refuse de démarrer en nommant la seconde constante » (D376) change de cause ; elle démarre quand les DEUX constantes sont levées, et refuse toujours quand l'une manque. `mfa-session.spec.ts` : les cas de l'étape supplémentaire. Les intégrations d'avant (`account-deletion-race`, `admin-audit`, `admin-moderation`, `admin-live-role`) ne sont PAS modifiées : drapeau fermé, l'approbation est identique.
- **Le test de contrat** `contract-api-client.int-spec.ts` n'est pas modifié : le chemin d'`approve` est inchangé, seul le corps gagne une clé.

**L'e2e** :

```
e2e/specs/r79-mfa-approbation.e2e.ts
e2e/specs/r50-salle-publiee.e2e.ts
e2e/specs/r52-administration.e2e.ts
e2e/fixtures/mfa-admin.ts
```

- `r79-mfa-approbation.e2e.ts` (neuf) : approuver SANS code (refusé, la demande reste en attente, le compte reste actif), puis AVEC un code (approuvée, le compte ne se connecte plus). `r50` et `r52` approuvent une suppression : l'API de l'e2e tourne drapeau LEVÉ, ils fournissent désormais un code (un code de secours, ou le code du pas suivant) ; **aucune autre assertion ne change**. `mfa-admin.ts` : seulement ce que ces specs exigent de l'assistant, s'il en exige.

**Le harnais** :

```
neutralisation/neutralize-r79.py
```

- **Les campagnes touchées** : leur liste n'existe qu'après la désignation. `lancer-touchees.py` est aveugle aux `.py` (S-448) : la liste est COMPLÉTÉE À LA MAIN (R-6) — `adm1`, `adm2`, `r72`, `r74`, `r76`, `r77`, `r78` en tête, jouées EN ENTIER. Une ancre périmée = **extension de la table AVANT** la modification du harnais concerné, la faute mutée inchangée.

**Les pièces d'ouverture** :

```
docs/preuves/D377/table-ouverture.md
docs/preuves/D377/consigne.md
docs/preuves/D377/regle-portes.md
docs/preuves/D377/lecture-adverse/lecture-adverse.md
docs/preuves/D377/modes-de-defaillance.md
```

**Les rouges contre `ae25ba0`** (D334, 5) — **CONDITIONNELS** (leurs noms exacts dépendent de ce que les tests neufs produisent) :

```
docs/preuves/D377/rouges/jouer-rouges.py
docs/preuves/D377/rouges/lire-rouges.py
docs/preuves/D377/rouges/avant-api.txt
docs/preuves/D377/rouges/avant-pro.txt
docs/preuves/D377/rouges/lecture-lire-rouges.txt
docs/preuves/D377/rouges/lecture-des-rouges.md
```

**Les audits de secrets (D298)** :

```
docs/preuves/D377/audit-secrets-d377a.txt
docs/preuves/D377/tri-audit-d377a.txt
docs/preuves/D377/audit-secrets-d377b.txt
docs/preuves/D377/tri-audit-d377b.txt
```

**Les mesures et les campagnes** :

```
docs/preuves/D377/neutralisation/campagne-r79.txt
docs/preuves/D377/neutralisation/touchees.txt
docs/preuves/D377/neutralisation/couverture-py.txt
docs/preuves/D377/mesures/etat-machine.txt
docs/preuves/D377/mesures/drapeau-ferme.txt
docs/preuves/D377/mesures/fenetre-retrogradation.txt
```

- Les journaux de chaque campagne et de chaque porte (`neutralisation/…`, `portes/…`) : **CONDITIONNELS**, chemins complets déclarés par extension dès qu'ils existent. **Tout journal versé est MASQUÉ** (codes TOTP, codes de secours, clés Base32, `otpauth://`) par l'outil de versement de D375, le masque COMPTÉ ; un audit de secrets AVANT de commiter les pièces.

**Les écritures d'autorité et la clôture** :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
docs/preuves/D377/scenarios-ko.md
docs/preuves/D377/passe-d277.txt
docs/preuves/D377/controle-fin-de-lot.txt
docs/preuves/D377/outils/controle-fin-de-lot.sh
```

- `AGENTS.md` : l'invariant de MFA-5 et les annotations des phrases périmées par ce lot (passe D277 dans les deux sens, PERMISSIONS comprises). **Écrit pour ne pas se lire comme tenu : D-7 n'est « levée » dans aucun fichier** (R-5) — « MFA-1 à MFA-5 CODÉS ; D-7 levée à la condition des gestes de Ko ». `ZWADJ_BACKLOG.md` : les entrées neuves.

## C. Extensions

### Extension 1 — deux fichiers de test que les tests du lot exigent (déclarée AVANT le commit des tests qui les touchent)

```
apps/pro/src/test-support/admin-doubles.ts
packages/api-client/src/auth-client.test.ts
```

- `admin-doubles.ts` (modifié) : le faux serveur de l'administration gagne l'option `stepUp` (drapeau LEVÉ : une approbation exige `mfaCode`, jugé **à la réponse**, jamais avant — D331) ; sans l'option, rien ne change et le journal des appels garde sa forme d'avant. C'est le seul moyen d'écrire les gardes de l'écran (E5-1 à E5-9) sur un serveur honnête ; il n'était pas listé parce que la lecture de la table d'ouverture ne l'avait pas prévu.
- `auth-client.test.ts` (modifié) : un cas — un 401 `MFA_INVALID` sur une route authentifiée n'est ni rafraîchi ni rejoué (LA-4) ; `packages/api-client/src/auth-client.ts` lui-même n'est PAS touché.

### Extension 2 — les pièces des rouges que les familles jouées ont produites (déclarée AVANT le commit des pièces)

```
docs/preuves/D377/rouges/avant-client.txt
docs/preuves/D377/rouges/avant-client-premiere-passe.txt
docs/preuves/D377/rouges/avant-int.txt
```

- Les rouges ont été joués en QUATRE familles (`api`, `client`, `pro`, `int`) : la table d'ouverture ne listait que `avant-api.txt` et `avant-pro.txt` (conditionnels). `avant-int.txt` : l'intégration sur PostgreSQL réel (`admin-mfa-stepup.int-spec.ts`) ; `avant-client.txt` : la famille du client d'API **rejouée après la correction d'un littéral de MON test** (commit `0a25f34`) ; `avant-client-premiere-passe.txt` : la première passe, où `admin-client.test.ts` est tombé à la collecte (défaut du test, pas du code ; lu dans `lecture-des-rouges.md` § 3).

### Extension 3 — deux harnais de campagnes TOUCHÉES dont des ancres sont périmées par le lot (R-6 : table AVANT la modification ; déclarée AVANT le commit des fichiers qu'elle couvre)

```
neutralisation/neutralize-adm2.py
neutralisation/neutralize-r78.py
```

- Relevé (les campagnes jouées en série, journaux dans le fil de la session) : `adm2` s'arrête avant toute mesure sur « ARBRE NON CONFORME AU DÉPART : X-1, X-2, X-4, E-4 » (l'approbation ne vit plus dans `deletion-requests-page.tsx` sous la forme d'avant : la boîte est le composant `approve-deletion-dialog.tsx`, l'appel porte le code) ; `r78` sur « V-1 » (`ADMIN_MFA_STEPUP_AVAILABLE = false` n'est plus dans `env.ts` : MFA-5 la lève). **La faute mutée ne change pas** : les ancres suivent le code ; V-1 est RÉORIENTÉE (la seconde constante redevient `false` : la production refuserait de démarrer alors que MFA-5 existe) — c'est la même ligne de code, dans le sens qui est désormais la faute.
- Chaque campagne est REJOUÉE EN ENTIER après sa retouche.

### Extension 4 — les journaux des campagnes touchées, des portes et de l'e2e (déclarée AVANT le commit des pièces qu'elle couvre ; tout journal est MASQUÉ par `docs/preuves/D375/outils/verser-masque.sh`)

```
docs/preuves/D377/neutralisation/campagnes/adm1.txt
docs/preuves/D377/neutralisation/campagnes/adm2.txt
docs/preuves/D377/neutralisation/campagnes/adm2-1ere-passe-ancres-perimees.txt
docs/preuves/D377/neutralisation/campagnes/pub1.txt
docs/preuves/D377/neutralisation/campagnes/r33.txt
docs/preuves/D377/neutralisation/campagnes/r58.txt
docs/preuves/D377/neutralisation/campagnes/r72.txt
docs/preuves/D377/neutralisation/campagnes/r74.txt
docs/preuves/D377/neutralisation/campagnes/r76.txt
docs/preuves/D377/neutralisation/campagnes/r77.txt
docs/preuves/D377/neutralisation/campagnes/r78.txt
docs/preuves/D377/neutralisation/campagnes/r78-1ere-passe-ancres-perimees.txt
docs/preuves/D377/neutralisation/campagnes/r78-2e-passe-V3-V6-muettes.txt
docs/preuves/D377/neutralisation/campagnes/r78-3e-passe-V5-muette.txt
docs/preuves/D377/neutralisation/campagnes/r79.txt
docs/preuves/D377/neutralisation/campagnes/r79-1ere-passe-complete.txt
docs/preuves/D377/portes/_index.txt
docs/preuves/D377/portes/etat-machine-pendant.txt
docs/preuves/D377/portes/typecheck.txt
docs/preuves/D377/portes/lint.txt
docs/preuves/D377/portes/test.txt
docs/preuves/D377/portes/test-rejeu-1.txt
docs/preuves/D377/portes/build.txt
docs/preuves/D377/portes/test-int.txt
docs/preuves/D377/portes/test-e2e.txt
docs/preuves/D377/portes/test-e2e-2.txt
docs/preuves/D377/mesures/int-mesures.txt
```

- `campagnes/` : le journal de chaque campagne jouée EN ENTIER (les huit désignées par `lancer-touchees.py` — `adm1`, `adm2`, `r58`, `r74`, `r76`, `r77`, `r78`, `r79` —, plus `pub1`, `r33` et `r72` jouées à la main) ; les passes périmées ou muettes de `adm2` et `r78` sont gardées sous leur nom ; **les premiers journaux de `r74`, `r76` et `r77` (pré-vol rouge sur la garde de source, défaut du lot corrigé par `a9b7bf7`) ont été ÉCRASÉS par leur rejeu** : leur relevé est dans `touchees.txt`, pas en pièce brute. `r79-1ere-passe-complete.txt` : la passe complète d'avant le renommage de `decideStepUp` et le resserrement d'`env.spec.ts`.
- `portes/` : la passe de `docs/preuves/D340/portes/passe-secteur.sh` sur `50346c3` ; **la porte `test` est rouge à la passe (un test de `apps/client`, hors du lot) et verte au rejeu unique** (`test-rejeu-1.txt`) ; `test-e2e-2.txt` : la seconde passe e2e.
- `mesures/int-mesures.txt` : les cinq fichiers d'intégration (le lot et les quatre voisins NON modifiés : `account-deletion-race`, `admin-audit`, `admin-moderation`, `admin-live-role`), lignes `MESURE` comprises.
