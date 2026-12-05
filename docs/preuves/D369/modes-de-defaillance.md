# D369 — les modes de défaillance de (A), (B), (C) et (D), écrits APRÈS la lecture adverse et AVANT les rouges et le code (consigne, R-1)

**Les règles** : (A) `POST /auth/logout` ferme la session du membre que CE navigateur présente (`zwadj_ss`) et efface son cookie ; (B) `staff:rotate-pins` termine toutes les sessions du personnel avec une valeur NEUVE de `end_reason` (une migration, une valeur) ; (C) au verrou, la boîte « Changer mon mot de passe » du menu n'est plus dans le document ; (D) au verrou, le texte du mot de passe temporaire n'est nulle part dans le document, et la carte le dit au même responsable revenu. Le serveur reste l'autorité (R-5).

**Notation des tests** : « U-A » = `apps/api/src/auth/account-logout.spec.ts` (l'ordre et les cookies, module pur) ; « U-S » = `apps/api/src/staff/staff-account-logout.spec.ts` (l'instruction du magasin) ; « I-A » = `apps/api/test/int/staff-account-logout.int-spec.ts` ; « U-R » = `apps/api/src/staff/staff-pin-rotation.spec.ts` ; « I-R » = `apps/api/test/int/staff-pin-rotation.int-spec.ts` ; « G » = `apps/api/src/staff/staff-source-guards.spec.ts` ; « I-S » = `apps/api/test/int/staff-schema.int-spec.ts` ; « I-M » = `apps/api/test/int/migration-non-empty.int-spec.ts` ; « P » = `apps/pro/src/staff/staff-lock-secrets.test.tsx` ; « P-U » = `apps/pro/src/staff/staff-layer-unnoted.test.ts` ; « P-M » = `apps/pro/src/staff/staff-members-section.test.tsx` (V-1) ; « E » = `e2e/specs/r71-fin-de-session.e2e.ts` ; « M-15 » = le bras (a) de D361 (`docs/preuves/D361/me15/jouer-me15.py`) rejoué.

## Les décisions que ces modes exigent — prises SEULE, à ratifier (S-393 à S-402)

- **S-393** — (A) la fin par la déconnexion du compte écrit la MÊME ligne `staff.logout` que K-16, dans la même transaction, SEULEMENT si la session s'est vraiment terminée ; l'acteur est le compte de la salle du membre, lu en base (la route est publique : aucun Bearer), le membre est `actor_member_id` (LA-5).
- **S-394** — (A) **la déconnexion du compte ÉCHOUE (500) quand une fermeture échoue, et le navigateur sort QUAND MÊME** : la session du membre se ferme d'abord, le jeton de rafraîchissement ensuite, chacune tentée même si l'autre a échoué ; les cookies s'effacent TOUJOURS ; la première erreur est relancée (LA-6, LA-7). L'écran ne change pas : il ignorait déjà la réponse.
- **S-395** — (A) et (B) ne terminent que les sessions **vivantes**, par les mêmes conditions que le garde ; une session déjà morte que personne n'a touchée n'est pas réécrite (LA-8 ; Ko, D358 1 d).
- **S-396** — (A) le cookie du membre ne s'efface que s'il est présenté : la réponse d'un compte CLIENT, ou d'une salle sans couche, ne change pas d'un en-tête (LA-12).
- **S-397** — (A) le câblage : `AuthModule` fournit un port étroit (UNE méthode) implémenté par la classe d'adaptateur existante ; aucun cycle de modules, le SQL des sessions reste dans un fichier (LA-4).
- **S-398** — (B) le nom de la valeur neuve : **`PIN_SECRET_ROTATED`**. *Motif* : la seule rotation de secret qui existe est celle du secret du PIN (`STAFF_PIN_HMAC_SECRET`, le script `staff:rotate-pins`) ; « `SECRET_ROTATED` » seul se confondrait demain avec la rotation d'un autre secret (jetons, cookies) ; le préfixe suit `PIN_LOCKED`, déjà au type.
- **S-399** — (B) les appareils ne sont PAS révoqués : la consigne dit « les sessions » (LA-19).
- **S-400** — (B) la ligne de journal porte en plus le nombre de sessions terminées ; « rien à faire » exige aucun état de PIN ET aucune session vivante (LA-18).
- **S-401** — (C) la boîte du menu se ferme au verrou MÊME quand elle montre un PIN que K-18 vient de rendre (le PIN est alors perdu, comme dans la boîte de la carte des membres depuis D368, S-387) (LA-24).
- **S-402** — (D) la marque d'un temporaire non noté vit dans le FOURNISSEUR, sous la forme du NOM du membre et de l'identifiant du responsable (jamais le secret) ; la phrase se montre à ce responsable seulement ; elle part au geste suivant CONFIRMÉ de la carte (ajouter, réinitialiser, désactiver), ou quand un autre membre prend le poste (LA-26, LA-27).

