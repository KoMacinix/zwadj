# D372 — lecture adverse du lot MFA-1, AVANT les rouges et avant tout `.md` d'autorité

**Par la session elle-même, pas à froid** (S-427, ratifiée ; la session B reste en pause, D336, et due à la reprise des certifications, D332). Elle cherche ; elle ne prouve pas l'absence de défaut.

**Lu pour cette lecture** : `docs/preuves/D371/cadrage.md` en entier ; la consigne (`consigne.md`) ; `apps/api/src/config/env.ts` ; `apps/api/src/admin/first-admin.ts`, `apps/api/prisma/promote-first-admin.ts`, `apps/api/test/int/first-admin.int-spec.ts` ; `apps/api/prisma/rotate-staff-pins.ts` et `apps/api/src/staff/staff-pin-rotation.ts` ; `apps/api/src/account/account-deletion.service.ts` (l'approbation) ; `apps/api/prisma/schema.prisma` (`User`, `RefreshToken`, `AuditLog`) ; la dernière migration (`20261205100000_…`) et celle de la couche du personnel (conventions de nommage) ; `apps/api/test/int/migration-non-empty.int-spec.ts` (ses blocs L35-3, L36-3a-1, L36-3c) ; `apps/api/test/int/setup-env.ts`, `e2e/playwright.config.ts` (les valeurs d'essai du secret du PIN) ; `apps/api/src/common/admin-audit.ts`.

**Ce qui revient à MFA-1** (consigne, R-2) : MD-1 à MD-5, MD-14 en partie, MD-16, MD-17, la limite 12. Chaque constat dit : **tenu** (le dessin du cadrage suffit), **corrigé** (le lot change le dessin, et le dit), ou **ouvert** (le lot ne peut pas le fermer ; il l'écrit).

---

## LA-1 — ⛔ OUVERT, et c'est la question du rapport : « suppression du facteur, version incrémentée » est contradictoire

R-5 demande à `admin:mfa-reset` « suppression du facteur, version incrémentée ». Le cadrage § 3 place la **version** sur la ligne du facteur (`admin_mfa_factors.version integer NOT NULL DEFAULT 1`), et § 2.5 dit que le script « supprime le facteur ». **Une ligne supprimée n'a plus de version à incrémenter**, et la ligne d'un facteur réinscrit (MFA-3) **renaît à `DEFAULT 1`**.

**Conséquence, quand MFA-2 posera la claim `mfa` = version** : un jeton d'accès émis AVANT une remise à zéro (version 1) redevient valable dès la réinscription (version 1 de nouveau), pour le reste de ses quinze minutes. C'est exactement MD-13 (« remise à zéro ⇒ 403 au geste suivant ») qui se rouvre dans le cas « remise à zéro PUIS réinscription en moins de quinze minutes ».

**Ce que MFA-1 peut faire sans sortir du cadrage § 3** (R-4 : « toute autre colonne ou table = ARRÊT ») : supprimer le facteur (ce que le cadrage dit) et révoquer les jetons de rafraîchissement. **Ce qu'il ne peut pas faire** : rendre la version monotone à travers une suppression — il faudrait (a) une séquence pour la valeur par défaut de `version` (un objet SQL de plus, hors du § 3 : DR8, Ko), ou (b) que la claim de MFA-2 porte aussi la date d'inscription (`enrolled_at`, déjà au § 3), ou (c) que la remise à zéro garde la ligne (rendue inutilisable) au lieu de la supprimer.
⇒ **Décision de la session pour ce lot** : le script **supprime** le facteur (le cadrage) et **n'écrit aucune version** ; la ligne de journal porte la version supprimée (`before.version`). **La question est posée à Ko au rapport** ; elle ne bloque pas MFA-1 (aucun jeton ne porte de claim avant MFA-2), elle bloque MFA-2. Écrit dans les modes (`modes-de-defaillance.md`, MD-13-R).

## LA-2 — CORRIGÉ : où se décident la pause et le verrou (MD-3)

Le cadrage dit : « tentative réservée avant d'être vérifiée, par compte, atomique ; pause de 15 min après 5 échecs ; verrou dur après 10 ». Il ne dit pas **quand** la pause se pose. Deux lectures :
1. la pause se pose quand l'**échec** est enregistré (après la vérification). Alors, pour que vingt vérifications parallèles n'en comptent que cinq, la réservation doit refuser à `failed_count = 5` tant que la pause n'est pas posée — et une requête **interrompue** entre sa réservation et l'enregistrement de son échec laisse `failed_count = 5` **sans pause** : le compte est fermé pour toujours, sans ligne de journal, jusqu'à `admin:mfa-reset`.
2. la pause se pose **par la réservation qui porte le compteur à 5** ; un succès l'efface. Une requête interrompue laisse une pause qui **expire seule**.

⇒ **(2) est retenu** : elle tient « vingt ⇒ exactement cinq » (la sixième réservation trouve la pause) et ne fabrique pas de compte fermé sans trace. **Le verrou, lui, se pose à l'ÉCHEC** (patron D356 : « le PIN juste du troisième essai doit entrer » — ici, le code juste du dixième). ⚠ **Reste écrit** : une requête interrompue entre la dixième réservation et l'enregistrement de son échec laisse `failed_count = 10` sans `locked_at` : la réservation refuse (le compteur est au plafond), aucune ligne `mfa.lock` n'est écrite ; `admin:mfa-reset` rouvre. Limite écrite, non fermée.
⇒ **La règle vit dans UN module pur** (`mfa-attempts.ts` : `decideReservation`, `decideFailure`) ; l'adaptateur lit la ligne **sous `FOR UPDATE`**, à l'heure de la base, et écrit ce que le module décide.

## LA-3 — CORRIGÉ : « le drapeau levé » ne doit pas pouvoir mentir (MD-17, S-418)

S-418 (ratifiée) : « en production, exigé explicitement ET refusé s'il n'est pas `true` ». **Après MFA-1 seul**, rien ne lit le drapeau : une production à `ADMIN_MFA_ENFORCED=true` **démarrerait sans aucune MFA**, et le drapeau dirait le contraire. C'est le défaut que l'invariant « un défaut de configuration ne fait rien » combat dans l'autre sens : **croire une protection active**.
⇒ **Décision de la session** : tant que la vérification n'est pas codée (MFA-2 à MFA-4), `ADMIN_MFA_ENFORCED=true` **est refusé au démarrage, partout**, en le disant (une constante d'`env.ts`, `ADMIN_MFA_ENFORCEMENT_AVAILABLE = false`, que le lot qui code la vérification passera à `true`). En production, `false` est refusé (S-418) et `true` aussi : **aucune production ne démarre** — c'est la traduction mécanique de D-7 (« elle BLOQUE tout déploiement »), sans attendre MFA-4. En développement, rien ne change (absent ou `false`).

