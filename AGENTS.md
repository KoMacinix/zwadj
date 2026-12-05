# AGENTS.md — Règles pour l'agent de code (Zwadj)

## Contexte
Marketplace de réservation de salles de mariage (Algérie), bilingue FR/AR + RTL, mobile-first.
Deux apps : Client (public, SSR) et Pro (offline-first plus tard). Périmètre actuel = MVP étroit.

## Stack (ne pas dévier sans accord)
- Monorepo pnpm : apps/client (Next.js, App Router), apps/pro (React+Vite), apps/api (NestJS), packages/{ui,i18n,types,config}.
- TypeScript strict partout. PostgreSQL + Prisma. **Jobs différés via pg-boss (pas de Redis au MVP — migration possible vers Redis/BullMQ plus tard sans refonte)**.
- Paiement : **Chargily uniquement au MVP** (agrège CIB + Edahabia ; BaridiMob différé, intégration séparée à évaluer plus tard).
- i18n : **next-intl** côté apps/client (SSR), i18next côté apps/pro. packages/i18n contient messages + formatters, pas le runtime.
- Validation : Zod (partagé front/back). Tests : Vitest (+ Playwright pour l'e2e).
- **Pas d'apps/admin au MVP.** Validation/publication des salles via endpoints admin protégés + accès direct DB (DBeaver) en interne. ⛔ *(D318, 01/10/2026 : **révisée par arbitrage de Ko** — « Je veux une page d'administration. » Décision produit n°4 ANNOTÉE, pas réécrite : `ZWADJ_CONTINUITE.md`, « Les décisions produit tranchées », item 4. Périmètre, emplacement et création du premier compte admin : lot de cadrage À VENIR, dû à l'arbitrage de Ko — rien n'est codé par cette phrase.)* ⛔ *(D320, 01/10/2026 : **cadrage écrit** — `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 28 » ; l'emplacement (dont une application séparée), la langue, le premier admin, le rejet, la sécurité et le découpage sont des **décisions dues à Ko** (D-1 à D-10). Toujours rien de codé.)* ⛔ *(D321, 01/10/2026 : **D-1 arbitrée par Ko**, mot pour mot : « a2. Une section `/admin` dans l'app Pro. » ⇒ **« pas d'app admin » TIENT** — aucune application séparée, aucun paquet `apps/admin`. Les autres arbitrages : bloc « ADMINISTRATION » des invariants, ci-dessous ; texte complet : `ZWADJ_CONTINUITE.md`, cadrage du rang 28, § 6.)*

## Palette & design tokens
- **Palette double, une par app** (pivot décidé après la tranche Auth — remplace l'ancien accent unique) :
  - **Client** (`apps/client`, `theme.css`) : `--accent: #da3642`, `--accent-strong: #b32c36` (hover/actif), `--accent-soft: #fdeef0` (fond décoratif clair, jamais du texte dessus), `--on-accent: #ffffff`. Ramp de support pour les tranches marketing : `--rose-pale: #fdeef0`, `--sage: #f5a7b0`, `--star: #ebb04a`.
  - **Pro** (`apps/pro`, `theme.css`) : `--accent: #211c1b`, `--accent-strong: #0d0a09`, `--accent-soft: #f1efee`, `--on-accent: #ffffff`.
  - Zinc reste la base neutre partagée (`--bg`, `--ink`, `--line`, etc.) dans `packages/ui/styles.css`, qui ne définit plus AUCUNE valeur d'accent — chaque app pose son bloc accent dans son propre `theme.css`, importé après `packages/ui/styles.css`.
- **Contrainte AA vérifiée, à respecter strictement** : `#DA3642` passe le contraste AA (4.58:1) sur fond blanc pur uniquement — **jamais** comme couleur de texte sur `--bg-2`/`--bg-3` (cartes, sections, ratio 4.32:1 = échec). Sur ces fonds, utiliser `--ink`/`--ink-2` pour le texte, `--accent` réservé aux boutons pleins (fond accent + texte blanc) et aux éléments non-textuels.
- Police : Readex Pro, **auto-hébergée via `@fontsource`** — jamais d'import Google Fonts (`fonts.googleapis.com`), même si un document de référence plus ancien l'utilise ainsi.
- **Ignorer toute mention de "gold/cream/Cormorant Garamond/Manrope"** dans d'anciens documents — obsolète, pivot déjà effectué.
- Toute variable de token nommée `--gold*` doit être renommée `--accent*` lors de l'extraction — ne pas propager l'ancien nom. Idem pour toute référence à l'ancien `#C81E63` (framboise) ou `#E8495F` (corail intermédiaire, jamais passé en prod) : périmés, remplacés par les valeurs ci-dessus.

## Architecture
- Couches : Controller → Service/Use-case → Repository → DB. Adapters (ports) pour tout SDK externe (paiement, email, stockage).
- La logique métier ne dépend pas du framework ni des SDK. Interfaces > implémentations (DI NestJS).
- DTOs + validation Zod aux frontières.

## SOLID & patterns
- Respecter SOLID. Utiliser : Repository, Service, Strategy (paiement + tarification), Adapter, State machine (cycle de vie réservation), Factory, événements pour les notifications.
- NE PAS sur-abstraire. Pas de CQRS/event-sourcing/DDD lourd. Simplicité > cleverness. Un pattern doit enlever une vraie douleur.

## Modèle de réservation (décisions produit validées — ne pas redécider)
- Une salle définit un **mode** : `single_slot` (1 réservation/jour) ou `multi_slot` (plusieurs créneaux/jour).
- Chaque salle a des **SlotTemplate** (créneaux) : nom + heure début + heure fin, personnalisables dès le MVP (pas seulement une liste figée).
- Le flux est **request-to-book**, jamais instant-book : Client envoie une demande (pending) → Pro accepte/refuse → si accepté, paiement de l'acompte → confirmed.
- **Un seul modèle `Booking`** traverse tous les statuts (pending → accepted/declined/expired → confirmed → cancelled) — pas de `BookingRequest` séparé.
- **Chevauchement de créneaux entre demandes "pending" est autorisé** (la salle tranche manuellement laquelle accepter).
- **Chevauchement entre réservations "accepted/confirmed" est INTERDIT** — garanti par contrainte BDD (EXCLUDE USING gist sur la plage date+heure, btree_gist), jamais une simple vérification applicative.
- Dès qu'une demande passe à "accepted", toute autre demande "pending" qui chevauche doit être marquée en conflit visible côté Pro (pas auto-refusée sans confirmation).

## Prestations, commission, visites & incitation cashback (décisions produit validées — ne pas redécider)
- Chaque salle définit ses propres `Service` avec un `pricingType` parmi 4 : `fixed`, `per_guest`, `tiered`, `per_unit`. Pas de formule libre.
- `ServicePricing` est une **table séparée** de `Service` (relation 1-1) pour les 3 modes non-tiered ; les services `tiered` n'y ont pas de ligne, leurs prix vivent dans `ServiceTier`. La correspondance entre `Service.pricingType` et quel mode est rempli est une garantie **applicative** (couverte par des tests), pas une contrainte de base de données entre les deux tables — exception consciente et documentée à "garanti par la BDD".
- `Venue.commissionRate` est variable (1–5%), fixée et modifiable uniquement par Zwadj admin (endpoint protégé), jamais par le pro. Snapshotée sur chaque `Commission` au moment de la réservation.
- **La commission se calcule uniquement sur le prix de base de la salle** (résolu à la date, règles saisonnières incluses) — **jamais sur le total incluant les prestations**.
- Les **visites** sont un système entièrement séparé des réservations de fête : `VisitAvailability`/`VisitBooking`, **auto-confirmées à la création** (pas d'approbation pro). Une visite dure **30 minutes fixes** pour toute la plateforme (D58, `VISIT_DURATION_MINUTES`) et **ne franchit jamais minuit** (`CHECK` à 1440, contre 2880 pour les créneaux de fête). ⚠ **D59 a RENVERSÉ la tolérance au chevauchement** : un créneau de visite `CONFIRMED` est **EXCLUSIF**, garanti par l'index unique **partiel** `visit_bookings_no_double_confirmed` (`WHERE status = 'CONFIRMED'` — c'est ce filtre qui permet à une annulation de LIBÉRER le créneau). Le pro est notifié sur les canaux qu'il choisit (D60 : `notifyByEmail`/`notifyBySms`, au moins un obligatoire par `CHECK`, transport SMS = **WhatsApp**) et peut annuler/contacter le client.
- Incitation anti-fuite : paiement acompte en ligne = **−1000 DA automatique**. Paiement cash + reçu envoyé = **1000 DA reversé après vérification avec la salle**, jamais sans une vraie demande de réservation Zwadj préexistante (`CashbackClaim` toujours lié à un `Booking` existant). Le 1000 DA est prélevé sur la commission due par la salle, jamais sur les fonds propres de Zwadj.
- Navigation client : nav complète visuelle (Accueil/Salles/Prestataires/Inspirations/Mes outils/Communauté), seuls Accueil et Salles fonctionnels au MVP. ⚠ **Écart assumé au cadrage initial (lot UI-N1)** : les 4 rubriques non construites ne sont **PAS des liens vers une page « Bientôt disponible »** — ce sont des `<span>` marqués « Bientôt », hors de l'ordre de tabulation. Les câbler sans page produirait 4 × 404, **pire qu'une absence** : le visiteur croit à une panne, pas à un chantier. Pour créer les vraies pages plus tard, remplacer les `<span>` par des `<Link>` dans `site-nav.tsx` — un tableau à une ligne près.

## Invariants (INTERDIT de les casser)

- ⚠ **L'AUTORITÉ SUR LES GARANTIES DE LA BASE EST LA MIGRATION, JAMAIS `schema.prisma` (D186).**
  Prisma **n'exprime pas** les index uniques partiels, les `CHECK`, les `EXCLUDE`
  ni les FK composites — c'est la raison d'être de toute la doctrine de
  migrations manuelles de ce dépôt. ⚠ **Erreur commise sur le chemin de
  l'argent** : `schema.prisma` montrant `@@index([bookingId])` sur `payments`, un
  cadrage a conclu que « rien n'empêche deux paiements `PAID` » et a proposé
  d'ajouter l'index — or `payments_one_paid_per_booking` **existait depuis
  juillet 2026**, avec exactement cette définition. **Avant d'affirmer qu'une
  garantie manque, la chercher dans `prisma/migrations/`, pas dans le schéma.**
- ⚠ **UNE GARDE DU CHEMIN DE L'ARGENT VIT DANS UN MODULE PUR (D187 — motif
  RÉÉCRIT par D192).** L'architecture ne bouge pas ; le motif écrit, si. Il
  disait : « une garde enfouie dans un service qui importe Prisma n'est pas
  exécutable là où le client n'est pas généré ». **Cette limite d'environnement
  n'existe plus** (D192) — et une règle adossée à une limite levée cesse d'être
  une règle, elle devient une habitude que personne ne sait plus défendre.
  ⚠ Le motif qui TIENT est la vitesse, pas l'exécutabilité : un module sans
  dépendance se rejoue en millisecondes, sans base, sans client généré, sans
  amorçage Nest. C'est ce qui permet de le **neutraliser et le rejouer à chaque
  passage** — une spec de service ne se rejoue qu'aux portes lourdes, donc plus
  rarement, donc plus tard. Sur le chemin de l'argent, « plus tard » est le
  défaut. Les règles vont dans un module sans dépendance (`payment-intent.ts`,
  comme `pricing-engine`), le service ne fait que lire et écrire.
- ⚠ **AUCUNE VALEUR RÉELLE DANS UN FICHIER D'EXEMPLE (D200).** `.gitignore` ne
  couvre que `.env` — **pas `.env.example`**, qui est SUIVI, poussé, et recopié
  par chaque poste. Les clés Chargily de test y ont vécu en clair. Un fichier
  d'exemple documente des NOMS de variables et des FORMATS, jamais des valeurs.
  ⚠ Corollaire de méthode : **un audit de secrets ne se tronque pas.** Le premier
  balayage s'était terminé sur un `head -10` rempli de faux positifs et affichait
  « (fin) » — un audit tronqué se lit exactement comme un audit complet.
- ⚠ **UNE GARDE QUI VIT DANS UN COMPOSANT SERVEUR NEXT EST INVISIBLE (D205).**
  Le repli sur des salles fictives était un ternaire dans `page.tsx` : correct, et
  jamais exécuté par un test — muter la page laissait 19 tests verts et aurait
  envoyé six salles inventées aux visiteurs. Toute décision de ce genre devient
  une **fonction pure** qui reçoit son environnement en paramètre
  (`previewVenuesFor(nodeEnv)`), appelée par la page. Elle ne décide toujours pas
  seule ; elle devient seulement mesurable.
- ⚠ **SIX FAÇONS DONT UN TEST NE MESURE RIEN (D209).** Toutes relevées par le
  harnais de neutralisation, aucune par relecture :
  1. **mesure confondue** — l'assertion est vraie pour une autre raison que celle
     qu'on croit (la ligne « créneau » manquait au récapitulatif parce qu'on était
     À l'étape créneau, pas parce que le créneau avait été effacé) ;
  2. **mutation auto-neutralisée** — muter un `useMemo` dont les dépendances
     n'incluent pas la variable mutée ne change rien ;
  3. **rôle absent** — `queryByRole("link")` sur un `<a>` SANS `href` rend `null`
     même quand le bloc s'affiche : le test passait sur un écran cassé ;
  4. **fixture à un seul élément** — `join(";")` et `join(",")` rendent la même
     chaîne sur une liste d'un élément : le séparateur ne se mesure qu'à deux ;
  5. **nom accessible plus riche qu'attendu** — le nom d'un jour de calendrier
     porte son état et son tarif, donc `/^15$/` ne correspond à rien ;
  6. **valeur monétaire tapée à la main** — `Intl` en `fr-DZ` insère des espaces
     insécables ÉTROITES (U+202F) ; « 1 000 000 » écrit au clavier ne correspond
     à rien. La valeur attendue vient du formateur.
- ⚠ **CHARGILY COMPTE EN DINARS, PAS EN CENTIMES (D195).** Mesuré : `amount: 5000`
  affiche « 5 000,00 DA » sur sa page de règlement, et `amount: 1` est refusé par
  « must be greater than or equal to 50 ». Notre système compte en **centimes**
  partout ; la conversion vit dans `chargily.gateway.ts` et **nulle part
  ailleurs**. ⚠ Elle **refuse** un montant qui n'est pas un dinar entier au lieu
  de l'arrondir : arrondir là serait un second calcul du même montant (D188) et
  masquerait le défaut amont derrière un paiement qui « marche ». Le facteur 100
  était silencieux — aucune porte ne l'aurait vu.
- ⚠ **AUCUNE URL DE RETOUR NE FAIT FOI DU PAIEMENT (D196).** `successUrl` et
  `failureUrl` disent au fournisseur où renvoyer, rien d'autre. Une redirection
  de navigateur se rejoue, se forge et se perd : la seule source de vérité est le
  webhook signé. Les deux pages affichent « vérification en cours » et lisent le
  statut chez nous.
- ⚠ **LES PORTES API S'EXÉCUTENT EN BAC À SABLE — NE PLUS LES DÉCLARER AVEUGLES (D192).**
  Pendant toute la tranche Q + E3, `typecheck`, `test` et `build` de l'API ont
  été rapportés « non exécutables », et une erreur de type est partie en
  livraison par ce trou. **Le diagnostic était faux.** `prisma generate` échoue
  pour deux raisons distinctes, dont une seule est un mur :
  1. `prisma.config.ts` appelle `env("DATABASE_URL")` et **jette avant de
     générer** — une URL factice suffit, `generate` ne se connecte à rien ;
  2. le téléchargement du `schema-engine` rend **403** — contourné par
     `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true`, le générateur `prisma-client` de
     Prisma 7 étant en WASM et n'ayant jamais eu besoin de ce binaire.

  ```
  pnpm install --filter "@zwadj/api..." --ignore-scripts
  cd apps/api && DATABASE_URL="postgresql://u:p@localhost:5432/zwadj" \
    PRISMA_SCHEMA_ENGINE_BINARY=/bin/true npx prisma generate
  ```
  Après quoi : `typecheck` exit 0, `lint` exit 0, **41 fichiers / 424 tests**,
  `nest build` exit 0. ⛔ **Reste hors de portée** : tout ce qui exige un
  PostgreSQL réel — migrations et tests d'intégration. Il n'y a ni serveur ni
  utilisateur `postgres` dans le bac à sable.
  ⚠ **La leçon dépasse Prisma** : « non exécutable » est une **mesure**, pas une
  impression. Un empêchement se relève avec son message d'erreur exact, et se
  re-teste à chaque tranche — sinon il se recopie de rapport en rapport bien
  après avoir disparu, et couvre exactement ce qu'il prétendait signaler.
- ⚠ **UN CHEMIN D'API DONT L'ACTION EST UNE VARIABLE ÉCHAPPE AU TEST DE CONTRAT (D182).**
  `contract-api-client.int-spec.ts` relève les chemins dans les **sources** du
  client et remplace chaque `${…}` par un joker. Le raccourci
  `act(id, action)` déclarait donc `/quotes/*/*`, qui correspond à `send` comme à
  `deliver`, à `decline` comme à `cancel` : **les deux renommages de Q2 et Q3a
  étaient invisibles au seul test conçu pour les voir.** Le littéral doit être
  **dans** l'appel à `request(...)`, sans intermédiaire — un `post(path)` maison
  rend les routes invisibles au lieu de les révéler. Un joker qui couvre tout ne
  couvre rien.
- **NEUTRALISER D'ABORD, VÉRIFIER EN RÉEL, SUPPRIMER ENSUITE (D183).** Trois
  lots, pas un. Une colonne se neutralise (plus lue ni écrite), la bascule est
  vérifiée sur base réelle, **puis** elle se supprime. Tant que la colonne est
  là, le retour arrière est un déploiement ; après, c'est une restauration de
  sauvegarde. ⚠ Q4 est le premier point de non-retour de la série `Q`.
- **UN DÉFAUT DE CONFIGURATION SUR LE CHEMIN DE L'ARGENT NE FAIT RIEN.**
  `PAYMENTS_ENABLED` vaut `false` en l'absence de valeur — un drapeau dont
  l'absence vaudrait « activé » s'allumerait seul au premier déploiement où la
  variable manque. Et il est **exigé explicitement en production** malgré ce
  défaut : le défaut protège de l'allumage accidentel, l'exigence protège de
  l'inverse. ⚠ Les variables d'environnement sont des **chaînes** :
  `Boolean("false")` vaut `true`.

- **DOCTRINE DES BORNES (D55).** ⚠ **SIX bugs de la même famille.** **Avant d'écrire une validation de borne, écrire le cas RÉEL qu'elle doit accepter** : la soirée 20h→02h, la saison novembre→février, le blocage qui inclut son dernier jour. Si la validation le refuse, **c'est la validation qui a tort**. Une borne ne se valide **jamais deux fois** : si le schéma l'autorise, l'écran ne la restreint que délibérément et par écrit. Une borne traduite doit **se relire dans les mêmes termes** — écrire « au 10 » et relire « au 11 » fait corriger une erreur qui n'existe pas.
  ⚠ **5ᵉ (D135)** : `contactEmail` était **requis** en Zod alors que `bookings.contact_email` est `String?` **depuis toujours**. Le cas rejeté n'avait rien d'un cas limite — c'était le client algérien au comptoir, sans e-mail — et il rendait le parcours sur place inachevable. **La base disait déjà le contraire de la borne.**
  ⚠ **6ᵉ (D147)** : la fenêtre des visites demandait `to = aujourd'hui + 92 jours`, alors que le schéma compte **bornes INCLUSES** (`(to - from) / 86400000 + 1 > 92`) — donc 93 jours, donc 400 à chaque chargement. **Toute borne côté front est IMPORTÉE du contrat** (`AVAILABILITY_MAX_WINDOW_DAYS`), jamais recopiée : le « −1 » n'est pas un ajustement empirique, c'est la traduction de « bornes incluses ».
- **Le fuseau et le calendrier ne se dérivent JAMAIS de la locale (D48, D56).** UTC+1 sans heure d'été ; semaine du **dimanche** au samedi ; week-end **vendredi-samedi** (et c'est le PIC de la demande, pas un creux à griser). ⚠ CLDR/`Intl` répond « samedi » pour `ar-DZ` : **s'en écarter est délibéré, ne pas « réaligner »**. Deux numérotations coexistent : JS/API `0 = dimanche … 6 = samedi`, ISO `1 = lundi … 7 = dimanche` — tous les modules de grille raisonnent en **JS**.
- **24 h EXCLUSIVEMENT (D57).** `formatWallClock`/`formatSlotRange` de `@zwadj/types` sont les **seuls** formateurs d'heure. `Intl.DateTimeFormat` est **interdit pour l'heure** (bascule en AM/PM selon la locale du moteur), autorisé pour dates/mois/jours. **Aucun `<input type="time">` dans le dépôt** : il est rendu par le navigateur dans SA locale et affiche AM/PM en anglais → utiliser `TimeSelect` (`apps/pro/src/venues/time-select.tsx`).
- **UN SEUL LEVIER DE TEST PAR CLASSE DE PROTECTION (D128).** Les variables `THROTTLE_*` de `auth.throttle.ts` couvrent **toutes** les limites, `/auth` **et** le limiteur par défaut (`DEFAULT_THROTTLE`). ⚠ Le limiteur global était codé en dur dans `app.module.ts` et échappait au levier : mesuré, **51 refus en 429 sur 150 lectures** d'une route publique, ce qui fait échouer une suite par grappes sur des tests sans rapport. **Ne jamais créer un second mécanisme** pour relâcher la même protection — c'est deux endroits où se tromper, et un jour un seul des deux désactivé en croyant les avoir tous les deux. ⚠ Ces variables restent **hors du schéma env validé** : en production rien n'est défini, les défauts (100 / 60 s) s'appliquent.
- **UN TOKEN PARTAGÉ NE SE DÉPLACE PAS POUR UN ÉCRAN (D129).** `.alert-error` rendait `--danger` sur `--danger-soft` à 4,41:1 (AA en demande 4,5 à 13 px). Corriger en bougeant `--danger` aurait touché `.btn-danger`, les bordures d'erreur et les textes d'erreur, **dans les deux apps et les deux thèmes** — c'est exactement UI-D1 → UI-D2. La réponse est un token **dédié** (`--danger-ink`), déclaré sur **tous** les thèmes : un token absent d'un thème retombe sur `inherit` et rend l'écran **pire** qu'avant.
- **Un seul endroit par formule.** Les constantes de temps vivent dans `@zwadj/types` ; `PUBLIC_BASE_WHERE`/`PUBLIC_DETAIL_STATUSES`/`SLUG_PATTERN` sont exportés de `venues-public.service.ts` et partagés par le détail, `/availability` et `/visit-slots` ; `PriceInput` est exporté de `venue-form.tsx`. Deux formules concurrentes du même calcul finissent toujours par diverger — et la divergence est silencieuse.
- **Les doubles de test du client venue vivent dans `apps/pro/src/test-support/client-doubles.ts`, un seul endroit.** Ils étaient recopiés dans sept fichiers ; chaque extension du contrat les cassait tous les sept. ⛔ *(D331, 13/10/2026 : **le faux serveur est HONNÊTE** — `makeVenueServerDouble` : une écriture n'existe qu'à la **réponse** de l'appel, une lecture rend l'état **au moment de l'appel**, un acte « ailleurs » est possible, une réponse peut être retenue. Un test dont le faux serveur fabrique l'effet avant de répondre est vert pour la mauvaise raison (D326, « Ma salle »). Gardes : cibles D-1 à D-3 de `neutralize-r37.py`.)*
- Réservations/disponibilités : autoritaires serveur, rejeter l'écriture perdante sur les statuts confirmés. JAMAIS de last-write-wins sur une réservation acceptée/confirmée.
- Anti-double-réservation garanti par la BDD (EXCLUSION btree_gist) pour les réservations acceptées/confirmées — pas juste une vérif applicative.
- ⚠ **L'IDEMPOTENCE N'EST PAS IMPLÉMENTÉE. Cette ligne a longtemps prétendu le contraire.** Vérifié en août 2026 : **zéro** mécanisme de clé d'idempotence dans le dépôt. `POST /venues/:slug/bookings` **crée deux demandes PENDING** sur un double clic. Le webhook Chargily n'existe pas encore. Ce qui est DÛ, et qui reste dû : clé d'idempotence sur `POST /bookings`, signature du webhook vérifiée **avant tout traitement**, déduplication par `event id`. `WebhookEvent` porte déjà `@@unique(provider, eventId)` au schéma — la table existe, le code non. **Un invariant écrit au présent alors qu'il n'est pas tenu est pire qu'une absence de ligne** : il fait croire le travail fait.
- **TOUT STATUT SERVANT À DÉCIDER UNE TRANSITION SE LIT DANS LA TRANSACTION (D117, D121).** Sous verrou (`SELECT … FOR UPDATE`) ou par check-and-set (`updateMany` conditionné au statut) — **jamais avant**. Le contrôle d'avant transaction est **supprimé**, pas doublé : une seule autorité par question (D78). ⚠ Le cas SÉQUENTIEL peut rendre un 409 correct pendant que le cas CONCURRENT passe : c'est ce qui a masqué le trou pendant quatre lots. Deux acceptations simultanées de la même demande écrasaient les dates et **notifiaient le client deux fois** ; l'`EXCLUDE` n'y peut rien, une ligne ne chevauche pas elle-même.
- **TOUTE VIOLATION DE CONTRAINTE SE TRADUIT EN ERREUR MÉTIER.** `quote.convert` rendait **409** quand la garde applicative voyait le conflit et **500** quand la base l'arrêtait — le même empêchement, deux réponses. Sur un paiement, ce serait un client qui ne sait pas s'il a payé.
- **TOUTE LISTE VENUE DU RÉSEAU PASSE PAR `Array.isArray` (D120) — ⚠ DEVANT UN RENDU, PAS DEVANT UN CHARGEUR (D133, D142).** Sans garde, une réponse malformée fait tomber la section au rendu (`rows.map is not a function`). ⚠ **Mais devant un `.filter` situé DANS un chargeur sous `try/catch`, la même garde est NUISIBLE** : le `catch` contient déjà l'échec et affiche « Indisponible » ; la garde le remplace par un **0**, c'est-à-dire un compte FAUX présenté comme un fait sur une réponse de proxy en 502. Deux sentinelles rougissent si on la réintroduit par réflexe. ⚠ Et un champ de mauvais **type** n'écroule pas React — **il l'affiche** : sans garde devant le rendu, l'entonnoir annonce « deux envoyés · undefined aboutis », plus insidieux qu'une chute, parce qu'une chute se voit. ⚠ Et **chaque section a SA frontière d'erreur** (`SectionErrorBoundary`), jamais une seule autour de la page : la garde de forme ne peut rien contre un tableau **valide** dont les **lignes** sont amputées. Avant D120, il n'existait **aucune** frontière dans le dépôt — une section qui levait emportait l'écran entier, devis compris.
- **LE MUTEX SINGLE-FLIGHT COUVRE TOUT EFFET DE MONTAGE À EFFET DE BORD (D115), pas seulement le refresh.** Il existait et fonctionnait, mais `bootstrap()` appelait le réseau en direct : un seul des deux chemins était couvert, et `StrictMode` suffisait à révoquer toutes les sessions de l'utilisateur. ⚠ Aucun mutex JS ne peut couvrir **deux onglets** — l'arbitrage remonte au serveur (D116).
- **UNE ROUTE SANS `@Roles` EST UN CHOIX ÉCRIT, PAS UN OUBLI (D119).** Les routes authentifiées sans rôle sont confrontées à une liste blanche justifiée dans `rbac-all-routes.int-spec.ts`. Une route privée de son `@Roles` **sortait du périmètre** des tests « pour chaque route pro », donc de toute surveillance.
- **LA PROPRIÉTÉ D'UNE SALLE SE TRAVERSE PAR LA RELATION (D149).** `Venue.ownerId` référence **`ProProfile.id`**, PAS `User.id` — le schéma le dit : `owner ProProfile @relation(fields: [ownerId], references: [id])`. L'idiome est `where: { id, deletedAt: null, owner: { userId } }`. ⚠ Un correctif a passé l'id **utilisateur** dans `ownerId` : la route rendait **404 pour tous les pros**, et le nom du champ avait suffi à le rendre crédible. **Un identifiant qui « ressemble » se relève, il ne se devine pas.**
- **UNE RÉUTILISATION D'ENDPOINT SE VÉRIFIE SUR L'ÉTAT RÉEL LE PLUS COURANT DE LA DONNÉE (D146).** Le calendrier pro consommait la route publique : le motif était juste (ne pas dupliquer le moteur), la vérification manquait. `PUBLIC_BASE_WHERE` exige `publicationStatus = PUBLISHED`, or l'état courant d'une salle neuve est **brouillon** — aucun pro ne voyait son propre calendrier avant publication. La réponse n'est pas un second moteur mais une **seconde porte de recherche** sur le même `compute` (D145), avec un test d'intégration qui exige l'**égalité stricte** des deux réponses.
- **LES POINTS D'ENTRÉE SONT FERMÉS À UNE SESSION OUVERTE (D148).** `RequireProSession` empêchait d'entrer sans session ; rien n'empêchait d'en sortir vers `/auth/connexion` **avec** une session valide. ⚠ **Deux routes restent ouvertes et ce n'est PAS un oubli** : `/auth/reinitialisation` et `/auth/verification-email` consomment un jeton reçu par e-mail — la vérification d'adresse est même atteinte *après* un changement d'e-mail, donc forcément connecté.
- **UN CHAMP DE SAISIE PORTE UN `<label>` VISIBLE (D143).** `aria-label` seul sert les tests et la voix, et laisse des cases nues indistinguables à l'œil.
- ⛔ **LE TÉLÉPHONE EST UN MODÈLE DE PAYS, UNE SEULE AUTORITÉ ; UN NOM ET UN E-MAIL, UNE SEULE RÈGLE (D325, rang 32).** `PHONE_COUNTRIES`
  (`packages/types/src/phone.ts`) est la **donnée** — indicatif, longueur nationale, premiers chiffres admis, zéro de ligne — dont tout se
  **dérive** : `normalizePhone` et `dzPhoneSchema` (le contrat), `applyPhoneInput` (la règle de SAISIE d'un champ : chiffres seuls, au plus la
  longueur du modèle, premier chiffre refusé GARDÉ SEUL puis saisie suivante bloquée, collage reconnu), `isPhoneComplete`, `toE164`. **Mobile
  seulement** (Ko, 04/10/2026 ; la destination des notifications est WhatsApp, D60). ⛔ **Jamais « +213 » écrit en dur dans un composant** : gardé
  par `apps/client/src/lib/phone-literal-guard.test.ts` (elle lit l'arbre TypeScript des deux apps et de `@zwadj/ui`, hors tests ; mordue par les
  cibles L-1 à L-3 de `neutralisation/neutralize-r32.py`). **Un champ de téléphone est `PhoneField` de `@zwadj/ui`** : drapeau et indicatif devant,
  chiffres seuls dans un `<input type="tel" inputMode="numeric">` **sans `maxLength`** (un collage long ne doit pas être rogné AVANT la règle),
  boîte `dir="ltr"` même dans une page arabe. La valeur du formulaire est la suite de chiffres NATIONAUX ; `toE164` la convertit à l'envoi, et
  **le format envoyé à l'API n'a pas changé** (`+213` puis 9 chiffres). **Ajouter un pays = UNE entrée de `PHONE_COUNTRIES`** : le compilateur
  exige son drapeau (`PHONE_COUNTRY_FLAGS`, un `Record<PhoneCountryId, …>`), un test exige son nom, son gabarit et son message dans les deux
  catalogues. **Le nom d'une personne et l'e-mail de contact** vivent dans `packages/types/src/contact.ts` (`PERSON_NAME_PATTERN` ; l'e-mail est
  le `.email()` de Zod) : le serveur (`bookingCreateSchema`, `quoteConvertSchema`) **refuse ce que l'écran refuse, parce que c'est la même fonction**
  (D147). ⚠ **Quatre écrans** passent le numéro par un schéma qui le re-canonise : `toE164` y est **redondant, pas faux** (mesuré, D325 ; backlog).
  ⛔ *(D328, 11/10/2026 — **CADRÉ, RIEN N'EST CODÉ** : le numéro d'un compte ne sera une identité qu'une fois **vérifié par un code WhatsApp** (`phone_verified_at`), unique en base **sur les numéros vérifiés seulement** ; la fiche d'un pro est **unique par `(pro, numéro)`** et commune à toutes ses salles ; les numéros du pro (`phone`, `phone2`) restent à part (R7). Aujourd'hui `PATCH /me` écrit le numéro sans code, aucun téléphone n'est unique, aucune recherche par téléphone n'existe, le transport WhatsApp est un logueur de développement. ⚠ L'en-tête de `phone.ts` (« `(venueId, phone)` ») est **contredit** par la fiche par pro. `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 35 ».)* ⛔ *(D336, 23/10/2026 : **LA FICHE EST CODÉE** (rang 41, clos sur le code) — unique par `(pro, numéro)` **et** par `(pro, e-mail)` (index PARTIELS de la migration `20261022120000_pro_client_records`) ; « aucun téléphone n'est unique, aucune recherche par téléphone n'existe » reste vrai du numéro d'un **compte**, plus de celui d'une fiche : la recherche K-1 cherche dans les fiches DU PRO, jamais dans les comptes (M-4). Le reste de ce cadrage — le code WhatsApp, `phone_verified_at`, `PATCH /me` — est inchangé (L35-5) ; l'en-tête de `phone.ts` n'est pas corrigé (ce lot ne l'a pas ouvert). Annoté, pas réécrit.)*
- ⛔ **LE PDF D'UN DEVIS IMPRIME LA VALEUR STOCKÉE, ET SON MOTEUR NE FAIT RIEN D'AUTRE QUE RENDRE (D326, rang 33).** `GET /api/v1/quotes/:id/document` met en forme les centimes **stockés** du devis (`deposit_cents`, `total_cents`, `lines`…) avec `formatDZD` de `@zwadj/types` ; il **ne recalcule jamais** un montant à partir des règles de prix actuelles (Ko : le seul moyen légitime de changer le montant imprimé est de modifier l'acompte stocké), n'importe ni `pricing-engine` ni `deposit`, n'écrit aucun statut ni aucune ligne, **ne stocke aucun binaire**, et **refuse** (409) une version qui n'est plus la dernière de sa chaîne. Son moteur (`PlaywrightPdfRenderer`, `playwright-core`) rend un document où **tout ce qui est inséré est échappé** (`html` : `raw()` seul exempte), avec **JavaScript coupé, réseau avorté, navigateur fermé sur tous les chemins** ; la police arabe est celle du **dépôt**, embarquée (`data:`). ⛔ **Aucun écran ne dit que Zwadj a envoyé quoi que ce soit** tant que l'envoi réel n'existe pas (Ko, D325) : le point de branchement SMS / e-mail (`remittance-hook.ts`) **ne fait rien**. Gardes : `neutralisation/neutralize-r33.py`. ⚠ La **nécessité** des `unicode-range` des polices **n'est pas établie** (mesuré, D326 : l'intégration reste verte sans) ; le coût du moteur au déploiement **n'est pas mesuré** (backlog).
- ⛔ **LA RÉFÉRENCE D'UN DEVIS EST STOCKÉE, JAMAIS RECALCULÉE, ET SON COMPTEUR VIT DANS LA TRANSACTION QUI ÉCRIT LE DEVIS (D333, rang 39).** `DEVIS-2026-0001-0089 v1` = l'année d'**Alger** de la création de la version 1 (`algiersYear`, module pur ; jamais dérivée d'une locale ni du fuseau du serveur), le `venues.number` (séquence, **immuable**, un saut admis, une répétition refusée par la base), le numéro du devis dans cette salle et cette année, la version. ⛔ Le numéro du devis s'incrémente par le compteur `(salle, année)` **dans la transaction de création** (`INSERT … ON CONFLICT DO UPDATE … RETURNING`), **jamais « le plus grand + 1 »**, qui donnerait le même numéro à deux créations simultanées. ⛔ Une révision **recopie** année et numéro de sa tête (clé étrangère composite `quotes_chain_head_fkey`) et ne touche aucun compteur ; deux têtes de même numéro sont refusées (`quotes_reference_head_unique`, index PARTIEL `WHERE version = 1`). ⛔ **UNE formule** (`formatQuoteReference`, `@zwadj/types`, qui **lève** sur une entrée qui n'est pas un entier ≥ 1) : le serveur la rend (`QuoteDTO.reference`), le PDF **imprime la valeur lue**, le nom du fichier **s'en dérive** (`quoteDocumentFilename`) — l'application Pro ne la bâtit jamais. ⚠ Un compteur désaccordé fait échouer la création **bruyamment** (500, rien n'est écrit : la base refuse le doublon) ; le traduire en erreur métier est un contrat (backlog). Gardes : `neutralisation/neutralize-r39.py` (`--int` pour la base). `ZWADJ_CONTINUITE.md`, section D333.
- ⛔ **LA FICHE CLIENT EST AU PRO ; SA RECHERCHE NE LIT JAMAIS LE COMPTE ; LA COPIE DU NOM SUR UN DEVIS NE SE REMPLACE JAMAIS (D336, rang 41).** Une fiche (`pro_client_records`) porte un numéro OU un e-mail, et un nom en arabe OU en lettres latines (deux `CHECK`) ; elle est unique par `(pro, numéro)` et par `(pro, e-mail)` — index PARTIELS de la migration, jamais un `@@unique` (D186) ; son numéro est canonique (`CHECK`, S-50), son e-mail normalisé par UNE fonction (`normalizeContactEmail`). ⛔ **K-1** (`POST /pro/clients/lookup`) ne lit QUE les fiches du pro : `{ found: false }`, identique à l'octet pour tout identifiant sans fiche, qu'un compte Zwadj le porte ou non (M-4 — égalité stricte mesurée sur PostgreSQL ; garde de SOURCE dans `pro-clients.service.spec.ts`). ⛔ **K-2** crée par `INSERT … ON CONFLICT DO NOTHING` puis relit, jamais « lire puis insérer » ; le numéro et l'e-mail sur deux fiches : refus, rien n'est fusionné ; le numéro, le second numéro ou l'e-mail du pro : refus (`estContactDuPro`, module pur). ⛔ Le devis porte la fiche et une **copie** du nom par écriture (K-4) ; la boîte de langue la **complète** par compare-and-set sur `NULL` (K-5) et ne complète la fiche que si le nom de l'autre écriture est le même sur le devis et sur la fiche (C-C3) ; une fiche **liée** ne se modifie pas et impose ses noms. ⛔ Le PDF imprime la copie de **sa** langue, jamais l'autre en repli (S-52). ⛔ L'écran du pro : le contact d'abord, puis les noms ; la conversion (`POST /quotes/:id/convert`, inchangé) est **préremplie** (K-12, écran seul) — le nom coupé au PREMIER espace, découpage jamais stocké ; aucune écriture de fiche après sa création. Gardes : `neutralisation/neutralize-r41.py` (`--int` pour la base). `ZWADJ_CONTINUITE.md`, section D336.
- ⛔ **UN DEVIS NON OFFICIEL EST INERTE, LA BASE LE DIT, ET IL N'ENTRE DANS L'OFFICIEL QUE PAR UNE PORTE (D339, rang 43).** `quotes.is_official` (`boolean NOT NULL DEFAULT true` : un devis d'avant est officiel) ; un devis non officiel est un **BROUILLON** : statut `DRAFT` ou `CANCELLED`, ni `sent_via`, ni `sent_at`, ni `accepted_at`, **ni fiche ni nom** — la `CHECK quotes_unofficial_inert` de la migration `20261028100000_quote_unofficial_draft` (D186 : l'autorité est la migration). ⛔ **Aucune réservation ne se rattache à un brouillon** : le déclencheur `bookings_quote_must_be_official` (`BEFORE INSERT OR UPDATE OF quote_id ON bookings`, `ERRCODE check_violation`) double le refus du serveur (`QUOTE_NOT_OFFICIAL`) ; `convert` et `deliver` refusent un brouillon **sans rien écrire**. ⛔ **Une seule porte vers l'officiel** : `POST /quotes/:id/promote` (fiche **et** nom, dernière version seulement, une transaction, `UPDATE … WHERE NOT is_official`, **compte = 1 exigé**, **UNE ligne `audit_logs` sans nom, numéro ni e-mail** dans la même transaction — la première écriture de cette table) ; la révision ne choisit **jamais** le drapeau (`isOfficial` est une clé inconnue de `quoteReviseSchema`) et le **hérite** de la dernière version. La référence d'un brouillon est `BROUILLON-AAAA-SSSS-NNNN vN` (UNE formule, `formatQuoteReference` ; la promotion garde le même numéro, `DEVIS-…`) ; **son PDF porte le filigrane BROUILLON sur CHAQUE page** (`position: fixed`, jamais `absolute` : **même nombre de pages avec et sans filigrane**, mesuré). ⚠ **Ce que la base ne garde PAS, écrit pour ne pas se lire comme tenu** : `UPDATE quotes SET is_official = false` sur un devis officiel déjà rattaché à une réservation (une `CHECK` n'a pas de mémoire ; aucun code n'écrit ce sens) ; l'erreur du déclencheur n'a pas de traduction en erreur métier (inatteignable par l'API ; un 500 bruyant pour un code qui contournerait `convert`) ; et **l'API crée encore un devis OFFICIEL sans fiche** (Q4 (a) pour ce lot : la règle du 21/10/2026 n'est tenue que par l'écran et la promotion — entrée de backlog, à ordonner par Ko). ⚠ `prisma migrate diff` **ne propose aucune suppression** de ce déclencheur, de sa fonction ni de la `CHECK` (mesuré, `docs/preuves/D339/derive-prisma.txt`) : la liste « Migrations » plus bas n'est pas à compléter pour L36-2. Gardes : `neutralisation/neutralize-r43.py` (`--int` pour la base) ; l'e2e `e2e/specs/r43-devis-brouillon.e2e.ts`, neutralisée à la main. `ZWADJ_CONTINUITE.md`, section D339.
- ⛔ **LA COUCHE DU PERSONNEL EST UN QUATRIÈME GARDE GLOBAL FERMÉ PAR DÉFAUT, ET UNE TENTATIVE DE MOT DE PASSE SE RÉSERVE AVANT D'ÊTRE VÉRIFIÉE (D341, rang 44).** `StaffSessionGuard` (`apps/api/src/staff/`) s'exécute APRÈS Throttler, Jwt et Roles (D6) ; pour un PRO il relit le drapeau `pro_profiles.staff_layer_enabled_at` **à chaque requête**, jamais dans le jeton ; la salle est celle du **profil du Bearer** ; **un seul refus** (`STAFF_SESSION_REQUIRED`, 401) pour toutes les causes ; `@StaffExempt()` couvre QUATRE routes, **liste fermée** (`GET /auth/me`, activer, se connecter, l'état) : une route neuve d'un PRO est fermée sans que personne y pense, et `staff-session-guard.int-spec.ts` la dérive du **routeur**. ⛔ **Aucun refus ne dit pourquoi** : compte inconnu, membre désactivé, pause, mauvais mot de passe = le MÊME 401 `STAFF_INVALID_CREDENTIALS`, le même corps à l'octet, UN `argon2` chacun ; il n'existe aucun code de pause (R-3). ⛔ **La tentative se RÉSERVE en UNE instruction** (`WITH … FOR UPDATE` puis `UPDATE … RETURNING`, adaptateur `staff-store.prisma.ts`) **avant** la vérification : vingt connexions parallèles = cinq comptées ; la pause de 15 minutes n'est **jamais définitive**. ⛔ **Tout le temps est celui de la BASE** (`now()`) et toute durée est un PARAMÈTRE de `STAFF_LIMITS` (`@zwadj/types`, UN levier) : aucun `new Date()` dans le module, aucun littéral de durée hors de lui (gardes de SOURCE). ⛔ **Cookies** : `zwadj_ss` (`HttpOnly`, `SameSite=Strict`, `Path=/api/v1`, sans échéance) et `zwadj_dv_<suffixe>` (`Path=/api/v1/pro/staff`, durée du PIN) ; `Secure` suit `AUTH_COOKIE_SECURE`. ⚠ **`SameSite=Strict` suppose l'application Pro et l'API sur le MÊME SITE : c'est une contrainte de MISE EN SERVICE** (comme `zwadj_rt` en `Lax`) — sur deux sites distincts les cookies du personnel ne partiraient jamais ; aucune protection CSRF n'est ajoutée, le Bearer reste seul à authentifier. ⚠ **Écrit pour ne pas se lire comme tenu** : S-104 n'est PAS codée (`mustChangePassword` voyage mais rien ne l'écrit à `true` ; `password_expires_at` est écrit à 90 jours et **aucun refus ne le lit** : un mot de passe expiré ouvre une session) ⛔ *(D354, 19/11/2026 : **S-104 EST CODÉE** — rang 56 : un mot de passe de 90 jours expiré n'ouvre que le changement de mot de passe, un temporaire de 7 jours expiré est refusé ; l'état est jugé par `etatDuCompte`, pas copié de la colonne, et K-20 et K-21 posent `must_change_password` : « rien ne l'écrit à `true` » et « un mot de passe expiré ouvre une session » sont **PÉRIMÉS**. Annoté, pas réécrit.)* ; MP-17 ne tient pas comme il était écrit (le coût d'une rafale est borné par la limite de débit par IP, pas par la pause : S-116) ; le recours d'un Manager seul n'existe pas (SQL manuel, backlog) ; le coût de la couche ACTIVÉE n'est pas mesuré. Gardes : `neutralisation/neutralize-r44.py` (`--int` pour la base). `ZWADJ_CONTINUITE.md`, section D341.
- ⛔ **LES CAPACITÉS DU PERSONNEL SONT UNE DONNÉE, L'ÉTAT D'UN COMPTE EST UNE FONCTION PURE, ET « JAMAIS ZÉRO MANAGER » SE DÉCIDE SOUS LE VERROU DU PROFIL (D354, rang 56, L36-3a-2).** ⛔ **La table** : `STAFF_CAPABILITIES` (`packages/types/src/staff-capabilities.ts`) est LA donnée (onze capacités × deux rôles × `write` / `read` / `none`) et `peut(rôle, capacité, acte)` la SEULE fonction qui la lit — jamais recopiée dans un garde ou un écran ; **changer d'avis = changer UNE ligne** (la salle pilote, Q7, n'a pas répondu : la table adoptée par Ko est un défaut). Les contrôleurs `@Roles(PRO)` DÉCLARENT leur capacité au niveau de la CLASSE (`@RequiresStaffCapability("…")` de `staff-decorators.ts`, **quatorze contrôleurs existants** : les sept de l'employé — agenda, demandes, devis, clients — plus la salle, les médias, les plages de visite, les créneaux, les prix, les prestations et le compte commun ; le contrôleur du personnel, neuf, déclare `personnel`) ; le quatrième garde global (`StaffSessionGuard`) lit la déclaration ; **une route SANS déclaration (S-107) : lectures à tous, écritures au MANAGER seul** — une route oubliée est plus fermée, jamais plus ouverte ; une capacité inconnue est refusée à tout le monde. Une garde de SOURCE (`staff-source-guards.spec.ts`) liste chaque contrôleur `@Roles(PRO)` et ce qu'il déclare : un contrôleur neuf ne passe pas sans qu'on le voie. ⚠ `reservations` et `annuaire` sont des lignes de DONNÉES sans déclarant (même contrôleur que `demandes` ; l'annuaire est du lot L36-5). ⛔ **L'état** : `etatDuCompte(membre, maintenant)` (`staff-account-state.ts`, pur) est UNE copie, lue par le garde ET par la connexion : DÉSACTIVÉ ; TEMPORAIRE EXPIRÉ (refus de SESSION, le même 401 que toute session refusée ; à la CONNEXION, refusé comme un compte inconnu — 401 `STAFF_INVALID_CREDENTIALS`, le hachage FACTICE, aucune tentative réservée) ; MOT DE PASSE À CHANGER (un temporaire de 7 jours valable, ou un mot de passe ordinaire de 90 jours expiré : la connexion est ADMISE et SEULES le changement de mot de passe et la déconnexion passent — tout autre appel est un 403 `STAFF_CAPABILITY_DENIED`, le même code que tout refus de capacité, S-242, aucun code neuf) ; ACTIF. **S-104 EST CODÉE.** ⚠ **Le temps est celui de la BASE** (`now()` rendu avec la ligne, MP-41) : aucune horloge de l'API dans le module (gardes de SOURCE). ⛔ **K-19 à K-22** (`StaffMembersController`, Manager seul, ligne `personnel`) : le mot de passe temporaire est GÉNÉRÉ (`staff-temporary-password.ts`, pur : douze caractères d'un alphabet de 31 symboles sans `0 O 1 I l`, **échantillonnage avec rejet** — jamais un modulo, qui favoriserait huit symboles), HACHÉ avant le magasin (le magasin ne reçoit que le hachage), rendu UNE fois (`Cache-Control: no-store`), **jamais journalisé** (garde de source et mesure du journal RÉEL) ; une réinitialisation met fin à TOUTES les sessions du membre (`PASSWORD_CHANGED`) et révoque TOUS ses appareils ; **« jamais zéro Manager »** : verrou du profil (L1), puis du membre (L2), comptage des Managers SOUS le verrou, verdict pur (`staff-members-policy.ts`), check-and-set sur `status = 'ACTIVE'` — **aucun déclencheur en base** ; mesuré sous course sur PostgreSQL réel par un entrelacement FORCÉ (`row-lock.ts` tient le verrou de `pro_profiles` hors du service), pas par un décalage de millisecondes ; **l'audit** (`staff.member_create`, `staff.member_reset_password`, `staff.member_disable`) s'écrit dans la MÊME transaction, le Manager pour acteur, sans nom ni mot de passe, et se mesure par un échec forcé (patron de D349). Gardes : `neutralisation/neutralize-r56.py` (**117 cibles, 117 mordues, 0 muette, 0 non mesurée**, toutes lues en `AssertionError` ou `expect(`) ; pièces : `docs/preuves/D354/` ; `ZWADJ_CONTINUITE.md`, section D354. ⚠ **Écrit pour ne pas se lire comme tenu** : (1) **une connexion dont le mot de passe a été vérifié AVANT une réinitialisation ouvre une session APRÈS elle** — défaut croisé **MESURÉ** (`openSession` ne conditionne pas le hachage lu à la réservation), **non corrigé**, au backlog ⛔ *(D355, 20/11/2026 : **CORRIGÉ** — rang 57, R-1 : le check-and-set d'`openSession` porte le hachage lu à la réservation (voir l'invariant « UNE CONNEXION NE SURVIT PLUS À UNE RÉINITIALISATION… (D355) » juste dessous) ; « non corrigé » est **PÉRIMÉ**. Annoté, pas réécrit.)* ; (2) **il n'existe ni réactivation ni changement de rôle** : le nom d'un membre désactivé reste pris (index unique NON partiel) ; (3) **l'audit des FICHES client n'est PAS écrit** (S-240 : la consigne et le cadrage se contredisent sur « fiches », question à Ko) ⛔ *(D355 : **ÉCRIT** — rang 57, R-2 : Ko a répondu OUI à la question (DR5 le liste) ; les quatre écritures de fiche écrivent chacune leur ligne dans leur transaction ; « n'est PAS écrit » est **PÉRIMÉ**. Annoté, pas réécrit.)* ; (4) le PIN (3b), les écrans (L36-4) et le recours d'un Manager seul (SQL manuel) n'existent pas ; ⛔ *(D368 : le PIN et les écrans existent ; le recours reste. Annoté.)* (5) les **six** messages arabes neufs (`staff.errors.capabilityDenied`, `memberNotFound`, `memberDisabled`, `lastManager`, `staff.validation.roleRequired`, `roleInvalid`) **n'ont pas été relus par un arabophone** ; (6) le coût de la couche ACTIVÉE n'est toujours pas mesuré ; (7) un `argon2` par création et par réinitialisation est borné par le limiteur par défaut, pas par une limite propre ; (8) ⛔ **la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement** (D321).
- ⛔ **UNE CONNEXION NE SURVIT PLUS À UNE RÉINITIALISATION, ET LES ÉCRITURES D'UNE FICHE CLIENT SONT JOURNALISÉES DANS LEUR TRANSACTION (D355, rang 57).** ⛔ **Le check-and-set d'`openSession` porte le HACHAGE lu à la réservation** (`apps/api/src/staff/staff-store.prisma.ts` : le MÊME `UPDATE` qui porte `status = 'ACTIVE'` ajoute `AND password_hash = ${input.expectedPasswordHash}` ; `OpenSessionInput.expectedPasswordHash`) : un mot de passe remplacé ENTRE la vérification et l'ouverture — une réinitialisation (K-21), un changement (K-18) — ne trouve plus la ligne, et la connexion qui avait vérifié l'ANCIEN mot de passe n'ouvre AUCUNE session. La condition est DANS la transaction, sur la ligne verrouillée (ordre des verrous L2, S-101), jamais un contrôle d'avant ; **elle vit à UN endroit : le PIN (lot 3b) ouvrira ses sessions par ce même appel et y ajoutera SA preuve**. Le refus est le MÊME 401 `STAFF_INVALID_CREDENTIALS` qu'un mauvais mot de passe (UN `argon2`, aucune ligne d'échec, R-3 de D341), son motif de port s'appelle `memberChanged`. **Mesuré sur PostgreSQL réel** (`staff-login-race.int-spec.ts`) : le défaut rouge contre le code d'avant par QUATRE chemins dont la vraie route (`POST /pro/staff/login` : 200 là où 401 était attendu) ; au vert, par un entrelacement FORCÉ (un verrou de ligne tenu hors du service, `row-lock.ts`) pour la réinitialisation, le changement de mot de passe ET la désactivation. ⛔ **Les QUATRE sites qui écrivent `pro_client_records` écrivent chacun UNE ligne `audit_logs` dans la MÊME transaction, après l'écriture, SEULEMENT quand la fiche a vraiment été écrite** (la carte : `docs/preuves/D355/carte-fiches.md`) : K-2 `client_record.create`, K-3 et la boîte de langue d'un devis K-5 `client_record.complete_names` (le devis les distingue : `after.quoteId`), K-3b `client_record.update`. **La ligne dit QUI** (le compte commun `actor_id`, rôle PRO, ET `actor_member_id` : le membre dont la session a passé le garde, `NULL` couche éteinte), **QUELLE fiche, QUELS champs — les NOMS des champs écrits, dans un ordre fixe, jamais une valeur, jamais `before`** (MP-33). Elle est construite par UN module pur (`apps/api/src/clients/client-record-audit.ts`, aucune dépendance) qui LÈVE sur une ligne incomprise ; **une garde de SOURCE** (`client-record-writes.spec.ts`) tient la carte : un cinquième fichier qui écrit la table, une écriture de plus, une ligne bâtie à la main, une ligne construite avant l'écriture ou hors de `data: ficheAuditEntry(…)` la font rougir ; **l'échec forcé dans la transaction** (un déclencheur d'insertion, puis un déclencheur DIFFÉRÉ) prouve qu'il n'existe ni action sans trace ni trace sans action. ⚠ **Écrit pour ne pas se lire comme tenu** : (1) **personne ne LIT ce journal** (aucun écran, aucune route) ; (2) ~~**le PIN n'existe pas**~~ ⛔ *(D356 : PÉRIMÉ — le PIN existe, invariant suivant)* : les échecs, le verrouillage et le déblocage du PIN sont du lot 3b, la recherche d'annuaire de L36-5 (`docs/preuves/D355/carte-journal-dr5.md` dit, élément par élément, ce qui est écrit et ce qui est dû) ; (3) ~~**`quote.promote` n'écrit pas `actor_member_id`** (S-260, backlog)~~ ⛔ *(D356 : PÉRIMÉ — R-6, elle porte le membre)* ; (4) une fiche écrite **hors de l'API** n'est pas journalisée ; (5) **K-3b journalise les champs ENVOYÉS**, pas ceux qui ont changé ; (6) le coût d'une transaction de plus sur K-2 et K-3 **n'est pas mesuré** ; (7) **l'injection de `Reflector` a échoué par intermittence à l'amorçage de l'application d'intégration, cause NON élucidée** (`docs/preuves/D355/intermittence/`) ; (8) la lecture adverse n'avait pas cherché les tests EXISTANTS qui comptent toutes les lignes d'`audit_logs` : **sept assertions de `quotes.int-spec.ts` ont dû être corrigées** (S-264) ; (9) ⛔ **la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement** (D321). Gardes : `neutralisation/neutralize-r57.py` (56 cibles, 56 mordues, toutes lues en `AssertionError`) ; pièces : `docs/preuves/D355/` ; `ZWADJ_CONTINUITE.md`, section D355.
- ⛔ **LE PIN DU PERSONNEL EST TIRÉ PAR LE SERVEUR, HACHÉ EN HMAC AVEC UN SECRET HORS BASE, RÉSERVÉ AVANT D'ÊTRE VÉRIFIÉ, ET RENDU UNE FOIS (D356, rang 58, L36-3b).** ⛔ **Le secret** : `STAFF_PIN_HMAC_SECRET` — `min(32)`, **sans valeur par défaut**, **obligatoire partout** (le schéma refuse de démarrer sans lui) ET dans `PROD_REQUIRED_EXPLICIT`, lu à **UN seul endroit** (le fournisseur de `staff.module.ts`) ; `apps/api/.env.example` n'en porte que le NOM (D200) ; **un poste qui ne l'a pas dans `apps/api/.env` voit l'API refuser de démarrer** (`docs/preuves/D356/secret-pin-ko.md`) ; **jamais une valeur dans un fichier d'exemple, un rapport ou un dépôt** — les tests posent leur valeur jetable. ⛔ **Le hacheur** (`staff-pin-hasher.ts`) est **le SEUL fichier qui calcule un HMAC** (`createHmac` ailleurs : une garde de SOURCE rougit), compare **à temps constant** (`timingSafeEqual`, jamais `===` sur des hachés), rend `false` pour un haché mal formé, et paie **le MÊME calcul** pour hacher, vérifier et vérifier contre le FACTICE : c'est ce qui rend le refus de K-23 identique quelle qu'en soit la cause (compté par espion). ⛔ **Le PIN** : quatre chiffres (`STAFF_LIMITS.PIN_LENGTH`), tiré par `generatePin` (module PUR, aléa passé en paramètre, `randomInt`, jamais `Math.random`), **jamais** dans la liste FERMÉE de 210 PIN triviaux (un chiffre, suite montante ou descendante, abab, aabb) ; le schéma de K-23 **ne dit rien** de la liste. ⛔ **La tentative se RÉSERVE en UNE instruction AVANT d'être vérifiée** (`reservePinAttempt` : un CTE `FOR UPDATE OF m` puis l'`UPDATE … RETURNING`, **toutes** les conditions — salle, actif, PIN présent et non expiré, non verrouillé, sous le plafond, **un appareil vivant du membre présenté** (sans appareil, AUCUN essai n'est consommé : un porteur du seul Bearer ne verrouille personne)) : **vingt requêtes parallèles = TROIS comptées**. **Le verrou se pose au troisième ÉCHEC, sur CE PIN** (jamais à la réservation : le PIN juste du troisième essai doit entrer). ⛔ **L'ouverture par PIN est CONDITIONNÉE sous verrou** (le CAS du membre : sa salle, `status = 'ACTIVE'`, le **haché lu à la réservation**, `pin_locked_at` nul, échéance ; puis l'appareil re-vérifié sous `FOR UPDATE` : s'il n'est plus vivant la transaction est **ANNULÉE ENTIÈRE**) — c'est le contrôle de D355 étendu, **mesuré sur PostgreSQL réel par entrelacement FORCÉ** pour les QUATRE courses (PIN ‖ PIN, ‖ réinitialisation, ‖ désactivation, ‖ déblocage). ⛔ **L'émission** : un PIN n'est émis que si celui du membre n'est pas VALABLE (absent, expiré, verrouillé : UNE règle, `etatDuPin`, appliquée SOUS le verrou du membre) ; il est rendu **UNE fois** par K-14, K-15 et K-18 (`Cache-Control: no-store`), `null` quand le membre en a déjà un valable ; **K-21 et K-22 l'effacent** ; verrouillé, son déblocage par le mot de passe écrit `staff.pin_unlock`, **l'émission seule n'écrit AUCUNE ligne**. ⛔ **Le journal** : `staff.pin_login`, `staff.pin_login_failed`, `staff.pin_lock`, `staff.pin_unlock`, dans la transaction, `actor_member_id` renseigné, **jamais un PIN ni un haché** (mesuré sur le journal RÉEL des requêtes) ; **`quote.promote` porte le membre** (la promotion ne change pas). ⛔ **K-23** : la **cinquième** route `@StaffExempt()` (liste fermée), le MÊME 401 `STAFF_INVALID_CREDENTIALS` que tout refus (aucun code neuf), une limite de débit **large** (60 par 15 minutes par IP : un foyer, un CGNAT) sur le MÊME levier de test (D128). ⚠ **Écrit pour ne pas se lire comme tenu** : (1) **aucun écran** ne rend ni ne saisit le PIN (L36-4) ⛔ *(D359, 26/11/2026 : **PÉRIMÉ pour le RENDU** — l'écran du secret rendu une fois existe (rang 61, L36-4a) ; la SAISIE du PIN reste du lot L36-4b. Annoté, pas réécrit.)* ⛔ *(D360, 30/11/2026 : **PÉRIMÉ pour la SAISIE** — le choix du membre et le champ du PIN existent (rang 62, L36-4b). Annoté, pas réécrit.)* ; (2) **la rotation du secret ne réémet PAS les PIN** (la connexion par mot de passe n'émet que sur un PIN absent, expiré ou verrouillé) ⛔ *(D357 : la rotation est maintenant un SCRIPT par EFFACEMENT — voir l'invariant « LE HACHÉ DU PIN LIE LE MEMBRE… (D357) » juste dessous ; « ne réémet pas » reste vrai par construction. Annoté, pas réécrit.)* ; (3) le coût d'un HMAC et d'une transaction de plus par connexion **n'est pas mesuré** ; (4) personne ne LIT le journal du PIN ; (5) `etatDuPin` est une fonction **jumelle** d'`etatDuCompte` (S-270), pas une branche ; (6) ⛔ **la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement** (D321). **Phrases PÉRIMÉES par ce lot** (annotées, pas réécrites) : « le PIN n'existe pas » et « `quote.promote` n'écrit pas `actor_member_id` (S-260) » (invariant de D355), « le PIN (3b) … n'existent pas » (invariant de D354), « L36-3b, le PIN — pas arbitré ». Gardes : `neutralisation/neutralize-r58.py` (**106 cibles, 106 mordues, 0 muette, 0 non mesurée**, toutes lues en `AssertionError`) ; pièces : `docs/preuves/D356/` ; `ZWADJ_CONTINUITE.md`, section D356.
- ⛔ **LE HACHÉ DU PIN LIE LE MEMBRE ; LE SECRET SE FAIT TOURNER PAR EFFACEMENT, PAS PAR RÉÉMISSION (D357, rang 59).** ⛔ **R-1 (S-271 de D356 REFUSÉE par le relecteur)** : `StaffPinHasher.digest(memberId, pin)` calcule le HMAC-SHA-256 de `JSON.stringify(["zwadj.staff-pin.v2", identifiant du membre, PIN])` — un tableau sérialisé, JAMAIS une concaténation (la sérialisation est INJECTIVE : « ab » + « c » et « a » + « bc » ne collisionnent pas ; motif écrit dans le fichier). Avant, `update(pin)` : deux membres de même PIN avaient le même haché, visible de qui lit la base sans le secret, et un haché se TRANSPLANTAIT d'un membre à un autre (**MESURÉ rouge sur PostgreSQL réel**, `docs/preuves/D357/rouges/`). ⛔ **L'identifiant du hachage est celui LU EN BASE** (`member.id`), jamais la chaîne du corps : le schéma de K-23 et `::uuid` acceptent un UUID en majuscules ; le refus FACTICE paie le calcul sur l'identifiant et le PIN reçus ; **l'activation tire l'identifiant D'AVANCE** (`allocateMemberId`, `SELECT uuidv7()::text`) et l'`INSERT` l'écrit (il reste un UUIDv7 de la base). Le temps constant, la réservation atomique et le compteur de D356 sont ENTIERS ; **aucune migration**. ⚠ **Les PIN stockés avant ce lot sont INVÉRIFIABLES et — contre ce que la consigne disait (lecture adverse C-1) — PAS « équivalents à un effacement »** : un PIN d'ancien format non expiré reste « valable » pour la règle d'émission (aucun PIN neuf n'est rendu) et la connexion par PIN le refuse ; seule l'exécution du script les remet à zéro. **Mesuré : la base de développement de Ko a 0 membre, 0 couche activée** (lecture du 21/11/2026). ⛔ **R-2** : `pnpm --filter @zwadj/api run staff:rotate-pins` (`apps/api/prisma/rotate-staff-pins.ts`, enveloppe du module PUR `staff-pin-rotation.ts`, patron `admin:promote`) efface `pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count`, `pin_locked_at` de TOUS les membres qui ont un état de PIN (les mêmes colonnes que K-21 et K-22) ; `--dry-run` compte sans écrire ; **toute écriture exige que le NOM DE LA BASE soit retapé (`--confirmer <nom>`)** — règle NEUVE, le patron n'en avait pas ; **UNE ligne `audit_logs` `staff.pin_rotate` d'acteur `SCRIPT`**, dans la même transaction, SEULEMENT si quelqu'un a été touché, des nombres et rien d'autre ; chaque membre se reconnecte UNE fois par mot de passe et K-15 lui donne un PIN neuf. ⛔ **Le script ne révoque AUCUNE session ni AUCUN appareil** : `pro_staff_sessions` ne dit pas comment une session a été ouverte (aucune notion de « session ouverte par PIN » ; en créer une demande une migration, DR8). **Procédure pas à pas pour Ko : `docs/preuves/D357/rotation-secret-pin-ko.md`** (arrêter l'API AVANT de changer la variable). **Jamais joué sur la base de Ko** ; l'enveloppe est jouée pour de vrai, en sous-processus, contre `zwadj_test` SEULEMENT (garde sur le nom de la base). ⚠ **Écrit pour ne pas se lire comme tenu** : (1) aucun écran (L36-4) ; (2) la rotation en PRODUCTION et sa durée ne sont pas mesurées ; (3) le coût d'un HMAC de plus par connexion non plus ; (4) **une session déjà ouverte survit à la rotation** (10 minutes d'inactivité, 12 heures) ; (5) les messages du script sont en français seul (outil d'exploitation) ; (6) **le garde MP-33 de D341 (« un seul site d'écriture de l'audit ») devient « DEUX sites NOMMÉS »** (l'adaptateur et le module de rotation) — un test EXISTANT élargi, déclaré ; (7) ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement (D321). **Phrases PÉRIMÉES par ce lot** (annotées, pas réécrites) : « la rotation du secret ne réémet PAS les PIN » comme SEUL fait (invariant de D356, point 2) et S-271 de D356. Gardes : `neutralisation/neutralize-r59.py` (34 cibles, 34 mordues) et les campagnes r44, r56, r57, r58 rejouées ; pièces : `docs/preuves/D357/` ; `ZWADJ_CONTINUITE.md`, section D357.

- ⛔ **LE PORTILLON DU PERSONNEL EST UN ÉTAT PUR, UN SEUL INTERRUPTEUR DE 401, ET LE SECRET RENDU UNE FOIS N'ENTRE JAMAIS DANS LE FOURNISSEUR (D359, rang 61, L36-4a).** `apps/pro/src/staff/` : `staff-layer-state.ts` (module PUR, sans dépendance : les états `idle`, `loading`, `off`, `unknown`, `entry`, `must-change`, `active`, le refus de session, le verrou voulu, l'époque, le propriétaire du brouillon, l'horloge des opérations — **une réponse plus ancienne ne l'emporte jamais**), `StaffLayerProvider` (sous `AuthProvider`, au-dessus de `VenueProvider`, **K-17 lu pour un PRO seul**), `StaffGate` (posée dans `RequireProSession` **après** le refus des autres rôles : un ADMIN n'y passe pas). ⛔ **Couche éteinte, la garde rend les enfants TELS QUELS — un fragment, aucun conteneur, aucun attribut** (l'application d'hier) ; **une PANNE de K-17 n'est JAMAIS « éteint »** (état `unknown`, aucun enfant) ; sous un refus de session l'application déjà montrée **reste montée, masquée (`display: none` + `hidden`) et inerte (`inert`)**, jamais démontée — le MÊME membre qui revient la retrouve, un AUTRE la trouve neuve (l'époque est la clé du conteneur). ⛔ **UN SEUL interrupteur du 401 `STAFF_SESSION_REQUIRED`** : `observeStaffRefusals` enveloppe `authedRequest` dans `auth-context.tsx` et relance l'erreur ; **aucun rejeu** (aucune clé d'idempotence au dépôt) ; un classement unique des erreurs (`staff-errors.ts` : refus ≠ limite de débit ≠ panne). ⛔ **Le secret** : `login` et `changePassword` rendent la réponse **à l'appelant** (l'écran, dans son état local) et ne changent AUCUN état ; le membre n'est adopté qu'à l'acquittement de l'écran du secret (un seul bouton, jamais « copier ») ; **une garde de SOURCE interdit `.pin` au fournisseur, à la logique pure et à la garde, et tout crochet d'état à l'écran du secret**. ⛔ **Le brouillon du parcours sur place porte son propriétaire** (compte, dernier membre actif, époque) : une boîte par propriétaire, remplacée DANS le rendu ; « Verrouiller » et « Quitter ce poste » l'effacent, le 401 non. ⛔ **La liste des salles** (`ProVenuesProvider` lit AU-DESSUS du portillon) est retentée à l'ouverture du portillon quand elle a été refusée, et seulement alors. ⚠ **Le client du personnel est remplacé pour les TESTS par `test-setup.ts`** (`vi.mock` du seul module `staff-default-client`, « couche éteinte », valeur rendue directement : le fournisseur lit aussi une valeur sans promesse) ; la valeur de production est le vrai client. ⚠ **Écrit pour ne pas se lire comme tenu** : **aucun écran n'allume la couche** (R-1) ⛔ *(D361, 30/11/2026 : **PÉRIMÉ** — la section « Équipe » de la page Compte l'allume (rang 63, invariant « LA COUCHE DU PERSONNEL NE S'ALLUME QUE PAR LA SECTION « ÉQUIPE »… (D361) »). Annoté, pas réécrit.)* ; l'état « pin » (un poste reconnu) rend l'écran du mot de passe jusqu'à L36-4b ⛔ *(D360, 30/11/2026 : **PÉRIMÉ** — un poste reconnu rend le choix du membre et le PIN, le mot de passe à un clic (rang 62))* ; **un PIN rendu et jamais lu est perdu** ; le passage « éteint → entrée » remonte l'application une fois ; une page qui avait échoué sa lecture pendant un verrou garde son erreur ; **les 33 clés arabes ne sont relues par personne** ; le coût de K-17 n'est pas mesuré ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement (D321). Gardes : `neutralisation/neutralize-r61.py` (99 sur 99 mordues, 0 muette, 0 non mesurée (passe complète avec le navigateur ; la passe sans navigateur : 92 sur 92, 7 non jouées)), `e2e/specs/r61-portillon-personnel.e2e.ts` ; pièces : `docs/preuves/D359/` ; `ZWADJ_CONTINUITE.md`, section D359.

- ⛔ **LE PIN SE SAISIT DANS UN CHAMP MASQUÉ, S'ENVOIE UNE FOIS ET QUITTE LA PAGE AVANT LA RÉPONSE ; LE VERROU EST UNE BOÎTE MODALE ; K-17 N'EST INTERROGÉ QUE POUR UN MEMBRE IDENTIFIÉ ; UN AUTRE MEMBRE FAIT AVANCER L'ÉPOQUE (D360, rang 62, L36-4b).** `apps/pro/src/staff/` : ⛔ **la règle de saisie** est UN module PUR (`staff-pin-input.ts` : chiffres arabo-indiens et arabo-indiens étendus convertis, tout le reste écarté, coupé à `STAFF_LIMITS.PIN_LENGTH` APRÈS la conversion — **aucun 4 écrit**) ; ⛔ **le champ** (`staff-pin-screen.tsx`) est `type="password"`, `inputMode="numeric"`, `autoComplete="off"`, `name="staff-pin"`, `dir="ltr"`, **sans `maxLength`** (un collage n'est pas rogné avant la règle, D325), avec un libellé visible ; **l'envoi part à la dernière frappe, à VOL UNIQUE** (un drapeau de référence lu avant tout appel) et **le champ est VIDÉ AVANT l'attente de K-23** (le champ contrôlé de React recopie sa valeur dans le document) : le PIN n'est jamais dans l'adresse, l'historique, le stockage ni le DOM après l'envoi ; **l'aide « trois essais au plus » est permanente, sans décompte** (le serveur ne le dit pas, l'écran ne l'invente pas) ; « Me connecter avec mon mot de passe » est toujours offert (c'est le déblocage : K-15 rend un PIN neuf, une fois) ; un PIN refusé a SON message (« Ce PIN n'est pas accepté. ») — jamais celui d'une panne ni d'une limite de débit. ⛔ **Le choix du membre** ne montre que les membres reconnus SUR CE POSTE (K-17), nom et rôle ; un seul, ou celui qui était connecté avant un verrou, est choisi d'office. ⛔ **Verrouillé** (l'application a été montrée), l'écran est une **boîte modale nommée** (`role="dialog"`, `aria-modal`) par-dessus l'application montée, masquée et inerte (D359), qui nomme le membre qui était connecté et rien d'autre ; le focus revient à l'élément d'où l'on venait quand le MÊME membre rouvre (`staff-gate.tsx`). ⛔ **L'interrogation** : **UNE** minuterie (`setInterval` du fournisseur, de période `STAFF_POLL_INTERVAL_MS` de `staff-layer-state.ts`, aucune durée écrite ailleurs) plus la relecture au retour de visibilité et de focus de la FENÊTRE, **armée seulement tant qu'un membre est identifié** (`shouldPollStaff` : couche éteinte, AUCUNE requête de plus — mesuré dans le navigateur, E-5 de `r62`) ; elle ne part pas onglet masqué ni pendant une lecture en vol ; **elle est SILENCIEUSE** (sa panne ou une réponse mal formée ne change rien : c'est le prochain appel refusé qui couvre l'écran) ; **le navigateur ne mesure toujours aucune durée d'inactivité** (ni `Date.now`, ni `performance.now` : le serveur juge, D356) — la limite de dix minutes est JOUÉE sur la chaîne réelle (E-3 de `r62`, ses deux bras). ⛔ **Un AUTRE membre** — vu par une lecture (ME-4) ou qui déverrouille — **fait avancer l'époque** : sa saisie et le brouillon du parcours sur place sont vides ; une lecture qui n'apporte rien rend le MÊME état (pas de rendu toutes les 30 s). ⚠ **Écrit pour ne pas se lire comme tenu** : **aucun écran n'allume la couche** (L36-4c) ⛔ *(D361 : **PÉRIMÉ** — L36-4c est livré, rang 63. Annoté, pas réécrit.)* ; **la fenêtre d'ME-4 n'est pas fermée** (entre le retour de focus et la réponse de K-17, un clic peut partir au nom du membre affiché) ; le coût de l'interrogation n'est pas mesuré ; aucun pavé de boutons (S-324) ; **les 13 clés arabes neuves ne sont relues par personne** ; le gestionnaire de mots de passe et l'arabe à 360 px sont des gestes de Ko (différés au lot c) ⛔ *(D361 : dus, `docs/preuves/D361/scenarios-ko.md`)* ; vitest lancé depuis `c:\…` (lettre minuscule) charge React deux fois (backlog) ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement (D321). Gardes : `neutralisation/neutralize-r62.py` (**69 sur 69 mordues, 0 muette, 0 non mesurée**, toutes lues en `AssertionError`, dont 6 dans le vrai navigateur), `apps/pro/src/staff/staff-source-guard.test.ts`, `e2e/specs/r62-pin-verrouillage.e2e.ts` ; pièces : `docs/preuves/D360/` ; `ZWADJ_CONTINUITE.md`, section D360.

- ⛔ **LA COUCHE DU PERSONNEL NE S'ALLUME QUE PAR LA SECTION « ÉQUIPE » DE LA PAGE COMPTE : L'AVERTISSEMENT AVANT TOUT GESTE, LA CONFIRMATION AVANT K-14, LE PIN DU MANAGER RENDU UNE FOIS À L'APPELANT (D361, rang 63, L36-4c).** `apps/pro/src/staff/staff-team-section.tsx`, montée par la page Compte : ⛔ **la SEULE porte** — dans l'app Pro, un seul fichier appelle K-14 sur le client du personnel (le fournisseur, `staff.activate(`), un seul appelle l'`activate` du fournisseur (la section, `layer.activate(`), un seul construit un client du personnel (`staff-default-client.ts`) : garde de SOURCE (`staff-source-guard.test.ts`). ⛔ **Couche éteinte, l'e-mail DIT vérifié** (`user.emailVerified === true`, jamais une négation : un champ absent n'ouvre rien) : ce que la couche change et **« Cela ne se défait pas » sont écrits AVANT tout geste** (la couche ne s'éteint plus, Q3 (a)) ; le formulaire du responsable n'apparaît qu'au clic, ses règles sont le CONTRAT (`staffActivateSchema`, importé), la confirmation du mot de passe se vérifie à l'écran ; **l'envoi du formulaire n'appelle RIEN** — il ouvre une boîte qui REDIT l'avertissement et nomme le responsable ; **seul « Confirmer » appelle K-14**, à vol unique ; « Annuler » n'appelle rien. ⛔ **Le PIN rendu par K-14 vit dans l'état LOCAL de la section** (l'écran du secret de L36-4a : un seul bouton) ; **le fournisseur le rend à l'APPELANT sans le lire ni changer d'état** (`activate`, même règle que `login`) ; tant qu'il est affiché, une lecture de K-17 ne rouvre pas la garde ; **le Manager est adopté à l'acquittement, ou quand la section disparaît pendant que le PIN est affiché** (S-335 : quitter la page vaut acquittement). ⛔ **Un 409 « déjà activée » relit K-17, et lui seul** (un autre onglet l'a fait : l'écran se couvre). ⛔ **E-mail non vérifié** : une carte qui renvoie, par une ancre (`ACCOUNT_EMAIL_SECTION_ID`), vers la section e-mail — ni formulaire ni appel. **Couche allumée** : « L'équipe est en place » pour le Manager, **rien pour un employé**. ⛔ *(D368 : le Manager y gère aussi ses membres.)* ⚠ **Écrit pour ne pas se lire comme tenu** : (1) ⛔ **ME-15 est RÉELLE, mesurée dans un navigateur** (`docs/preuves/D361/me15/`) : `/auth/logout` ne ferme pas la session du membre ; si K-16 échoue à « Quitter ce poste », le même compte reconnecté sur le même navigateur ouvre l'application au nom du membre précédent, **sans PIN** — **non corrigée** (L36-3c), écrite en tête des scénarios de Ko ; (2) **la couche ne s'éteint plus** une fois allumée ; (3) **un PIN perdu avant d'être noté ne se revoit pas** et n'est pas réémis tant qu'il est valable (trois PIN faux, puis le mot de passe) ; (4) **un compte de salle non vérifié ne peut pas se connecter** : la carte « e-mail » est une précondition défensive, que l'e2e mesure en retirant la vérification en base jetable ; la section e-mail ne sait pas renvoyer le lien ; (5) **sous un verrou, l'application remontée relit ses données et reçoit des 401** ; (6) **les 21 clés arabes neuves ne sont relues par personne** ; (7) un employé créé par l'API (aucun écran ne le permet ⛔ *(D368 : périmé, l'écran existe)*) verrait des boutons refusés : c'est le lot d, avant e ; (8) ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement (D321). Gardes : `neutralisation/neutralize-r63.py` (**31 sur 31 mordues, 0 muette, 0 non mesurée**, dont 4 dans le vrai navigateur), `apps/pro/src/staff/staff-source-guard.test.ts`, `e2e/specs/r63-activation-equipe.e2e.ts` ; pièces : `docs/preuves/D361/` ; `ZWADJ_CONTINUITE.md`, section D361. ⛔ *(D362, 01/12/2026 : le point (7) est **PÉRIMÉ** : le lot d est livré (rang 64), un employé ne voit plus ce qu'il ne peut pas utiliser. Annoté, pas réécrit.)*

- ⛔ **CE QU'UN MEMBRE VOIT VIENT D'UNE SEULE TABLE DE L'APP PRO, LUE PAR `peut()` ; UN ÉCRAN FERMÉ NE SE MONTE PAS ; UN 403 DE CAPACITÉ EST UN REFUS, JAMAIS UNE PANNE (D362, rang 64, L36-4d).** `apps/pro/src/staff/staff-access.ts` (module PUR) : sept entrées et trente-neuf actions d'écriture ⛔ *(D368 : quarante-deux — les trois écritures des membres.)* → capacité et mode ; **il ne dit jamais ce qu'un rôle peut** (c'est la table du serveur), seulement quelle capacité l'écran ou l'écriture exige. Rôle nul (couche éteinte) : tout, comme avant ; identifiant inconnu : refusé à un rôle. ⛔ **La garde de SOURCE** (`staff-access-source-guard.test.ts`) lit les contrôleurs d'`apps/api` et les chemins des clients d'API : **une écriture neuve d'un client sans ligne (ou sans exemption que le serveur confirme), ou une capacité qui diverge, la fait rougir** ; chaque route sous `RequireProSession` passe par `StaffScreen`, chaque entrée de la navigation et du panneau porte son `access`. ⛔ **Q2 (a)** : ce qu'un membre ne peut pas utiliser n'est PAS rendu (`<StaffOnly>`, ni grisé ni suivi d'un refus) ; l'adresse tapée d'un écran fermé montre un refus **sans monter la page** (aucun appel) ; le rôle lu à l'écran est celui du **dernier membre identifié** (`accessRole`, survit au verrou). ⛔ **Un refus de capacité passe par `failureKey` / `isCapabilityRefusal`** (le message du serveur, un seul) aux lectures comme aux écritures, sans « Réessayer ». ⚠ **Écrit pour ne pas se lire comme tenu** : le serveur reste l'AUTORITÉ (masquer n'est pas une sécurité) ; **un employé ne consulte plus la fiche de sa salle ni ne bloque une date** ⛔ *(D363, 01/12/2026 : « ni ne bloque une date » est **PÉRIMÉ** — le Calendrier offre « Bloquer cette date » à l'employé, rang 65, invariant « BLOQUER UNE DATE DEPUIS LE CALENDRIER… (D363) » juste dessous ; « ne consulte plus la fiche de sa salle » reste vrai. Annoté, pas réécrit.)* (les blocages ne vivent que dans « Ma salle ») ; un geste n'est masqué à part que là où son écran ne l'exige pas déjà (S-344) ; la spec navigateur ne clique pas tous les gestes ; les 4 clés arabes neuves ne sont relues par personne ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement. Gardes : `neutralisation/neutralize-r64.py` (72 sur 72 mordues, 0 muette, 0 non mesurée, dont 4 dans le vrai navigateur), `e2e/specs/r64-employe-capacites.e2e.ts` ; pièces : `docs/preuves/D362/` ; `ZWADJ_CONTINUITE.md`, section D362.
- ⛔ **BLOQUER UNE DATE DEPUIS LE CALENDRIER PASSE PAR LE MÊME CODE QUE « MA SALLE » ; UN BLOCAGE EST UNE PLAGE DE TEMPS, PAS UN CRÉNEAU ; LE STATUT D'UN JOUR VIENT DU SERVEUR (D363, rang 65).** `apps/pro/src/venues/availability-blocks.ts` est le crochet COMMUN (`useAvailabilityBlocks` : le chargement avec la garde de forme D120, la création, la levée, la lecture des refus ; `describeBlock` : la relecture « du 3 au 10 » ; `emptyDraft`) — extrait de `blocks-section.tsx` **sans changer une ligne de son comportement** (ses tests, non modifiés, sont verts avant et après) ; le volet de « Ma salle » et le panneau du jour du Calendrier (`calendar-day-blocks.tsx`) l'appellent TOUS DEUX : les mêmes trois routes, la même charge utile (`toBlockPayload`, « journées entières, du jour au jour », motif nul), les mêmes refus lus comme des refus (409 « réservation confirmée », 403 de capacité). ⛔ **Aucune seconde copie de la règle** : ne jamais recopier le chargement, la création ou la lecture d'erreur dans un écran. ⛔ **Le geste n'existe QUE sur l'écran « Calendrier »** : `VenueCalendar` reçoit le paramètre `blocking` (absent par défaut), passé par `calendar-page.tsx` SEUL — le parcours « Nouvelle réservation » monte le même calendrier sans lui (un blocage y serait un accident). ⛔ **Un blocage est une PLAGE DE TEMPS** (`blocked_from`, `blocked_until`, aucune clé de créneau) : « Bloquer cette date » ferme la JOURNÉE ⛔ *(D365 : « la journée » = ce qui COMMENCE ce jour-là ; la soirée de la veille n'est plus fermée)* ; « Débloquer » lève la PÉRIODE entière (suppression dure), et la confirmation la NOMME quand elle dépasse le jour. ⛔ **Le statut « Bloqué » d'un jour vient du SERVEUR (D78)** : un blocage ou une levée fait RELIRE la disponibilité (le compteur de rechargement de `VenueCalendar`) sans perdre le jour choisi ; jamais un calcul dans le navigateur. Les périodes listées pour une date sont un FILTRE d'affichage (`blocksTouchingDay` de `block-time.ts` : l'enveloppe de la date va jusqu'à la fin du dernier créneau, une soirée de 20:00 à 02:00 finit à 1560 minutes), **pas une règle de disponibilité**. Les deux gestes suivent la table des capacités par les lignes qui EXISTAIENT déjà (`venue.createAvailabilityBlock`, `venue.deleteAvailabilityBlock`) : `staff-access.ts` n'a pas été modifié. ⚠ **Écrit pour ne pas se lire comme tenu** : **MESURÉ dans un navigateur — bloquer une date ferme AUSSI la soirée de la veille quand elle finit après minuit, et une soirée acceptée qui finit après minuit REFUSE le blocage de la journée suivante** (comportement de l'API, non changé : la question à Ko, backlog) ⛔ *(D364, 03/12/2026 : **Ko a répondu** — « bloquer le 13 » ne doit fermer que les créneaux qui commencent le 13 ; **MESURÉ, PAS CODÉ** (`docs/preuves/D364/regle-du-jour.md`), candidat du rang 67. Annoté, pas réécrit.)* ⛔ *(D365 : **PÉRIMÉ** — la règle du jour est CODÉE (rang 67) : l'effet de minuit décrit ci-dessus n'existe plus. Voir l'invariant « UN BLOCAGE DE JOURNÉES ENTIÈRES FERME CE QUI COMMENCE CES JOURS-LÀ… (D365) » plus bas. Annoté, pas réécrit.)* ; on ne bloque ni ne débloque une date PASSÉE depuis le Calendrier ; ni plage horaire, ni motif, ni période de plusieurs jours ; le coût d'une lecture de la liste des blocages par jour choisi n'est pas mesuré ; les 6 textes arabes ne sont relus par personne ; **la spec `r62` a une intermittence** (un PIN tiré au hasard égal au port « 5273 » de l'adresse : une passe e2e sur ~9 790) ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement. Gardes : `neutralisation/neutralize-r65.py` (**57 sur 57 mordues**, 0 muette, 0 non mesurée, dont 4 dans le vrai navigateur), `e2e/specs/r65-blocage-calendrier.e2e.ts` ; pièces : `docs/preuves/D363/` ; `ZWADJ_CONTINUITE.md`, section D363.

- ⛔ **UNE CASE DE LA GRILLE DU CALENDRIER MONTRE CHAQUE CRÉNEAU : UNE MARQUE PAR CRÉNEAU, LA CASE N'EST COLORÉE QUE SI TOUS ONT LE MÊME ÉTAT ; LA COULEUR NE PARLE JAMAIS SEULE (D364, rang 66).** `apps/pro/src/venues/venue-calendar.tsx` (les deux usages : « Calendrier » et le choix de date de « Nouvelle réservation ») : chaque case porte une marque par créneau de `day.slots`, **dans l'ordre reçu et à l'état reçu du serveur** (D78 : aucun recalcul), avec les classes de la LÉGENDE (même couleur par construction) ; **la case prend la couleur d'un état seulement quand tous ses créneaux l'ont** (`dayClass`), sinon `is-mixed`, sans couleur d'état (un week-end mixte garde la teinte claire du week-end) — **plus jamais « le plus grave » peint sur toute la case** ; les marques sont `aria-hidden` et la case porte un texte `.sr-only` qui nomme chaque créneau et son état (« Matin : Disponible, Soirée : Réservé »), **le mot d'état du catalogue restant le dernier texte**, séparateur et ligne au catalogue (`slotState`, `slotSeparator`). Le détail du jour sous la grille est inchangé. ⚠ **Écrit pour ne pas se lire comme tenu** : dans une salle « une réservation par jour », le serveur rend tous les créneaux réservés dès qu'un l'est ; **les couleurs de la légende sont très pâles** (regard de Ko) ; le nom accessible d'un bouton de jour contient maintenant les noms des créneaux ; aucun lecteur d'écran réel n'a été essayé ; les 2 textes arabes ne sont relus par personne ; **la règle de Ko « une journée = ses créneaux qui commencent ce jour-là » est MESURÉE et PAS CODÉE** (`docs/preuves/D364/regle-du-jour.md`) ⛔ *(D365 : **PÉRIMÉ** — codée au rang 67, invariant suivant. Annoté, pas réécrit.)* ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement. Gardes : `neutralisation/neutralize-r66.py` (27 sur 27 mordues, 0 muette, 0 non mesurée, dont 4 dans le vrai navigateur), `apps/pro/src/venues/calendar-marks.test.tsx`, `e2e/specs/r66-marques-calendrier.e2e.ts` ; pièces : `docs/preuves/D364/` ; `ZWADJ_CONTINUITE.md`, section D364.

- ⛔ **UN BLOCAGE DE JOURNÉES ENTIÈRES FERME CE QUI COMMENCE CES JOURS-LÀ ; UN BLOCAGE À DES HEURES GARDE LE RECOUVREMENT ; UN SEUL HELPER POUR LE CALENDRIER, LA POSE ET L'ACCEPTATION (D365, rang 67).** Une journée entière se reconnaît **PAR SA FORME** : début ET fin à minuit **d'Alger** (`isCivilMidnight`, `apps/api/src/venues/availability-time.ts` — jamais minuit UTC, jamais le fuseau du serveur). `blockCloses(blocage, plage)` (`availability-engine.ts`) est LA règle : une journée entière ferme une plage qui COMMENCE dans `[début, fin[` ; sinon recouvrement semi-ouvert. **Le moteur, la pose d'un blocage (`availability-blocks.service.ts`) et l'acceptation (`booking-locks.prisma.ts`) l'appellent — jamais une copie** (garde de SOURCE, `availability-day-rule.spec.ts`) ; la requête par recouvrement n'est qu'un PRÉ-FILTRE, et la pose comme l'acceptation **jugent TOUS les candidats** (un `findFirst` en jugerait un seul, qui peut ne rien fermer pendant qu'un autre ferme). ⛔ *(D366 : les deux pré-filtres suivent désormais la fenêtre jugée — voir l'invariant D366 juste dessous ; « jugent TOUS les candidats » reste vrai.)* La soirée du 12 (20:00 → 02:00) appartient au 12. Les blocages déjà en base sont réinterprétés (aucune migration). **La garantie entre deux réservations est inchangée** (`bookings_no_overlap_accepted_confirmed`). Le panneau du jour du Pro (`block-time.ts`) garde SA reconnaissance de la forme : un filtre d'affichage, pas la règle. ⚠ **Écrit pour ne pas se lire comme tenu** : un blocage saisi « à des heures » de 00:00 à 00:00 est lu comme des journées ; dans une salle « une réservation par jour », un blocage à des heures juge différemment à l'écran et à « Accepter » (préexistant, lu, non corrigé) ⛔ *(D366 : **PÉRIMÉ** — mesuré puis corrigé.)* ; les commentaires de `packages/api-client` décrivent encore l'ancienne règle ⛔ *(D366 : **PÉRIMÉ** — mis à jour.)* ; la phrase de « Ma salle » sur les réservations confirmées est devenue imprécise ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement. Gardes : `neutralisation/neutralize-r67.py` (28 sur 28 mordues, 0 muette, 0 non mesurée), `e2e/specs/r67-regle-du-jour.e2e.ts` ; pièces : `docs/preuves/D365/` ; `ZWADJ_CONTINUITE.md`, section D365.

- ⛔ **« ACCEPTER » ET LA POSE D'UN BLOCAGE JUGENT LA FENÊTRE QUE L'ÉCRAN MONTRE (D366, rang 68).** `judgedWindow` (`apps/api/src/venues/booking-window.ts`, module pur) : dans une salle « une réservation par jour » et une réservation qui porte un créneau, les **heures COURANTES** du créneau au jour de l'événement (`event_date`, lu en UTC) — **jamais la journée stockée** ; sinon (salle à plusieurs réservations, ou réservation sans créneau) les bornes stockées ; c'est le mode ACTUEL de la salle qui décide. L'acceptation (`booking-locks.prisma.ts`, sous le verrou de salle) charge les blocages SUR cette fenêtre ; la pose (`availability-blocks.service.ts`) charge les réservations par bornes stockées **ou** par jour d'événement (`judgedEventDates`, 48 h avant) et les juge TOUTES ; puis `blockCloses` (D365). **Une seule fenêtre : ni l'une ni l'autre ne relit le mode à sa façon** (garde de source, `booking-judged-window.spec.ts`). **Les bornes STOCKÉES et l'`EXCLUDE` n'ont pas changé** : deux réservations restent exclusives. ⚠ **Écrit pour ne pas se lire comme tenu** : le message d'un « Accepter » refusé s'efface aussitôt (LD-13, `apps/pro`) ⛔ *(D367 : **PÉRIMÉ** — corrigé au rang 69, invariant suivant.)* ; une salle « une réservation par jour » à deux créneaux actifs reste possible par le changement de mode ; entre deux réservations, l'écran montre encore la soirée de la veille prise à cause de celle du lendemain ; un créneau ou le mode modifié pendant une acceptation n'est pas sérialisé ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement. Gardes : `neutralisation/neutralize-r68.py` (18 sur 18 mordues, 0 muette, 0 non mesurée, dont 2 dans le vrai navigateur), `e2e/specs/r68-accepter-heure-ecran.e2e.ts` ; pièces : `docs/preuves/D366/` ; `ZWADJ_CONTINUITE.md`, section D366.

- ⛔ **LE REFUS D'UN GESTE SUR UNE DEMANDE DE RÉSERVATION RESTE SOUS CETTE DEMANDE ; UNE RELECTURE RÉUSSIE NE L'EFFACE PAS (D367, rang 69).** `apps/pro/src/venues/booking-requests-section.tsx` : l'échec d'« Accepter », « Refuser » ou « Annuler » est gardé **par demande** (la CAUSE, traduite au rendu), annoncé par `role="alert"` sous la ligne ; il part au clic suivant sur la MÊME demande, ou quand elle quitte la liste AFFICHÉE (`inScope`, la même partition que l'affichage : oublié, pas caché) ; une ligne estompée qui le porte n'est plus estompée ; **`load` n'efface que le bandeau de la section** (la panne de lecture et le refus de capacité de D362). ⛔ *(D368 : le patron vit dans `apps/pro/src/lib/row-failures.tsx`, partagé avec les membres.)* ⚠ **Un faux serveur de test rend un tableau NEUF à chaque lecture** : le même objet rendu deux fois ne refait pas tourner les effets (mesuré : la mutation « la relecture efface les messages » ne faisait rougir que 3 tests sur 18). ⚠ **Écrit pour ne pas se lire comme tenu** : une demande qui quitte la liste emporte son message, même refusée parce qu'elle a changé ailleurs ; aucun lecteur d'écran réel ; la liste des visites a un défaut voisin (backlog) ; ⛔ la MFA et la relecture du rôle en base sur les routes ADMIN bloquent toujours tout déploiement. Gardes : `neutralisation/neutralize-r69.py` (13 sur 13 mordues, dont 2 dans le vrai navigateur), `e2e/specs/r69-refus-visible.e2e.ts` ; pièces : `docs/preuves/D367/` ; `ZWADJ_CONTINUITE.md`, section D367.

- ⛔ **LA GESTION DES MEMBRES EST DANS LA CARTE « ÉQUIPE » DU MANAGER ; LE MOT DE PASSE TEMPORAIRE N'A QU'UNE FONCTION QUI LE LIT ET AUCUN AUTRE PORTEUR QUE L'ÉCRAN DU SECRET (D368, rang 70, L36-4e).** `apps/pro/src/staff/` : `staff-members.ts` (module PUR) — `splitTemporarySecret` est le SEUL endroit qui lit `temporaryPassword` (K-20, K-21 ; garde de SOURCE `staff-members-source-guard.test.ts`), `readMembers` valide la liste ligne par ligne (D120 : mal formée = panne), `rowKind` : sa propre ligne n'a ni « Réinitialiser » ni « Désactiver », un désactivé n'a rien ; `staff-members-section.tsx` — le temporaire vit dans son état LOCAL le temps de l'écran du secret (jamais le contexte du portillon, l'adresse, `history.state`, un stockage ni un attribut ; après l'acquittement ou au démontage, nulle part) ; **K-19 ne part qu'en phase `active`**, la liste est **relue après chaque geste**, réussi ou non ; **les boîtes (portails) se ferment au verrou**, la carte reste montée, masquée et inerte ; les appels des membres vivent dans un contexte à part (`useStaffMembersApi`) ; **un échec de geste reste près de SA ligne** par `apps/pro/src/lib/row-failures.tsx`, le patron de D367 partagé avec les demandes. Le serveur reste l'autorité (états, 409 dernier Manager / nom pris / désactivé, 403). ⚠ **Écrit pour ne pas se lire comme tenu** : quitter la page perd un temporaire non noté ; **la boîte « Changer mon mot de passe » du MENU reste au-dessus de l'écran de verrouillage (mesuré, d'avant ce lot, backlog)** ; ni réactivation ni changement de rôle ; « désactiver le dernier Manager » n'est mesurable que par une course forcée ; les 26 clés arabes ne sont relues par personne ; ⛔ **ME-15 (L36-3c) et la MFA / relecture du rôle en base bloquent toujours tout déploiement**. Gardes : `neutralisation/neutralize-r70.py` (45 sur 45 mordues), `e2e/specs/r70-gestion-membres.e2e.ts` ; pièces : `docs/preuves/D368/` ; `ZWADJ_CONTINUITE.md`, section D368.

- ⛔ **LES APPELS DE PRÉPARATION DE L'E2E N'EMPLOIENT AUCUNE CONNEXION RÉUTILISABLE : UNE BOUCLE BLOQUÉE ENVOIE LE PREMIER APPEL SUR UNE CONNEXION MORTE (D343, rang 45, D265 NOMMÉ).** `e2e/fixtures/harness.ts` : `postJson` et `apiCall` passent par UN appel commun, `appelHttp`, qui envoie `connection: close` et déplie la chaîne des causes ; **jamais une nouvelle tentative** (`retries: 0`, Ko, 04/10/2026), jamais dans `playwright.config.ts`, jamais dans `apps/api`. ⛔ **La cause, MESURÉE** (`docs/preuves/D343/reproduction/`, chaque terme a sa pièce) : le `fetch` global garde les connexions dans un pool ; **trois appels successifs en laissent DEUX libres** ; le serveur d'API **ferme** une connexion inactive à **≈ 6,0 s** (il en annonce 5) et le client à **≈ 3 s — si sa boucle tourne** ; une boucle bloquée plus longtemps que la fermeture serveur (`execFileSync`, `Atomics.wait`) envoie le PREMIER appel suivant sur une connexion morte : `fetch failed` ← `ECONNRESET` en quelques ms. ⚠ Avec UNE seule connexion dans le pool, undici la tient pour « occupée » et en ouvre une neuve : le montage passe — **c'est pourquoi les montages de D322 et de D325 n'ont rien reproduit** (48 essais, 0 échec). ⛔ **Ne pas retirer la réparation parce que « la suite est verte » : la garde `e2e/specs/d265-socket-perimee.e2e.ts` reproduit la condition (elle MESURE la fermeture serveur à chaque lancement, elle ne suppose aucun chiffre) et rougit sans elle ; `neutralisation/neutralize-r45.py` le prouve (4 gardes mordues sur 4, lues en `ECONNRESET`).** ⚠ Écrit pour ne pas se lire comme tenu : `loginContext` (`context.request`, le client HTTP de **Playwright**) **n'a pas été mesuré** ; que `seedReferentials()` soit la source du blocage dans les échecs d'origine est une **INFÉRENCE** (son bras de reproduction est vert sur un poste au repos : 3,6 s de semis) ; la fréquence de la panne n'a jamais été mesurée ; deux specs sorties de la suite à cause de D265 n'y sont **pas** revenues (backlog, à ordonner par Ko). `ZWADJ_CONTINUITE.md`, section D343.
- ⛔ **LA FICHE D'UNE SALLE N'EST JAMAIS EN CACHE ; UNE RÉPONSE NON-200 NE REMPLACE PAS UNE ENTRÉE DU CACHE DE DONNÉES DE NEXT (D348, rang 50).** `getVenueBySlug` (`apps/client/src/lib/api.ts`) lit l'API en `cache: "no-store"`, **jamais en `revalidate`**. ⛔ **MESURÉ sur un build de production** (`docs/preuves/D348/mesures/`) : avec `revalidate: 300`, la fiche d'une salle **masquée** ou **supprimée** restait servie en **200** plus de dix minutes **et après un redémarrage du serveur**, alors que l'API répondait 404 et que la liste (sans cache) l'avait retirée aussitôt ; le nom, le prix et les photos d'une salle modifiée restaient périmés 308 s. Le 404, lui, n'est pas gardé (une salle publiée après une visite en 404 s'ouvre à la visite suivante). ⚠ **La CAUSE est une INFÉRENCE** (non lue dans le code de Next) : le cache de données de `fetch` ne remplace pas une entrée par une réponse non-200, donc une revalidation qui rend 404 laisse la page périmée en place. ⛔ **Une garde le tient** : le test « M-3 » de `e2e/specs/r50-salle-publiee.e2e.ts` (une fiche vue, puis la salle renommée, masquée, supprimée, puis la fiche relue) et la cible PUB1-20 de `neutralisation/neutralize-pub1.py`. ⚠ **Écrit pour ne pas se lire comme tenu** : le coût (une lecture de l'API par vue de fiche) n'est pas mesuré, ni la déduplication des deux lectures d'une même vue ; **la mesure sur un build de production n'est PAS dans la suite** (les serveurs de l'e2e sont des serveurs de développement) : `docs/preuves/D348/mesures/pieces/m3-instrument.mjs` est une pièce, pas un instrument ; les listes de référentiels (`revalidate: 3600`) n'ont pas été mesurées sous ce mécanisme. `ZWADJ_CONTINUITE.md`, section D348. ⛔ *(D353, 19/11/2026 : « les listes de référentiels (`revalidate: 3600`) n'ont pas été mesurées sous ce mécanisme » est **PÉRIMÉ** — mesurées (build de production, fenêtre de 20 s ; serveur de développement à la valeur réelle) : une réponse 200 VIDE est gardée toute la fenêtre, un non-200 ou une exception ne le sont pas ; corrigé : voir l'invariant « UNE RÉPONSE VIDE D'UN RÉFÉRENTIEL N'EST JAMAIS CRUE (D353) » juste dessous. Annoté, pas réécrit.)*
- ⛔ **UNE RÉPONSE VIDE D'UN RÉFÉRENTIEL N'EST JAMAIS CRUE ; UNE LISTE PLEINE PEUT RESTER GARDÉE UNE HEURE ; UN ÉCHEC N'EST PAS RELU (D353, rang 55).** `getWilayas`, `getAmenities`, `getVenueStyles` (`apps/client/src/lib/api.ts`) passent par `lireReferentiel` : une liste PLEINE est lue une fois (`next: { revalidate: 3600 }`) ; **une réponse VIDE est relue SANS cache, et c'est la relecture qui est rendue** ; un échec (réponse non ok, exception, relecture en échec) rend `[]`. ⛔ **MESURÉ sur un build de production** (`docs/preuves/D353/mesures/`, fenêtre de 20 s sur une copie, API et base jetable) : une réponse 200 VIDE (base migrée, pas encore semée) était gardée toute la fenêtre — la page montrait des filtres vides pendant que l'API avait ses listes ; un 500, une API arrêtée, une exception ne sont jamais gardés ; une liste pleine gardée survit à plus de trois fenêtres de panne. Sur `next dev` à la valeur réelle : **34 sondes sur 37, plus de 75 s, jamais relue — et une requête `Cache-Control: no-cache` (ce qu'envoie un rechargement du navigateur) rafraîchit l'entrée.** ⚠ **Options écartées, écrites dans le code** : `no-store` sur les trois listes (trois lectures de plus à CHAQUE vue, même quand tout va bien), `unstable_cache` (API que Next 15 marque instable), `revalidateTag` (interdit pendant un rendu). ⛔ **NE PAS RETIRER LA RELECTURE PARCE QUE « LA SUITE EST VERTE »** : la suite e2e COMPLÈTE est verte avec ou sans elle (un spec antérieur recharge la page et rafraîchit le cache) ; **`r48` jouée SEULE rougit sans elle** — c'est ce que garde la cible R55-10 de `neutralisation/neutralize-r55.py`. ⛔ **La correction e2e à trois gestes** (la sonde de disponibilité du client vise une ressource statique, `globalSetup` sème, `globalSetup` purge `fetch-cache`) **a été mesurée NÉCESSAIRE sans la relecture et REDONDANTE avec** : son diff est versé (`docs/preuves/D353/mesures/choix/candidat-e2e-correction-ecartee.diff`), elle redevient nécessaire si la relecture est retirée (S-232). Gardes : `apps/client/src/lib/api.test.ts` (18 tests, `describe.each` sur les trois fonctions), cibles R55-4 à R55-10. ⚠ **Écrit pour ne pas se lire comme tenu** : le coût (une lecture d'API de plus par liste et par rendu tant que la liste est vide) **n'est pas mesuré** ; la valeur réelle de 3 600 s en production, un autre hébergeur et `next start` sous `Cache-Control: no-cache` **non plus** ; le spec qui rafraîchit le cache dans la suite complète n'est pas identifié ; le lieu de la mémoire du serveur de développement est une inférence. `ZWADJ_CONTINUITE.md`, section D353.
- ⛔ **LES ACTIONS ADMIN S'ÉCRIVENT AVEC LEUR TRACE, DANS LA MÊME TRANSACTION ; LE STATUT D'UNE SALLE SE DÉCIDE PAR CHECK-AND-SET ; LE PRO LIT SON REFUS PAR UNE ROUTE ÉTROITE (D349, rang 51, ADM-1).** Publier une salle, la rejeter, approuver et rejeter une suppression de compte écrivent UNE ligne d'`audit_logs` (`apps/api/src/common/admin-audit.ts`, module pur : `venue.publish`, `venue.reject`, `account_deletion.approve`, `account_deletion.reject`, et `user.promote_admin` pour le script du premier admin) **dans la transaction de l'action** — une action sans trace, ou une trace sans action, est MD-ADM-6, et elle se MESURE par un échec forcé : un déclencheur d'insertion refuse l'action, puis un déclencheur DIFFÉRÉ refuse le commit (une ligne écrite hors transaction y survivrait ; `admin-audit.int-spec.ts`). ⛔ **Aucune ligne ne porte** d'e-mail, de nom, de numéro, de note de décision ni d'identifiant de compte supprimé ; le MOTIF d'un rejet y est (publier l'efface de la colonne, « le journal garde l'histoire »). ⛔ **Le réglage des taux n'est PAS journalisé** (R-1, MD-ADM-17) : `setRates` n'est pas touché, et aucune route neuve ne lit ni n'écrit un taux — le détail seul les AFFICHE. ⛔ **`publish` et `reject` s'écrivent par `updateMany` conditionné au statut source, compte = 1 exigé** (`venue-review-queue.ts` : `PUBLISHABLE_FROM`, `REJECTABLE_FROM`), la relecture ne servant qu'à choisir le code (D117, D121, D305) ; publier EFFACE `rejection_reason` ; re-publier, ou rejouer le MÊME rejet, est un 200 sans écriture ni ligne. ⚠ **La file « en attente » est en DEUX groupes** (jamais rejetées, puis rejetées) : un `orderBy` rangerait les rejetées par l'ordre alphabétique de leur motif ; chaque groupe partage son `where` avec son compte (D225). ⛔ **Le pro lit son refus par `GET /pro/venues/:id/publication`** (deux clés, 404 indistincts, appartenance par la relation, D149) — **`VenueProDTO` et sa garde ne changent pas** (R-3). ⛔ **Le premier admin se crée par `apps/api/prisma/promote-first-admin.ts` seul** (D-3) : un compte existant, vérifié et actif, jamais un mot de passe ; **jamais joué sur la base de développement par une session de code** (procédure, pas à pas : `docs/preuves/D349/premier-admin-ko.md`). ⚠ **Écrit pour ne pas se lire comme tenu** : le contrôle de statut de la file de suppression n'est PAS déplacé dans sa transaction (backlog) ; un second rejet à motif DIFFÉRENT répond 409 en attendant une décision ; l'enveloppe du script n'est jouée par aucun test ; ⛔ **la MFA et la relecture du rôle et du statut en base sur les routes ADMIN ne sont PAS faites et bloquent TOUT déploiement (D-7, D-9 e3-c)**. Gardes : `neutralisation/neutralize-adm1.py` (72 cibles, dont le contrôle d'invariance de `setRates` et de `VENUE_ADMIN_SELECT` au texte de `9ec8abf`) ; pièces : `docs/preuves/D349/` ; `ZWADJ_CONTINUITE.md`, section D349. ⛔ *(D350, 17/11/2026 : « un second rejet à motif DIFFÉRENT répond 409 en attendant une décision » est **PÉRIMÉ** — l'admin CORRIGE (200 ; UNE ligne de journal qui porte l'ancien `before` et le nouveau `after`), le 409 `VENUE_ALREADY_REJECTED` ne reste que pour une correction concurrente perdante ; « le contrôle de statut de la file de suppression n'est PAS déplacé dans sa transaction (backlog) » est **PÉRIMÉ** — il est décidé DANS la transaction, en check-and-set (R-2, mesuré rouge d'abord) ; « ⛔ la MFA et la relecture du rôle et du statut en base sur les routes ADMIN ne sont PAS faites et bloquent TOUT déploiement » est **INCHANGÉ**. Annoté, pas réécrit.)*
- ⛔ **LES ÉCRANS `/admin` : UN ADMIN SOUS `/admin` SEULEMENT, UN TEXTE FRANÇAIS HORS DE `packages/i18n`, UNE LISTE QUI N'APPARTIENT QU'À SON COMPTE, UNE DEMANDE DE SUPPRESSION DÉCIDÉE DANS LA TRANSACTION (D350, rang 52, ADM-2).** `RequireProSession` renvoie un ADMIN sous `/admin` ; `RequireAdminSession` refuse un PRO ou un CLIENT par une carte en français et ne décide rien pendant le démarrage de la session ; l'autorité reste `RolesGuard` côté API (MD-ADM-1). ⛔ **Les textes de l'administration vivent dans `apps/pro/src/admin/admin-texts.ts`, SANS AUCUN IMPORT** (la spec e2e le lit et ne résout aucun paquet du dépôt), **en français seul** (exemption D-2, bornée aux écrans `/admin`) ; ⛔ **la date et le taux** vivent dans `admin-format.ts` et emploient `intlLocale` — la garde FC-6 du Client, qui lit les sources du Pro, ne rougit qu'à `pnpm test` à la racine : la première passe des portes de ce lot en a été rouge. ⛔ **Un refus métier ne se lit jamais comme une panne, ni une panne comme un refus ou comme une action faite** : `classifyAdminError` reconnaît une erreur d'API par sa FORME (4xx = refus, 401 et 403 = droits, tout le reste = issue inconnue, qui RELIT l'état) ; « fait » ne s'affiche qu'à la réponse. ⛔ **Le taux de commission est AFFICHÉ, jamais modifiable** : aucun écran n'appelle `…/commission-rate` (garde de source) ; `setRates` et `VENUE_ADMIN_SELECT` sont identiques à `b8e5511` (contrôle mécanique du harnais). ⛔ **`/admin` n'est pas indexable** (`useNoIndex`, un compte de références) ; **un même navigateur PRO → ADMIN ne garde rien de l'autre** : `ProVenuesProvider` porte l'identifiant du compte qui a lu la liste — mesuré avant correction, la liste du pro A était rendue au pro B ; le brouillon du parcours sur place (D345) ne fuyait pas. ⛔ **Le statut d'une demande de suppression se décide DANS la transaction** : `reject` et `approve` ouvrent par un `updateMany` conditionné à `PENDING`, compte = 1 exigé, la relecture ne sert qu'à choisir le code (D117, D121, D305) ; mesuré rouge sur PostgreSQL réel par quatre entrelacements FORCÉS par un verrou de ligne tenu hors du service (`apps/api/test/int/row-lock.ts`), pas par un décalage de millisecondes. ⛔ **La correction du motif d'une salle déjà rejetée** : même motif → 200 sans écriture ni ligne ; autre motif → check-and-set sur le motif LU, UNE ligne de journal qui porte l'ancien et le nouveau ; `VENUE_ALREADY_REJECTED` ne reste que pour une correction concurrente perdante. ⚠ **Écrit pour ne pas se lire comme tenu** : les textes ARABES du refus lu par le pro (six clés de `publicationReview`) n'ont pas été relus par un humain ; la LISTE « Mes salles » du pro dit encore « en attente » pour une salle refusée ⛔ *(D351 : Ko a répondu oui, elle doit dire « Refusée » — rang 54)* ⛔ *(D352 : **FAIT** — voir l'invariant « LA CARTE DE « MES SALLES »… (D352) » plus bas.)* ; 29 gardes d'écran se lisent en erreur de requête de Testing Library (S-192, à ratifier) ⛔ *(D351 : S-192 REFUSÉE — R-8 ; les 29 gardes passent en assertion native au rang 54.)* ⛔ *(D352 : **FAIT** — voir le bullet « UNE ERREUR DE REQUÊTE DE TESTING LIBRARY N'EST PAS UNE MORSURE » dans les exigences des harnais.)* ; aucun humain n'a regardé les écrans dans un navigateur à la clôture (gestes de Ko) ; ⛔ **la MFA et la relecture du rôle et du statut en base sur les routes ADMIN ne sont PAS faites et bloquent TOUT déploiement (D-7, D-9 e3-c)**. Gardes : `neutralisation/neutralize-adm2.py` (84 cibles, dont 6 dans le vrai navigateur) ; pièces : `docs/preuves/D350/` ; `ZWADJ_CONTINUITE.md`, section D350.
- ⛔ **LA CARTE DE « MES SALLES » N'AFFIRME RIEN AVANT LA RÉPONSE, NE LIT JAMAIS UNE PANNE COMME « PAS REFUSÉE », ET NE REND JAMAIS LE MOTIF (D352, rang 54).** `PublicationListBadge` (`apps/pro/src/venues/publication-review.tsx`) : une salle PUBLIÉE n'appelle rien ; une salle NON publiée lit `GET pro/venues/:id/publication` (D349 — **voie (A) : aucun contrat neuf**, `VenueProDTO` intact) par le MÊME crochet que l'assistant, UNE fois par montage de la carte. Tant que la lecture n'a pas répondu, le badge ne porte que « Publication » (`PublicationBadge status={null}`, `aria-busy`) — **jamais « En attente » qui deviendrait « Refusée »** ; sur une panne ou une réponse malformée il dit `publicationReview.loadError` (D133, D142, D120) — jamais « En attente » ; sur un refus il dit `publicationReview.refusedBadge` (« Refusée » / « مرفوضة », **aucune clé neuve**, déjà relues au rang 52). ⛔ **Le MOTIF et la DATE du refus n'entrent JAMAIS dans la liste** (ils se lisent en ouvrant la salle, D350) ; la garde de `venues.service.spec.ts` est INTACTE. ⛔ **Un texte qui se remplit à la réponse d'une route se LIT en l'ATTENDANT** : `e2e/specs/r50-salle-publiee.e2e.ts` lisait la carte sans attendre — **mesuré ROUGE avec 1,5 s de latence** (`docs/preuves/D352/mesures/e2e-latence.md`), corrigé par une attente web-first. ⚠ **Écrit pour ne pas se lire comme tenu** : une relecture VOULUE de la liste (changement de visibilité, suppression) remonte les cartes et RELIT chaque état (mesuré : 3 lectures → 6 pour trois salles non publiées) ; l'en-tête de l'assistant affirme encore « en attente » avant la réponse (backlog) ; aucun humain n'a regardé la carte dans un navigateur à la clôture (gestes de Ko, `docs/preuves/D352/scenarios-ko.md`). Gardes : `neutralisation/neutralize-r54.py` (11 cibles, 11 sur 11, toutes lues en `AssertionError`) ; `apps/pro/src/venues/venue-list.test.tsx` ; pièces : `docs/preuves/D352/` ; `ZWADJ_CONTINUITE.md`, section D352.
- ⛔ **LA CARTE : UNE SEULE ROUTE DE POINTS, UN SEUL FILTRE PUBLIC, UN FOND DE CARTE QUI EST UNE VARIABLE, ET RIEN NE PART VERS LE TIERS AVANT UN GESTE (D351, rang 53 ; lots CA-1 à CA-6 de la branche `par-carte`).** `GET /api/v1/venue-map` est un contrôleur À PART (sous `/venues`, « map » serait lu comme un slug et masquerait la fiche d'une salle de ce nom : gardé par `venue-map.int-spec.ts`) : il rend les salles **de la liste** qui ont leurs DEUX coordonnées, sans pagination, **plafond de 500**, les autres comptées, un drapeau « tronqué » ; ⛔ **la liste et la carte appellent la MÊME fonction `publicFilter`** (`apps/api/src/venues/venues-public.service.ts`), jamais un second `where` — mesuré sur PostgreSQL réel : brouillon, masquée, temporairement indisponible et supprimée sont absentes des DEUX. Leaflet 1.9.4 vit dans `@zwadj/ui`, chargé à la demande, servi par le site (aucun CDN). ⛔ **Le fond de carte est une VARIABLE** (`NEXT_PUBLIC_MAP_TILES_URL` + `…_ATTRIBUTION` + `…_ATTRIBUTION_URL` pour le site ; `VITE_MAP_TILES_*` pour le Pro ; l'adresse et la mention vont ENSEMBLE : l'une sans l'autre, pas de carte) : le SEUL endroit où une adresse de tuiles est écrite est `DEV_MAP_TILES` (`packages/ui/src/map/map-tiles.ts`, OpenStreetMap, **DÉVELOPPEMENT seul**) ; **en production, sans les variables, TOUTES les cartes disent « carte indisponible »**. ⛔ **Rien ne part vers le fournisseur de tuiles avant un geste** — la bascule « Carte » de la recherche, « Voir sur la carte » de la fiche, « Placer la salle sur la carte » du Pro ; **l'accueil fait exception** : la carte se monte quand le visiteur a DÉFILÉ jusqu'à la section (jamais à l'ouverture d'une page, même courte), un bouton « Afficher la carte » est offert ; si un consentement explicite est exigé, c'est cet écran qu'il faut changer. ⚠ **Écrit pour ne pas se lire comme tenu** : **le fournisseur de production N'EST PAS CHOISI (décision de Ko : BLOQUE LE LANCEMENT)** ; **`docs/preuves/parallele/carte/ce-qui-part-vers-le-tiers.md` n'est PAS relue par un juriste (BLOQUE LE LANCEMENT)** — le navigateur du visiteur envoie son IP et la zone regardée ; les **29 clés arabes** du bloc `map` n'ont été relues par aucun humain ; **la carte n'a jamais été VUE avec son vrai fond**, ni dans un build de production ; **le glissement du point du pro n'a jamais été joué** dans un navigateur ; ⛔ **le `no-store` de `getVenueMap` n'est affirmé par AUCUN test ni AUCUNE cible : MESURÉ — la suite entière du client reste verte quand l'option devient `force-cache`** ; ⛔ *(D353 : **PÉRIMÉ** — `api.test.ts` affirme `cache: "no-store"` et la cible R55-1 de `neutralize-r55.py` le mute : la mutation de D351 rejoue maintenant `1 failed | 564 passed (565)`)* ; « sans créneau actif avec une date » n'est pas jouée sur la carte ; ⛔ *(D353 : **PÉRIMÉ** — jouée par `venue-map.int-spec.ts` : la carte NE DIVERGE PAS de la liste, cibles R55-2 et R55-3)* ; trois clés de catalogue sont mortes et restent (`search.map.title`, `search.map.soon`, `home.map.soon`). Gardes : `neutralisation/neutralize-ca1.py` à `neutralize-ca6.py` (116 cibles, rejouées sur le poste de Ko : 116 sur 116), `e2e/specs/ca6-carte.e2e.ts` (7 tests, tuiles interceptées) ; pièces : `docs/preuves/parallele/carte/` et `docs/preuves/D351/` ; `ZWADJ_CONTINUITE.md`, section D351.
- ⛔ **LE BROUILLON DU PARCOURS « NOUVELLE RÉSERVATION » VIT EN MÉMOIRE SEULEMENT, DANS UN FOURNISSEUR AU-DESSUS DES ROUTES, ET IL EST PAR SALLE (D345, rang 47).** `WalkinDraftProvider` (`apps/pro/src/dashboard/walkin-draft-context.tsx`, monté par `AppProviders` à côté de `ProVenuesProvider`, dont il ne lit pas la liste) garde, dans une RÉFÉRENCE, tout ce que le pro a répondu — l'étape, le contact, la fiche, les noms, les retouches, la date, le créneau, les invités, les prestations et leurs détails, la chaîne de devis (`walkin-draft.ts` en porte la forme). ⛔ **Jamais `localStorage`, `sessionStorage`, `IndexedDB` ni cookie** : il porte le numéro, l'e-mail et le nom d'un client sur un poste partagé (garde de SOURCE dans `walkin-draft.test.tsx`, mordue par R47-23 à R47-25). **Il survit au changement d'onglet ; il ne survit NI au rechargement NI à la fermeture** — c'est voulu et rien ne l'annonce à l'écran. ⛔ **Le devis AFFICHÉ n'est jamais restauré** (la salle ou les prix ont pu changer) : il est « à recalculer », et la chaîne (`chainQuoteId`) est gardée, donc le clic RÉVISE au lieu de créer. ⛔ **Il s'efface** à la fin du parcours (réservation créée, devis remis), à la déconnexion et au changement de COMPTE (par l'`id`, jamais par l'objet `user`), par « Recommencer » (le bouton qui s'appelait « Annuler »), et quand la SALLE change : `WalkinJourney` monte le parcours **avec la salle en clé** — sans elle la même instance gardait ses réponses quand seule la prop changeait (défaut préexistant, mesuré par R47-17). ⚠ **Écrit pour ne pas se lire comme tenu** : un poste partagé garde le brouillon d'un client tant que l'onglet vit ; l'effacer aussi au verrouillage du poste et au changement de membre du personnel est l'entrée L36-4 du backlog ; la copie du nom complétée par la boîte de langue (K-5) n'est pas gardée (K-5 reposera sa question au prochain téléchargement dans l'autre langue). Gardes : `walkin-draft.test.tsx`, `neutralisation/neutralize-r47.py` (25 cibles), `e2e/specs/r47-brouillon-onglet.e2e.ts`. `ZWADJ_CONTINUITE.md`, section D345.

- Argent en entiers (centimes)/Decimal, jamais de float. Dates en UTC. IDs en UUIDv7.
- Bilingue FR/AR + RTL, aucune chaîne en dur. Propriétés CSS logiques (pas physiques) pour le support RTL. Pages publiques en SSR/SSG. Accessibilité AA.
  ⛔ *(D321, 01/10/2026 — **EXEMPTION ÉCRITE, BORNÉE AUX ÉCRANS `/admin`**, arbitrage de Ko D-2, mot pour mot : « b3. Les
  textes de l'admin vivent hors de `packages/i18n`, en français seul. Exemption écrite de l'invariant bilingue, bornée aux
  écrans `/admin`. » ⚠ *Dérivé par la session* : tout ce que le **pro** lit d'un rejet (D-5) reste **bilingue**, dans
  `packages/i18n`, sous la porte de parité — l'exemption ne couvre que ce que l'ADMIN lit.)*
- ⛔ **ADMINISTRATION — ARBITRAGES DE KO DU 01/10/2026 (D321)**, mot pour mot ; options et coûts : `ZWADJ_CONTINUITE.md`,
  cadrage du rang 28 (§ 6 pour les arbitrages). ⛔ **Rien n'est codé par eux** : ADM-1 et ADM-2 attendent chacun un rang. ⛔ *(D349, 17/11/2026 : **ADM-1 est FAIT** — rang 51, sans migration ; **ADM-2**, les écrans, attend son rang, le 52.)* ⛔ *(D350, 17/11/2026 : **ADM-2 est FAIT** — rang 52, sans migration : les écrans `/admin`, la garde de rôle, le refus lu par le pro ; « ADM-1 et ADM-2 attendent chacun un rang » est PÉRIMÉ pour les deux. ⛔ **La MFA et la relecture du rôle en base bloquent toujours tout déploiement.** Annoté, pas réécrit.)*
  - **Emplacement (D-1)** : « a2. Une section `/admin` dans l'app Pro. D23 devient : l'app Pro accepte un PRO hors de
    `/admin`, et un ADMIN sous `/admin` seulement. »
  - **Premier admin (D-3)** : « c1. Un script versionné qui promeut un compte existant, vérifié et actif, et refuse sinon.
    Aucun mot de passe manipulé. »
  - **Second facteur (D-7)** : « e1-b. La MFA est REPOUSSÉE, PAS ANNULÉE : avant le lancement, hors v1. Elle BLOQUE tout
    déploiement. »
  - **Rétrogradation (D-9)** : « e3-a pour la v1, borné par `JWT_ACCESS_TTL`, et écrit. e3-c (relire rôle et statut en base
    sur les routes ADMIN) est REPOUSSÉ, PAS ANNULÉ : avant le lancement, avec la MFA. Il BLOQUE tout déploiement. »
    ⇒ **ÉCRIT, comme Ko l'exige** : un ADMIN rétrogradé ou suspendu **garde ses droits jusqu'à l'expiration de son jeton
    d'accès** — au plus `JWT_ACCESS_TTL` (`15m` par défaut, `env.spec.ts:20`) ; le rôle est une claim du jeton, que
    `JwtAuthGuard` croit sans relire la base, et révoquer le rafraîchissement n'écourte pas un jeton d'accès déjà émis.
  - ⛔ **AUCUN DÉPLOIEMENT TANT QUE LA MFA (D-7) ET LA RELECTURE EN BASE SUR LES ROUTES ADMIN (D-9, e3-c) NE SONT PAS
    FAITES** — entrées ouvertes de `ZWADJ_BACKLOG.md`, « Reports de D321 ».
- Aucun secret dans le code. Entrées validées/assainies. ORM paramétré, pas de SQL concaténé.
- D32 — Champs obligatoires : l'astérisque visuel est aria-hidden et vit hors du `<label>` ; l'attribut natif `required` est TOUJOURS posé sur l'input réel correspondant ; les formulaires restent `noValidate` avec erreurs Zod localisées — jamais de validation native navigateur.
- OAuth Google (Lot 8) : ne JAMAIS créer ni lier un compte sans `email_verified === true` dans le token vérifié. La création via Google produit TOUJOURS role=CLIENT ; PRO/ADMIN ne sont jamais connectables via Google. Le cookie refresh du flux Google est TOUJOURS persistant (D30). Un compte sans mot de passe (`passwordHash` null, impossible via register) répond au login classique par le MÊME 401 INVALID_CREDENTIALS avec coût argon2 factice (D5 étendu). La vérification du token passe par le port GOOGLE_TOKEN_VERIFIER (adapter `google-auth-library`, audience = GOOGLE_CLIENT_ID) — jamais de décodage maison du JWT Google.
- Médias (Flux A, dès le Lot A0) : JAMAIS de SDK de stockage appelé directement — tout passe par le port MEDIA_STORAGE (adapter dev = disque local ; adapter S3-compatible différé au déploiement). Clés d'objet MONO-SEGMENT générées côté serveur (`[a-z0-9-]` + extension) — jamais dérivées du nom de fichier utilisateur, qui n'est ni conservé ni reflété. Toute image est RE-ENCODÉE (webp) par le pipeline : les métadonnées EXIF (position GPS incluse) ne survivent jamais. Le format est établi par sniffing, jamais par le Content-Type déclaré. Les limites (octets, dimensions) vivent dans @zwadj/types : l'API les applique, la pré-validation front n'est qu'un confort.
- **Visite virtuelle : Matterport, pas de viewer maison (D45, Lot A6a — supersède l'ancien tour 360° multi-photos/Pannellum du Lot A4).** `Venue.matterportModelId` (nullable, `@unique`) est le SEUL artefact stocké côté Zwadj — aucune table de scènes/liaisons, aucun pipeline d'image dédié au 360°, aucune dépendance à Pannellum. Le pro saisit un ID ou une URL de partage Matterport via `PATCH /venues/:id/virtual-tour` ; la normalisation (`parseMatterportInput`) accepte les deux formes, une chaîne vide désactive explicitement la visite. 400 `INVALID_MATTERPORT_LINK` sur format invalide, 409 `MATTERPORT_ALREADY_LINKED` sur violation de l'unicité SQL (deux salles ne peuvent pas partager un scan). Aucune validation d'existence côté API Matterport (dépendance réseau à l'écriture jugée non nécessaire au MVP) — format seulement. Le viewer public se monte AU GESTE UTILISATEUR uniquement, jamais automatiquement.
- **`packages/types` compile avec `lib: ["ES2022"]` SEULE** (`packages/config/tsconfig/base.json`) — ni DOM, ni `@types/node`. Toute fonction partagée doit éviter les globals navigateur/Node (`URL`, `fetch`, `Buffer`…), sous peine de `TS2304: Cannot find name`. Constaté au Lot A6a : `parseMatterportInput` ne peut pas utiliser `new URL()`, réécrit en découpage manuel de chaîne (authority/host/query).
- OAuth Google côté front (Lot 9) : bouton OFFICIEL GIS `renderButton` (D29), jamais custom-stylé, jamais de hover-lift ni de tokens de palette sur CE bouton ; présent UNIQUEMENT sur connexion + inscription de `apps/client`, jamais dans `apps/pro`. Sans `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, le bloc entier (séparateur inclus) n'est PAS rendu et le script Google n'est PAS chargé. Le body de `POST /auth/google` porte TOUJOURS la locale courante du segment `[locale]`. Le client ID est une valeur PUBLIQUE (audience) — le `GOOGLE_CLIENT_SECRET` ne doit exister nulle part côté front ni dans le code.

⚠ **CE QUI DÉPEND DE L'HORLOGE NE VIT PAS DANS UN SCHÉMA ZOD.** Un schéma est pur et partagé ; y lire `Date.now()` le rend non déterministe pour tous ses appelants, dont leurs tests. Le service est seul autorisé à lire l'heure (D48). Corollaire côté test : **figer l'horloge** (`vi.setSystemTime`), jamais choisir une date « dans le futur » — elle cesse de l'être, et la suite rougit sans qu'une ligne de code ait bougé. (D213, D227)

⚠ **ÉCRÊTER UNE FENÊTRE ≠ ÉCRÊTER UN POINT.** D49 écrête parce qu'une fenêtre qui rétrécit reste une réponse à la question posée. Un paramètre-POINT écrêté répond sur autre chose, en silence : il se **refuse**. (D213)

⚠ **UN BOOLÉEN NULLABLE EST UN TYPE À TROIS VALEURS.** `null` ne veut pas dire `false`. Tout écran qui le consomme teste `=== false` explicitement : un `!valeur` traite « je ne sais pas » comme « non ». (D211, D225)

⚠ **TOUTE RÉPONSE PARAMÉTRÉE PORTE L'ÉCHO DE SON PARAMÈTRE.** Sans écho, l'appelant PRÉSUME que la réponse porte sur ce qu'il croit avoir envoyé. Généralisation des bornes effectives de D49. (D212)

⚠ **UN REFUS MÉTIER NE SE REPLIE PAS SUR UNE PANNE.** « Momentanément indisponible » invite à réessayer une requête qui ne marchera jamais. Distinguer coûte un type ; ne pas distinguer coûte un visiteur qui recharge en boucle. (D217)

⚠ **UN FILTRE VIT DANS LE `where`, JAMAIS APRÈS LA PAGE.** Retirer des lignes après que `count()` les a comptées fait mentir `total` et laisse la dernière page vide. Les deux requêtes du `$transaction` doivent partager le même `where` : l'accord est alors structurel, il n'y a rien à resynchroniser. (D225)

⚠ **PAS DE CHROME DUPLIQUÉE ENTRE PRO ET CLIENT.** Deux copies d'un même écran avaient déjà divergé sur trois points, et aucun n'était un choix. Ce qui est visuellement commun vit dans `@zwadj/ui` (`journey.tsx` + bloc dédié de `styles.css`) ; les feuilles des apps ne gardent que la MISE EN PAGE (`grid-area`, position). (D223)

⚠ **UNE SEULE AUTORITÉ DE CONVERSION D'UNITÉ.** L'URL publique porte des **dinars** (`maxPrice`), l'API des **centimes** (`maxPriceCents`), et `toApiQuery` fait seule le passage. Tout écran qui construit sa propre querystring contourne cette autorité — c'est par là que le budget partait sous le mauvais nom. (D228)

⚠ **RÈGLE SEO** : une page de recherche portant le moindre paramètre est une VARIANTE ⇒ `noindex, follow`, canonical sur la page nue. Le `follow` est le point : les FICHES, seules pages qu'on veut indexer, sont atteintes **depuis** ces variantes. `NEXT_PUBLIC_SITE_URL` est **obligatoire en production**. (D216)

⚠ **AUCUNE FRONTIÈRE SUSPENSE AU-DESSUS D'UNE PAGE QUI PEUT REFUSER.** Un `loading.tsx` place les pages du segment sous une frontière ; Next vide alors la coquille AVANT que `notFound()` ne remonte, l'en-tête HTTP est déjà parti, et le 404 sort en **200**. Un soft-404 se fait indexer comme une vraie page et fait mentir toute sonde. Mesuré des deux côtés : fichier en place ⇒ 200, fichier retiré ⇒ 404. Borner la frontière par un **groupe de routes** plutôt que la supprimer. (D250)

⚠ **UN NOM DE FICHIER SPÉCIAL EST UNE LISTE FERMÉE.** `page`, `layout`, `loading`, `not-found`, `error`… Tout autre nom n'est pas une route en erreur : ce n'est **pas une route**. Un `_not-found.tsx` a vécu quatre jours dans l'arbre sans jamais se rendre, et aucun test de rendu n'aurait pu s'en apercevoir. Les gardes de routage mesurent des **noms de fichiers**. (D249)

⚠ **UNE FRONTIÈRE IMBRIQUÉE N'ATTRAPE PAS CE QUI N'APPARIE RIEN.** `[locale]/not-found.tsx` ne couvre qu'un `notFound()` levé dans un segment DÉJÀ apparié. Une URL inconnue n'apparie pas `[locale]` : il faut un attrape-tout `[locale]/[...rest]/page.tsx`, dont le travail n'est pas d'appeler `notFound()` mais de faire **apparier le segment** pour que le layout se monte. (D249)

⚠ **UNE IMAGE EN `<img>` EST UN DOCUMENT ISOLÉ.** Elle n'accède ni au CSS de la page, ni à ses polices auto-hébergées, ni à son thème. Trois conséquences : du `<text>` y retombe sur une police système — et sur l'arabe cela donne des lettres **NON LIÉES**, illisibles, défaut invisible pour qui ne lit pas l'arabe ; les couleurs y sont gravées, pas héritées ; les opacités se gravent au niveau du **mode sombre**, la page atténuant en clair, car `opacity` ne dépasse pas 1. (D251)

⚠ **UN DÉCOR PORTE `alt=""`, PAS UN `alt` ABSENT.** Sans `alt`, une image est annoncée par son **nom de fichier** — « quatre cent quatre tiret nuage point s v g » lu avant le message d'erreur. `alt=""` la sort de l'arbre d'accessibilité, ce qui est le traitement exact d'un élément sans valeur d'information. (D251)
## Routes de l'app Pro (tranche UIP — D130)

| Route | Écran | Note |
|---|---|---|
| `/` | Tableau de bord — « Nouvelle réservation » | Le `<h1>` annonce la TÂCHE, « Tableau de bord » reste le nom de l'onglet |
| `/salles` | Liste des salles | ⚠ Route **déclarée** depuis D130 — elle tombait sur `<Route path="*">` |
| `/salles/nouvelle` | Assistant, étape 1 — **crée la salle** puis part sur `?etape=2` | STATIQUE avant PARAM |
| `/salles/:id` | Assistant, 7 étapes, `?etape=N` | Édition et création convergent après l'étape 1 |
| `/demandes` | Demandes de date (hors verrouillées) + rendez-vous de visite | Deux volets, **jamais** une liste unique (D47) |
| `/calendrier` | Calendrier de la salle | ⚠ `/salles/:id/calendrier` **supprimée** ⛔ *(D322 : son DERNIER lien vivait encore dans l'assistant d'une salle — `<Route path="*">` le renvoyait vers `/`, sans 404 ; il vise désormais `/calendrier` et y sélectionne la salle éditée, gardé par `calendar-link.test.tsx` ; vérifié dans un navigateur par `docs/preuves/D322/navigateur/`)* ⛔ *(D363 : **le Calendrier OFFRE « Bloquer cette date » et « Débloquer »** au Manager et à l'employé — c'est le seul écran qui le fait (invariant « BLOQUER UNE DATE DEPUIS LE CALENDRIER… »). Annoté, pas réécrit.)* |
| `/reservations` | Dates **verrouillées** (`ACCEPTED` + `CONFIRMED`) | D131 — devient « payées/confirmées » à E3 sans retouche |
| `/compte` | Salle & profil | |
| `/admin` | **Salles en attente de validation** (ADMIN) — la file ; les salles déjà rejetées y sont marquées et rangées APRÈS | ⛔ D350 : sous `/admin` **seulement un ADMIN** ; un PRO ou un CLIENT y lit un refus explicite (français) ; **non indexable** ; textes en français seul (D-2) |
| `/admin/salles/:id` | Détail d'une salle (ADMIN) : publier, rejeter avec motif obligatoire, corriger le motif ; les taux sont AFFICHÉS, jamais modifiables | D350 — aucun appel à `…/commission-rate` |
| `/admin/suppressions` | Demandes de suppression de compte (ADMIN) : rejeter avec motif, approuver derrière une confirmation qui dit l'irréversible | D350 |
| `/auth/connexion`, `/auth/inscription`, `/auth/mot-de-passe-oublie` | Entrées — **fermées à une session ouverte** (D148) | |
| `/auth/reinitialisation`, `/auth/verification-email` | ⚠ **Ouvertes même connecté** : elles consomment un jeton d'e-mail | |

⚠ Les écrans **globaux** (tableau de bord, demandes, calendrier, réservations)
portent sur une salle résolue par `ProVenuesProvider` — **une seule lecture de
`listMine()` pour toute la coquille**. Le libellé adaptatif « Ma salle / Mes
salles » et la liste lisent la MÊME source : deux lectures indépendantes
laissaient le libellé au pluriel après la suppression d'une seconde salle (D78).
⚠ Ce provider **ne charge rien avant qu'un PRO soit connecté** — monté au-dessus
de toutes les routes, il tirait sinon un `GET /pro/venues` en 401 sur l'écran de
connexion (famille D115). ⛔ *(D331, 13/10/2026 : « une seule lecture de `listMine()` pour toute la coquille » se lit désormais **« une seule SOURCE »** — le fournisseur relit la liste **à l'entrée de « Ma salle »** (relecture silencieuse, qui garde la liste connue si elle échoue), **après un enregistrement réussi** de l'assistant et **après une suppression réussie** ; la lecture de DÉMARRAGE reste unique et une salle publiée ou modifiée ailleurs apparaît à l'entrée suivante. Ni la liste, ni l'assistant, ni la création n'appellent `listMine` eux-mêmes (garde de source : `ma-salle-relecture.test.tsx`). `ZWADJ_CONTINUITE.md`, section D331.)*

⛔ **(D321, 01/10/2026) D23 CHANGE — arbitrage de Ko D-1, mot pour mot : « D23 devient : l'app Pro accepte un PRO hors de
`/admin`, et un ADMIN sous `/admin` seulement. »** Aujourd'hui `RequireProSession` refuse tout rôle ≠ PRO
(`require-pro.tsx`) : c'est **ADM-2** qui écrira la garde ADMIN de `/admin` — **rien n'est codé par cette ligne**. ⚠ *Dérivé
par la session* : un ADMIN hors de `/admin` reste refusé, un PRO sous `/admin` aussi ; l'autorité reste `RolesGuard` côté
API (MD-ADM-1), la garde du front n'est qu'un confort. ⛔ *(D350, 17/11/2026 : **LA GARDE ADMIN EST CODÉE** — `RequireProSession` renvoie un ADMIN sous `/admin`, `RequireAdminSession` (`require-admin.tsx`) refuse un PRO ou un CLIENT par une carte en français, `RedirectIfSession` et la connexion suivent le rôle ; « Aujourd'hui `RequireProSession` refuse tout rôle ≠ PRO » et « c'est ADM-2 qui écrira la garde ADMIN de `/admin` — rien n'est codé par cette ligne » ci-dessus sont **PÉRIMÉS**. Annoté, pas réécrit.)*
⛔ **(D321, 01/10/2026) L'ADRESSE DE CONNEXION EST DÉFINIE UNE SEULE FOIS PAR APPLICATION — `LOGIN_PATH`** :
`apps/pro/src/routes.ts`, vérifiée contre la route qui rend `LoginPage` (`routes.test.tsx`), et
`apps/client/src/lib/routes.ts`, vérifiée contre le fichier de la page (`routes.test.ts`). **UNE garde**,
`apps/client/src/lib/login-path-guard.test.ts`, lit l'arbre TypeScript des sources des DEUX applications (chaînes, gabarits,
texte JSX — jamais un commentaire) et rougit si une adresse de connexion apparaît ailleurs que dans ces deux constantes, ou
si elles divergent (le client envoie ses pros vers `${PRO_URL}${LOGIN_PATH}`). Mesurée par `neutralize-r29.py` (R29-12 à
R29-14). ⚠ Portée écrite : hors tests. Les AUTRES adresses de pages restent écrites en dur (relevé : backlog, reports de D321).

## Méthode
- Livrer par tranches verticales fines (schéma → API → tests → UI). Écrire les tests et les faire passer.
- **Reproduire avant de corriger.** Un défaut se prouve par un test rouge AVANT tout correctif. Un correctif sans reproduction mesurée n'est pas un correctif, c'est une hypothèse.
- ⚠ **NEUTRALISER LA GARDE POUR PROUVER QUE LE TEST MORD.** Reproduire ne suffit pas : la campagne qualité a produit **quatre tests verts qui ne mesuraient rien** — assertion sur le mauvais niveau de titre, assertion posée avant l'arrivée de la donnée, comparaison d'un rechargement à froid avec un autre rechargement à froid, et une neutralisation qui n'avait **rien remplacé**. Pour chaque garde neuve : la neutraliser, montrer le rouge, la restaurer, montrer le vert. Et tout script de neutralisation **assure son nombre de remplacements** — sinon il ne prouve rien en silence.
  ⚠ **IL COMPTE AUSSI SES EXÉCUTIONS (D144).** `vitest -t <filtre>` sort en **0 quand aucun test ne correspond** : après une réécriture de tests, trois filtres ne matchaient plus rien et le script a lu ces « 0 » comme *« la garde est inutile »*, alors qu'elle n'avait **jamais été mesurée**. C'est le vert creux que ce script existe pour attraper, un étage au-dessus de lui. ⚠ Et la première correction ne lisait que les « passed » : elle ratait le format `Tests 1 failed (1)` et **déplaçait** le faux négatif au lieu de le supprimer — le compteur lit le **total entre parenthèses**.
- ⚠ **AUCUNE VALEUR ATTENDUE NE S'ÉCRIT DE MÉMOIRE.** Quatre fois, une attente inventée a produit un rouge sans objet : `/api/v1/venues/mine` et `/api/v1/reference/wilayas` n'existent pas, `/auth/me` a onze clés et non six, les référentiels utilisent `nameFr`/`nameAr` et non `labelFr`/`labelAr`. **On relève, on ne devine pas.** Un test qui accuse à tort est pire qu'un test absent : on apprend à l'ignorer.
  ⚠ Cela vaut aussi pour les **chemins d'import** (`AuthenticatedUser` vit dans `auth.types`, pas dans `auth.decorators` qui l'importe sans le réexporter), pour les **types de champ** (`WilayaDTO.code` est un **nombre**, pas une chaîne, même s'il s'écrit « 16 »), et pour les **chaînes de format** — `formatDZD` rend **zéro décimale** et des espaces **insécables** que Testing Library normalise d'un seul côté : un attendu littéral échoue sur un écran parfaitement correct. **Dériver l'attendu du formateur partagé.**
  ⚠ **Recopier une référence, c'est parfois recopier la règle qu'on prétend réfuter** : deux fixtures d'acompte valaient **pile 30 %** du total — dont celles de la maquette — et ne prouvaient donc rien contre un `Math.round(total * 0.3)` côté navigateur.
- **Vérifier la provenance de l'arbre avant d'y toucher.** L'arbre de travail a divergé deux fois pendant la campagne — du code non attribué est apparu entre deux tours, dont un lot entier sur la rotation des jetons. `diff` contre le zip livré, `git apply --check` avant toute extraction.
  ⛔ *(D303, 23/09/2026 : la phrase sur le zip décrit l'ère des archives. **Sur le chemin de l'argent**, la forme en
  vigueur est celle de la décision du relecteur (chat) — SHA de départ rapporté, `git diff` depuis lui limité aux
  fichiers du cadrage, aucun fichier non suivi hors `a-verser/` : « À NE PAS faire », point E3. Ailleurs, aucune
  décision : le contrôle de fin de lot de `CLAUDE.md` s'applique. Annotée, pas barrée.)*
- **Suite e2e (`e2e/`, Playwright) : à la demande, PAS une septième porte.** À lancer avant tout lot touchant **auth, concurrence ou argent**, et avant chaque livraison finale. Elle tourne contre les serveurs de **développement** : `StrictMode` ne double le montage que là, et c'est ce double montage qui révèle la classe de défauts pour laquelle elle existe. ⛔ *(D325, 05/10/2026 : **la spec e2e du rang 32 est HORS de la suite** —
  `fetch failed` ← `ECONNRESET` (D265) l'a frappée **deux passes complètes sur deux**, avant toute ligne du lot ; elle est versée dans
  `docs/preuves/D325/navigateur/` et se rejoue par la configuration de ce dossier (décision de la session sur le précédent de D322, ~~**à ratifier par Ko**~~ ⛔ *(D326, 05/10/2026 : **RATIFIÉE par Ko** — « PARTIE B : les six décisions sont ratifiées telles quelles »)* ;
  `ZWADJ_BACKLOG.md`, « Reports de la PARTIE B du rang 32 »). La suite livrée reste fragile sur `r25-lien-connexion` (route non préchauffée, mesuré).)* ⛔ *(D343, 07/11/2026 : **D265 EST NOMMÉ PAR LA MESURE ET RÉPARÉ** dans `e2e/fixtures/harness.ts` (invariant « LES APPELS DE PRÉPARATION DE L'E2E… » plus haut) ; la suite a maintenant **78 tests** (la garde `d265-socket-perimee` en ajoute 2) ; deux passes complètes consécutives vertes, sur secteur ; « fragile sur `r25-lien-connexion` » ci-dessus reste une **autre classe** (une route non préchauffée, `toHaveURL` à 7 000 ms, D127) que D343 ne traite pas. La spec du rang 32 et celle du lien du calendrier, sorties de la suite à cause de D265, **peuvent revenir** : un déplacement chacune, à ordonner par Ko (backlog). Annoté, pas réécrit.)*
- ⛔ **UN EXTRACTEUR SE VÉRIFIE CONTRE LA SORTIE BRUTE AVANT DE SERVIR À COMPTER (D275).**
  **Trois faux positifs dans une seule session**, tous sur l'outillage jetable d'une
  certification, aucun sur le code mesuré : `grep "Test Files"` ne voyait **rien** parce
  que les résumés Vitest portent des **codes ANSI** ; un compteur de `FAIL` rendait 1 sur
  une suite à 434/434 parce que le mot est dans le **NOM** d'un test qui passe (« la ligne
  passe FAILED ») ; un chronomètre rendait **1 788 796 851 s**, un horodatage epoch, sa
  variable de départ perdue au passage en arrière-plan. ⛔ **AUCUN N'A LEVÉ — TOUS ONT
  RÉPONDU**, et leur réponse avait la forme exacte d'une mesure : zéro ligne se lit comme
  « rien à signaler », un `1` comme un échec, un grand nombre comme une durée.
  ⚠ **C'est un MOTIF, pas un incident** : c'est la règle du rang 6 (« un instrument se
  calibre sur un cas dont la réponse est déjà connue ») appliquée aux extracteurs qu'on
  écrit en passant — précisément ceux qu'on ne songe pas à calibrer parce qu'ils ne sont
  « que » du `grep`. ⇒ **Avant de compter sur une sortie : l'ouvrir, la lire, et vérifier
  que le motif trouve ce qu'on sait y être.** Un extracteur qui rend zéro se confronte à
  la sortie brute avant d'être cru — et un compte lu par sous-chaîne se confronte au
  **contexte** de ses occurrences, jamais à leur seul nombre.
- ⛔ **CE QUI VAUT DÉCISION S'ÉCRIT DANS UN FICHIER D'AUTORITÉ, JAMAIS DANS UN MESSAGE DE
  COMMIT (D276).** Une fusion, une levée de consigne, un changement d'ordre des lots, la
  suppression d'une branche : **un message de commit n'est lu par personne à la
  reprise.** La reprise se fait par `ZWADJ_CONTINUITE.md` **seul** — c'est la définition
  de « un lot par session », et c'est ce qui la rend mesurable.
  ⚠ **TROISIÈME FOIS EN TROIS SESSIONS, SOUS UNE FORME DIFFÉRENTE À CHAQUE FOIS** :
  « un lot par session » a vécu plusieurs sessions dans un message de chat sans jamais
  atterrir dans un fichier (02/09) ; le bloc de provenance affirmait « aucune branche ne
  porte de lot en attente » pendant que quatre lots vivaient sur une branche (D270,
  04/09) ; puis **cinq mentions « non fusionnée » ont survécu à la fusion qui les
  démentait**, la levée du verrou n'existant, elle, que dans le message de cette fusion
  (D276, 07/09). ⛔ **Cette fois le motif touchait LE VERROU QUI AUTORISE LE CHEMIN DE
  L'ARGENT** : une session à froid aurait lu « aucun lot de produit ne s'ouvre » alors
  que S11-b était ouvert.
  ⇒ **Corollaire exécutoire** : après tout `git` qui change l'état d'un lot — fusion,
  bascule de branche, suppression, poussée — **le geste suivant est de l'écrire dans
  `ZWADJ_CONTINUITE.md`, AVANT de fermer la session**, jamais « au prochain lot ». C'est
  le corollaire de fin de session de `CLAUDE.md` étendu au seul endroit qui y échappait :
  le message de commit ressemble à un fichier, il est versionné comme un fichier, **et
  personne ne le lit à la reprise.**
  ⚠ **Symétrique, et c'est ce qui rend la règle vérifiable** : quand un fichier
  d'autorité et `git` se contredisent, **c'est `git` qui fait foi sur l'ÉTAT**, et le
  fichier se corrige — jamais l'inverse. Une affirmation ainsi invalidée se **BARRE avec
  son motif**, elle ne s'efface pas : supprimée, elle se réécrit de bonne foi plus tard
  par quelqu'un qui ignore qu'elle a déjà été fausse.
  ⛔ **ET LA RÉCIPROQUE, QUI FERME LA BOUCLE (ajout de Ko, 07/09/2026) : UN LOT
  DOCUMENTAIRE SE COMMITE AVANT LA FIN DE SESSION, AU MÊME TITRE QU'UN LOT DE CODE.**
  Sans elle, on obtient le cas inverse et exactement symétrique — **la décision écrite
  dans le fichier, et le fichier jamais commité** : un arbre sale que la session suivante
  trouve sans pouvoir dire s'il est un travail fini, un brouillon, ou un accident.
  ⚠ Un lot dont l'objet est « ce qui ne se pose pas dans un fichier disparaît » ne peut
  pas s'arrêter sur un arbre non commité — et **aucun lot ne le peut**. « Ce n'est que de
  la doc » est très exactement l'argument qui a laissé la levée du verrou dans un message
  de commit.
  ⛔ **ET L'EXTENSION QUE LA QUATRIÈME FOIS A EXIGÉE (D277, 08/09/2026) : ÉCRIRE LA
  DÉCISION DANS UN FICHIER D'AUTORITÉ NE SUFFIT PAS — IL FAUT LA PORTER PARTOUT OÙ UN
  AUTRE FICHIER D'AUTORITÉ LA CONTREDIT.** La levée du verrou du chemin de l'argent était
  écrite au bon endroit, datée et motivée, dès D276 : **la règle ci-dessus était respectée
  à la lettre.** `ZWADJ_BACKLOG.md` — autorité n°3 — déclarait pourtant toujours S11-b
  bloqué, dans une entrée **ouverte**, donc lue comme courante.
  ⇒ **Le geste suivant l'écriture est une RECHERCHE, et elle est mécanique** : chercher
  dans les autres fichiers d'autorité les mots de l'affirmation qu'on vient d'invalider,
  **compter les occurrences**, les traiter TOUTES, et les barrer avec leur motif.
  ⛔ **ET LA RECHERCHE PORTE SUR LES DEUX SENS — ÉCRIT LE 11/09/2026 (D287), PARCE QUE TROIS
  PASSES D277 ONT MANQUÉ LE SECOND.** Une passe qui cherche ce que son lot **INVALIDE** ne
  trouve que les affirmations devenues FAUSSES. Elle est **aveugle aux PERMISSIONS périmées** :
  une phrase qui autorisait à bon droit hier n'a rien à contredire aujourd'hui — elle ne
  s'oppose à aucun mot du lot, donc aucune recherche par contradiction ne la ramène.
  ⇒ **Une passe D277 cherche aussi ce que le lot REND PERMIS** : toute phrase qui dit qu'un
  lot, un rang ou un code peut s'ouvrir, et dont la CONDITION vient de changer.
  ⛔ **ET C'EST LE SENS QUI NE SE RATTRAPE PAS.** Une phrase périmée qui **interdit** coûte du
  temps et un recoupement ; une qui **autorise** fait ouvrir un lot de code sous une règle
  violée, et celui-là est déjà parti quand on s'en aperçoit.
  ⚠ **MOTIF MESURÉ, ET IL EST ACCABLANT** : le défaut a été **documenté au rang 9**
  (D284, « une entrée close peut porter une phrase courante ») et **reproduit au rang 10,
  douze lignes plus bas**, par une passe D277 qui **avait été faite** et qui était juste —
  elle cherchait ce que son lot invalidait. La permission périmée est restée douze lignes
  sous sa propre leçon, et c'est une reprise à froid qui l'a trouvée.
  ⚠ **Une occurrence déjà bien encadrée ne dispense pas des autres** : sur les deux
  occurrences trouvées, l'une vivait dans une entrée `[x]` marquée « ne pas lire comme
  l'état courant » et l'autre non. **Une passe partielle se lit exactement comme une passe
  faite** — c'est l'audit tronqué de D200, appliqué à la documentation.
- ⚠ **UN COMPTE DE VIOLATIONS N'EST PAS UN COMPTE DE PROBLÈMES.** La première référence d'accessibilité annonçait **70 violations** ; c'étaient **19 problèmes**, dont deux pesaient 54 nœuds. Un outil qui compte par nœud DOM surestime toujours. Regrouper par cause **avant** de prioriser — et geler par **catégorie**, pas par nœud : 96 % des signatures initiales contenaient un `:nth-child()` ou un `[href$=…]`, donc churnaient sur un changement de graine ou l'insertion d'un champ. Un gel qu'on régénère sans le lire ne gèle rien.
- ⚠ **UN ÉCHEC QUI SE DÉPLACE EST PIRE QU'UN ÉCHEC STABLE (D127).** Next et Vite compilent une route à la première demande : le test qui paie la compilation dépend de l'ordre d'attribution aux workers. Un tel échec finit relancé sans être lu. On paie le coût **hors de toute mesure** (projet `warmup`) plutôt que de monter les délais d'attente. ⚠ Un délai qu'on augmente à chaque échec finit par ne plus rien mesurer.
- **Ce qu'une porte verte ne regarde pas** : qu'un composant soit **monté** quelque part (leçon R1 — deux écrans livrés et inatteignables, six portes vertes), ce qui se passe dans un vrai navigateur, et ce qu'une migration fait sur une base **non vide** (D123). ⚠ **Ni la clause `WHERE` d'une réutilisation d'endpoint** (D146 — le calendrier pro rendait 404 pour toute salle non publiée, toutes portes vertes), **ni un identifiant qui « ressemble »** (D149 — id utilisateur passé dans un champ qui référence un profil pro).
- ⚠ **UN REMPLACEMENT DE TEXTE SANS ASSERTION EST UN REMPLACEMENT FANTÔME.** Trois fois dans une même tranche, un motif écrit en `\n` n'a rien remplacé dans un fichier en **CRLF** — et le script annonçait « fait ». Un branchement entier est resté non câblé, typecheck vert. **Tout script d'édition vérifie son nombre d'occurrences AVANT de remplacer, et le marqueur attendu APRÈS.** L'audit du zip est le dernier filet : il a attrapé celui-là.
  ⛔ **AMENDÉ LE 12/09/2026 (D289) — CES DEUX CONTRÔLES SONT NÉCESSAIRES ET NON SUFFISANTS,
  ET LA PHRASE CI-DESSUS LES DÉCLARAIT SUFFISANTS.** Ils vérifient l'**ÉCRITURE** : que le
  motif existait, que le remplacement a eu lieu, que le marqueur est là. **Aucun ne regarde
  l'ENTRÉE** — c'est-à-dire si le texte qu'on s'apprête à écrire est celui qu'on croit.
  ⚠ **MESURÉ, PAS CRAINT (D288)** : un utilitaire a rapporté « 1 remplacement · 0 LF nu ·
  marqueur présent » — **les trois vrais**, et le fichier était faux. Le texte avait été passé
  à un `python3 -c` entre **guillemets doubles** : bash a pris les jetons entre accents graves
  pour des substitutions de commandes, et `AGENTS.md` a reçu « local et  sur le MÊME SHA ».
  **La corruption était en amont de tout contrôle.**
  ⛔ **ET ELLE NE S'EST PAS CONTENTÉE DE MANGER : ELLE A EXÉCUTÉ**, dont un `git fetch` — une
  opération réseau non voulue. Ici tout était en lecture seule ; **c'est la chance, pas la
  conception.** Un texte d'autorité qui traverse un interpréteur est du code qu'on lui donne.
  ⇒ **RÈGLE, ET ELLE EST DE FORME, DONC VÉRIFIABLE : aucun texte destiné à un fichier
  d'autorité ne transite par une couche qui l'interpole.** Heredoc à délimiteur **entre quotes
  simples**, fichier, ou l'outil d'écriture. Jamais `-c`, jamais une chaîne à guillemets
  doubles, jamais un argument de ligne de commande.
  ⇒ **ET LE CONTRÔLE SE DÉPLACE : ON RELIT CE QU'ON A ÉCRIT DANS LE FICHIER, JAMAIS LE COMPTE
  RENDU DE L'OUTIL.** Le compte rendu décrit ce que l'outil a fait ; seul le fichier dit ce
  qu'il contient. Relire veut dire **chercher les jetons attendus**, pas constater qu'une
  écriture a eu lieu.
  ⛔ **POURQUOI « SUFFISANT » EST PIRE QU'« ABSENT », ET C'EST LE MOTIF DE L'AMENDEMENT** : un
  contrôle déclaré suffisant **fait arrêter de chercher**. C'est la famille de « une garde qui
  ne mord pas n'est pas une garde », appliquée à l'outillage d'édition — et c'est pour cela que
  cette phrase s'AMENDE au lieu de se compléter par un ajout en dessous.
  ⚠ **LA CLASSE AVAIT DÉJÀ FRAPPÉ UN FICHIER DE CODE, ET PERSONNE NE L'AVAIT VUE.** Balayé le
  12/09/2026 sur **457 fichiers source** : **une** occurrence, `apps/pro/vite.config.ts:24` —
  « mode par défaut = 46 à 52 délais dépassés,  = 4. », un jeton mangé entre la virgule et le
  « = 4 », **double espace pour seule trace**. Introduite par le commit `1f85aa6` (D270,
  30/08/2026), elle a survécu **treize jours et une certification complète** : un commentaire
  ne casse ni `tsc` ni `lint` ni un test. **Aucune porte ne voit cette classe de défaut.**
  ✅ **RÉPARÉE — ÉCRIT ICI LE 16/09/2026 (D294), ET LE MOTIF EST LA PLACE DE CETTE PHRASE.** Le
  commentaire porte « …délais dépassés, **cette borne** = 4. » depuis le commit `251e82b`
  (rang 13, D290), lot **certifié** par la marque du rang 15 (D293). ⛔ **Ce n'est PAS un cas
  D276** : la réparation était bien écrite dans un fichier d'autorité — section D290 et entrée du
  rang 13 de `ZWADJ_CONTINUITE.md`. **Elle n'avait simplement pas traversé jusqu'ici**, et
  `AGENTS.md` est **le seul fichier chargé à chaque session** : lu seul, il laissait croire le
  jeton encore mangé, et un lot aurait pu « réparer » ce qui l'était déjà. **C'est D277, sur le
  fichier où une omission coûte le plus cher.**
  ⚠ **Vérifié, calibré sur le cas connu avant de conclure** (16/09/2026) : « cette borne » présent,
  **0** double espace dans ce fichier ; et un balayage indépendant des fichiers source suivis ne
  trouve **aucune** corruption réelle — les candidats sont tous de l'alignement légitime (tables de
  contraste, listes d'exemples).
  ⛔ **ET CE BALAYAGE NE SE SOUSTRAIT PAS À CELUI DE 2026-09-12 : SES CHIFFRES NE SONT PAS
  COMPARABLES, ET C'EST LA LEÇON, PAS LE CHIFFRE.** Il compte un **autre ensemble de fichiers**
  (extensions retenues) et applique une **autre expression**. **Deux passes qui se soustraient
  comptent la même chose, ou elles ne se soustraient pas** (D290) — celle-ci confirme donc *la
  classe est propre*, elle ne corrige ni ne confirme le « 457 / 9 / 1 » ci-dessus. ⚠ Écrire
  « le balayage rend maintenant X au lieu de 9 » aurait été la faute que D290 a payée en rendant
  **−236** : changer la DÉFINITION de ce qu'on compte entre deux passes qui se comparent.
  ⛔ **ET UN EXTRACTEUR QUI LIT LIGNE À LIGNE EST AVEUGLE À CE QUI ENJAMBE UN RETOUR À LA
  LIGNE — MESURÉ DANS CE LOT MÊME, CONTRE MOI.** Le backlog signale une coquille `[DOC][P3]`
  dans `ZWADJ_CONTINUITE.md` : « l'écart est écrit ici plutôt que **tu** », déclarée « phrase
  tronquée ». Cherchée par `grep` puis par `git log -S`, la chaîne **ne ressortait nulle part**,
  et j'en ai conclu ici même qu'elle n'avait jamais existé. **Faux deux fois.**
  1. Elle **existe** : la phrase enjambe un retour à la ligne (« plutôt que » / « tu. »), que
     ni `grep` ni `git log -S` ne franchissent. **Il a fallu aplatir les blancs pour la voir.**
     ⇒ **Tout balayage d'un fichier d'autorité se fait sur le texte APLATI**, jamais sur ses
     lignes : ces fichiers sont enveloppés à ~95 colonnes, donc **toute expression de plus de
     quelques mots y est coupée au moins une fois.**
  2. Et ce **n'est pas une coquille** : `tu` est le participe passé de **taire**, accordé au
     masculin « l'écart » ; la même tournure porte « tu**e** » ailleurs, accordée à « la
     contradiction ». Les deux sont justes. **Le signalement est une mésaudition, pas un
     défaut**, et il dort dans une entrée ouverte depuis le 11/09.
  ⇒ **LA LEÇON EST LA MÊME DANS LES DEUX SENS, ET C'EST POUR ÇA QU'ELLE EST ICI** : un rapport
  de corruption **non confronté au fichier** vaut une affirmation non mesurée — que le rapport
  vienne d'un outil, d'un lecteur, ou de moi trois paragraphes plus haut.
- ⛔ **AUCUNE MESURE QUI ENTRE DANS UNE DÉCISION NE SE PREND SUR BATTERIE (D290, 12/09/2026).**
  Pas seulement les certifications : **les portes se lancent aussi hors certification**, et une
  durée relevée débranchée ne renseigne pas sur le code.
  ⛔ **MOTIF CHIFFRÉ, MESURÉ SUR LE MÊME ARBRE ET LA MÊME SUITE (D283)** : `test:int` rend
  **475 s** sur batterie contre **279 s** sur secteur (**− 41 %**), et `lancer-campagnes --tout`
  **5 454 s** contre **2 011 s** (**− 63 %**). Le mécanisme est celui de D286 : la charge est
  **bridée** — **3,7 s de CPU là où douze cœurs en offrent 36**, `PERF` 70 → 147 % une fois le
  bridage retiré. ⚠ **Un budget de test de 5 000 ms n'y survit pas**, et c'est ainsi qu'une
  durée devient un **verdict**.
  ⚠ **CE N'EST PAS « INVALIDE », C'EST « NON CERTIFIANT »** : un relevé pris sur batterie se
  **déclare comme tel** et n'entre dans aucune comparaison. ~~⛔ Et **`SECTEUR` ne suffit pas à lui
  seul** : sur Windows un mode bridé survit au rebranchement tant que la charge est basse —
  **c'est `% Processor Performance` qui tranche** (> 100 = turbo, donc non bridé). Mesuré le
  12/09 : 20,0-20,3 s à `PERF` 73-77 % contre 16,4-18,7 s à `PERF` 103-122 %, **sur secteur les
  deux fois**, même suite, une heure d'intervalle — soit **20 % de durée** pour le seul régime.~~
  ⛔ **BARRÉ LE 13/09/2026 (D291) — UNE HYPOTHÈSE ÉCRITE AU STATUT DE MESURE, ET TROIS CHIFFRES QUE
  LES JOURNAUX NE PORTENT PAS.** Confronté aux pièces brutes, versées dans `docs/preuves/D290/` :
  1. **« `PERF` 73-77 % » est introuvable.** Pendant les passes journalisées ce jour-là,
     l'échantillonneur relève `PERF` **au-dessus de 100 sur 29 lignes sur 36** (lignes où tournent
     les workers, `node` ≥ 13), minimum **80,4** — et **13 sur 15** sur les deux passes de la
     comparaison elle-même. **Aucune des 51 lignes** des trois journaux n'est entre 73 et 77.
  2. **« une heure d'intervalle » est d'au moins 2 h 36** — les durées comparées sont déjà dans le
     commit `fc7c02e` de 18:57:17, la première des cinq passes démarre vers 21:33:34 — et
     **d'environ 5 h 15** d'après les deux journaux de la comparaison (16:15:48 → 16:18:01).
  3. **Les `PERF` 103-122 % sont UNE lecture chacun**, prise avant la passe et, pour les passes
     2 à 5, **au plus 3,7 s après la fin de la précédente** (horodatages des journaux moins le mur
     mesuré). ⚠ Qu'elle mesure la retombée de la charge d'avant plutôt qu'un régime est une
     **inférence**, pas une mesure : mise à l'épreuve par le relevé de D291, **5 cycles sur 6,
     NON établie** — elle reste une inférence.
  ⇒ **LA CAUSE DES ~20 % DE DURÉE À RÉGIME CONSTANT RESTE INEXPLIQUÉE.** Sur les cinq passes, la
  durée suit l'**ordre** des passes (ρ = −1,0), pas `PERF` (ρ = −0,3, et +0,4 sans la passe
  froide) : cinq points n'établissent rien. ⚠ **Le relevé de D291 a nommé UN terme — la POSITION :
  une passe enchaînée est plus rapide qu'une passe après repos, 6 cycles sur 6, de 0,7 à 7,2 %** —
  et **ne reproduit pas** l'écart de ~20 % (12 durées de 16,37 à 17,95 s). Détail et pièces :
  `ZWADJ_CONTINUITE.md`, section D291 ; `docs/preuves/D291/releve/`.
  ⚠ **« Un mode bridé survit au rebranchement » n'a aucune mesure au dépôt** : D283 écrivait
  « **peut** survivre », sans relevé — le modal est tombé en recopiant, et c'est la même classe.
  ⛔ **ET AUCUN SEUIL `PERF` N'ENTRE DANS UN CRITÈRE.** Au repos cette machine est sous 100 — la
  certification de D288 ouvre à **74,8** puis **73,8** — et ne passe en turbo que sous charge
  (146,8 sous la calibration, 141 pendant la fenêtre de D288). « > 100 avant la mesure » serait
  insatisfiable, et la certification de référence y échouerait. **`PERF` se lit PENDANT la
  mesure, par l'échantillonneur** ; « > 100 sous charge ⇒ non bridé » est démontré (D286), la
  réciproque ne l'est pas.
  ⛔ **R-9 — RÈGLE GÉNÉRALE (décision du relecteur déléguée par Ko, note du 04/11/2026 — D340) : « Une session qui trouve le poste sur batterie au moment des portes de clôture ne les lance pas : elle s'arrête et le dit. »** *Motif (le relecteur, mot pour mot)* : « la note du 02/11/2026 le disait pour D339 ; le 03/11, les portes ont été lancées sur batterie et n'ont rien décidé. » ⇒ Ce que cela ajoute au bloc ci-dessus : D290 écrit qu'une mesure prise sur batterie « se déclare comme telle » ; pour les **portes de CLÔTURE d'un lot**, elle **ne se lance pas**. *Mesuré, D340* : les six portes de la passe du 03/11 sur batterie ont duré 139 s, 89 s, 532 s, 179 s, 956 s et 840 s et deux sont sorties rouges ; les mêmes commandes, sur le même code, sur secteur, 26 s, 14 s, 106 s, 41 s, 437 s et 236 s, toutes à 0 — la **cause** de l'écart n'est pas établie (D291). ⚠ *Dérivé par la session — à confirmer* : le pilote versé `docs/preuves/D340/portes/passe-secteur.sh` applique la règle lui-même (il refuse sur batterie, code 3, **avant la première porte**, et refuse aussi si le démon Docker ou la base ne répondent pas, si un port d'e2e est occupé ou si l'arbre n'est pas propre). Pièces : `docs/preuves/D340/portes/arret-portes.md`, `docs/preuves/D340/portes/regle-passe-secteur.md`.
- ⛔ **UN COMPTEUR REND AUSSI CE QU'IL A PARCOURU, ET L'ATTENDU S'ÉCRIT À CÔTÉ DU MESURÉ
  (D290, 12/09/2026).** Un « 0 » sur **zéro élément parcouru** n'est pas une mesure : c'est un
  silence qui a la forme d'un résultat. ⚠ **Mesuré, pas craint** : une vérification a rendu
  « 0 signature restante » sur un fichier lu en mode texte — CRLF traduit en LF, découpage sur
  le séparateur CRLF, **une seule ligne**, la boucle n'a rien parcouru. **Le zéro était exact et
  vide.** ⇒ **Tout compteur imprime, à côté de son total, le NOMBRE D'ÉLÉMENTS QU'IL A
  EXAMINÉS** — lignes parcourues, fichiers ouverts, occurrences vues. Un compteur qui ne dit
  pas sur quoi il a compté ne se confronte à rien.
  ⛔ **ET LA SECONDE MOITIÉ EST CELLE QUI ATTRAPE RÉELLEMENT : L'ATTENDU S'ÉCRIT À CÔTÉ DU
  MESURÉ, DANS LA MÊME LIGNE DE SORTIE.** `(attendu 0)` imprimé à droite d'un `17` a suffi ;
  sans lui, 17 doubles espaces « résiduels » — en réalité l'indentation du fichier — se lisaient
  comme un relevé plausible.
  ⚠ **MOTIF MESURÉ : TROIS OCCURRENCES DANS UN SEUL LOT, AUCUNE N'A LEVÉ, TOUTES ONT RÉPONDU.**
  Un extracteur a rendu **−236** et n'a **pas** levé ; il n'a été vu **que parce que le signe
  était absurde**. ⛔ **Avec un chiffre plausible il ne l'aurait pas été**, et « 309 corruptions
  possibles » serait entré dans un fichier d'autorité. ⇒ **La cause n'est pas le chiffre en dur
  seul : c'est d'avoir changé la DÉFINITION de ce qu'on compte entre deux passes qui se
  comparent** — ici le corps du commentaire dans la première, la ligne brute dans la seconde.
  **Deux passes qui se soustraient comptent la même chose, ou elles ne se soustraient pas.**
  ⚠ C'est la règle du rang 6 (« un instrument se calibre sur un cas dont la réponse est déjà
  connue ») et D275 (« un extracteur se vérifie contre la sortie brute avant de servir à
  compter ») portées à l'étage au-dessus : **ce qui précède le comptage, c'est de savoir ce
  qu'on compte.**
  ⛔ **ET UN COMPTEUR QUI CROISE DEUX ENTRÉES REND SON DÉTAIL SUR LES DEUX (D295, 20/09/2026).**
  La règle ci-dessus couvre le corpus **PARCOURU** ; elle est **AVEUGLE À L'AUTRE ENTRÉE**. Un
  balayage de M motifs sur N fichiers peut parcourir tous ses fichiers, imprimer un total
  d'apparence saine, et **ne rien voir sur six motifs de seize** — mesuré : **302** d'apparence
  saine contre **342** réels, les motifs étant comparés au texte **BRUT** (« serre a 5 s » ne
  trouvait pas « serré à 5 s », « testTimeout de » ne trouvait pas « `testTimeout` de »).
  ⇒ **Le total s'accompagne de sa VENTILATION PAR MOTIF, et les motifs à zéro s'impriment sous un
  intitulé qui les nomme.** Un motif à zéro est une **hypothèse à vérifier**, jamais une absence
  constatée.
  ⚠ **Le taux est ce qui range ceci comme une règle et non comme un report** : deux sessions de
  suite, et **les deux fois ce qui a attrapé est le DÉTAIL imprimé à côté du total** — jamais une
  relecture.
  ⚠ ~~**ET ELLE N'A RIEN ATTRAPÉ LE JOUR OÙ ELLE A ÉTÉ ÉCRITE.**~~ ⛔ **BARRÉ LE 21/09/2026 (D298, consigne
  de Ko du 20/09) — VRAI DE LA PASSE ANTICIPÉE, FAUX DU RELECTEUR DU MÊME LOT.** Appliquée par
  anticipation au lot qui l'écrit : 7 motifs, 1 070 984 caractères, **0 motif à zéro**. **C'est écrit
  exprès** — une règle présentée avec ses seuls succès cesse d'être vérifiée. Son coût est de **trois
  lignes de sortie**. ⛔ **Mais dans la même session, le relecteur a rendu 213 occurrences pour le jeton
  dégénéré « y »** — fragment laissé par un découpage sur un retour de ligne — que le total « 11 jetons,
  0 manquant » aurait noyées : **c'est la ventilation qui l'a montré** (section D295, faute n°3). La
  section D295 portait les deux affirmations à 42 lignes d'écart (relevé à `030da95`), sans les
  confronter.
  ⇒ **LA RÈGLE SE LIT DANS LES DEUX SENS** : un motif à zéro est une hypothèse à vérifier — **un motif
  au compte invraisemblablement haut AUSSI**. Le premier ne voit rien ; le second **compte tout et ne
  mesure rien**, et c'est le cas qui a mordu. ⚠ **Récidive mesurée le jour même du report** : le
  premier motif de « budget par test » de D296 rendait 24 occurrences, **toutes** des appels de
  fonction (section D296, faute n°3).
  ⛔ **ET LA RÈGLE D'INTERPOLATION DE D289 VAUT AUSSI POUR LES MOTIFS DE RECHERCHE — deux
  commandes cassées par un accent grave non échappé dans le lot qui traite cette classe**, dont
  l'une cherchait les traces de la corruption par accents graves, et l'autre écrivait la section
  de décision. ⚠ **La couche qui interpole peut être celle de l'outil lui-même** : un heredoc à
  délimiteur quoté a été cassé par l'enveloppe `bash -c`. ⇒ Des trois formes que D289 autorise,
  **celle qui ne dépend d'aucune enveloppe est le FICHIER** : le texte s'écrit dans un fichier,
  un script le LIT, et rien ne traverse un interpréteur.
- ⛔ **UNE HYPOTHÈSE FORMULÉE DANS LE FIL NE S'ÉCRIT PAS AU STATUT DE MESURE — MÊME QUAND C'EST KO
  QUI LA FORMULE (règle de Ko, D291, 13/09/2026).**
  ⛔ **CE QUI S'EST PASSÉ, EN UN TOUR** : la session de D290 a rapporté une observation sur les
  `PERF` ; d'après le récit de Ko, Ko l'a reformulée dans le fil en « le bruit a une cause
  nommable » ; et la session l'a écrite **comme mesurée**, dans `ZWADJ_CONTINUITE.md` **et dans ce
  fichier**, le seul chargé à chaque session. Trois chiffres cités à l'appui ne se retrouvent pas
  dans les journaux (bloc D290 ci-dessus, barré).
  ⚠ **CE N'EST PAS UN CHIFFRE ERRONÉ, C'EST UN STATUT ERRONÉ — et c'est pire.** Un chiffre faux se
  corrige quand on le recoupe ; « mesuré, pas supposé » en tête d'une inférence **fait arrêter de
  recouper**. C'est la garde qui ne mord pas, appliquée à la documentation.
  ⇒ **FORME VÉRIFIABLE — dérivée par la session, avec la règle des preuves ci-dessous** : une
  affirmation écrite comme MESURÉE nomme la pièce brute qui la porte, versée au dépôt ; sans pièce,
  elle s'écrit **inférence** ou **hypothèse**, en toutes lettres. ⚠ **Et on confronte aux
  JOURNAUX, jamais au texte qui les résume** : c'est la confrontation qu'aucune session n'avait
  faite avant la reprise du 12/09/2026.
- ⛔ **LES PREUVES BRUTES QU'UNE DÉCISION CITE ENTRENT AU DÉPÔT (décision de forme de Ko, D291,
  13/09/2026).** Une décision dont personne ne peut relire la preuve n'est pas vérifiable.
  `.neutralisation-journaux/` est **ignoré par git** : les pièces qui fondaient D290 étaient hors
  dépôt, pas seulement ses outils — et c'est en les relisant qu'une reprise à froid a trouvé trois
  chiffres qu'elles ne portent pas.
  ⇒ **OÙ** : `docs/preuves/<Dnnn>/`, un dossier par décision. **COMMENT** : copie OCTET POUR
  OCTET, vérifiée par empreinte. `.gitattributes` y coupe toute conversion de fin de ligne —
  `core.autocrlf=true` sur ce poste aurait réécrit les preuves de D290 à l'ajout (journaux en LF
  pur, CSV en CRLF : mesuré). **QUOI** : les journaux cités **et** la procédure qui les a
  produits, **archivée comme preuve, jamais promue en instrument** — elle emporterait ses défauts
  de mesure. **AVANT LE COMMIT** : un audit de secrets non tronqué, qui rend ce qu'il a parcouru
  (D200).
  ⛔ **L'AUDIT QUI FAIT FOI DEPUIS LE 21/09/2026 (D298) : `neutralisation/audit-secrets.py`**, et sa
  sortie se verse par `--sortie <chemin>` — **scellée**, donc exclue des audits suivants. ⚠ **Jamais
  par redirection** : PowerShell 5.1 réencode en UTF-16 et le sceau ne couvre plus les octets.
  ⛔ **L'outil de D293 (`docs/preuves/D293/outils/audit-secrets.py`) est une PIÈCE : il ne se rejoue
  plus.** Il réaudite toute sortie versée hors de son dossier et la recompte comme des alertes —
  83 → 185 → 244, puis **433** sur l'arbre du 21/09/2026, pour zéro fuite nouvelle. Le nouvel
  instrument exclut ces sorties **par l'identité de leurs octets** (empreinte épinglée, ou sceau
  vérifié), **jamais par leur nom**, et imprime chaque exclusion avec ce qu'elle aurait rendu.
  ⚠ **Il n'atteint pas « attendu 0 »** : 92 alertes à la clôture de D298, **aucune n'est de l'écho ni
  une fuite** — titres de tests recités par les journaux versés, outils qui nomment ce qu'ils cherchent
  (backlog, `[INFRA][P2]` de D298).
  ⛔ **ET « ATTENDU 0 » VISAIT LA MAUVAISE QUANTITÉ — ARBITRAGE DE KO DU 21/09/2026 (D299).** **L'audit
  ne garantit pas l'absence de MOTS sensibles** — un titre de test qui nomme une variable est légitime —
  **mais l'absence de VALEURS.** ⛔ **Pas de liste blanche** : ce serait un audit tronqué.
  ⇒ **RÈGLE : TOUTE ALERTE ABSENTE DE LA SORTIE SCELLÉE PRÉCÉDENTE SE TRIE AU CONTEXTE AVANT LE
  COMMIT.** Rien n'est caché, le coût reste borné au nouveau. Procédure :
  `docs/preuves/D299/outils/alertes-nouvelles.py <précédente> <nouvelle>` — elle renvoie aux lignes de la
  sortie scellée et **ne recopie aucun contexte**, sans quoi sa propre sortie serait un écho non scellé.
  ⇒ **CE QUI FAIT FOI SUR L'ABSENCE DE VALEURS, C'EST LE CONTRÔLE DÉDIÉ « 0 valeur réelle sur N
  fichiers »** (Ko) : `docs/preuves/D299/outils/aucune-valeur-reelle.py <journal>… -- <cibles>…`, calibré
  sur ses deux bras, attendu **0 porteur**. ⚠ Il cherche les valeurs d'un JOURNAL qu'on lui nomme : sans
  journal à valeurs réelles dans la session, il n'y a rien à chercher, et il le dit.
  ⚠ **Les journaux de travail restent où ils sont** : ce qui entre au dépôt est la COPIE de ceux
  qu'une décision cite, jamais `.neutralisation-journaux/` lui-même.
  ⚠ **PORTÉE AU 13/09/2026 : D290 et D291.** Les pièces encore sur disque d'autres décisions
  (rangs 6, 11 et 12) ne sont **pas** versées : aucune décision ne cite un journal par son
  chemin — mesuré, zéro —, donc leur rattachement serait une **inférence**, précisément ce que la
  règle ci-dessus interdit d'écrire comme un fait. Inventaire et report : `ZWADJ_BACKLOG.md`,
  reports de D291.
  ⚠ **(D293, 14/09/2026) Portée ÉTENDUE aux 26 journaux de campagne attribués à D288 (rang 12)** :
  versés dans `docs/preuves/D288/campagnes/` sur arbitrage de Ko, leur rattachement **confronté au
  texte de D288 et concordant** — et écrit comme ce qu'il reste : une **inférence confrontée**, pas
  une preuve d'origine. **Les autres pièces des rangs 6, 11 et 12 restent non versées.**
  ⛔ **ET UN INSTRUMENT ET LA PIÈCE QU'IL A PRODUITE SE CORRIGENT ENSEMBLE OU PAS DU TOUT
  (précédent ratifié par Ko le 20/09/2026 — D295).** Corriger le script sans corriger la sortie
  qu'il a produite donne une **archive qui ne reproduit plus la sienne**, et une archive ne vaut
  que parce qu'on peut la **rejouer**. Entre « un chiffre faux, expliqué à côté » et « une archive
  qui ment sur elle-même », **le premier reste confrontable**.
  ⇒ Le chiffre se rectifie **là où il engage une AUTORITÉ** ; la rectification se pose **À CÔTÉ
  des pièces** ; **l'instrument corrigé s'écrit au lot suivant qui en a l'usage**.
  ⚠ **Cas d'origine (D294)** : le `+1` de `.split("\n")` dans `extraire-e2e.py` — « 911 » pour 910
  lignes. Section D293 rectifiée, `RECTIFICATION-D294.txt` posé à côté des pièces, **script, sortie
  et extrait versé NON retouchés**.
  ⛔ **ET LA RAISON POUR LAQUELLE CETTE RÈGLE EST ICI PLUTÔT QUE DANS LE FIL : « garde-la comme
  précédent » EST D276.** Un précédent qui ne vit que dans un message disparaît avec lui — **y
  compris quand c'est Ko qui l'énonce**, et ici deux messages après avoir invoqué D276 contre le
  dossier. La règle, pas l'intention, est ce qui survit à la session.
- ⛔ **L'ORDRE DES COMMITS D'UN LOT EST FIXÉ, ET C'EST `git` QUI LE PROUVE — règle de Ko, acceptée le 11/10/2026 (D328).**
  1. **PREMIER commit, SEUL** : `docs/preuves/<lot>/table-ouverture.md`, la table des fichiers du lot en **chemins COMPLETS**. Rien d'autre.
  2. **Puis** la sortie de la lecture adverse (`docs/preuves/<lot>/lecture-adverse/`), **avant toute écriture d'autorité**.
  3. **Puis** les `.md` d'autorité, **les arbitrages de Ko en PREMIÈRE écriture** ; la table y est recopiée **à l'identique**.
  4. **Toute extension** : un commit propre qui l'ajoute à `table-ouverture.md`, **AVANT** le commit du fichier qu'elle couvre.
  5. **À partir du prochain lot de code — LES ROUGES AVANT LE CODE (D334, décision du relecteur, déléguée par Ko le 15/10/2026)** : les pièces des rouges — sorties lues contre l'état d'avant, avec l'empreinte sha256 de chaque fichier de test qu'elles ont joué — entrent dans un commit **ANTÉRIEUR** au premier commit de code. *Motif (le relecteur)* : « à D333, tests et code sont partis dans le même commit, et `git` ne peut plus prouver que les rouges ont été lus avant le correctif ; D332 l'avait fait et `git` le prouvait. » ⚠ *Dérivé par la session — à confirmer* : la règle vaut pour le **prochain lot de code** ; elle ne rend pas D333 fautif (il suivait la règle d'alors, et sa limite écrite l'avait dit) ; le contrôle de fin de lot ci-dessous s'étend : **pour un lot de code, le commit des pièces de rouge précède le premier commit de code** (`git log`), et chaque pièce porte l'empreinte des fichiers de test joués.
  ⚠ **MOTIF (décision du relecteur, acceptée par Ko)** : trois règles tiennent ensemble — « le premier commit de chaque lot ne contient que la table d'ouverture » (Ko), « la sortie de la lecture adverse est versée avant toute écriture d'autorité » (la forme de la lecture adverse), « les arbitrages de Ko sont la première écriture » (patron de D295) — et **seul `git` prouve leur ordre**. À D326 et à D327, la table et une extension ont été écrites **après coup** sans que `git` puisse le montrer (constats Q5-C1 de la lecture adverse de D327 et P-C1 de celle de D328). ⚠ **Une table écrite par PRÉFIXE** (`tout chemin commençant par docs/preuves/<lot>/`) rend « 0 fichier non déclaré » **vrai par construction** : elle ne compare rien.
  ⇒ **Contrôle de fin de lot, rapporté avec ses résultats et non avec ses sorties** : `git show --name-only` du premier commit du lot = `table-ouverture.md` seul ; `git diff <SHA de départ>..HEAD --name-only` ⊆ la table (chemins complets, extensions comprises) ; la sortie de la lecture adverse entre dans un commit **antérieur** à tout `.md` d'autorité ; local et `origin/main` sur le même SHA après push puis fetch (D288). **[D334, item 5]** pour un lot de CODE : le commit des pièces de rouge précède le premier commit de code.
  ⇒ **Les fichiers dont l'existence dépend d'un défaut à trouver** (la première passe d'un instrument, la liste de ses défauts) se déclarent **CONDITIONNELS** dans la table, avec leur condition, et le rapport dit lesquels existent — *décision de la session à ratifier*. **D328 est le premier lot qui applique la règle.**
- Petites PR, messages Conventional Commits. Expliquer les choix d'architecture dans la PR.
- Marquer clairement le code des chemins critiques (paiement, auth, concurrence) → requiert revue humaine. ⛔ *(D302,
  23/09/2026 : pour le paiement — E3 —, la revue a la forme ratifiée par Ko, « À NE PAS faire », point E3 ; auth et
  concurrence : inchangé.)* ⛔ *(D303, 23/09/2026 : cette forme vaut pour **tout lot de code du chemin de l'argent**,
  pas seulement E3 — décision du relecteur (chat), déléguée par Ko, « À NE PAS faire », point E3.)*
- Le design fourni (App.tsx) est une **référence visuelle par écran**, jamais une base de code à refactorer telle quelle : il est desktop-only, en instant-book, et hors périmètre MVP sur plusieurs écrans (forum, magazine, carte, 360°, planning). Ne construire que les écrans du MVP en cours, en respectant ce présent fichier, pas l'intégralité du prototype.
  ⚠ **La fidélité au design est STRUCTURELLE, jamais chromatique** (D26, confirmée par la tranche UIP). Le design déclare lui-même `body[data-mode="pro"]{--accent:#222222}` : le rose est son accent **client**. Mais ses écrans pro portent **9 valeurs roses en dur** qui traversent l'override de token — transposées telles quelles, elles réintroduisent le rose. **Auditer l'absence de couleur en dur dans toute zone refondue.**
  ⚠ **Le design ne fait pas foi sur une phrase qui DÉCRIT le comportement du système** : sa boîte de suppression annonce « supprimées définitivement » alors que `DELETE /venues/:id` est un **soft delete**.
  ⚠ **Une maquette peut compter à l'envers.** Ses colonnes plaçaient les étapes 01/03 à gauche et 02 à droite : lu dans le DOM — donc au clavier et au lecteur d'écran — cela donne 01 → 03 → 02. **Le DOM énumère, `grid-template-areas` place.**

⛔ **AUCUN LOT NE PART DANS `main` SOUS UNE PORTE ROUGE, même quand le rouge vient
d'ailleurs (D270).** La provenance dit QUI corrige, pas si la porte est verte ; D269
fusionné rouge a brouillé l'attribution des mesures. ~~⚠ Deux lots non certifiés en
attente sont tenables, **trois non**.~~ ⛔ *(D332, 14/10/2026 : **REMPLACÉ PAR LA LIMITE DE CINQ — arbitrage de Ko, mot pour mot** : « La limite passe à 5 lots de code non certifiés, avec trois conditions : un lot à méthode renforcée, ou un lot d'un chemin d'identité (vérification du téléphone, fusion), est suivi d'une certification immédiate, quel que soit le compteur ; chaque lot de code garde ses six portes vertes avant sa clôture ; si une certification rougit, la session trouve d'abord quel lot a introduit le rouge, en rejouant le test fautif sur le commit de chaque lot, avant toute correction. » ⇒ **cinq lots de code non certifiés sont tenables**, sous ces trois conditions ; la règle ne dit plus « deux, trois non ». Texte complet : `ZWADJ_CONTINUITE.md`, « ARBITRÉ LE 14/10/2026 PAR KO — LE RANG 38 ». Barré avec son motif, pas effacé (D276). ⚠ La phrase ne portait que sur le NOMBRE de lots en attente ; « un lot rouge ne part pas dans `main` » (début de ce paragraphe) est INCHANGÉ.)* Et une porte redevenue verte ne certifie QUE le ⛔ *(D336, 22/10/2026 : **LA LIMITE DE CINQ EST SUSPENDUE PAR KO « jusqu'à nouvel ordre »** — Ko, 22/10/2026, point 1 : « Mettre en pause tout le travail lié à la certification jusqu'à nouvel ordre » ; consigne v3 du relecteur, section 2 a : le compteur est tenu **POUR MÉMOIRE** — ZÉRO à l'entrée du rang 41, UN à sa clôture. Annoté, pas réécrit.)*
lot mesuré : on écrit « porte verte à cette date, tel lot en fait partie », on ne
réécrit pas les en-têtes des précédents — ce serait une certification par procuration.
⛔ **EXCEPTION BORNÉE — UN SEUL LOT DE DÉBLOCAGE, ARBITRÉE PAR KO LE 26/09/2026 (D311).** Mot pour mot : « un seul LOT
DE DÉBLOCAGE est permis comme troisième lot non certifié. — Périmètre strict :
`neutralisation/neutralize-available-on-api.py`, et, si ses cibles s'avèrent muettes une fois jouées, les tests qui les
font mordre. AUCUN code produit. — La certification le suit, sous un protocole neuf commité avant toute mesure. Aucun autre
lot de code ne s'ouvre avant elle. » *Motif (Ko)* : « sans ce lot, aucune certification ne peut passer ; sans
certification, aucun lot ne peut s'ouvrir. » ⛔ « **L'exception ne crée pas de précédent : un autre blocage de ce type
reviendra à moi.** » ⇒ *Dérivé par la session* : elle est **consommée** par le lot qu'elle nomme ; elle ne se relit pas en
« trois, oui si… ». Détail : `ZWADJ_CONTINUITE.md`, point d'entrée du rang 23, bloc « ARBITRAGE DE KO (D311) ». ⛔ *(D332, 14/10/2026 : **SANS OBJET SOUS LA LIMITE DE 5** — conséquence de l'arbitrage de Ko du 14/10/2026, écrite dans la liste « Ce que cet arbitrage fait dans les fichiers » : « l'exception bornée de D311 est annotée « sans objet sous la limite de 5 » ». Elle était déjà **consommée** (D312) ; sous la limite de CINQ, « un troisième lot non certifié » n'est plus un cas à excepter, et la phrase « aucun autre lot de code ne s'ouvre avant [la certification] » n'est plus une règle. Annotée, pas réécrite.)*
⛔ *(D312, 26/09/2026 : **exception CONSOMMÉE** — le lot de déblocage est fait ; compteur à **TROIS** ; il reste la
certification, sans aucun autre lot de code avant elle.)*
⛔ *(D314, 26/09/2026 : **certification PASSÉE** — marque posée, D305, D308 et D312 en font partie ; **compteur à ZÉRO** ;
rang 23 clos ; le rang 24 attend l'arbitrage de Ko.)*
⛔ *(D315, 26/09/2026 : rang 24 **arbitré par Ko — documentaire**, clos le même jour ; il n'ouvre aucun lot de code ; **compteur
ZÉRO, inchangé** ; ~~**rang 25 : en attente d'arbitrage de Ko**~~.)*
⛔ *(D316, 26/09/2026 : rang 25 **arbitré par Ko — lot de CODE**, les trois défauts de D315 réparés ; **compteur ZÉRO → UN** ;
~~**rang 26 : en attente d'arbitrage de Ko**~~.)*
⛔ *(D317, 27/09/2026 : rang 26 **arbitré par Ko — lot de tests, qui COMPTE** (le parcours de réservation en e2e) ; **compteur
UN → DEUX** — Ko : « un troisième lot de code exigera une certification » ⇒ **aucun lot de code ne s'ouvre avant elle** ;
~~**rang 27 : en attente d'arbitrage de Ko**~~.)*
⛔ *(D318, 01/10/2026 : rang 27 **arbitré par Ko — « la certification qui couvre D316 et D317 »**, partie A documentaire :
arbitrages de Ko (page d'administration, ordre de reprise du chemin de l'argent) et décision du relecteur (neutralisation
permise pendant la pause) ; lot documentaire, **compteur DEUX, inchangé** ; suite : la certification, partie B.)*
⛔ *(D319, 01/10/2026 : **certification PASSÉE** — marque posée, D316 et D317 en font partie ; **compteur DEUX → ZÉRO** ;
rang 27 clos ; ~~le rang 28 attend l'arbitrage de Ko~~.)*
⛔ *(D320, 01/10/2026 : rang 28 **arbitré par Ko — documentaire** (le cadrage de la page d'administration), clos le même
jour ; **compteur ZÉRO, inchangé** — ⚠ **sous réserve de la décision D-11, due à Ko** : la lecture adverse de D320 a trouvé
que la certification de D319 s'est écartée de la forme que Ko avait écrite (lecture adverse de D317 omise, planchers
réutilisés sans le dire) ; si Ko retire la marque, le compteur revient à DEUX. ~~**Rang 29 : en attente d'arbitrage de
Ko.**~~)* ⛔ *(D321, 01/10/2026 : **D-11 arbitrée par Ko — k1** : « La marque de D319 tient ; les écarts restent annotés. » ⇒
le compteur **était ZÉRO**. Rang 29 **arbitré par Ko — lot de CODE** (la page de réservation du client) : compteur **ZÉRO →
UN** à sa clôture.)* ⛔ *(D321, 01/10/2026 : **rang 29 CLOS — compteur UN** ; ~~**rang 30 : en attente d'arbitrage de Ko**~~ ; par
D-10, le prochain lot de code de l'administration est ADM-1, puis une certification.)* ⛔ *(D322, 02/10/2026 : **rang 30 arbitré par Ko — lot de CODE** (le calendrier, suite) : compteur **UN → DEUX** à sa clôture ⇒ **une certification avant tout autre lot de code** ; **D-10 révisée par Ko**, mot pour mot : « D-10 est révisée : calendrier (ce rang) → certification → ADM-1 → ADM-2 → certification. » ; **rang 31 : en attente d'arbitrage de Ko**.)* ⛔ *(D322, 02/10/2026 : **rang 30 CLOS — compteur DEUX** ⇒ **aucun lot de code ne s'ouvre avant une certification** ; **rang 31 : en attente d'arbitrage de Ko**.)* ⛔ *(D323, 04/10/2026 : **rang 31 arbitré par Ko — la certification qui couvre D321 et D322** ; les deux « rang 31 : en attente » ci-dessus sont **périmés** ; **compteur DEUX, inchangé** — la partie B n'a pas démarré : **arbre de travail sale à l'ouverture** (8 lignes non commitées dans `apps/pro/src/venues/edit-venue-page.tsx`, origine inconnue), décision due à Ko, `ZWADJ_CONTINUITE.md`, point d'entrée du rang 31 ; **rang 32 : en attente d'arbitrage de Ko**.)* ⛔ *(D323, suite, 04/10/2026 : **levé** — origine déclarée par Ko, les 8 lignes mises de côté (stash, pièce versée), arbre propre vérifié ; la partie B part, section D324.)* ⛔ *(D324, 04/10/2026 : **rang 31 CLOS — LA CERTIFICATION PASSE** — marque « Portes vertes AU REPOS le 04/10/2026, et D321 et D322 en font partie » ; **compteur DEUX → ZÉRO** ⇒ « aucun lot de code ne s'ouvre avant une certification » est **LEVÉ** ; un lot de code PEUT s'ouvrir dès que Ko arbitre le **rang 32** (**en attente d'arbitrage de Ko**) — hors du chemin de l'argent, en pause ; section D324.)* ⛔ *(D325, 04/10/2026 : **rang 32 arbitré par Ko — lot de CODE** (réparations de l'app Pro) ;
**compteur ZÉRO → UN** à sa clôture ; **D-10 RÉVISÉE de nouveau**, mot pour mot : « L'ordre : réparations Pro (ce rang) → PDF de l'acompte (rang 33) → certification →
ADM-1 → ADM-2 → certification. » ⇒ **ADM-1 n'est plus le lot de code suivant** ; **la pause du chemin de l'argent se réduit au paiement en ligne** (E3, avec R1) ;
**rang 33 : en attente d'arbitrage de Ko** — candidat désigné par Ko, pas arbitré.)* ⛔ *(D325, 05/10/2026 : **rang 32 CLOS — lot de CODE : compteur ZÉRO → UN** (un lot non certifié est tenable ; **trois ne le sont pas**, D270) ; ⚠ **la permission de D324 — « un lot de code PEUT s'ouvrir dès que Ko arbitre le rang 32 » — est CONSOMMÉE par ce rang** : à UN, **un seul** lot de code de plus est tenable (le rang 33 le porterait à DEUX, puis la certification ; ⛔ *D326 : **CONSOMMÉ** — le rang 33 est arbitré, il porte le compteur à DEUX à sa clôture ; **un troisième lot de code n'est pas tenable***) ; **aucun lot de code n'est bloqué par ce compteur** ; **rang 33 : EN ATTENTE D'ARBITRAGE DE KO**, candidat désigné par Ko, pas arbitré ; ⚠ la certification qui couvrira le rang 32 reste à ordonner dans l'ordre des rangs de Ko — **D-10 révisée** : réparations Pro → PDF de l'acompte → certification → ADM-1 → ADM-2 → certification.)* ⛔ *(D326, 05/10/2026 : **rang 33 ARBITRÉ PAR KO — lot de CODE** (le PDF du devis généré côté serveur, les boutons de remise, le stepper de l'assistant de salle, « Ma salle », deux réparations bonus) ; **compteur UN → DEUX** à sa clôture ⇒ **la suite est la certification**, **aucun troisième lot de code avant elle** ; les deux « rang 33 : en attente » ci-dessus sont **périmés** ; **rang 34 : EN ATTENTE D'ARBITRAGE DE KO**, candidat désigné : le cadrage DOCUMENTAIRE du point 12 (qui ne compte pas) ; ordre à venir, écrit par le relecteur : rang 33 → cadrage du point 12 → certification → enquête D265 (documentaire) → ADM-1 → ADM-2 → certification → fixture e2e arabe et plage de visite, puis compte figé dérivé — `ZWADJ_CONTINUITE.md`, ordre des rangs et bloc D326.)* ⛔ *(D326, 08/10/2026 : **rang 33 CLOS — lot de CODE : compteur UN → DEUX** ⇒ **aucun lot de code ne s'ouvre avant une certification** (D270 ; D-10 révisée) ; « un lot de code de plus est tenable » est **CONSOMMÉ** ; un lot **documentaire** ne compte pas (D283, D292) : le rang 34 désigné — le cadrage DOCUMENTAIRE du point 12 — peut s'ouvrir **s'il est arbitré** ; **rang 34 : EN ATTENTE D'ARBITRAGE DE KO** ; `ZWADJ_CONTINUITE.md`, bloc « CLÔTURE DU 08/10/2026 » du rang 33.)* ⛔ *(D327, 09/10/2026 : **rang 34 CLOS — lot DOCUMENTAIRE (le relevé du PDF, du nom du client, de la référence, de « Ma salle »), compteur DEUX inchangé** ⇒ **aucun lot de code ne s'ouvre avant une certification** (D270) ; **la condition de clôture du rang 33 N'EST PAS LEVÉE** — Ko a regardé les pages du PDF et refuse d'écrire « regardées, bonnes » (constats : le tableau, le nom du client, « Ma salle ») : le rang 33 reste **clos sur le code**, les réparations sont des **entrées du backlog** à ordonner par Ko (du code, interdit avant la certification) ; le « rang 34 désigné — le cadrage DOCUMENTAIRE du point 12 » ci-dessus **n'a PAS été le rang 34** (Ko a arbitré le relevé) : il reste à placer par Ko ; **RANG 35 : EN ATTENTE D'ARBITRAGE DE KO**, candidat désigné : le cadrage DOCUMENTAIRE de la base de données client ; **question due à Ko** : un lot correctif placé avant ADM-1 ferait d'ADM-2 un troisième lot de code non certifié (D270) ; `ZWADJ_CONTINUITE.md`, ordre des rangs et section D327.)*
⛔ *(D328, 11/10/2026 : **rang 35 arbitré par Ko (« Tu peux ouvrir le rang 35. ») et CLOS — lot DOCUMENTAIRE (le cadrage de la base de données client et de tout ce que le lot correctif doit porter), compteur DEUX inchangé** ⇒ **aucun lot de code ne s'ouvre avant une certification** (D270). Les « RANG 35 : EN ATTENTE » et le « candidat désigné : le cadrage DOCUMENTAIRE de la base de données client » ci-dessus sont **PÉRIMÉS** ; « le rang 35 désigné, documentaire, peut s'ouvrir s'il est arbitré » est **CONSOMMÉ** ; la **question due à Ko** (un lot correctif avant ADM-1 ferait d'ADM-2 un troisième lot non certifié) est **RÉPONDUE** (Ko, 10/10, point 6 : « Le lot correctif passe juste après la certification, avec une certification de plus entre ADM-1 et ADM-2. ») ; **D-10 est RÉVISÉE une troisième fois** : « certification → lot correctif → ADM-1 → certification → ADM-2 → certification » (l'ordre « réparations Pro → PDF de l'acompte → certification → ADM-1 → ADM-2 → certification » de D325 est remplacé à partir de la prochaine certification) ; **RANG 36 : EN ATTENTE D'ARBITRAGE DE KO**, candidat désigné : **la certification qui couvre D325 et D326** ; le cadrage du point 12 du rang 32 et l'enquête D265 restent à placer par Ko. **Le correctif fait SEPT lots (L35-1 à L35-7), sans rang** : à deux lots non certifiés au plus entre deux certifications, **cinq certifications tombent après la première** ; `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 35 », § 5. **La pause du chemin de l'argent (E3 et R1) est INCHANGÉE** ; la condition de clôture du rang 33 reste OUVERTE.)* ⛔ *(D329, 12/10/2026 : **RANG 36 ARBITRÉ PAR KO — la certification qui couvre D325 et D326** (« Rang 36 : j'arbitre la certification. ») ; le « RANG 36 : EN ATTENTE » ci-dessus est **PÉRIMÉ** ; **ÉTAPE 0 faite, PROTOCOLE commité, LA PASSE N'A PAS EU LIEU — rien n'est certifié, compteur DEUX, inchangé** ; ordre révisé par Ko (D-10, quatrième révision) : certification, [L35-1, L35-2], certification, [L35-3, L35-4], certification, ADM-1, certification, ADM-2, certification — L35-1 à L35-4 désignés sans rang, L35-5 à L35-7 hors séquence ; `ZWADJ_CONTINUITE.md`, point d'entrée du rang 36. Le rang suivant s'écrit à la clôture.)* ⛔ *(D329, fin de session, 12/10/2026 : **LA PASSE A EU LIEU — MARQUE REFUSÉE** : `test:int` rouge (2 tests ; le `.env` local de Ko pointe `CLIENT_URL` sur un tunnel de développement ; cause mesurée par un diagnostic non certifiant) ; tout le reste est conforme à la prédiction ; **compteur DEUX, inchangé ; rang 36 OUVERT, NON CLOS ; « RANG 37 » non écrit ; aucun lot de code ne s'ouvre ; le blocage revient à Ko** — `ZWADJ_CONTINUITE.md`, point d'entrée du rang 36.)* ⛔ *(D330, 13/10/2026 : **REPRISE du rang 36** — Ko a remis `CLIENT_URL` et `CORS_ORIGINS` à leur valeur locale (« option (a) ») et ratifié les décisions de D328 (sauf la n° 7, comme proposition) et les dix de D329 ; **la seconde passe est protocolée et poussée, elle n'a PAS encore eu lieu** ; rien n'est certifié ; **compteur DEUX, inchangé** ⇒ aucun lot de code ne s'ouvre ; L35-1 à L35-4 restent sans rang et non ouvrables ; « RANG 37 » non écrit — `ZWADJ_CONTINUITE.md`, point d'entrée du rang 36, « REPRISE DU 13/10/2026 (D330) ».)* ⛔ *(D330, fin de session, 13/10/2026 : **LA SECONDE PASSE A EU LIEU ET ELLE PASSE — MARQUE POSÉE** : « Portes vertes AU REPOS le 13/10/2026, et D325 et D326 en font partie » ; passe `r36b-20261013-0106` sur `77de612`, six portes à 0 dont `test:int` 468/468 ; état des `.env` identique entre l'ouverture et la clôture ; **compteur DEUX → ZÉRO** ⇒ « aucun lot de code ne s'ouvre avant une certification » est **LEVÉ** ; **rang 36 CLOS ; « RANG 37 : EN ATTENTE D'ARBITRAGE DE KO »** (candidat désigné : L35-1) ; **un lot de code PEUT s'ouvrir dès que Ko arbitre le rang 37** — deux lots non certifiés sont tenables, un troisième ne l'est pas (D270) ; la pause du chemin de l'argent est inchangée ; **la note « REPRISE du rang 36 » qui précède est PÉRIMÉE** ; ⚠ **une question reste à Ko : 1 relevé de sonde sur 21 et 248 échantillons sur 312 sous la barre de RAM — la marque est posée sur le point 7 tel qu'écrit, Ko la retire s'il le faut** — `ZWADJ_CONTINUITE.md`, point d'entrée du rang 36, « ÉTAT DE FIN DE SESSION DU 13/10/2026 (D330) ».)* ⛔ *(D331, 13/10/2026 : **RANG 37 ARBITRÉ PAR KO (« Rang 37 : L35-1, « Ma salle ». Lot de code. ») ET CLOS SUR LE CODE — lot de CODE : compteur ZÉRO → UN** ⇒ **un seul** lot de code de plus est tenable avant la certification suivante (deux lots de code non certifiés sont tenables, un troisième ne l'est pas, D270) ; ⚠ **« RANG 37 : EN ATTENTE D'ARBITRAGE DE KO » ci-dessus est PÉRIMÉ** et **« un lot de code PEUT s'ouvrir dès que Ko arbitre le rang 37 » est CONSOMMÉ** par ce rang ; **RANG 38 : EN ATTENTE D'ARBITRAGE DE KO**, candidat désigné : **L35-2** (le PDF : tableau, boîte de dialogue de langue) — **pas arbitré** ; **la condition de clôture du rang 37 est OUVERTE : le constat de Ko** (créer, modifier, supprimer une salle, puis revenir à « Ma salle », sans rechargement) — le rang est clos **sur le code**, pas sur ce regard (précédent du rang 33) ; un lot documentaire ne compte pas ; la pause du chemin de l'argent (E3 et R1) est **inchangée** ; les règles permanentes de toute certification (RAM, `.env`, `headless_shell`) : bloc plus bas ; `ZWADJ_CONTINUITE.md`, ordre des rangs et section D331.)*
⛔ *(D332, 14/10/2026 : **RANG 38 ARBITRÉ PAR KO (« 3. Rang 38 : L35-2, le PDF. Lot de code. ») ET LIMITE DES LOTS DE CODE NON CERTIFIÉS RELEVÉE À CINQ** — lot de CODE : compteur **UN → DEUX** à sa clôture. ⚠ **« RANG 38 : EN ATTENTE D'ARBITRAGE DE KO » ci-dessus est PÉRIMÉ**, et **« un seul lot de code de plus est tenable » (D331) aussi** : **cinq lots de code non certifiés sont tenables** (Ko, 14/10/2026), sous trois conditions — un lot à méthode RENFORCÉE, ou d'un chemin d'identité (vérification du téléphone, fusion), est suivi d'une certification **immédiate**, quel que soit le compteur ; chaque lot de code garde ses **six portes vertes** avant sa clôture ; si une certification rougit, la session trouve **d'abord quel lot a introduit le rouge**, en rejouant le test fautif sur le commit de chaque lot, avant toute correction. **Séquence (D-10, cinquième révision)** : L35-2 → L35-3 → certification → L35-4 → ADM-1 → ADM-2 → certification ; ADM-1 et ADM-2 sont classés à leur cadrage (s'ils touchent la connexion, la première condition s'applique). **La condition de clôture du rang 37 est LEVÉE** (Ko a joué les trois scénarios de « Ma salle ») ; **celle du rang 33 reste OUVERTE** (le nom du client vient avec L35-4). **« RANG 39 : EN ATTENTE D'ARBITRAGE DE KO »** s'écrira à la clôture ; candidat désigné : L35-3 (méthode RENFORCÉE, donc certification immédiate). **La pause du chemin de l'argent (E3 et R1) est INCHANGÉE.** `ZWADJ_CONTINUITE.md`, « ARBITRÉ LE 14/10/2026 PAR KO — LE RANG 38 » et section D332.)*
⛔ *(D332, fin de session, 14/10/2026 : **RANG 38 CLOS SUR LE CODE — lot de CODE : compteur UN → DEUX** ⇒ **trois lots de code de plus sont tenables** (limite de CINQ, trois conditions) ; ⚠ « compteur **UN → DEUX** à sa clôture » ci-dessus est **ACCOMPLI**, et « **RANG 39 : EN ATTENTE D'ARBITRAGE DE KO** » s'écrit ici : candidat désigné par D-10 (cinquième révision) **L35-3** (méthode RENFORCÉE, donc **certification immédiate**, première condition de Ko) — **pas arbitré** ; **la condition de clôture du rang 38 est OUVERTE** (Ko regarde les six pages rastérisées des trois devis réels) ; celle du rang 37 est levée, celle du rang 33 reste ouverte ; la pause du chemin de l'argent (E3 et R1) est INCHANGÉE ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 38 » et section D332.)*
⛔ *(D333, 15/10/2026 : **RANG 39 ARBITRÉ PAR KO (« 3. Rang 39 : L35-3, la numérotation. Lot de code, méthode renforcée, suivi d'une certification immédiate. ») ET CLOS SUR LE CODE — lot de CODE : compteur DEUX → TROIS** ⇒ **la limite de CINQ n'est pas atteinte, MAIS la première condition de Ko (14/10) s'applique : un lot à méthode RENFORCÉE est suivi d'une certification IMMÉDIATE, quel que soit le compteur ⇒ aucun lot de code ne s'ouvre avant elle** ; ⚠ « RANG 39 : EN ATTENTE D'ARBITRAGE DE KO » et « candidat désigné : L35-3 » ci-dessus sont **PÉRIMÉS**, et « trois lots de code de plus sont tenables » (D332) **ne se lit plus seul** (il en reste deux sous la limite, mais la condition les ferme) ; **« RANG 40 : EN ATTENTE D'ARBITRAGE DE KO »**, candidat désigné : **la session ADVERSE de L35-3** (à froid, elle ne corrige rien), **puis la certification qui couvre D331, D332 et D333** — **pas arbitré** ; **la condition de clôture du rang 38 est LEVÉE** (Ko : « elles sont bonnes ») ; **celle du rang 39 est OUVERTE** (Ko joue six scénarios, `docs/preuves/D333/scenarios-ko.md`) ; celle du rang 33 reste ouverte (le nom du client vient avec L35-4) ; **les décisions S-12 à S-19 de D332 sont RATIFIÉES** ; la pause du chemin de l'argent (E3 et R1) est **INCHANGÉE** ; `ZWADJ_CONTINUITE.md`, ordre des rangs, point d'entrée « ÉTAT À LA CLÔTURE DU RANG 39 » et section D333.)*
⛔ *(D334, 15/10/2026 : **RANG 40 ARBITRÉ PAR KO (« 4. Rang 40 : la session adverse de L35-3, puis la certification qui couvre D331, D332 et D333. ») ET OUVERT — lot DOCUMENTAIRE (il ne compte pas) : compteur TROIS, inchangé à l'entrée** ; ⚠ « RANG 40 : EN ATTENTE D'ARBITRAGE DE KO » ci-dessus est **PÉRIMÉ** ; **la condition de clôture du rang 39 est LEVÉE** (Ko : « ils sont bons ») ; celle du rang 33 reste OUVERTE (le nom du client vient avec L35-4) ; **S-20 à S-33 de D333 sont RATIFIÉES** ; **F-12 reste une erreur 500 en v1** (l'entrée du backlog reste ouverte) ; **à cette écriture la session adverse et la passe n'ont pas eu lieu : rien n'est certifié**, aucun lot de code ne s'ouvre ; **si la marque est posée** : compteur TROIS → ZÉRO, et « RANG 41 : EN ATTENTE D'ARBITRAGE DE KO » s'écrira à la clôture (candidat désigné : L35-4) ; `ZWADJ_CONTINUITE.md`, ordre des rangs, point d'entrée « PROCHAIN LOT — rang 40 » et section D334.)* ⛔ *(D334, fin de session, 15/10/2026 : **LA SESSION ADVERSE DE L35-3 EST FAITE, SANS DÉFAUT BLOQUANT ; LA PASSE A ÉTÉ TENTÉE ET N'A PAS DÉMARRÉ** — porte dure de la RAM rouge (3 662 puis 3 756,5 Mo contre la barre de 4 579 Mo), sortie 3, rien lancé ⇒ **rien n'est certifié, compteur TROIS INCHANGÉ, rang 40 OUVERT, aucune marque, « RANG 41 » non écrit** ; l'aucun-lot-de-code-avant-la-certification de D333 **tient** ; Ko libère de la mémoire puis ouvre une session de reprise ; `ZWADJ_CONTINUITE.md`, « ÉTAT DE FIN DE SESSION DU 15/10/2026 ». Annoté, pas réécrit.)*
⛔ *(D335, 17/10/2026 : **REPRISE DU RANG 40 ORDONNÉE PAR KO** — arbitrage en cinq points (« J'ai libéré la mémoire de mon poste ; la passe se rejoue sous le protocole de D334. » ; les migrations de la base de développement appliquées et les six scénarios rejoués le 17/10, dont l'annotation de « la condition de clôture du rang 39 est LEVÉE » ci-dessus ; S-34 à S-39 ratifiées ; NB-1 dans la procédure de restauration ; NB-6 décision de Ko, petit lot à placer) ; **lot DOCUMENTAIRE (il ne compte pas) : compteur TROIS, inchangé à l'entrée ; le rang 40 reste OUVERT ; « RANG 41 » n'est PAS écrit** ; la passe se rejoue **sous le protocole de D334, sans retouche** (`6e78b23`), et si la porte dure de la RAM est encore rouge elle ne démarre pas et **la barre n'est pas abaissée, même pour un essai** ; **à cette écriture la passe n'a pas eu lieu : rien n'est certifié**, aucun lot de code ne s'ouvre ; `ZWADJ_CONTINUITE.md`, « ÉTAT COURANT — REPRISE DU 17/10/2026 (D335) ». Annoté, pas réécrit.)*
⛔ *(D335, fin de lot, 17/10/2026 : **LA PASSE A EU LIEU ET ELLE PASSE — MARQUE POSÉE** : « Portes vertes AU REPOS le 17/10/2026, et D331, D332 et D333 en font partie » ; passe `r40-20261017-reprise` sur `f2aca6e` (code mesuré : celui de `83929a6`), six portes à 0 dont `test:int` 493/39, `--tout` 482 mordues / 0 muette / 21 non mesurées, `--int` ×9, `--e2e` `r26`, CERTIFIANT 527 mordues · 0 muette · 0 non mesurée (37 sur 37), `.env` identiques à l'ouverture et à la clôture, `chrome` et `headless_shell` à 0, RAM d'ouverture ET de clôture au-dessus de la barre, code de sortie 0 ; **toutes les prédictions du protocole tiennent** ; **compteur TROIS → ZÉRO** ⇒ « **aucun lot de code ne s'ouvre avant une certification** » (rappelé plus haut au compteur TROIS, D333 et D334) est **LEVÉ** : **un lot de code PEUT s'ouvrir dès que Ko arbitre le rang 41** — **cinq lots de code non certifiés sont tenables**, sous les trois conditions de Ko du 14/10/2026 (D332) ; ⚠ « RANG 41 : EN ATTENTE D'ARBITRAGE DE KO » est **écrit à la clôture** (candidat désigné : **L35-4**, la fiche client et le nom sur le devis — pas arbitré) ; **la pause du chemin de l'argent (E3 et R1) est INCHANGÉE** ; la condition de clôture du rang 33 reste OUVERTE ⛔ *(D337, 24/10/2026 : **LEVÉE** — constat visuel de Ko, 23/10/2026.)* ; **NB-6** (refus d'une date d'événement antérieure à aujourd'hui, heure d'Alger) est une décision de Ko, petit lot à placer par lui ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 40 (D335) » et section D335. Les occurrences « compteur TROIS » et « aucun lot de code ne s'ouvre avant elle » ci-dessus disent ce qui était vrai à leur date. Annoté, pas réécrit.)*

⛔ *(D336, 22/10/2026 : **RANG 41 ARBITRÉ PAR KO — L35-4 amendé, la fiche client d'un pro (numéro OU e-mail) et le nom sur le devis, lot de CODE** (consigne v3 du relecteur, adoptée par Ko, sections 5 et 6) ; ⚠ « RANG 41 : EN ATTENTE D'ARBITRAGE DE KO » ci-dessus est **PÉRIMÉ** ; **la limite de cinq est SUSPENDUE** et le compteur tenu **POUR MÉMOIRE** (ZÉRO → UN à la clôture) ; **aucune certification** (pause de Ko) ; D-10, **sixième** révision : l'ordre de la section 5 de la consigne, sans certification ; la pause du paiement en ligne (E3 et R1) est inchangée ; `ZWADJ_CONTINUITE.md`, point d'entrée « PROCHAIN LOT — rang 41 ». Annoté, pas réécrit.)*
⛔ *(D336, fin de lot, 23/10/2026 : **RANG 41 CLOS SUR LE CODE — lot de CODE : compteur POUR MÉMOIRE ZÉRO → UN** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification**, pause de Ko) ; la fiche client d'un pro et le nom sur le devis sont livrés, six portes et e2e jouées (section D336 de `ZWADJ_CONTINUITE.md`) ; ⚠ « RANG 41 : OUVERT » est **PÉRIMÉ** ; **« RANG 42 : EN ATTENTE D'ARBITRAGE DE KO »** (candidat proposé par la section 5 de la consigne v3 : **L36-1**, la réservation par e-mail seul — **pas arbitré** : SEUL le rang 41 l'était) ; **la condition de clôture du rang 33 reste OUVERTE** (le constat visuel de Ko, `docs/preuves/D336/scenarios-ko.md`) ; la pause du paiement en ligne (E3 et R1) est **inchangée**. Annoté, pas réécrit.)* ⛔ *(D337, 24/10/2026 : **LEVÉE** — constat visuel de Ko, 23/10/2026.)*
⛔ *(D337, 24/10/2026 : **RANG 42 ARBITRÉ PAR KO (L36-1, choix de Ko, option (a) du relecteur) ET CLOS SUR LE CODE — lot de CODE : compteur POUR MÉMOIRE UN → DEUX** (la limite de cinq reste SUSPENDUE ; **aucune certification**, pause de Ko) ; ⚠ « RANG 42 : EN ATTENTE D'ARBITRAGE DE KO » et « candidat … L36-1 — pas arbitré » ci-dessus sont **PÉRIMÉS** ; **« RANG 43 : EN ATTENTE D'ARBITRAGE DE KO »** (candidat proposé par la section 5 de la consigne du rang 41 : L36-2 — **pas arbitré**) ; **la condition de clôture du rang 33 est LEVÉE** (Ko, 23/10/2026, gestes 1 à 3 du rapport de D336) : toute occurrence de « la condition de clôture du rang 33 reste OUVERTE » dans cette chaîne (D327 à D336) est **PÉRIMÉE** ; **S-48 à S-67 ratifiées par adoption** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 42 (D337) » et section D337. Annoté, pas réécrit.)*
⛔ *(D338, 27/10/2026 : **RANG 43 ARBITRÉ PAR KO (L36-2, option (a) du relecteur : cadrage puis code dans la même session, avec règle d'arrêt) — OUVERT, EN ATTENTE DES RÉPONSES DE KO ; la règle d'arrêt a JOUÉ** : le cadrage (`docs/preuves/D338/cadrage.md`) a trouvé cinq questions que DR4 ne tranche pas (l'écran qui crée un brouillon, le nom sur un brouillon, le sort d'une révision, la création d'un devis officiel sans fiche par l'API, la garde de la conversion en base — un écart de schéma, DR8) ; **aucun code, aucune migration, aucun harnais** ⇒ lot **DOCUMENTAIRE (il ne compte pas, D283)** : compteur POUR MÉMOIRE **DEUX, inchangé** (TROIS si du code part) ; la limite de cinq reste SUSPENDUE ; **aucune certification, aucune marque** (pause de Ko) ; ⚠ « RANG 43 : EN ATTENTE D'ARBITRAGE DE KO » et « candidat … L36-2 — pas arbitré » ci-dessus sont **PÉRIMÉS** ; **S-68 à S-75 sont ratifiées par adoption** et **la condition de clôture du rang 42 est LEVÉE** (les six gestes de Ko de `docs/preuves/D337/scenarios-ko.md`, joués avant le 27/10/2026 — déclaration de Ko, consignée telle quelle) ; **NB-6 est placé HORS de L36-2** (petit lot à placer par Ko) ; l'historique poussé de D337 ne se réécrit pas (extension 5 de sa table : la trace de la réparation) ; **aucun code de L36-2 ne s'ouvre avant les réponses de Ko** ; la pause du paiement en ligne (E3 et R1) est inchangée ; `ZWADJ_CONTINUITE.md`, « ARBITRÉ LE 27/10/2026 PAR KO — LE RANG 43 », « PROCHAIN LOT — rang 43 » et section D338. Annoté, pas réécrit.)*
⛔ *(D339, 03/11/2026 : **RANG 43 CLOS SUR LE CODE — lot de CODE : compteur POUR MÉMOIRE DEUX → TROIS** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**, pause de Ko) ; ⚠ « OUVERT, EN ATTENTE DES RÉPONSES DE KO ; la règle d'arrêt a JOUÉ », « **aucun code de L36-2 ne s'ouvre avant les réponses de Ko** » et « compteur POUR MÉMOIRE **DEUX, inchangé** (TROIS si du code part) » ci-dessus sont **PÉRIMÉS** : Ko a répondu aux cinq questions le 28/10/2026 (Q1 (a), Q2 (a), Q3 (a), Q4 (a) pour ce lot, Q5 (b) ; S-76 à S-82 ratifiées par adoption), le code est écrit, les rouges ont précédé le premier commit de code (155 lus) ; **fait en DEUX sessions** (28/10, puis 30/10 → 03/11 après un arrêt avant la fin : déclaration de Ko dans la section D339) ; **la porte `test:e2e` est « verte AU REJEU »** — première passe 62 passés et 1 échec sur `r41:65` (`ECONNRESET`, classe D265, spec hors du lot), rejeu unique décidé par Ko (R-6 à R-10 : `ZWADJ_CONTINUITE.md`, bloc « ARBITRÉ LES 02/11/2026 ET 03/11/2026 PAR KO ») : 63 passés, 0 échec, 1 ignoré ; ~~**la condition de clôture du rang 43 est OUVERTE**~~ *(D340 : LEVÉE)* (les six gestes de Ko, `docs/preuves/D339/scenarios-ko.md`, dont la lisibilité du filigrane en FR et en AR) ; ~~**« RANG 44 : EN ATTENTE D'ARBITRAGE DE KO »** (candidat proposé par la section 5 de la consigne v3 : L36-3, chemin d'identité — **pas arbitré**)~~ *(D340 : PÉRIMÉ — rang 44 arbitré, voir plus bas)* ; ~~**S-83 à S-97 à ratifier par Ko**~~ *(D340 : S-83 à S-96 ratifiées, S-97 confirmée)* ; ~~**la base de développement de Ko n'a PAS la migration**~~ *(D340 : périmé — geste 0 de Ko)* ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 43 (D339) » et section D339. Annoté, pas réécrit.)*
⛔ *(D340, 03/11/2026 : **RANG 44 ARBITRÉ PAR KO (L36-3, le personnel et le PIN, côté serveur — cadrage puis code dans la même session, avec règle d'arrêt) — OUVERT, CADRAGE POUSSÉ, RÈGLE D'ARRÊT JOUÉE** : lot DOCUMENTAIRE (il ne compte pas) ; compteur POUR MÉMOIRE **TROIS, inchangé** ; **aucun code, aucune migration** ; le cadrage (`docs/preuves/D340/cadrage.md`, poussé `8c18e7e`) conclut par trois raisons mesurées — la taille (≈ 2,8 × L36-2, qui a fait deux sessions), la frontière de R-5 contredite par la clé `device_id` de la tranche (le PIN seul fait le second lot), la nullabilité de la tranche non écrite (DR8) — qu'il ne tient pas en une session, propose trois lots (L36-3a-1, L36-3a-2, L36-3b) et pose **une question au relecteur** (trois lots ou deux) ; ⚠ « RANG 44 : EN ATTENTE D'ARBITRAGE DE KO » et son candidat « pas arbitré », « la condition de clôture du rang 43 est OUVERTE », « S-83 à S-97 à ratifier par Ko » et « la base de développement de Ko n'a PAS la migration » ci-dessus sont **PÉRIMÉS** (déclaration de Ko, consignée telle quelle : les gestes de `docs/preuves/D339/scenarios-ko.md`, le geste 0 compris — la migration de D339 sur sa base —, joués avant l'envoi de la consigne ; S-83 à S-96 ratifiées par adoption, S-97 confirmée par R-2) ; **S-98 à S-112 sont à ratifier** ; **DÉLÉGATION de Ko du 02/11/2026** : voir l'annotation de la règle « rang suivant » plus bas ; **« RANG 45 : EN ATTENTE DE CADRAGE DU RELECTEUR »** ; ~~**PORTES `test` ET `test:e2e` ROUGES** (première passe et rejeu unique, sur batterie, arbre sans code ; `typecheck`, `lint`, `build`, `test:int` à 0) : la règle du rejeu, commitée avant lui (`49cd9f9`), donne `test` = *possible régression à instruire, aucune inférence « environnement »* et `test:e2e` = *deux sur deux n'est plus un aléa* ; **la clôture est commitée en LOCAL et NON POUSSÉE** (D270 : aucun lot ne part dans `main` sous une porte rouge, même quand le rouge vient d'ailleurs)~~ ⛔ *(04/11/2026 : NON CERTIFIANT — R-7, et PÉRIMÉ : voir l'annotation du 04/11/2026 juste en dessous)* — `docs/preuves/D340/portes/arret-portes.md` ; **SIG-1** : le `Set-Cookie` de `zwadj_rt` est journalisé en clair (défaut existant, mesuré, non corrigé : `docs/preuves/D340/signalements.md`) ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « PROCHAIN LOT — rang 44 » et section D340. Annoté, pas réécrit.)*
⛔ *(D340, 04/11/2026 : **NOTE DE KO DU 04/11/2026 (R-7 à R-10, décisions du relecteur déléguées par Ko) — LA PASSE SUR SECTEUR EST VERTE ET LA CLÔTURE EST POUSSÉE** : les passes du 03/11/2026 au soir (batterie) sont **NON CERTIFIANTES** et ne décident rien, ni rouge ni vert (R-7, D290) ; la règle de la passe sur secteur a été commitée AVANT son lancement (`16e79da`, R-8) ; **UNE passe, sur secteur (29 relevés sur 29), sur `b939301` : `typecheck`, `lint`, `build` à 0 ; `test` 0 (148 fichiers, 2 194 tests) ; `test:int` 0 (40 fichiers, 619 tests) ; `test:e2e` 0 (63 passés, 1 ignoré, 0 échec)** ; ⚠ « PORTES `test` ET `test:e2e` ROUGES… clôture… NON POUSSÉE » plus haut est **périmé** (barré et annoté) ; **R-9** est écrite sous le bloc D290 (ajout seul) ; **R-10** est au backlog (les deux entrées sur la garde des sorties console) ; l'état du rang 44 est **OUVERT, CADRAGE POUSSÉ, RÈGLE D'ARRÊT JOUÉE** (inchangé), compteur POUR MÉMOIRE TROIS ; la découpe, S-98 à S-112, la nullabilité et les garanties de base viennent dans la consigne du code de L36-3a-1, après la poussée (point 3 de la note) ; `ZWADJ_CONTINUITE.md`, bloc « ARBITRÉ LE 04/11/2026 PAR KO — LA CLÔTURE DE D340 » et section D340, « la passe sur SECTEUR ». Annoté, pas réécrit.)*
⛔ *(D341, 06/11/2026 : **RANG 44 (SUITE) CLOS SUR LE CODE — lot de CODE, L36-3a-1 « la couche du personnel et son Manager » : compteur POUR MÉMOIRE TROIS → QUATRE** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**, pause de Ko) ; ⚠ « OUVERT, CADRAGE POUSSÉ, RÈGLE D'ARRÊT JOUÉE » (l'état du rang 44), « aucun code, aucune migration », « compteur POUR MÉMOIRE TROIS », « SIG-1 … non corrigé », « S-98 à S-112 sont à ratifier » et « la découpe, S-98 à S-112, la nullabilité et les garanties de base viennent dans la consigne du code de L36-3a-1 » ci-dessus sont **PÉRIMÉS** (consigne du relecteur adoptée par Ko le 04/11/2026 : R-2 ratifie S-98, S-99, S-100, S-101, S-102, S-104, S-105, S-106, S-108, S-109 et S-112 ; R-3 REFUSE S-103 ; S-107 est de L36-3a-2 ; la nullabilité du § 5.2 et les six garanties du § 5.3 du cadrage sont adoptées, DR8) ; **SIG-1 est RÉPARÉ** (premier commit de code, SEUL : `56b0fd8`) ; **la couche du personnel est codée** (K-14 à K-18, quatrième garde global fermé par défaut, toute la tranche [L36-3] migrée d'un bloc) — invariant « LA COUCHE DU PERSONNEL EST UN QUATRIÈME GARDE GLOBAL… » plus haut, qui porte aussi la contrainte de mise en service de `SameSite=Strict` ; **les rouges ont précédé le premier commit de code** (109 lus + 11 fichiers tombés à la collecte) ; `neutralize-r44.py` 236 sur 236 cibles mordues · 0 muette · 0 non mesurée ; **« RANG 45 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat désigné : L36-3a-2, **pas arbitré** ; L36-3b n'a pas de rang ; K-19 à K-23 ne sont pas ratifiés) ⛔ *(D354, 19/11/2026 : « L36-3a-2, pas arbitré » est **FAIT** (rang 56) ; **K-19 à K-22 sont adoptés par Ko et codés**, K-23 reste non ratifié ; S-113 à S-129 sont ratifiées par adoption (D343) ; la suite de cette annotation dit ce qui était vrai AVANT. Annoté, pas réécrit.)* ; **S-113 à S-129 sont à ratifier** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DE LA SESSION D341 » et section D341. Annoté, pas réécrit.)*
⛔ *(D343, 07/11/2026 : **RANG 45 CLOS — l'intégration de `front-client` dans `main` (D342 : la fusion `2b79355`, dix-sept lots) ET D265 NOMMÉ ET RÉPARÉ DANS LE HARNAIS E2E (D343)** — lots de CODE : compteur POUR MÉMOIRE **QUATRE → DIX-HUIT** (R-5 de la consigne du rang 45 : les quatorze lots de code de la branche) **→ DIX-NEUF** (D343 écrit du code de test — un fixture, une spec, un harnais — donc il COMPTE, D283) ; la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque** ; ⚠ « RANG 45 : EN ATTENTE DE CADRAGE DU RELECTEUR » (D341) et « OUVERT » (D342) ci-dessus sont **PÉRIMÉS** ; **« RANG 46 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-3a-2, avec S-104 que D341 n'a pas codée — **pas arbitré**) ; l'exception de la session cloud (« un lot par session », 04/11/2026) est **CONSOMMÉE** (Ko, 06/11/2026) ; **S-113 à S-129 sont RATIFIÉES par adoption** (consigne du rang 45, § 1 d) ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 45 (D343) » et sections D342 et D343. Annoté, pas réécrit.)*

⛔ *(D344, 08/11/2026 : **RANG 46 CLOS — la spec du lien du calendrier (r30) REVIENT dans la suite e2e ; la spec « Nouvelle réservation » (r32) est ARRÊTÉE par R-3** — lot de CODE DE TEST : compteur POUR MÉMOIRE **DIX-NEUF → VINGT** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 46 : EN ATTENTE DE CADRAGE DU RELECTEUR » ci-dessus est **PÉRIMÉ** ; **« RANG 47 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-3a-2 avec S-104 — pas arbitré) ; ⚠ « **la spec du rang 32 est HORS de la suite** » et « la suite a **78 tests** » (D343) : **r32 reste HORS de la suite** — non plus à cause de D265 (réparé) mais parce que l'application d'aujourd'hui contredit la spec (l'étape Client a changé au rang 41) ; `docs/preuves/D344/arret-spec.md` ; r30 est revenue (copie identique à l'octet, verte, mord) : la suite liste **79 tests**, deux passes complètes vertes (78 passés + 1 ignoré chacune) ; ⚠ « **peuvent revenir : un déplacement chacune** » (D343) est **PÉRIMÉ** pour r32 : revenir n'est PAS un déplacement, c'est une spec à réécrire (entrée de backlog sans rang) ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 46 (D344) » et section D344. Annoté, pas réécrit.)*
⛔ *(D345, 08/11/2026 : **RANG 47 CLOS — le parcours « Nouvelle réservation » du pro garde son étape et ses saisies quand on change d'onglet** (demande de Ko, 08/11/2026 : « garder en mémoire l'étape et les données du client sur place, et ne pas revenir au début dès qu'on passe à un onglet Demandes ou autre ») — lot de CODE : compteur POUR MÉMOIRE **VINGT → VINGT ET UN** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 47 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-3a-2, pas arbitré) ci-dessus est **PÉRIMÉ** : le rang 47 est arbitré par Ko et clos, L36-3a-2 n'en était pas ; **« RANG 48 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : l'assistant de recherche client qui ne reprend pas les choix déjà faits — pas arbitré) ; ⚠ « la suite a **78 tests** » (D343) et « **79 tests** » (D344) : elle en liste **81** (les deux de `r47`), deux passes vertes ; le comportement est écrit dans l'invariant « LE BROUILLON DU PARCOURS « NOUVELLE RÉSERVATION » VIT EN MÉMOIRE SEULEMENT (D345) » ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 47 (D345) » et section D345. Annoté, pas réécrit.)*
⛔ *(D346, 09/11/2026 : **RANG 48 CLOS — l'assistant de recherche client : le panneau de filtres de `/salles` suit l'adresse quand l'assistant répond** (constat de Ko : « rien n'est autopopuler apres avoir mis les choix ») — lot de CODE : compteur POUR MÉMOIRE **VINGT ET UN → VINGT-DEUX** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 48 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : l'assistant de recherche client) ci-dessus est **PÉRIMÉ** : le rang 48 est arbitré par Ko et clos ; **R-1 a montré l'assistant juste et le formulaire des filtres rouge** (il restait aux valeurs d'avant) ; la réparation est une clé sur le panneau (`search-view.tsx`), l'adresse reste la seule autorité ; **« RANG 49 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : la spec navigateur du parcours « Nouvelle réservation », avant L36-4 — pas arbitré) ; **S-144 à S-149 ratifiées par adoption** (Ko, 1 b) ; **S-150 à S-157 à ratifier** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 48 (D346) » et section D346. Annoté, pas réécrit.)*
⛔ *(D347, 10/11/2026 : **RANG 49 CLOS — le parcours « Nouvelle réservation » du pro retrouve une spec navigateur : `e2e/specs/r49-nouvelle-reservation.e2e.ts`, six tests, aucune ligne d'`apps/`** — lot de CODE DE TEST : compteur POUR MÉMOIRE **VINGT-DEUX → VINGT-TROIS** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 49 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : la spec navigateur du parcours) ci-dessus est **PÉRIMÉ** : le rang 49 est arbitré par Ko et clos ; **la spec du rang 32 (r32) est « remplacée par r49, D347 » pour les gardes reprises** (dix-neuf des vingt gardes, que la carte a dites « personne » ou à moitié mesurées ; l'application d'aujourd'hui n'en contredit aucune) ; gardes de r32 NON reprises : G1f (sans objet à l'écran d'aujourd'hui) et `remplirClient` (écran scindé au rang 41) ; ⚠ « la suite a **78/79/81/82 tests** » (D343 à D346) : elle en liste **88 passés + 1 ignoré**, deux passes vertes ; **« RANG 50 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : le cache d'une heure des référentiels du client — pas arbitré) ; **S-150 à S-157 ratifiées par adoption** (Ko) ; **S-158 à S-163 à ratifier** ; réponse de Ko : pas de bouton « Précédent » pour l'instant ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 49 (D347) » et section D347. Annoté, pas réécrit.)*
⛔ *(D348, 16/11/2026 : **RANG 50 CLOS SUR LE CODE — une salle publiée se voit sur le site client : le chemin réel après publication est MESURÉ, et UN défaut réel est corrigé** (la fiche d'une salle MASQUÉE ou SUPPRIMÉE restait servie en 200 — invariant « LA FICHE D'UNE SALLE N'EST JAMAIS EN CACHE (D348) » ci-dessous) — lot de CODE : compteur POUR MÉMOIRE **VINGT-TROIS → VINGT-QUATRE** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 50 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : le cache d'une heure des référentiels du client) ci-dessus est **PÉRIMÉ** : le rang 50 est arbitré par Ko et clos, et ce candidat n'a PAS été arbitré (il reste candidat, sans rang) ; **« RANG 51 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : ADM-1, la page d'administration côté API — pas arbitré) ; ~~⛔ **la porte `test` est ROUGE (un test intermittent de `apps/pro`, hors du lot) : la clôture est commitée en LOCAL et NON POUSSÉE** (D270 ; `docs/preuves/D348/portes/test-rouge-instruction.md`)~~ ⛔ *(D348, suite, 16/11/2026 : **PÉRIMÉ** — Ko : « on ne répare pas ce test dans ce lot ; la porte se rejoue une fois, et si elle est verte, on pousse » ; la porte `test` entière a été **rejouée UNE fois sur secteur : code 0, 727 sur 727 en `apps/pro`** (« verte au rejeu, première passe rouge sur un fichier non touché », `docs/preuves/D348/portes/lecture-rejeu.md`) ; la clôture est POUSSÉE ; les trois journaux e2e versés par retrait de lignes sont remplacés par leur version MASQUÉE ; le défaut intermittent reste OUVERT au backlog ; section D348, § 9)* ; ⚠ « la suite a **88 passés + 1 ignoré** » (D347) : elle en liste **97 passés + 1 ignoré** (les neuf tests de `r50`), deux passes vertes ; **S-158 à S-163 (D347) restent à ratifier**, ~~**S-164 à S-171 sont à ratifier**~~ ⛔ *(D348 suite : **S-164 à S-169 ratifiées, S-170 acceptée, S-171 refusée telle quelle** (refaite par masquage) ; **S-172 à S-179 sont à ratifier**)* ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 50 (D348) » et section D348. Annoté, pas réécrit.)*
⛔ *(D349, 17/11/2026 : **RANG 51 CLOS SUR LE CODE — ADM-1, l'API de la page d'administration (sans migration)** — lot de CODE : compteur POUR MÉMOIRE **VINGT-QUATRE → VINGT-CINQ** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 51 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : ADM-1) ci-dessus est **PÉRIMÉ** : le rang 51 est arbitré par Ko par adoption de la consigne du 17/11/2026 et clos ; **« RANG 52 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : ADM-2, les écrans `/admin` dans l'app Pro, puis l'intégration de `par-carte` — **pas arbitré**) ; **S-172 à S-179 (D348) ratifiées par adoption ; S-180 à S-191 à ratifier** ; **la question du rapport** : un second rejet à motif différent sur une salle déjà rejetée (409 provisoire) ; ⚠ « Rien n'est codé par eux : ADM-1 et ADM-2 attendent chacun un rang » (arbitrages de D321, plus haut) est PÉRIMÉ pour ADM-1, **fait** ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 51 (D349) » et section D349. Annoté, pas réécrit.)*
⛔ *(D350, 17/11/2026 : **RANG 52 CLOS SUR LE CODE — ADM-2, les écrans `/admin` de l'application Pro, le pro qui lit son refus, la file des suppressions décidée dans la transaction, la correction du motif d'une salle déjà rejetée (sans migration)** — lot de CODE : compteur POUR MÉMOIRE **VINGT-CINQ → VINGT-SIX** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 52 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : ADM-2) ci-dessus est **PÉRIMÉ** : le rang 52 est arbitré par Ko par adoption de la consigne du 17/11/2026 et clos ; **« RANG 53 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : l'intégration de la branche `par-carte` — **pas arbitré**) ; **S-180 à S-191 (D349) ratifiées par adoption ; S-192 à S-204 à ratifier** ; **la première passe des six portes a été rouge sur la garde FC-6 des formateurs `Intl` (défaut du lot, corrigé, campagne et portes rejouées en entier)** ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 52 (D350) » et section D350. Annoté, pas réécrit.)*
⛔ *(D351, 18/11/2026 : **RANG 53 CLOS SUR LE CODE — l'intégration, dans `main`, de la branche `par-carte` (la carte : recherche, accueil, fiche, point posé par le pro ; six lots CA-1 à CA-6), rejouée sur le poste de Ko, sans migration** — lot de CODE : compteur POUR MÉMOIRE **VINGT-SIX → TRENTE-TROIS** (les six lots de la branche, plus ce lot, qui a écrit une ligne de test — le repère de parité, D283 ; ⚠ la lettre de la consigne disait TRENTE-DEUX : S-212, à ratifier ; la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 53 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : l'intégration de `par-carte`) et « S-192 à S-204 à ratifier » ci-dessus sont **PÉRIMÉS** : le rang 53 est clos, **S-193 à S-204 sont ratifiées par adoption, S-192 est REFUSÉE (R-8)** ; **« RANG 54 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : « Refusée » dans la liste « Mes salles » du pro — réponse de Ko — et les 29 gardes de `neutralize-adm2.py` en assertion native — pas arbitré) ; **S-205 à S-217 sont à ratifier** ; **les six portes sont à 0 dès la première passe sur le poste de Ko** (`test:int` 51 fichiers / 807 tests : la réserve du BILAN est levée ; `test:e2e` 109 passés + 1 ignoré, deux passes de suite) et **les 116 gardes de la branche rejouées : 116 sur 116** ; ⛔ **le fournisseur des fonds de carte de production et la relecture juridique de `ce-qui-part-vers-le-tiers.md` BLOQUENT LE LANCEMENT** (invariant « LA CARTE… (D351) » ci-dessus) ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 53 (D351) » et section D351. Annoté, pas réécrit.)*
⛔ *(D352, 18/11/2026 : **RANG 54 CLOS SUR LE CODE — la liste « Mes salles » dit « Refusée » pour une salle refusée (R-1, voie (A) sans contrat neuf) ET les 29 gardes des écrans `/admin` passent en assertion native (R-2, S-192 refusée), sans migration** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-TROIS → TRENTE-QUATRE** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 54 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : « Refusée » dans la liste + les 29 gardes) ci-dessus est **PÉRIMÉ** : le rang 54 est arbitré par Ko par adoption de la consigne du 18/11/2026 et clos ; **« RANG 55 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : « la mémoire du site client » — **pas arbitré**) ; **S-205 à S-217 (D351) ratifiées par adoption ; S-218 à S-230 sont à ratifier** ; les six portes : typecheck 0 · lint 0 · test 0 · build 0 · test:int 0 · test:e2e 0, deux passes vertes de suite ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 54 (D352) » et section D352. Annoté, pas réécrit.)*
⛔ *(D353, 19/11/2026 : **RANG 55 CLOS SUR LE CODE — la mémoire du site client : une réponse VIDE d'un référentiel n'est plus jamais crue (relue sans cache), le `no-store` de la carte est gardé, « sans créneau actif, avec une date » est joué sur la carte, `r48` sans tolérance (sans migration)** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-QUATRE → TRENTE-CINQ** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 55 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : la mémoire du site client) ci-dessus est **PÉRIMÉ** : le rang 55 est arbitré par Ko par adoption de la consigne du relecteur du 19/11/2026 et clos ; **« RANG 56 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-3a-2, le personnel, avec S-104 — **pas arbitré**) ; **S-218 à S-230 (D352) ratifiées par adoption ; S-231 à S-238 à ratifier** ⛔ *(D354, 19/11/2026 : **RATIFIÉES par adoption** — consigne du rang 56, § 1 d.)* ; **la prédiction de la consigne sur la forme du rouge e2e est CONTREDITE** (la suite complète depuis un cache neuf est VERTE ; le rouge est celui de `r48` jouée seule) et **la correction e2e à trois gestes est mesurée et NON LIVRÉE** (S-232) ; les six portes : typecheck 0 · lint 0 · test 0 · build 0 · test:int 0 · test:e2e 0, deux passes e2e vertes de suite ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 55 (D353) » et section D353. Annoté, pas réécrit.)*
⛔ *(D354, 19/11/2026 : **RANG 56 CLOS SUR LE CODE — L36-3a-2, le personnel et ses capacités côté serveur : lister, créer, réinitialiser et désactiver un membre (K-19 à K-22), la table des capacités lue par le garde global, S-104 codée, « jamais zéro Manager » tenu sous course, l'audit des trois actions (sans migration, sans écran)** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-CINQ → TRENTE-SIX** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 56 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-3a-2) ci-dessus est **PÉRIMÉ** : le rang 56 est arbitré par Ko par adoption de la consigne du relecteur du 19/11/2026 et clos ; **« RANG 57 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-3b, le PIN — **pas arbitré**) ; **S-231 à S-238 (D353) ratifiées par adoption ; S-239 à S-251 sont à ratifier** ⛔ *(D355, 20/11/2026 : **RATIFIÉES par adoption** — consigne du rang 57, § 1 b.)* ; **la question du rapport** : faut-il aussi auditer la création et la modification d'une fiche client (S-240) ? ⛔ *(D355, 20/11/2026 : **RÉPONDUE : OUI**, et FAIT — rang 57, R-2.)* ; **un défaut croisé MESURÉ et RAPPORTÉ, non corrigé** (une connexion dont le mot de passe a été vérifié avant une réinitialisation ouvre une session après elle) ⛔ *(D355, 20/11/2026 : **CORRIGÉ** — rang 57, R-1.)* ; les six portes à 0 dès la première passe (api 91 / 1 593, intégration 56 / 907, e2e 109 passés + 1 ignoré, deux passes vertes de suite) ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 56 (D354) » et section D354. Annoté, pas réécrit.)*
⛔ *(D355, 20/11/2026 : **RANG 57 CLOS SUR LE CODE — les restes de L36-3a-2 : une connexion ne survit plus à une réinitialisation ni à un changement de mot de passe (le hachage lu à la réservation conditionne l'ouverture, dans le check-and-set), et les quatre écritures d'une fiche client écrivent chacune UNE ligne `audit_logs` dans leur transaction (sans migration, sans écran, sans contrat d'API neuf)** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-SIX → TRENTE-SEPT** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 57 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-3b, pas arbitré) ci-dessus est **PÉRIMÉ** : le rang 57 est arbitré par Ko par adoption de la consigne du relecteur du 19/11/2026 et clos ; **« RANG 58 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-3b, le PIN — **pas arbitré**) ; **S-239 à S-251 (D354) ratifiées par adoption ; S-252 à S-268 sont à ratifier** ; **la question de D354 est répondue : OUI** (l'audit des fiches client était dû) ; **UN test existant corrigé** (`quotes.int-spec.ts`, sept assertions : S-264) ; **une intermittence de l'injection de `Reflector` à l'amorçage de l'application d'intégration, cause NON élucidée, rapportée et non corrigée** ; les six portes (typecheck 0 · lint 0 · test 1 à la première passe — un test de `apps/client`, hors du lot —, puis 0 au rejeu unique · build 0 · test:int 0 (58 / 934) · test:e2e 0, deux passes vertes de suite) ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 57 (D355) » et section D355. Annoté, pas réécrit.)*
⛔ *(D356, 21/11/2026 : **RANG 58 CLOS SUR LE CODE — L36-3b, le PIN du personnel côté serveur : tiré, haché en HMAC avec un secret HORS base (`STAFF_PIN_HMAC_SECRET`, obligatoire partout), réservé avant d'être vérifié (trois essais atomiques), verrouillé au troisième échec sur CE PIN, rendu UNE fois par K-14, K-15 et K-18, effacé par K-21 et K-22, connexion par K-23, quatre lignes de journal, `quote.promote` qui porte le membre (sans migration, sans écran, sans code d'erreur neuf)** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-SEPT → TRENTE-HUIT** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 58 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-3b, pas arbitré) ci-dessus est **PÉRIMÉ** : le rang 58 est arbitré par Ko par adoption de la consigne du relecteur du 20/11/2026 et clos ; **« RANG 59 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4, les écrans du personnel — **pas arbitré**) ; **S-252 à S-268 (D355) ratifiées par adoption ; S-269 à S-282 sont à ratifier** ; **K-23 est CODÉ** (autorisé par la consigne, § 1 b : la mention « K-23 non ratifié » de la chaîne de D354 est PÉRIMÉE) ; **le geste de Ko est NÉCESSAIRE : sans `STAFF_PIN_HMAC_SECRET` dans `apps/api/.env` l'API refuse de démarrer** ; les six portes à 0 dès la première passe (api 95 / 1 745, intégration 63 / 1 003, e2e 109 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r58.py` 106 sur 106 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 58 (D356) » et section D356. Annoté, pas réécrit.)*
⛔ *(D357, 21/11/2026 : **RANG 59 CLOS SUR LE CODE — deux finitions du PIN avant les écrans : le haché du PIN LIE LE MEMBRE (R-1) et la rotation du secret par EFFACEMENT, script `staff:rotate-pins` (R-2) (sans migration, sans écran, sans contrat d'API neuf)** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-HUIT → TRENTE-NEUF** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 59 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4, pas arbitré) ci-dessus est **PÉRIMÉ** : le rang 59 est arbitré par Ko par adoption de la consigne du relecteur du 21/11/2026 et clos ; **« RANG 60 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4, les écrans du personnel — **pas arbitré**) ; **S-269 à S-282 (D356) ratifiées par adoption SAUF S-271 (REFUSÉE) ; S-283 à S-293 sont à ratifier** ; **la lecture adverse a contredit la consigne sur UN point** : « les PIN de développement existants deviennent invérifiables, ce qui équivaut à un effacement » est FAUX (un PIN d'ancien format non expiré reste « valable » : seul le script le remet à zéro) ; **aucun geste de Ko** (le NOM du secret est présent dans son `.env` ; sa base de développement a 0 membre) ; **une question à Ko** : faut-il mettre fin aux sessions ouvertes à la rotation (une colonne, donc une migration) ? ; les six portes à 0 dès la première passe (api 96 / 1 772, intégration 65 / 1 017, e2e 109 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r59.py` 34 sur 34 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 59 (D357) » et section D357. Annoté, pas réécrit.)*
⛔ *(D358, 22/11/2026 : **RANG 60 CLOS (cadrage) — le cadrage de L36-4, les écrans du personnel et du PIN : AUCUN CODE** — lot DOCUMENTAIRE (il ne compte pas, D283) : compteur POUR MÉMOIRE **TRENTE-NEUF, inchangé** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 60 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4, pas arbitré) ci-dessus est **PÉRIMÉ** : le rang 60 est arbitré par Ko par adoption de la consigne du relecteur du 22/11/2026 et clos ; **« RANG 61 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : le premier lot du découpage, L36-4a, le portillon par mot de passe — **pas arbitré**) ; **L36-4 se livre en cinq lots d'écrans (a à e), dans cet ordre, « la porte s'ouvre en dernier »**, plus un lot serveur à part (L36-3c) — aucun n'a de rang, tailles ESTIMÉES ; **S-283 à S-293 (D357) ratifiées par adoption ; S-294 à S-309 sont à ratifier** ; **cinq questions à Ko** (`docs/preuves/D358/cadrage.md`, § 8) ; **C-1 est juste** : la consigne du rang 59 se trompait en disant que les PIN d'ancien format « deviennent invérifiables, ce qui équivaut à un effacement » (invariant de D357 : un PIN v1 non expiré reste « valable », seul le script le remet à zéro) ; **réponse de Ko : fermer les sessions à la rotation du secret, OUI « sans migration »** — avec la réserve que `end_reason` n'a aucune valeur « rotation » (DR8, à Ko) ; constats : l'app Pro ne sait rien du personnel, aucun écran n'allume la couche, `/auth/logout` ne ferme pas la session du personnel ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 60 (D358) » et section D358. Annoté, pas réécrit.)*
⛔ *(D359, 26/11/2026 : **RANG 61 CLOS SUR LE CODE — L36-4a, le portillon du personnel par mot de passe, dans `apps/pro` seulement : K-17 lu par un PRO, UN interrupteur du 401 `STAFF_SESSION_REQUIRED`, le secret rendu une fois hors du fournisseur, le changement de mot de passe, « Verrouiller » et « Quitter ce poste », le brouillon porteur de son propriétaire, la liste des salles retentée à l'ouverture, 33 clés FR et AR (sans migration, sans ligne d'`apps/api`, sans contrat d'API neuf ; aucun écran n'allume la couche)** — lot de CODE : compteur POUR MÉMOIRE **TRENTE-NEUF → QUARANTE** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 61 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4a) ci-dessus est **PÉRIMÉ** : le rang 61 est arbitré par Ko par adoption de la consigne du relecteur du 22/11/2026 et clos ; **« RANG 62 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4b, le PIN et le verrouillage — **pas arbitré**) ; **S-294 à S-309 (D358) ratifiées par adoption ; S-310 à S-320 sont à ratifier** ; **les scénarios de Ko du lot a sont différés à la clôture du lot c** ; les six portes à 0 (api 96 / 1 772, intégration 65 / 1 017, e2e 112 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r61.py` 99 sur 99 ; ⚠ « l'app Pro ne sait rien du personnel » (D358, M01) est **PÉRIMÉ** ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 61 (D359) » et section D359. Annoté, pas réécrit.)*
⛔ *(D360, 30/11/2026 : **RANG 62 CLOS SUR LE CODE — L36-4b, le PIN et le verrouillage, à l'écran, dans `apps/pro` seulement : le choix du membre reconnu sur ce poste, le champ du PIN (chiffres arabo-indiens convertis, envoi unique, saisie vidée avant l'attente), l'aide « trois essais » permanente, le déblocage par le mot de passe, l'écran de verrouillage en boîte modale, l'interrogation de K-17 toutes les 30 s et au retour de focus pour un membre identifié seulement, un autre membre qui fait avancer l'époque, 13 clés FR et AR (sans migration, sans ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, sans contrat d'API neuf ; aucun écran n'allume la couche)** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE → QUARANTE ET UN** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 62 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4b) ci-dessus est **PÉRIMÉ** : le rang 62 est arbitré par Ko par adoption de la consigne du relecteur du 26/11/2026, interrompu sur batterie le 26/11, repris par la consigne de Ko du 28/11 après la réinitialisation du poste, et clos ; **« RANG 63 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4c, l'activation par le propriétaire — **pas arbitré**) ; **S-310 à S-320 (D359) ratifiées par adoption ; S-321 à S-332 sont à ratifier** ; **règle permanente (Ko, 1 b) : tout harnais désigné par `lancer-touchees.py` est déclaré par son chemin complet dès sa désignation** ; **le nom d'utilisateur est masqué dans toute pièce neuve** (Ko, 1 c ; les pièces d'avant et l'historique ne sont pas retouchés) ; **les scénarios de Ko des lots a et b sont différés à la clôture du lot c** ; les six portes à 0 dès la première passe (api 96 / 1 772, pro 75 / 1 136, intégration 65 / 1 017, e2e 117 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r62.py` 69 sur 69 ; ⚠ « l'état « pin » rend l'écran du mot de passe jusqu'à L36-4b » (D359) et « la SAISIE du PIN reste du lot L36-4b » (D356) sont **PÉRIMÉS** ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 62 (D360) » et section D360. Annoté, pas réécrit.)*
⛔ *(D361, 30/11/2026 : **RANG 63 CLOS SUR LE CODE — L36-4c, l'activation par le propriétaire, la SEULE porte de la couche du personnel, dans `apps/pro` seulement : la section « Équipe » de la page Compte (ce que la couche change et « Cela ne se défait pas » avant tout geste, le formulaire du responsable au clic, la boîte de confirmation avant K-14, le PIN du Manager montré une fois, le Manager adopté à l'acquittement ou au départ de la page, la carte « e-mail à vérifier », « l'équipe est en place » pour le Manager), K-14 rendu à l'appelant, un 409 qui relit K-17, 21 clés FR et AR (sans migration, sans ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, sans contrat d'API neuf) — APRÈS CE LOT, UN PRO PEUT ALLUMER LA COUCHE** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE ET UN → QUARANTE-DEUX** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 63 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4c) ci-dessus est **PÉRIMÉ** : le rang 63 est arbitré par Ko par adoption de la consigne du relecteur du 30/11/2026 et clos ; **« RANG 64 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4d, les capacités à l'écran — **pas arbitré**) ; **S-321 à S-332 (D360) ratifiées par adoption ; S-333 à S-338 sont à ratifier** ; ⚠ « aucun écran n'allume la couche » (D359, D360) se lit désormais comme la PORTÉE de ces lots-là, plus comme un état ; ⚠ « les scénarios de Ko des lots a et b sont différés à la clôture du lot c » est **PÉRIMÉ** : ils sont réunis avec ceux du lot c dans `docs/preuves/D361/scenarios-ko.md` (sauf deux gestes à deux membres, au lot e) ; ⛔ **ME-15 est MESURÉE : la fenêtre est réelle, non corrigée (L36-3c)** ; les six portes à 0 dès la première passe (pro 76 / 1 170, intégration 65 / 1 017, e2e 119 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r63.py` 31 sur 31 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 63 (D361) » et section D361. Annoté, pas réécrit.)*
⛔ *(D362, 01/12/2026 : **RANG 64 CLOS SUR LE CODE — L36-4d, les capacités à l'écran, dans `apps/pro` seulement : UNE table « entrée ou action → capacité » lue par `peut()`, un employé ne voit pas ce qu'il ne peut pas utiliser, l'adresse d'un écran fermé montre un refus sans monter la page, un 403 de capacité se lit comme un refus, 4 clés FR et AR (sans migration, sans ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, sans contrat d'API neuf)** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-DEUX → QUARANTE-TROIS** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 64 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4d) ci-dessus est **PÉRIMÉ** : le rang 64 est arbitré par Ko par adoption de la consigne du relecteur du 30/11/2026 et clos ; **« RANG 65 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4e, la gestion des membres — **pas arbitré**) ; **S-333 à S-338 (D361) ratifiées par adoption ; S-339 à S-345 sont à ratifier** ; **Ko : une session PEUT tenir le poste éveillé pendant ses mesures longues, aux conditions de S-338** (la question de D361 est répondue) ; ⚠ « un employé créé par l'API verrait des boutons refusés : c'est le lot d, avant e » (D361) est **PÉRIMÉ** ; ⛔ **un employé ne consulte plus la fiche de sa salle ni ne bloque une date** ; les six portes à 0 dès la première passe (pro 81 / 1 273, intégration 65 / 1 017, e2e 121 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r64.py` 72 sur 72 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 64 (D362) » et section D362. Annoté, pas réécrit.)*
⛔ *(D363, 01/12/2026 : **RANG 65 CLOS SUR LE CODE — bloquer une date depuis le Calendrier, le Manager ET l'employé, dans `apps/pro` seulement : le crochet commun des blocages extrait de « Ma salle » sans changer son comportement, le panneau du jour (« Bloquer cette date », « Débloquer », la confirmation qui nomme la période), les helpers purs d'une date, le rechargement qui garde le jour choisi, le paramètre `blocking` (le parcours « Nouvelle réservation » sans geste), 6 textes FR et AR (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf ; la table de l'app Pro n'est pas modifiée : ses deux lignes du geste existaient déjà)** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-TROIS → QUARANTE-QUATRE** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 65 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4e) ci-dessus est **PÉRIMÉ** : le rang 65 est arbitré par Ko par adoption de la consigne du relecteur du 01/12/2026 et clos ; **« RANG 66 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4e, la gestion des membres — **pas arbitré**) ; **S-339 à S-345 (D362) ratifiées par adoption ; S-346 à S-356 sont à ratifier** ; **la question de D362 (l'employé et le blocage des dates) est RÉPONDUE par Ko : AVANT, et FAITE** ; ⚠ « un employé ne bloque plus de date » (D362) est **PÉRIMÉ** ; **une question à Ko** : l'effet de minuit (mesuré : bloquer une date ferme aussi la soirée de la veille quand elle finit après minuit ; une soirée acceptée qui finit après minuit refuse le blocage du lendemain) ; **les six portes à 0 dès la première passe** (pro 83 / 1 327, intégration 65 / 1 017, e2e 125 passés + 1 ignoré), **la seconde passe e2e a rougi HORS LOT** (`r62` : un PIN tiré au hasard égal à « 5273 », le port de l'adresse), **passes 3 et 4 vertes de suite** ; `neutralize-r65.py` 57 sur 57 ; **9 campagnes touchées toutes mordues** ; **R-6 : le masquage du nom d'utilisateur dans les sorties d'audit est FAISABLE sans toucher l'outil, À CONDITION de re-sceller** (mesuré) ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 65 (D363) » et section D363. Annoté, pas réécrit.)*
⛔ *(D364, 03/12/2026 : **RANG 66 CLOS SUR LE CODE — ce qu'une case du Calendrier montre : chaque créneau, dans `apps/pro` seulement : une marque par créneau à l'état du serveur et aux couleurs de la légende, la case colorée seulement quand tous ses créneaux ont le même état, le texte pour lecteur d'écran qui nomme chaque créneau, 2 clés FR et AR (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf) ; et la MESURE, sans code, de la règle « une journée = ses créneaux qui commencent ce jour-là »** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-QUATRE → QUARANTE-CINQ** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 66 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4e) ci-dessus est **PÉRIMÉ** : le rang 66 est arbitré par Ko par adoption de la consigne du relecteur et clos ; **« RANG 67 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : la règle du jour — **pas arbitré** ; L36-4e au rang 68) ; **S-346 à S-356 (D363) ratifiées par adoption ; S-357 à S-361 sont à ratifier** ; **la question de D363 (l'effet de minuit) est RÉPONDUE par Ko : seuls les créneaux qui commencent le jour bloqué — MESURÉE, PAS CODÉE** (`docs/preuves/D364/regle-du-jour.md`, recommandation : dans le serveur, sans migration) ; les six portes à 0 dès la première passe (pro 84 / 1 358, intégration 65 / 1 017, e2e 127 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r66.py` 27 sur 27 ; 15 campagnes sur 80 touchées, toutes mordues ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 66 (D364) » et section D364. Annoté, pas réécrit.)*
⛔ *(D365, 04/12/2026 : **RANG 67 CLOS SUR LE CODE — « bloquer le 13 » ne ferme que les créneaux qui commencent le 13 : la règle du jour, dans le serveur, sans migration (un helper pour le calendrier, la pose d'un blocage et l'acceptation ; le panneau du jour du Pro), les blocages déjà en base réinterprétés, la garantie entre deux réservations inchangée** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-CINQ → QUARANTE-SIX** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 67 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : la règle du jour) ci-dessus est **PÉRIMÉ** : le rang 67 est arbitré par Ko par adoption de la consigne du relecteur et clos ; **« RANG 68 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4e, la gestion des membres — **pas arbitré**) ; **S-357 à S-361 (D364) ratifiées par adoption ; S-362 à S-368 sont à ratifier** ; ⚠ « la règle du jour est MESURÉE, PAS CODÉE » (D364) est **PÉRIMÉ** ; ⚠ « bloquer une date ferme aussi la soirée de la veille quand elle finit après minuit » et « une soirée acceptée qui finit après minuit refuse le blocage du lendemain » (D363) sont **PÉRIMÉS** ; les six portes à 0 dès la première passe (api 97 / 1 787, pro 84 / 1 361, intégration 66 / 1 037, e2e 129 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r67.py` 28 sur 28 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 67 (D365) » et section D365. Annoté, pas réécrit.)*
⛔ *(D366, 04/12/2026 : **RANG 68 CLOS SUR LE CODE — « Accepter » juge la même heure que l'écran dans une salle « une réservation par jour » (l'acceptation et la pose d'un blocage, une seule fenêtre, sans migration) ; et les campagnes `r61` à `r64`, `r66` et `r67` redeviennent jouables (contrôles de périmètre bornés à la plage close de leur lot)** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-SIX → QUARANTE-SEPT** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 68 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4e) ci-dessus est **PÉRIMÉ** : le rang 68 est arbitré par Ko par adoption de la consigne du relecteur et clos ; **« RANG 69 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4e, la gestion des membres — **pas arbitré**) ; **S-362 à S-368 (D365) ratifiées par adoption ; S-369 à S-374 sont à ratifier** ; **la question de D365 (« Accepter » doit-il suivre l'écran ?) est RÉPONDUE par Ko : OUI, et FAIT** ; **une question à Ko** : le message d'un « Accepter » refusé s'efface aussitôt (LD-13, préexistant) — ce petit correctif passe-t-il avant L36-4e ? ; les six portes à 0 dès la première passe (api 98 / 1 797, pro 84 / 1 361, intégration 67 / 1 053, e2e 131 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r68.py` 18 sur 18 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 68 (D366) » et section D366. Annoté, pas réécrit.)*
⛔ *(D367, 04/12/2026 : **RANG 69 CLOS SUR LE CODE — un « Accepter » refusé garde son message à l'écran (LD-13), `apps/pro` seul** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-SEPT → QUARANTE-HUIT** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 69 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4e) ci-dessus est **PÉRIMÉ** : le rang 69 est arbitré par Ko par adoption de la consigne du relecteur et clos ; **« RANG 70 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-4e, la gestion des membres — **pas arbitré**) ; **S-369 à S-374 (D366) ratifiées par adoption ; S-375 à S-381 sont à ratifier** ; **la question de D366 (ce petit correctif passe-t-il avant L36-4e ?) est RÉPONDUE par Ko : OUI, et FAIT** ; **une question à Ko** : un geste refusé parce que la demande a changé ailleurs la fait quitter la liste, et son message avec elle ; les six portes à 0 dès la première passe (api 98 / 1 797, pro 85 / 1 379, intégration 67 / 1 053, e2e 133 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r69.py` 13 sur 13 ; ⛔ la MFA et la relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 69 (D367) » et section D367. Annoté, pas réécrit.)*
⛔ *(D368, 05/12/2026 : **RANG 70 CLOS SUR LE CODE — L36-4e, la gestion des membres, dans `apps/pro` et les catalogues : le Manager liste, crée (mot de passe temporaire montré une fois), réinitialise, désactive, change son mot de passe ; 26 clés FR et AR (aucune ligne d'`apps/api`, de `packages/types`, `ui`, `api-client`, aucune migration, aucun contrat d'API neuf)** — lot de CODE : compteur POUR MÉMOIRE **QUARANTE-HUIT → QUARANTE-NEUF** (la limite de cinq reste SUSPENDUE par Ko ; **aucune certification, aucune marque**) ; ⚠ « RANG 70 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat L36-4e) ci-dessus est **PÉRIMÉ** : le rang 70 est arbitré par Ko par adoption de la consigne du relecteur et clos ; **« RANG 71 : EN ATTENTE DE CADRAGE DU RELECTEUR »** (candidat proposé : L36-3c, dont ME-15 — **pas arbitré**) ; **S-375 à S-381 (D367) ratifiées par adoption ; S-382 à S-392 sont à ratifier** ; **la question de D367 (un message en haut de la section quand la demande change ailleurs ?) est RÉPONDUE par Ko : NON pour l'instant** ; ⚠ « les cinq lots d'écrans de L36-4 » sont **tous livrés** ; ⚠ « un employé ne peut être créé par aucun écran » (D361) et « une salle ne peut pas créer d'employé » sont **PÉRIMÉS** ; **une question à Ko** : la boîte du menu sous le verrou (mesurée, d'avant ce lot) ; les six portes à 0 dès la première passe (api 98 / 1 797, pro 88 / 1 442, client 47 / 583, api-client 9 / 82, intégration 67 / 1 053, e2e 136 passés + 1 ignoré, deux passes vertes de suite) ; `neutralize-r70.py` 45 sur 45 ; ⛔ ME-15 et la MFA / relecture du rôle en base **bloquent toujours tout déploiement** ; la pause du paiement en ligne (E3 et R1) est **inchangée** ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 70 (D368) » et section D368. Annoté, pas réécrit.)*

⛔ **UNE CERTIFICATION QUI S'ÉCARTE DE LA FORME ÉCRITE PAR KO NOMME CET ÉCART DANS SON PROTOCOLE, AVANT LA MESURE — règle de
Ko, 01/10/2026 (D321, arbitrage D-11), mot pour mot : « Règle pour la suite : une certification qui s'écarte de la forme que
j'ai écrite nomme cet écart dans son protocole, avant la mesure. »** *Motif, dérivé par la session* : D319 avait écrit le
**motif** de son réemploi des planchers avant la mesure, sans écrire qu'il s'**écartait** de la forme de Ko — et c'est une
lecture adverse, après coup, qui l'a vu (D320).

⛔ **(D330, 13/10/2026) UN ÉCART NOMMÉ À LA SECONDE PASSE DU RANG 36 : L'ÉTAT DES FICHIERS `.env` ENTRE DANS L'ÉTAT MACHINE — décision du relecteur, déléguée par Ko le 12/10/2026, mot pour mot** : « À l'ouverture de la passe et à sa clôture, relever, pour chaque fichier `.env` que lit une porte (au moins `apps/api/.env`) : son empreinte sha256 et l'HÔTE de chaque variable d'URL (`CLIENT_URL`, `PRO_URL`, `CORS_ORIGINS`, et toute autre variable d'URL relevée). AUCUNE valeur n'est imprimée ni versée. Un hôte qui n'est pas local à l'ouverture : la passe NE DÉMARRE PAS, et le dit. Empreintes différentes entre ouverture et clôture : la marque est refusée. » *Motif (le relecteur)* : « à D329, l'arbre immobile ne voyait pas un fichier ignoré par `git` qui entrait dans `test:int` ; c'est la cause du refus. Les valeurs ne sont pas versées parce que le dépôt est public. » Outil : `docs/preuves/D330/outils/etat-env.py` (calibré). ⚠ *Dérivé par la session — à ratifier par Ko* : la décision vise **cette** passe ; **en faire une règle permanente de toute certification est une décision de Ko** (backlog, « L'ARBRE IMMOBILE NE VOIT PAS UN FICHIER IGNORÉ PAR GIT »). ⛔ *(D331, 13/10/2026 : **TRANCHÉ PAR KO** — point 3 de son texte : le contrôle « devient une règle permanente de toute certification » ; la réserve « à ratifier par Ko » ci-dessus est LEVÉE ; voir le bloc suivant.)*

⛔ **(D331, 13/10/2026) RÈGLES PERMANENTES DE TOUTE CERTIFICATION — arbitrage de Ko, mot pour mot** (`ZWADJ_CONTINUITE.md`, « ARBITRÉ LE 13/10/2026 PAR KO — LE RANG 37 », points 2, 3 et 4) : ⛔ *(D336, 22/10/2026 : **LES CERTIFICATIONS SONT EN PAUSE** « jusqu'à nouvel ordre » (Ko, 22/10/2026, point 1) ; périmètre écrit par DR1 (D336) : les passes de certification au repos, les campagnes `--tout`, la pose de la marque, les sessions B d'attaque à froid et la relecture extérieure D sont en pause ; les six portes, les harnais du lot, les tests rouges d'abord (méthode RENFORCÉE), la lecture adverse d'ouverture, le contrôle de fin de lot et la liste C sont CONSERVÉS dans chaque lot. Ces règles valent à la reprise des certifications.)*
- « 2. Pour les prochaines certifications, la RAM se juge ainsi : l'ouverture et la clôture doivent être au-dessus de la barre ; `chrome` > 0 disqualifie toujours la fenêtre ; un relevé intermédiaire sous la barre est noté, il ne disqualifie pas. »
- « 3. Le contrôle des `.env` de D330 (empreinte et hôte de chaque variable d'URL, sans aucune valeur ; hôte non local à l'ouverture = la passe ne démarre pas ; empreintes différentes à la clôture = marque refusée) devient une règle permanente de toute certification. »
- « 4. `headless_shell` = 0 devient une porte dure de toute certification, comme `chrome` = 0. »

⚠ *Dérivé par la session — à confirmer par Ko* : (i) « la barre » est celle de la porte dure d'ouverture (`BARRE_D273_MO`, la médiane ET la bande basse du relevé) ; « l'ouverture » = les relevés d'ouverture de la sonde, « la clôture » = son relevé de clôture ; le point 7 du critère du rang 9 est **annoté, pas réécrit** ; (ii) le contrôle des `.env` lit les fichiers `.env` et `.env.*` (hors `.example`) de la racine, des applications, des paquets et de `e2e/` (outil `docs/preuves/D330/outils/etat-env.py`, calibré à chaque lancement) ; (iii) `headless_shell` = 0 se relève par l'inventaire des processus (`inventaire.py`) à l'ouverture, après l'e2e et à la clôture, et un `headless_shell` > 0 **disqualifie la fenêtre comme `chrome`** ; (iv) **ces règles valent à partir de la PROCHAINE certification** : la passe de D330 les satisfait déjà (lecture adverse de D331, contrôle M9) et aucune marque posée n'est modifiée.
⛔ **Ce que ces règles ne font PAS aujourd'hui, écrit pour ne pas se lire comme tenu** : l'outil de la passe (`docs/preuves/D330/outils/passe.py`) tient le contrôle des `.env` (porte dure à l'ouverture, comparaison à la clôture, code de sortie 5), mais relève `headless_shell` **sans en faire une porte** ni juger la RAM de la clôture. La porte `headless_shell` et le jugement « ouverture ET clôture » s'écrivent à l'**étape 0 de la prochaine certification** (copie de `passe.py`, modification **déclarée et comptée**, commitée avant la mesure) : une règle sans l'outil qui la tient est une garde qui ne mord pas tant que cette étape n'a pas eu lieu.

⛔ **UN LOT DOCUMENTAIRE NE COMPTE PAS DANS CES DEUX/TROIS — arbitré par Ko le 09/09/2026,
et ÉCRIT ICI le 09/09/2026 (D283).** Motif de Ko : il ne touche aucun code et **ne peut
dégrader aucune porte**.
⛔ **SANS CETTE LIGNE, LA RÈGLE CI-DESSUS N'EST PAS CALCULABLE.** Au 09/09/2026, **sept**
lots n'étaient pas certifiés (D276 → D282) et **deux seulement portaient du code** : D279
et D282. Lue seule, cette page compte sept, conclut « trois, donc non » et **interdit
tout** — y compris le lot de certification qui lèverait le blocage.
⛔ **ET VOICI POURQUOI ELLE EST ICI, ET PAS SEULEMENT AU BACKLOG.** L'arbitrage a vécu une
journée dans `ZWADJ_BACKLOG.md` seul, sous la mention « à écrire dans la règle **la
prochaine fois qu'on touche `AGENTS.md`** » : la règle dans un fichier, ce qui la rend
applicable dans un autre — très exactement la configuration de **D277**, cette fois sur la
règle qui décide si un lot peut s'ouvrir. **Un report d'écriture sur une règle de blocage
est un report sur la décision d'ouvrir un lot.** Ko a annulé ce report le 09/09/2026.
⇒ **Ce que « documentaire » veut dire, DÉRIVÉ DU MOTIF et non ajouté à côté** : aucun
fichier hors `.md` d'autorité au diff. **Un lot qui touche un harnais, un test, un script
ou une migration COMPTE** — il peut dégrader une porte, donc il tombe sous la règle.
⛔ **AMENDÉ PAR KO LE 13/09/2026 (D292) — `docs/preuves/` NE COMPTE PAS, ET C'EST LA SEULE
EXEMPTION.** Même motif que la règle : aucune porte ne lit une preuve archivée — mesuré le
13/09/2026, **zéro** fichier hors `docs/preuves/` ne cite ce dossier. ⛔ **ET LE CAS QUI BORNE
L'EXEMPTION** : `docker-compose.yml` n'est ni un `.md` d'autorité ni du code applicatif, et il
**peut** dégrader `test:int`, qui dépend du conteneur qu'il décrit — **il COMPTE**. ⇒ **Une
exemption se définit par « aucune porte ne le lit », jamais par « ce n'est pas du code ».**
Détail : section D292 de `ZWADJ_CONTINUITE.md`.
⛔ **`.gitattributes` EST COUVERT — PAR CE QUE FONT SES RÈGLES, JAMAIS PAR SON NOM (Ko, 14/09/2026,
D292).** Il tombe sous l'exemption **tant que chacune de ses règles actives vise `docs/preuves/`** :
il ne peut alors affecter aucun fichier de code. ⛔ **L'amendement est BORNÉ** : une seule règle qui
vise autre chose ⇒ **le lot qui l'introduit COMPTE**. **Contrôle, rejoué par tout lot qui touche ce
fichier — on relit le fichier, on ne se fie pas à son nom :**
```
grep -cvE '^[[:space:]]*(#|$)' .gitattributes                                # lignes actives EXAMINÉES
grep -vE '^[[:space:]]*(#|$)' .gitattributes | grep -cvE '^/?docs/preuves/'   # hors preuves : 0 exigé
```
Les deux nombres se lisent ensemble (D290) : « 0 hors preuves » sur 0 ligne examinée ne dit rien.
⚠ `grep -c` sort en **1** quand il compte zéro : on lit le NOMBRE, pas le code de sortie.
**Calibré le 14/09/2026** — fichier réel **1 · 0** ; une règle `*.ts` ajoutée **2 · 1** ; commentaires
seuls **0 · 0** ; motif ancré `/docs/preuves/…` **1 · 0**.
⚠ Relevé complet et contre-exemple : entrée `[DOC][P2]` du 09/09 dans `ZWADJ_BACKLOG.md`,
et section **D283** de `ZWADJ_CONTINUITE.md`.

⛔ **UN RANG CLOS LAISSE UN ÉTAT NOMMÉ, JAMAIS UNE ABSENCE — arbitré par Ko le 10/09/2026,
ÉCRIT ICI LE MÊME JOUR (D284).** La session qui ferme un rang écrit, dans l'ordre des rangs
(`ZWADJ_CONTINUITE.md`, ~~section D270~~ section « **ORDRE DES RANGS** », titre `##` propre depuis le
22/09/2026 — D300), **ce que devient le rang suivant** : son objet s'il est
arbitré, et sinon, mot pour mot, « **rang suivant : en attente d'arbitrage de Ko** ».
⛔ **POURQUOI CE POINTEUR A CHANGÉ (D300, 22/09/2026, arbitrage de Ko).** L'ordre a vécu trois semaines sous
« ## Session du 31/08/2026 — D270 », et il a coûté trois fois : un pointeur qui tombait 333 lignes au-dessus de
lui et 840 au-dessus du rang courant (mesuré à `0a8235d`, section D300), une reprise qui l'a traversé pour
constater une absence (D283), un vérificateur qui l'a sauté parce qu'il
excluait les sections datées par leur titre (D299). « **Du contenu courant rangé dans une section datée :
c'est l'anomalie racine** » (Ko). ⇒ *Dérivé par la session, pas une parole de Ko* : un contenu courant ne se
range pas sous un titre de session datée — tout outil ou lecteur qui trie par titre le range avec
l'histoire. ⚠ **Le déplacement n'autorise pas à réécrire une section datée** : il est borné à du contenu
courant, sorti en entier, avec un renvoi daté à sa place d'origine.
⛔ **UNE LISTE QUI S'ARRÊTE N'EST PAS UN ÉTAT** : elle se lit comme une route, et elle envoie
recouper — c'est-à-dire exactement ce que le pointeur « l'ordre des rangs dit QUEL lot »
promet d'éviter.
⚠ **LE MOTIF EST MESURÉ, ET IL S'EST PRODUIT DEUX FOIS EN DEUX JOURS.** Le 09/09/2026, une
reprise à froid a suivi ce pointeur, trouvé une liste close au rang 8 — dont les six étapes
étaient faites — et a dû recouper `AGENTS.md` et `ZWADJ_BACKLOG.md` pour établir un prochain
lot qui n'était écrit **nulle part** (D283). Le 10/09, rang 9 clos, **le trou était rouvert** :
le candidat ne vivait plus que dans une incise du rang précédent, et la même reprise a dû
refaire le même recoupement.
⛔ **CE QUE D283 A CORRIGÉ EST L'INSTANCE, PAS LA CLASSE.** Il a inscrit le rang 9 — et un rang
inscrit se referme. Une règle qui exige un **état à la clôture** ne se périme pas au rang
suivant ; c'est la distinction « une liste se périme, une règle non », déjà payée sur la liste
des lots à certifier (rang 7).
⚠ **L'ARBITRAGE DU RANG APPARTIENT À KO** — quatre écritures de cet ordre, aucune par une
session. La session ne choisit donc pas le rang suivant : **elle écrit qu'il est attendu.**
Ne rien écrire n'est pas neutre — c'est la seule forme qui se lit comme une route sans fin. ⛔ *(D340, 03/11/2026 — **LA DÉLÉGATION DE KO CHANGE QUI ÉCRIT LE RANG SUIVANT, PAS LE FOND DE CETTE RÈGLE.** Ko, mot pour mot, dans le chat du relecteur le 02/11/2026 : « je prends que les descision ou y a plusieurs choix judicier et d'autre choix obligatoire, autrement, c'est toi qui prends la meilleurs descision selon tous les paramettre deja mis en place ». Portée confirmée par le relecteur et adoptée par Ko (consigne du rang 44, section 1 a) : **Ko tranche** quand il y a plusieurs choix valables (le produit, ce que voit le client), toute extension du schéma (DR8), ce qui ne se défait pas, ce qui contredit une décision ratifiée, ce qui touche sa base de développement, et ses vérifications visuelles ; **le relecteur tranche** ce qui découle des règles et des précédents déjà posés, l'écrit en décision R-n avec son motif, et Ko peut le défaire ; **une session de code ne tranche rien de cela seule : elle s'arrête et rapporte.** ⇒ Quand le rang suivant relève du relecteur, il s'écrit « **EN ATTENTE DE CADRAGE DU RELECTEUR** » (rang 45, D340) ; « EN ATTENTE D'ARBITRAGE DE KO » reste la forme quand la décision est de Ko. La session, elle, ne choisit toujours pas le rang suivant. Annoté, pas réécrit ; le texte complet est dans `ZWADJ_CONTINUITE.md`, bloc « ARBITRÉ LE 03/11/2026 PAR KO — LE RANG 44 ».)*

⛔ **ET LE POINT D'ENTRÉE D'UN RANG SE RAFRAÎCHIT À CHAQUE AVANCEMENT *ET À SA CLÔTURE* — seconde
moitié de la règle de D282, écrite le 16/09/2026 (D294) parce que la première ne suffisait pas.**
D282 avait posé « le point d'entrée du rang courant se rafraîchit à la clôture de TOUTE SESSION
QUI LE FAIT AVANCER, et jamais *au prochain lot* ». ⇒ **Il manquait le cas où plus rien n'avance.**
⛔ **LA CLÔTURE EST LE SEUL RAFRAÎCHISSEMENT QUI PUISSE ÊTRE OUBLIÉ, PARCE QUE PLUS RIEN NE SUIT.**
Un avancement oublié se rattrape à l'avancement suivant, qui relit le bloc ; une clôture oubliée
n'a pas de suivant — **elle reste telle quelle jusqu'à ce qu'une lecture adverse tombe dessus.**
⚠ **MOTIF MESURÉ, ET IL EST ACCABLANT : LE BLOC QUI PORTE CETTE RÈGLE EST CELUI QUI L'A ENFREINTE.**
Le bloc du **rang 8 (S11-b, CHEMIN DE L'ARGENT)** a été rafraîchi par D279, puis par D282 — la règle
y était **respectée à chaque étape**. Quand D286 a clos le rang le 11/09, **rien n'a été rafraîchi** :
son titre est resté le **seul des huit blocs de rang à ne pas porter « CLOS »**, son sous-titre a
continué d'annoncer « étapes 1→3 sur 6 » au-dessus d'une table à 6 sur 6, et « **CE LOT EST OUVERT
ET À MI-PARCOURS** » est resté en gras. **Cinq jours et deux certifications** plus tard, c'est une
reprise à froid qui l'a vu. ⛔ **Un lot CERTIFIÉ du chemin de l'argent s'annonçait à moitié fait.**
⚠ **ET LA RÈGLE EST ICI, PAS SEULEMENT DANS CE BLOC, POUR LA RAISON QUE L'INCIDENT DÉMONTRE** :
**une règle qui ne vit que dans le bloc d'un rang meurt avec l'attention qu'on porte à ce rang.**
Ce bloc n'est plus relu depuis qu'il est clos — c'est exactement pour cela que sa propre règle n'y
a pas été appliquée. C'est D276 (« ce qui vaut décision s'écrit dans un fichier d'autorité »)
poussé d'un cran : **le bon fichier est celui qu'on lit encore quand le sujet est refermé.**

⛔ **AUCUN LOT HORS DE L'ORDRE DES RANGS — règle de Ko, 23/09/2026, écrite ici le même jour (D302).** Chaque lot
appartient à un rang que Ko arbitre : un rang **neuf**, ou un rang **ouvert** qu'il fait avancer (le rang 17 en a
porté plusieurs). ⇒ **La catégorie « hors rang » est rejetée** — D301, qui s'en réclamait, est devenu le **rang 21**
rétroactivement.
⚠ **MOTIF DE KO, TEL QUEL** : « un lot sans rang n'apparaît pas dans l'ordre ; une reprise qui y lit QUEL lot vient
ensuite ne voit ni qu'il a eu lieu, ni ce qu'il a changé. »
⇒ *Dérivé par la session, pas une parole de Ko* : c'est D284 par l'autre bout — D284 interdit qu'un rang clos laisse
une absence, celle-ci qu'un lot ait lieu sans laisser de trace dans l'ordre. Un lot demandé sans rang nommé : la
session **demande** le rang, elle ne se l'attribue pas (l'ordre n'a jamais été écrit par une session, D284). ⛔ *(D340, 03/11/2026 : « un rang que Ko arbitre » se lit désormais, pour ce que la délégation de Ko du 02/11/2026 confie au relecteur (voir l'annotation de la règle D284, plus haut), « un rang que le relecteur cadre » — la forme « RANG 45 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; ⚠ *dérivé par la session, à confirmer par Ko* : la session lit la délégation à la lettre de son texte, elle ne l'étend pas, et ne s'attribue toujours aucun rang. Annoté, pas réécrit.)*

⛔ **FORME DES ENTRÉES NEUVES DU BACKLOG : PLUS DE PRIORITÉ PAR URGENCE — décision de Ko, 23/09/2026 (D302).**
« Rien ne dort sous “pas urgent”. » Toute entrée écrite **à partir de D302** porte :
- **CE QU'ELLE BLOQUE** — un lot, un rang, une levée de drapeau, un ajout nommé — **ou**, mot pour mot, « **à
  ordonner par Ko** » ;
- son **COÛT, en termes qui se relèvent** : code ou documentaire (compte ou non, D283 amendé par D292), fichiers
  touchés, e2e exigée, cadrage chemin de l'argent, migration, dépendance, « ne mord qu'en production ».
  ⛔ **Aucune durée estimée.**
⇒ **Une classification tirée d'un audit se cite comme la SIENNE** (« P1 de l'audit sécu 09/09 »), jamais comme la
nôtre.
⚠ **Les étiquettes P0-P3 existantes ne bougent pas** : leur sort est une **décision due à Ko**, écrite sous la ligne
du rang en attente, dans l'ordre des rangs de `ZWADJ_CONTINUITE.md`.

⛔ **RELEVER L'ÉTAT MACHINE AVANT TOUTE MESURE DE DURÉE OU D'INTERMITTENCE (D270).**
Trois fois en deux sessions une mesure a renseigné sur la MACHINE et non sur le code,
dont une conclusion publiée puis fusionnée : **la même commande, sur le même arbre,
a rendu une suite entièrement verte en quelques dizaines de secondes, et des dizaines
d'échecs en plusieurs minutes.** ⛔ Les relevés ne sont pas recopiés ici : une durée
sans son état machine est exactement la mesure que cette règle interdit. Ils vivent
dans la section **D270** de `ZWADJ_CONTINUITE.md`, chacun précédé de sa charge.
**« Intermittent » sans état relevé ne veut rien dire.**

⛔ **NE JAMAIS ÉDITER UN FICHIER PENDANT QU'UNE VÉRIFICATION LE LIT (D270)** — 24 échecs
sans signification, puis une conclusion fausse tirée d'eux. ⚠ Et une campagne de N
exécutions écrit dans un **FICHIER**, jamais dans une variable de shell : un rouge
qu'on ne peut plus relire se relance sans être lu.

⚠ **LES PORTES SE RELANCENT APRÈS LA DERNIÈRE MODIFICATION, JAMAIS AVANT.** Une archive a été livrée **rouge au typecheck**, avec une note annonçant « 0 erreur » : la mesure était exacte, des fichiers avaient changé entre la mesure et l'emballage. Une porte mesurée n'est pas une porte verte à la livraison. Corollaire : une archive fautive déjà partagée se **supprime** — un lien mort vaut mieux qu'une archive qu'on extrait par erreur. (D218)

⚠ **UN TEST ÉCRIT DANS LA MÊME SÉANCE QUE LE CODE PEUT VALIDER LA FAUTE.** Deux fois dans cette série : la lecture d'un code d'erreur écrite de mémoire à la racine du corps au lieu de `message.code`, avec un test posant la même enveloppe imaginée — cohérents entre eux, faux tous les deux (D219) ; et le test de l'assistant assertant l'URL poussée contre le contrat de l'**API** au lieu de celui de l'**URL**, vert depuis la livraison sur un budget silencieusement jeté (D228). **Toute forme de donnée qui traverse une frontière (HTTP, URL, base, fichier) se relève d'un appelant existant qui la lit déjà, ou se MESURE.**

⚠ **UN DÉFAUT PEUT NAÎTRE DE LA RENCONTRE DE DEUX CORRECTIONS.** Le CSS déclarait une animation, le JSX était correct, et l'animation n'a jamais joué parce que React réconciliait un nœud stable. Ni la relecture du CSS ni celle du JSX ne pouvait le voir. **Quand un effet dépend du cycle de vie d'un nœud, la garde mesure l'IDENTITÉ DU NŒUD**, pas une classe ni un style — jsdom ne calcule pas les animations. (D222)

⚠ **UNE GARDE PEUT ÊTRE TAUTOLOGIQUE.** Après extraction d'un cœur commun, un test « A rend la même chose que B » ne peut plus rougir si B appelle A. Il se lit comme une garde anti-divergence et n'en est pas une. Retirée **par écrit**, remplacée par une garde de SOURCE. (D223)

⚠ **VÉRIFIER LA PRÉMISSE AVANT DE CODER LA DEMANDE.** Une consigne partait de « ne pas perdre la recherche par mots-clés » ; vérification faite, cette fonctionnalité **n'existait nulle part** — ni dans le contrat public, ni dans le service, ni en base. Coder dessus aurait produit une correction sans objet et masqué la régression réelle. Quand une consigne s'appuie sur un existant, **mesurer cet existant fait partie de la consigne**. (D231)

### Harnais de neutralisation — les exigences (D223, D224, D226, D286)

⚠ **CE TITRE PORTAIT « CINQ EXIGENCES » ET LA LISTE EN COMPTAIT HUIT.** Cinquième de
la série des compteurs figés — après « 18 scripts, 149 cibles », « D1 à D266 »,
« DERNIER NUMÉRO ATTRIBUÉ » et la plage du registre. Même traitement que les quatre
autres : **le chiffre est supprimé, pas mis à jour** — un titre est ce qu'on lit avant
la liste, et annoncer un nombre clos fait arrêter de lire au cinquième point.

- ⚠ **SURVIVRE À UN SIGNAL, pas seulement à une exception.** Un `finally` ne s'exécute pas quand le processus est tué. Deux fois, un harnais interrompu a laissé un fichier **sciemment cassé** dans l'arbre. Exigé : sauvegarde disque **avant** mutation, restauration au démarrage, purge en fin de campagne.
- ⚠ **CHAQUE CIBLE DÉSIGNE SON FICHIER DE TEST.** Sans lui, la campagne dépassait quinze minutes et se faisait tuer. **Une campagne qu'on n'ose plus lancer ne mesure plus rien.**
- ⚠ **L'ASSERTION DE COMPTAGE PROTÈGE DU FAUX POSITIF INVERSE.** Une cible visait UNE occurrence d'un rendu qui en a DEUX : neutraliser une seule branche aurait laissé l'autre produire le bon rendu, et la garde aurait **paru mordre sans rien mesurer**.
- ⚠ **APRÈS TOUTE INVERSION DE DÉCISION, RELANCER LES CAMPAGNES AVANT DE CROIRE LES COMPTEURS DE TESTS.** Une décision inversée périme les cibles qui mesuraient l'ancien comportement. Une suite verte ne prouve rien si les gardes qui la surveillaient ne mordent plus. Arrivé **deux fois**.
- ⚠ **UNE GARDE SUR DU CODE PARTAGÉ SE VÉRIFIE DANS TOUS SES CONSOMMATEURS.** Neutraliser dans `@zwadj/ui` doit faire rougir **client ET pro**. Un rouge d'un seul côté signale que l'autre ne mesure rien.

- ⚠ **UNE ANCRE DE CIBLE SE REVÉRIFIE À CHAQUE REFONTE DU BALISAGE.** Un lot visuel a déplacé un `<p style=…>` vers un `<span>` : l'ancre ne trouvait plus rien, la campagne s'arrêtait sur `ERREUR DE SCRIPT` — comportement voulu — mais **quatre cibles suivantes n'ont pas été jouées**. Une campagne partiellement jouée n'est pas une campagne verte.
- ⚠ **UNE GARDE QUI SE CONTENTE D'UN EXEMPLE CESSE DE MESURER DÈS QU'IL Y EN A DEUX.** Un `toMatch(/lang="ar"[^>]*dir="rtl"/)` écrit quand la page comptait UN passage arabe est resté VERT sous neutralisation le jour où elle en a compté trois : les deux autres le satisfaisaient. Ces gardes s'écrivent en règle **universelle** — *tout* élément qui déclare `lang` déclare sa direction — et se comptent, elles ne se cherchent pas.
- ⛔ **« MUETTE » A DEUX CAUSES OPPOSÉES, ET AUCUNE PORTE NE LES SÉPARE (D286).** Une cible
  qui ne fait pas rougir sa mesure peut signifier *l'assertion est aveugle au défaut* —
  ce qu'une campagne cherche — ou *la mutation n'a jamais été appliquée*. Le second est un
  **remplacement fantôme**, et il **FABRIQUE la preuve que le lot cherche** : on conclut
  « la garde est muette » sur une garde qui n'a jamais été mesurée. Les harnais comptent
  leurs occurrences AVANT de muter ; **aucun ne relit son marqueur APRÈS**. C'est cette
  moitié-là que produit `neutralisation/verifier-mutations.py`, en mémoire, sans rien
  écrire.
- ⛔ **LA FORME DE LA PREUVE EST « ANCRE 1 → 0 **ET** MARQUEUR 1 → 2 » — JAMAIS UNE
  PRÉSENCE (D286, arbitré par Ko).** Pour une **interversion**, le texte de remplacement
  **existe déjà** dans le fichier, à l'autre site d'appel : l'assertion naïve
  « `apres` est dans le contenu » est donc **VRAIE AVANT TOUTE MUTATION**. Un
  « relis ton marqueur après » se satisferait d'elle et ne mesurerait rien.
  ⛔ **ET PAS PAR LA TAILLE.** Cas de calibration, relevé et non supposé : la cible **11**
  de `neutralize-s11b.py` (`Math.min` → `Math.max`) change **ZÉRO octet** — 3 790 → 3 790.
  Un contrôle par `len` l'aurait déclarée NON POSÉE.
  ⚠ **Mesuré le 11/09/2026 sur les 26 harnais** : **11 cibles** ont leur marqueur déjà
  présent, et **11** sont à taille constante. Les deux raccourcis auraient menti onze fois
  chacun.
- ⛔ **MAIS CETTE ARITHMÉTIQUE EST CELLE D'UN SEUL GENRE (D286).** Appliquée à tous, elle a
  rendu **SIX faux négatifs** sur les 26 harnais — **2 suppressions** (`apres` est la chaîne
  VIDE : `count("")` rend `len + 1`) et **4 insertions** (`apres` CONTIENT `avant`, donc
  l'ancre **SURVIT**, et c'est correct). ⚠ **Une seule formule pour trois genres est une
  garde qui accuse à tort — et une garde qui accuse à tort finit ignorée.**
  Chaque genre a son arithmétique : *substitution* ancre → 0 et marqueur `n → n + attendu` ;
  *suppression* ancre → 0, marqueur **sans objet** ; *insertion* ancre → `attendu × k`,
  marqueur **sans objet**.
- ⚠ **UNE CIBLE DEVENUE SANS OBJET SE RÉORIENTE OU SE RETIRE, PAR ÉCRIT.** Quand le décor est passé d'un composant à une image, « le décor disparaît » a cessé d'être la faute possible : c'est devenu « le décor se met à parler » (perte de `alt`). Quatre cibles ont été retirées avec le code qu'elles mesuraient, une réorientée, une ajoutée.
- ⛔ **UN REMPLACEMENT QUI EST UNE SOUS-CHAÎNE DE SON ANCRE NE PEUT PAS SE PROUVER POSÉ ; UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT (D325).**
  Trois occurrences dans un seul lot (W-6, S-6, E-5 de `neutralize-r32.py`) : « marqueur 1 → 1 » — le texte remplaçant se trouve DÉJÀ dans l'ancre, donc
  le compte du marqueur ne bouge pas. ⇒ **le remplacement d'une substitution n'est jamais une sous-chaîne de l'ancre.** ⚠ **Et une cible peut être posée
  sans que rien ne PUISSE rougir** : retirer `toE164` à quatre écrans, ou la première branche de `applyPhoneInput`, laisse **tous** les tests verts
  parce qu'un schéma, ou la branche suivante, rend le même résultat — **mutation équivalente**, mesurée puis retirée avec sa preuve ; un harnais qui
  n'aurait pas LU ces verts aurait écrit « garde muette ». ⚠ **Neuf gardes de ce lot ne rougissaient que par un matcher jest-dom ou une requête
  Testing Library** (D304, D316) : chacune a reçu une assertion NATIVE dans son test — et l'une (`aria-invalid` du champ partagé) **ne rougissait que
  le Pro** : le consommateur Client ne la mesurait pas.
- ⛔ **« × » + TITRE NE PROUVE PAS UNE ASSERTION, ET UN CODE DE SORTIE NON NUL ENCORE MOINS (D304, mesuré sur vitest 3.2.7).** Un plantage (`TypeError`) et un délai dépassé marquent le test « × » exactement comme une assertion ; seule la **première ligne du bloc `FAIL … > <titre>`** les sépare (`AssertionError: …` contre `TypeError: …`, `Error: Test timed out in …`). Une erreur d'import, une collecte à zéro et un crochet en échec ne marquent **aucun** titre : bloc d'échec **de fichier** (`FAIL <f> [ <f> ]`), ligne `Tests` à « no tests » ou « skipped » — **et code de sortie 1 dans tous ces cas**. ⚠ En JUnit, une collecte ratée produit un `<testcase>` **en échec** : compter les cas du JUnit prend « rien n'a tourné » pour « un test a échoué ». Pièces : `docs/preuves/D304/r1/signatures/` ; la lecture exigée sur le chemin de l'argent est au cadrage de R1.
  ⚠ **(D305, mesuré) `.expect(<statut>)` de supertest lève une `Error`, pas une `AssertionError`** — « `Error: expected
  400 "Bad Request", got 200 "OK"` » (`docs/preuves/D305/neutralisation/R23-F5-a-int-reservations.txt`). Un test qui ne
  rougit que par là n'est pas une morsure sous la lecture de R1. ⇒ *Dérivé par la session, pas une décision du
  relecteur* : **sur le chemin de l'argent, un verdict s'écrit par `expect` de vitest** ; et **un titre de test ne porte
  pas le glyphe « × »**, qui marque un échec dans cette sortie (faute n° 1 de D305).
  ⚠ **(D316, mesuré sur vitest 3.2.7) DEUX SIGNATURES DE PLUS, relevées en neutralisant.** (1) vitest **REGROUPE** sous un
  seul message les tests qui échouent de la même façon : plusieurs en-têtes `FAIL … > <titre>` **d'affilée**, PUIS l'erreur ;
  la « première ligne du bloc » est la première qui **n'est pas un en-tête** — lire la ligne suivant l'en-tête a déclaré
  « pas une assertion » une vraie morsure. (2) un matcher **jest-dom** (`toHaveAttribute`…) échoue en `Error: expect(element)…`,
  **pas** en `AssertionError` : sous une lecture fermée, un verdict s'écrit en assertion native (`toBe`…). Pièces :
  `docs/preuves/D316/neutralisation/` ; calibration du lecteur : `neutralisation/neutralize-r25.py`.
- ⛔ **UNE MESURE QUI NE DÉMARRE PAS N'EST JAMAIS UNE MORSURE, ET « EXÉCUTÉS » N'EST PAS « COLLECTÉS » (D312, mesuré sur
  vitest 3.2.7).** `neutralize-available-on-api.py` a compté « ROUGE », ~~à chaque certification depuis le 30/08~~ ⛔ *(D313 :
  **mesuré** à D293, D299 et D310 ; « **mesuré, sur des journaux dont l'attribution à D288 est inférée** » (Ko) ; **inféré** à D275 et D283 —
  section D310. La phrase l'écrivait de toutes, au statut de mesure : D291 ; lecture adverse de D313.)*, une commande
  qui ne se lançait pas (D310). ⇒ Une morsure exige **au moins un test EN ÉCHEC** sur la ligne « Tests » ; sans cette
  ligne, ou sans test exécuté, la mesure est **non démarrée** et le harnais refuse de juger. ⚠ **Sous `-t`, le total entre
  parenthèses compte les tests ÉCARTÉS par le filtre** : « `Tests 25 skipped (25)` », code **0**, AUCUN test exécuté —
  « collectés > 0 » lu sur ce total serait vrai. La quantité est **passés + en échec**. Pièces : `docs/preuves/D312/sondes/`,
  `docs/preuves/D312/meta/`.
- ⛔ **UNE ERREUR DE REQUÊTE DE TESTING LIBRARY N'EST PAS UNE MORSURE, MÊME HORS DU CHEMIN DE L'ARGENT (D352 ; S-192 REFUSÉE par Ko, R-8 de D351).** Un test d'écran qui ne rougit que par `getBy…` / `findBy…` (« Unable to find an element… ») n'est pas une garde : `neutralize-adm2.py` a compté 29 gardes ainsi, par un écart déclaré « à ratifier » (D350) ; Ko l'a refusé, et le lecteur du harnais **ne reconnaît plus cette forme** (elle se lit PAS-ASSERTION, la cible est MUETTE) — le refus est MÉCANIQUE, pas un texte qui s'oublie (D269). Un verdict de présence s'écrit `queryBy…` + `expect(…).not.toBeNull()` : `apps/pro/src/test-support/native-presence.ts` (`elementPresent`, `elementAttendu`) ; les 29 gardes l'ont reçu et la campagne a été rejouée EN ENTIER (84 mordues sur 84, dont les 29, toutes lues en `AssertionError`). ⚠ **Ce que cela ne couvre pas** : les matchers jest-dom posés APRÈS la présence native (affinages : `toHaveTextContent`, `toHaveAttribute`) restent permis et restent dans les six fichiers (backlog).
- ⛔ **UN CONTRÔLE DE PÉRIMÈTRE LOGÉ DANS UN HARNAIS COMPARE LA PLAGE CLOSE DE SON LOT, JAMAIS L'ARBRE D'AUJOURD'HUI (D365).** « Le lot n'a touché aucune ligne d'`apps/api` » est une promesse DATÉE : comparée à l'arbre courant, elle accuse le lot de tout ce qu'un lot ultérieur modifie à bon droit, et **la campagne s'arrête avant toute mesure** (vu : `neutralize-r65.py`, 03/12/2026 ; corrigé sur la plage `28dc35d..7cb68e6`, avec refus d'une plage vide). Pendant le lot lui-même la comparaison à l'arbre reste juste ; **à sa clôture, la borne de fin s'écrit**. ⚠ `neutralize-r61.py`, `r62`, `r63`, `r64`, `r66` et `r67` portent encore la forme ancienne (backlog). ⛔ *(D366 : **PÉRIMÉ** — les six, `r67` compris, sont bornés à la plage close de leur lot et rejoués en entier, tous mordent. Annoté, pas réécrit.)*
## À NE PAS faire
- Ne pas élargir le périmètre au-delà du MVP demandé, même si le design fourni montre plus.
- Ne pas introduire de dépendance lourde sans justification (pas de Redis, pas d'app admin, pas de 2ᵉ provider de paiement au MVP).
  ⛔ *(D320, 01/10/2026 : « pas d'app admin » est **révisé par l'arbitrage de Ko de D318** — « Je veux une page
  d'administration » — ; qu'elle soit une **application séparée** ou une section d'une app existante est la décision D-1,
  due à Ko (`ZWADJ_CONTINUITE.md`, cadrage du rang 28). D318 n'avait pas annoté cette ligne — écart 4 de la lecture
  adverse de D320.)* ⛔ *(D321, 01/10/2026 : **D-1 arbitrée — « a2. Une section `/admin` dans l'app Pro. »** Ko : « Annote
  « pas d'app admin » et la décision « une 4ᵉ application n'est pas justifiée » : elles tiennent. » ⇒ **« pas d'app admin »
  TIENT** : la page d'administration est une section de l'app Pro, pas une application.)*
- Ne pas coder les chemins d'argent sans tests + demande de revue. ⛔ *(D302, 23/09/2026 : toujours vrai. Pour E3, la
  « revue » a désormais la forme ratifiée par Ko — une session adverse ouverte à froid, le relecteur (chat) qui
  décide, le veto de Ko —, et E3 n'est plus codé par Ko : point E3 juste en dessous.)* ⛔ *(D303 : cette forme de
  revue vaut pour **tout lot de code du chemin de l'argent**, pas seulement E3 — décision du relecteur (chat).)*
  ⛔ *(D325 : pour décider la **MÉTHODE** — dont cette forme de revue —, « le chemin de l'argent » se lit désormais par « ce que le lot touche » (décision du relecteur, annotation de la
  portée plus bas) : la méthode **renforcée** couvre le paiement Chargily, ce que le serveur calcule/enregistre/valide comme montant et les changements de statut côté serveur.)*
- ⛔ **NE PAS LIVRER E3 (paiement Chargily) COMME UN LOT ORDINAIRE.** La méthode est **durcie (D126)** et décrite dans `ZWADJ_CONTINUITE.md` → « ⛔ E3 — MÉTHODE RENFORCÉE » : **cinq sous-lots** avec arrêt franc entre chacun, cadrage listant les **modes de défaillance** avant tout code, **toute garde neutralisée pour prouver que son test mord**, **aucune valeur écrite de mémoire** (charges utiles Chargily capturées du bac à sable, aucun montant en dur), **aucune référence gelée** sur le chemin de l'argent (la seule valeur acceptable est zéro), webhook **mince** (signature → dédup → file → 200 : un handler lent fait retenter Chargily et multiplie les courses), **livraison sombre** derrière un drapeau. Un mode de défaillance non listé au cadrage **ne se code pas**.
- ⛔ **E3 — QUI CODE, QUI DÉCIDE, ET LA FORME DE LA REVUE : arbitrages de Ko du 23/09/2026 (D302), À LIRE AVANT DE
  TOUCHER AU PAIEMENT.** Portée : **le lot argent, c'est-à-dire E3, paiement Chargily.**
  1. **Qui code** — Ko, mot pour mot : « **Le lot argent ne sera plus codé par moi mais par Claude Code.** »
  2. **Qui décide** — Ko, mot pour mot : « **Les décisions concernant le lot paiement seront prises par Claude, dans
     mon chat de relecture, avec mon intervention si je vois quelque chose qui cloche.** »
     ⚠ **Ce « Claude » n'est PAS la session qui code : c'est le relecteur du chat.** Sur le paiement, **la session de
     code signale et propose, elle ne décide pas.** Les décisions lui arrivent **par les messages de Ko** et
     s'écrivent « **décision du relecteur (chat), déléguée par Ko le 23/09/2026** », avec leur motif.
  3. **La forme de la revue (« D39 ») — RATIFIÉE par Ko, arbitrage tranché** :
     - une session Claude Code écrit le code E3 ;
     - une **AUTRE** session, ouverte **à froid**, tente de le casser : elle rejoue les modes de défaillance du
       cadrage, neutralise chaque garde neuve, et **ne corrige rien, elle rapporte** ;
     - le relecteur (chat) audite son rapport contre le dépôt et **décide** ;
     - **Ko garde le veto final.**
  ⇒ **D39 cesse de bloquer le code E3.** ⛔ **Reste exigé avant toute ligne de code E3** : **un rang que Ko
  arbitre**, **puis** l'état des lieux et le cadrage du sous-lot (méthode renforcée, D126), **sur lesquels le
  relecteur décide**. ⚠ La pause d'E3c (arbitrage de Ko, 17/08/2026) n'est pas levée par D302 : c'est
  l'arbitrage d'un rang qui la lève.
  ~~⛔ **(D303, 23/09/2026) ET UN FAIT, DÉCLARÉ PAR KO : PAS DE COMPTE CHARGILY EN MODE TEST.** E3b-2 est bloqué
  (« compte bac à sable »), E3c aussi (charges utiles capturées du bac à sable réel), E3d et E3e suivent. ⇒ **E3
  attend sur ce fait, pas sur une priorité** : un rang arbitré lève la pause d'E3c, il n'ouvre ni E3b-2 ni E3c tant
  que ce fait tient.~~ ⛔ *(D304 : et la reprise d'E3 attend AUSSI l'audit de secrets corrigé — décision 5, ci-dessous.)*
  ⛔ **(D307, 25/09/2026) LE FAIT DE D303 EST FAUX — DÉCLARÉ PAR KO** : « le compte Chargily en mode test est le mien :
  les clés du 16/08 en venaient » ; le blocage « compte bac à sable » d'E3b-2 **n'est plus actuel**. ⇒ **E3 attend la
  PAUSE DU CHEMIN DE L'ARGENT**, « et non plus un compte » (Ko) — bloc D307 ci-dessous. Barré, pas effacé (D276).
  ⚠ **« D39 »** : au registre, D39 est « prix par créneau », remplacée par D46 pour le Flux B ; sa dernière phrase —
  « Chemin d'argent ⇒ revue humaine » — est ce que « revue humaine D39 » cite depuis. Précision, pas correction.
  ⚠ **Ce que ces arbitrages NE disent PAS** : ~~ils visent le code **E3**. Les autres chemins critiques (auth,
  concurrence, suppression de compte, tarification hors E3) gardent la règle de revue d'avant — **l'étendre
  appartient à Ko.**~~ ⛔ *(D303 : portée étendue — ci-dessous.)* `CLAUDE.md` (« s'arrêter et demander ») reste
  compatible : la session demande, la réponse arrive par les messages de Ko.
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 23/09/2026 (D303)** — motifs et détail : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D303 :
  - **la forme de revue ci-dessus s'applique à TOUT lot de code du chemin de l'argent**, y compris ceux qui n'ont pas
    besoin de Chargily (audit SOLID 09/09 · F1, F2, F5, F6 — rang 23). ⚠ ~~La décision n'énumère pas ce que couvre
    « chemin de l'argent » au-delà de ces quatre lots — dont la « tarification hors E3 » de la phrase barrée : **à
    préciser par le relecteur**.~~ ⛔ *(D304 : précisé — la règle ci-dessous.)* Auth, concurrence et suppression de
    compte **hors de ce chemin** : aucune décision, la règle d'avant tient ;
  - **R1** : sur ce chemin, une garde n'est prouvée que par une neutralisation dont on a **LU** l'échec — **tests
    collectés > 0 ET assertion en échec** ; un code de sortie non nul, seul, ne prouve rien. **La correction de R1
    dans les harnais du chemin de l'argent bloque la levée du drapeau des paiements** ⛔ *(D304 : et la prochaine
    certification qui compte des cibles de ce chemin — ci-dessous)* ⛔ *(D307 : pendant la pause, plus la
    certification — ci-dessous)* ;
  - **provenance** de chaque sous-lot soumis à la méthode renforcée : **SHA de départ rapporté** à l'ouverture,
    `git diff` depuis lui limité aux **fichiers énumérés au cadrage**, **aucun fichier non suivi hors `a-verser/`**.
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 24/09/2026 (D304)** — motifs et détail : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D304 :
  - ⛔ **PORTÉE DU « CHEMIN DE L'ARGENT » : UNE RÈGLE, PAS UNE LISTE.** En font partie : **(1)** tout code ou
    contrainte SQL qui **calcule, arrondit ou valide un montant** — tarification (celle « hors E3 » comprise),
    `booking-charge`, devis, acompte, échéances, commission, remise D35 ; **(2)** toute **transition** de réservation
    ou de devis qui **ouvre, modifie ou éteint une obligation de payer** — send, revise, convert, accept, decline,
    cancel, expire ; **(3)** le **paiement** lui-même (E3) ; **(4)** les **harnais** qui prouvent les gardes de (1) à
    (3). **N'en fait pas partie** : un affichage qui FORMATE un montant reçu du serveur. **En fait partie** : un aperçu
    qui RECALCULE une règle du serveur (A3). ⛔ **En cas de doute, la session DEMANDE au relecteur avant d'écrire du
    code.** La carte de la règle vers des fichiers est une **pièce datée** (`docs/preuves/D304/carte-chemin-argent/`),
    pas une liste dans un fichier d'autorité ;
    ⛔ *(D311 : **deux branches ajoutées** par le relecteur — (5) la donnée qui entre dans le calcul d'un montant, (6)
    l'instruction de paiement ; ci-dessous, bloc D311.)*
    ⛔ *(D325, 04/10/2026 — **décision du relecteur, déléguée par Ko** : pour décider la **MÉTHODE** d'un lot, cette règle (1) à (6) est
    **REMPLACÉE** par « ce que le lot touche » — **renforcée** : le paiement Chargily ; ce que le SERVEUR calcule, enregistre ou valide
    comme montant ; les changements de statut d'une réservation ou d'un devis côté serveur — **normale, avec UNE règle en plus** : tout ce
    qui affiche, imprime, envoie ou saisit un montant (le montant vient du serveur, jamais recalculé dans le navigateur ; un test prouve que
    le montant affiché, imprimé ou envoyé est celui du serveur, et pour une saisie que la valeur enregistrée est celle saisie). Annoté, pas
    réécrit. ⚠ *Dérivé par la session — à confirmer* : les branches continuent à **classer les cibles d'un harnais** pour les étiquettes de
    R1 (D313). Texte et motif : `ZWADJ_CONTINUITE.md`, méthode renforcée, bloc D325.)*
  - **R1** — portée : ~~les **20** harnais relevés par D303 **et tout harnais neuf** qui mute un fichier de ce chemin~~
    ⛔ *(D313 : **une RÈGLE** — un harnais en fait partie s'il a au moins une cible du chemin de l'argent, branches (1) à
    (6) ; bloc D313 ci-dessous)* ;
    leurs morsures passées ne sont **ni infirmées ni prouvées** ; ~~**la correction BLOQUE la prochaine certification
    qui compte des cibles de ce chemin** (en plus de la levée du drapeau)~~ ⛔ *(D307 : pendant la pause, les
    certifications sont PERMISES — ci-dessous ; le drapeau reste bloqué)* ; par morsure, le harnais garde **les tests
    collectés, le test en échec, la première ligne de son assertion** — pas la sortie entière. Cadrage :
    `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DE R1 » ;
  - ⛔ **L'audit de secrets ne voit pas une clé au format Chargily : cela BLOQUE LA REPRISE D'E3** — tout lot qui
    manipule des clés Chargily. La correction reconnaîtra la valeur **par sa forme**, calibrée sur une valeur
    **synthétique assemblée à l'exécution** — jamais une vraie clé sur le disque.
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 24/09/2026 (D305)** — texte et motifs : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D305 :
  - **une transition du chemin de l'argent s'écrit sous CONDITION de son statut source** — `updateMany` conditionné,
    **compte = 1 exigé** ; à 0, une relecture ne sert qu'à **choisir le code d'erreur** ; les statuts sources sont
    **importés** de la table des transitions ; le contrôle d'avant transaction **n'est pas une garde** (rang 23 : F1,
    F2, F5 ; F5 refusé en **400 `cancelReasonRequired`**, « même état, même requête, même réponse ») ;
  - **F6** : la journalisation d'un échec post-commit **est une garde** — un test l'exige, une cible la neutralise ;
  - **R1** : lecture de la sortie **texte, fermée par défaut** (hors des signatures calibrées par D304, pas de morsure),
    **liée à vitest 3.2.7** (autre version ⇒ le harnais refuse de juger) ; **un délai dépassé n'est jamais une
    morsure** ; **une liste de titres attendus par cible, chacun exigé** ; un **module partagé**, pas une copie par
    harnais ; les harnais nés avant R1 (celui de 23a) jugent au code et sont prouvés par l'échec LU (forme β).
  ⛔ **(D307, 25/09/2026) ARBITRAGE DE KO — PAUSE DU CHEMIN DE L'ARGENT**, mot pour mot : « Elle commence après 23a, son
  second lot (partie B), et la certification qui suivra. Le rang 23 se clôt à cette certification. » — « 23b (F2), 23c
  (F6), R1 et E3 passent au backlog avec pour bloquant “reprise du chemin de l'argent, pause décidée par Ko”. Leur
  reprise sera un rang que j'arbitrerai. » — « E3 attend sur cette pause, et non plus sur un compte. » ⚠ *Dérivé par la
  session, pas une parole de Ko* : la pause couvre par son nom **tout lot de code du chemin de l'argent** ; qui en doute
  demande à Ko. Et un fait : les clés de test Chargily ont été **régénérées par Ko le 25/09/2026** (`[SEC][P0]`, partie
  Chargily close sur sa déclaration ; `GOOGLE_CLIENT_SECRET` reste ouvert).
  ⛔ *(D325, 04/10/2026 — **LA PAUSE SE RÉDUIT AU PAIEMENT EN LIGNE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le
  paiement par carte via Chargily (E3), avec R1 qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des
  demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ ce que la phrase ci-dessus disait de **« tout lot de code du chemin de l'argent »** est
  **périmé** : ces sept points **ne sont plus interdits par la pause** — chacun reste un lot qui attend le rang que Ko lui donne. **E3 et R1
  restent en pause** ; le drapeau des paiements reste bloqué. Annoté, pas réécrit.)*
  ⛔ *(D314, 26/09/2026 : **la certification a eu lieu et elle est PASSÉE** — le rang 23 est clos ⇒ **LA PAUSE DU CHEMIN DE
  L'ARGENT A COMMENCÉ** ; sa reprise est un rang que Ko arbitrera.)*
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 25/09/2026 (D307)** — texte et motifs : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D307 :
  - **23a** : comportement **accepté** (T4, T5 compris) ; il ne se clôt pas avant **23a-2**, qui garde C1 à C5 de D306 ;
    la preuve de 23a-2 **tient lieu de session adverse** : elle rejoue à l'identique les mutations versées par D306, et
    chacune doit faire échouer son titre attendu par `AssertionError`, échec LU ;
  - **R1 pendant la pause** : les **certifications sont permises** ; une morsure du chemin de l'argent non lue s'y écrit
    « **code de sortie seul, non prouvée (R1)** » ; R1 est le **premier lot à la reprise** et **bloque toujours la levée
    du drapeau** ;
  - ⛔ **PRINCIPE DE DIRECTION, qui complète la règle de portée** : une conversion **VERS** le serveur (saisie → valeur
    stockée) fait partie du chemin de l'argent ; une conversion **DEPUIS** le serveur (valeur reçue → texte affiché)
    n'en fait pas partie. **Un harnais se classe par ses CIBLES, jamais par les fichiers qu'il cite.** Classement des
    sept doutes de la carte : pièce datée `docs/preuves/D307/carte/`.
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 26/09/2026 (D309)** — texte et motifs : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D309 :
  - ⛔ **CRITÈRE DES CIBLES, qui complète le principe de direction** : une cible est **DEDANS** si la garde qu'elle
    neutralise **calcule, arrondit ou valide un montant** ; **un montant recopié tel quel dans un message n'en fait pas
    partie** (S11a-7 et S11a-11 : dehors, section D309) ;
    ⛔ *(D311 : **critère trop étroit**, dit par le relecteur — S11a-7 et S11a-11 sont **DEDANS** ; bloc D311 ci-dessous.)*
  - ⛔ **PIÈCES DE CAMPAGNE** : une ligne de la table des portes **cite le dossier versé de SA passe** (horodatage ou
    identifiant de passe) ; toute autre passe versée **se nomme comme telle** — point 11 du critère du rang 9 ;
  - C3 de 23a-2 : écart **accepté** (la consigne reposait sur une prémisse non vérifiée par le relecteur) ; « compte
    d'abord combien de cibles en dépendent » : **première étape de R1**, pas d'écart ; `venues-admin.service.ts` et
    `packages/types/src/venue.ts` : **dedans** (branche 1, ils valident un taux) — déjà sur la carte de D304.
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 26/09/2026 (D311)** — texte et motifs : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D311 :
  - ⛔ **LA RÈGLE DE PORTÉE REÇOIT DEUX BRANCHES** : **(5)** « une donnée qui entre dans le calcul d'un montant (le créneau
    qui alimente `resolveSlotPrice`, le nombre d'invités, les prestations) : la garde qui la transporte jusqu'au calcul en
    fait partie » ; **(6)** « l'instruction de paiement : les montants qu'un message ou un écran présente au client comme
    ce qu'il doit payer. Tant que le paiement est en espèces, la notification EST cette instruction. La correspondance
    montant ↔ libellé en fait partie ; la mise en forme générique d'un nombre n'en fait pas partie » ;
  - **S11a-7 et S11a-11 : DEDANS** — `s11a` entre dans la portée de R1 pour ces deux cibles, et la prochaine certification
    les compte du côté du chemin de l'argent ;
  - la rectification de D308 par D309 : vérifiée, **conforme** (barré et annoté, rien à rétablir).
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 26/09/2026 (D313)** — texte et motifs : tête de « ⛔ E3 —
  MÉTHODE RENFORCÉE », bloc D313 :
  - ⛔ **LA PORTÉE DE R1 EST UNE RÈGLE, PAS LA LISTE DES VINGT** : « un harnais en fait partie s'il a au moins une cible du
    chemin de l'argent, branches (1) à (6) » — *motif* : « la liste venait d'une phrase imprécise de D303 (“ceux qui
    mutent des fichiers du chemin de l'argent”), que `available-on-api` contredit » ; liste barrée, renvoi gardé ;
  - **`available-on-api` sort de la portée de R1** : « ses cibles sont hors du chemin de l'argent. Depuis D312, il lit
    d'ailleurs ses échecs » ;
  - ⛔ **le classement des 209 autres cibles** selon les branches (1) à (6) **BLOQUE LA REPRISE DE R1, pas la
    certification** — *motif* : « le classement change le poids de l'étiquette, pas la validité de la passe » ; à la
    certification, « non prouvée (R1) » là où la carte ou une décision classe la cible ou son harnais dans le chemin,
    « non classée » ailleurs.
  ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 26/09/2026 (D316)** — texte et motif : tête de « ⛔ E3 — MÉTHODE
  RENFORCÉE », bloc D316 :
  - **les défauts 1 et 2 du rang 25 ne sont PAS du chemin de l'argent** : « Le fichier du panneau figure sur la carte pour
    une autre fonction, l'aperçu d'acompte (A3). Le correctif touche la fenêtre de disponibilités et un lien : il ne change
    aucun montant, ni le transport de la date choisie vers le calcul du prix. La pause ne s'applique donc pas. » **Borne** :
    « ce lot ne touche ni l'aperçu d'acompte ni ce transport. S'il le faut, arrête-toi et dis-le. » ;
  - ⛔ **PRINCIPE, qui complète la règle de portée et le principe de direction** : « un changement relève du chemin de
    l'argent **par sa fonction**, branches (1) à (6), **pas parce que son fichier figure sur la carte**. »
    ⛔ *(D325 : les branches (1) à (6) ne décident plus la **méthode** — voir l'annotation de la portée, plus haut ; le principe « par sa fonction, pas par son
    fichier » reste, lui, vrai.)*
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 27/09/2026 (D317)** — texte et motifs : tête de « ⛔ E3 — MÉTHODE
  RENFORCÉE », bloc D317 :
  - **les 182 boutons de date (fiche d'environ 14 500 px) ne sont PAS du chemin de l'argent** : « c'est la présentation des
    choix. La date choisie et son transport vers le calcul du prix ne changent pas. Même borne que D316. Le correctif (un
    calendrier) est à ordonner par moi. » ; ⛔ *(D321 : **ordonné par Ko et fait** — rang 29, calendrier par mois, borne de
    D316 tenue : la ligne `setChosen` est inchangée.)*
  - ⛔ **PENDANT LA PAUSE, un test qui EXERCE un comportement du chemin de l'argent sans le modifier est PERMIS** : « il
    ajoute une garde, il ne change ni montant ni transition. Un défaut du chemin de l'argent qu'il révèle se rapporte ; il ne
    se corrige pas. » ⚠ *Dérivé par la session, pas une parole du relecteur* : une **neutralisation** modifie le code qu'elle
    vise — la décision ne la couvre pas ; le harnais du rang 26 ne mute **aucun** code du chemin de l'argent.
- ⛔ **ARBITRAGES DE KO LE 01/10/2026 (D318) — L'ORDRE DE REPRISE DU CHEMIN DE L'ARGENT.** Mot pour mot : « Le paiement en
  ligne sera dans le produit ; il reste en pause et passe en tout dernier. » ⇒ **La reprise du chemin de l'argent (R1, puis
  23b, 23c, E3) forme le DERNIER rang de l'ordre.** « Les autres points du chemin de l'argent (F7, gestion des devis,
  expiration des demandes, B:728) s'ouvrent un par un quand je les arbitre, sous la méthode renforcée. » ⚠ *Dérivé par la
  session, pas une parole de Ko* : ces quatre points ne sont pas cross-référencés un à un ici — Ko les nommera lui-même à
  leur arbitrage ; la session a seulement repéré des candidats plausibles au backlog (`[API] audit SOLID 09/09 · F7`,
  `E3d-2 — expiration des PENDING`, `ZWADJ_BACKLOG.md:728`) sans les y lier par écrit, faute de certitude suffisante.
  Texte complet, motifs : `ZWADJ_CONTINUITE.md`, section D318 ; ordre des rangs ; bloc de la pause (annotation sous
  l'arbitrage de Ko de D307).
  ⛔ *(D325, 04/10/2026 : **ce que la pause garde est réduit** — 23b, 23c, F7, la gestion des devis, l'expiration des demandes et B:728 **sortent de
  la pause** (arbitrage de Ko, mot pour mot ci-dessus, bloc D307) ; « sous la méthode renforcée » vaut **pour ce que le point touche** (décision du
  relecteur de D325). ⚠ *Dérivé par la session* : de la reprise décrite ici, la pause ne garde que **R1, puis E3** — « le DERNIER rang de l'ordre ».)*
  ⛔ *(D320, 01/10/2026 : **RATTACHÉS, sur consigne de Ko** — **F7** ⇒ `ZWADJ_BACKLOG.md`, `[API]` « audit SOLID 09/09 · F7 —
  les notifications de réservation en arabe partent en français » ; **gestion des devis** ⇒ « Remonter `QuotesSection`,
  démontée par la refonte… » ; **expiration des demandes** ⇒ « Implement pending-request expiration job (pending →
  expired…) via pg-boss » ; **B:728** ⇒ « B4 devra DIRE au pro que le prix saisi… est écrasé dès le premier créneau ».
  ⚠ **`E3d-2` n'en est pas** : il porte sur les intentions de PAIEMENT, pas sur les demandes — la retenue ci-dessus était
  fondée. Correspondance établie contre la table des coûts de D315 : `ZWADJ_CONTINUITE.md`, section D320.)*
- ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 01/10/2026 (D318) — UNE NEUTRALISATION DE MESURE N'EST PAS UN
  CHANGEMENT, MÊME PENDANT LA PAUSE.** « Pendant la pause, une NEUTRALISATION qui mute un comportement du chemin de
  l'argent le temps d'une mesure, puis le restaure (restauration prouvée), est une mesure, pas un changement : elle est
  permise. » *Motif* : « la pause arrête les changements du comportement de l'argent, pas la preuve de ses gardes. Une
  garde sans preuve de morsure n'est qu'une moitié de garde. » ⇒ **Conséquence** : la neutralisation côté CLIENT des
  assertions de `r26` (dont la branche 6, « Acceptée — acompte à régler »), que D317 avait laissée en question, est
  **permise** — elle reste **à ordonner par Ko**, non faite par ce lot. ⛔ *(D321 : **ordonnée par Ko et faite** — cibles
  R26-3 (le libellé de statut du client, dont « Acceptée — acompte à régler ») et R26-4 (sa liste) de
  `neutralisation/neutralize-r26.py` ; restauration prouvée par la vérification de l'arbre au départ et à l'arrivée.)*
- ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 01/10/2026 (D320) — DANS LA PREMIÈRE VERSION DE LA PAGE
  D'ADMINISTRATION, LE TAUX DE COMMISSION EST EN LECTURE SEULE** jusqu'à la reprise du chemin de l'argent. ⛔ *(D325, 04/10/2026 — **LA CONDITION CHANGE, LA DÉCISION NON** : la pause se réduit au paiement en ligne ; « jusqu'à la reprise du chemin de l'argent » ne se lit donc plus « jusqu'à la fin de la pause d'aujourd'hui ». **Rien n'est levé par cette note** : le taux reste en lecture seule et `setRates` non journalisé tant que Ko ou le relecteur n'a pas dit ce que devient la condition — **décision due, avant ADM-1** ; backlog, « Reports du 04/10/2026 — rang 32 ».)* *Motif* : « le
  modifier valide un taux (branche 1, `venues-admin.service.ts`), et le chemin de l'argent est en pause. » ⇒ *Dérivé par la
  session, pas une parole du relecteur* : la page n'appelle **jamais** `PATCH /admin/venues/:id/commission-rate` ; la route
  reste dans l'API, inchangée. ⚠ **Question ouverte au relecteur** : journaliser le réglage des taux modifierait `setRates`
  (branche 1) — en pause ou non ? Texte et motif : `ZWADJ_CONTINUITE.md`, méthode renforcée, bloc D320 ; cadrage du rang 28.
  ⛔ *(D321 : question **répondue** — bloc suivant.)*
- ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 01/10/2026 (D321) — LE RÉGLAGE DES TAUX N'EST PAS JOURNALISÉ PENDANT
  LA PAUSE.** ⛔ *(D322, 02/10/2026 — **mot pour mot**, Ko : « le réglage des taux n'est PAS journalisé pendant la pause ». Cette ligne l'a capitalisée en entier ; même correction dans le bloc D321 de `ZWADJ_CONTINUITE.md`.)* *Motif* : « écrire le journal dans `setRates` change la transaction d'une écriture d'argent (branche 1) : un
  journal en échec annulerait le taux. De plus, la v1 n'appelle pas cette route, puisque le taux y est en lecture seule. »
  ⇒ *Dérivé par la session* : le journal arbitré par Ko (D-8) couvre publier, rejeter, approuver ou rejeter une suppression ;
  `setRates` reste **inchangé**. Texte : `ZWADJ_CONTINUITE.md`, méthode renforcée, bloc D321.
- ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 04/10/2026 (D323) — R1 ET PLAYWRIGHT.** Mot pour mot :
  - « Une assertion Playwright web-first (`expect(...)`) qui expire après ses réessais EST un échec d'assertion, donc une morsure, si l'échec lu montre l'appel `expect` avec l'attendu et le reçu. »
  - « Le délai global d'un test, ou le délai d'une action (`click`, `goto`…), N'EST PAS une morsure. »
  *Motif* : « le délai d'une assertion web-first est sa façon d'évaluer. Elle a interrogé la page, et l'état attendu n'est jamais venu. Le délai d'un test dit seulement que rien n'a conclu. » « Les signatures se RELÈVENT et se calibrent à deux bras avant d'être codées dans les lecteurs de `r25`, `r26` et `r29`, dans un futur lot de code. » « Dans cette certification, R26-2 et R26-4 se vérifient À LA MAIN sous cette règle, sur leur sortie lue. »
  ⇒ *Dérivé par la session, pas une parole du relecteur* : elle **complète** D305 (« un délai dépassé n'est jamais une morsure », écrite sur vitest) sans la contredire ; **aucun lecteur n'est modifié** par cette décision. Texte : `ZWADJ_CONTINUITE.md`, méthode renforcée, bloc D323.
- Ne pas copier le flux "instant-book" du prototype : toujours request-to-book.
- ⛔ **NE JAMAIS LIVRER DU CODE DONT LA PROVENANCE N'EST PAS CERTIFIABLE.** Du code non retracé est apparu **deux fois** dans l'arbre de travail (D232). Devant ce cas : arrêter, le dire, ne pas emballer. Une note de livraison qui annonce « mesuré » sur du code d'origine inconnue est le défaut de D218 en pire. **Contrôle de fin de lot** : le diff livré ne doit contenir que des fichiers attendus, énumérés AVANT l'emballage.

- ⛔ **ET LE CONTRÔLE DE FIN DE LOT VÉRIFIE AUSSI QUE LE DISTANT A REÇU — local et `origin`
  sur le MÊME SHA, vérifié et RAPPORTÉ, sinon le lot n'est pas clos (D288, 12/09/2026).**
  Il vérifiait l'arbre propre et le commit ; **il s'arrêtait là**, et un commit est LOCAL.
  ⚠ **MOTIF MESURÉ, PAS CRAINT** : le rang 11 n'a **pas été poussé** par la session qui l'a
  clos. Il a dormi une nuit en local — dans un dépôt dont toute la doctrine, D276 en tête,
  répète que *rien ne dort en local* — et cela n'a été découvert que le **12/09**, par un
  push qui a emporté **deux** commits au lieu d'un.
  ⛔ **C'EST D276 AVEC UN CRAN DE PLUS.** D276 dit qu'une décision logée dans un message de
  commit n'est lue par personne à la reprise ; ici le fichier d'autorité était juste, il
  était commité, et il restait **invisible au distant**. Un état correct que personne ne
  peut lire ne vaut pas mieux qu'un état faux : une session qui clone ou qui tire ne voit
  **rien** de ce lot.
  ⚠ **ET L'ARBRE PROPRE NE LE DIT PAS** : `git status` rend **vide** sur un dépôt en retard
  de deux commits sur son distant. C'est exactement le contrôle qui se lit comme s'il avait
  regardé — l'audit tronqué de D200, appliqué à la synchronisation.
  ⇒ **Le geste, mécanique** : `git fetch`, puis `git rev-parse HEAD` et
  `git rev-parse origin/main`, et **les deux SHA vont dans le rapport de fin de lot**.

- ⛔ **NE PAS PRENDRE UN NUMÉRO DE DÉCISION DANS UN RÉSUMÉ DE SESSION.** Deux décisions ont été écrites `D233` et `D234` dans **sept fichiers livrés** alors que ces numéros appartenaient déjà à la campagne SOLID/Strategy. Repéré seulement en mettant `ZWADJ_CONTINUITE.md` à jour. Un numéro se prend en lisant le **dernier attribué dans ce fichier**, jamais ailleurs.
## État des lots — au 20/08/2026

⛔ **INSTANTANÉ DATÉ, NON COURANT — AVERTISSEMENT AJOUTÉ LE 08/09/2026 (D280).** La table
ci-dessous **n'est PAS réécrite**, et c'est délibéré : elle dit ce qui était vrai le
20/08/2026, et une table d'état rafraîchie sur place perd la seule chose qui la rendait
lisible — sa date. ⚠ Mais `AGENTS.md` est **importé à chaque démarrage de session**, donc
cette table est vue par tout le monde, tous les jours, alors qu'elle **s'arrête à la
campagne SOLID/Strategy** : elle ignore S11-a (D261), S11-b et tout ce qui suit.
⇒ **L'ÉTAT COURANT NE SE LIT PAS ICI.** Il se lit dans `ZWADJ_CONTINUITE.md` : la section
« PROCHAIN LOT » pour le rang en cours, la section de la dernière session pour ce qui vient
d'être livré et mesuré, et la table du registre pour le dernier numéro de décision.
⇒ **ET QUEL LOT VIENT ENSUITE : la section « ORDRE DES RANGS »** du même fichier — le rang courant
est sa dernière ligne « ⇒ RANG N ». « PROCHAIN LOT » dit **OÙ EN EST** un rang, pas **lequel**
vient (D283 : deux questions, deux endroits). ⛔ *Pointeur AJOUTÉ le 23/09/2026 (D302, consigne de
Ko) : ce bloc ne le nommait pas — relevé par D301 ; aucun pointeur retiré.*
⇒ **ET L'ÉTAT DU PRODUIT, parcours par parcours : une PIÈCE DATÉE**, jamais une table ici (rang 24, D315, arbitrage de Ko :
« un état se périme ») — `docs/preuves/D315/etat-produit/ETAT-PRODUIT.md`, relevé au 26/09/2026 sur `ffd32e9`, **périmé au
premier lot de code**. ⛔ *Pointeur AJOUTÉ le 26/09/2026 (D315).* ⛔ *(D316, 26/09/2026 : **ce premier lot de code a eu
lieu** — la pièce est PÉRIMÉE sur ses trois défauts, réparés au rang 25 ; elle n'est pas retouchée, elle reste datée.)*

| Lot | Objet | État |
|---|---|---|
| R2a→R2e | Correctifs CSS, panneau gauche, flèches RTL, focus, prestations | ✅ livrés |
| R3 | Téléphone mobile, normalisation unique partagée | ✅ livré, **base vérifiée** |
| Q0 | Cadrage machine à états + décisions arbitrées (D159→D167) | ✅ arbitré |
| Q1 | Canal de remise `quotes.sent_via` (ex-C1b) | ✅ livré et mesuré |
| Q2 | Basculement : `SENT` retiré, `convert()` accepte `DRAFT`, entonnoir sur `sentVia` | ✅ **livré, intégration VERTE sur base réelle** |
| Q3a | `CANCELLED` absorbe `DECLINED`, sans reprise de données | ✅ **livré, intégration VERTE** |
| ~~Q3b~~ | ~~Immuabilité en base + écrasement de `revise()`~~ | ❌ **ANNULÉ — décision A** |
| Q4 | Migration : `DROP COLUMN valid_until` | ✅ **livré** — ⚠ non exécuté en bac à sable |
| Q5 | Verrou exclusif à l'ouverture | ⏸ **REPORTÉ (D193)** — le verrou n'a personne à exclure |
| E3a | Cadrage paiement + modes de défaillance + drapeau `PAYMENTS_ENABLED` | ✅ livré et mesuré |
| E3b (socle) | Port de paiement, `Payment` en `PENDING`, décision pure | ✅ livré et mesuré |
| E3b (Chargily) | Adaptateur, session de règlement | ✅ **livré et mesuré** — 12/12 gardes neutralisées |
| E3c | Webhook : signature, déduplication, mise en file (`pg-boss`) | ⏸ **EN PAUSE** (arbitrage Ko, 17/08) |
| Nettoyage dépôt | Secrets hors `.env.example`, résidus, cohérence env | ✅ livré et mesuré |
| Flux Pro par étapes | `walkin-journey` en assistant exclusif | ✅ livré — 14/14 gardes |
| Accueil Client | 8 sections, SSR, sans JavaScript | ✅ livré — 11/11 gardes |
| Retouches visuelles | Rail vertical, devis, carte, pied de page | ✅ livré et mesuré |
| Assistant de filtres | 4 étapes → `/salles`, route dédiée | ✅ livré — 9/9 gardes |
| `availableOn` | Annotation par date, exclusion situation B | ✅ **livré et mesuré** — 10/10 + 12/12 gardes |
| SEO `robots`/`canonical` | Règle `isVariant` + câblage 9 pages | ✅ **livré et mesuré** — 9 tests |
| Point B — 404 | Front localisé + racine + API `ROUTE_NOT_FOUND` | ⚠ **livré ; front JAMAIS rendu en test** |
| Point D — chrome partagée | `@zwadj/ui/journey`, pro + client | ✅ **livré et mesuré** — 7/7 gardes |
| Exclusion situation B | Salles sans créneau retirées si date demandée | ⚠ **zip livré ; application NON confirmée** |
| D227 — hors horizon | Refus explicite, code distinct | ⛔ **NON livré** |
| D228 — `maxPrice` | Budget silencieusement jeté | ⛔ **NON livré — DÉFAUT ACTIF** |
| Lot ③ — assistant | Mode de `/salles`, `?guide=`, accueil 3 champs | ⛔ **NON livrable (D232)** |
| **Campagne SOLID/Strategy** | S0→S7 + R4 (défaut de production) + R5 | ✅ **livrée et mesurée** — 74 gardes rouges, 12 campagnes, intégration 424/424 |

⛔ *(D343, 07/11/2026 : **TROIS LIGNES DE CE TABLEAU SONT PÉRIMÉES OU NON REVÉRIFIÉES** — « Lot ③ — assistant » est **livré par FC-8** (`f4c9256`, intégré par D342) ; « D228 — `maxPrice` » (« NON livré — DÉFAUT ACTIF ») est **périmée** : l'invariant « UNE SEULE AUTORITÉ DE CONVERSION D'UNITÉ (D228) » plus haut dit le contraire, et le repli `maxPriceCents` est retiré par FC-7 (`a2d96f0`) ; « D227 — hors horizon » : état non revérifié par D342. L'instantané du 20/08/2026 n'est PAS réécrit : sa date est ce qui le rend lisible. Annoté, pas réécrit.)*

⚠ **`C1` est ambigu** : il désigne « Flux C, lot 1 — plages de visite » (livré).
Les lots de machine à états sont `Q0`→`Q5`. Correspondance en tête de la section
« Machine à états du devis » de `ZWADJ_CONTINUITE.md`.

### ⚠ DÉCISION A — le versionnement est CONSERVÉ

Pas de déclencheur SQL, pas d'écrasement de `revise()`. Seul l'AFFICHAGE de
l'historique quitte l'écran pro. Conséquence : `chain_id`, `version` et
`parent_quote_id` sont **ACTIVES** — D165 les condamnait, elle est **révoquée**
pour ces trois colonnes. Q4 s'est réduit à `valid_until` seule.

⚠ **D163 reposait sur une prémisse FAUSSE** : elle disait que `Booking` référence
le devis « sans recopier les montants ». Le schéma dit le contraire —
`bookings.base_price_cents` et suivantes sont commentées « *snapshots copiés du
devis à la création* », et E3 facturera sur la RÉSERVATION. Écraser un devis ne
pouvait donc pas changer ce qui serait facturé.

### Statuts LEGACY du devis — lus, jamais écrits

`SENT`, `SUPERSEDED` (Q2) et `DECLINED` (Q3a). **Aucune reprise de données** :
les basculer réécrirait l'histoire pour un gain cosmétique. Conséquence
exécutoire : **l'entonnoir compte `CANCELLED` ET `DECLINED`**
(`QUOTE_LOST_STATUSES`) — sans quoi le compteur des affaires perdues retomberait
à zéro le jour du déploiement, sans erreur et sans test rouge.
⚠ `BookingStatus.DECLINED` n'est **pas** concerné : refuser une demande de
réservation reste un acte distinct.

## Leçons de méthode — répétées, donc consignées

### Campagne DIP/ISP/SRP (S8 → S10b) — 24 au 28/08/2026

- ⛔ **LES HARNAIS VIVENT DANS `neutralisation/`** et se lancent **depuis la racine** :
  `python3 neutralisation/neutralize-xxx.py`. Aucun ne se repère par `__file__` — tous
  leurs chemins sont relatifs au **dossier courant**. Chacun porte une garde qui refuse
  de démarrer si `pnpm-workspace.yaml` n'est pas là, sans quoi un `cd neutralisation`
  produirait « ERREUR DE SCRIPT : 0 occurrence(s) », c'est-à-dire un message qui envoie
  chercher un défaut de code là où il n'y a qu'un dossier.
- ⛔ **UN HARNAIS SE NOMME `neutralize-<lot>.py`, SINON IL NE SERA JAMAIS JOUÉ (D272).**
  `lancer-campagnes.py` ne découvre que ce motif. Un harnais nommé autrement vit dans
  `neutralisation/`, se lance à la main, et n'est plus jamais rejoué par le tri — ni par
  personne. ⚠ Les autres scripts du dossier sont des **instruments** de diagnostic, pas
  des campagnes : `sonde-horloge.py` s'invoque explicitement et ne rend aucun compte de
  gardes mordues.
- ⛔ **UN INSTRUMENT ENTRE AU DÉPÔT, IL NE RESTE PAS DANS UN SCRATCHPAD (D286, arbitré par
  Ko le 11/09/2026).** Un relevé produit par un script qui vit hors de `git` est
  **irreproductible et incontestable** : la session suivante ne peut ni le rejouer, ni
  distinguer un écart de MACHINE d'un écart d'INSTRUMENT. Ce n'est plus une mesure, c'est
  une affirmation datée. ⚠ **Ce n'est pas un cas mais une CLASSE** : trois instruments
  étaient dehors au 11/09 — le vérificateur de mutations, la sonde d'état machine, et
  celui qui a raté la bascule d'alimentation du 09/09.
  ⇒ **Tout instrument versionné porte, dans son en-tête : son mode d'emploi, POURQUOI il
  existe, quels instruments concurrents ont été ÉCARTÉS et sur quelle mesure, et sa
  CALIBRATION.**
- ⛔ **UNE CALIBRATION HÉRITÉE N'EST PAS UNE CALIBRATION (D286).** « Calibré une fois,
  ailleurs, sur une autre machine » ne vaut rien ; « les champs ne sortent pas vides » vaut
  encore moins — **non vide n'est pas juste**. Un instrument versionné **rejoue** sa
  calibration, et il **ABANDONNE** quand un seul cas manque son verdict.
  ⚠ **Et la calibration exige ses DEUX bras.** Un détecteur qui répondrait « 1 » à tout
  passerait le cas positif seul et déclarerait fautif ce qui est sain — l'inverse exact du
  défaut, avec la même conséquence : on cesse de le croire.
- ⛔ **UNE CHARGE DE CALIBRATION ELLE-MÊME BRIDÉE MESURE LE BRIDAGE, PAS L'INSTRUMENT
  (D286).** Mesuré le 11/09/2026 : douze threads occupés n'obtenaient que **3,7 s de CPU
  sur 3 s de mur** là où douze cœurs en offrent 36 — Windows bride les threads de fond
  (`PROCESS_POWER_THROTTLING_EXECUTION_SPEED`), d'autant plus sur batterie. La sonde
  concluait « l'instrument ne sépare pas les régimes » alors que l'instrument était juste
  et que **la charge n'avait pas eu lieu** — un diagnostic qui envoie chercher le défaut à
  l'exact opposé de sa cause. Bridage retiré : **34,2 s sur 3 s**, et le compteur `_Total`
  monte à 100 %. ⇒ **Une calibration vérifie d'abord que son cas connu a bien EU LIEU.**
- ⛔ **UN DÉFAUT D'INSTRUMENT DÉCOUVERT À UN POINT D'ARRÊT ARRÊTE LA MESURE, PAS LE LOT (règle de
  Ko, ratifiée le 21/09/2026 — D298).** Il impose, dans cet ordre : la **recalibration** de
  l'instrument réparé **sur ses bras** — y compris ceux qu'il n'avait pas ; le **REJEU INTÉGRAL** de
  l'étape, calibration comprise, jamais la seule partie qui a échoué ; et l'**écriture du défaut** dans
  la section de la session, avec la sortie brute qui l'a montré. ⛔ **Le lot ne s'arrête que si le
  COMPORTEMENT dément** — c'est-à-dire si, l'instrument réparé et recalibré, l'étape rejouée ne rend
  toujours pas la valeur attendue.
  ⚠ **MOTIF : LE RANG 17, OÙ LA RÈGLE TELLE QU'ÉCRITE AURAIT ARRÊTÉ UNE VALEUR JUSTE.** Le protocole
  commité disait « si l'encadrement ne rend pas V, le lot s'arrête ». L'encadrement rendait 5 000 —
  4 900 passait, 5 100 échouait, quatre configurations sur quatre — et c'était le **LECTEUR** de
  signature qui échouait : il lisait le rapport JSON, où vitest 3.2.7 ne met jamais le message
  d'expiration. Arrêter là aurait été croire l'extracteur plutôt que la sortie brute, l'inverse de
  D275.
  ⚠ **CE QUE LA RATIFICATION CORRIGE AUSSI** : au rang 17, la procédure a été **inventée sur place,
  après le commit du protocole**. Elle est désormais écrite ici, **avant** le prochain protocole —
  un protocole qui porte un point d'arrêt porte cette distinction dès son commit.
  ⇒ **Ce qui sépare les deux cas (dérivé par la session, D275 — pas une parole de Ko)** : le défaut
  est d'INSTRUMENT quand la **sortie brute** porte ce que l'instrument cherchait, ou montre qu'il le
  cherchait au mauvais endroit ; le COMPORTEMENT dément quand c'est la sortie brute elle-même qui
  contredit la valeur attendue.
- ⛔ **UN MINORANT S'ARRONDIT VERS LE BAS, UN MAJORANT VERS LE HAUT (Ko, 21/09/2026, D299)** — jamais au
  plus proche : `mesure-budgets.py` imprimait « ≥ 4962 » pour 4 961,67 (D298). Il n'est pas retouché ici :
  un instrument et sa pièce se corrigent ensemble (D295).
- ⛔ **L'ÉQUIVALENT POWERSHELL DES TROIS LIGNES PYTHON DE D268 :
  `[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false`.** Sans elle les
  glyphes `✓`/`✗`/`⚠` sortent en « ? » à la console et en « � » dès que la sortie est
  **REDIRIGÉE vers un journal** — c'est-à-dire exactement quand elle sert de preuve.
- ⛔ **UNE CIBLE DONT UNE MESURE NE PEUT PAS ROUGIR EST MUETTE PAR CONSTRUCTION.**
  Trois fois dans cette campagne : une mutation de l'ADAPTATEUR déclarée aussi sur la
  mesure du SERVICE (qui bouchonne le port et ne voit rien) ; une mesure pointée sur un
  fichier NON exempté pour tester un plafond qui ne s'y applique pas ; une cible qui
  neutralisait un `if` dont aucune branche ne se déclenche en régime nominal.
  **Avant d'écrire une cible : par quel chemin cette mesure voit-elle la mutation ?**
- ⛔ **`toContain` NE MESURE PAS UNE LISTE.** Une garde assertait
  `toContain("DRAFT")` ; la neutralisation posait `["DRAFT", "CONVERTED"]`, qui contient
  bien « DRAFT ». **Verte.** On compare à l'AUTORITÉ (`toEqual([...quoteAllowedFrom(…)])`),
  jamais à une liste écrite dans le test.
- ⛔ **ÉLARGIR UN TYPE DE RETOUR NE CASSE JAMAIS UN APPELANT** — seul un type rétréci le
  fait. Un découpage d'interfaces peut donc se défaire méthode par méthode, en silence,
  sans qu'aucune porte ne bouge. Ce qui le tient, ce sont des assertions
  `Identiques<ReturnType<typeof crochet>, Interface>` portées par `tsc`, pas par vitest.
- ⛔ **UNE GARDE STATIQUE CHERCHE L'IDENTIFIANT, PAS L'APPEL.**
  `import { useVenues as useVenueCrud }` laisse le site d'appel intact : chercher
  `useVenues(` ne voit rien, chercher `\buseVenues\b` attrape l'import comme l'appel.
- ⛔ **UNE ASSERTION CONDITIONNELLE NE MESURE RIEN.** `if (mock.calls.length > 0) expect(…)`
  est vert quand le chemin a marché, vert quand il a échoué, vert toujours. Écrite puis
  retirée dans le spec de `QuotesService` — avec la raison consignée à la place, là où le
  lecteur cherchera le test manquant.
- ⛔ **UN RELEVÉ NE DOIT JAMAIS SORTIR EN VERT.** `UPDATE_CONSOLE_CEILINGS=1` désactive
  ENTIÈREMENT la garde des sorties console. Une variable restée dans le shell rend toutes
  les portes suivantes vertes **sans rien mesurer** — vécu. Le mode relevé lève désormais,
  et un **pré-vol inversé** dans le harnais abandonne si un run de relevé sort en 0.
- ⚠ **UN PLAFOND SE RELÈVE SUR PLUSIEURS PASSES.** Le compte d'avertissements `act(…)`
  FLOTTE : le même fichier a rendu 1 puis 0, un autre 3 puis 4, sans qu'une ligne bouge.
  Une égalité stricte sur une mesure qui flotte fabrique une suite qui rougit au hasard.
  On gèle le **maximum observé**, dépasser fait tomber, descendre s'imprime.
- ⚠ **`satisfies`, JAMAIS `as unknown as`, pour un double de port.** Avec `as`, un double
  incomplet ou désynchronisé passe ; avec `satisfies`, TypeScript exige les signatures.
  ⛔ Et le cast n'est PAS de la paresse quand la cible est Prisma : ses délégués sont des
  génériques surchargés, `vi.fn()` ne leur est pas assignable. **C'est l'argument du port**,
  pas un défaut de discipline. Le cast reste légitime dans le spec d'un ADAPTATEUR, dont
  le métier est de parler à Prisma et dont on mesure la charge utile.
- ⛔ **UN DOUBLE `vi.fn()` SANS PARAMÈTRE DÉCLARÉ REND `mock.calls[0][0]` INCOMPILABLE**
  (`TS2493`, tuple vide). Chaque bouchon déclare sa charge et son retour.
- ⛔ **UN SQL EXTRAIT SE NETTOIE AVANT D'ÊTRE DÉCOUPÉ.** Un extracteur coupait sur `;`
  puis retirait les commentaires : un point-virgule DANS une phrase française scinde le
  bloc, le fragment perd son `--`, et PostgreSQL répond `syntax error at or near "les"`.
  ⚠ **Et l'extracteur avait été vérifié — avant qu'on modifie le fichier qu'il lit.** Une
  mesure faite une fois ne couvre pas l'entrée qu'on change ensuite.
- ⛔ **UNE FUITE DE CONNEXION DANS UN TEST NE SE VOIT PAS DANS CE TEST** — elle se voit
  dans le suivant, et on cherche au mauvais endroit. Tout client `pg` brut ouvert par un
  spec doit avoir un chemin de fermeture appelé en `finally`, y compris quand l'assertion
  qui précède lève **par conception**.
- ⛔ **`migration-non-empty.int-spec.ts` SE RETARGE À CHAQUE MIGRATION AJOUTÉE.** Il
  applique tout SAUF la dernière, puis vérifie qu'elle n'est pas là. Ajouter une migration
  sans suivre sa sonde le fait échouer sur l'avant-dernière — cinq changements de sonde en
  six lots. Le semis doit produire l'état sur lequel la NOUVELLE migration peut échouer,
  sinon elle s'applique sur du vide et le test est vert et muet.
- ⚠ **`import.meta` : la leçon existait déjà et j'ai récidivé.** Écrit dans un
  `int-spec`, il passe sous Vitest (SWC rend le fichier en ESM) et tombe en `TS1343` au
  typecheck. `__dirname` ferait l'inverse. On passe par `process.cwd()` **et on vérifie
  le chemin**, au lieu d'y croire.
- ⛔ **`noUncheckedIndexedAccess` : indexer par un CALCUL rend `T | undefined`**, même sur
  un tuple `as const`. `TIERS[TIERS.length - 1]` ne compile pas ; `Math.max(...TIERS)` si,
  et dit mieux ce qu'on veut.
- ⚠ **UN REFACTORING QUI EMPORTE UN AVERTISSEMENT EN EMPORTE LA RAISON D'ÊTRE.** Le
  découpage de `VenueProClient` a failli effacer « Topologie A2, volontairement
  asymétrique — NE PAS harmoniser ». Relire ce qu'on remplace, pas seulement ce qu'on écrit.

### Lot S11-a (SRP sur `BookingsService`) — 28/08/2026

- ⛔ **CE QUI COMMANDE UN DÉCOUPAGE, C'EST OÙ LA MESURE POURRA VIVRE.** `BookingsService`
  n'a **aucune spec unitaire** : sa seule mesure demande un PostgreSQL réel. Toute cible
  posée dans ce service était donc muette par construction. Le choix n'a pas été « quel
  découpage est le plus élégant » mais « lequel rend ces décisions neutralisables en
  millisecondes ». **Modules purs**, pas un septième `as unknown as PrismaService` (D258).
- ⛔ **UN LOT DE SRP SE MESURE AVANT ET APRÈS, SINON IL S'AUTO-DÉCERNE SON RÉSULTAT.**
  Premier jet : l'appel écrit en ligne dans `create` **faisait grossir la méthode**
  (136 → 138 lignes exécutables). Le lot ratait son objet et rien ne l'aurait dit. La
  traduction du verdict est passée dans une aide privée — même idiome que la méthode
  voisine — et `create` est descendu à **123**. **On mesure, on n'annonce pas.**
- ⚠ **UN CHIFFRE DE BACKLOG PEUT ÊTRE UNE ESTIMATION.** « `create` pèse 200 lignes sur
  729 » : la mesure dit **189**. Sans gravité ici, mais un lot suivant qui part de ce
  chiffre part d'à peu près. **Recompter fait partie de la reprise.**
- ⛔ **UNE CONSIGNE DE DÉCOUPAGE SE VÉRIFIE CONTRE LES DÉCISIONS DÉJÀ PRISES.** Le backlog
  proposait de déplacer les aides de notification **dans** `booking-notifications.service.ts`.
  Appliqué tel quel, cela obligeait le service à **injecter son propre destinataire** —
  c'est-à-dire à défaire **D63**. Un module pur voisin satisfait les deux. C'est D231
  (« vérifier la prémisse avant de coder la demande ») appliqué à une consigne d'archi.
- ⛔ **DEUX `null` DE SENS DIFFÉRENT NE VOYAGENT PAS DANS LA MÊME VARIABLE.** Ici,
  « créneau introuvable » et « ignore les heures du créneau » (SINGLE_SLOT). Les
  confondre coûte un jour de calendrier. Le second voyage dans un **drapeau nommé**.
- ⛔ **UN ORDRE DE REFUS EST UNE RÈGLE MÉTIER, ET IL SE MESURE SUR UN CAS DOUBLEMENT
  FAUTIF.** Un test qui n'enfreint qu'une règle à la fois est vert quel que soit l'ordre.
  Ici : capacité (400) AVANT date (409) — intervertir enverrait le client changer de
  date au lieu de réduire sa table.
- ⛔ **UNE GARDE DE FUSEAU EST MUETTE SUR UN SERVEUR EN UTC.** Une colonne `@db.Date` lue
  avec `getFullYear()` recule d'un jour à l'ouest de Greenwich — et l'intégration, en
  UTC, ne le voit **jamais**. La spec **épingle `process.env.TZ`** (mesuré : Node 22 le
  prend en compte à chaud) et le **restaure en `afterAll`**, sinon elle contamine ses
  voisines.
- ⚠ **UNE GARDE DE SOURCE PEUT ROUGIR SUR UN COMMENTAIRE.** Le commentaire qui explique
  pourquoi un import a disparu **épelait le jeton** que la garde interdit. Reformulé en
  toutes lettres, avec la raison écrite sur place : une garde qui accuse à tort finit
  ignorée.
- ⛔ **UN RENOMMAGE DE NEUTRALISATION NE DOIT PAS ÊTRE UN PRÉFIXE DU NOM CHERCHÉ**, sinon
  `toContain` reste vert sans rien mesurer. Même famille que la leçon `toContain` de S10b.
- ⚠ **UN ATTENDU ÉCRIT DE MÉMOIRE SE FAIT ENCORE ATTRAPER, MÊME PETIT.** `"Yasmine  Belkacem"`
  contre `"Yasmine   Belkacem"` : `trim()` ne nettoie que les **bords**. La mesure a
  tranché, l'attendu a suivi.
- ⛔ **UN IMPORT MORT PEUT ÊTRE UN PANNEAU INDICATEUR (D263).** Trois imports signalés
  par `eslint` dans le même fichier : deux étaient du mort pur, le troisième
  (`BookingStatus`) désignait un défaut OUVERT — un refactoring l'avait dépouillé de son
  consommateur en remplaçant, ailleurs, l'énumération par une **chaîne littérale sur le
  chemin de l'argent**. **Avant de supprimer un symbole inutilisé, demander où il était
  utilisé avant.** Et s'il désignait quelque chose, écrire le report AVANT de couper.
- ⛔ **UNE EXEMPTION PEUT ÊTRE LA PREUVE QU'UNE GARDE N'EXISTE PAS (D263).** Un
  `eslint-disable` signalé « inutile » n'est pas forcément du ménage : ici, la règle
  exemptée demandait l'information de TYPES et n'était **pas activée du tout**. La
  directive faisait taire un silence. Vérifier la config avant de conclure au ménage.
- ⛔⛔ **« NON MESURÉ » N'EST PAS « NON LANÇABLE » — ET CE LOT A ÉTÉ LIVRÉ ROUGE (D262).**
  Le typecheck API est non concluant sur les FORMES Prisma. Ce constat a été étendu, sans
  que personne l'écrive, en « le typecheck ne dit rien » — et `tsc` n'a **pas été lancé
  du tout**. L'erreur qui a cassé la porte chez Ko était présente en bac à sable **depuis
  le début**, noyée dans 586 erreurs de talon. **On lance l'outil, PUIS on trie.** Deux
  gestes qui rendent le tri possible : renforcer le talon (index de délégués sur
  `PrismaClient` : 586 → 151 erreurs) et **restreindre la mesure aux fichiers sans import
  Prisma** (zéro bruit).
- ⛔ **`Parameters<typeof f>` SUR UNE FONCTION GÉNÉRIQUE EFFACE LE PARAMÈTRE DE TYPE** et
  le remplace par sa **contrainte**. Une aide de test qui s'en sert reçoit `S = Contrainte`
  et perd tout champ concret. **On nomme le type d'entrée exporté par le module**, on ne le
  reconstruit pas depuis la signature.
- ⛔ **UNE FAUTE DE TYPE PEUT ÊTRE TOTALEMENT INVISIBLE À VITEST.** Vérifié, pas supposé :
  sous la mutation qui retire le paramètre de type, la spec reste **15/15 verte** — rien ne
  change à l'exécution. **Toute garde qui ne vit que dans les types exige une mesure `tsc`
  dans le harnais**, sinon elle est muette par construction.
- ⛔ **VÉRIFIER L'ÉTAT DES PORTES À L'ENTRÉE, PAS SEULEMENT À LA SORTIE.** La porte **lint
  était déjà rouge** dans l'archive reçue (trois imports morts laissés par S10b), et
  `AGENTS.md` du dépôt était **périmé de cinq sections**. Deux constats qu'un lot ne
  produit pas mais qu'il doit **relever et rapporter**, sinon il les endosse.

### Campagne SOLID/Strategy (S0→S7, R4, R5) — 20 au 22/08/2026

- **Vérifier que le filet EXISTE avant de s'y suspendre.** Deux lots ont différé la moitié de leur preuve à l'intégration ; cette moitié est revenue muette (D236). Une preuve différée n'est pas une preuve.
- **Un compte de remplacements asserté prouve que la mutation a EU LIEU, pas qu'elle CHANGE quelque chose.** Deux cibles de S5a-0 remplaçaient une expression par une autre de même valeur : comptes justes, mutations inertes, gardes vertes.
- **Une garde qui se relit elle-même ne mesure rien** (D241). Une matrice qui recalcule ses attentes depuis la source qu'elle teste est verte par construction.
- **Une cible sans mesure n'est pas un succès** (D248).
- **Vitest transpile sans typer.** Une spec peut être verte et ne pas compiler : ne jamais conclure d'un vitest ciblé sans repasser le typecheck.
- **`str_replace` insère des LF nus dans un fichier CRLF**, et un fichier neuf naît en LF. Normaliser puis mesurer en octets, dans le fichier ET dans l'archive.
- **Un motif multi-lignes de harnais doit porter `\r\n`**, sinon il ne matche rien — et seul le compte asserté le dit.
- **Sous Windows, `subprocess` ne résout pas `pnpm.cmd`** : passer par `shutil.which`, et imposer `encoding="utf-8"` (cp1252 casse sur la sortie de vitest).
- **`pgrep -f <motif>` se voit lui-même** quand le motif est dans sa propre ligne de commande.
- **Un `finally` ne s'exécute pas quand le processus est tué.** Vu deux fois de plus pendant cette campagne : contrôler l'intégrité de l'arbre APRÈS chaque campagne, pas seulement à la fin.

⚠ **Ne jamais écrire une valeur de mémoire.** Quatre occurrences dans une seule
session : `capacity_min` (supprimée par `20260723090000`), `quotes.updated_at`
(n'existe pas), `venues.owner_id → users` (référence en réalité
`pro_profiles(id)`, D149), et le libellé « Enregistrer la date » (le vrai est
« Enregistrer sans bloquer »). ⚠ **Lire une migration ancienne n'apprend pas
l'état actuel du schéma** — lire `schema.prisma`, ou la base.

⚠ **Un audit de livraison assertit sur les DÉCLARATIONS, commentaires retirés.**
Trois fois une garde a rougi sur le commentaire qui expliquait justement
pourquoi la valeur interdite n'était pas employée (`--accent-ink`, `/compte`,
le rose de la maquette). Retirer les commentaires avant d'assertir — **et
vérifier séparément que l'explication est bien restée**.

⚠ **Vérifier les fins de ligne en OCTETS.** `grep -c $'\r$'` a annoncé « LF »
sur dix fichiers réellement en CRLF, et `read_text()` en Python traduit CRLF→LF
en silence — ce qui a fait passer une vérification de forme à côté d'un titre
coupé en deux. Compter `\r\n` contre `\n` sur les octets.

⚠ **Un fichier neuf naît en LF** : le normaliser avant livraison. Détecté deux
fois par la campagne de neutralisation, pas par relecture.

⚠ **Une garde qui ne mord pas ne prouve rien.** Un test comptait les
`svg[aria-hidden]` : lucide pose cet attribut **tout seul**, l'assertion ne
pouvait pas rougir. Un autre affirmait un compteur **avant** que l'action
mesurée soit rendue. Les deux étaient verts et vides.

### Session des 23 et 24/08/2026 — 404, `maxPrice`, hors horizon, décor

- **Un test de RENDU ne mesure pas qu'on ATTEINT la page.** Deux pages 404 correctes n'ont jamais été rendues pour un visiteur ; monter le composant et lire son titre serait resté vert tout du long. Quand ce qui a cédé est du **routage**, la garde porte sur des noms de fichiers et des chemins.
- **Chercher une phrase par sous-chaîne dans une réponse HTTP, c'est aussi chercher dans ses SCRIPTS.** Une note de livraison a annoncé « layout complet » sur une page dont le HTML rendu était **vide** : la phrase se trouvait dans la charge de streaming. Retirer `<script>`, `<style>` et `<template>` avant d'extraire, et **valider l'extracteur sur une page témoin**.
- **Une valeur « très loin » finit par entrer dans un domaine refusé.** La fixture `2099-06-02`, choisie pour n'être jamais passée, est devenue exactement ce que le nouvel horizon refuse, et faisait tomber trois tests qui ne parlaient pas d'horizon. Les bornes de test se **dérivent** de l'horloge figée et de la constante du code.
- **Arrondir APRÈS avoir testé fait mentir le test.** Deux boîtes exactement jointives sont ressorties chevauchantes d'un demi-pixel : le calcul disait « libre », la sortie disait le contraire. On teste les coordonnées qu'on écrira.
- **Un tirage AVEC REMISE échantillonne un vocabulaire, il ne le couvre pas.** Deux mots n'apparaissaient nulle part, et rien à l'écran ne le disait. Paquet battu, distribué **sans remise**.
- **Indexer une taille sur la mauvaise dimension vide un canevas.** Corps calculés sur la hauteur d'un canevas portrait : 13 mots posés sur 56, le reste refusé faute de largeur. Suivre la **plus petite** dimension.
- **`str.rstrip("0")` sur un nombre rabote aussi les zéros de POSITION.** `100` est devenu `1` sur tous les glyphes d'une image : lettres méconnaissables. Un arrondi s'écrit avec une condition, pas avec un `rstrip`.
- **Une garde peut mesurer la DOCUMENTATION du fichier qu'elle teste.** `expect(svg).not.toContain("<text")` rougissait sur le commentaire expliquant justement pourquoi le fichier n'en utilise pas. Retirer les commentaires avant d'assertir — la règle existait pour les audits de livraison, elle vaut aussi pour les tests.
- **Un bloc inséré sans fin de ligne finale DÉTRUIT la ligne suivante.** La vérification de non-perte l'a attrapé (50 lignes annoncées perdues) avant toute écriture. Une faute qu'on peut rendre impossible se rend impossible : l'outil d'insertion l'assertit désormais.
- **Une contrainte de rendu peut rendre une demande contradictoire, et il faut le dire.** « Une image unique » + « rien derrière le rectangle central » ne tenaient ensemble qu'à condition de calibrer le vide pour les deux aspects extrêmes ; un vide étroit laissait des mots sous les boutons sur mobile, un vide large vidait l'écran de bureau.
- **Retirer un module retire ses gardes, et c'est le résultat attendu.** Seize tests ont disparu avec le générateur qu'ils mesuraient ; les garder aurait voulu dire garder le code. Un compteur de tests qui BAISSE n'est pas une régression s'il est expliqué.
### Notes d'environnement

⛔ **CES NOTES DÉCRIVENT LE BAC À SABLE WEB, PAS TOUS LES POSTES (D268).** Elles
ont été écrites depuis un environnement sans accès à `binaries.prisma.sh` et
sans PostgreSQL, et leur portée n'était pas déclarée — un lecteur les prenait
donc pour des propriétés du DÉPÔT. **Mesuré le 30/08/2026 depuis Claude Code sur
le poste de Ko** : le vrai client Prisma est présent dans
`apps/api/src/generated/prisma/` (47 fichiers, `BookingStatus` en union de
littéraux, identique à `@zwadj/types`), `pnpm --filter @zwadj/api typecheck`
sort en **0**, et `test:int` rend **432/432 sur 35 fichiers** contre un
PostgreSQL réel. ⚠ **La conséquence dépasse Prisma** : c'est D262 une seconde
fois — un empêchement d'environnement se recopie de rapport en rapport bien
après avoir disparu, et couvre exactement ce qu'il prétendait signaler. **Une
note d'environnement porte le nom de l'environnement mesuré, ou elle ment.**

#### Bac à sable web (Claude via archives)

- **`prisma generate` fonctionne HORS LIGNE avec Prisma 7** (générateur `prisma-client`, TypeScript natif) : un `DATABASE_URL` factice suffit, aucun binaire de moteur à télécharger. La porte typecheck API est donc **atteignable** — l'affirmation contraire, faite en début de session du 19/08, était fausse.
  ⚠ **CORRIGÉ LE 23/08/2026 : ce n'est PAS vrai dans tous les bacs à sable.** Mesuré : `prisma generate` échoue en `Failed to fetch the engine file at https://binaries.prisma.sh/… — 403 Forbidden`, ce domaine n'étant pas autorisé en sortie et les moteurs n'étant pas embarqués dans le paquet npm. **Sans client généré, AUCUNE spec de l'API ne se collecte.** Contournement employé : un **talon** dans `apps/api/src/generated/` (répertoire ignoré par git, absent de toute archive, écrasé au premier `prisma:generate`), exposant les types plus deux valeurs (`Prisma.Decimal`, `Prisma.PrismaClientKnownRequestError`). ⚠ Conséquence à déclarer : les **tests unitaires API sont mesurés**, le **typecheck API ne l'est PAS** — types du talon volontairement lâches. Le déclarer NON MESURÉ, jamais vert. Pour lever la limite : autoriser `binaries.prisma.sh` en sortie.
- **`import.meta` est une erreur de compilation côté API** (`TS1343`, tsconfig CommonJS) alors qu'il passe côté client. Pour lire un fichier depuis un test API : `process.cwd()`, vitest s'exécutant depuis `apps/api`.
- **Les scripts de harnais sont en CRLF** comme le reste du dépôt : toute édition programmatique doit le relever **en octets**, pas le supposer.
- **Compteurs de la dernière mesure certifiable** : API **482/44** · client **239/18** · pro **344/27** · i18n **1090 = 1090**.
  ⚠ **Au 24/08/2026** : API **560/50** · client **264/19** · i18n **1093 = 1093**.
  ⚠ **Au 28/08/2026** : API **602/53** · api-client **36/3** · client **287/20** ·
  pro **347/28** · intégration **432/35**. Base de départ API relevée AVANT le lot (**556/50**) pour que le « +4 » mesure quelque chose.
  ⚠ **Après S11-a (28/08/2026, D261)** : API **638/55**, base d'entrée relevée à
  **602/53** avant toute modification.
  ⚠ **`pnpm install --ignore-scripts` SUFFIT pour les specs unitaires API** (772 paquets,
  ~22 s) : argon2 et sharp ne sont pas requis à la collecte. `prisma generate` reste en
  **403** sur `binaries.prisma.sh`, y compris avec `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1`
  — mesuré, ce contournement ne lève QUE la vérification de somme, pas le téléchargement.
  Le talon de `apps/api/src/generated/` reste donc obligatoire, et le **typecheck API
  NON MESURÉ**. ⚠ **Vrai DANS CE BAC À SABLE UNIQUEMENT** — voir l'encadré en tête
  de section : sur le poste de Ko le client est réel et le typecheck sort en 0.
  ⚠ **La porte LINT, elle, est mesurable en bac à sable** et n'était pas relevée jusqu'ici.
- ⛔ **Jamais exécutés en bac à sable** : intégration (PostgreSQL réel), e2e, axe-core, `pnpm build`.
  ⚠ **CORRIGÉ LE 23/08/2026 : `next build` A ÉTÉ EXÉCUTÉ**, plusieurs fois, ainsi que `next start` — c'est ce qui a permis de mesurer les statuts HTTP réels des 404 et de prouver le soft-404. Restent jamais exécutés : intégration (PostgreSQL réel), e2e, axe-core.

#### Poste de Ko (Claude Code local) — mesuré le 30/08/2026

- **Client Prisma RÉEL**, `test:int` et `typecheck` tous deux **exécutables et verts**.
  Les deux limites majeures du bac à sable web ne s'y appliquent pas.
- ⛔ **La console est en cp1252 et faisait LEVER tous les harnais.** Mesuré : le
  premier `✓` imprimé rend `UnicodeEncodeError: '✓' … maps to <undefined>`, avec
  une trace Python qui ressemble à un défaut de harnais — alors que le pré-vol
  venait de passer. **Corrigé pour tout le parc le 30/08/2026 (D268)** : chaque
  script reconfigure `sys.stdout`/`sys.stderr` en UTF-8 dès l'import. Avant ce
  correctif, **aucun harnais n'avait jamais tourné sur ce poste.**
  ⚠ Tout nouveau script de `neutralisation/` doit porter ces trois lignes.
- ⚠ **`grep -c $'\r$'` MENT ICI.** Mesuré sur un fichier neuf réellement en LF :
  grep annonce « 229 lignes CRLF », la lecture en octets dit **0**. La règle du
  dépôt (« compter `\r\n` contre `\n` sur les OCTETS ») n'est donc pas un excès de
  prudence sur ce poste, c'est la seule mesure qui tienne.
- ⛔ **AUCUN COMPTEUR DE HARNAIS N'EST ÉCRIT ICI, ET C'EST DÉLIBÉRÉ (D268).**
  Ce document a porté « 18 scripts, 149 cibles » puis « 19 scripts, 165 cibles » ;
  les deux étaient faux au moment où on les lisait. Le nombre de cibles bouge à
  **chaque lot** — un chiffre figé sur une quantité mouvante se recopie de rapport
  en rapport bien après avoir cessé d'être vrai, et finit par couvrir exactement
  ce qu'il prétendait mesurer.
  ⇒ **Pour l'état courant, LANCER `python3 neutralisation/lancer-campagnes.py`**
  depuis la racine. Il joue les campagnes **en série** — jamais en parallèle,
  chacune MUTE des fichiers sources partagés — et rend le relevé complet
  (mordues / muettes / non mesurées, par campagne). Il ne sort en 0 que si tout
  a été joué ET tout a mordu. Compter ~40 minutes.
  ⚠ Il écrit ses journaux dans `.neutralisation-journaux/`, ignoré par git. ⛔ **Ceux qu'une
  décision cite en sont COPIÉS dans `docs/preuves/<Dnnn>/` (D291)** — sinon la décision n'est pas
  vérifiable.
- ✅ **SUITE PRO : BORNÉE À `maxWorkers: 4`** (`apps/pro/vite.config.ts`, D270) — elle
  n'est **PAS** « intermittente », l'ancien cadrage prenait la CHARGE MACHINE pour le
  mode d'exécution. La clé **MORD** — démontré en la poussant à 1, qui ralentit la suite
  d'un facteur net — et ce qu'elle achète est le comportement **sous charge** : au repos,
  tous les modes sont verts. ⛔ **Les durées comparées ne sont pas recopiées ici** : la
  règle « relever l'état machine » ci-dessus les interdirait. Section **D270** de
  `ZWADJ_CONTINUITE.md`, avec la charge relevée devant chaque mesure.
  ⚠ Reste vrai : `pnpm test` (racine) et `pnpm --filter @zwadj/pro test` ne répartissent
  pas pareil — **ne jamais conclure sur un seul des deux**.
- ⛔ **UNE E2E INTERROMPUE LAISSE SES SERVEURS SUR 3100/3101** (et la mémoire) : la
  suivante meurt en 8 s sur « already used ». Purger node et les ports AVANT.
- ✅ **L'API DE L'E2E EST LANCÉE PAR `nest start`, COMPILÉE UNE FOIS (D317, 27/09/2026).** En
  `nest start --watch`, toute ÉCRITURE d'un fichier de son programme — `apps/api/src`,
  `packages/types/src`, et `packages/i18n/messages/*.json` — la recompilait et la REDÉMARRAIT en
  pleine suite : mesuré, ~2 s de `ECONNREFUSED` par écriture ; une lecture, rien. ⚠ Le client
  (`next dev`) et le pro (`vite`) restent des serveurs de développement, surveillance comprise :
  éditer un fichier pendant une e2e reste proscrit (D270).
- ⛔ **UN `tail -f` (Git Bash) SUR LE JOURNAL DE L'ÉCHANTILLONNEUR L'AVEUGLE (D299, 21/09/2026).**
  `Add-Content` (PowerShell) refuse d'écrire un fichier qu'un `tail -f` tient ouvert : **62 `IOException`,
  aucun échantillon pendant 2 023 s**, toute la fenêtre de `--tout` d'une certification — qui n'a donc
  pas pu porter la marque. **Reproduit sur ses deux bras** (`docs/preuves/D299/outils/reproduire-verrou.sh`).
  ⇒ **Pendant une fenêtre, aucun lecteur sur ce journal** ; le régime se lit à la clôture, par `-Resume`.
  ⚠ Un `tail -f` sur un journal écrit par **Python** (celui des campagnes) n'a rien bloqué : mesuré, complet.
  ⚠ **Et un `tail` lancé en sous-shell d'arrière-plan survit à l'arrêt du moniteur qui l'a lancé** :
  quatre survivaient ; ils se retrouvent par leur ligne de commande (`Win32_Process`) et s'arrêtent à la main.
- ✅ **`pnpm db:down` EST SANS EFFET SUR LES DONNÉES DEPUIS D292 (13/09/2026) — NE PAS L'ÉVITER.**
  `zwadj_pgdata` est monté sur `/var/lib/postgresql`, où postgres:18 range la base : `docker compose
  down` retire le conteneur, **le volume NOMMÉ reste** — mesuré par une table témoin à travers
  `down` puis `up`. ⛔ **`down -v`, lui, supprime les données.** ⚠ Avant D292, le montage sur `/data`
  laissait la base dans un volume anonyme, et c'est `db:down` qui l'a détachée : la faute était le
  montage, pas la commande (section D292 de `ZWADJ_CONTINUITE.md`).
- ⛔ **LA PASSE COMPLÈTE DES PORTES DÉPASSE LA FENÊTRE D'UN APPEL** : la découper, et
  RELEVER la durée de chaque morceau pour dimensionner le suivant. Trois tâches tuées
  ont été lues comme des échecs de suite. ⚠ **Aucun ordre de grandeur n'est écrit ici** —
  « ce n'est qu'un ordre de grandeur » est l'argument qui a laissé passer les autres
  chiffres figés — celui-là même que D268 refuse plus haut dans cette section.
- ⛔ **LIRE LE CODE DE SORTIE DE LA COMMANDE, PAS DE SON ENVELOPPE** : `{ …; } > f` rend
  0 quand la commande dedans a rendu 1.
- ⛔ **VITEST LANCÉ DEPUIS `c:\…` (LETTRE DE LECTEUR EN MINUSCULE) CHARGE REACT DEUX FOIS
  (D360, mesuré le 29/11/2026)** : tous les tests de l'app Pro qui montent `AppProviders`
  tombent en « Invalid hook call » ; depuis `C:\…` ils passent (`staff-gate.test.tsx` :
  12 échecs contre les 4 attendus). L'extension de VS Code ouvre la session en `c:\…` :
  **lancer vitest depuis `C:/…`** — `git rev-parse --show-toplevel` rend `C:/…`, et c'est
  ce que fait le pilote des portes. Sinon les rouges sont sans objet. Cause non établie
  (backlog, « Reports du 30/11/2026 — rang 62 »).

## Migrations — `prisma migrate dev` est INTERDIT

Le schéma repose sur des garanties SQL écrites à la main que Prisma ne sait pas
exprimer, donc ne voit pas, donc propose de SUPPRIMER à chaque `migrate dev` :

- `bookings_no_overlap_accepted_confirmed` (EXCLUDE GiST) — l'anti-double-booking ;
- `visit_bookings_no_double_confirmed` (unique PARTIEL, D59) — l'exclusivité des visites ;
- `pricing_rules_slot_belongs_to_venue` (FK COMPOSITE, B2) — une règle de prix ne peut
  pas pointer le créneau d'une autre salle ;
- `payments_one_paid_per_booking`, `cashback_one_active_per_booking`,
  `account_deletion_requests_one_pending`, `venues_public_list_idx` (uniques et index PARTIELS) ;
- `bookings_venue_timerange_gist`, `availability_blocks_venue_timerange_gist` (GiST) ;
- tous les `CHECK`.
- ⛔ *(D335, 17/10/2026 — **NB-4, annotation par décision du relecteur déléguée par Ko** ; la liste ci-dessus n'est pas réécrite)* **deux objets de plus de L35-3 (D333)** : `quotes_chain_head_fkey` (la clé étrangère COMPOSITE qui recopie année et numéro de la tête de chaîne dans ses révisions) et **`venue_number_seq` avec le défaut de `venues.number`** (la séquence des numéros de salle). `prisma migrate diff` propose de les supprimer — mesuré par la session adverse de D334 (sonde 6, `docs/preuves/D334/session-adverse/sortie-6-derive.txt`, constat DR-C1). Documentaire : cela ne touche aucune mesure.

Une seule exécution de `migrate dev` a déjà détruit la FK composite B2 en base de
développement. La migration générée échoue en cours de route (elle émet
`DROP INDEX` sur un index qui porte une contrainte), et ce qu'elle a supprimé
AVANT l'échec n'est pas rendu.

**Procédure : la migration s'écrit à la MAIN** dans
`apps/api/prisma/migrations/<horodatage>_<nom>/migration.sql`, puis
`pnpm --filter @zwadj/api run prisma:migrate` (= `migrate deploy`, qui applique
sans jamais générer). Tout objet créé en SQL doit recevoir sa déclaration Prisma
quand elle existe (`@@index`, `@@unique`) — sinon c'est une dérive permanente.
⚠ **MAIS un index PARTIEL ne reçoit AUCUN `@@index` nu.** Prisma ne sait pas
exprimer le `WHERE` : déclarer un `@@index` simple créerait un **second** index,
complet celui-là, que rien ne crée en base — une dérive dans l'autre sens. D116 a
livré un commentaire affirmant qu'un `@@index` existait alors qu'il n'existait
pas ; le commentaire disait l'inverse du code, et un relecteur l'aurait cru.

⚠ **`prisma migrate deploy` SORT EN SUCCÈS SANS RIEN APPLIQUER** quand le
schema-engine est absent (environnement hors ligne, `binaries.prisma.sh`
inaccessible). Base restée vide **et** code de retour zéro : le pire des deux
mondes. Toujours vérifier qu'une table attendue existe après une migration, ne
jamais se fier au code de sortie seul.

⚠ **Toute migration se teste sur une base NON VIDE (D123).** `test:int` fait
`DROP DATABASE` et rejoue tout sur du vide : une colonne `NOT NULL` sans défaut,
un `UNIQUE` que les lignes existantes violent, un `CHECK` qu'elles ne passent pas
— aucun ne se voit sur une table vide, tous se voient en production. Le harnais
est `apps/api/test/int/migration-non-empty.int-spec.ts`.
Ce qui n'est pas exprimable (EXCLUDE, partiels, CHECK, FK composite) reste
invisible à Prisma : c'est précisément pourquoi `migrate dev` ne doit jamais
tourner.

⛔ **TOUTE ÉCRITURE SUR LA BASE DE DÉVELOPPEMENT DE KO EST DÉCLARÉE AU RAPPORT DE FIN DE LOT (règle permanente, proposée par le relecteur et adoptée par Ko le 23/10/2026 — D337).** Migration, semis, nettoyage : le rapport donne **la commande, l'heure, l'effet mesuré** (avant et après, relevés sur la base elle-même). *Motif* : la migration `20261022120000_pro_client_records` a été appliquée sur cette base par le lot précédent sans que son rapport le dise ; une écriture que personne ne déclare est un état de la base que la reprise suivante ne peut pas expliquer. ⚠ Une **lecture** n'est pas une écriture, mais elle se dit aussi quand elle sert de preuve. `test:int` travaille sur sa propre base (`DROP DATABASE` puis rejeu) et n'est pas concerné ; `prisma migrate deploy` sur la base de développement, si. Le registre n'a pas de numéro pour cette règle (elle ne renverse rien) ; la première occurrence est la section D337 de `ZWADJ_CONTINUITE.md`.
