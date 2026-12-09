# D376 — modes de défaillance de MFA-4, écrits AVANT les rouges

**Sources** : la consigne (`consigne.md`), le cadrage de D371 (§ 2, § 4 MD-17 à MD-20), la lecture adverse de ce lot (`lecture-adverse/lecture-adverse.md`), `docs/preuves/D375/modes-de-defaillance.md`. Méthode **NORMALE** (R-2 : des écrans sur un serveur livré), plus des rouges d'abord pour les gardes neuves de l'écran.

⚠ Une colonne « cible » est une **prévision** : elle devient une cible de `neutralize-r78.py` quand le code existe. Un mode sans test qui rougit n'est pas tenu.

## A. L'écran et la session

| # | mode | ce qui doit tenir | où se mesure | cible |
|---|---|---|---|---|
| **MF-1** | **un défi ouvre une session** | le login d'un ADMIN qui rend un défi n'adopte RIEN : ni utilisateur, ni statut `authenticated`, ni jeton gardé par le contexte ; `login()` d'un PRO (avec `requireSession`) est inchangé | `auth-context-mfa.test.tsx`, `login-page-mfa.test.tsx` | le contexte adopte à la réception du défi |
| **MF-2** | **R-8 : les dix codes sont perdus par l'adoption immédiate** | après `enrollConfirm`, le contexte n'adopte PAS la session : les dix codes sont à l'écran, aucune navigation n'a eu lieu ; après « Je les ai notés », la session est adoptée et on est sous `/admin`, les codes ne sont plus dans le DOM | `mfa-flow.test.tsx`, `login-page-mfa.test.tsx` | `enrollConfirm` du contexte appelle `setUser` / `setStatus` |
| **MF-3** | **quitter l'écran des codes les perd, sans session** | si l'écran disparaît pendant que les codes sont affichés (S-335), la session est adoptée au démontage — jamais deux fois, jamais avant le `confirm` | `mfa-flow.test.tsx` | l'adoption au démontage supprimée |
| **MF-4** | **le double montage de `StrictMode` adopte avant la réponse** | l'adoption au démontage lit une RÉFÉRENCE posée APRÈS la réponse de `confirm` (patron de D361) : le démontage simulé de `StrictMode` n'adopte rien | `mfa-flow.test.tsx` (montage double) ; e2e (serveur de développement) | la référence posée au montage au lieu de l'être à la réponse |
| **MF-5** | **les codes de secours survivent à l'acquittement** | après « Je les ai notés » et au démontage, aucune des dix valeurs n'est dans le DOM, ni dans l'adresse, `history.state`, `localStorage`, `sessionStorage`, un attribut, ni le contexte | `mfa-backup-codes-screen.test.tsx`, `mfa-flow.test.tsx` | le tableau gardé dans le contexte ou dans un état qui survit |
| **MF-6** | **le secret (clé, lien) fuit** | la clé groupée et le lien `otpauth://` ne vivent que dans l'état local du flux, le temps de l'écran ; ni adresse, ni historique, ni stockage, ni attribut ; effacés dès le `confirm` | `mfa-flow.test.tsx`, `mfa-source-guard.test.ts` | le secret passé à un attribut ou gardé après `confirm` |
| **MF-7** | **le jeton de défi fuit** | `challengeToken` est dans l'état local de `LoginPage` ; jamais dans l'adresse, `history.state`, un stockage, le contexte ; oublié à la fin du flux et à « Revenir à la connexion » | `login-page-mfa.test.tsx`, `mfa-source-guard.test.ts` | le jeton écrit dans un stockage ou dans le contexte |
| **MF-8** | **un double clic envoie deux fois** | l'envoi du code est à vol unique (une référence lue avant l'appel) : un second clic pendant l'attente n'appelle rien (le rejeu d'un code est de toute façon refusé par le serveur : un second appel ferait paraître refusé un code juste) | `mfa-verify-screen.test.tsx`, `mfa-flow.test.tsx` | le drapeau de vol unique retiré |
| **MF-9** | **la session adoptée à `confirm` est éphémère** (a) *si l'onglet se ferme avant « Je les ai notés », la session existe côté serveur (cookie de rafraîchissement) : le rechargement la restaure et les dix codes ne se revoient JAMAIS* | **non tenu par construction** : écrit comme limite (S-335 : quitter vaut acquittement) ; `admin:mfa-reset` rouvre | scénarios de Ko ; limite écrite | — |

## B. Les refus et les pannes

| # | mode | ce qui doit tenir | où se mesure | cible |
|---|---|---|---|---|
| **MF-10** | **un 401 `MFA_INVALID` lu comme une panne** | « code refusé » (message propre, champ vidé, la saisie reprend) ; JAMAIS « momentanément indisponible » (D217) ni « trop de tentatives » | `mfa-errors.test.ts`, `mfa-verify-screen.test.tsx` | le classement des erreurs inverse refus et panne |
| **MF-11** | **un 429 lu comme un refus** | une limite de débit a SON message (« trop de tentatives, patientez ») ; jamais « code refusé », qui inviterait à ressaisir | `mfa-errors.test.ts` | le 429 classé refus |
| **MF-12** | **une panne (réseau, 5xx, réponse mal formée) lue comme un refus** | un message de panne, et « Réessayer » ; le défi n'est PAS jeté (le budget est de cinq par défi, mais rien ne prouve que la tentative a été comptée) | `mfa-errors.test.ts`, `mfa-flow.test.tsx` | une panne classée refus |
| **MF-13** | **le message des 30 s manque** (S-467) | un code refusé porte « si vous venez d'utiliser ce code, attendez le code suivant (30 secondes au plus) » ; l'écran des codes de secours dit aussi qu'on attendra le code suivant pour se reconnecter | `mfa-verify-screen.test.tsx`, `mfa-backup-codes-screen.test.tsx` | le message retiré |
| **MF-14** | **le défi expire ou le budget (5) est épuisé** | l'écran offre « Revenir à la connexion » (état local effacé, retour au formulaire du mot de passe) ; aucun texte ne dit POURQUOI (le serveur n'en dit rien : même 401) | `mfa-flow.test.tsx` | le bouton retiré |
| **MF-15** | **l'e-mail ne fuit pas dans un message** | aucune erreur n'affiche le jeton, le code saisi, le secret ; les messages sont des constantes de `admin-texts.ts` | `mfa-errors.test.ts`, `admin-texts.test.ts` | un message qui interpole la saisie |