## LA-4 — TENU : la clé (MD-4, MD-19, R-1)

Une seule clé maîtresse (S-419) ; deux clés **dérivées** par HKDF-SHA-256 à `info` distincts (chiffrement, hachage) ; AES-256-GCM, nonce aléatoire de 12 octets, étiquette de 16 octets **concaténée au chiffré** (le § 3 n'a pas de colonne pour elle : `secret_ciphertext` = chiffré ‖ étiquette, écrit dans le module) ; **donnée authentifiée = un tableau sérialisé** `["zwadj.admin-mfa.secret.v1", identifiant du compte, version de clé]` (patron de D357 : jamais une concaténation). **Ajout** : la clé doit être un base64 **canonique** de **32 octets exactement** — `Buffer.from(…, "base64")` accepte silencieusement des caractères parasites et une longueur fausse ; le refus ne répète **jamais** la valeur. Un déchiffrement qui échoue rend `null`, jamais une exception qui emporterait le secret dans une trace.

## LA-5 — TENU, PRÉCISÉ : le rejeu (MD-1) et le temps (MD-2, R-3)

`last_used_step` ne peut qu'augmenter : l'écriture du succès est un check-and-set (`… WHERE last_used_step IS NULL OR last_used_step < $pas AND version = $v AND locked_at IS NULL`, compte = 1 exigé). **Précision** : le vérificateur pur calcule **les trois** codes de la fenêtre (−1, 0, +1) **à chaque appel** et compare chacun par `timingSafeEqual` sans sortie anticipée ; un code d'un autre format est comparé à un code factice de même longueur (aucune branche plus courte). L'instant est un **paramètre** ; l'adaptateur le lit **de la base** (`now()` rendu avec la ligne réservée). Les tests se placent sur des **bornes de pas**.

## LA-6 — TENU : le code de secours (MD-5)

Consommation `UPDATE … SET used_at = now() WHERE user_id = … AND code_hash = … AND used_at IS NULL`, compte = 1 ; le haché est un HMAC lié au **compte** et à la **finalité** (un code de secours n'est jamais un code d'inscription). **Précision** : la consommation et la remise à zéro du compteur sont dans **une** transaction ; si le facteur a changé entre-temps (version), **rien** n'est consommé.

## LA-7 — CORRIGÉ : le code d'inscription de `admin:promote` (R-5, Q4 c)

1. **« Un seul vivant par compte »** : un index unique PARTIEL `WHERE consumed_at IS NULL`. Un code **expiré non consommé** reste « vivant » pour l'index : délivrer un code neuf **efface d'abord** les codes non consommés du compte, dans la transaction qui insère le neuf. Deux délivrances simultanées : l'une échoue sur l'index (rien n'est écrit pour elle), **jamais deux codes vivants**.
2. **Le § 3 ne donne pas d'identifiant à `admin_mfa_enrollment_codes`** (« `user_id` ; `code_hash` ; `expires_at` ; `consumed_at` ») et l'index partiel empêche `user_id` d'être une clé primaire (plusieurs codes consommés par compte). ⇒ **clé primaire composite `(user_id, code_hash)`** : aucune colonne de plus (R-4).
3. **Un compte déjà ADMIN qui A un facteur confirmé** : un code d'inscription ne lui servirait qu'à remplacer son facteur sans remise à zéro. ⇒ **aucun code n'est délivré** ; le script le dit et renvoie à `admin:mfa-reset` (décision de la session).
4. **La trace** : délivrer un code est un acte qui écrit une ligne porteuse d'un haché ; il s'écrit une ligne `mfa.enrollment_code_issue` (acteur `SCRIPT`, aucun code ni haché) dans la même transaction. Le cadrage ne listait pas cette action (§ 3, `audit_logs`) : **ajout de la session**, aucune colonne.
5. **Le code s'affiche une fois** : rendu par la fonction, imprimé par l'enveloppe, jamais écrit ailleurs ; la base n'en a que le haché. **Mesuré par un test qui joue l'enveloppe en sous-processus** contre la base d'intégration (le haché en base correspond au code imprimé).

## LA-8 — CORRIGÉ : `admin:mfa-reset` sur un compte qui n'est pas ADMIN

Le patron (`staff:rotate-pins`) agit sur tous les membres ; celui-ci agit sur **un** compte désigné par son adresse. Révoquer les sessions d'un compte CLIENT ou PRO par erreur de frappe serait un effet sans rapport avec la MFA. ⇒ **refus `NOT_ADMIN`** (rien n'est écrit). Les lignes d'un ancien administrateur rétrogradé ne servent à rien (aucune route ne les lit) ; l'anonymisation les efface (LA-10).

## LA-9 — TENU : MD-16 (l'acte et sa trace dans la même transaction)

Mesuré par échec forcé : un déclencheur d'insertion sur `audit_logs` (filtré sur l'action) fait échouer la consommation d'un code de secours, le verrou, la remise à zéro, la délivrance d'un code d'inscription ; l'acte ne doit pas avoir eu lieu. ⚠ **La ligne `mfa.verify_failed`** est écrite dans la transaction qui **enregistre** l'échec (et pose le verrou au dixième) ; le compteur, lui, a été incrémenté par la **réservation** (LA-2) — c'est voulu (la réservation doit tenir sans attendre la vérification), et écrit.

