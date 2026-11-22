# D358 — rang 60 — CADRAGE de L36-4 (le personnel et le PIN, les ÉCRANS)

SHA de départ `1ffd599`. Les mesures citées (« M01 » à « M25 ») sont celles de `docs/preuves/D358/mesures-cadrage.sh`, dont la sortie brute est `mesures-cadrage.txt` ; les constats de la lecture de la consigne (« LA-1 » à « LA-16 ») sont ceux de `lecture-adverse/lecture-adverse.md`. Les décisions de la session portent des numéros **S-294 et suivants** (la suite de S-293, D357) : elles sont **à ratifier**, aucune n'est une parole de Ko. Les questions à Ko sont numérotées **Q1 à Q5** (§ 8). **Aucun code, aucune migration, aucun harnais** : lot DOCUMENTAIRE (il ne compte pas, D283).

## 0. VERDICT

**L36-4 ne se livre pas en un lot : le relevé en fait cinq, plus un lot serveur à part, et cinq questions à Ko.**

1. **Le serveur est complet pour les écrans, à une exception près qu'il faut décider.** Dix routes (K-14 à K-23, M04), un client d'API déjà écrit et exporté (`createStaffClient`, M03) que **aucun fichier de l'app Pro ne consomme** (M03 : 0), des codes d'erreur et leurs messages FR et AR déjà au catalogue (M07 : 24 clés `staff.*`, parité vraie), une table de capacités qui dit elle-même qu'elle sera lue par les écrans. **Aucun contrat d'API neuf n'est nécessaire** aux cinq lots d'écrans proposés. Ce qui en demanderait un est **chaque fois une réponse de Ko** (Q1, Q3, Q4, Q5) et se range alors dans un lot serveur, jamais dans un lot d'écrans.
2. **L'app Pro ne sait rien du personnel** : 0 fichier sur 77 de production le mentionne (M01), le code d'erreur de la session n'est lu nulle part (M09), la réponse de `/auth/me` ne dit rien de la couche (M10). **Aujourd'hui, la couche ne peut pas être allumée par un écran** (M06 : un seul écrivain du drapeau, la route K-14, que personne n'appelle) : c'est ce qui rend les lots a et b livrables **sans** exposer personne — et c'est pourquoi **l'écran d'activation vient après eux** (§ 6).
3. **Les trois choses que le serveur ne peut pas faire à la place des écrans** et qui font la taille du lot : un **portillon** qui décide quoi montrer selon l'état de la couche (§ 3), un **écran de verrouillage** qui cache vraiment ce qui est derrière (§ 4, ME-3), et **le secret rendu une fois** (PIN, mot de passe temporaire) qui ne doit survivre nulle part (§ 4, ME-1).
4. **Quatre constats de la lecture que la consigne ne pouvait pas porter** : le compte commun ne ferme pas la couche en se déconnectant (M13, LA-16) ; il n'y a aucun moyen de désactiver la couche (M06, LA-15) ; « sans migration » (consigne, 1 c) cache une valeur manquante dans le type des fins de session (LA-13) ; il n'existe aucun fichier de design pour ces écrans (M23, LA-12).

⇒ Rien n'est codé. Le rang 60 se **clôt** par ce cadrage ; le rang 61 attend les réponses de Ko (§ 8).

---

## 1. ÉTAT DES LIEUX, MESURÉ (consigne, R-2)

### 1.1 Comment un pro entre et circule aujourd'hui

- **Entrée.** `LoginPage` (`/auth/connexion`), fermée à une session ouverte (`RedirectIfSession`, `apps/pro/src/auth/require-pro.tsx`) ; l'inscription et le mot de passe oublié de même ; deux routes restent ouvertes parce qu'elles consomment un jeton d'e-mail (`App.tsx`).
- **Garde.** `RequireProSession` (`require-pro.tsx:10` ; la consigne l'écrit « `RequirePro` », LA-11) : un statut `loading` montre le loader de marque, `anonymous` renvoie à la connexion, un ADMIN est renvoyé sous `/admin`, un CLIENT lit la carte « mauvais rôle ». **Huit** routes de l'app passent par elle, **trois** par `RequireAdminSession` (M11 : 19 `<Route>` au total). **Ce nombre est ce qui rend le portillon possible en UN endroit** : il se pose dans cette garde, pas dans huit routes.
- **Navigation.** Cinq entrées : tableau de bord, « Ma salle / Mes salles », demandes, calendrier, réservations (M18, `pro-nav.tsx`). **Menu de compte** : « Ajouter une salle », « Paramètres » (`/compte`), « Se déconnecter » (M19, `pro-header.tsx`).
- **Page Compte** (`/compte`) : quatre sections — profil, e-mail, mot de passe, suppression (M20). Rien sur le personnel.
- **Déconnexion.** L'en-tête appelle `logout()` du contexte d'authentification (M12, `pro-header.tsx:33` → `auth-context.tsx:85`), qui appelle `POST /auth/logout`. ⛔ **Ce point d'API ne dit rien du personnel** (M13 : 0 mention dans `auth.service.ts` ; le contrôleur n'importe le personnel que pour l'exemption de `GET /auth/me`) : la session du personnel et son cookie **survivent** à la déconnexion du compte commun (lecture, non jouée).
- **Stockage navigateur** : une seule clé (la langue, M14). Le brouillon du parcours sur place est en mémoire (D345).

### 1.2 Ce que l'app Pro fait quand la couche est posée

- **Côté serveur, un refus partout** : un 401 `STAFF_SESSION_REQUIRED` sur toute route Pro non exemptée (le garde est global, relu à chaque requête ; `staff-session.guard.ts`).
- **Côté app, rien n'est prévu** (M01, M09). **Le client HTTP ne rejoue que sur `UNAUTHENTICATED`** (M08, `packages/api-client/src/auth-client.ts:202`) : un 401 du personnel **ne déclenche donc ni rafraîchissement ni déconnexion du compte commun** — l'app ne se détruit pas. Ce que chaque écran **affiche** alors n'est **pas mesuré** (aucune exécution ; le lot est documentaire) : c'est une **inférence** qu'il montre son état d'erreur générique (« indisponible »), ce qui serait précisément un refus lu comme une panne (ME-6).
- **Aujourd'hui rien ne l'allume** (M06) ; **rien ne l'éteint** (M06 : aucun écrivain ne remet le drapeau à nul).

### 1.3 Les contrats du personnel, tels que les écrans les verront

Source : `packages/types/src/staff.ts` (DTO, codes, schémas), `packages/api-client/src/staff-client.ts` (le client), `apps/api/src/staff/*.controller.ts` (M04, M05).

| K | route | exemptée | ce que l'écran en reçoit | refus que l'écran doit distinguer |
|---|---|---|---|---|
| K-14 | `POST /pro/staff/activate` | oui | `{ member, pin }` — **le PIN une fois** (`no-store`) ; la session et l'appareil s'ouvrent | 409 `STAFF_ALREADY_ACTIVATED`, 403 `STAFF_EMAIL_NOT_VERIFIED`, 400 `STAFF_PASSWORD_COMMON`, validation du nom ou du mot de passe |
| K-15 | `POST /pro/staff/login` | oui | `{ member, pin \| null }` — un PIN neuf si absent, expiré ou verrouillé ; `member.mustChangePassword` | 401 `STAFF_INVALID_CREDENTIALS` (**le même** pour compte inconnu, désactivé, mauvais mot de passe, pause, temporaire expiré) |
| K-16 | `POST /pro/staff/logout` | non (un membre) | `{ status: "ok" }` ; l'appareil reste reconnu | 401 `STAFF_SESSION_REQUIRED` si la session est déjà finie |
| K-17 | `GET /pro/staff/session` | oui | `{ enabled, member \| null, knownMembers[] }` — **jamais un refus, jamais une prolongation** | — |
| K-18 | `POST /pro/staff/password` | non (admis même en « changement obligatoire ») | `{ member, pin \| null }` | `STAFF_CURRENT_PASSWORD_INVALID`, `STAFF_PASSWORD_COMMON`, `STAFF_PASSWORD_REUSED` |
| K-19 | `GET /pro/staff/members` | non, **Manager seul** | `members[]` : `id`, `accountName`, `role`, `state`, `lastLoginAt`, `createdAt` | 403 `STAFF_CAPABILITY_DENIED` |
| K-20 | `POST /pro/staff/members` | non, Manager seul | membre + **mot de passe temporaire une fois** + son échéance (`no-store`) | 409 `STAFF_ACCOUNT_NAME_TAKEN` |
| K-21 | `POST /pro/staff/members/:id/reset-password` | non, Manager seul | idem ; **sessions, appareils et PIN du membre révoqués** | 404 `STAFF_MEMBER_NOT_FOUND`, 409 `STAFF_MEMBER_DISABLED` |
| K-22 | `POST /pro/staff/members/:id/disable` | non, Manager seul | le membre désactivé (idempotent) | 409 `STAFF_LAST_MANAGER`, 404 |
| K-23 | `POST /pro/staff/pin-login` | oui | `{ member }` — **jamais un PIN** | 401 `STAFF_INVALID_CREDENTIALS` (**le même** pour PIN faux, verrouillé, absent, expiré, membre désactivé) |

Faits de lecture qui comptent pour les écrans :
- **Un 429 existe** (limiteur par adresse : activation 5, connexion 10, PIN 60 par fenêtre, `auth.throttle.ts`) : **un troisième cas**, ni refus d'identifiants ni panne.
- **K-17 ne prolonge pas la session et son verdict applique l'inactivité et le plafond** : `peekSession` lit `expires_at > now()` **et** `last_activity_at > now() − 10 min` (`apps/api/src/staff/staff-store.prisma.ts:471-479`, **lu, non joué**). C'est ce qui permet à l'écran de **demander** l'état sans mesurer le temps (S-297).
- **Aucun refus ne dit pourquoi** (R-3 de D341) : l'écran **ne peut pas** savoir qu'un PIN est verrouillé, absent ou périmé. Toute aide qu'il offre est **permanente**, jamais conditionnée par la réponse.
- **Le navigateur n'a pas le droit de lire les durées** : `STAFF_LIMITS` dit que « le navigateur n'en lit aucune » ; une constante lue par un écran n'est admise que pour `PIN_LENGTH`, que son commentaire destine aux écrans.
- **La table des capacités** (M16, `packages/types/src/staff-capabilities.ts`) : agenda, demandes, devis, clients, réservations, annuaire : **les deux rôles écrivent** ; salle, prix, prestations : l'employé **lit** ; personnel, compte : l'employé n'a **rien**. Elle est faite pour être lue par les écrans (`peut(rôle, capacité, acte)`).

### 1.4 Les textes déjà au catalogue

**24 clés** `staff.*` en FR et en AR, parité vraie (M07) : **12 messages d'erreur** (un par code, `STAFF_ERROR_MESSAGE_KEYS`) et **12 messages de validation**. **Zéro clé d'écran** : aucun titre, libellé, bouton ni consigne. Les messages arabes **n'ont pas été relus par un arabophone** (backlog `[I18N]`, qui bloque L36-4 pour ce point).

### 1.5 Le design

**Aucun fichier de design pour ces écrans n'existe dans le dépôt** (M23 : 0). La règle « le design prime » n'a rien à appliquer ; aucun `[ÉCART]` n'est fabriqué. Les écrans se composent avec ce que l'app a déjà (`auth-card`, `state-panel`, `btn`, `alert-error`, le loader de marque, les boîtes de dialogue de l'app Pro) et les tokens de `@zwadj/ui` (D129 : `--danger-ink` pour les messages d'erreur).

### 1.6 Ce qui est mesuré ailleurs et pèse sur le découpage

- **Trente fichiers de test** de l'app Pro montent `AppProviders` ou `AppRoutes` (relevé de la session) : un fournisseur neuf en haut de l'arbre les touche tous **sauf** si son client est injectable avec une valeur par défaut de test (S-309).
- **Référence de taille — ADM-2 (rang 52, D350, les écrans `/admin`, la garde de rôle, le refus lu par le pro)** : **1 556 lignes de production en 25 fichiers et 1 798 lignes de tests en 21 fichiers** dans `apps/pro/src` (`git log --grep=rang-52 --numstat`, relevé de la session ; sur les commits portant cette étiquette seulement). ⚠ ADM-2 avait aussi des parties serveur : la référence est **haute pour des écrans seuls**.

---

## 2. LES PARCOURS (consigne, R-3)

Notation : « **écran** » = ce qui s'affiche ; « **appel** » = la route du § 1.3 ; « **erreurs** » = ce que l'écran distingue ; « **textes** » = ce qu'il faut écrire en FR et en AR. Tous les écrans sont sous un compte commun PRO déjà connecté ; **ils ne remplacent pas** `/auth/connexion`.

**P1 — Activation par le propriétaire** (lot c).
- *Où* : une section « Équipe » de la page Compte (S-304 ; Q3). *Qui la voit* : le compte commun, **tant que la couche est éteinte** ; ensuite, le Manager seulement.
- *Écran* : une carte qui dit **ce que cela change** (« chaque poste demandera un nom et un mot de passe ; chaque personne aura son PIN » ; « **cela ne se défait pas** » — vrai aujourd'hui : M06), puis un formulaire : nom de compte du Manager, mot de passe de son choix (la règle du serveur, `passwordSchema` + liste des courants), confirmation. Une **boîte de confirmation** avant l'envoi. Précondition lue à l'écran : `user.emailVerified` (M21 : l'app ne la lit pas en production aujourd'hui ; le champ existe dans `AuthUserDTO`) — sinon la carte renvoie vers la section e-mail au lieu d'envoyer un appel voué au 403.
- *Appel* : K-14. *Résultat* : l'écran **du PIN rendu une fois** (P-PIN ci-dessous), puis l'app, **ouverte comme Manager** (K-14 ouvre la session et l'appareil).
- *Erreurs* : 409 déjà activée → relire K-17 (un autre onglet l'a fait) ; 403 e-mail non vérifié ; mot de passe trop courant ; nom ou mot de passe invalide ; 429 ; panne.
- *Textes* : titre, explication, avertissement irréversible, 3 libellés, bouton, confirmation (titre, corps, deux boutons).

**P-PIN — Le secret rendu une fois** (écran commun à P1, P2, P4-déblocage, P3 ; **le mot de passe temporaire de P9 a le même écran**).
- *Écran* : le PIN en chiffres lisibles (`dir="ltr"`, même en arabe), l'avertissement « il ne sera plus affiché », **un seul bouton** « Je l'ai noté ». **Pas de bouton copier, pas d'impression** (S-300). L'écran **ne se ferme pas tout seul** et ne se rouvre jamais.
- *Texte neutre* : l'écran **ne sait pas pourquoi** un PIN est émis (premier, expiré, verrouillé, effacé par la rotation du secret) : un seul libellé pour tous les cas (« Voici votre PIN »).

**P2 — Connexion par mot de passe, sur un poste neuf** (lot a).
- *Quand* : couche allumée, aucun membre, `knownMembers` vide.
- *Écran* : « Profil du personnel » (un titre qui **distingue** ce formulaire de la connexion du compte, ME-11) : nom de compte (« pas votre e-mail »), mot de passe, bouton. Une **aide permanente** sous le formulaire : « Mot de passe oublié ou expiré ? Demandez à votre responsable d'en créer un nouveau » (toujours là : elle ne dépend d'aucune réponse, donc **n'est pas un oracle**).
- *Appel* : K-15. *Résultat* : si `pin` n'est pas nul → P-PIN ; puis si `mustChangePassword` → P3 ; sinon l'app.
- *Erreurs* : 401 → **le message unique** de R-3 (D341) ; 429 → « trop de tentatives, réessayez plus tard » (**distinct**) ; panne → « indisponible, réessayez » (**distinct**).

**P3 — Changement obligatoire** (lot a ; temporaire de 7 jours, ou mot de passe de 90 jours expiré).
- *Quand* : `member.mustChangePassword`. *Écran* : mot de passe actuel, nouveau, confirmation, « Se déconnecter ». **Rien d'autre n'est accessible** (le serveur répond 403 `STAFF_CAPABILITY_DENIED` à tout autre appel : l'écran ne montre donc pas l'app).
- *Appel* : K-18. *Erreurs* : mot de passe actuel faux, nouveau trop courant, identique à l'ancien, validation.
- *Hors obligation* : le même formulaire sert au **changement volontaire** depuis le menu (S-305) ; il ne coûte rien de plus.
- *Un temporaire expiré* n'est pas un écran : la connexion est refusée comme un compte inconnu (§ 1.3) ; **l'aide permanente de P2** est la seule explication offerte.

**P4 — Poste reconnu : le choix du membre et le PIN** (lot b).
- *Quand* : couche allumée, pas de session, `knownMembers` non vide. *Écran* : la liste de ces membres **seulement** (nom de compte et rôle ; DR5 : « l'écran n'affiche que les membres déjà reconnus sur ce poste »), puis, une fois un membre choisi, un **clavier à `PIN_LENGTH` chiffres** (points, jamais les chiffres), « Choisir un autre membre », et **« Me connecter avec mon mot de passe »**, toujours visible.
- *Appel* : K-23 `{ memberId, pin }`, **une seule fois** à la dernière frappe (ME-10).
- *Erreurs* : 401 → « PIN incorrect » + **l'aide permanente** : « Trois essais au plus : au-delà, le PIN est verrouillé ; connectez-vous avec votre mot de passe » (**jamais** un décompte d'essais restants : l'écran ne peut pas le connaître, §1.3) ; 429 ; panne.

**P5 — Verrou et déblocage.**
- Après trois échecs le serveur verrouille **sur ce PIN** et répond ensuite **la même chose** à un PIN juste. L'écran ne peut pas le voir : **c'est l'aide permanente de P4 qui est le chemin**. Le déblocage est une **connexion par mot de passe** (P2, sur un poste reconnu : le bouton de P4) ; K-15 rend alors un PIN neuf → P-PIN.

**P6 — Inactivité et écran de verrouillage** (lot b).
- *Détection* : l'app **interroge K-17** toutes les 30 secondes tant que l'onglet est visible, et à chaque retour de focus (S-297) ; **et** tout appel qui rend 401 `STAFF_SESSION_REQUIRED` (S-296). **Aucune minuterie ne lit les 10 minutes.**
- *Écran de verrouillage* : celui de P4, plus le nom du membre qui était connecté, **par-dessus** l'app qui reste montée mais **inerte et invisible** (§ 4, ME-3). Une **fenêtre modale** : le focus va au clavier du PIN, l'arrière-plan est retiré de l'arbre d'accessibilité.
- *Saisie en cours* (DR5) : ce que la personne était en train de taper **reste en mémoire**, masqué. Si **le même membre** déverrouille : tout reprend (**rien n'est rejoué**, S-296 : un POST interrompu ne repart pas tout seul, il n'y a aucune clé d'idempotence dans le dépôt). Si **un autre membre** déverrouille : la saisie et le brouillon du parcours sur place sont **effacés** (S-299).

**P7 — Plafond de 12 heures.** Pour l'écran, c'est le même verrou : un 401, l'écran de P6 ; un PIN juste ouvre une **nouvelle** session (12 h de plus). Aucun écran propre.

**P8 — Sortie** (lot a). Deux gestes dans le menu de compte **quand la couche est active** (S-303) : « **Verrouiller** » (K-16 : l'appareil reste reconnu ; on retombe sur P4) et « **Quitter ce poste** » (K-16, **puis** `POST /auth/logout` ; un échec de K-16 est **ignoré**, jamais bloquant, et vu M13 c'est le seul moyen de fermer la session du personnel côté poste). Couche éteinte : le menu est celui d'aujourd'hui.

**P9 — Gestion des membres par le Manager** (lot e).
- *Où* : la section « Équipe » de la page Compte, **couche allumée, Manager seulement**. *Écran* : la liste (K-19) : nom, rôle, **état** (actif · mot de passe à changer · temporaire expiré · désactivé), dernière connexion en date (fuseau d'Alger, `apps/pro/src/lib/algiers-date.ts`, D48).
- *Créer* (K-20) : nom + rôle (deux choix : Manager, Employé) → **le mot de passe temporaire rendu une fois** (P-PIN), **avec son échéance** (sept jours) et une phrase : « Zwadj ne l'envoie à personne : transmettez-le vous-même » (D325 : aucun écran ne dit que Zwadj a envoyé quoi que ce soit).
- *Réinitialiser* (K-21) : une **boîte de confirmation** qui dit ce que cela fait (« ses sessions et ses PIN sont supprimés ; il se reconnectera avec ce mot de passe ») → temporaire rendu une fois.
- *Désactiver* (K-22) : une boîte de confirmation qui dit **« définitif »** (vrai : il n'existe aucune réactivation, et **le nom reste pris**, backlog `[PRODUIT]`) ; 409 `STAFF_LAST_MANAGER` → message dédié.
- **Sa propre ligne** : ni « réinitialiser » ni « désactiver » (S-305) — « Changer mon mot de passe » à la place.
- *Erreurs* : 409 nom pris (**y compris celui d'un membre désactivé**, que l'écran ne peut pas distinguer : le message dit « déjà utilisé dans cette salle »), 404, 409 désactivé, 403, 429, panne.

**P10 — Ce qu'un employé voit** (lot d ; Q2).
- Le rôle est celui de K-17. **Une seule lecture** de la table : `peut(rôle, capacité, acte)` de `@zwadj/types`, **jamais recopiée**. Une table, côté Pro, qui dit **quelle capacité ouvre quelle entrée de navigation, quel élément de menu, quelle section** ; une garde de **source** la confronte aux déclarations de capacité du serveur (M17 : seize déclarations, neuf valeurs) : une entrée neuve sans capacité ne passe pas.
- *Mesuré* : un employé **n'a rien** sur `compte` : la page Compte (profil, e-mail, mot de passe, suppression) **ne lui est donc d'aucun usage** ; sur `salle`, `prix`, `prestations` il **lit** seulement : l'assistant d'une salle, **7 étapes qui sont toutes des formulaires d'écriture**, n'a **pas de mode lecture**.
- ⚠ **Ce qui n'est PAS relevé** : la liste, écran par écran, des **actions d'écriture** de salle/prix/prestations qui apparaissent dans des écrans qu'un employé peut ouvrir (calendrier, demandes, tableau de bord). Ce relevé est la **première tâche du lot d**, avant toute ligne (il demande de lire les appels de chaque page : non fait ici).

**P11 — Après une rotation du secret** (D357 : « ce que voit le personnel »).
- Les PIN sont effacés ; **les sessions déjà ouvertes survivent** (D357, § 1 c : la décision de les fermer est prise, pas codée). Un membre qui revient sur un poste reconnu tape son PIN : refus (PIN absent), **l'aide permanente de P4** lui dit de passer par le mot de passe ; K-15 lui rend un PIN neuf (P-PIN, texte neutre). **Aucun écran propre** : c'est la raison pour laquelle l'aide de P4 est permanente.

---

## 3. LE PORTILLON (la structure, pour que les parcours tiennent ensemble)

**Un fournisseur et une garde, un seul endroit** (S-294, S-295). `StaffLayerProvider`, **sous** `AuthProvider` et **au-dessus** de `ProVenuesProvider` (comme lui, **il ne lit rien avant qu'un PRO soit connecté** : famille D115) ; un client du personnel **injectable** (comme `AdminClientProvider`, D350). La garde `RequireProSession` y ajoute, **pour un PRO seulement**, un `StaffGate` autour de ses enfants. Un ADMIN n'y passe pas (DR5 : « le garde ne s'applique pas à ADMIN »).

États du portillon, lus de K-17 au démarrage, après chaque connexion et chaque sortie :

| état | condition | ce qui s'affiche |
|---|---|---|
| `loading` | K-17 en cours | le loader de marque (anti-flash, A12) |
| `off` | `enabled = false` | **l'app, exactement comme aujourd'hui** |
| `unknown` | K-17 en panne | « indisponible — réessayer » ; **jamais** les enfants, **jamais** « éteint » : on ne tombe pas **ouvert** sur une panne |
| `password` | allumée, pas de membre, `knownMembers` vide | P2 |
| `pin` | allumée, pas de membre, `knownMembers` non vide | P4 |
| `must-change` | `member.mustChangePassword` | P3 |
| `active` | un membre, rien à changer | l'app, avec le membre et son rôle en contexte |
| `locked` | était `active`, puis 401 ou K-17 sans membre | P6, **par-dessus** l'app montée |

- **Un seul interrupteur de refus** (S-296) : un enveloppeur de `api.authedRequest` — celui sur lequel le fournisseur du domaine bâtit ses clients — qui, sur 401 `STAFF_SESSION_REQUIRED`, **passe le portillon à `locked`** et relance l'erreur. **Aucun écran n'a à le savoir** : c'est ce qui empêche « le refus lu comme une panne » d'être corrigé écran par écran (ME-6).
- **Un classement unique des erreurs** du personnel, sur le patron de `classifyAdminError` (D350) : refus métier, droits, limite de débit, panne.
- **Aucune route neuve** : le verrou est un **état**, pas une adresse ; la flèche « retour » ne peut rien révéler (le portillon est rendu à la place des enfants à **chaque** route).

---

## 4. MODES DE DÉFAILLANCE DES ÉCRANS (consigne, R-4) — « un mode qui n'y est pas ne se code pas » (D126)

Pour chacun : le mode, **ce que la garde mesure**, et **comment elle se prouve** (neutralisation : la rendre fausse, lire le rouge, la restaurer). Les cibles se nomment `R-<lot>-…` au moment du lot.

**ME-1 — Un PIN ou un mot de passe temporaire reste lisible** (historique, retour arrière, capture du DOM, mémoire de l'app).
- Le secret vit dans **l'état local du seul écran qui l'affiche** ; **le contexte du portillon ne le reçoit jamais** : l'appel de K-15/K-14/K-18/K-20/K-21 est traité par une fonction qui **sépare** `member` du secret avant de rien stocker. Après « Je l'ai noté » **ou** démontage : le texte n'est **nulle part** dans le DOM. Ni adresse, ni `history.state`, ni stockage, ni valeur de contexte, ni attribut de champ.
- *Mesure* : un test qui, après P2, sérialise **tout** ce que le fournisseur expose et cherche le PIN (calibré sur le cas où il y est) ; un test du DOM après la fermeture ; une garde de **source** : l'écran du secret n'importe aucun setter de contexte.
- Côté serveur : `Cache-Control: no-store` est **déjà** posé (§ 1.3) ; l'écran ne le re-mesure pas.

**ME-2 — Le brouillon du parcours sur place passe d'un membre à l'autre** (D345, backlog ≈ 2681).
- La clé du brouillon est aujourd'hui **le compte** (par l'`id`, D345 ; M15 : le fournisseur mentionne un propriétaire). **Elle devient la paire (compte, membre)** — le **même** mécanisme étendu, **pas un second** (D128 : jamais deux endroits pour une même protection) — **et** `effacer()` est appelé au verrouillage par un autre membre, à « Verrouiller » et à « Quitter ce poste ».
- *Mesure* : **à l'écran, au moment du changement**, pas sur le code seul (D346 l'exige) : le membre A remplit un nom et un numéro, A est verrouillé, B se connecte ; les champs sont vides. Contre-épreuve : A se reconnecte **sans** que B soit passé : tout est là.

**ME-3 — La saisie masquée est montrée à une autre personne.**
- L'app reste **montée** (sa saisie vit dans son état), **inerte** (`inert`), **invisible** (`visibility: hidden`, donc retirée de l'arbre d'accessibilité), et **aucun** contenu n'est copié dans l'écran de verrouillage : il ne porte ni nom de client, ni numéro, ni montant.
- *Mesure* : pendant `locked`, aucun élément de l'app n'est visible ni exposé à un lecteur d'écran (styles calculés + requêtes d'accessibilité), et le texte d'une saisie connue est **absent** de la couche de verrouillage ; la **même** saisie réapparaît quand le même membre déverrouille.
- ⚠ **Limite écrite** : « invisible » n'est pas « effacé de la mémoire de la page » ; quelqu'un qui ouvre les outils de développement du navigateur peut lire le DOM masqué. Le lot protège du regard, pas de la main sur le clavier.

**ME-4 — Deux membres sur un même navigateur.**
- Le cookie de session est **un seul par navigateur** : si, dans un onglet, B se connecte par PIN, **l'autre onglet continue d'agir en tant que B** tout en affichant A. Les appels partent avec le cookie de B ; **le serveur attribue à B** ce que A fait.
- *Garde* : interrogation de K-17 toutes les 30 secondes et **à chaque retour de focus** : si l'identifiant du membre rendu n'est plus celui qui est affiché, l'onglet passe en `locked` **et** efface le brouillon (ME-2). 
- ⚠ **Limite écrite** : entre le retour de focus et la réponse de K-17, un clic peut partir. **La fenêtre est de quelques centaines de millisecondes, elle n'est pas fermée** (fermer demanderait un voile qui bloque toute interaction jusqu'à la réponse : coût d'usage, non retenu — S-297). Les actions qui journalisent le membre (les fiches client, la promotion d'un devis) sont les seules concernées.

**ME-5 — Un employé voit un bouton qu'il ne peut pas utiliser.**
- *Garde* : § P10 (une table, une lecture, une garde de source). *Mesure* : un employé de double ne voit pas les entrées que `peut` lui refuse ; un Manager les voit toutes ; **supprimer une ligne de la table côté Pro** (la sienne) fait rougir la garde de source.
- **Le serveur reste l'autorité** : si le bouton passe malgré tout, le 403 `STAFF_CAPABILITY_DENIED` s'affiche **comme un refus** (« votre profil ne permet pas cette action »), jamais comme une panne.

**ME-6 — Un refus de l'API est lu comme une panne** (patron MD-ADM-15).
- Trois classes **distinguées par construction** : **refus** (401 identifiants, 403 capacité, 409 métier), **limite de débit** (429), **panne** (réseau, 5xx). Chaque écran du personnel passe par le **même** classement. Le 401 `STAFF_SESSION_REQUIRED` n'est **pas un message** : c'est le passage en `locked` (§ 3).
- *Mesure* : un faux serveur **honnête** (D331 : une écriture n'existe qu'à la réponse, un acte « ailleurs » est possible, une réponse peut être retenue) rend successivement 401, 403, 409, 429, 500 et une coupure ; l'écran dit **trois choses différentes**.

**ME-7 — La couche activée casse l'app pour un pro qui ne l'a pas voulue.**
- Elle ne s'allume que par K-14, **depuis un écran qui dit ce qu'il fait et demande confirmation** (P1) ; il n'y a **aucun autre chemin** (M06). **`enabled = false` ⇒ l'app est identique** : la garde est « K-17 rend `enabled:false` ⇒ aucun écran du personnel, aucun appel de plus ». *Mesure* : la suite de l'app Pro **existante** reste verte **sans modification de ses assertions** (§ 1.6 : au plus trente fichiers montent le fournisseur ; la valeur par défaut des tests est `enabled:false`) ; l'e2e existante aussi.
- **K-17 en panne ne se lit jamais « éteint »** (état `unknown`, § 3).
- *Coût* : **un appel de plus au démarrage de chaque session de pro**, couche éteinte comprise. **Non mesuré** (backlog, comme les autres coûts de la couche).

**ME-8 — L'arabe à 360 px.**
- Le clavier du PIN et les chiffres du secret restent **`dir="ltr"`** dans une page arabe (comme le téléphone, D325) ; la **disposition du clavier n'est pas miroitée** ; les noms de compte longs (40 caractères, arabe ou latin) **ne débordent pas** ; le texte et le focus tiennent à 360 px sans défilement horizontal ; contraste AA (D129).
- *Mesure* : en FR et en AR, à 360 px : l'écran de verrouillage, le choix du membre et la liste des membres.
- **Chiffres arabo-indiens** : un clavier arabe peut produire « ٤٢٠٧ », que le schéma du serveur refuse (`^[0-9]{4}$`). L'écran **convertit** vers les chiffres ASCII avant l'envoi (S-301) ; sans quoi un PIN juste est refusé **sans raison visible** — et décompte un essai.

**ME-9 — Le gestionnaire de mots de passe du navigateur retient le PIN.**
- Champ `type="password"`, `inputMode="numeric"`, `autocomplete="off"` ; un **`name` distinct** de celui du mot de passe du compte. *Mesure* : attributs relus ; ⚠ le comportement réel d'un gestionnaire **n'est pas mesurable en test** : geste de Ko (§ 9).

**ME-10 — Un double envoi consomme deux des trois essais.**
- L'envoi à la dernière frappe est **à vol unique** : tant qu'une requête est en cours, aucune autre ne part ; un appui sur Entrée n'en ajoute pas. *Mesure* : deux déclenchements rapprochés = **un** appel (compteur du faux serveur) ; le test est calibré sur le code **sans** la garde, où il en voit deux.

**ME-11 — Deux formulaires de connexion se confondent** (le compte commun, puis le profil du personnel).
- Titres, étiquettes et aides **distincts** : le compte se connecte avec une **adresse e-mail**, le profil avec un **nom de compte** (« pas votre e-mail »). *Mesure* : les deux écrans n'ont ni titre ni libellé de champ en commun (comparaison des catalogues).

**ME-12 — Des réponses qui arrivent dans le désordre.**
- Une réponse de K-17 **plus ancienne** que la dernière connexion ne doit pas écraser l'état. Chaque lecture porte un numéro de séquence ; celle qui revient après une plus récente est jetée. *Mesure* : faux serveur qui retient puis libère une réponse.

**ME-13 — La couche est allumée depuis un autre poste, pendant qu'un pro est connecté.**
- Le prochain appel rend 401 `STAFF_SESSION_REQUIRED` → `locked`, `knownMembers` vide → P2. **Rien n'est cassé** ; le pro voit un écran qu'il n'a jamais vu. *Mesure* : e2e : activation par l'API pendant une session, puis une action de l'écran.

**ME-14 — Un membre désactivé ou réinitialisé pendant sa session.**
- Même chemin (401 → `locked`) ; **son nom disparaît de `knownMembers`** (ses appareils sont révoqués, § 1.3). Un Manager qui **se désactive lui-même** (autorisé tant qu'un autre Manager existe) est mis dehors à son prochain appel : l'écran de P9 **l'exclut de sa propre ligne** (S-305) pour que cela n'arrive pas par un clic.

**ME-15 — La déconnexion du compte commun laisse la session du personnel.**
- M13 : `/auth/logout` ne ferme pas la couche. Tant qu'il reste ainsi, **« Quitter ce poste » appelle K-16 d'abord** (S-303) ; si K-16 échoue, la session du personnel vit jusqu'à dix minutes d'inactivité, et **qui ouvre le MÊME compte commun sur ce navigateur dans l'intervalle agit en tant que le membre précédent, sans PIN** (lecture du garde, **non jouée**). *Mesure* : un test d'intégration **côté serveur** (non écrit : lot serveur proposé, § 6) ; côté écran, l'ordre des deux appels.
- **Limite écrite** : fermer le navigateur sans se déconnecter laisse la même fenêtre. C'est déjà le comportement de DR5 (dix minutes) ; ce n'est pas une régression.

**ME-16 — Le démarrage montre l'app avant que le portillon ait répondu.**
- `loading` n'affiche **aucun** enfant (comme `RequireProSession`). *Mesure* : avant la réponse de K-17, aucun élément de l'app n'est dans l'arbre.

**ME-17 — Un lecteur d'écran et le clavier.**
- L'écran de verrouillage est une boîte modale (`role="dialog"`, `aria-modal`), le focus y entre **sur le clavier du PIN**, retourne à l'élément déclencheur à la sortie, les erreurs sont **annoncées** (région vive) ; le clavier est utilisable **au clavier physique** (chiffres, retour arrière, Entrée).

---

## 5. CONTRATS D'API — ce que les écrans exigent (CLAUDE.md : « s'arrêter et demander » avant un nouveau contrat)

**Aucun contrat neuf pour les lots a à e.** Les seuls changements d'API que le relevé fait apparaître sont **des réponses de Ko** et se rangent dans un **lot serveur**, jamais dans un lot d'écrans :

| besoin | d'où il vient | forme | lot |
|---|---|---|---|
| `/auth/logout` ferme la session du personnel et efface son cookie | M13, ME-15 | **comportement** d'une route existante (pas une route neuve) ; **sans migration** (`end_reason = LOGOUT` existe) | **L36-3c** (proposé, § 6) |
| la rotation du secret ferme les sessions (réponse de Ko, consigne 1 c) | D357 | écrit `end_reason` : aucune valeur ne dit « rotation » (LA-13) ⇒ **une valeur de plus du type = une migration** (DR8) | **L36-3c**, décision de Ko |
| réactiver un membre, changer un rôle | Q1 | **deux routes ou une** : contrats neufs ; l'unicité du nom (non partielle) peut demander une migration | lot serveur à part |
| désactiver la couche tant qu'il n'y a que le Manager | Q3 (b) | route neuve + règle | lot serveur à part |
| un signal d'activité | Q5 (b) | route neuve | lot serveur à part |
| le recours d'un Manager seul | Q4 (b) | route admin neuve + audit | lot serveur à part |

⚠ **Le client d'API est déjà écrit** (M03 : exporté, 0 consommateur) ; **aucun de ses chemins ne change**.

---

## 6. LE DÉCOUPAGE (consigne, R-5 ; patron § 6.3 de D340)

### 6.1 Ce qui est mesuré, ce qui est estimé

**Mesuré** : la référence ADM-2 (§ 1.6) ; la liste des écrans à écrire (P1 à P11) ; trente fichiers de test montent la coquille. **Estimé** — dit comme estimé : les tailles, ci-dessous, **relatives à ADM-2** (production 1 556 lignes) ; **elles ne sont pas des mesures**, elles sont écrites pour que Ko compare les lots entre eux, pas pour qu'on les promette.

### 6.2 Le principe : « la porte s'ouvre en dernier » (S-307)

Aucun écran ne doit permettre d'**entrer** dans la couche avant que **tout ce qui est derrière** soit livré. L'écran d'activation (P1) est la seule porte (M06). **Donc : le portillon et ses écrans d'abord, l'activation ensuite.** Et la création d'un **employé** (P9) **après** l'écran des capacités : sinon un employé existe et voit des boutons qui répondent 403 — **un chemin d'identité à moitié écrit**.

### 6.3 Les lots

| lot | contenu | taille estimée (× ADM-2) | pourquoi ce périmètre |
|---|---|---|---|
| **L36-4a — le portillon, par mot de passe** | `StaffLayerProvider`, `StaffGate`, K-17, l'interrupteur de 401, le classement des erreurs, P2 (connexion), **P-PIN**, P3 (changement, aussi volontaire), P8 (« Verrouiller », « Quitter ce poste »), la clé du brouillon (compte, membre) et son effacement, les textes de ces écrans, le client injectable par défaut `enabled:false` | **≈ 0,6 à 0,9** | ce qu'on peut livrer **sans exposer personne** : la couche ne peut pas être allumée par un écran (M06) |
| **L36-4b — le PIN et le verrouillage** | P4, P5, P6, P7, P11 : le choix du membre, le clavier, l'écran de verrouillage (ME-3), l'interrogation de K-17 toutes les 30 s et au focus, la saisie gardée masquée, l'effacement quand un autre déverrouille, les chiffres arabo-indiens | **≈ 0,5 à 0,7** | le deuxième chemin d'entrée ; toujours **fermé** par M06 |
| **L36-4c — l'activation** | P1 : la carte « Équipe » de la page Compte, la confirmation, K-14, la précondition e-mail vérifié | **≈ 0,2 à 0,3** | **la porte** : après a et b seulement (S-307) ; un Manager seul fait marcher toute l'app |
| **L36-4d — les capacités à l'écran** | P10 : la table « entrée → capacité » côté Pro, la garde de source contre le serveur, ce que Ko a choisi à Q2, le message du 403, **le relevé des actions d'écriture par écran** | **≈ 0,3 à 0,5** | **avant** qu'un employé puisse exister |
| **L36-4e — la gestion des membres** | P9 : la liste (K-19), la création (K-20), la réinitialisation (K-21), la désactivation (K-22), le secret rendu une fois, les confirmations, « Changer mon mot de passe » | **≈ 0,5 à 0,7** | la **dernière** porte : on crée des employés quand tout ce qu'ils verront est en place |
| *(à part)* **L36-3c — fin de session côté serveur** | `/auth/logout` ferme la session du personnel ; la rotation du secret ferme les sessions (**une valeur de plus** ou un choix à faire : LA-13) | petit, **chemin d'identité, méthode RENFORCÉE** | **avant la mise en production**, pas avant les écrans ; deux entrées de backlog |

Total estimé des cinq lots d'écrans : **≈ 2,1 à 3,1 × ADM-2**. Un lot de la taille d'ADM-2 est le plus gros qu'une session ait mené d'un trait ; **L36-4a est le plus gros des cinq**.

### 6.4 Ordre proposé

**a → b → c → d → e**, puis le lot serveur **L36-3c** avant tout déploiement. **Aucun de ces lots n'a de rang** (D302) : Ko arbitre le rang 61, et **chaque lot ensuite**. Chaque lot est livrable seul : a et b n'ouvrent aucune porte ; c est la porte, derrière laquelle un Manager seul a **toute** l'application ; d ferme ce qu'un employé ne doit pas voir **avant** que e le fasse exister.

### 6.5 Ce que la découpe change pour la méthode

- **Méthode NORMALE** (table de Ko : « NORMALE et essais de Ko (C) ») ; le serveur n'est pas touché. **La forme C** — les scénarios de Ko, écrits **avant** le code — est conservée pour **chaque** lot ; ses scénarios sont proposés § 9.
- **Les harnais de neutralisation** restent exigés (`neutralize-r<N>.py`) ; **les modes du § 4 sont les cibles** ; les gardes de ME-1, ME-2, ME-3 et ME-10 **doivent** pouvoir se lire en `AssertionError` (un verdict de présence s'écrit natif, pas par `getBy…`, D352).
- **L'e2e est exigée** pour a, b et c (auth et concurrence) : un spec par lot, sur le patron de `r49`.
- Si Ko souhaite la méthode **RENFORCÉE** pour b (l'écran de verrouillage est le plus proche d'un chemin d'identité), c'est **sa** décision ; **la session ne la prend pas**.

---

## 7. DÉCISIONS DE LA SESSION (S-294 à S-309) — aucune n'est une parole de Ko

Chaque décision découle des règles ou des mesures déjà écrites ; Ko peut les défaire. *« Pour Ko »* dit ce qu'elle change pour lui.

- **S-294 — Le portillon se pose dans `RequireProSession`, pour un PRO seulement.** Motif : huit routes passent par elle (M11) ; DR5 exclut l'ADMIN. *Pour Ko :* aucune route n'est modifiée.
- **S-295 — Une panne de K-17 n'est jamais lue « couche éteinte ».** Motif : « un défaut de configuration sur le chemin de l'argent ne fait rien » étendu à l'identité ; l'API refuse de toute façon. *Pour Ko :* un pro dont K-17 tombe voit « indisponible », pas son tableau de bord.
- **S-296 — UN interrupteur de 401 `STAFF_SESSION_REQUIRED` autour de `authedRequest` ; aucun rejeu automatique.** Motif : D128 (un seul endroit) ; aucune clé d'idempotence au dépôt (AGENTS.md) — rejouer un POST double une réservation. *Pour Ko :* après un verrouillage au milieu d'un enregistrement, la personne **refait** le geste.
- **S-297 — L'écran demande l'état toutes les 30 secondes (onglet visible) et au focus ; il ne mesure aucune durée.** Motif : `STAFF_LIMITS` (« le navigateur n'en lit aucune ») et K-17 qui applique déjà l'inactivité sans prolonger (`staff-store.prisma.ts:471-479`). *Pour Ko :* l'écran se couvre au plus 30 secondes après l'expiration ; **un appel de plus toutes les 30 s par onglet visible** — coût non mesuré.
- **S-298 — L'app reste montée mais inerte et invisible sous le verrou.** Motif : DR5 (la saisie reste en mémoire) ; la démonter la perdrait. *Pour Ko :* limite ME-3 (les outils du navigateur lisent le DOM masqué).
- **S-299 — Un autre membre qui déverrouille efface la saisie et le brouillon ; la clé du brouillon devient (compte, membre).** Motif : DR5 ; D346 ; D128 (un mécanisme étendu, pas un second).
- **S-300 — Le secret rendu une fois vit dans l'état local d'un seul écran, sans bouton copier ni impression.** Motif : DR5 (« montré UNE fois »). *Pour Ko :* la personne doit le noter ; un bouton « copier » laisserait le PIN dans l'historique du presse-papiers.
- **S-301 — Le champ du PIN : `password`, numérique, `autocomplete="off"`, à vol unique, longueur `PIN_LENGTH`, chiffres arabo-indiens convertis.** Motif : ME-8, ME-9, ME-10 ; D325 (téléphone : la règle de saisie vit dans une fonction).
- **S-302 — L'aide « trois essais, puis votre mot de passe » est permanente ; aucun décompte ; un message distinct pour 429.** Motif : R-3 de D341 (aucun refus ne dit pourquoi) ; D217 (un refus ne se replie pas sur une panne).
- **S-303 — Deux sorties quand la couche est active : « Verrouiller » (K-16) et « Quitter ce poste » (K-16 puis `/auth/logout`, K-16 en échec ignoré).** Motif : M12, M13 ; DR5 (« déconnexion »). Couche éteinte : inchangé.
- **S-304 — La section « Équipe » de la page Compte porte à la fois l'activation (couche éteinte) et la liste (couche allumée).** Motif : un seul endroit pour un seul sujet. *Dépend de Q3 ; c'est le défaut si Ko ne choisit pas autrement.*
- **S-305 — Pas de « réinitialiser » ni de « désactiver » sur sa propre ligne ; « Changer mon mot de passe » à la place (aussi dans le menu).** Motif : ME-14 ; le serveur reste l'autorité.
- **S-306 — Les capacités à l'écran se lisent par `peut()` de `@zwadj/types` et UNE table « entrée → capacité » côté Pro, confrontée par une garde de source aux déclarations du serveur.** Motif : l'en-tête de `staff-capabilities.ts` ; D128.
- **S-307 — L'ordre a → b → c → d → e : « la porte s'ouvre en dernier ».** Motif : M06 (une seule porte) et § 6.2.
- **S-308 — L'échéance d'un mot de passe temporaire s'affiche en DATE d'Alger, sans heure.** Motif : D48, D57.
- **S-309 — Le client du personnel est injectable, valeur par défaut de test = `enabled:false`.** Motif : trente fichiers de test montent la coquille (§ 1.6) ; **la valeur de production est le vrai client**.

---

## 8. QUESTIONS À KO (consigne, R-6) — cinq, chacune avec ses options

**Q1. Peut-on réactiver un membre désactivé, ou changer son rôle ?** *(backlog `[PRODUIT]` « une désactivation est définitive »)*
- **(a)** **Pas dans L36-4, ni pour le pilote.** La confirmation dit « définitif » ; une erreur se contourne en créant un autre nom (le premier reste pris).
- **(b)** Un lot serveur et ses écrans **juste après les cinq**, avant le lancement (deux routes ou une ; l'unicité du nom peut demander une migration, DR8 ; chemin d'identité, RENFORCÉE).
- **(c)** Dans le lot e : il **s'arrête** et attend le lot serveur.
- **Recommandation : (a) pour le pilote, (b) avant le lancement.** Le « pilote minimum » de votre table est « 41 à 45 » : rien là-dedans n'exige de revenir en arrière. *Ce que cela change pour vous* : si la salle pilote désactive la mauvaise personne, il faudra lui donner un autre nom de compte.

**Q2. Un employé voit-il les menus qu'il ne peut pas utiliser ?** *(les lignes « compte » et « personnel » n'ont rien pour lui ; « salle », « prix », « prestations » en lecture seule)*
- **(a)** **Cachés.** Il ne voit ni « Paramètres », ni « Équipe », ni « Ajouter une salle », ni « Ma salle » (**y compris** la lecture : l'assistant de salle n'a pas de mode lecture, et en créer un est un autre lot).
- **(b)** **Grisés**, avec une phrase (« réservé au responsable »).
- **(c)** **Visibles**, et le refus s'affiche au clic.
- **Recommandation : (a).** (b) double le travail (un texte et un état par entrée, en deux langues) pour un écran qui ne lui sert à rien ; (c) fabrique exactement le « bouton qui ne marche pas » que vous voulez éviter. *Ce que cela change pour vous* : un employé ne peut **pas consulter** la fiche de sa salle depuis l'application, même en lecture, tant qu'un mode lecture n'existe pas.

**Q3. Où le propriétaire allume-t-il la couche, et peut-il revenir en arrière ?**
- **(a)** Une section « Équipe » de la page Compte, **sans retour** : une fois allumée, elle reste (le serveur n'a aucune route pour l'éteindre, M06). L'écran le dit **avant** la confirmation.
- **(b)** Idem, **avec un retour** tant qu'il n'y a que le Manager : une route neuve et sa règle (un lot serveur, chemin d'identité, RENFORCÉE).
- **(c)** Une entrée de navigation « Personnel » réservée au propriétaire (au lieu de la page Compte).
- **Recommandation : (a).** Pas de contrat neuf, pas de retour à tester ; la phrase d'avertissement est honnête. *Ce que cela change pour vous* : un propriétaire qui l'allume par erreur la garde — il peut n'avoir qu'un Manager, mais ses postes demanderont un nom et un mot de passe.

**Q4. Le recours d'un Manager seul qui perd son mot de passe** *(DR5 : « l'administrateur Zwadj après vérification »)*
- **(a)** **Vous, en SQL, après vérification** : comme aujourd'hui, aucun écran.
- **(b)** Un écran sous `/admin` : « réinitialiser le mot de passe d'un Manager » (route admin neuve, audit, **chemin d'identité**, RENFORCÉE).
- **(c)** Attendre le lien par e-mail (le bloc e-mail n'existe pas).
- **Recommandation : (a) pour le pilote, (b) avant le lancement.** La salle pilote a un nombre de Managers qu'on connaît ; un écran admin est un nouvel instrument d'**élévation de privilège** qu'on ne livre pas à la légère. ⛔ *Ce que cela change pour vous* : **vous êtes le recours**, par SQL manuel (backlog, `[API][IDENTITÉ]` « le recours d'un Manager seul ») ; **je n'ai trouvé aucune procédure écrite de ce SQL** (recherche de `UPDATE pro_staff_members` dans `docs/preuves` : 0 fichier).

**Q5. L'inactivité compte-t-elle ce que la personne tape ?**
- **(a)** **Non : seulement les appels au serveur** (v1, aucun contrat). Quelqu'un qui remplit lentement un formulaire pendant plus de dix minutes sans appel voit **l'écran se verrouiller** ; sa saisie est gardée.
- **(b)** **Oui** : l'écran signale l'activité (frappe, clic) au serveur, qui la compte : **une route neuve** (K-24) et du travail serveur (chemin d'identité).
- **(c)** Oui, mais avec un **délai plus long** (dix minutes deviennent trente) : un changement de **règle** de DR5.
- **Recommandation : (a).** DR5 a prévu exactement ce cas (« l'écran de verrouillage garde la saisie en cours en mémoire, MASQUÉE ») ; (b) est un signal de plus à garder et à compter. *Ce que cela change pour vous* : **un client au comptoir qui met du temps à répondre voit l'écran se verrouiller** — le Manager ou l'employé doit retaper son PIN, **la saisie reste là**.

---

## 9. LIMITES — écrites pour ne pas se lire comme tenues

1. **Aucune exécution** : ni l'app Pro, ni l'API, ni la base de développement (consigne R-7). Tout « l'écran affiche » de § 1.2 est **une inférence de lecture**.
2. **Le verdict de `peekSession` est lu, pas joué** : que K-17 ne rende **aucun** membre après dix minutes d'inactivité est la base de S-297 ; **le premier test du lot b l'écrit rouge d'abord**.
3. **Les textes arabes ne sont pas relus par un humain** (24 clés existantes, ~100 à écrire) : la relecture est un geste qui **bloque** les lots a à e pour leur partie arabe (backlog `[I18N]`).
4. **Le relevé des actions d'écriture de salle, prix et prestations dans les écrans qu'un employé ouvre n'est pas fait** (P10) : c'est la première tâche du lot d, **pas ce cadrage**.
5. **Les tailles du § 6** sont relatives à un seul lot de référence, **estimées**, jamais mesurées.
6. **Le coût de la couche** (un appel au démarrage, un par 30 s et par onglet visible) **n'est pas mesuré** (comme celui de D356).
7. **Aucun fichier de design** (M23) : la mise en page est composée avec les éléments existants ; **si Ko en a un en tête, il manque**.
8. **Le comportement d'un gestionnaire de mots de passe** (ME-9) et **le rendu réel à 360 px en arabe** ne se mesurent pas en test : **gestes de Ko**, au lot (forme C).
9. **ME-4 et ME-15 laissent chacun une fenêtre écrite**, pas fermée.
10. ⛔ **La MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement** (D321). Ce cadrage n'y touche pas.

### Scénarios de Ko proposés (forme C : écrits AVANT le code, joués à la clôture de chaque lot)

- **a** : se connecter avec un nom de compte et un mot de passe ; recevoir un PIN et **ne plus pouvoir le revoir** ; changer son mot de passe ; « Verrouiller » ; « Quitter ce poste ». *En arabe, à 360 px.*
- **b** : sur un poste reconnu, choisir son nom, taper le PIN ; **se tromper trois fois**, voir l'aide ; se débloquer par le mot de passe ; laisser l'écran **onze minutes**, le voir se couvrir ; déverrouiller **en tant que quelqu'un d'autre** et constater que le **brouillon d'un client a disparu**.
- **c** : sur un pro avec e-mail vérifié, lire l'avertissement, allumer la couche, recevoir le PIN, constater que **tout le reste marche** ; sur un pro **sans** e-mail vérifié, voir la carte qui renvoie vers la section e-mail.
- **d** : (après création d'un employé **par l'API**) ouvrir l'application comme employé : **aucune entrée ne répond 403**.
- **e** : créer un employé, noter son mot de passe temporaire, **ne plus pouvoir le revoir**, le réinitialiser, le désactiver ; essayer de désactiver le **dernier Manager**.