## C. La saisie

| # | mode | ce qui doit tenir | où se mesure | cible |
|---|---|---|---|---|
| **MF-16** | **un code collé avec des espaces, des tirets ou en chiffres arabo-indiens est rogné ou refusé à tort** | la règle de saisie est UN module pur (`mfa-input.ts`) : six chiffres acceptés avec espaces, tirets et chiffres arabo-indiens convertis (comme D360) ; un code de secours accepté en majuscules, avec ou sans tirets ; **aucun `maxLength`** (D325) ; ce que l'écran envoie est la saisie dont **seuls les chiffres arabo-indiens sont convertis en ASCII** (le serveur ne les lit pas : `looksLikeTotp` exige des chiffres ASCII) ; espaces, tirets et casse sont normalisés par le SERVEUR (`normalizeMfaCode`), le client ne devine pas lequel des deux codes c'est et ne recopie pas l'alphabet des codes de secours | `mfa-input.test.ts` | la règle de saisie qui rogne |
| **MF-17** | **un champ de code qui s'autocomplète ou se lit à voix haute** | `autoComplete="one-time-code"` pour le code ; `inputMode="numeric"` seulement pour le TOTP ; `dir="ltr"` ; un `<label>` visible (D143) | `mfa-verify-screen.test.tsx` | l'attribut retiré |
| **MF-18** | **la page arabe rend l'étape en arabe ou en RTL** | le conteneur de l'étape MFA porte `lang="fr"` et `dir="ltr"` sur la page AR (S-483) ; aucun texte de l'étape ne vient d'un catalogue | `login-page-mfa.test.tsx` (page AR) | l'attribut retiré |

## D. Le drapeau et la production