## (A) — la déconnexion du compte

| n° | mode de défaillance | ce qui DOIT se passer | le test qui le prouve |
|---|---|---|---|
| MD-A1 | un compte **sans couche** (CLIENT, ou PRO couche éteinte) voit sa déconnexion changer | rien n'est fermé côté personnel ; 200 `{status:"ok"}` ; `zwadj_rt` révoqué et effacé comme avant ; **aucun** `Set-Cookie` de `zwadj_ss` | I-A ; U-A |
| MD-A2 | un compte **avec couche et aucun membre ouvert** (aucun cookie, un cookie mal formé, un cookie d'une session déjà finie) : une écriture fantôme | aucune écriture, aucune ligne de journal ; 200 ; le cookie présenté est effacé | I-A ; U-A |
| MD-A3 | **ME-15** — la session VIVANTE présentée survit à la déconnexion | terminée `LOGOUT` ; son cookie effacé (même nom, chemin `/api/v1`, `SameSite=Strict`, `HttpOnly`, échéance passée) ; reconnecté, le MÊME compte sur le MÊME navigateur n'agit plus au nom du membre : K-17 ne rend aucun membre, une route du personnel rend 401 `STAFF_SESSION_REQUIRED` | I-A ; E (E-1) ; M-15 (le bras (a) DOIT rougir après le code) |
| MD-A4 | **la fermeture de la session du membre ÉCHOUE** (la base la refuse) et la déconnexion répond « ok » | **la déconnexion échoue** (500) ; les DEUX cookies sont effacés quand même ; le jeton de rafraîchissement est révoqué quand même ; aucune ligne de journal (S-394) | U-A ; I-A (déclencheur forcé sur la fin) |
| MD-A5 | **l'ordre** : le jeton de rafraîchissement d'abord, puis la session du membre (une réponse perdue entre les deux rouvre ME-15) | la session du membre d'ABORD, puis le jeton | U-A (ordre des appels) |
| MD-A6 | la **révocation du jeton** échoue : la session du membre n'est pas fermée, ou les cookies restent | la session du membre est fermée ; les cookies sont effacés ; 500 | U-A |
| MD-A7 | une fin **sans trace**, ou une trace **sans fin** (MD-ADM-6) | UNE ligne `staff.logout` exactement quand la session s'est terminée, dans la MÊME transaction ; un journal qui refuse annule la fin | U-S ; I-A (déclencheur sur `audit_logs`) |
| MD-A8 | la ligne porte le **mauvais acteur**, ou une donnée personnelle | acteur = le compte de la salle du membre (lu en base), rôle `PRO`, `actor_member_id` = le membre ; la charge utile est `{ memberId }` ; ni nom, ni jeton | U-S ; I-A |
| MD-A9 | une session **déjà morte** (inactive au-delà de la limite, au plafond, membre non actif) est réécrite `LOGOUT` (un journal qui ment) | non réécrite (`ended_at` reste nul), aucune ligne ; son cookie effacé | U-S (les conditions de l'instruction) ; I-A |
| MD-A10 | une session terminée **avant** (K-16, désactivation, mot de passe changé) : sa raison écrasée, une seconde ligne | `end_reason` d'origine inchangé, aucune seconde ligne | I-A |
| MD-A11 | **deux déconnexions au même instant** (deux onglets du même navigateur) : deux fins, deux lignes | une seule fin, UNE ligne (fin conditionnée à `ended_at IS NULL`, compte = 1) | I-A (entrelacement FORCÉ : un verrou de ligne tenu hors du service, `row-lock.ts`) |
| MD-A12 | la session d'un **autre poste** du même membre est fermée (D11) | non : seule la session présentée | I-A |
| MD-A13 | le magasin reçoit le **jeton en clair** (MP-11) | seulement son haché : un jeton en clair ne trouverait pas la session | I-A (la session est trouvée) ; U-S (l'instruction compare `token_hash`) |
| MD-A14 | le **port n'est pas branché** (leçon R1 : écrit, pas enregistré) | l'application ne démarre pas sans lui ; l'intégration le montre | I-A |
| MD-A15 | **deux onglets** : le second continue au nom du membre | le cookie partagé est effacé : ses appels du personnel rendent 401 et il se couvre. ⚠ **Limite écrite (LA-10)** : son jeton d'accès vit jusqu'à `JWT_ACCESS_TTL` ; il peut rouvrir une session par le PIN pendant ce temps — antérieur au lot | I-A (l'appel suivant avec le pot effacé rend 401) |
| MD-A16 | un **membre désactivé** entre-temps | la fin `DISABLED` de K-22 reste, aucune ligne de plus (MD-A10) | I-A |
| MD-A17 | « Quitter ce poste » change (R-5) | K-16 PUIS la déconnexion, inchangé ; K-16 devient redondant pour la sécurité (LA-13), il reste | E (E-1) ; les e2e existantes `r61`, `r63` |

## (B) — la rotation du secret

| n° | mode de défaillance | ce qui DOIT se passer | le test qui le prouve |
|---|---|---|---|
| MD-B1 | une **session vivante survit** à la rotation | TOUTES les sessions vivantes, de toutes les salles, terminées par la rotation | U-R ; I-R |
| MD-B2 | une **valeur existante réemployée** (`LOGOUT`, `PASSWORD_CHANGED`…) : le journal ment | la valeur NEUVE `PIN_SECRET_ROTATED` (S-398) | U-R ; I-R |
| MD-B3 | **autre chose est écrit** | les cinq colonnes du PIN (comme D357), la fin des sessions vivantes, UNE ligne ; les appareils IDENTIQUES ; une session déjà terminée garde sa raison | I-R (instantané avant / après) |
| MD-B4 | une session **déjà morte** (inactive, au plafond) est réécrite | non : seules les vivantes (S-395) | I-R |
| MD-B5 | **une rotation interrompue au milieu** : les PIN effacés et les sessions ouvertes, ou l'inverse, ou une ligne sans action | RIEN : une transaction — un échec FORCÉ sur la fin des sessions (après l'effacement des PIN) ne laisse ni PIN effacé, ni session terminée, ni ligne ; de même un journal qui refuse et un commit qui échoue | I-R (trois déclencheurs) |
| MD-B6 | **`--dry-run` écrit** | il COMPTE les membres ET les sessions vivantes ; membres, sessions (`last_activity_at` compris), appareils et journal IDENTIQUES | U-R ; I-R ; l'enveloppe (I-R) |
| MD-B7 | **une rotation sans membre** : une ligne sans action, ou une erreur | `NOTHING`, aucune ligne, code 0 | U-R ; I-R |
| MD-B8 | des sessions vivantes mais **aucun état de PIN** : la rotation ne fait rien | elle termine les sessions et écrit la ligne | U-R ; I-R |
| MD-B9 | **un membre se reconnecte pendant la rotation** : sa session survit alors que la rotation la « voit » | une session validée AVANT la fin des sessions est terminée ; une connexion validée après la rotation est postérieure (procédure : arrêter l'API avant) | I-R (entrelacement FORCÉ par un verrou de ligne tenu hors du service) |
| MD-B10 | la ligne de journal **ment ou fuit** | acteur `SCRIPT`, des nombres seulement : membres effacés ET sessions terminées, avant / après | U-R ; I-R |
| MD-B11 | **l'heure de l'API** écrit la fin (MP-41) | `now()` de la base | U-R (l'instruction) ; G (aucune horloge) |
| MD-B12 | **les appareils révoqués** (hors consigne) | aucun appareil touché ; le module ne nomme aucun appareil | I-R ; G |
| MD-B13 | **la base n'a pas la valeur** (migration non appliquée) | la rotation échoue sans rien écrire (une transaction) ; la migration est le geste de Ko, en tête de ses scénarios | I-S ; I-M |
| MD-B14 | **la migration sur une base NON VIDE** : des sessions existantes bougent, l'ordre du type diverge | les sessions (les cinq raisons, et des ouvertes) la traversent intactes ; la valeur est EN QUEUE ; écrire la valeur neuve marche après | I-M |
| MD-B15 | **le type partagé et la base divergent** | l'énumération de la base, dans l'ordre, est celle de `StaffSessionEndReason` (`@zwadj/types`), lue comme AUTORITÉ, jamais recopiée | I-S |
| MD-B16 | **l'enveloppe dit encore « aucune session »** | elle dit combien de sessions sont terminées | I-R (l'enveloppe) |
| MD-B17 | la rotation et une déconnexion **ferment la même session au même instant** | une seule fin : chacune est conditionnée à `ended_at IS NULL` | écrit (raisonnement) |

## (C) — la boîte du menu au verrou

| n° | mode de défaillance | ce qui DOIT se passer | le test qui le prouve |
|---|---|---|---|
| MD-C1 | **verrou par inactivité** (K-17 ne rend plus personne) : la boîte reste au-dessus de l'écran de verrouillage (LA-6 de D368) | la boîte n'est plus dans le document ; elle ne revient pas au même membre | P ; E (E-2) |
| MD-C2 | **verrou par refus de session** (401) : idem | idem | P |
| MD-C3 | **« Verrouiller »** (l'époque avance) | la boîte n'est pas dans le document (l'en-tête est remonté) | P |
| MD-C4 | la boîte **montrait un PIN** rendu par K-18 | fermée aussi ; le PIN n'est plus dans le document (S-401) | P |
| MD-C5 | une **image** de la boîte sous le verrou (une fermeture par effet arrive un rendu trop tard) | la boîte ne se rend que si la couche est ACTIVE (condition au rendu, pas seulement un effet) | P (la boîte absente au premier rendu verrouillé) |

## (D) — le mot de passe temporaire au verrou

| n° | mode de défaillance | ce qui DOIT se passer | le test qui le prouve |
|---|---|---|---|
| MD-D1 | **verrou par inactivité** : le temporaire reste dans la page masquée (S-386, LA-25) | NULLE PART : ni texte, ni attribut, ni champ, ni adresse, ni historique, ni stockage, ni cookie | P-M (V-1) ; P ; E (E-3) |
| MD-D2 | **« Verrouiller »** : le texte part avec la remontée, mais rien ne le DIT au retour (LA-26) | nulle part ; au retour du même responsable, la phrase | P ; E (E-3) |
| MD-D3 | **refus de session** (401) | nulle part ; la phrase au retour | P |
| MD-D4 | le **même responsable** revient : le temporaire revient, ou rien ne le prévient | la phrase, qui nomme le membre ; le temporaire, jamais | P-M (V-1) ; P ; E (E-3) |
| MD-D5 | un **autre membre** déverrouille : il voit le temporaire, ou la phrase | ni l'un ni l'autre | P ; P-U |
| MD-D6 | le temporaire était **noté** avant le verrou : une phrase sans objet | aucune phrase | P ; P-U |
| MD-D7 | **quitter la page** sans verrou : le comportement change | inchangé (le temporaire perdu, aucune phrase) — limite écrite de D368, au backlog | P |
| MD-D8 | la phrase **ne part jamais** | elle part au geste suivant CONFIRMÉ de la carte (S-402) | P |
| MD-D9 | le **secret entre dans le fournisseur** (ME-1) | jamais : le fournisseur ne reçoit que le NOM ; la garde de source existante tient | `staff-members-source-guard.test.ts` (non modifié) ; P-U |
| MD-D10 | une **image** du temporaire sous le verrou | l'écran du secret ne se rend que si la couche est ACTIVE (condition au rendu) | P |
| MD-D11 | la phrase en **arabe** manque | les deux catalogues, la porte de parité ; la clé listée « à relire par un humain » | la porte de parité existante |
