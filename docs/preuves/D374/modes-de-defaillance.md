# D374 — les modes de défaillance de MFA-2, écrits AVANT les rouges (consigne R-2 ; D126 : « un mode qui n'y est pas ne se code pas »)

Sources : `docs/preuves/D371/cadrage.md` § 4 (MD-6, MD-10 à MD-13, MD-15, MD-20) et la lecture adverse de ce lot (`lecture-adverse/lecture-adverse.md`, LA-1 à LA-18). Pour chaque mode : ce que le code fera, le test qui le prouve (rouge d'abord contre `31c8c3d`), et la cible du harnais `neutralisation/neutralize-r76.py` qui le neutralise (lecture R1 : `AssertionError`).

Légende des tests : **[int]** `apps/api/test/int/admin-mfa-login.int-spec.ts` (PostgreSQL réel, drapeau levé par `createTestApp({ adminMfaEnforced: true })`) ; **[ses]** `apps/api/src/mfa/mfa-session.spec.ts` (module pur) ; **[acc]** `apps/api/src/auth/admin-access-mfa.spec.ts` (verdict pur du garde) ; **[cli]** `packages/api-client/src/auth-client.test.ts` ; **[pro]**, **[client]** les tests des deux `auth-context`.

| id | scénario | ce que le code fait | test | cible |
|---|---|---|---|---|
| **MD-A** | drapeau levé, un ADMIN donne son mot de passe | aucun jeton, aucun cookie ; un défi (le HACHÉ du jeton seul en base), 5 min à l'heure de la base, finalité `VERIFY` (facteur) ou `ENROLL` (sans), « se souvenir » copié | [int] ; [ses] la décision « défi requis » | retirer le défi au login |
| **MD-A2** | un CLIENT ou un PRO, drapeau levé | la session d'aujourd'hui, jamais un défi | [int] ; [ses] | la décision étendue à tout rôle |
| **MD-B** | drapeau FERMÉ | login identique (jeton, cookie, aucune ligne de défi) ; `verify` rend `MFA_INVALID` ; le garde n'exige aucune claim ; les intégrations et l'e2e existantes vertes SANS modification | [int] ; les portes | la décision ignore le drapeau |
| **MD-10** | défi inconnu, expiré, consommé, d'une autre finalité (`ENROLL`), ou du compte A avec le code de B | le MÊME 401 `MFA_INVALID` | [int] (cinq bras) | retirer `expires_at > now()` ; retirer `consumed_at IS NULL` ; retirer la finalité |
| **MD-11** | oracle | corps identiques À L'OCTET sur chaque refus ; un calcul (réel ou factice) payé par issue | [int] corps ; [ses] compte du calcul | retirer le calcul factice |
| **MD-12** | vingt `verify` parallèles du même couple | UNE ligne `refresh_tokens` | [int] | retirer la condition du check-and-set de consommation |
| **MD-1R** | le même code TOTP, deux défis, même fenêtre | le second refusé (pas déjà servi) | [int] | (MFA-1 : `recordTotpSuccess`) — rejouée, non mutée ici |
| **MD-G** | le budget du défi (5) | la tentative se RÉSERVE avant la vérification ; au sixième essai même le bon code est refusé | [int] | retirer `attempts < 5` |
| **MD-F** | le compte rétrogradé ou suspendu entre login et vérification | `MFA_INVALID`, aucune session | [int] ; [ses] | retirer la relecture du compte |
| **MD-6 a** | un CLIENT connecté, promu ADMIN, renouvelle (drapeau levé) | 401 `UNAUTHENTICATED`, aucun cookie | [int] (rouge contre `31c8c3d`) ; [ses] | retirer le refus du renouvellement |
| **MD-6 b** | un ADMIN vérifié renouvelle | accepté ; `mfa_verified_at` COPIÉ sur la ligne neuve ; le jeton porte la claim | [int] | retirer la copie |
| **MD-6 c** | renouvellement GRACIÉ d'une ligne d'ADMIN sans preuve | 401, même refus | [int] | le refus placé après la grâce |
| **MD-6 d** | ADMIN par Google | `GOOGLE_ACCOUNT_NOT_CLIENT` (inchangé) | [int] | — (aucun code neuf) |
| **MD-6 e** | ligne dont la preuve PRÉCÈDE le facteur courant (LA-4) | 401 | [int] ; [ses] | retirer la comparaison des dates |
| **MD-13** | jeton émis avant une remise à zéro et une réinscription — version différente, OU même version et date différente (LA-1 b) | 403 `FORBIDDEN` au geste suivant | [int] (deux bras) ; [acc] | retirer la comparaison de la version ; de la date |
| **MD-I** | jeton ADMIN SANS claim (émis drapeau fermé, ou forgé sans preuve) sur une route ADMIN, drapeau levé ; facteur absent | 403 | [int] ; [acc] | le verdict n'exige plus la claim |
| **MD-C** | R-4 : la relecture du garde | UNE requête par appel sur une route ADMIN ; AUCUNE sur une route sans ADMIN | [int] journal des requêtes ; pièce `mesures/requetes-garde.txt` | — (mesure) |
| **MD-15** | panne de la base à l'émission de la session | 500 ; ZÉRO ligne `refresh_tokens` ; le défi NON consommé (une transaction, LA-5) | [int] (déclencheur qui refuse l'insertion) | consommation et insertion hors de la même transaction |
| **MD-20** | l'union ignorée par un consommateur | les types : un défi n'a pas `accessToken` ; le client d'API ne garde aucun jeton sur un défi ; le Pro et le client refusent un défi (aucune session) | [cli], [pro], [client] ; `tsc` | le client garde le jeton d'un défi ; un consommateur ouvre la session |
| **MD-J** | le jeton de défi en clair | seul le haché est stocké ; le jeton n'apparaît dans aucune ligne | [int] (`SELECT *` des défis) | stocker le jeton brut |

**Ce qui n'est PAS un mode de ce lot** (R-7) : l'inscription (MFA-3, défi `ENROLL` refusé à `verify`), les écrans (MFA-4), le code avant l'approbation (MFA-5), le plafond de session d'un administrateur, la fenêtre « pendant une action », les jetons client et pro d'un compte suspendu.

**Écrit pour ne pas se lire comme tenu** : la latence n'est pas égalisée entre un défi inconnu et un code faux (LA-7) ; les codes de secours perdants d'une course sont brûlés (LA-6) ; l'e2e ne joue pas le chemin levé (LA-18, imposé par R-1) ; un jeton d'avant la levée ouvre les routes sans `@Roles` jusqu'à son expiration (LA-16).
