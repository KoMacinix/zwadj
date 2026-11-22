# D358 — lecture adverse de la consigne du rang 60, contre le dépôt

Faite AVANT tout `.md` d'autorité (règle de forme, `AGENTS.md`). Chaque constat dit ce que la consigne affirme, ce que le dépôt montre, et le fichier ou la pièce qui le porte. Les numéros « M » sont ceux de `docs/preuves/D358/mesures-cadrage.txt`. Aucune affirmation n'est écrite de mémoire.

## Ce qui tient (relevé, pas supposé)

| # | la consigne dit | le dépôt dit | pièce |
|---|---|---|---|
| LA-1 | `origin/main` = `1ffd599`, arbre propre, sans stash, sur `main` | `git rev-parse HEAD origin/main` rend `1ffd5998…` deux fois ; `git stash list` : 0 ligne ; branche `main` | commandes du début de session |
| LA-2 | rang 59 CLOS (D357), compteur TRENTE-NEUF, « RANG 60 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4) | `ZWADJ_CONTINUITE.md`, lignes 5190 à 5193 et 2837 | lecture |
| LA-3 | « 45 L36-4 — personnel et PIN, écrans · NORMALE et essais de Ko (C) » | ligne 2147, texte identique | lecture |
| LA-4 | D358 est libre | `D358` dans les quatre fichiers d'autorité, texte aplati : 0, 0, 0, 0 ; dernier numéro du registre : D357 ; dernier `S-` : S-293 (6 occurrences) ⇒ **S-294** est le premier numéro libre | commandes de la session |
| LA-5 | sections D340 à D357 | une section `## … Dnnn` existe pour chacune des dix-huit (comptes : 2 ou 3 titres chacune) | commande de la session |
| LA-6 | C-1 : un PIN v1 non expiré reste « valable » | `etatDuPin` (`apps/api/src/staff/staff-account-state.ts:51-56`) ne regarde ni le format ni le haché : « a un PIN, non verrouillé, non expiré » ⇒ `VALID`. **Confirmé par lecture.** | `staff-account-state.ts` |
| LA-7 | backlog, ligne ≈ 2681 : le brouillon sur place ne porte que la salle | ligne 2681 (entrée `[PRO][L36-4]`) et 2682 (annotation de D346) ; M15 : `walkin-draft-context.tsx` mentionne un propriétaire 2 fois, `walkin-draft.ts` 0 | backlog, M15 |
| LA-8 | backlog `[PRODUIT][À ORDONNER PAR KO]` « une désactivation est définitive » | ligne 2551, entrée présente, avec son coût (migration possible, nouveau contrat) | backlog |
| LA-9 | MD-ADM-15 (refus lu comme une panne) | `ZWADJ_CONTINUITE.md`, ligne 14712 | lecture |
| LA-10 | K-14 à K-23 | dix routes (M04) ; exemptées : cinq (M05 : `/auth/me` + activer, se connecter, se connecter par PIN, l'état) | M04, M05 |

## Ce qui ne tient pas tel quel (écarts, aucun n'arrête le lot)

- **LA-11 — nom d'une garde.** La consigne écrit « garde `RequirePro` ». Le nom réel est **`RequireProSession`** (`apps/pro/src/auth/require-pro.tsx:10`) ; la garde ADMIN est `RequireAdminSession` (`require-admin.tsx`). Sans conséquence : le cadrage emploie les noms réels.
- **LA-12 — « le fichier de design, s'il existe ».** Il n'existe **pas** dans le dépôt pour ces écrans : M23, aucun fichier de maquette, de design ou `.fig` hors `docs/preuves` et `docs/history` (0). La clause « le design prime » n'a donc rien à appliquer ; le cadrage le dit et ne fabrique pas de `[ÉCART]`. Les textes de design du prototype vu par Ko ne sont pas versés.
- **LA-13 — 1 c, « SANS migration », est vrai seulement à une condition que la consigne ne nomme pas.** Le script de rotation révoquerait les sessions en écrivant `ended_at` et `end_reason`. Or `end_reason` est un type énuméré à **cinq** valeurs (`IDLE`, `LOGOUT`, `DISABLED`, `PASSWORD_CHANGED`, `PIN_LOCKED` ; migration `…staff_layer`, ligne 47) et aucune ne dit « rotation du secret ». Deux voies : **réemployer** une valeur existante (c'est faux : une session fermée par rotation serait journalisée comme « PIN verrouillé » ou « mot de passe changé »), ou **ajouter** une valeur (une migration : DR8, décision de Ko). Ce n'est pas ce lot ; l'écart est porté à l'entrée de backlog que 1 c demande, pour que le lot qui la traitera ne le découvre pas.
- **LA-14 — « ce que l'app Pro fait aujourd'hui quand la couche est posée (rien, ou un refus ?) ».** La réponse se lit en deux temps : **côté serveur**, un refus partout (401 `STAFF_SESSION_REQUIRED`, garde global fermé par défaut, relu à chaque requête) ; **côté app**, aucun fichier ne connaît le personnel (M01 : 0 sur 77 ; M09 : le code d'erreur n'est lu par aucun fichier) et le client HTTP ne rejoue que sur `UNAUTHENTICATED` (M08 : `auth-client.ts:202`), donc **pas de boucle de rafraîchissement ni de déconnexion du compte commun** sur un 401 du personnel. Ce que l'écran affiche alors n'est **pas mesuré** (aucune exécution) : le cadrage l'écrit comme inférence.
- **LA-15 — l'écran du propriétaire n'a pas de point d'appui côté serveur pour « revenir en arrière ».** Aucune route ne remet `staff_layer_enabled_at` à `NULL` (M06 : un seul écrivain, qui pose la valeur ; 0 qui la remet à nul). La question R-6 (iii) (« peut-il revenir en arrière avant le premier membre ») a donc, aujourd'hui, la réponse « non, par aucune route » ; l'offrir serait **un contrat neuf** (« s'arrêter et demander »).
- **LA-16 — le compte commun ne ferme pas la couche.** M13 : 0 mention du personnel dans `auth.service.ts`, et le contrôleur d'authentification ne l'importe que pour l'exemption de `GET /auth/me`. Donc `/auth/logout` ne termine aucune session de personnel et ne supprime pas le cookie `zwadj_ss`. Constat **de lecture, non joué** ; il fonde un mode de défaillance du cadrage (la déconnexion de l'en-tête).

## Ce que cette lecture n'a PAS fait

Aucune exécution de l'app Pro ni de l'API (le lot est documentaire) ; aucune lecture de la base de développement de Ko (R-7) ; les textes arabes n'ont pas été relus par un humain ; la lecture adverse du **cadrage** lui-même est faite après son écriture et versée à part si elle trouve un défaut.