## LA-10 — TENU, PRÉCISÉ : la limite 12 (1 e)

L'approbation d'une suppression **efface** les lignes des cinq tables du compte **dans sa transaction** (après l'anonymisation, avant la ligne de journal). ⚠ **C'est un `DELETE` dans un service dont la règle 1 dit « jamais de `DELETE` SQL »** : la règle vise `User`, `ProProfile`, `Venue` (« commissions dues et historique de réservations doivent survivre ») ; un secret chiffré n'est pas de l'histoire — c'est la réponse de Ko (1 e). Écrit dans le service, à côté de la règle. Une garde de SOURCE exige l'appel dans la transaction d'approbation ; un test d'intégration le mesure (un compte avec facteur, codes, défi, inscription en cours et code d'inscription : zéro ligne après l'approbation).

## LA-11 — TENU : MD-14 (la moitié de MFA-1)

En MFA-1, aucune route ne rend rien ; les seules sorties d'un secret sont : le code d'inscription **imprimé une fois** par le script (LA-7, 5) ; **rien d'autre**. Les codes de secours sont générés par un module pur (MFA-3 les rendra). Garde de SOURCE : aucun `console` ni journal dans `apps/api/src/mfa/` ; le script de remise à zéro n'imprime aucun haché.

## LA-12 — TENU : R-6 (« drapeau fermé = rien ne change »)

Aucun module Nest, aucun fournisseur, aucune route : l'application ne charge **aucun** fichier de `apps/api/src/mfa/` hors l'appel d'effacement de l'anonymisation (LA-10) — qui ne s'exécute qu'à une approbation. **Ce qui change pour l'existant** : (1) l'API refuse de démarrer sans `MFA_ENCRYPTION_KEY` (R-1, voulu) ; (2) l'approbation efface des lignes qui n'existent pour aucun compte aujourd'hui ; (3) `admin:promote` délivre un code (voulu, R-5). La preuve : les intégrations et e2e EXISTANTES vertes **sans modification**, hors `first-admin.int-spec.ts` et `migration-non-empty.int-spec.ts` (déclarés) et les fichiers de configuration qui posent la valeur d'essai.

---

**Bilan** : 12 constats — 4 corrigés (LA-2, LA-3, LA-7, LA-8), 7 tenus (dont 3 précisés), **1 ouvert** (LA-1, la question du rapport). Rien n'exige une colonne ou une table hors du § 3.