| # | mode | ce qui doit tenir | où se mesure | cible |
|---|---|---|---|---|
| **MF-19** | **la production démarre avec la MFA à moitié faite** (R-1) | `ADMIN_MFA_STEPUP_AVAILABLE = false` ⇒ en production, `validateEnv` REFUSE (le message nomme MFA-5 et D-7) même drapeau levé et tout fourni ; en développement et en test, admis | `env.spec.ts` (les deux bras) | la seconde constante à `true` ou sa vérification supprimée |
| **MF-20** | **le drapeau levé ne s'accepte plus que par la constante** | `ADMIN_MFA_ENFORCED=true` est admis (développement) quand `ADMIN_MFA_ENFORCEMENT_AVAILABLE` vaut `true` ; absent ou `"false"` : fermé ; la production exige toujours `true` (S-418) | `env.spec.ts` | la vérification de disponibilité supprimée |
| **MF-21** | **drapeau fermé, la connexion d'un administrateur change** (R-4) | le login d'un ADMIN rend une session, comme aujourd'hui ; les intégrations existantes passent sans modification | test d'intégration existant relu, mesure `connexion-drapeau-ferme.txt` | — |

## E. L'e2e et les specs existantes

| # | mode | ce qui doit tenir | où se mesure |
|---|---|---|---|
| **MF-22** | **les specs existantes se marchent dessus** (MD-18) | un compte administrateur NEUF par appel de l'assistant ; le code du pas SUIVANT pour se connecter aussitôt (le pas de l'inscription ne sert pas deux fois, S-467) ; aucune attente de 30 s | deux passes e2e vertes |
| **MF-23** | **une assertion des specs existantes change** | AUCUNE : seules les aides de connexion (`compteAdmin`, `connecterAdminParEcran`, `accessTokenOf`, `createPublishedVenue`) changent ; `git diff` des quatre specs relu ligne à ligne | contrôle de fin de lot |
| **MF-24** | **l'assistant recopie le calcul du TOTP** | il IMPORTE `apps/api/src/mfa/totp.ts` et `mfa-codes.ts` (jamais recopiés) ; le code d'inscription est posé comme `admin:promote` le pose (haché lié au compte et à l'usage, clé dérivée de `MFA_ENCRYPTION_KEY`) | relecture ; l'inscription réussit par les routes RÉELLES |
| **MF-25** | **l'e2e ne joue pas le chemin levé** | l'API de l'e2e tourne `ADMIN_MFA_ENFORCED=true` ; la spec neuve joue le défi `ENROLL` puis `VERIFY` dans le navigateur, serveur de développement (`StrictMode`) | `r78-mfa-admin.e2e.ts` |

| **MF-26** | **le levier de limite de l'e2e ne couvre pas les deux routes de la MFA** (D128 : un seul levier par classe de protection) | `THROTTLE_OFF` de `playwright.config.ts` pose 16 variables et **aucune** des deux de la MFA (`THROTTLE_MFA_VERIFY_LIMIT`, `THROTTLE_MFA_ENROLL_LIMIT`, 10 par fenêtre et par adresse, lues dans `auth.throttle.ts`) : chaque administrateur de l'e2e passe par `start`, `confirm`, puis `verify` ; la suite entière vient d'UNE adresse — le drapeau levé, elle rendrait 429 par grappes, sur des specs qui ne parlent pas de limite. ⇒ **les deux variables s'ajoutent au MÊME levier**, pas un second mécanisme | mesure : la valeur lue dans `auth.throttle.ts` AVANT, puis le journal de l'e2e sans 429 |

## F. Ce que ce lot ne couvre PAS (écrit pour ne pas se lire comme tenu)

- **MFA-5** (le code avant l'approbation irréversible) ; la production reste bloquée par la seconde constante.
- **Le plafond de session d'un administrateur**, **la fenêtre « rétrogradé pendant une action »**, **le PIN au changement obligatoire**, **la rotation de la clé MFA** (R-7).
- **L'application d'authentification réelle** (saisie manuelle de la clé, ouverture du lien sur un téléphone, heure du téléphone) : ce sont des gestes de Ko (forme C).
- **La relecture par un humain** de la phrase des 30 s et des messages : le français seul, relus par Ko.
