# ZWADJ — Atomic Development Backlog (A → Z)

> Exhaustive, ordered, atomic task list. Format: `Phase → Epic → - [ ] task [LABELS] (dep: …)`.
> Labels: `[CLIENT] [PRO] [BACK] [DB] [SHARED] [ADMIN] [INFRA]` · Priority: `[P0]=MVP [P1] [P2] [P3]`.

## Assumptions (updated after design/stack/task audit — supersedes earlier defaults)

- **Repo:** monorepo with pnpm workspaces (`apps/client`, `apps/pro`, `apps/api`, `packages/ui`, `packages/i18n`, `packages/types`, `packages/config`). **No `apps/admin`** — validation/publishing handled via protected endpoints + direct DB access (DBeaver) at MVP scale. ⛔ *(D320, 01/10/2026 : **révisé par l'arbitrage de Ko de D318** — « Je veux une page d'administration » ; application séparée ou section d'une app existante : décision D-1, due à Ko — `ZWADJ_CONTINUITE.md`, cadrage du rang 28. D318 n'avait pas annoté cette ligne.)* ⛔ *(D321, 01/10/2026 : **D-1 arbitrée par Ko — « a2. Une section `/admin` dans l'app Pro. »** ⇒ « No `apps/admin` » **TIENT** : aucune application séparée.)*
- **Frontend (client, public):** **Next.js (App Router, SSR/SSG)** — corrected from Vite CSR for SEO (Google ≈97% share in Algeria). `next-intl` for i18n.
- **Frontend (pro):** React + Vite (SPA, behind auth, no SEO need). i18next for i18n.
- **Backend:** Node.js + NestJS + TypeScript; REST + OpenAPI; validation via Zod/class-validator.
- **DB:** PostgreSQL + Prisma ORM. **No Redis at MVP** — deferred jobs (reminders, hold-expiry, rate limiting) via `pg-boss` on Postgres; migrate to Redis/BullMQ later behind the same interface when volume justifies it.
- **Maps:** deferred from MVP — a static blurred map image + "coming soon" placeholder (FR/AR) on home + search pages. Real Leaflet/tile-provider integration is a v1.1 decision. ⛔ *(D351, 18/11/2026 : **la carte Leaflet est livrée** (rang 53, `par-carte`) ; « a static blurred map image + coming soon placeholder » n'est plus ce que fait le site ; le fournisseur de tuiles de production reste une décision de Ko et BLOQUE le lancement — « Reports du 18/11/2026 — rang 53 ». Annoté, pas réécrit.)*
- **Storage/CDN:** S3-compatible object storage + CDN for media.
- **Infra:** Docker; CI/CD via GitHub Actions; hosting on a VPS/managed container platform; Sentry for errors; Prometheus/Grafana or hosted APM.
- **Payments:** **Chargily only at MVP** (aggregates CIB/SATIM + Edahabia in one integration). BaridiMob deferred — it requires a separate merchant onboarding (Algérie Poste) and is not part of Chargily's aggregation; evaluate as its own integration post-MVP.
- **Email/SMS:** transactional email provider (SPF/DKIM/DMARC configured from day one — see Phase 8). SMS deferred from MVP.
- **Booking model:** venues operate in `single_slot` or `multi_slot` mode with configurable `SlotTemplate`s (name + start/end time) — not a fixed enum. Flow is **request-to-book**, never instant-book. Overlap between `pending` requests is allowed (venue decides manually); overlap between `accepted`/`confirmed` bookings is forbidden and enforced at the DB level (`EXCLUDE USING gist`, btree_gist).
- **Design palette (updated post-Auth, D26 — see AGENTS.md for the authoritative version):** per-app accent, not a single shared color anymore. Client = `#DA3642` (warm coral, AA-verified on pure white only — never as text color on `--bg-2`/`--bg-3`). Pro = `#211C1B` (near-black, passes AA broadly). Zinc remains the shared neutral base in both apps. Any reference to the old single raspberry `#C81E63` or the intermediate `#E8495F` (never shipped) in this document is obsolete — ignore them, as with earlier "gold/cream/Cormorant Garamond" mentions.
- **360° visit (D45, remplace l'hypothèse initiale ci-dessous — Lot A6a) :** visite virtuelle **Matterport**, scan interne (compte UNIQUE Zwadj, 5 premières salles — coût devenu un abonnement unique plutôt qu'un coût par salle, ce qui invalide la note « ~$20/mois/salle » ayant motivé le report initial). Le pro saisit un ID ou une URL de partage Matterport dans le Pro ; `Venue.matterportModelId` (nullable, `@unique`) porte l'identifiant canonique côté Zwadj. Aucun éditeur de tour maison, aucune dépendance à Pannellum/Photo Sphere Viewer. *(Hypothèse initiale, périmée : one 360° photo per venue, pan/zoom, no linked navigation, free lightweight viewer library, no Matterport — un tour multi-photos liées avait ensuite été livré au Lot A4 sous D34, lui-même remplacé par ce qui précède.)*
- **Venue services (prestations):** each venue defines its own services with a `pricingType` — `fixed`, `per_guest`, `tiered`, or `per_unit`. No free-form pricing formulas at MVP; these 4 types cover the real cases (e.g. in-house catering priced per guest, decoration priced by tier).
- **Commission:** variable **1–5% per venue**, set and adjusted by Zwadj admin only (not the pro, not automatic) via a protected endpoint. Snapshotted onto each `Commission` record at booking time so later rate changes don't retroactively affect past bookings.
- **Visits:** a fully separate booking system from party reservations — its own `VisitAvailability`/`VisitBooking` models, no DB exclusion constraint, **auto-confirmed on creation** (no venue approval step). The venue is notified and can cancel/contact the client directly for conflicts.
- **Anti-leakage incentive:** paying the deposit online gets an automatic **−1000 DA discount**. Paying cash on-site and submitting a receipt gets a **1000 DA cashback after Zwadj verifies with the venue** — but a cashback claim is only ever accepted if a real `Booking` (status pending+) already exists for that client/venue; never awarded without a prior Zwadj-tracked request. Either way, the 1000 DA comes out of the venue's owed commission, never Zwadj's own funds — mathematically safe as long as `commissionRate × venue price ≥ 1000 DA`, which holds at the stated 1% minimum rate and 100,000 DA minimum venue price (break-even in the absolute worst case, never a loss).
- **Client navigation:** full nav kept visually (Accueil, Salles, Prestataires, Inspirations, Mes outils, Communauté) to match the design, but only **Accueil** and **Salles** are functional at MVP — the other four are rendered as **non-interactive `<span>`s marked "Bientôt"**, outside the tab order — ⚠ **deliberate deviation (lot UI-N1)**: wiring them without pages would produce 4 × 404, which is *worse* than an absence (the visitor assumes a breakage, not a work in progress). No placeholder page was built. "Connexion/Inscription" becomes "Mon compte" once authenticated.
- **Offline-first** applies primarily to the **Pro** app; Client app gets a lighter PWA cache.

---

## PHASE 0 — Pre-project

### 0.1 Decisions & accounts
- [ ] Write a one-page architecture decision record (ADR) confirming the stack [SHARED][P0]
- [ ] Confirm monolith-modular API + separate frontends decision in an ADR [SHARED][P0]
- [ ] Create the version-control account/org and a private repo [INFRA][P0]
- [ ] Create the hosting/cloud account [INFRA][P0]
- [ ] Create the object-storage/CDN account [INFRA][P0]
- [ ] Create the transactional email provider account [INFRA][P0] ⛔ *(D336, 23/10/2026 : **annotée, pas recréée** (consigne v3, section 8) — section 5 : « Pilote minimum : 41 à 45, plus le compte fournisseur e-mail (tâche de Ko, déjà au backlog) » ; l'envoi réel est **L36-9** (DR7) ; **MS-5** (transferts à l'étranger, loi 18-07 art. 44) le concerne.)*
- [ ] Create the SMS gateway account (Algeria-capable) [INFRA][P1]
- [ ] Create the error-tracking (Sentry) account [INFRA][P1]
- [ ] Create a Chargily Pay merchant/sandbox account [INFRA][P0]
- [ ] Request CIB/SATIM e-payment onboarding info [INFRA][P1]
- [ ] Request Edahabia / BaridiMob acceptance requirements [INFRA][P1]
- [ ] Register a staging domain and a production domain [INFRA][P1]
- [ ] Define environment naming (dev/staging/prod) in an ADR [INFRA][P0]
- [ ] Define branching strategy (trunk-based or GitFlow) in CONTRIBUTING.md [SHARED][P0]
- [ ] Define commit-message convention (Conventional Commits) [SHARED][P0]
- [ ] Define semantic-versioning policy for packages [SHARED][P2]

---

## PHASE 1 — Repo initialization & tooling

### 1.1 Repo & workspace
- [ ] `git init` and push initial empty commit [INFRA][P0]
- [ ] Add root `.gitignore` (node, env, build, OS files) [INFRA][P0]
- [ ] Add `.gitattributes` (line endings, lockfile diff) [INFRA][P2] — ⚠ **(14/09/2026, D292)** le fichier existe et ne vise que `docs/preuves/` ; une règle de fins de ligne ou de lockfile viserait **autre chose**, donc **le lot qui l'ajoute COMPTE** (clause bornée, `AGENTS.md`, bloc D283)
- [ ] Initialize pnpm workspace (`pnpm-workspace.yaml`) [INFRA][P0]
- [ ] Create root `package.json` with workspace scripts [INFRA][P0]
- [ ] Create folders `apps/` and `packages/` [INFRA][P0]
- [ ] Add `.nvmrc` / `engines` to pin Node version [INFRA][P0]
- [ ] Add root `README.md` (project overview, run instructions) [SHARED][P0]
- [ ] Add `LICENSE` file [SHARED][P2]
- [ ] Add `CONTRIBUTING.md` (branching, commits, PR rules) [SHARED][P1]

### 1.2 Code quality tooling
- [ ] Install and configure TypeScript at root (`tsconfig.base.json`) [SHARED][P0]
- [ ] Install ESLint + shared config in `packages/config` [SHARED][P0]
- [ ] Install Prettier + shared config [SHARED][P0]
- [ ] Add `.editorconfig` [SHARED][P1]
- [ ] Install Husky and init git hooks [INFRA][P1]
- [ ] Add lint-staged pre-commit hook [INFRA][P1]
- [ ] Add commit-msg hook validating Conventional Commits [INFRA][P2]
- [ ] Add root scripts: `lint`, `format`, `typecheck`, `test`, `build` [SHARED][P0]
- [ ] Ajouter le greffon `react-hooks` à la configuration ESLint de `packages/ui` [SHARED][P1] — le paquet héberge désormais de vrais hooks (`useDismissLayer`) sans AUCUNE règle react-hooks. Deux directives `eslint-disable-next-line react-hooks/exhaustive-deps` y ont cassé le lint en A11a (« Definition for rule was not found »), faute de greffon. Correctif de configuration à part entière, jamais glissé dans un lot fonctionnel

### 1.3 Shared packages scaffolding
- [ ] Scaffold `packages/types` (shared TS types/contracts) [SHARED][P0]
- [ ] Scaffold `packages/config` (eslint/tsconfig/tailwind presets) [SHARED][P0]
- [ ] Scaffold `packages/ui` (component library) [SHARED][P0]
- [ ] Scaffold `packages/i18n` (translation infra) [SHARED][P0]
- [ ] Scaffold `apps/api` (NestJS) [BACK][P0]
- [ ] Scaffold `apps/client` (Next.js, App Router) [CLIENT][P0]
- [ ] Scaffold `apps/pro` (Vite React TS) [PRO][P0]
- [ ] Verify cross-package imports build correctly [SHARED][P0]

---

## PHASE 2 — Shared foundations

### 2.1 Design tokens & UI library
- [ ] Extract color tokens from prototype (zinc neutrals + raspberry accent `#C81E63`; rename any `--gold*` variable to `--accent*`) [SHARED][P0]
- [ ] Define typography tokens (Readex Pro, scales) [SHARED][P0]
- [ ] Define spacing, radius, shadow, z-index tokens [SHARED][P0]
- [ ] Configure Tailwind (or CSS vars) with tokens in `packages/config` [SHARED][P0]
- [ ] Load web fonts (self-host or CDN) with FR/AR subsets [SHARED][P0]
- [ ] Build `Button` component + variants + states [SHARED][P0]
- [ ] Build `Input`, `Select`, `Textarea`, `Checkbox`, `Toggle` [SHARED][P0]
- [ ] Build `Slider` (range) component [SHARED][P0]
- [ ] Build `Card`, `Badge`, `Tag`, `Avatar` [SHARED][P0]
- [ ] Build `Modal`/`Dialog` + focus trap [SHARED][P0]
- [ ] Build `Drawer`/`Sheet` (mobile filters) [SHARED][P1]
- [ ] Build `Tabs`, `Accordion` [SHARED][P1]
- [ ] Build `Toast`/notification component [SHARED][P1]
- [ ] Build `Skeleton` loading component [SHARED][P1]
- [ ] Build `EmptyState` component [SHARED][P1]
- [ ] Build `ErrorState` component [SHARED][P1]
- [x] Build `Spinner`/loader component [SHARED][P0] — `BrandLoader` = variante ANIMÉE du logo (D44), pas un spinner générique. UN SEUL sous-chemin SVG (un second `M` ferait deux serpents, le motif de tirets se réinitialisant par sous-chemin). Zéro JS, zéro dépendance. `prefers-reduced-motion` traité APRÈS la règle globale, avec `opacity: 1` reposé
- [x] Build `AccountMenu` (rond à initiales + menu déroulant accessible) [SHARED][P0] — Lot A11a : `aria-haspopup`/`aria-expanded`, `role=menu` SANS `aria-modal`, fermeture au focus sortant via `relatedTarget`. `initialsOf` itère par POINT DE CODE (`mot[0]` couperait un caractère hors BMP ou une ligature arabe)
- [x] Extract `useDismissLayer` (Escape, piège de focus, focus d'entrée, restitution au déclencheur) [SHARED][P0] — Lot A11a : partagé par `ConfirmDialog` et `AccountMenu`, un seul piège de focus dans le dépôt. `restoreFocusRef` ajouté au correctif A11a — la restitution de focus ne peut pas reposer sur `document.activeElement` seul : sur macOS, cliquer un bouton ne lui donne pas le focus
- [x] Utilitaire `.sr-only` [SHARED][P0] — **introduit par A9** (description masquée de l'unité monétaire, D43) et **réutilisé par A12** : intégrer A12 sans A9 afficherait « Chargement… » à l'écran
- [ ] Build `Pagination` component [SHARED][P1]
- [ ] Build `DatePicker`/calendar primitive [SHARED][P0]
- [ ] Build `Rating` (stars) component [SHARED][P1]
- [ ] Set up Storybook for `packages/ui` [SHARED][P2]
- [ ] Write stories for each component [SHARED][P2]

### 2.2 Internationalization & RTL
- [ ] Install i18n library (e.g. i18next) in `packages/i18n` [SHARED][P0]
- [ ] Create `fr` and `ar` namespace structure [SHARED][P0]
- [ ] Create i18n provider + hook export [SHARED][P0]
- [ ] Implement language detection + persistence [SHARED][P0]
- [ ] Implement `dir` (ltr/rtl) switching on `<html>` [SHARED][P0]
- [ ] Add RTL-aware logical CSS properties convention [SHARED][P0]
- [ ] Build DZD currency formatter (FR/AR digits) [SHARED][P0]
- [ ] Build date/time formatter with timezone (Africa/Algiers) [SHARED][P0]
- [ ] Build number/percent formatter localized [SHARED][P1]
- [ ] Add a missing-translation reporter (dev warning) [SHARED][P2]

### 2.3 Shared API client & contracts
- [ ] Define shared DTO/types in `packages/types` (User, Venue, Booking…) [SHARED][P0]
- [ ] Build typed HTTP client wrapper (fetch + interceptors) [SHARED][P0]
- [ ] Add auth-token attach/refresh interceptor [SHARED][P0]
- [ ] Add error-normalization layer [SHARED][P0]
- [ ] Configure TanStack Query defaults (retry, stale time) [SHARED][P1]

---

## PHASE 3 — Database & data model

### 3.1 Setup
- [ ] Add PostgreSQL service (Docker compose for dev) [DB][P0]
- [ ] Install Prisma in `apps/api` [DB][P0]
- [ ] Configure Prisma datasource + env URL [DB][P0]
- [ ] Enable `btree_gist` PostgreSQL extension (required for the overlap-exclusion constraint, see 3.4) [DB][P0]
- [ ] Install `pg-boss` in `apps/api` for deferred jobs (reminders, hold-expiry, rate limiting) — no Redis at MVP [BACK][P0]

### 3.2 Schema — identity & access
- [ ] Model `User` (id, email, password_hash, role, locale, status, timestamps) [DB][P0]
- [ ] Model `Role`/permissions (or enum + policy table) [DB][P0]
- [ ] Model `Session`/`RefreshToken` [DB][P0]
- [ ] Model `EmailVerificationToken` [DB][P0]
- [ ] Model `PasswordResetToken` [DB][P0]
- [x] Model `ProProfile` (links user → business) [DB][P0] — étendu Lot A10 : `phone2` nullable (D38, un seul numéro reste obligatoire)
- [x] Model `AccountDeletionRequest` + `AccountDeletionArchivedVenue` + enum `AccountDeletionStatus` [DB][P0] — Lot A10 : index unique PARTIEL `WHERE status='PENDING'` en SQL manuel — prouvé en base : 409 sur une seconde demande en attente ; table fille pour la trace d'archivage (D41), pas un tableau scalaire
- [x] Model `EmailChangeToken` (userId, newEmail, tokenHash, expiresAt, usedAt) [DB][P0] — Lot A10 : table SÉPARÉE d'`EmailVerificationToken` (sinon un même token signifierait deux choses, et la règle « un seul lien valide à la fois » ferait s'annuler les deux flux)

### 3.3 Schema — venues & vendors
- [x] Model `Wilaya` and `City` (with GPS) [DB][P0] — Flux A / Lot A1, seed réel 58 wilayas + 23 villes Alger
- [x] Model `Venue` (name FR/AR, capacity **max seule — D36/Lot A9, `capacity_min` SUPPRIMÉE par migration**, base price, coords, **publicationStatus: draft/pending/published**, bookingMode: single_slot/multi_slot, **commissionRate: decimal 1–5%, set per-venue by Zwadj admin, not client-facing**) [DB][P0] — étendu Lots A2/A3 : `status` (D33, visibilité pro), `deletedAt` (soft delete), `cashbackRateBps` (D35, 0–commissionRate). ⚠ A9 : le CHECK `venues_capacity_valid` portait sur les DEUX colonnes — retiré puis REPOSÉ sur `capacity_max > 0`, sinon `DROP COLUMN` l'aurait emporté en silence
- [x] Model `VenuePhoto` (url, order, alt FR/AR) [DB][P0] — étendu `thumbUrl` (A4)
- [x] ~~Model `VenuePhoto360` (single equirectangular photo per venue...)~~ **PÉRIMÉ, voir D34 puis D45** : le tour multi-photos liées (`VenuePhoto360` + `VenuePhoto360Link`, livré au Lot A4 avec 3 renforts SQL — FK composites anti-inter-salles, CHECK photos distinctes, index unique `LEAST/GREATEST`) a lui-même été **supprimé** au Lot A6a, remplacé par `Venue.matterportModelId` (nullable, `@unique`) — vérifié en base réelle : zéro table, zéro contrainte, zéro index résiduel portant `360`
- [x] Model `Amenity` and `VenueAmenity` join [DB][P0] — Flux A / Lot A1 (seed 23 entrées) + Lot A3 (assignation pro, filtre public)
- [ ] Model `VendorCategory` (16 categories — **"Bientôt" placeholder page at MVP, not a browsable directory**; keep the model for when it's activated) [DB][P2]

### 3.4 Schema — availability, slots & pricing
- [ ] Model `SlotTemplate` (per venue: name FR/AR, startTime, endTime — customizable, seeded with 3 standard examples: après-midi court, après-midi standard, soirée) [DB][P0]
- [ ] Add PostgreSQL **`EXCLUDE USING gist`** constraint (btree_gist) on venue + date + time-range, scoped to `status IN ('accepted','confirmed')` — this is the DB-level double-booking guarantee, not an application check [DB][P0]
- [ ] Model `PricingRule` (season, weekday, holiday multiplier — applies to the venue's base price only, not services) [DB][P0]
- [ ] Model `Holiday` (Algerian public/religious holidays) [DB][P1]
- [ ] Model `Service` (per venue: name FR/AR, description, **pricingType: fixed / per_guest / tiered / per_unit**) [DB][P0]
- [ ] Model `ServiceTier` (for `tiered` services: label FR/AR + price — e.g. standard/premium/luxe) [DB][P0]
- [ ] Model `ServicePricing` — **separate table from `Service`** (one-to-one, `serviceId` unique), for `fixed`/`per_guest`/`per_unit` values (unit label + optional min/max for `per_unit`); a `tiered` service has no row here, its prices live in `ServiceTier`. The match between `Service.pricingType` and which mode is filled is an **application-level guarantee** (covered by tests), not a DB constraint across two tables — a deliberate, documented exception to "garanti par la BDD" [DB][P0]
- [ ] Model `PromoCode` [DB][P2]

### 3.5 Schema — visits (separate from party bookings — no overlap, no DB exclusion constraint needed)
- [ ] Model `VisitAvailability` (per venue: day-of-week + time ranges dedicated to visits, fully independent from `SlotTemplate`) [DB][P0]
- [ ] Model `VisitBooking` (venue, client, date, time, status: confirmed/cancelled — **auto-confirmed on creation, no venue approval step**) [DB][P0]

### 3.6 Schema — bookings, quotes, payments, commission & cashback
- [ ] Model `Booking` — **single model, no separate `BookingRequest`**: one row traverses `status: pending/accepted/declined/expired/confirmed/cancelled` from creation to completion (venue, client, date, slotTemplate/custom time range, guests, **paymentMethod: online/cash**, totals) [DB][P0]
- [ ] Model `BookingService` (selected service + resolved price at time of quote — snapshot, since `Service`/`ServiceTier` prices can change later) [DB][P0]
- [ ] Model `Quote` (snapshot of pricing, including guest count used for `per_guest` services) [DB][P0]
- [ ] Model `Payment` (provider=Chargily, amount, status, ref, idempotency key, **discountApplied: 1000 DA if online**) [DB][P0]
- [ ] Model `Commission` (bookingId, **rate snapshot from Venue.commissionRate at booking time**, amount, status) — **assiette = le prix de base de la salle résolu à la date (avec règles saisonnières), JAMAIS le total incluant les prestations** — P0: without this the revenue/GMV KPI is unmeasurable at launch [DB][P0]
- [ ] Model `CashbackClaim` (bookingId, receiptUrl, status: pending_review/verified/paid/rejected, verifiedWithVenueAt) — **for the cash-payment 1000 DA reimbursement flow, requires an existing `Booking` with status pending+ — never awarded without a prior Zwadj request** [DB][P0]
- [ ] Model `Invoice`/`Receipt` [DB][P1]
- [ ] Model `Refund` [DB][P1]

### 3.7 Schema — engagement & ops
- [ ] Model `Review` + `ReviewModeration` [DB][P1]
- [ ] Model `Favorite` (client ↔ venue) [DB][P2]
- [ ] Model `Notification` + `NotificationPreference` [DB][P1]
- [ ] Model `AuditLog` (actor, action, entity, before/after) [DB][P1] ⛔ *(D320 : le MODÈLE existe depuis la migration initiale (`20260707000000_init`) ; **0 écrivain** dans `apps/api/src`, relevé le 01/10/2026 — journal des actions admin : décision D-8, due à Ko ; cadrage du rang 28, § 2.e.)* ⛔ *(D349, 17/11/2026 : **le journal des actions admin est ÉCRIT** (D-8, ADM-1, rang 51) — publier, rejeter une salle, approuver et rejeter une suppression de compte écrivent UNE ligne dans la transaction de l'action ; `user.promote_admin` pour le script du premier admin ; `quote.promote` et le personnel (D341) étaient déjà écrits. **Restent hors journal** : le réglage des taux (R-1, MD-ADM-17), les transitions de réservation, la vérification du cashback. Annoté, pas réécrit.)*

### 3.8 Migrations, indexes, seeds
- [x] Add unique index on `User.email` [DB][P0] — migration initiale ; ⚠ Lot A10 : c'est cette contrainte qui tranche l'unicité à la CONSOMMATION d'un token de changement d'e-mail, le pré-contrôle n'est qu'une courtoisie
- [~] Add index on `Venue` coords + city [DB][P1] — Lot A3 : index partiel `(city_id, base_price_cents) WHERE published/active/non-supprimée` livré (le prédicat réel de `GET /venues`) ; un index géo sur les coordonnées reste à faire si la recherche par rayon sort un jour du statut différé ⛔ *(D351 : la route de points de la carte lit au plus 500 lignes avec les mêmes colonnes que la liste ; **aucun besoin d'index géographique mesuré** ; non fait. Annoté, pas réécrit.)*
- [ ] Add composite index on `Booking(venueId, date)` [DB][P0]
- [ ] Add indexes on foreign keys used in filters [DB][P1]
- [ ] Generate the initial migration [DB][P0]
- [x] Write seed: wilayas + major cities w/ GPS [DB][P0] — Lot A1, idempotent, 58 wilayas (D-décision 58-et-non-69, loi 26-06), 23 villes Alger seule
- [x] Write seed: amenities list [DB][P0] — Lot A1, 23 entrées, à faire valider par l'équipe terrain/SEO
- [ ] Write seed: 3 standard `SlotTemplate` examples (après-midi court 14h-17h, après-midi standard 13h-18h/19h, soirée/dîner 17h-22h/23h) [DB][P0]
- [ ] Write seed: sample venues (from prototype data), each with a `commissionRate` between 1–5% [DB][P1]
- [ ] Write seed: sample `VisitAvailability` per seeded venue [DB][P1]
- [ ] Write seed: Algerian holidays [DB][P1]

---

## PHASE 4 — Backend foundations

- [x] Configure NestJS app bootstrap + global prefix `/api/v1` [BACK][P0] — ✅ squelette
- [x] Add config module + env validation (Zod) [BACK][P0] — ✅ squelette, étendu Lot 0 (7 vars auth)
- [x] Add Prisma module/service + connection lifecycle [BACK][P0] — ✅ squelette
- [x] Add global validation pipe [BACK][P0] — ✅ squelette (ZodValidationPipe maison)
- [x] Add global exception filter + error schema [BACK][P0] — ✅ squelette
- [x] Add request logging middleware [BACK][P0] — ✅ Lot 0 (pino-http)
- [x] Add structured logger (pino) [BACK][P1] — ✅ Lot 0 (nestjs-pino, redaction headers auth/cookie) ⛔ *(D302, 23/09/2026 : redaction INCOMPLÈTE selon l'audit sécu du 09/09 — le jeton dans l'URL de verify-email et le `Set-Cookie` sortant restent journalisés ; ouvert à `HEAD`. Reports de D302, « audit sécu 09/09 · journaux ».)*
- [x] Add health-check endpoint `GET /health` [BACK][P0] — ✅ squelette
- [ ] Add readiness endpoint `GET /ready` (DB) [BACK][P1] — pas un endpoint séparé ; `/health` répond déjà `db: up/down`, à toi de voir si un `/ready` distinct reste utile
- [ ] Add pagination helper (cursor/offset) [BACK][P0]
- [ ] Add response-shaping interceptor [BACK][P1]
- [x] Add CORS config per app origin [BACK][P0] — ✅ Lot 1 (`CORS_ORIGINS` env, `credentials: true` pour le cookie D2)
- [x] Set up Swagger/OpenAPI generation [BACK][P0] — ✅ squelette/Lot 1 (`/api/docs`)
- [ ] Add API versioning strategy [BACK][P1] — le préfixe `/api/v1` en fait office de facto ; à toi de trancher si tu veux quelque chose de plus formel
- [x] Add rate-limiting middleware primitive (reused by auth & domain) [BACK][P0] — ✅ Lot 0 (ThrottlerModule global) + Lot 1 (limites par route)
- [x] Add minimal transactional-email send primitive (used before full Phase 8) [BACK][P0] — ✅ Lot 0 (port `EMAIL_SENDER` + adaptateur dev)
- [ ] Add idempotency-key middleware (for unsafe POSTs: booking, payment) [BACK][P0]
- [ ] Enforce money as integer minor units (or Decimal) everywhere — no floats [SHARED][P0]
- [ ] Enforce UTC storage in DB + locale formatting only at the edges [SHARED][P0]
- [ ] Add client-generated UUIDv7 for entities (collision-free offline creation) [SHARED][P0]

---

## PHASE 5 — Auth, authorization & KYC

### 5.1 Authentication
- [x] Install password-hashing lib (argon2) [BACK][P0] — ✅ Lot 0 (argon2id, params m=64MiB/t=3/p=4)
- [x] Implement `POST /auth/register` [BACK][P0] — ✅ Lot 1 (CLIENT/PRO, union discriminée, ADMIN inéligible)
- [x] Validate email format + password strength [BACK][P0] — ✅ Lot 0/1 (schémas Zod partagés `packages/types`)
- [x] Hash password before insert [BACK][P0] — ✅ Lot 1
- [x] Handle "email already in use" [BACK][P0] — ✅ Lot 1 (409 `EMAIL_ALREADY_USED`, tranché par la contrainte BDD, pas de pré-check) ⛔ *(D302 : l'audit sécu du 09/09 y voit une énumération d'adresses — contrôle 26, « partiel » — à l'inscription et au changement d'e-mail. Choix produit, à ordonner par Ko : reports de D302, « audit sécu 09/09 · divers », 4.)*
- [x] Generate email-verification token [BACK][P0] — ✅ Lot 1 (token opaque 256 bits, hash SHA-256 en base)
- [~] Enqueue verification email job (FR/AR) [BACK][P0] (dep: 4 email primitive) — **partiel** : envoi direct via le port `EMAIL_SENDER` (échec loggé, n'annule pas l'inscription), pas encore une vraie queue pg-boss. Revoir à la Phase 8.1 quand un vrai provider remplace le DevLogger.
- [x] Implement `GET /auth/verify-email/:token` [BACK][P0] — ✅ Lot 1 (usage unique, un seul code d'erreur inconnu/expiré/déjà utilisé)
- [x] Implement `POST /auth/resend-verification` [BACK][P0] — ✅ Lot 1 (réponse constante anti-énumération) — **ajouté hors périmètre initial de cette section, non listé plus haut à l'origine mais livré et testé**
- [x] Implement `POST /auth/login` [BACK][P0] — ✅ Lot 2 (anti-énumération D5, dummy argon2 verify, D1 vérifié après le mot de passe)
- [x] Compare password to hash [BACK][P0] — ✅ Lot 2
- [x] Issue JWT access token [BACK][P0] — ✅ Lot 2 (HS256, payload minimal `{sub, role}`, D4)
- [x] Issue + persist refresh token [BACK][P0] — ✅ Lot 2 (déplacé de Lot 3 → Lot 2 au verrouillage des décisions, cf. continuité)
- [x] Implement `POST /auth/refresh` [BACK][P0] — ✅ Lot 3 (rotation D9 par compare-and-swap, détection de réutilisation D10 → révocation globale, prouvé manuellement en plus des tests)
- [x] Implement `POST /auth/logout` (revoke refresh) [BACK][P0] — ✅ Lot 3 (idempotent D11, ne révoque que la session courante)
- [x] Implement `POST /auth/forgot-password` [BACK][P0] — ✅ Lot 4 (D14, anti-énumération, un seul lien valide à la fois)
- [x] Implement `POST /auth/reset-password` [BACK][P0] — ✅ Lot 4 (D15 révocation globale des sessions, D16 code unique, D17 ne connecte pas — atomique en une transaction) ⛔ *(D302, 23/09/2026, APRÈS CONFRONTATION au code de `HEAD` : « atomique » est vrai des TROIS ÉCRITURES — jeton consommé, nouveau hash, révocation D15 —, pas de l'USAGE UNIQUE. `AuthService.resetPassword` lit le jeton AVANT la transaction et le consomme par `update({ where: { id } })` sans `usedAt: null` : deux requêtes concurrentes peuvent réussir toutes les deux — audit SOLID 09/09 · F3, reproduit par l'audit. **Annotée, pas barrée** : la phrase n'est pas fausse, elle se lit plus forte qu'elle n'est. Reports de D302.)*
- [x] Add rate limiting on auth endpoints [BACK][P0] (dep: 4 rate-limit primitive) — ✅ Lots 1-4, les 9 routes ont chacune leur limite dédiée (register 5, verify 10, resend 3, login 10, refresh 30, logout 10, forgot 3, reset 10 / 15min/IP) ; 429 positif prouvé sur register/resend/login/reset

### 5.1bis `UserStatus` lu par les chemins d'authentification (Lot A10 — préalable à D37)
> **Constat qui a motivé le lot** : l'enum `UserStatus { ACTIVE, SUSPENDED, ANONYMIZED }` existait en base mais **aucun chemin d'authentification ne le consultait**. Poser `status = ANONYMIZED` ne désactivait donc RIEN — le compte « supprimé » continuait à se connecter. Chaque chemin refuse dans SON propre vocabulaire ; on n'importe pas le code d'erreur du login ailleurs.

- [x] `POST /auth/login` → `INVALID_CREDENTIALS` (D5, aucun oracle) — test placé **APRÈS** la vérification argon2 (un refus anticipé économiserait le coût et la latence trahirait le statut) et **AVANT** D1 [BACK][P0]
- [x] `POST /auth/google` → `GOOGLE_ACCOUNT_CONFLICT`, code DÉJÀ EXISTANT du chemin (jamais un code neuf) ; placé avant le test de rôle pour que la réponse soit uniforme [BACK][P0]
- [x] `POST /auth/refresh` → 401 standard du chemin. Ceinture ET bretelles : une SUSPENSION manuelle en base ne révoque aucun token [BACK][P0]
- [x] `POST /auth/reset-password` → `TOKEN_INVALID_OR_EXPIRED` — ce chemin raisonne en TOKEN (D16), pas en identifiants ; un lien émis avant la décision cesse d'être exploitable [BACK][P0]
- [x] `POST /auth/forgot-password` · `resend-verification` → réponse CONSTANTE inchangée, mais **aucun token émis ni e-mail envoyé** [BACK][P0]
- [x] `GET /auth/me` → 401 (**6ᵉ chemin, hors du tableau d'origine**) : son commentaire promettait déjà ce comportement alors que le code testait `!user`, qui ne se déclenche jamais après anonymisation [BACK][P0]
- [ ] **Exposition résiduelle ASSUMÉE et documentée** : le `JwtAuthGuard` reste sans accès base (D4 — pas de lecture BDD par requête). La fenêtre est la durée de vie restante d'un access token, bornée par la révocation de TOUS les refresh tokens au moment de l'exécution [BACK][P2] ⛔ *(D302 : l'audit sécu du 09/09 la relève — contrôles 9 et 18, « un JWT déjà émis n'est pas immédiatement invalidé » : conforme à ce qui est assumé ici. Il ajoute AUTRE CHOSE : aucun plafond ABSOLU de durée de session — entrée neuve, reports de D302.)*

### 5.1ter Gestion du compte (Lot A10 — chemins sensibles, revue humaine obligatoire)
- [x] `PATCH /me/profile` — patch PARTIEL réel ; champs triés par rôle **côté serveur** (pro : `businessName`/`phone`/`phone2` ; client : `firstName`/`lastName`/`phone`). Le corps ne porte pas de discriminant : en accepter un du client ouvrirait une écriture croisée. Répond un `AuthUserDTO` complet (D12) [BACK][P0]
- [x] `POST /me/change-email` — dépose une DEMANDE, ne bascule RIEN. Le lien part **À LA NOUVELLE adresse** : une faute de frappe ne peut pas verrouiller quelqu'un dehors [BACK][P0]
- [x] `GET /auth/confirm-email-change/:token` — **PUBLIQUE** (le lien arrive dans une boîte peut-être ouverte sans session ; le token EST l'authentification, patron `verify-email`). C'est ICI et seulement ici que l'e-mail bascule. **N'était pas au cadrage** : sans elle, la nouvelle adresse ne pouvait jamais prendre effet [BACK][P0]
- [x] `POST /me/change-password` — D42, mode décidé par le SERVEUR d'après `passwordHash`. Révoque toutes les sessions SAUF la courante, qui est rotée [BACK][P0]
- [x] `GET /me/deletion-request` — demande en cours ou `null`. **Obligatoire** : sans lui, l'UI re-proposerait la suppression à quelqu'un qui a déjà une demande, et la soumission taperait dans l'index unique [BACK][P0]
- [x] `POST /me/deletion-request` + `POST /me/deletion-request/cancel` — D37. La réversibilité de l'annulation est ce qui rend D37 tenable [BACK][P0]
- [x] `GET /admin/deletion-requests` + `POST /admin/deletion-requests/:id/{approve,reject}` — validation MANUELLE par l'admin Zwadj. `venueCount` exposé = salles qui SERAIENT archivées (même prédicat que l'exécution) [BACK][P0]
- [x] Exécution d'une approbation = **une transaction, cinq effets, ZÉRO `DELETE` SQL** : salles vivantes → `deletedAt` + trace ; `status=ANONYMIZED`, e-mail non routable (`.invalid`, RFC 2606), PII effacée, **`googleSub` → null** (sinon un clic Google ressusciterait le compte) ; refresh + reset + vérification + changement d'e-mail invalidés ; `ProProfile.phone`/`phone2` effacés mais `businessName` CONSERVÉ ; `emailHash` SHA-256 de l'adresse détruite [BACK][P0]
- [x] E-mails de décision **hors transaction, après commit**, adresse **capturée avant** l'anonymisation ; échec loggé jamais bloquant [BACK][P0]
- [x] Throttle dédié : `change-password` 10/15 min (vérifie ET hache un mot de passe), `change-email` 3/15 min (envoie un e-mail à une adresse choisie par l'appelant) [BACK][P0]
- [x] i18n FR/AR de tous les nouveaux codes (`account.errors.*`, `account.validation.*`) + parité, namespace épinglé dans le test permanent [SHARED][P0]
- [ ] **Décider le parcours de RÉCLAMATION** d'un compte supprimé revenu (comment prouver son identité et récupérer les salles). `emailHash` l'outille, rien ne l'implémente. La restauration n'est PAS un endpoint au MVP : opération manuelle DBeaver (D4) [BACK][P1]
- [ ] `ParseUUIDPipe` sur les routes admin ⇒ **400** sur id malformé, et non le 404 indistinct d'A3. Divergence assumée (admin de confiance, aucun enjeu d'énumération) — à confirmer si un jour ces endpoints s'ouvrent [BACK][P2]

### 5.2 Authorization (RBAC)
- [x] Create JWT auth guard [BACK][P0] — ✅ Lot 2 (`JwtAuthGuard` global via `APP_GUARD`, opt-out `@Public()`)
- [x] Create roles guard + `@Roles()` decorator [BACK][P0] — ✅ Lot 2 (`RolesGuard` global, ordre Throttler→Jwt→Roles, D6)
- [~] Define permission matrix (client/pro/admin/super/support) [BACK][P0] — **partiel/à corriger** : le schéma Prisma (`UserRole`) ne définit que `CLIENT`/`PRO`/`ADMIN` — `super`/`support` n'existent nulle part dans le code ou le schéma. Soit cet item vise un futur enrichissement du modèle de rôles (à trancher), soit le libellé du backlog est à corriger pour ne citer que les 3 rôles réels.
- [x] Add ownership checks (pro can only touch own venues) [BACK][P0] — Lots A2/A4 : `assertOwnedLivingVenueId` public, WHERE unique partagé, court-circuit `UUID_PATTERN` → 404 indistinct, **jamais de gate sur `status` D33**
- [x] Write unit tests for guards [BACK][P1] — ✅ Lot 2 (`jwt-auth.guard.spec.ts`, `roles.guard.spec.ts`) + preuve d'intégration dédiée (`rbac.int-spec.ts`, sonde `@Roles` réelle)
- [x] RBAC exhaustif sur les routes RÉELLES [BACK][P0] — ✅ **T2/D119** : `rbac-all-routes.int-spec.ts`. ⚠ `rbac.int-spec.ts` ne testait qu'un contrôleur-**sonde** : il prouvait que le guard fonctionne, **rien** sur les 38 routes pro réelles. La table est **dérivée du routeur Nest à l'exécution** — 77 routes (38 PRO, 5 ADMIN, 8 CLIENT, 16 authentifiées sans rôle, 10 publiques). ⚠ Un huitième test **renverse la logique** : les routes sans rôle sont confrontées à une **liste blanche** de 16 entrées justifiées, parce qu'une route privée de son `@Roles` sortait du périmètre des sept autres

### 5.3 KYC (venues/vendors)
- [ ] Implement `POST /pro/kyc/documents` upload [BACK][P1]
- [ ] Store doc metadata + file in object storage [BACK][P1]
- [ ] Implement KYC status states (pending/approved/rejected) [BACK][P1]
- [ ] Block venue publishing until KYC approved [BACK][P1]
- [ ] Admin endpoint to review/approve KYC [ADMIN][P1]

### 5.4 OAuth Google (Client uniquement — ajouté post-Auth, Lots 7-9, Apple hors périmètre)
- [x] Migration `User.passwordHash` nullable + `User.googleSub` (string, nullable, unique) [BACK][P0] — ✅ Lot 8 (`20260718150000_user_google_oauth`, additive ; `passwordHash` NULL impossible via le register classique, uniquement via le flux Google)
- [x] Port/adapter de vérification d'ID token Google (`google-auth-library`, audience = `GOOGLE_CLIENT_ID`) [BACK][P0] — ✅ Lot 8 (port `GOOGLE_TOKEN_VERIFIER` + adapter à construction paresseuse : l'API boote sans `GOOGLE_CLIENT_ID` et la route répond 503 `GOOGLE_AUTH_DISABLED` ; variable ajoutée à `PROD_REQUIRED_EXPLICIT` → fail-fast au boot en prod. Arbitré à la revue.)
- [x] `POST /auth/google` : 3 branches (CLIENT existant → connexion + liaison ; PRO/ADMIN existant → 403 explicite ; introuvable → création `emailVerifiedAt=now()`) [BACK][P0] — ✅ Lot 8. Arbitrages de revue verrouillés : **200 même à la création** (sémantique « se connecter », un seul chemin d'hydratation front) ; `locale` du body appliquée **à la création uniquement** (défaut `fr`, un compte existant garde la sienne) ; **backfill `emailVerifiedAt`** à la liaison d'un compte classique non vérifié (même base de confiance que la création) ; course P2002 → relire → même matrice ; **sub divergent → 409 `GOOGLE_ACCOUNT_CONFLICT` sans auto-réparation** (cf. D33 ci-dessous)
- [x] Refus si `email_verified` du token Google est `false` [BACK][P0] — ✅ Lot 8 (403 `GOOGLE_EMAIL_NOT_VERIFIED` ; comparaison `=== true` stricte : claim absent = non vérifié)
- [x] Extension du hash factice anti-timing (D5) aux comptes `googleSub`-only sur le login classique [BACK][P0] — ✅ Lot 8 (même 401 `INVALID_CREDENTIALS` au corps identique, coût argon2 payé — prouvé en intégration)
- [x] `forgot-password` fonctionnel sur un compte Google-only (parcours hybride) [BACK][P1] — ✅ Lot 8 (prouvé en intégration : le reset pose un mot de passe, les DEUX voies connectent ensuite)
- [x] Throttle dédié `POST /auth/google` (ordre de grandeur de `register`) [BACK][P1] — ✅ Lot 8 (5/15 min/IP, identique à register — la route peut créer un compte)
- [x] Bouton officiel Google Identity Services sur connexion + inscription (Client uniquement, D29) [CLIENT][P0] — Lot 9
- [x] Écran d'erreur dédié "compte Professionnel" côté Client [CLIENT][P0] — Lot 9
- [x] Lot 9 — exigences héritées de la revue Lot 8 : transmettre la **locale COURANTE du front** dans le body de `POST /auth/google` (le défaut `fr` n'est qu'un filet côté API) ; créer les clés FR/AR `auth.errors.google*` pour les 5 codes (`GOOGLE_TOKEN_INVALID`, `GOOGLE_EMAIL_NOT_VERIFIED`, `GOOGLE_ACCOUNT_NOT_CLIENT`, `GOOGLE_ACCOUNT_CONFLICT`, `GOOGLE_AUTH_DISABLED`) ; exposer le client ID côté front (`NEXT_PUBLIC_…`, valeur publique par nature, à ne pas confondre avec le secret) [CLIENT][P0]
- [ ] **D33 (proposée à la revue Lot 8, NON tranchée — post-MVP)** : parcours de récupération du cas « email changé côté Google après liaison » (sub divergent). Aujourd'hui : 409 propre, aucun silence ni corruption — mais un compte Google-only (sans mot de passe) touché n'a plus de porte de sortie. Rare mais réel, accepté tel quel au MVP. Pistes : lookup par `sub` avant l'email, ou parcours support/re-liaison encadré. [BACK][P2]
- [ ] Hygiène secrets (constat revue Lot 8) : retirer `GOOGLE_CLIENT_SECRET` de `apps/api/.env` (inutile au flux GIS ID-token — zéro secret par cadrage — et non consommé par le code) et le révoquer/régénérer dans la console Google Cloud car il a circulé dans des zips ; ne plus inclure de `.env` dans les zips échangés [INFRA][P0] — action Ko
- [x] Remember-me fonctionnel (`RefreshToken.persistent`, D27) [BACK][P0] — ✅ Lot 7 CLOS, migration confirmée par Ko en local sur PG18 réel. D31 verrouillée : remember-me reste Client uniquement, le Pro garde un cookie toujours persistant.
- [x] Correctif 7.1 (accessibilité `required`/D32) + Correctif 7.2 (nom/prénom obligatoires + téléphone optionnel à l'inscription Client, suppression de la sous-légende sous le logo, lien "Vous êtes un professionnel ? Accès entreprises" → `PRO_URL`) [BACK][P0] — ✅ CLOS : les 2 défauts de livraison (dossier `apps/api/src/generated/prisma` absent, assertion `lastName: null` périmée dans `me.int-spec.ts`) sont corrigés dans la livraison Lot 8 et re-vérifiés en bac à sable (`generated/prisma` présent dans le zip, assertion alignée sur `"Boudiaf"`, 83/83 tests d'intégration).

---

## PHASE 6 — Backend business domain

### 6.1 Venues & vendors
- [x] `GET /venues` (filters: city, capacity, budget, amenities) — **only `publicationStatus=published`** [BACK][P0] — Lot A3, + `status=ACTIVE` (D33), tri price_asc/price_desc/recent, pagination offset
- [x] `GET /venues/:id` (full detail) [BACK][P0] — livré en `GET /venues/:slug` (résolution par slug, décision Flux A), Lot A3 ; visibilité D33 étendue à `TEMPORARILY_UNAVAILABLE` (bandeau)
- [x] `POST /venues` (pro) — created as `publicationStatus=draft` [BACK][P0] — Lot A2
- [x] `PATCH /venues/:id` (pro) [BACK][P0] — Lot A2 (update partiel réel) + Lot A3 (amenityIds, remplacement d'ensemble)
- [x] `DELETE /venues/:id` (soft delete) [BACK][P1] — Lot A2
- [x] Venue photo upload + resize/thumbnail pipeline + ordering [BACK][P0] — Lot A4 : 7 endpoints pro, la base stocke des CLÉS (URL recalculées à chaque lecture ⇒ bascule disque→S3 sans réécrire une ligne), plafonds 30/12, compensation d'orphelin d'upload prouvée, `PHOTO_ORDER_MISMATCH` sur ensemble incomplet
- [x] ~~`POST /venues/:id/photo-360`...~~ **PÉRIMÉ, voir D34 puis D45** : le tour multi-photos liées (Lot A4, `buildViewer360Data` pure, `initialSceneId` déterministe `(createdAt, id)`) est lui-même remplacé par `PATCH /venues/:id/virtual-tour` (Lot A6a) — body `{ matterportInput }`, 400 `INVALID_MATTERPORT_LINK`, 409 `MATTERPORT_ALREADY_LINKED` (code ajouté à l'exécution, non prévu au cadrage initial)
- [x] `POST /admin/venues/:id/publish` (protected endpoint, sets draft/pending → published) [BACK][P0] — Lot A3, one-way idempotent (pas de dépublication au MVP, `status`=D33 couvre ce besoin côté pro)
- [ ] `GET /vendor-categories` (directory listing only, no booking flow) [BACK][P1] — explicitement hors périmètre Flux A, page "Bientôt disponible" inchangée

### 6.2 Slots, availability & pricing engine
- [x] Decide/confirm per-venue `bookingMode` at creation (single_slot vs multi_slot) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:331 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] ~~`GET /venues/:id/slot-templates`~~ — **pas d'endpoint dédié** : les créneaux voyagent dans `VenueProDTO.slotTemplates` (Lot B1). Un créneau sans sa salle n'a pas de sens. [BACK][P0]
- [x] `POST` / `PATCH` / `DELETE /venues/:id/slot-templates[/:slotId]` — **Lot B1**. Chevauchement semi-ouvert (deux créneaux qui se TOUCHENT ne se chevauchent pas), 409 `SLOT_TEMPLATE_OVERLAP` / `SLOT_TEMPLATE_SINGLE_MODE` / `SLOT_TEMPLATE_IN_USE`. ⚠ `endMinutes` va jusqu'à **2880** : la soirée 20h→02h est le cas NORMAL (D52). [BACK][P0]
- [x] `GET /venues/:slug/availability?from=&to=` — **Lot B3, public, par SLUG** (pas par id). Fenêtre ≤ **92 jours rendus**, bornes du passé et de l'horizon **écrêtées** et non rejetées (D49). Pas de `ruleId` dans la réponse (D50). [BACK][P0]
- [x] Logique des états — **Lot B3**, `availability-engine.ts` PUR (13 tests). `BLOCKED` > `BOOKED` > `REQUESTED` > `AVAILABLE`. Fenêtre de chargement à **+2880 min** : sans cela une soirée 20h→02h du dernier jour ne verrait pas une réservation de 00h30 le lendemain. [BACK][P0]
- [x] Prix par date — **Lot B2**, `pricing-engine.ts` PUR. Résolution HOLIDAY > WEEKDAY > SEASON, puis priorité décroissante, puis date de création, puis **`id`** (sans ce dernier départage, deux règles créées dans la même transaction donnent un résultat non déterministe). ⚠ `Holiday.date` est `@db.Date` rendu à **minuit UTC** : interroger la table avec `dayStartMs` décalerait la fenêtre d'un jour (D50). [BACK][P0]
- [ ] **D39 — CONTRAINTE DE CONCEPTION (à intégrer AVANT d'écrire le moteur, pas après) : le prix doit pouvoir varier PAR CRÉNEAU** (matin/soir), pas seulement par date. Aujourd'hui `PricingRule` n'a aucun lien vers `SlotTemplate` et `SlotTemplate` ne porte aucun prix — décider ici de la forme (`PricingRule.slotTemplateId` nullable + nouveau `PricingRuleType`, ou override de prix porté par `SlotTemplate`) et la poser dans le même mouvement que le résolveur. Chemin d'argent (base de calcul de la commission) ⇒ tests + revue humaine [BACK][P0]
- [x] ~~`POST /venues/:id/availability/block`~~ **ROUTE PÉRIMÉE.** La vraie API (Lot B3, D51) est : `POST /venues/:id/availability-blocks`, `DELETE /venues/:id/availability-blocks/:blockId`, `GET /pro/venues/:id/availability-blocks?from=&to=`. Ressource **plurielle** (elle se liste et se supprime) et topologie A2 : écritures **nues**, lectures préfixées **`/pro`**. Corps en date-heure civile LOCALE `YYYY-MM-DDTHH:mm` **sans offset** — l'API applique UTC+1 elle-même. [BACK][P0]
- [x] Implement overlap detection for `pending` requests (allowed, surfaced as a conflict list — not rejected) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:339 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Implement double-booking prevention for `accepted`/`confirmed` via the DB exclusion constraint (dep: 3.4) — catch the constraint violation and return a clean conflict error, don't just rely on app-level checks [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:340 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `GET /venues/:id/services` (each service includes its `pricingType` + resolved pricing/tiers) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:341 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `POST /venues/:id/services` (pro creates a service, picks a `pricingType`, fills price/tiers accordingly) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:342 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `PATCH /venues/:id/services/:serviceId` (pro edits price/tiers) [BACK][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:343 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Implement per-type price resolution: `fixed` → flat price; `per_guest` → price × guest count from the quote; `tiered` → selected tier's price; `per_unit` → price × client-chosen quantity [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:344 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Implement quote total calculation (venue base price + resolved services total) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:345 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Implement deposit (30%) calculation, **minus 1000 DA if paid online** (dep: Phase 7 discount logic) [BACK][P0]
- [ ] Display TVA + platform/service fee breakdown to client on the quote [BACK][P0]
- [ ] Implement promo-code application + validation [BACK][P2]

### 6.3 Quotes & booking lifecycle (request-to-book)
- [x] `POST /quotes` (build quote snapshot — **snapshot resolved service prices**, since a `per_guest`/`tiered` price depends on the guest count and Service prices can change later) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:351 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] `GET /quotes/:id` [BACK][P0]
- [x] Define booking status enum + allowed transitions (pending → accepted/declined/expired ; accepted → confirmed/cancelled) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:353 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Build a generic transition guard (rejects any move not in the allowed-transitions map) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:354 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `POST /bookings` (create as "pending" — this is the client's request, not yet a hold on the slot) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:355 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Require idempotency key on `POST /bookings` (prevent double-submit) [BACK][P0] (dep: 4 idempotency middleware)
- [x] `POST /bookings/:id/accept` (pro) — transition pending → accepted; this is what actually locks the slot via the DB constraint; on constraint violation, return conflict [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:357 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `POST /bookings/:id/decline` (pro) — transition pending → declined [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:358 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Implement pending-request expiration job (pending → expired if pro doesn't respond in X days) via pg-boss [BACK][P0] ⛔ *(D320 : **point du chemin de l'argent « expiration des demandes » nommé par Ko (D318)** — s'ouvre seul, sur son arbitrage, sous la méthode renforcée ; la pause tient. ⚠ Distinct d'E3d-2, qui porte sur les intentions de paiement. Renvoi : `AGENTS.md`, point E3.)*
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*
- [ ] `POST /bookings/:id/confirm` (system, triggered by successful payment) — transition accepted → confirmed [BACK][P0] (dep: Phase 7)
- [ ] Implement orphaned-payment recovery: payment succeeded but confirm failed → auto-refund or manual reconciliation queue [BACK][P0]
- [ ] `PATCH /bookings/:id` (modify guests/services, pending only) [BACK][P1]
- [ ] `POST /bookings/:id/cancel` + cancellation policy [BACK][P1]
- [ ] Implement refund eligibility logic [BACK][P1]
- [x] `GET /bookings` (client list, with status) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:365 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `GET /pro/bookings` (pro list w/ filters, surfacing overlapping-pending conflicts) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:366 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] ~~`POST /pro/bookings` (walk-in manual booking, created directly as `confirmed`…)~~ — **RETIRÉE, pas faite : elle n'est pas nécessaire.** Le parcours sur place se compose d'endpoints déjà livrés : `POST /venues/:id/quotes` (PRO, `clientId` facultatif) → `send` → `convert` (le corps porte le contact) → `POST /pro/bookings/:id/accept`. ⚠ Et son énoncé était **périmé face à D101** : « created directly as `confirmed` » est exactement la logique séparée que D101 interdit — en ligne comme en présentiel, mêmes lignes, mêmes statuts, mêmes transitions. Vérifié dans les contrôleurs avant d'écrire une ligne (tranche UIP) [BACK][P0]

### 6.4 Visits (separate flow, no venue approval, no double-booking constraint)
- [x] `GET /venues/:id/visit-availability` [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:370 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `POST /venues/:id/visit-availability` (pro sets day-of-week + time ranges dedicated to visits) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:371 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `POST /venues/:id/visits` (client books a visit slot — **auto-confirmed immediately**, no pro approval step) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:372 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Notify pro on new visit booking (message and/or email) [BACK][P0] (dep: Phase 8)
- [x] `POST /visits/:id/cancel` (pro-initiated, for unforeseen conflicts — pro contacts client directly, this just updates status) [BACK][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:374 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] `GET /pro/visits` (pro's upcoming visit bookings) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:375 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*

### 6.5 Cashback & online-payment discount (anti-leakage incentive)
> **Préparatoire livré (Lot A3, D35)** : `Venue.cashbackRateBps` (% du prix de base, défaut 0, réglable par l'admin dans le même geste que la commission), contrainte bloquante `cashback ≤ commission` (CHECK SQL + validation applicative, message explicite). Remplace les montants fixes -1000/+1000 DA ci-dessous par un taux variable par salle — la mécanique de réservation/paiement elle-même reste à construire (items ci-dessous, Phase 7).
- [ ] Implement the -1000 DA discount at deposit calculation time when `paymentMethod=online` (already in 6.2) [BACK][P0] — **montant à revoir en % via `cashbackRateBps` (D35)**
- [ ] `POST /bookings/:id/cashback-claim` (client submits a receipt after paying cash) — **only allowed if the booking already exists with status pending or later; never accept a claim with no prior Zwadj booking** [BACK][P0]
- [ ] `POST /admin/cashback-claims/:id/verify` (protected endpoint — Zwadj confirms with the venue before payout) [BACK][P0]
- [ ] `POST /admin/cashback-claims/:id/pay` (marks as paid; the 1000 DA is deducted from the venue's owed commission, not from Zwadj's own funds) [BACK][P0]
- [ ] `GET /cashback-claims/:id` (client can check claim status) [BACK][P1]

### 6.6 Reviews & search
- [ ] `POST /reviews` (client, post-event only) [BACK][P1]
- [ ] Review moderation queue + states [BACK][P1]
- [ ] `GET /venues/:id/reviews` [BACK][P1]
- [~] Implement search filtering + sorting (price/rating/recommended) [BACK][P0] — Lot A3 : filtres (ville/capacité/budget/amenities) + tri `price_asc`/`price_desc`/`recent`. **Lot A9** : le filtre capacité ne compare plus qu'à `capacityMax` (`guests ≤ capacityMax`) — le minimum excluait des salles à tort. Tri "rating"/"recommandé" : l'algorithme reste au 23.8, A4 a posé la donnée (`photoCount`, couverture)
- [ ] Add full-text search on venue name/tagline [BACK][P2]

---

## PHASE 7 — Payments & finance (Chargily only at MVP)

> ⛔ **ARBITRAGES DE KO DU 23/09/2026 (D302) — À LIRE AVANT TOUTE ENTRÉE DE CETTE PHASE.** Le lot argent (E3) est
> **codé par Claude Code** ; les **décisions** sur le paiement sont prises par **le relecteur du chat** — pas par la
> session qui code, qui signale et propose —, avec l'intervention de Ko ; la **revue** a la forme ratifiée
> (« D39 ») : une AUTRE session, ouverte à froid, tente de casser le code et rapporte sans corriger, le relecteur
> audite et décide, Ko garde le veto. Avant toute ligne de code E3 : un rang arbitré par Ko, puis l'état des lieux
> et le cadrage du sous-lot, sur lesquels le relecteur décide. Texte complet, mot pour mot : `AGENTS.md`,
> « À NE PAS faire », point E3 ; et `ZWADJ_CONTINUITE.md`, tête de « ⛔ E3 — MÉTHODE RENFORCÉE ».
> ⛔ **(D303, 23/09/2026) — décisions du relecteur (chat), déléguées par Ko** : **(1)** la forme de revue ratifiée
> s'applique à **TOUT lot de code du chemin de l'argent**, y compris ceux qui n'ont pas besoin de Chargily
> (audit SOLID 09/09 · F1, F2, F6, et F5 que Ko ordonne avec eux — rang 23) ; **(2)** R1 : sur ce chemin, une garde
> n'est prouvée que par une neutralisation dont on a **lu** l'échec (tests collectés > 0 **et** assertion en échec),
> et la correction de R1 dans ses harnais **bloque la levée du drapeau des paiements**, avec F8 ⛔ *(D304 : et la
> prochaine certification qui compte des cibles de ce chemin — (b) ci-dessous)* ⛔ *(D307 : pendant la pause, les
> certifications sont permises ; le drapeau reste bloqué — ci-dessous)* ; **(3)** la
> provenance de chaque sous-lot : SHA de départ rapporté, `git diff` depuis lui limité aux fichiers du cadrage, aucun
> fichier non suivi hors `a-verser/`. ⚠ **« D39 »** désigne la **dernière phrase** de D39 (« Chemin d'argent ⇒ revue
> humaine »), **pas son objet** (prix par créneau). ⛔ ~~**Et un fait** : Ko n'a pas de compte Chargily en mode test —
> tableau des sous-lots ci-dessous.~~ ⛔ *(D307 : fait **faux**, déclaré par Ko — ci-dessous.)* Détail et motifs : tête
> de la méthode renforcée, bloc D303.
> ⛔ **(D304, 24/09/2026) — décisions du relecteur (chat), déléguées par Ko** : **(a)** « chemin de l'argent » est une
> **RÈGLE** — (1) calcule, arrondit ou valide un montant ; (2) transition qui ouvre, modifie ou éteint une obligation
> de payer ; (3) le paiement ; (4) les harnais qui en prouvent les gardes ; en cas de doute, la session demande — texte
> entier dans `AGENTS.md`, point E3 ; **(b)** ~~la correction de R1 bloque aussi **la prochaine certification qui compte
> des cibles de ce chemin**~~ ⛔ *(D307 : pendant la pause, les certifications sont permises — ci-dessous)* ; ⛔ **(c)
> l'audit de secrets ne voit pas une clé au format Chargily : cela BLOQUE LA REPRISE D'E3**, c'est-à-dire tout lot qui
> manipule des clés Chargily — entrée `[OUTIL]`, reports de D303. Détail et motifs : tête de la méthode renforcée, bloc
> D304.
> ⛔ **(D307, 25/09/2026) — FAITS ET ARBITRAGE DE KO, DÉCISIONS DU RELECTEUR (chat)** :
> - **faits (Ko)** : « le compte Chargily en mode test est le mien : les clés du 16/08 en venaient » — le fait de D303
>   est **faux**, le blocage « compte bac à sable » d'E3b-2 **n'est plus actuel** ; « j'ai régénéré les clés de test
>   Chargily ce jour » — la partie Chargily de `[SEC][P0]` se ferme sur cette déclaration ;
> - ⛔ **PAUSE DU CHEMIN DE L'ARGENT (arbitrage de Ko)** : elle commence après 23a, son second lot (23a-2) et la
>   certification qui suivra, qui clôt le rang 23 ; **23b (F2), 23c (F6), R1 et E3** passent au backlog avec pour
>   bloquant « **reprise du chemin de l'argent, pause décidée par Ko** » ; leur reprise sera un rang que Ko arbitrera ;
>   « **E3 attend sur cette pause, et non plus sur un compte** » ;
>   ⛔ *(D325, 04/10/2026 : **LA PAUSE SE RÉDUIT AU PAIEMENT EN LIGNE** — Ko : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
>   qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ **23b et 23c sortent** de la
>   liste ci-dessus ; **R1 et E3 y restent**. Annoté, pas réécrit. Bloc D325 de la méthode renforcée.)*
> - **décisions du relecteur** : pendant la pause, les **certifications sont permises** (une morsure du chemin non lue
>   s'y écrit « code de sortie seul, non prouvée (R1) ») ; R1 est le **premier lot à la reprise** et **bloque toujours
>   la levée du drapeau** ; principe de direction pour la portée du chemin. Texte : `AGENTS.md`, point E3 ; motifs : tête
>   de la méthode renforcée, bloc D307.

> ⚠ **MÉTHODE RENFORCÉE (D126) — cette phase ne se livre PAS comme les autres.**
> Cinq sous-lots, **un arrêt franc entre chacun**, six portes **et** suite e2e
> avant que le suivant ne commence :
>
> | Sous-lot | Périmètre | Ce qui n'y entre PAS |
> |---|---|---|
> | **E3a** ✅ | Cadrage + modes de défaillance + drapeau `PAYMENTS_ENABLED` | Aucun code métier |
> | **E3b-1** ✅ | Port de paiement, décision PURE, `Payment` en `PENDING` | Aucune bascule de statut, aucune route |
> | **E3b-2** ⛔ | Adaptateur Chargily + session de règlement | ~~**bloqué : compte bac à sable** — ⛔ **ACTUEL** (Ko, 23/09/2026, D303)~~ ⛔ **NON ACTUEL (Ko, 25/09/2026, D307)** — le compte est celui de Ko ; ⏸ **bloqué par la reprise du chemin de l'argent, pause décidée par Ko** |
> | **E3c** ⛔ | Webhook : signature, déduplication, mise en file | Aucune logique métier dans le handler HTTP — ⛔ ~~**bloqué : compte bac à sable** (D303)~~ ⏸ **bloqué par la reprise du chemin de l'argent, pause décidée par Ko** (D307) |
> | **E3d** ⛔ | `PAID` → `Booking CONFIRMED` + `Quote ACCEPTED` + `Commission` | Remboursements, factures — ⛔ **suit E3c** (D303) |
> | **E3e** ⛔ | Remboursements, factures, réconciliation | — ⛔ **suit E3d** (D303) |
>
> ~~⛔ **UN FAIT, DÉCLARÉ PAR KO LE 23/09/2026 (D303) : KO N'A PAS DE COMPTE CHARGILY EN MODE TEST.** Conséquences,
> écrites telles que Ko les a données :~~
> ~~- **le blocage d'E3b-2 (« compte bac à sable ») est ACTUEL** ;~~
> ~~- **E3c est bloqué aussi** : la méthode exige des charges utiles **capturées du bac à sable réel** (exigence 2
>   ci-dessous ; « ⛔ E3 — MÉTHODE RENFORCÉE », point 4) — un webhook signé ne se capture pas sans compte ;~~
> ~~- **E3d et E3e suivent.**~~
> ~~⇒ **E3 ATTEND SUR CE FAIT, PAS SUR UNE PRIORITÉ.** Un rang arbitré ne suffit pas à ouvrir E3b-2 ni E3c tant qu'il
> tient.~~
> ⛔ **BARRÉ LE 25/09/2026 (D307) — LE FAIT EST FAUX, DÉCLARÉ PAR KO** : « le compte Chargily en mode test est le mien :
> les clés du 16/08 en venaient ». ⇒ **E3 attend la PAUSE DU CHEMIN DE L'ARGENT**, « et non plus un compte » (Ko) : sa
> reprise sera un rang que Ko arbitrera. Reste exigé pour la reprise d'E3 : l'audit de secrets corrigé (décision (c)
> ci-dessus) ; charges utiles capturées du bac à sable réel pour E3c (exigence 2 ci-dessous) — **possible désormais**,
> le compte existe. Barré, pas effacé (D276) : cru deux jours, démenti.
> ⚠ ~~**ÉCART RELEVÉ, NON TRANCHÉ (D303, lecture seule)**~~ ⛔ *(D307 : **la question posée à Ko a sa réponse** — les
> captures du 16/08 viennent du compte de Ko.)* : `chargily.gateway.ts` et ses trois fixtures existent au dépôt
> depuis `dc63afb` (16/08/2026, « E3b ») ; la spec les dit « captures réelles du bac à sable » (`livemode` = `false`
> dans la réponse capturée) ; l'« État des lots » d'`AGENTS.md` (instantané du 20/08) porte « E3b (Chargily) ✅ livré
> et mesuré », et le journal de ce jour-là précise « exercé contre `fetch` espionné, pas contre le bac à sable ». Ce
> que ce tableau dit bloqué n'est donc pas l'écriture de l'adaptateur mais **tout ce qui exige le bac à sable réel** :
> son exercice contre le réseau, le renouvellement des captures, les charges utiles de webhook. ~~**Avec quel compte les
> captures du 16/08 ont été faites n'est écrit nulle part** — question à Ko, section D303 de `ZWADJ_CONTINUITE.md`.~~
> ⛔ *(D307 : écrit désormais — le compte de Ko, par sa déclaration du 25/09/2026.)*
>
> Quatre exigences qui n'existaient pour aucune phase précédente :
> 1. **Toute garde neuve est NEUTRALISÉE pour prouver que son test mord** — les deux
>    mesures (rouge sans la garde, vert avec) figurent au rapport de livraison.
> 2. **Aucune valeur écrite de mémoire** : charges utiles Chargily **capturées du bac
>    à sable réel** et versionnées comme fixtures ; **aucun montant en dur**, tout
>    dérive de `roundToDinar`.
> 3. **Aucune référence « gelée »** sur le chemin de l'argent — la seule référence
>    acceptable est **zéro**. (La tolérance de D125 pour la dette d'accessibilité ne
>    s'étend pas ici.)
> 4. **Un mode de défaillance non listé en E3a ne se code pas** : on rouvre E3a.
>
> ⚠ Modes de défaillance à couvrir, au minimum : webhook reçu **deux fois** /
> **dans le désordre** / **très en retard** / **jamais** ; Chargily dit `PAID` mais
> l'écriture en base échoue ; le client paie **deux fois** ; le pro enregistre un
> acompte **en espèces** pendant qu'un paiement est **en vol** (D101 impose la même
> bascule — **cette course existe**) ; un remboursement croise un paiement ; la
> réservation a été annulée entre la création de la session et le paiement ; le
> créneau a été pris entre-temps.
>
> ⚠ **DEUX MODES AJOUTÉS LE 16/08/2026 — E3a rouverte, périmètre limité (D197).**
> Ils manquaient, et l'adaptateur E3b ne pouvait pas se coder sans eux.
>
> | Mode | Traitement retenu |
> |---|---|
> | **La création de session TEMPORISE** — le délai expire après l'envoi, donc le checkout existe peut-être | **Aucun réessai automatique.** Réessayer créerait une seconde session pour une seule affaire. L'orpheline est inatteignable (son URL n'est jamais parvenue au client) et expire seule. ⚠ **E3c doit ignorer proprement** un webhook au `providerCheckoutId` inconnu. |
> | **La création de session est REFUSÉE** (montant hors bornes, clé révoquée, compte non vérifié) | **502**, distinct du **503** d'injoignable : le fournisseur répond, c'est la demande qu'il rejette. Message du fournisseur **journalisé, jamais renvoyé au client**. |
>
> ⚠ **L'idempotence n'existe nulle part dans le dépôt aujourd'hui** (vérifié août
> 2026). `AGENTS.md` l'affirmait comme un invariant tenu — c'était faux, la ligne
> est corrigée. `WebhookEvent @@unique(provider, eventId)` existe au schéma, le code
> non.
>
> ⚠ **CE QUI EXISTE DÉJÀ EN BASE — relevé des MIGRATIONS, pas de `schema.prisma`
> (D186).** Un cadrage a conclu que « rien n'empêche deux paiements `PAID` » sur
> la foi de `@@index([bookingId])` : **faux**, Prisma n'exprime pas les index
> uniques partiels.
>
> | Garantie | Objet |
> |---|---|
> | `payments_one_paid_per_booking` | **un seul `PAID` par réservation** — existe depuis juillet 2026 |
> | `payments_amounts_valid` | `amount_cents >= 0` **et** `discount_applied_cents >= 0` |
> | `commissions_booking_id_key` | une seule commission par réservation |
> | `commissions_rate_range` | taux entre 100 et 500 bps |
> | `commissions_amounts_valid` | net ≥ 0 — break-even au pire cas gravé en base |
> | `webhook_events_provider_event_id_key` | déduplication (**code absent**) |
> | `cashback_one_active_per_booking` | un seul cashback actif |
> | `bookings_venue_timerange_gist` | `EXCLUDE` sur `('ACCEPTED','CONFIRMED')` |
>
> ⚠ **`payments_amounts_valid` autorise `amount_cents = 0`** : la base accepterait
> un paiement de zéro. Refusé applicativement (`NOTHING_TO_PAY`), à retenir pour E3d.
>
> ⚠ **Un mode de défaillance listé n'existe pas encore** : « le pro encaisse en
> espèces pendant qu'un paiement est en vol » suppose une route d'encaissement
> espèces — il n'y en a **aucune** (`bookings-pro.controller.ts` n'expose
> qu'`accept`, `decline`, `cancel`). Il naîtra avec elle.
>
> ⚠ **`pg-boss` est VALIDÉ mais pas encore ajouté** : il sert à la mise en file du
> webhook (E3c). Une dépendance installée mais inutilisée est du bruit qu'on cesse
> de voir ; elle arrivera avec le code qui s'en sert.
> ✅ **Confirmé par Ko le 16/08/2026** : `pg-boss` entre **avec E3c**, pas avant.
> ⏸ **E3c EST EN PAUSE depuis le 17/08/2026** (arbitrage Ko) — priorité donnée au
> parcours Client. `pg-boss` attend donc sa reprise.
> ⛔ *(D303, 23/09/2026 : la pause n'est plus la seule chose qui retient E3c — ~~**pas de compte Chargily en mode test**
> (fait déclaré par Ko), donc pas de charge utile de webhook capturée. Un arbitrage de rang lèverait la pause, pas ce
> fait.~~ Tableau des sous-lots, ci-dessus.)* ⛔ *(D307, 25/09/2026 : le fait était **faux** (Ko) ; la pause d'E3c est
> désormais celle de **tout le chemin de l'argent** — « reprise du chemin de l'argent, pause décidée par Ko ».)*

- [ ] Create payment abstraction interface (provider-agnostic, even with one provider — keeps BaridiMob addable later without refactor) [BACK][P0]
- [ ] Chargily: create checkout session (amount, currency, success/failure return URLs) [BACK][P0]
- [ ] Chargily: persist the payment intent before redirecting (so a webhook arriving first has something to match) [BACK][P0]
- [ ] Build the two return pages (success/failure) the client lands on after Chargily redirect [CLIENT][P0]
- [ ] Implement Chargily webhook receiver endpoint [BACK][P0]
- [ ] Verify Chargily webhook signature before processing [BACK][P0]
- [ ] Make webhook handler idempotent (dedupe by event id) [BACK][P0]
- [ ] Map Chargily statuses → internal Payment status [BACK][P0]
- [ ] Link successful payment → `POST /bookings/:id/confirm` (dep: 6.3) [BACK][P0]
- [ ] Apply the -1000 DA online-payment discount when generating the Chargily checkout amount (dep: 6.2) [BACK][P0]
- [ ] Calculate and store the `Commission` record on every confirmed booking, using **`Venue.commissionRate` (1–5%, set per-venue by Zwadj admin) snapshotted at booking time, applied to the venue's resolved base price only — never the services/prestations total** — **P0, not deferred**: this is the only revenue/GMV signal you have at launch [BACK][P0] (dep: 3.6 Commission model)
- [ ] `PATCH /admin/venues/:id/commission-rate` (protected endpoint for Zwadj to set/adjust a venue's rate) [BACK][P0]
- [ ] Implement refund execution via Chargily [BACK][P1]
- [ ] Generate invoice/receipt PDF (FR/AR) [BACK][P1]
- [ ] Write tests with Chargily sandbox + mocked webhooks (including duplicate/out-of-order delivery) [BACK][P0] — ⚠ **charges utiles capturées du bac à sable, jamais écrites à la main** ; la signature se vérifie contre une charge **réelle**, pas contre une chaîne fabriquée par le test
- [ ] **Idempotence PROUVÉE, pas déclarée** : tirer N fois le MÊME événement **en concurrence**, exiger **exactement une** transition d'état et **exactement une** notification [BACK][P0]
- [ ] **Webhook mince** : signature → déduplication → **mise en file pg-boss** → 200 rapide. Aucune logique métier dans le handler HTTP : un handler lent fait **retenter Chargily**, et une retentative multiplie les courses [BACK][P0]
- [ ] **Livraison sombre** : drapeau de fonctionnalité, `CASH` reste le seul chemin vivant jusqu'à la bascule [BACK][P0]
- [ ] **Réconciliation testée comme invariant** sur base réelle : au plus un `PAID` par réservation (index partiel existant), `Commission` dérivée par l'unique source d'arrondi, aucun `Payment` orphelin [BACK][P0]

> Deferred to post-MVP: CIB/SATIM/Edahabia direct integration (already covered by Chargily's aggregation), BaridiMob (separate merchant onboarding — see assumptions), installment payments, reconciliation reports, payout ledger.


---

## PHASE 8 — Notifications & communication

### 8.1 Infrastructure
- [x] Create notification service abstraction (port/adapter — swappable provider) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:567 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Integrate transactional email provider [BACK][P0] ⛔ *(D302 : à `HEAD`, `EmailModule` lie `DevLoggerEmailSender` SANS CONDITION, production comprise — audit sécu 09/09 · journaux, reports de D302. Le jeton du journal de DEV, lui, est arbitré (D294) et ne se rouvre pas.)* ⛔ *(D321, 01/10/2026 : **c'est « le lot de l'e-mail réel »** de l'arbitrage de Ko D-5 — l'e-mail du rejet d'une salle (p1) « est REPOUSSÉ au lot de l'e-mail réel » ; il se fait avec celui-ci. Entrée « Reports de D321 ».)*
- [ ] Configure SPF, DKIM, DMARC for the sending domain — **do this now**: the very first email (account verification) depends on it, and without it everything lands in spam [INFRA][P0]
- [ ] Create email template engine + layout (FR/AR, RTL) [BACK][P0]
- [ ] Use `pg-boss` (already installed, Phase 3) for the async send queue + retry/backoff — no separate BullMQ/Redis at MVP [BACK][P0]

### 8.2 Events — account & booking basics
- [ ] Email: verify account [BACK][P0]
- [ ] Email: reset password [BACK][P0]
- [ ] Email: booking confirmation (post-payment) [BACK][P0]
- [ ] Email: payment receipt [BACK][P1]
- [ ] Email: cancellation/refund notice [BACK][P1]

### 8.3 Events — request-to-book cycle (previously missing — this is what makes the model actually work)
- [ ] Pro notification: new booking request received [PRO][P0]
- [ ] Email to client: "your request was accepted — pay your deposit within [X] days" **with a deep link straight to the payment step** [BACK][P0]
- [ ] Email to client: "your request was declined" [BACK][P0]
- [ ] Email to client: "your request expired (no response from the venue)" [BACK][P0]

### 8.4 Events — visits & cashback
- [ ] Pro notification (message and/or email): new visit booked, with date/time [PRO][P0]
- [ ] Email to client: visit booking confirmation [BACK][P0]
- [ ] Email to client: visit cancelled by venue [BACK][P1]
- [ ] Email to client: cashback claim received / under review [BACK][P0]
- [ ] Email to client: cashback claim verified & paid [BACK][P0]
- [ ] Email to client: cashback claim rejected (with reason) [BACK][P1]

> Deferred to post-MVP: SMS (any channel), booking reminders (T-7/T-1), in-app notification center, notification preferences, web push.

---

## PHASE 9 — Frontend: Client app (Next.js, App Router, SSR/SSG)

### 9.1 Setup & shell
- [x] Wire `packages/ui`, `i18n` (next-intl), `types`, API client into the Next.js app [CLIENT][P0] — ✅ Lot 5, consolidé Lot 6 (`@zwadj/api-client` partagé avec le Pro, D18)
- [x] Configure App Router structure + locale segment (`/fr`, `/ar`) [CLIENT][P0] — ✅ squelette, renforcé Lot 5 (`dir` RTL réel vérifié au build)
- [~] Build header (...) [CLIENT][P0] — **partiel** : seul le volet état de session (marque, Connexion/Inscription ↔ compte+déconnexion) est livré (Lot 5). La vraie nav (Salles/Prestataires/etc.) est explicitement hors périmètre de la tranche Auth — appartient à la tranche Accueil/nav, pas encore commencée.
- [ ] Build a single reusable "Bientôt disponible / قريباً" page (FR/AR) [CLIENT][P0]
- [x] Build footer [CLIENT][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:605 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Add global toast/notification host [CLIENT][P1]
- [x] Add auth context + protected routes — ⚠ **« middleware-based » est une hypothèse ERRONÉE, corrigée au Lot A11b** [CLIENT][P0] : contexte auth ✅ Lot 5 ; la protection est **côté client** parce que le middleware ne peut voir aucun signal de session (access token en mémoire D2, cookie refresh restreint au path `/api/v1/auth`). Première page protégée : `/compte` (A11b)
- [ ] Add scroll-restore on route change [CLIENT][P2]

### 9.2 Auth screens
> Each screen below must be responsive (mobile/tablet/desktop) and keyboard/focus-navigable (AA) **before it's considered done** — not as a separate pass at the end.
- [x] Register screen + validation [CLIENT][P0] — ✅ Lot 5
- [x] Login screen + validation [CLIENT][P0] — ✅ Lot 5
- [x] Email-verification screen [CLIENT][P0] — ✅ Lot 5 (gère lien ouvert connecté/non connecté, protection double-montage StrictMode)
- [x] Forgot/reset password screens [CLIENT][P0] — ✅ Lot 5 (état "lien tronqué sans token" géré explicitement)
- [x] Loading/error/success states for each [CLIENT][P0] — ✅ Lot 5

### 9.3 Home (SSG/ISR)
- [ ] Hero + structured search bar (place/date/guests/budget) [CLIENT][P0]
- [x] Map placeholder: blurred Alger map background image + "Carte à venir / قريباً الخريطة" overlay (FR/AR) — no map library, no tile provider decision needed at MVP [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:620 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)* ⛔ *(D351 : **la carte réelle remplace ce placeholder** sur l'accueil et la recherche ; décision produit n° 2 annotée. Annoté, pas réécrit.)*
- [ ] Featured venues grid + photo carousel (`next/image`) [CLIENT][P0]
- [x] "How it works" / "Why Zwadj" sections [CLIENT][P2] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:622 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*

### 9.4 Search & filters (SSR)
- [x] Results list bound to `GET /venues` (server-rendered) [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:625 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Map placeholder (same component as 9.3, above or beside the results list) [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:626 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)* ⛔ *(D351 : **la carte réelle remplace ce placeholder** (rang 53). Annoté, pas réécrit.)*
- [x] Capacity slider filter [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:627 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Budget slider filter [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:628 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Amenities multi-select filter [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:629 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Sort control (recommended/price/rating) [CLIENT][P0]
- [x] Reset filters [CLIENT][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:631 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Results count + empty/loading/error states [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:632 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] URL-synced filter state (search params — natural fit for SSR) [CLIENT][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:633 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*

### 9.5 Venue detail (SSG/ISR)
- [ ] Magazine gallery (5 photos) + lightbox [CLIENT][P0]
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-12** (`docs/preuves/front-client/FC-12/`, clôture `aec8141`) : la VISIONNEUSE est livrée (Échap, flèches inversées en RTL, focus rendu, `alt`) ; la mise en page « magazine » à cinq photos NE l'est PAS : l'entrée reste ouverte sur la mise en page. Aucune e2e ne couvre la visionneuse (geste de Ko n° 4). Annoté à l'intégration, pas réécrit.)*
- [x] Visite virtuelle Matterport : iframe montée **au geste utilisateur uniquement** (D45 — même principe que l'ancien viewer 360° envisagé), depuis `matterportModelId` du DTO public. Aucune bibliothèque de viewer à intégrer côté Zwadj (contrairement à Photo Sphere Viewer/Pannellum envisagés initialement) — Matterport sert son propre embed [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:637 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Rating/reviews count, capacity, base price [CLIENT][P0]
- [x] Amenities icons [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:639 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Tabs: description / services / reviews [CLIENT][P1]
- [ ] Save ♥ button [CLIENT][P2]
- [x] "Réserver une visite" button → visit slot picker (dep: 6.4) — separate CTA from the party-booking sticky panel [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:642 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Sticky booking panel → shows venue's slot templates → opens calendar [CLIENT][P0]

### 9.6 Calendar, quote & request submission (request-to-book, not instant-book)
- [ ] Slot selector: show available `SlotTemplate`s for the date/venue (not just a single day toggle) [CLIENT][P0]
- [ ] Dual-month calendar with per-date pricing [CLIENT][P0]
- [ ] Season color legend + cheapest-months strip [CLIENT][P1]
- [x] Block past/fully-booked dates; show partially-available dates when in multi-slot mode [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:649 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Guest count selector (±, min/max) [CLIENT][P0] ⚠ *(D321, 01/10/2026 : **NE TIENT PAS — reste ouverte.** D315 l'avait classée RÉALISÉ « sans ± » ; re-confrontée à `b5bd382` : le panneau porte un champ numérique libre, ni « ± » ni bornes min/max — c'est ce que l'entrée demande. `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Service selection UI adapted per `pricingType`: checkbox for `fixed`, auto-computed total (× guests) for `per_guest`, tier radio-select for `tiered`, quantity stepper for `per_unit` — live total updates on every change [CLIENT][P0]
- [ ] Quote summary panel + deposit (30%) + TVA/fee breakdown [CLIENT][P0]
- [ ] Payment-method choice on the request form: "online (−1000 DA)" vs "cash on-site" — sets `Booking.paymentMethod`, informational only at request stage since payment happens after acceptance [CLIENT][P0]
- [x] Request form (contact details) + validation [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:654 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Submit as **booking request** (not payment) — `POST /bookings` [CLIENT][P0]
- [x] **CTA label must read "Envoyer la demande" (or equivalent), never "Procéder au paiement"** at this step — the quote screen submits a request, it never triggers Chargily checkout. A "Procéder au paiement" button here is a request-to-book regression (caught once already in a redesigned mockup) [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:656 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] "Request sent" confirmation screen — explains the venue must accept before payment, and links to "Mes réservations" showing the request as "En attente" [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:657 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*

### 9.7 Post-request client screens (previously missing)
- [x] "My requests/bookings" page listing all statuses (pending, accepted, declined, expired, confirmed, cancelled) [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:660 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] "My visits" page listing booked visit slots [CLIENT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:661 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Request detail view showing current status + next action [CLIENT][P0]
- [ ] Payment step screen — reached only after a request is accepted (via email deep link or from "my requests") [CLIENT][P0] (dep: Phase 7)
- [ ] On the payment step: clear online-payment CTA showing the −1000 DA discount already applied [CLIENT][P0]
- [ ] On the payment step: "I'll pay cash on-site" path — explains the booking stays "accepted" until the venue confirms cash receipt, and shows the cashback-claim option [CLIENT][P0]
- [ ] Payment success screen (return from Chargily) → shows booking confirmed [CLIENT][P0]
- [ ] Payment failure screen (return from Chargily) → retry option, request stays "accepted" until paid [CLIENT][P0]
- [ ] Cashback claim form: upload receipt photo/file + submit (dep: 6.5) [CLIENT][P0]
- [ ] Cashback claim status view (pending review / verified / paid / rejected) [CLIENT][P1]

### 9.8 Other client pages
- [x] Account/profile — settings livrés au Lot A11b : `/{locale}/compte`, profil (`firstName`/`lastName`/`phone` sur `User`), e-mail, mot de passe (D42), demande de suppression. `robots: noindex`. Bookings/visits/cashback claims restent à faire [CLIENT][P1]
- [x] Rond à initiales + menu de compte dans l'en-tête (Lot A11b) — `AccountMenu` de `@zwadj/ui` réutilisé tel quel, **sans** « Ajouter une salle » [CLIENT][P0]
- [x] **Garde de session de `/compte` CÔTÉ CLIENT, pas middleware** [CLIENT][P0] — corrige l'hypothèse de 9.1 : l'access token vit en mémoire (D2) et le cookie refresh est restreint au path `/api/v1/auth`, le middleware ne voit AUCUN signal de session

### 9.9 Client cross-cutting
- [ ] Locale routing `/fr` `/ar` + hreflang tags [CLIENT][P0]
- [ ] Meta tags, sitemap, robots.txt, OG tags [CLIENT][P1]
- [ ] Code splitting per route (default with App Router — verify no accidental large client bundles) [CLIENT][P1]
- [ ] Image lazy-loading + responsive images via `next/image` [CLIENT][P1]

> Deferred to post-MVP: "Prestataires" vendor directory (shows "Bientôt" for now), Inspirations/magazine, "Mes outils" planning tools, "Communauté" forum, favorites, real interactive map (Leaflet + tile provider decision), multi-point guided 360° tour (Matterport/Kuula), PWA offline cache. ⛔ *(D351 : « real interactive map (Leaflet + tile provider decision) » est **LIVRÉE pour Leaflet** (rang 53) ; **le fournisseur de tuiles reste à décider** (BLOQUE le lancement). Annoté, pas réécrit.)*

---

## PHASE 10 — Frontend: Pro app (React + Vite SPA)
> Each screen below must be responsive and keyboard/focus-navigable **before it's considered done** — not as a separate pass at the end.

- [x] Wire shared packages into pro app [PRO][P0] — ✅ Lot 6 (`@zwadj/api-client`, `@zwadj/i18n` via i18next, `@zwadj/ui`)
- [x] Pro auth + role-gated routing [PRO][P0] — ✅ Lot 6 (`RequireProSession` : anonyme→login, CLIENT connecté→écran de refus explicite D23, PRO→coquille protégée) ⛔ *(D321, 01/10/2026 : **D23 CHANGE** — arbitrage de Ko D-1, mot pour mot : « D23 devient : l'app Pro accepte un PRO hors de `/admin`, et un ADMIN sous `/admin` seulement. » Réalisé par ADM-2, qui attend son rang ; aujourd'hui tout rôle ≠ PRO reste refusé.)* ⛔ *(D350, 17/11/2026 : **FAIT** — ADM-2 est clos (rang 52) : l'app Pro accepte un ADMIN sous `/admin` seulement et un PRO hors de `/admin` ; « qui attend son rang » et « tout rôle ≠ PRO reste refusé » sont **PÉRIMÉS**. Annoté, pas réécrit.)*
- [ ] Dashboard overview (bookings, revenue, KPIs) [PRO][P0]
- [x] Booking requests inbox — list `pending` requests + status filters [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:692 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Request detail view + **accept/decline actions** [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:693 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Surface overlapping-pending-requests warning when viewing/accepting a request (dep: 6.2 overlap detection) — this is where the pro makes the manual call your booking model requires [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:694 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Handle accept failure cleanly (DB exclusion constraint rejected it — another request was already accepted for that slot) [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:695 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Calendar view of accepted/confirmed bookings, per slot [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:696 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Availability blocking UI [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:697 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Slot template editor (create/edit custom slots, pick from the 3 standard examples) [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:698 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Dynamic pricing rules editor [PRO][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:699 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] **Service editor**: create a service, choose `pricingType` (fixed/per_guest/tiered/per_unit), fill price/tiers accordingly [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:700 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] **Visit availability editor**: set day-of-week + time ranges dedicated to visits (dep: 6.4) [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:701 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] "My visits" list — upcoming visit bookings, with client contact info to reach out on conflicts [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:702 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Walk-in booking creation form (creates as `confirmed` directly), **using the same service-picking UI as the client quote** (dep: 6.3) [PRO][P0]
- [ ] Client management view [PRO][P1]
- [ ] Revenue dashboard + commission breakdown — **commission rate shown read-only** (set by Zwadj admin, not editable by the pro) [PRO][P1]
- [x] Venue listing editor (info, amenities, bookingMode single/multi) [PRO][P0] — Lot A5 : liste + formulaire partagé création/édition FR/AR RTL, sélecteur ville en `<optgroup>`, suppression via `ConfirmDialog`, statut D33 optimiste avec revert. Volet **visite virtuelle Matterport** livré au Lot A6a (D45) ; volet **photos** reste à faire (à coder par-dessus la même page)
- [x] Media upload/manage UI — volet PHOTOS (upload, ordre ↑/↓, alt FR/AR) [PRO][P1] — ✅ **Lot A6a-P.** File d'upload SÉQUENTIELLE (ré-encodage sharp côté serveur), plafond compté AVANT de démarrer la file, échec unitaire non bloquant. Réordonnancement SÉRIALISÉ, sans état optimiste : l'ordre affiché ne change qu'au remplacement en bloc du tableau serveur, tout échec ⇒ refetch + « rafraîchis et réessaie ». Alt FR/AR : les DEUX champs partent toujours (`.strict()` + `.refine(len>0)` ⇒ un corps `{}` part en 400) et un champ vidé part en **`null`, jamais en `""`** (`optionalText` est `.trim().min(1)`). Suppression = 204 sans corps ⇒ **refetch obligatoire**, la couverture est re-résolue depuis l'état rechargé
- [x] **Correctif A6a-P-① — URL des médias relatives** [PRO][P0] — `publicUrl()` renvoie `/api/v1/media/<clé>` et son contrat dit « les fronts préfixent leur base API » : personne ne le faisait. Vite sert le Pro sur `:5173`, l'API écoute sur `:3001`, **sans proxy `/api`** ⇒ toutes les vignettes cassées, **y compris la couverture de la liste (défaut antérieur, A11a)**. `mediaSrc()` ne préfixe QUE le relatif — préfixer aveuglément casserait l'adapter S3/CDN de prod
- [x] **Même préfixage refait côté CLIENT** (`apps/client/src/lib/media-url.ts`, Lots A7/A8) [FRONT][P0] — **sans `remotePatterns` : `next/image` n'est PAS utilisé**, les vignettes sont déjà générées à la bonne taille par le pipeline A4 et un second ré-encodage n'apporterait rien

### A7 — Recherche SSR Client (livrée)
- [x] Route `/[locale]/salles`, rendue par le serveur, trois états DISTINCTS : résultats, zéro résultat, **API muette** — on ne dit pas « aucune salle » quand on n'en sait rien [FRONT][P0]
- [x] Filtres/tri/pagination **fonctionnels sans JavaScript** : `<form method="get">`, tri dans le formulaire, pagination en LIENS (un « charger plus » ne produit aucune URL indexable) [FRONT][P0]
- [x] `search-query.ts` PUR et testé à part : dinars ⇄ centimes, rejet des saisies non entières (pour qu'aucun 400 n'atteigne une page indexée), omission des valeurs par défaut dans l'URL (sinon contenu dupliqué), fenêtre de pagination bornée [FRONT][P0]
- [x] Placeholder carte « Carte à venir/قريباً » (décision produit n°2) [FRONT][P1] ⛔ *(D351 : le placeholder n'existe plus, la carte est réelle ; décision produit n° 2 annotée. Annoté, pas réécrit.)*
- [ ] Tri « recommandé » — **volontairement NON fait** : absent de `VENUE_LIST_SORTS`, sans signal à consommer avant le Flux B ; l'ajouter rouvrirait le contrat A3 et sa requête SQL [BACK][P2]

### Flux B — Créneaux & tarification (B1 et B2 livrés, B3 à moitié)

**B1 — Créneaux de fête ✅**
- [x] Migration `slot_templates.base_price_cents` + `CHECK > 0`. D46 : le prix appartient au CRÉNEAU [BACK][P0]
- [x] CRUD pro `/venues/:id/slot-templates` ; les créneaux voyagent dans `VenueProDTO.slotTemplates` (patron des photos, aucun GET dédié) [BACK][P0]
- [x] 4 invariants dans la TRANSACTION : chevauchement (intervalles semi-ouverts — deux créneaux qui se touchent sont légaux), `SINGLE_SLOT` ⇒ exactement un actif, salle publiée jamais sans créneau, `venues.base_price_cents` recalculé [BACK][P0]
- [x] Suppression dure refusée dès qu'un devis/réservation référence le créneau (409 `SLOT_TEMPLATE_IN_USE`) — le retrait passe par `isActive: false` [BACK][P0]
- [x] Garde de publication admin : ≥ 1 créneau actif [BACK][P0]
- ⚠ **LEÇON** : j'avais plafonné `endMinutes` à 1440, ce qui **interdisait la soirée de mariage algérienne**. Le CHECK `slot_templates_minutes_valid` (posé en `20260707000001`) autorise 2880 et donne l'exemple « 20h→02h = 1200→1560 ». **Le schéma existant fait autorité sur une intuition.**
- ⚠ **LEÇON** : ma migration redéclarait une contrainte existante ⇒ `42710` au rejeu. **Grepper les migrations avant d'ajouter une contrainte nommée.**
- [ ] B4 devra DIRE au pro que le prix saisi à la création de la salle est écrasé dès le premier créneau, sinon il croira à un bug [PRO][P1] ⛔ *(D320 : **point du chemin de l'argent « B:728 » nommé par Ko (D318)** — « B:728 » est la ligne de cette entrée à `ffd32e9` (table de D315) ; s'ouvre seul, sur son arbitrage, sous la méthode renforcée ; la pause tient. Renvoi : `AGENTS.md`, point E3.)*
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*

**B2 — Moteur de prix ✅** (migration destructive relue par Ko)
- [x] `DELETE FROM pricing_rules` (table jamais utilisée) ; `multiplier_bps` → `price_cents` ABSOLU ; `slot_template_id` NOT NULL ; `CHECK > 0` [BACK][P0]
- [x] **FK COMPOSITE `(slot_template_id, venue_id)`** + clé candidate `UNIQUE (id, venue_id)` : sans elle une règle de la salle A pointerait un créneau de la salle B et le « à partir de » de A intégrerait un prix étranger. Prouvée en intégration [BACK][P0]
- [x] `pricing-engine.ts` PUR : `HOLIDAY > WEEKDAY > SEASON`, puis priorité, puis la plus récente, **puis l'`id`** — sans ce dernier départage, deux règles créées dans la même transaction donneraient un prix dépendant de l'ordre de lecture SQL, donc **un prix qui change tout seul entre l'affichage et le devis** [BACK][P0]
- [x] Il reçoit un `CalendarDay` déjà décomposé : extraire le jour de la semaine d'un `Date` choisirait un fuseau en silence, et un mariage du vendredi soir deviendrait un jeudi sur un serveur UTC [BACK][P0]
- [x] **UNE SEULE formule du « à partir de »**, `syncVenueBasePrice`, partagée par les deux services — minimum des créneaux actifs ET de leurs règles actives, sinon une promotion de basse saison ne se voit jamais en recherche [BACK][P0]
- [x] Type de règle NON modifiable ; champs requis dépendants du type (une règle muette se saisirait sans erreur puis ne s'appliquerait jamais) [BACK][P0]
- [x] `roundToDinar` écrite et testée mais **jamais appelée** : la résolution ne fait aucune arithmétique. Elle attend le premier calcul dérivé — **commission** [BACK][P1]
- [x] B4 devra montrer au pro le **prix résolu par date**, pas seulement sa grille : c'est le seul moyen qu'il vérifie que « une seule règle gagne » produit ce qu'il croyait saisir [PRO][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:738 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*

**B3 — Disponibilité 🟡**
- [x] `availability-engine.ts` PUR (13 tests). **Aucune migration nécessaire** : `AvailabilityBlock` + index GiST existent déjà [BACK][P0]
- [x] Tout en **millisecondes époque**, `dayStartMs` fourni par l'appelant ⇒ le fuseau se décide à la frontière, une seule fois. Fait marcher la soirée 20h→02h contre une réservation de la nuit suivante [BACK][P0]
- [x] `BLOCKED` > `BOOKED` > `REQUESTED` > `AVAILABLE`. `REQUESTED` ne verrouille rien mais est SIGNALÉ [BACK][P0]
- [x] Recouvrement HORAIRE, pas identité de créneau (walk-in sans `slotTemplateId`) ; `SINGLE_SLOT` ferme la journée sans écraser un `BLOCKED` [BACK][P0]
- [x] **`GET /venues/:slug/availability?from=&to=`** — **LIVRÉ (D48–D50)**. Fenêtre ≤ 92 jours rendus, dans les 18 mois de D46. C'est LÀ que le fuseau Algérie (UTC+1, sans heure d'été) se décide [BACK][P0]
- [x] Tests d'intégration de l'endpoint — **22 tests** [BACK][P0]
- [x] CRUD des **blocages pro** — **LIVRÉ (D51)**, 17 tests d'intégration. Verrou `SELECT … FOR UPDATE` sur `venues` : une contrainte `EXCLUDE` ne traverse pas deux tables, le conflit bloc↔réservation est applicatif [BACK][P0]
- [x] ~~⛔ **RESTE** — à l'acceptation d'une réservation : **attraper** `bookings_no_overlap_accepted_confirmed`, ne jamais la redoubler en code [BACK][P0]~~ ⛔ **PÉRIMÉE, BARRÉE LE 23/09/2026 (D303), CONFRONTÉE À `HEAD`** : la traduction existe — `isExclusionViolation` → 409 `BOOKING_SLOT_TAKEN` dans `acceptUnderVenueLock`, seul site qui écrit `ACCEPTED` ; depuis `909702a` (03/08), déplacée par S5b (`682ea4c`) ; mesurée en intégration, gardée par S5b-4. ⚠ La correction de F1 touche ce même `try/catch` : `ZWADJ_CONTINUITE.md`, cadrage du rang 23, § 9 et MD-F1-3.

**B4 / B5 / B6 — LIVRÉS**
- [x] **B4a** — les **9 méthodes** `@zwadj/api-client` (créneaux, règles, blocages) + 10 tests. ⚠ **B1, B2 et B3 avaient livré leurs endpoints sans AUCUNE contrepartie client** : vérifier la présence des méthodes fait désormais partie de la revue d'un lot API. [FRONT][P0]
- [x] **B4b** — volet créneaux + prix (`slots-section.tsx`). **D52 : l'heure de fin est DÉDUITE** — `<input type="time">` plafonne à 23:59 et ne peut pas dire « 02h du lendemain ». Fin ≤ début ⇒ +1440, et l'écran le DIT. [PRO][P0]
- [x] **B4c** — variantes de prix par créneau (`pricing-rules-editor.tsx`). **D53 : une saison PEUT enjamber décembre** (nov→fév) — aucune validation d'ordre côté écran, les mois couverts sont affichés. Type non modifiable, ordre de résolution ANNONCÉ (sinon le pro croit à un cumul). [PRO][P0]
- [x] **B4d** — volet blocages (`blocks-section.tsx`). **D54 : la date de fin est INCLUSIVE à l'écran**, exclusive dans l'API — « du 3 au 10 » doit bloquer le 10. [PRO][P0]
- [x] **B5** — calendrier client (prix par date × créneau, sélection). **D56 : semaine du DIMANCHE au samedi**, week-end vendredi-samedi. Le prix d'une case est le minimum des créneaux **réellement libres**. [FRONT][P0]
- [x] **B6** — calendrier de la salle côté PRO (l'écran du design), route `/salles/:id/calendrier`. **LECTURE SEULE** ⛔ *(D322 : route **supprimée par UIP-A (D130)** ; son dernier lien, dans l'assistant d'une salle, menait encore vers elle — réparé au rang 30, il vise `/calendrier`)*, consomme l'endpoint **public** : un endpoint pro parallèle finirait par répondre autrement et le pro verrait autre chose que ses clients. ⚠ La légende « Acompte reçu » du design appartient au **lot Réservations**, pas ici. [PRO][P0]
- [x] **UI-N1** — navigation principale du site client (`site-nav.tsx`). ⚠ `usePathname` DOIT venir de `../i18n/navigation` (rend `/salles`) et non de `next/navigation` (rend `/fr/salles`) : l'erreur casserait l'onglet actif **en arabe seulement**. [FRONT][P0]
- [x] **Dette de test soldée** — `apps/pro/src/test-support/client-doubles.ts` : `VenueProClient` était recopié dans **sept** fichiers, ~230 lignes supprimées. [FRONT][P1]

**Flux C — Visites (D47, D58, D59, D60 — C1/C2/C2b livrés)**
- [x] `VisitAvailability` / `VisitBooking` existaient DÉJÀ en base avec leurs `CHECK` : **C1 et C2 n'ont exigé AUCUNE migration**. Auto-confirmées, **aucune approbation pro**. [BACK][P0]
- [x] **C1 — plages hebdomadaires de visite, CRUD pro.** `POST` / `PATCH` / `DELETE /venues/:id/visit-availabilities[/:availabilityId]` + `GET /pro/venues/:id/visit-availabilities`. 15 tests d'intégration. [BACK][P0]
  - Chevauchement **refusé le MÊME jour seulement** (dimanche et lundi ne se rencontrent jamais) ; deux plages **bout à bout** (fin 12:00, début 12:00) sont **acceptées**. Refusé parce que C2 découpe les plages en créneaux : deux plages qui se recouvrent sortiraient le même rendez-vous deux fois.
  - La modification vérifie l'**état RÉSULTANT**, pas le patch : déplacer une plage d'une heure peut la faire tomber sur sa voisine sans qu'aucun champ envoyé ne le laisse voir.
  - ⚠ Une visite **ne franchit PAS minuit** (`CHECK` à **1440**), contrairement aux créneaux de fête (**2880**). Deux systèmes, deux bornes — le schéma fait autorité.
  - Les plages **ne voyagent PAS dans `VenueProDTO`** : D47 en fait un système à part avec son propre écran.
  - Suppression **DURE** : `VisitBooking` porte un `scheduledAt`, pas un `visitAvailabilityId` — retirer une plage n'annule aucun rendez-vous pris.
- [x] **C2 — découpage en créneaux + `GET /venues/:slug/visit-slots?from=&to=`** (public). `visit-slots-engine.ts` PUR, 13 tests unitaires + 10 d'intégration. [BACK][P0]
  - **D58 — une visite dure 30 minutes** (`VISIT_DURATION_MINUTES`), constante partagée, **jamais une colonne**. Une plage ne rend que des créneaux **ENTIERS** : 09:00→10:20 rend deux rendez-vous et s'arrête à 09:30.
  - Les visites **ignorent totalement les fêtes** : une salle louée toute la soirée du dimanche expose quand même ses créneaux de visite du matin (*testé*).
  - Le passé se filtre **à la MINUTE**, pas au jour : un rendez-vous de 09:00 n'a plus de sens à 14:00.
  - Un rendez-vous `CANCELLED` **libère** son créneau.
- [x] **C2b — exclusivité + canaux.** Migration `20260729000000_visits_exclusive_and_pro_channels`, 7 tests d'intégration. [BACK][P0]
  - ⚠ **D59 SUPERSÈDE D47** : le chevauchement n'est **plus toléré**. Index unique **PARTIEL** `visit_bookings_no_double_confirmed` sur `(venue_id, scheduled_at) WHERE status = 'CONFIRMED'`. Garanti **en base** — une vérification applicative laisse une fenêtre entre le test et l'insertion, et deux clients qui cliquent sur le même créneau à la même seconde sont le cas **probable**. Le filtre partiel est ce qui permet à une **annulation de LIBÉRER** le créneau.
  - Un créneau pris reste **RENDU**, marqué `taken`, plutôt que retiré : une liste qui se contracte donne l'impression que la salle ne fait pas de visites ce jour-là.
- [x] **D60 — canal de notification TRANCHÉ.** ~~⚠ canal SMS NON tranché~~ → `ProProfile.notifyByEmail` / `notifyBySms`, **deux booléens** (un enum `{EMAIL,SMS,BOTH}` exploserait dès le troisième canal). `CHECK pro_profiles_one_channel_required` **interdit de tout couper** — un pro sans canal ne verrait plus jamais une demande arriver. `NotificationChannel += SMS`, **transport WhatsApp** (ce que les pros algériens utilisent réellement), destinataire `ProProfile.phone`. [OPS][P0]
- [x] ⛔ **C3 — PROCHAIN LOT : prise de rendez-vous par le client.** Auto-confirmée ; **409 si le créneau est pris** — la base le garantit déjà (D59), le service doit **traduire le `P2002`** en conflit propre et **jamais le redoubler** d'une vérification applicative ; notification du pro selon D60. Reste à concevoir : corps de la demande, annulation par le client, service d'envoi WhatsApp. [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:777 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] ⚠ **À DÉCIDER AVANT C3** : fournisseur WhatsApp (API Cloud de Meta ? agrégateur local ?) et envoi **synchrone ou via pg-boss**. [OPS][P0]
- [x] **C4 — écran pro des plages de visite** [PRO][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:779 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] **C5 — écran client de prise de rendez-vous** [FRONT][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:780 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] `@zwadj/api-client` n'a **aucune** méthode pour les visites : volontaire, elles appartiennent à C4/C5. Ne pas les inventer avant. [FRONT][P1]

### A8 — Détail salle Client (livré)
- [x] Route `/[locale]/salles/[slug]`, **rendu à la demande + ~~`revalidate: 300`~~** ⛔ *(D348, 16/11/2026 : **`revalidate: 300` est RETIRÉ** — `getVenueBySlug` lit l'API en `cache: "no-store"` : avec le cache de 300 s, la fiche d'une salle masquée ou supprimée restait servie en 200 (mesuré sur un build de production). Barré avec son motif, pas effacé.)* (pas de `generateStaticParams` : interroger l'API au build ferait un site sans salles quand la CI tourne API éteinte) [FRONT][P0]
- [x] **404 HTTP** sur slug inconnu / non publiée / `HIDDEN` (D33) / API muette — jamais de soft-404 en 200 [FRONT][P0]
- [x] Bandeau `TEMPORARILY_UNAVAILABLE`, page entièrement consultable (D33) [FRONT][P0]
- [x] **iframe Matterport montée AU GESTE**, coût de données annoncé avant le clic, lien externe toujours rendu comme repli sans JS [FRONT][P0]
- [x] Galerie sans visionneuse JS (lien vers l'original) ; couverture en `loading="eager"` (LCP), suivantes en `lazy` ; alt du pro faisant foi [FRONT][P0]
- [x] CTA réservation/visite présents et réellement `disabled`, avec la raison écrite (Flux B/C) [FRONT][P0]
- [x] `generateMetadata` : titre, description (accroche du pro, jamais la description longue tronquée), image OG depuis la couverture [FRONT][P1]
- [x] Page **404 bilingue** dédiée aux salles (aujourd'hui `_not-found` par défaut) [FRONT][P1] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:791 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [x] Données structurées schema.org sur le détail (backlog 23.8) [FRONT][P1]
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-10** (`docs/preuves/front-client/FC-10/`, clôture `eb98ee7`) : schema.org `EventVenue` sur la fiche, FR et AR. ⚠ **`hreflang`, sitemap et `robots` restent ABSENTS** : entrée neuve (D342, R-9), BLOQUE le lancement (règle SEO de D216). Annoté à l'intégration, pas réécrit.)*
- [x] Rond à initiales + menu de compte (Lot A11a) — `useDismissLayer` EXTRAIT de `ConfirmDialog` et partagé (un seul piège de focus dans le dépôt) ; `ConfirmDialog` recâblé dessus, ses tests A5 servant de filet de régression [PRO][P0]
- [x] Page « Configuration du compte » (Lot A11a) — profil (`businessName`/`phone`/`phone2`), e-mail, mot de passe (D42 : AUCUN champ « ancien » quand il n'en existe pas), demande de suppression (TROIS états, formulation verrouillée « validée par Zwadj ») [PRO][P0]
- [x] « Nouvelle salle » DÉPLACÉ de l'en-tête de liste vers le menu (A11a) — **mais conservé dans l'état vide** : un pro sans aucune salle ne doit pas deviner qu'il faut ouvrir un menu. Écart assumé, à confirmer [PRO][P0]
- [x] **Section « Visite virtuelle » (Lot A6a, D45)** — champ de saisie ID/URL Matterport, bouton « Enregistrer » et « Retirer la visite », lien « Ouvrir dans un nouvel onglet » (aucun aperçu embarqué au MVP, A6b annulé). **Section AUTONOME, hors du `<form>` principal** : son endpoint (`PATCH .../virtual-tour`) est distinct du PATCH général de la salle, donc son propre bouton — un submit imbriqué aurait fait partir deux requêtes sur une touche Entrée. À la création : renvoi textuel (même patron que les équipements), le champ n'existe qu'en édition [PRO][P0]

---

## PHASE 11 — Offline-first & synchronization (Pro) — **DEFERRED, POST-MVP**
> Not part of the MVP scope. Kept here for when the pro app's usage volume justifies it. Two cheap decisions to preserve now for free: UUIDv7 IDs (already an MVP invariant) and server-authoritative bookings (already an MVP invariant) — both make this phase easier to add later without a rewrite.

- [ ] Register Service Worker in pro app [PRO][P0]
- [ ] Precache app shell + static assets [PRO][P0]
- [ ] Runtime-cache GET API responses (stale-while-revalidate) [PRO][P0]
- [ ] Init IndexedDB stores (venues, bookings, syncQueue, txLog) [PRO][P0]
- [ ] Read path: serve bookings from IndexedDB when offline [PRO][P0]
- [ ] Write path: queue mutations with timestamp + version [PRO][P0]
- [ ] Online/offline status detection + UI indicator [PRO][P0]
- [ ] Sync trigger on reconnect [PRO][P0]
- [ ] Push queued changes to `POST /sync` [PRO][P0]
- [ ] Implement `POST /sync` server handler [BACK][P0]
- [ ] Implement `GET /sync` pull (since last sync) [BACK][P0]
- [ ] Conflict detection (server vs local timestamp/version) [PRO][P0] (dep: 3.7 AuditLog)
- [ ] Conflict resolution: last-write-wins for editable fields only [PRO][P0]
- [ ] Conflict resolution: BOOKINGS/AVAILABILITY are server-authoritative — reject the losing write, never LWW (prevents double-booking) [PRO][P0]
- [ ] Surface rejected-booking conflict to the pro with a clear resolution prompt [PRO][P0]
- [ ] Use client-generated UUIDv7 for offline-created bookings (no ID collision on sync) [PRO][P0] (dep: 4 UUID convention)
- [ ] Implement tombstones for offline deletes (sync deletions correctly) [PRO][P1]
- [ ] Maintain a per-device "last pulled at" cursor [PRO][P0]
- [ ] Conflict resolution: manual-merge UI [PRO][P1]
- [ ] Retry with exponential backoff on sync failure [PRO][P1]
- [ ] Write offline + conflict integration tests [PRO][P0]

---

## PHASE 12 — Back-office / Admin — **NO SEPARATE APP AT MVP**
> Decision: at MVP scale (a handful of venues in one city), a 4th application is unjustified surface area. Validation/publishing is done via protected API endpoints + direct DB access (DBeaver) for internal use. Revisit once volume or a non-technical team member needs a guided UI.

⛔ *(D320, 01/10/2026 : **cette décision est RÉVISÉE par l'arbitrage de Ko de D318** — « Je veux une page d'administration »
(décision produit n° 4, annotée). Le titre et la décision ci-dessus ne sont **pas** réécrits : ils disent ce qui valait au
MVP initial. Le cadrage est écrit (`ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 28 ») : emplacement — dont une 4ᵉ application
—, langue, premier admin, rejet, sécurité, découpage = **décisions D-1 à D-10, dues à Ko**. Rien n'est ouvert par cette
annotation. D318 ne l'avait pas écrite — écart 4 de la lecture adverse de D320.)*
⛔ *(D321, 01/10/2026 : **D-1 arbitrée par Ko** — « a2. Une section `/admin` dans l'app Pro. » Et, mot pour mot : « Annote
« pas d'app admin » et la décision « une 4ᵉ application n'est pas justifiée » : elles tiennent. » ⇒ **la décision ci-dessus
(« a 4th application is unjustified ») TIENT** ; ce qui change, c'est qu'une **page** d'administration existera, comme
section de l'app Pro. Les autres arbitrages (D-2 à D-10) : `ZWADJ_CONTINUITE.md`, cadrage du rang 28, § 6.)*

- [x] `POST /admin/venues/:id/publish` — protected endpoint (already listed in 6.1) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:830 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] `PATCH /admin/venues/:id/reject` — protected endpoint, sets back to draft with a reason [BACK][P1] ⛔ *(D320 : route, état, motif et information du pro cadrés — décisions D-4 et D-5, dues à Ko ; cadrage du rang 28, § 2.d.)*
- [x] `PATCH /admin/venues/:id/commission-rate` — protected endpoint (already listed in Phase 7) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:832 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] `POST /admin/cashback-claims/:id/verify` and `/pay` — protected endpoints (already listed in 6.5) [BACK][P0]
- [x] Admin role + guard reused from Phase 5 RBAC (no separate admin auth system) [BACK][P0] ✅ *(D321, 01/10/2026 : **réalisé** — re-confronté au code à `b5bd382` ; entrée « RÉALISÉ » de D315 (B:834 à `ffd32e9`) ; `docs/preuves/D321/entrees/confronter-62-sortie.txt`.)*
- [ ] Document the DBeaver-based workflow for internal use (which tables, which fields to check before publishing, verifying cashback claims) [SHARED][P1] ⛔ *(D320 : la création du premier admin par procédure SQL écrite est l'option (c3) de la décision D-3, due à Ko ; cadrage du rang 28, § 2.c.)*

> Deferred to post-MVP (build a real `apps/admin` only if/when justified): users management UI, review moderation queue UI, dispute/refund handling UI, promo-code management, editorial CMS, BI/KPI dashboards, audit-log viewer.

---

## PHASE 13 — Security

- [ ] Enforce HTTPS + HSTS [INFRA][P0]
- [ ] Set secure headers (CSP, X-Frame-Options, etc.) [BACK][P0]
  ⛔ *(D302, 23/09/2026 : toujours absents de l'application — l'audit sécu du 09/09 le relève (contrôles 13, 16,
  17), et à `HEAD` : **0** occurrence de HSTS, CSP, nosniff, anti-encadrement, Referrer-Policy ou
  Permissions-Policy dans `app.setup.ts`, `main.ts`, `next.config.ts`, `vite.config.ts`, et pas de `helmet`. Une
  CSP doit rester compatible avec le script de thème, Google GIS et Matterport (audit). **Pas d'entrée neuve** :
  celles-ci suffisent. Des URL `http://` passent en production : « invariants de production », reports de D302.)*
- [ ] Sanitize/escape all user-rendered content (XSS) [SHARED][P0]
- [ ] CSRF protection for cookie-based flows [BACK][P0]
- [ ] Parameterized queries / ORM only (no raw concat) [BACK][P0]
- [ ] Global + per-endpoint rate limiting [BACK][P0] ⛔ *(D302 : présent, mais stockage mémoire du processus, confiance du proxy non configurée, et `@SkipThrottle` dans cinq contrôleurs à `HEAD` — audit sécu 09/09 · divers, 2 ; reports de D302.)*
- [ ] Brute-force/lockout on login [BACK][P1]
- [ ] Secrets management (env/secret store, no secrets in repo) [INFRA][P0]
- [ ] Encrypt sensitive fields at rest [BACK][P1]
- [ ] Payment anti-fraud checks (amount/idempotency) [BACK][P1]
- [ ] Input validation on every endpoint [BACK][P0]
- [ ] Write audit-log entries on sensitive actions [BACK][P1]
- [ ] Dependency vulnerability scanning in CI [INFRA][P1] ⛔ *(D302 : `pnpm audit` rejoué à la main le 23/09/2026 — 55 avis, 53 GHSA, pièces `docs/preuves/D302/dependances/` ; aucun scan en CI. Reports de D302, « audit sécu 09/09 · dépendances ».)*
- [ ] File-upload validation (type/size/scan) [BACK][P1]

---

## PHASE 14 — Legal compliance (Algeria)

- [ ] Map data flows for Law 18-07 compliance [SHARED][P1]
- [ ] Draft Terms of Service (FR/AR) [SHARED][P1]
- [ ] Draft Privacy Policy (FR/AR) [SHARED][P1]
- [ ] Cookie/tracking consent banner + storage [CLIENT][P1]
- [ ] Implement data export (access right) [BACK][P2]
- [ ] Implement account/data deletion (erasure right) [BACK][P2]
- [ ] Reconcile soft-delete vs erasure: anonymize (not delete) records tied to financial/legal retention [BACK][P2]
- [ ] Draft cancellation & payment terms [SHARED][P1]
- [ ] Add consent checkboxes at registration/booking [CLIENT][P1]

⛔ *(D302, 23/09/2026 : l'audit sécu du 09/09 — contrôle 30 — relève, et c'est vrai à `HEAD` : pages `cgu` et
`confidentialite` réduites à « Bientôt disponible » ; la case d'acceptation de `register-form.tsx` n'est pas
transmise à l'API, sans version du texte ; l'anonymisation d'un compte ne touche pas les instantanés de contact des
réservations. Entrées de D302 : « audit sécu 09/09 · divers », 5, et « · conformité ». L'applicabilité du RGPD ou
du CCPA dépend de l'exploitant et des marchés visés — l'audit ne la tranche pas ; « l'absence d'une bannière
cookies n'est pas à elle seule une preuve de non-conformité » (audit).)*

---

## PHASE 15 — Testing & quality

- [ ] Configure unit test runner (Vitest/Jest) per app [SHARED][P0]
- [ ] Backend unit tests (services, pricing, state machine) [BACK][P0]
- [ ] Backend integration tests (auth, booking, payment webhook) [BACK][P0]
- [ ] Frontend component tests (Client) [CLIENT][P1]
- [ ] Frontend component tests (Pro) [PRO][P1]
- [ ] E2E setup (Playwright) [SHARED][P1]
- [ ] E2E: full request-to-book flow — client requests → pro accepts → client pays via Chargily sandbox → confirmed [CLIENT][P0]
- [ ] E2E: pro walk-in booking [PRO][P1]
- [ ] Concurrency test: two simultaneous "accept" calls on overlapping pending requests → exactly one succeeds (dep: 3.4 exclusion constraint) [BACK][P0]
- [ ] Test: pro walk-in booking + client accepted-but-unpaid request on an overlapping slot → walk-in wins if it locks first, the pending request's later accept is cleanly rejected [BACK][P0]
- [ ] Test: replayed/duplicate `POST /bookings` (same idempotency key) creates one booking [BACK][P0]
- [ ] Test: duplicate/out-of-order Chargily webhook delivery doesn't double-confirm or double-count commission [BACK][P0]
- [ ] Load test critical endpoints (search, availability) [BACK][P1]
- [ ] Security test pass (auth, injection, rate limit) [BACK][P1]
- [ ] Accessibility automated checks (axe) [SHARED][P1]
- [ ] **D43 — les deux volets que `axe` ne teste PAS** [SHARED][P1] — ⚠ le volet **contraste** est propre : le champ prix n'apparaît pas dans la référence. Restent en dette **visuelle** l'**anneau de focus au clavier** et le **placement de l'unité en RTL**. `color-contrast` ne couvre ni l'un ni l'autre — les fermer demande un contrôle humain ou un test de focus dédié
- [x] FR/AR + RTL visual regression checks [SHARED][P1] — ✅ **T4/D124** : pas de captures d'écran (les pixels diffèrent entre Windows et Linux, et un diff de pixels ne dit pas QUOI a bougé). Contrat des **valeurs résolues** des variables CSS, lues après cascade dans le navigateur, 2 apps × 2 thèmes + RTL. Divergences légitimes entre thèmes **gelées** dans `e2e/baselines/tokens-divergents.json`
- [x] **Programme qualité T1 → T4 CLOS** [SHARED][P0] — vérifié par Ko sous Windows : **33 passés, 1 ignoré, 0 échec** en 2,5 min. Compteurs : 808 unitaires, **398** intégration, **34** e2e / 6 fichiers, i18n 844 = 844
- [ ] **Dette d'accessibilité — 19 catégories, priorisée** [SHARED][P1] (dep: T4/D125) — ⚠ **70 nœuds axe = 19 problèmes** ; deux causes pèsent 54 nœuds. Zéro violation ARIA / `label` / `button-name` / `link-name` / `image-alt` / `tabindex` : la dette est **entièrement** du contraste. Ordre de rendement : **(1) 34 nœuds** `opacity: 0.55` sur `.site-nav-link.is-soon` — un `<span>`, non focusable, correction purement chromatique, fichier **partagé** donc à vérifier via D124 ; **(2) 24 nœuds** texte secondaire des cartes salle ; **(3)** 4 paragraphes d'aide + 3 titres `h2` sombres + 3 panneau de filtres + 1 `.field-hint`. ✅ `.alert` du compte client **fermé par D129**
- [x] Accessibilité automatisée (contraste D43, focus clavier, ARIA) [SHARED][P1] — ✅ **T4/D125** : `@axe-core/playwright`, 10 écrans, 2 thèmes, page arabe RTL avec vérification du `dir`, 11 règles ciblées. Remplace le contrôle « à l'œil » de D43/D44. ⚠ Les manquements connus sont **gelés** dans `e2e/baselines/a11y.json` — exiger zéro d'entrée rendrait le test rouge à la livraison, et « rouge = régression » doit rester vrai
- [x] Socle e2e Playwright + concurrence/montage React [SHARED][P0] — ✅ **T1/D118** : `e2e/` à la racine, pile dédiée (ports 3101/3100/5273, base `zwadj_e2e`), A1 bootstrap de session, A2 un appel par montage, A5 parité navigation interne/rechargement. **À la demande, pas une septième porte.** Vérifié par Ko sous Windows : 16 passés, 1 ignoré, 0 échec
- [x] Migration testée sur base NON VIDE [BACK][P0] — ✅ **T3/D123** : `migration-non-empty.int-spec.ts`. ⚠ Applique le SQL directement (`prisma migrate deploy` sort en succès **sans rien appliquer** quand le schema-engine est absent)
- [ ] Seed deterministic test data + factories [SHARED][P1]
- [x] ~~Élargir le `testTimeout` de `apps/api` (5 s par défaut) [BACK][P1] — argon2 à
      m=64MiB/t=3/p=4 et sharp le frôlent sous charge ; quatre faux rouges observés lors
      de l'intégration d'A10. Correctif de configuration séparé, à mesurer avant de
      choisir la valeur~~ — ⛔ **PÉRIMÉE LE 01/09/2026, BARRÉE AVEC SON MOTIF, PAS
      SUPPRIMÉE.** Une décision dont la raison a été invalidée se corrige ; effacée, elle
      serait rouverte de bonne foi comme une piste neuve.
      ⛔ **Motif du retrait, en deux points** : (1) élargir le budget **masquerait un test
      devenu lent** au lieu de le montrer ; (2) la campagne du 01/09 a établi que **le
      budget n'est pas la cause** — au repos le test le plus lourd tient dans environ un
      treizième des 5 000 ms, et le rouge exige un facteur d'environ 55×, c'est-à-dire de
      la CONTENTION. Un budget élargi déplacerait le seuil sans toucher à ce qui le
      franchit.
      ⚠ Ce qui remplace cette piste : sortir de la suite unitaire ce qui paie le KDF réel
      (lot argon2, fait) et traiter la contention de la porte unitaire dans son ensemble
      (lot sharp, ci-dessous).
- [x] Configurer `server.deps.inline: ["next-intl"]` dans `apps/client/vitest.config.ts` [CLIENT][P0] — next-intl est publié en ESM et importe `next/navigation` SANS extension ; hors résolveur Vite, toute suite montant un composant qui touche `src/i18n/navigation` NE SE CHARGE PAS. Découvert en A11b, premier test client à monter un `Link` localisé

> Deferred to post-MVP: offline/sync/conflict tests (Phase 11 is deferred).

---

## PHASE 16 — i18n/localization final validation

- [ ] Audit all strings extracted (no hardcoded text) [SHARED][P0]
- [ ] Complete FR translations [SHARED][P0]
- [ ] Complete AR translations [SHARED][P0]
- [ ] RTL visual check on every screen [SHARED][P0]
- [ ] Verify DZD/date/number formats per locale [SHARED][P1]
- [ ] Verify bilingual emails/SMS/invoices [SHARED][P1]

---

## PHASE 17 — DevOps & infrastructure

- [ ] Write Dockerfile for API [INFRA][P0]
- [ ] Write Dockerfiles for client/pro/admin builds [INFRA][P1]
- [ ] Write docker-compose for local dev (api, db) [INFRA][P0]
- [ ] Define env var schema per environment [INFRA][P0]
  ⛔ *(D302, 23/09/2026 : PARTIELS à `HEAD`, cases laissées telles quelles. Le compose existe — montage PG18 corrigé
  par D292 ; il publie `5432` et crée la base par le superutilisateur de l'image. Le schéma existe
  (`config/env.ts`, `PROD_REQUIRED_EXPLICIT`) mais n'exige en production que la PRÉSENCE. Reports de D302 :
  « audit sécu 09/09 · invariants de production » et « · base ».)*
- [ ] CI: install + lint + typecheck + test on PR [INFRA][P0]
- [ ] CI: build all apps [INFRA][P0]
- [ ] CI: run DB migrations check [INFRA][P1]
- [ ] CD: deploy API to staging on merge [INFRA][P1]
- [ ] CD: deploy frontends to staging [INFRA][P1]
- [ ] CD: production deploy (manual approval) [INFRA][P1]
- [ ] Configure CDN + media bucket [INFRA][P1]
- [ ] Configure reverse proxy / load balancer + TLS [INFRA][P1]
- [ ] Add feature-flag mechanism [INFRA][P2]
- [ ] Define rollback procedure [INFRA][P1]
- [ ] DB migration deploy strategy (zero-downtime) [INFRA][P1]

---

## PHASE 18 — Observability

- [ ] Integrate Sentry (frontend ×3 + API) [INFRA][P1]
- [ ] Centralized structured logging + aggregation [INFRA][P1]
- [ ] Metrics (request rate, latency, error rate) [INFRA][P1]
- [ ] Dashboards (API, DB, queues) [INFRA][P2]
- [ ] Alerting rules (error spikes, downtime, queue backlog) [INFRA][P1]
- [ ] Uptime/health monitoring [INFRA][P1]
- [ ] Privacy-respecting product analytics + funnels [INFRA][P2]

---

## PHASE 19 — Backup & disaster recovery

- [ ] Automated daily DB backups [INFRA][P0]
- [ ] Object-storage backup/versioning [INFRA][P1]
- [ ] Test restore from backup [INFRA][P1]
  ⛔ *(D302, 23/09/2026 : toujours rien au dépôt — audit sécu 09/09, contrôle 29 : « un volume persistant n'est pas
  une sauvegarde ». Reports de D302, « audit sécu 09/09 · base ».)*
- [ ] Define retention/archiving policy [INFRA][P2]
- [ ] Write business-continuity/DR runbook [INFRA][P2]

---

## PHASE 20 — Documentation

- [ ] Architecture overview + ADR index [SHARED][P1]
- [ ] API docs published (OpenAPI/Swagger UI) [BACK][P1]
- [ ] Developer onboarding guide (run locally) [SHARED][P1]
- [ ] Operational runbooks (deploy, rollback, incidents) [INFRA][P2]
- [ ] User/support help docs (FR/AR) [SHARED][P2]
- [ ] Data model diagram [DB][P2]

---

## PHASE 21 — Pre-launch & launch

- [ ] Full QA regression on staging [SHARED][P0]
- [ ] External/security audit pass [SHARED][P1]
- [ ] Performance audit (Core Web Vitals, API latency) [SHARED][P1]
- [ ] SEO basics (meta, sitemap, robots, OG tags) [CLIENT][P1]
- [ ] Load production seed (real venues/cities) [DB][P1]
- [ ] Production data migration dry-run [INFRA][P1]
- [ ] Go-live checklist sign-off [SHARED][P0]
- [ ] DNS cutover + TLS verification [INFRA][P0]
- [ ] Production deploy [INFRA][P0]
- [ ] Post-deploy smoke tests [SHARED][P0]

---

## PHASE 22 — Post-launch & maintenance

- [ ] Set up support/ticketing channel [SHARED][P1]
- [ ] Monitor errors/alerts daily (first weeks) [INFRA][P1]
- [ ] Hotfix process defined [SHARED][P1]
- [ ] Scheduled dependency/security updates [INFRA][P1]
- [ ] Collect & triage user feedback [SHARED][P2]
- [ ] Roadmap: multi-wilaya / multi-city expansion [SHARED][P2]
- [ ] Roadmap: native mobile / enhanced PWA [SHARED][P3]
- [ ] Roadmap: AI wedding assistant [SHARED][P3]

---

## PHASE 23 — Aspects missed in earlier rounds (coverage audit)

> These are not refinements — several are core marketplace pillars that were absent. Grouped by theme; slot each into the phase noted.

### 23.1 Two-sided marketplace & cold-start (was entirely missing)
- [ ] Venue-owner self-onboarding wizard (signup → listing → KYC → publish) [PRO][P0]
- [ ] Listing-completeness score + guidance to improve it [PRO][P1]
- [ ] "Claim your venue" flow (pre-seeded listing → owner takes over) [PRO][P2]
- [ ] Bulk venue import tool (CSV/admin) to seed initial supply [ADMIN][P1]
- [ ] Supply-side acquisition landing page (for venue owners) [CLIENT][P2]
- [ ] Empty-state onboarding tours for first-time pros [PRO][P2]

### 23.2 Client ↔ venue messaging & booking-request model (was missing)
- [ ] Pre-booking inquiry/message thread (client ↔ venue) [BACK][P0]
- [ ] Inquiry inbox UI (client) [CLIENT][P1]
- [ ] Inquiry inbox UI (pro) [PRO][P1]
- [ ] Decide & implement request-to-book vs instant-book per venue [BACK][P0]
- [ ] Pro accept/decline booking-request flow + expiry [PRO][P0]
- [ ] Off-platform contact/payment leakage mitigation (mask contact pre-booking) [BACK][P1]
- [ ] Message moderation + report-abuse on threads [ADMIN][P2]

### 23.3 Calendar interoperability & slot granularity (interacts with double-booking)
- [ ] Define booking granularity: full-day / evening / half-day + buffers [BACK][P0]
- [ ] Setup/teardown buffer + same-day turnaround logic [BACK][P1]
- [ ] Multi-day booking support [BACK][P2]
- [ ] iCal export of venue availability [PRO][P1]
- [ ] iCal/Google calendar import (block external bookings) [PRO][P1]
- [ ] Reconcile external-source bookings with server-authority rule [BACK][P1] (dep: 11)

### 23.4 Media pipeline (was only "upload")
- [ ] Image processing: resize + thumbnails on upload [BACK][P0]
- [ ] Serve modern formats (WebP/AVIF) via CDN transforms [INFRA][P1]
- [ ] Strip EXIF/GPS metadata from uploaded photos (privacy) [BACK][P1]
- [ ] Video upload + transcoding (venue tours) [BACK][P3]
- [x] ~~360° virtual-tour asset storage + viewer wiring [BACK][P3]~~ **SANS OBJET, D45** : Matterport héberge lui-même le scan, Zwadj ne stocke qu'un identifiant (`Venue.matterportModelId`)
- [ ] Image moderation (block explicit/irrelevant) [ADMIN][P2]

### 23.5 Money-safety edge cases (beyond happy path)
- [ ] Orphaned-payment recovery: paid but booking failed → auto-refund/reconcile [BACK][P0]
- [ ] Webhook dead-letter queue + manual reprocessing [BACK][P1]
- [ ] Sequential, gapless invoice numbering (Algerian legal requirement) [BACK][P1]
- [ ] Display TVA (19%) + platform/service fee breakdown to client [BACK][P0]
- [ ] Quote expiration (price snapshot valid until T) [BACK][P1]
- [ ] Partial-refund handling + refund status tracking UI [BACK][P1]
- [ ] Downloadable revenue statements/exports for venues (accounting) [PRO][P2]

### 23.6 Account & admin security hardening (was thin)
- [ ] MFA/2FA for admin & super-admin accounts [ADMIN][P0] ⛔ *(D321, 01/10/2026 : **arbitrée par Ko, D-7** — « e1-b. La MFA est REPOUSSÉE, PAS ANNULÉE : avant le lancement, hors v1. Elle BLOQUE tout déploiement. » Entrée de suivi : « Reports de D321 ».)* ⛔ *(D302 : absent à `HEAD` — audit sécu 09/09, contrôle 12 ; reports de D302, « audit sécu 09/09 · divers », 3.)* ⛔ *(D320 : maintenant ou avant le lancement — décision D-7, due à Ko ; cadrage du rang 28, § 2.e.)* ⛔ *(D371 : cadrée au rang 73, `docs/preuves/D371/cadrage.md` ; non codée.)*
- [ ] Optional 2FA for pro accounts [PRO][P1]
- [ ] Active-sessions list + "log out everywhere" [SHARED][P2]
- [ ] Phone OTP verification (primary contact in Algeria) [BACK][P1]

### 23.7 Communications deliverability (emails will hit spam without this)
- [ ] Configure SPF / DKIM / DMARC for sending domain [INFRA][P0]
- [ ] Bounce + complaint handling, suppression list [BACK][P1]
- [ ] `List-Unsubscribe` header + working unsubscribe link [BACK][P1]
- [ ] Arabic SMS UCS-2 encoding + segment/cost handling [BACK][P1]
- [ ] Register SMS sender ID [INFRA][P2]

### 23.8 Discoverability & SEO depth (organic acquisition)
- [ ] Locale-prefixed routing (`/fr`, `/ar`) + hreflang tags [CLIENT][P1]
- [ ] Programmatic per-city & per-venue landing pages [CLIENT][P1]
- [x] schema.org structured data (LocalBusiness/Event/Review) [CLIENT][P1]
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-10** (`docs/preuves/front-client/FC-10/`, clôture `eb98ee7`) : schema.org `EventVenue` sur la fiche ; `Review` et `LocalBusiness` ne sont PAS faits. Annoté à l'intégration, pas réécrit.)*
- [ ] Saved searches + availability/price-drop alerts [BACK][P2]
- [ ] Define & implement the "recommended" ranking algorithm [BACK][P1]

### 23.9 Localization & cultural depth (Algeria-specific)
- [ ] Phone number normalization/validation (+213, libphonenumber) [SHARED][P0]
- [~] Map pin-drop + reverse geocoding during venue creation [PRO][P1] ⛔ *(D351 : **PARTIEL** — le **pin-drop est livré** (CA-5 : le pro pose ou déplace le point sur une carte, latitude et longitude se remplissent ensemble) ; **le géocodage inverse N'EST PAS fait** (service tiers, décision de Ko — « Reports du 18/11/2026 — rang 53 »). Annoté, pas réécrit.)*
- [ ] Address validation/normalization [BACK][P2]
- [ ] Hijri/Islamic calendar awareness (Ramadan, religious dates) in calendar [CLIENT][P2]
- [ ] MSA vs Darija copy review for AR strings [SHARED][P2]

### 23.10 Accessibility depth (palette contrast is a real risk regardless of the pivot)
- [ ] Validate WCAG AA contrast of the current zinc + raspberry (`#C81E63`) palette on all text/background pairs; adjust tokens if failing [SHARED][P0]
- [ ] `prefers-reduced-motion` support for animations [CLIENT][P1]
- [ ] Skip-to-content links [SHARED][P2]
- [~] Announce form errors to screen readers (aria-live) [SHARED][P1] — partiel : bandeaux `role="alert"`/`role="status"` sur les écrans A11a/A11b, `role="status" aria-live="polite"` sur `BrandLoader`. Audit systématique restant
- [ ] Publish accessibility statement [SHARED][P3]

### 23.11 Privacy & legal depth (beyond policy text)
- [ ] Maintain data-processing register (Law 18-07) [SHARED][P2] ⛔ *(D336, 23/10/2026 : **annotée, pas recréée** (consigne v3, section 8) — la loi 25-11 (JO n° 48, 24/07/2025) l'écrit à l'**art. 41 bis 2** (registre des traitements) ; l'art. 41 bis 3 y ajoute un carnet horodaté des accès : c'est **MS-3** de la liste de contrôle de la mise en service réelle (DR9), et les lignes d'audit des lots y servent. Résumés lus, pas un avis juridique.)*
- [ ] Sign DPAs/sub-processor agreements (email, SMS, payment, hosting) [SHARED][P1]
- [ ] Breach-detection + notification procedure [SHARED][P2]
- [ ] Gate analytics/scripts behind consent (no firing pre-consent) [CLIENT][P1]
- [ ] Terms/policy versioning + re-consent on change [BACK][P2]
- [ ] Generate booking agreement/contract PDF (distinct from invoice) [BACK][P2]
- [ ] **Base de données client (rang 35, D328) — questions pour le juriste, loi 18-07** [SHARED][JURIDIQUE] : **J-1** la suppression des données d'un client (la fiche, la copie du nom sur des devis et des PDF déjà remis, les contacts copiés sur `bookings.contact_*` et `visit_bookings.contact_phone` que la suppression de compte D37 ne touche pas) ; **J-2** le pro qui crée la fiche d'une personne sans compte — responsable du traitement, base légale et consentement, information de la personne, droits d'accès, de rectification et d'opposition ; **J-3** la carte d'identité (hors v1) — collecter ou non, sous quelle forme, pour quelle finalité ; **J-4** la conservation — fiches jamais fusionnées, codes de vérification, copies sur devis, PDF, journaux de fusion ; **J-5** le numéro recyclé — données d'un ancien titulaire, avis à l'ancien compte ; **J-6** le transport WhatsApp vers un sous-traitant hors d'Algérie (voir « Data residency », ligne 1283) ; **J-7** l'information préalable de la personne dont une fiche existe, et si la confirmation de fusion (R6) y suffit. *Détail : `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 35 », § 7.* ⇒ **BLOQUE** : toute ligne sur la carte d'identité ; la suppression d'une fiche ; la décision DB-16 ; **à ordonner par Ko**.

### 23.12 Ops, scale & data-safety depth
- [ ] DB connection pooling (PgBouncer) [INFRA][P1]
- [ ] Scheduled/cron job framework (reminders, hold expiry, statements) [BACK][P1]
- [ ] Secrets rotation policy + procedure [INFRA][P2]
- [ ] Define analytics event taxonomy / tracking plan [SHARED][P2]
- [ ] Public status page + incident communication [INFRA][P2]
- [ ] Define SLOs + error budgets [INFRA][P3]
- [ ] Read replicas plan (post-scale) [INFRA][P3]
- [ ] "Unsynced changes" warning before logout/cache clear (pro offline data-loss) [PRO][P0]
- [ ] Keep booking/pricing rules in shared/backend only — prevent Client/Pro logic drift [SHARED][P0] ⛔ *(D302 : la dérive existe — `previewDeposit`, `lineTotal` ; audit SOLID 09/09 · A3, et le relecteur (chat) a décidé qu'elle BLOQUE l'ajout de tout nouveau type de tarification de prestation. Reports de D302.)*

---

## PHASE 24 — Further gaps (commercial, scope & resilience audit)

> At this depth most remaining items are either business-model decisions or specialized/secondary concerns. The ones below are still genuine gaps, not padding.

### 24.1 Platform monetization & growth (only per-booking commission was contemplated)
- [ ] Featured/promoted listings (paid placement) — model, ranking boost, billing [BACK][P2]
- [ ] Venue subscription tiers (free/premium) + entitlements [BACK][P2]
- [ ] Billing for subscriptions/promotions (recurring) [BACK][P2]
- [ ] Referral program (client invites) + reward tracking [BACK][P3]
- [ ] Lifecycle/marketing email (consent-based, separate from transactional) [BACK][P2]
- [ ] Newsletter/campaign tooling or ESP integration [BACK][P3]

### 24.2 Booking scope gaps
- [ ] Decide: do vendors transact on-platform (booked + paid) or listings-only? [BACK][P0]
- [ ] If vendors transact: parallel vendor booking + payment + payout flow [BACK][P2] (dep: 24.2 decision)
- [ ] Decide supported event types (wedding only vs khtana/engagement/birthday) [BACK][P1]
- [ ] Venue-initiated cancellation flow (refund + compensation + re-accommodation) [BACK][P1]
- [ ] No-show handling (client or venue) + policy [BACK][P2]
- [ ] Security/damage deposit (caution) collection, hold & release [BACK][P1]
- [ ] E-signature on booking agreement/contract [BACK][P2]

### 24.3 Dispute resolution process & payouts/KYB
- [ ] Dispute initiation by client/venue (reason, status) [BACK][P1]
- [ ] Evidence upload + mediation thread for disputes [BACK][P2]
- [ ] Dispute outcomes → refund/payout adjustments [BACK][P2]
- [ ] Collect venue bank/payout details (KYB) + verification [BACK][P1]
- [ ] Payout scheduling + disbursement runs + statements [BACK][P2]
- [ ] Hold/escrow funds until event completed (chargeback protection) [BACK][P2]

### 24.4 Reliability & third-party resilience
- [ ] Circuit breakers + timeouts on payment/SMS/email/maps calls [BACK][P1] ⛔ *(D351 : pour « maps », **sans objet côté serveur à ce jour** — l'API n'appelle aucun service de carte, seul le navigateur parle au fournisseur de tuiles ; à rouvrir avec le géocodage inverse s'il passe par l'API. Annoté, pas réécrit.)*
- [ ] Graceful degradation when a provider is down (queue/fallback/clear messaging) [BACK][P1]
- [ ] Maintenance-mode page + toggle [INFRA][P1]
- [ ] Choose/configure a map tile provider (OSM usage policy / own tiles) [INFRA][P1]
- [ ] Cloud + third-party API cost monitoring & budget alerts (SMS, tiles) [INFRA][P2]
- [ ] Quota/backpressure on cost-bearing third-party calls [BACK][P2]

### 24.5 Offline durability (critical for offline-first Pro)
- [ ] IndexedDB schema versioning + migration for existing pro devices [PRO][P0]
- [ ] Sync-contract versioning (old clients must not break or lose data) [PRO][P0]
- [ ] Forced-update path when offline client is too old to sync safely [PRO][P1]

### 24.6 Market-specific performance (Algeria: low-end Android, slow networks)
- [ ] Performance budget for low-end devices + 3G/slow networks [SHARED][P0]
- [ ] Test on representative low-end Android + throttled network [CLIENT][P1]
- [ ] Data-saver / reduced-image-quality mode [CLIENT][P2]
- [ ] Minimize bundle size + measure against budget in CI [SHARED][P1]

### 24.7 Security maturity (beyond baseline)
- [ ] WAF + DDoS protection [INFRA][P1]
- [ ] SAST + DAST in CI (distinct from dependency scan) [INFRA][P1]
- [ ] Secrets scanning in repo/CI (gitleaks) [INFRA][P1]
- [ ] `security.txt` + responsible-disclosure policy [INFRA][P2]
- [ ] Suspicious-login detection + alert email [BACK][P2]
- [ ] Admin "impersonate user" for support — with mandatory audit log [ADMIN][P2]
- [ ] Periodic penetration test scheduling [SHARED][P2]

### 24.8 Engineering governance & QA depth
- [ ] Definition of Done + PR template + code-review checklist [SHARED][P1]
- [ ] Issue templates (bug/feature) [SHARED][P2]
- [x] Contract tests between front-ends and API (shared types drift) [SHARED][P1] — ✅ **T3/D122** : `contract-api-client.int-spec.ts`. Chemins appelés par `@zwadj/api-client` confrontés au routeur Nest (les deux côtés **dérivés**, rien de recopié) + formes gelées sur le fil, écart contrôlé **dans les deux sens** (un champ en trop est une fuite, un champ manquant casse le client). ⚠ TypeScript accepte qu'une ligne Prisma porte **plus** de champs que le DTO : un `select` élargi passe le typecheck et part quand même sur le fil. ⚠ **`apps/client/src/lib/api.ts` n'est PAS couvert** — hors du paquet, 8 `as` non validés sur des `fetch` SSR. ⚠ 4 chemins concaténés multi-lignes échappent au contrôle, nombre **gelé**
- [ ] Anonymize/scrub PII in staging data [INFRA][P1]
- [ ] Synthetic monitoring of critical prod flows (booking, payment) [INFRA][P1]
- [ ] Changelog + release notes process [SHARED][P2]
- [ ] On-call rotation + incident roles [INFRA][P2]
- [ ] Access management: onboarding/offboarding of team credentials [INFRA][P2]
- [ ] Durcir la règle d'auto-contrôle des zips de livraison [SHARED][P0] — contrôler la présence des fichiers NEUFS ne suffit pas : A10 et A11 ont été livrés amputés de TOUS leurs édits aux fichiers pré-existants, et l'auto-contrôle est passé au vert. Le contrôle doit porter sur un motif présent dans un fichier que le lot devait MODIFIER
- [ ] Inscrire `git status --short` immédiatement après chaque extraction de zip dans la Definition of Done d'intégration [SHARED][P0] — tout fichier modifié hors du périmètre annoncé est un retour en arrière silencieux. Les zips de Opus sont des instantanés complets construits sur SA base : ils réécrivent les correctifs locaux. Observé sur A11a (2 fichiers) puis A11b (6 fichiers)

### 24.9 Regulatory & financial registration (Algeria)
- [ ] Verify e-commerce/online-payment regulatory requirements (DZ) [SHARED][P0]
- [ ] Business + tax registration prerequisites for collecting payments [SHARED][P0]
- [ ] Confirm e-invoicing/fiscal mandates + retention periods [SHARED][P1]
- [ ] Document PCI-DSS scope (provider-hosted) + SAQ if required [SHARED][P1]
- [ ] Check commercial-communication language requirements (AR) [SHARED][P2]

### 24.10 Content, UGC & i18n edge cases
- [ ] Bidi handling: mixed AR/Latin text, numbers, venue names [SHARED][P1]
- [ ] Optional auto-translation of reviews/UGC across FR/AR [BACK][P3]
- [ ] Profanity/spam filter on UGC (reviews, messages, forum) [BACK][P2]

---

## Task totals (approx.)

| Phase | Tasks |
|---|---|
| 0 Pre-project | 16 |
| 1 Repo & tooling | 27 |
| 2 Shared foundations | 42 |
| 3 Database | 45 |
| 4 Backend foundations | 16 |
| 5 Auth/RBAC/KYC | 38 |
| 6 Business domain | 33 |
| 7 Payments | 19 |
| 8 Notifications | 15 |
| 9 Client app | 55 |
| 10 Pro app | 14 |
| 11 Offline/sync | 16 |
| 12 Admin | 11 |
| 13 Security | 14 |
| 14 Legal | 8 |
| 15 Testing | 15 |
| 16 i18n validation | 6 |
| 17 DevOps | 15 |
| 18 Observability | 7 |
| 19 Backup/DR | 5 |
| 20 Documentation | 6 |
| 21 Launch | 10 |
| 22 Maintenance | 8 |
| 23 Audit additions | 66 |
| 24 Further gaps | 52 |
| **Total** | **~563** |

---

## Assumptions made (flagged)

- Concrete stack chosen (see top) since the prompt allows defaults; swap freely without changing task structure.
- Offline-first scoped mainly to Pro; Client gets read-only PWA caching.
- Single country (Algeria), single currency (DZD) at launch; multi-city is post-launch.
- Vendors/marketplace and forum/magazine are lower priority (P2–P3) vs the core venue-booking loop.
- One shared API serves all front-ends; conflict strategy defaults to last-write-wins with manual-merge fallback.

## Blind spots & decisions to make

- **Commission model:** does Zwadj take a % per booking, charge venues a subscription, or both? Affects payments, payouts, invoicing.
- **Payment timing:** deposit-only online with balance paid offline, or full online? Changes booking/refund logic.
- **Who owns venue content & pricing** — venues self-serve, or admin-curated at launch? Affects KYC, moderation, admin scope.
- **SMS deliverability in Algeria** — confirm a reliable gateway; OTP may be needed for phone verification.
- **Tax/invoicing legal format** — confirm Algerian invoice/receipt requirements.
- **Data residency** — does Law 18-07 require local hosting? Impacts infra choice.
- **Cancellation policy rules** — tiers/refund percentages must be defined before 6.3/7 refunds.
- **Real-time needs** — are live availability updates required (WebSockets), or is polling enough for MVP?
- **Mobile strategy** — PWA-only or native apps later? Affects push notifications and offline scope.

## What the 3 review passes added

- Pass 1 (granularity): split lumped items into atomic endpoints/states (e.g. each auth endpoint, each UI state, each payment provider separately).
- Pass 2 (technical/ops): added readiness checks, secure headers, dependency scanning, zero-downtime migrations, restore testing, alerting.
- Pass 3 (product/legal/blind spots): added KYC gating, review moderation, Law 18-07 export/erasure, consent, cancellation terms, commission/payout ledger, and the open decisions above.

---

## Review round 2 — Correlation pass (do all tasks line up?)

Issues found and fixed:

1. **Forward dependencies in auth (broken ordering).** Phase 5 auth referenced `8.1` (notifications) and `13.4` (security) which come *later*. Fixed by adding three P0 primitives to Phase 4 — a rate-limit middleware, a minimal email-send primitive, and an idempotency-key middleware — and re-pointing the auth deps to them. Auth no longer depends on anything that comes after it.
2. **Idempotency missing on booking creation.** Payments had idempotent webhooks, but `POST /bookings` could double-submit. Added an idempotency-key requirement (dep on the new Phase 4 middleware).
3. **No global money/time/ID conventions.** Added three P0 foundation rules: money as integer minor units (no floats), UTC storage with locale formatting only at the edges, and client-generated UUIDv7 — the last is a prerequisite for collision-free offline creation, so Phase 11 now depends on it.

## SESSION DES 23 ET 24/08/2026 — état d'entrée de la prochaine session

## ⚠ À LIRE EN PREMIER

**Trois suppressions manuelles accompagnent la dernière archive** — un zip
n'efface pas. Aucun oubli ne passe inaperçu, c'est vérifié un par un :

| À supprimer | Ce qui se produit si on oublie |
|---|---|
| `apps/client/src/app/_not-found.tsx` | suite ROUGE (cible C2) |
| `apps/client/src/app/[locale]/loading.tsx` | suite ROUGE (cible C9) |
| `apps/client/src/app/[locale]/salles/page.tsx` | **le build s'arrête** : deux pages résolvent `/fr/salles` |

⚠ **Un dossier NEUF** : `apps/client/public/` n'existait pas ; l'archive le crée
avec `404-nuage.svg`.

**Ordre recommandé :**
1. **Défaut B de D228** — les paliers 2 M et 4 M du formulaire d'accueil ne
   filtrent rien. Décision **produit**, pas technique.
2. **Lot ③ — assistant (D229–D231).** Cadrage figé. ⚠ Il réécrit
   `filter-wizard.tsx` : la séparation des deux contrats livrée en D228 est à
   **conserver**, pas à refondre.
3. Baseline a11y à régénérer.

---

## ✅ FERMÉ PAR CETTE SESSION

- [x] **[CLIENT][P0]** `maxPrice` / `maxPriceCents` — **corrigé et mesuré**.
      Repli daté au 19/11/2026 dans le code, `toPublicQuery` seule à écrire,
      l'assistant sépare la requête d'API de l'URL publique. (D228)
- [x] **[TEST][P0]** Les deux pages 404 **sont rendues en test** — 14 tests,
      dont des gardes sur les **noms de fichiers**, qui sont ce qui avait cédé.
      ⚠ Le motif écrit en D221 (« locale invalide ») était **faux** : mesuré,
      `/xx/quoi` part en 307. (D249)
- [x] **[CLIENT][P1]** Page **404 bilingue** : livrée, atteinte, mesurée sur
      serveur réel. (D249, D251)
- [x] **[BACK][P1]** Refus **hors horizon** `AVAILABLE_ON_BEYOND_HORIZON`,
      code distinct de `AVAILABLE_ON_PAST`. (D227)

## À OUVRIR — bloquants

- [ ] **[CLIENT][P0]** ⛔ **DÉFAUT B — deux paliers de budget sur quatre ne
      filtrent RIEN.** `atCeiling` efface tout plafond `>= BUDGET_CEILING`
      (1 500 000 DA, D69) ; l'accueil propose 2 000 000 et 4 000 000 DA. État
      **inchangé** par la correction du nom : ni recul, ni réparation. Trois
      issues, toutes des décisions produit — descendre les paliers sous la
      butée, relever `BUDGET_CEILING`, ou assumer que « 4 000 000 DA » veut
      dire « pas de plafond ». (D228)

- [ ] **[TEST][P0]** ⚠ **Intégration et typecheck API NON MESURÉS** sur les lots
      D227 / D228 / D249–D251. `prisma generate` échoue en bac à sable
      (`binaries.prisma.sh` refusé en sortie, 403) : un **talon** local a permis
      de jouer les 560 tests unitaires, mais **pas** de typer contre le vrai
      client Prisma. ⚠ `venues-public.int-spec` touche `availableOn` — à
      relancer en premier.

- [ ] **[FRONT][P1]** ⚠ **Le HTML initial des deux pages 404 est VIDE.** En
      ⛔ *(D342, 07/11/2026 : **FC-11 ARRÊTÉ — PRÉMISSE FAUSSE, MESURÉE** (sur un build de production) : c'est le rendu des 404 de Next 15.5.20, pas un défaut de ce dépôt. L'état est GARDÉ et la limite écrite (R-6). Entrée neuve « FC-11 (ARRÊTÉ) ». Annoté à l'intégration, pas réécrit.)*
      production, elles délivrent `<html id="__next_error__">` avec une frontière
      Suspense non résolue ; le contenu n'arrive que par la charge RSC, donc
      après hydratation. Statut HTTP correct, navigateur correct, **robot sans
      JS : page blanche**. Antérieur à cette session, prouvé en A/B sur le même
      build. La correction connue passe par un `app/layout.tsx` racine, ce qui
      déplacerait le `<html>` porté par `[locale]/layout.tsx` : **décision de
      structure, non prise**.

## À OUVRIR — suites

- [ ] **[A11Y][P1]** Régénérer la baseline axe-core : la 404 se rend désormais
      pour de bon et **n'y a jamais été passée** ; le panneau de refus de
      `/salles` a un second jeu de textes (D227) ; la page de recherche a changé
      de dossier sans changer de rendu (D250).

- [ ] **[I18N][P1]** Trois clés arabes neuves non relues :
      `search.availableOn.horizonTitle`, `horizonBody`,
      `venue.errors.availableOnBeyondHorizon`. ⚠ `search.availableOn.pastAction`
      a été **renommée** `clearDateAction` — elle sert les deux refus, garder
      « past » dans son nom l'aurait fait mentir.

- [ ] **[INFRA][P2]** Autoriser `binaries.prisma.sh` en sortie du bac à sable,
      pour que les portes API redeviennent pleinement mesurables sans talon.

- [ ] **[FRONT][P3]** `404-nuage.svg` porte des couleurs **gravées** (`#77777f`,
      `#c8434f`) : elles ne suivent pas `--ink-2` / `--accent`. Tout changement
      de palette demande de régénérer l'image — la recette est dans son en-tête.

---

## SESSIONS DES 19 ET 20/08/2026 — état d'entrée de la prochaine session

## ⚠ À LIRE EN PREMIER DANS LA PROCHAINE SESSION

**Repartir d'un export FRAIS du dépôt, pas d'un arbre de travail hérité.**
Du code non retracé est apparu **deux fois** dans l'arbre de travail (D232) : une
fonction et une constante d'abord, puis une réécriture complète de 17 tests
ensuite. Ni l'archive téléversée ni le dépôt de Ko ne les contenaient.

**Premier geste de la session :** énumérer les fichiers attendus AVANT de coder,
et vérifier en fin de lot que le diff ne contient qu'eux.

⛔ **UN NUMÉRO DE DÉCISION SE PREND EN LISANT `ZWADJ_CONTINUITE.md`.** ~~Dernier
attribué au 28/08/2026 : **D267**.~~
⛔ **BARRÉ LE 08/09/2026 (D280) — UN COMPTEUR FIGÉ, DANS LE BLOC « À LIRE EN PREMIER ».**
Il était périmé de plusieurs lots. C'est le compteur que le registre de
`ZWADJ_CONTINUITE.md` dit avoir retiré de trois autres endroits, réapparu dans le seul bloc
qui s'annonce comme la première chose à lire d'une session.
⛔ **ET LE PREMIER JET DE CE BARRAGE-CI ÉCRIVAIT LE NUMÉRO COURANT À LA PLACE** — donc
replantait exactement ce qu'il retirait, sous le mot « barré ». Retiré à la relecture, le
08/09 : le précédent applicable est dans `CLAUDE.md`, où « D1 à D266 » est barré **SANS
nouveau numéro**. ⚠ Un ÉCART chiffré ne vaut pas mieux qu'un numéro : il le reconstruit, et
il grandit tout seul au lot suivant.
⇒ **AUCUN NUMÉRO N'EST RÉÉCRIT ICI, ET C'EST LE REMÈDE** : il se prend en lisant la
**dernière ligne de la table du registre**, en bas de `ZWADJ_CONTINUITE.md`, et nulle part
ailleurs — pas même dans une ligne qui prétendrait le rappeler.

⛔ **LES HARNAIS SONT DANS `neutralisation/`** et se lancent depuis la RACINE :
`python3 neutralisation/neutralize-xxx.py`.
⛔ **LE COMPTE « 20 scripts, 170 cibles » QUI FINISSAIT CETTE LIGNE EST RETIRÉ, PAS
RAFRAÎCHI (D280, 08/09/2026).** D268 l'interdit nommément — « aucun compteur de harnais
n'est écrit ici, et c'est délibéré » — et le chiffre était faux, dans les deux moitiés.
⛔ **AUCUN COMPTE N'EST ÉCRIT ICI À SA PLACE** : le relevé du 08/09 vit dans la section
D280 de `ZWADJ_CONTINUITE.md`, daté. Le nombre de scripts et le nombre de cibles bougent à
chaque lot — un chiffre posé ici serait faux au lot suivant, et il aurait l'air d'un fait.
⇒ **Pour l'état du jour** : `ls neutralisation/` pour les scripts, et
`python3 neutralisation/lancer-campagnes.py` pour le relevé mordues / muettes / non
mesurées, campagne par campagne.

**Ordre recommandé**, du plus risqué au moins risqué :

1. ~~**`migration-non-empty.int-spec.ts` bloqué.** `beforeAll` expire à 60 000 ms,
   deux fois de suite, et les **sept tests sont sautés** — dont la garde qui prouve
   qu'une migration passe sur une base non vide. Ce n'est pas de la lenteur. Un
   diagnostic est en place et **nommera les occupants** de `zwadj_migration_test`
   au prochain run : commencer par lire ce message.~~
   ⛔ **BARRÉ LE 08/09/2026 (D280) — PÉRIMÉ, ET LA LECTURE SEULE SUFFISAIT À LE DIRE.**
   Trois faits qui se recoupent : le dépôt porte **36 fichiers `*.int-spec.ts`** ;
   `pnpm test:int` a rendu **434 tests / 36 fichiers, exit 0** le 08/09 (D279) ; et le
   tableau de mesures de D279 **sait écrire « 1 ignoré »** — il le fait pour la suite e2e,
   et pas pour `test:int`. **Sept tests sautés se verraient.**
   ⚠ **Le « 60 000 ms » existe bel et bien**, et le chercher dans le spec était l'erreur :
   c'est `hookTimeout: 60_000`, dans `apps/api/vitest.config.int.ts:20`. Dire « le fichier
   ne porte pas de `beforeAll` à 60 s » était **vrai et trompeur** — une réponse exacte à
   la mauvaise question se lit comme une réponse à la bonne.
   ⛔ **RIEN N'EST DÉCLARÉ VERT AU-DELÀ DE CELA.** Ce barrage dit que l'entrée décrit un
   état révolu, pas que le harnais fera son office : **la vérification réelle a lieu à
   l'ouverture de l'étape 4, en LANÇANT ce fichier** — c'est lui qui doit rougir sur un
   semis qui viole le `CHECK`.
2. ~~**S11 — SRP sur `BookingsService`**, moitié amont~~ — **S11-a LIVRÉ**
   (D261, 16/16). ~~Reste **S11-b — le chiffrage** : tarification, prestations,
   confrontation D75, échéance d'acompte.~~ ⛔ **CHEMIN DE L'ARGENT** : modes de
   défaillance écrits AVANT tout code, arrêt franc pour arbitrage.
   ~~⚠ Repartir des mesures RÉELLES, pas de l'estimation d'origine : `create`
   pèse **168 lignes / 123 exécutables** après S11-a, et non « 200 sur 729 ».~~
   ⛔ **BARRÉ LE 08/09/2026 (D280) — DEUX FAUTES, ET LA SECONDE EST CELLE DE D277
   ELLE-MÊME.** (a) S11-b n'est plus « à faire » : ses **étapes 1 à 3 sur 6 sont livrées
   et mesurées** (D279) — module pur `booking-charge.ts` consommé par `bookings` ET
   `quotes`, 8 gardes mordues sur 8. Restent les étapes **4 (le `CHECK`)**, **5 (les deux
   échéances)** et **6 (le reste du harnais)**. (b) « **168 lignes** » a été **barré dans
   `ZWADJ_CONTINUITE.md` par D277**, comme ne correspondant à aucune des trois façons de
   compter ; et « 123 exécutables » est périmé — `create` a été réduite par D279.
   ⛔ **AUCUN CHIFFRE COURANT N'EST ÉCRIT ICI**, pour la même raison que les deux compteurs
   ci-dessus : il bougera encore aux étapes 4 et 5, dans un bloc qui se lit comme l'état du
   jour. Le relevé daté vit dans la section du rang 8, avec la commande qui le reproduit.
   ⛔ **C'EST L'OCCURRENCE QUE D277 A MANQUÉE DANS SA PROPRE PASSE** : ce lot-là existait
   pour porter un barrage jusqu'aux autres autorités, il l'a fait pour la phrase
   « Bloquant avant S11-b » et **pas pour le chiffre barré, deux entrées plus haut dans ce
   même fichier**. ⇒ Chiffres du jour : section du rang 8 de `ZWADJ_CONTINUITE.md`, avec
   la commande qui les relève.
3. **E3d-2 — expiration des `PENDING`.** Attend la durée de vie d'un lien
   Chargily. Ne pas figer le nombre avant de l'avoir mesurée : plus courte qu'elle,
   un visiteur paie une intention marquée morte.
4. **Lot ③ — assistant (D229–D231).** Cadrage figé, aucune question ouverte.

⚠ **Ce qui n'est plus ouvert** : D227 (hors horizon), D228 et son défaut B
(`maxPrice`, fermé par D254), E3d-1 (atomicité du paiement), S8 (plafonds console),
S9 (ISP `VenueProClient`), S10a et S10b (DIP salles et devis).

## À OUVRIR — bloquants

⚠ **QUATRE ENTRÉES DE CETTE SECTION SONT FERMÉES** depuis le 23/08/2026 — voir
« FERMÉ PAR CETTE SESSION », plus haut dans ce document. Conservées telles
quelles pour la trace du raisonnement.
- [ ] **[CLIENT][P0]** ⛔ **`maxPrice` / `maxPriceCents` — DÉFAUT DE PRODUCTION
      ACTIF.** L'URL publique porte des dinars, l'API des centimes, et
      l'accueil comme l'assistant émettent le nom de l'API dans l'URL. Mesuré :
      `/salles?maxPriceCents=50000000` produit une requête API **sans aucun
      filtre de prix**. Correction validée : lecture `maxPrice` prioritaire,
      `maxPriceCents` en repli, `toPublicQuery` seule à écrire. (D228)

- [x] **[CLIENT][P1]** Retirer le repli `maxPriceCents` — **échéance 19/11/2026**
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-7** (`docs/preuves/front-client/FC-7/`, clôture `a2d96f0`) : le repli `maxPriceCents` est retiré. ⛔ **PRÉMISSE FAUSSE (R-7), BARRÉE ci-dessous : « Retirer aussi la clé de `SEARCH_VARIANT_PARAMS` »** — `maxPriceCents` n'a **JAMAIS** été dans `SEARCH_VARIANT_PARAMS` (`git log -S` : 0 commit) ; l'entrée venait de D230. Cochée à l'intégration. Annoté à l'intégration, pas réécrit.)*
      (3 mois). ~~Retirer aussi la clé de `SEARCH_VARIANT_PARAMS`.~~ Un repli sans
      date de retrait devient un second nom officiel. (D228)

- [ ] **[SEO][P0]** ⚠ **`NEXT_PUBLIC_SITE_URL` à poser AVANT tout déploiement.**
      Documentée dans `.env.example`, absente de la configuration réelle. Sans
      elle, chaque page annonce une canonical `localhost` — le site se
      désindexe lui-même. (D216)

- [ ] **[TEST][P0]** ⚠ **Les deux pages 404 n'ont JAMAIS ÉTÉ RENDUES.** Seule la
      couche API du point B est mesurée (6 tests). Le cas le plus fragile est le
      404 racine : il ne se déclenche que sur une locale invalide, chemin
      qu'aucun test n'emprunte. (D221)

- [ ] **[TEST][P0]** ⚠ **Intégration non exécutée sur une zone TOUCHÉE.** La
      consolidation de `HARD_BOOKING_STATUSES` modifie
      `availability-blocks.service.ts`, donc le chemin du 409
      `AVAILABILITY_BLOCK_CONFLICT` et ses **17 tests d'intégration**.

- [ ] **[OPS][P0]** ⚠ **Confirmer si le zip « exclusion situation B » a été
      appliqué** (5 fichiers, livré le 20/08). Son application n'est pas
      confirmée ; sans elle, D225 n'est pas dans le dépôt.

## À OUVRIR — lot ③

- [x] **[CLIENT][P1]** Lot ③ complet, **entièrement cadré, rien d'ouvert** :
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-8** (`docs/preuves/front-client/FC-8/`, clôture `f4c9256`) : l'assistant est un MODE de `/salles` (D229), `?guide=<étape>` (D230), l'accueil à trois champs (D231), `/[locale]/assistant` supprimée. À regarder : geste de Ko n° 3. Annoté à l'intégration, pas réécrit.)*
      assistant en MODE de `/salles` (D229), `?guide=<étape>` (D230), overlay
      sans navigation, formulaire d'accueil à trois champs (D231), suppression de
      `/[locale]/assistant`, libellé « Li hwas lqa ».
      ⚠ **La réécriture périme le harnais de test de l'assistant** : chaque
      réponse devient une navigation, donc un composant ne peut plus être cliqué
      quatre fois sur un seul montage. Prévoir un harnais qui rejoue le rendu
      avec l'état que l'URL poussée produirait.
      ⚠ **Le test qui assertait `maxPriceCents` dans l'URL poussée doit devenir
      une garde sur `maxPrice`** — c'est lui qui validait le bug ; le réécrire
      sans le dire ferait passer une correction pour un effet de bord.

- [ ] **[API][P1]** D227 — refus hors horizon, code `AVAILABLE_ON_BEYOND_HORIZON`,
      quatrième issue `SearchOutcome`, un seul panneau et deux jeux de textes.

- [ ] **[UI][P1]** ⚠ **Garde `.wz-rail` / `.zj-rail` à vérifier.** Le dernier
      état observé la montrait rouge (`Expected: wz-rail, Received: zj-rail`) :
      la `className` d'application ne passait plus, donc le rail quittait sa
      colonne de grille. Défaut visuel réel — à mesurer avant toute livraison
      touchant `journey.tsx` ou `filter-wizard.tsx`. (D232)

## À OUVRIR — lots séparés

- [ ] **[API][P2]** **Recherche libre (`q`) — LOT DÉDIÉ, pas un ajout de champ.**
      N'existe nulle part : contrat public à douze clés sans `q`, service sans
      `contains`, migrations sans index texte, ville en `<select>`. Trois raisons
      d'en faire un lot : `cityId` est un UUID (résolution texte → ville
      nécessaire), il faut un index (migration), et `nameAr` demande des
      décisions de **normalisation arabe** (alef, hamza, diacritiques) qu'un
      `LIKE` ne couvre pas. Livrée à moitié, elle marcherait en français et
      échouerait en arabe sur la moitié des saisies. (D231)

- [ ] **[SEO][P2]** Revisiter la règle `isVariant` quand le catalogue atteint
      **~150–200 salles actives OU 6 mois après le lancement public**, le premier
      des deux — sur données Search Console, pour identifier d'éventuelles
      combinaisons à sortir de `isVariant`. **Ne rien coder avant.** (D216)

- [ ] **[UI][P2]** Baseline a11y à régénérer : la chrome de parcours a changé de
      classes dans les deux applications. `pro walkin` et `client assistant`
      sortent de leur référence. (D223)

- [ ] **[UI][P3]** `revealAndFocus` reste DUPLIQUÉ (`apps/pro/src/lib/reveal.ts`
      + garde `scrollIntoView?.()` recopiée dans `filter-wizard.tsx`).
      ⚠ Entrée **renforcée** : c'est exactement le schéma qui a produit les trois
      écarts de chrome du point D. `@zwadj/ui` héberge désormais du code de
      parcours partagé — l'endroit existe.

- [ ] **[I18N][P1]** ~17 clés arabes neuves non relues (`search.availableOn.*`,
      `search.guide.*`, `notFound.*`, `common.errors.routeNotFound`,
      `venue.errors.*`, `home.search.city*`). **S'ajoutent aux ~136 en attente.**

- [ ] **[CLIENT][P2]** Réintégrer la DATE comme 5ᵉ étape de l'assistant.
      ✅ **DÉBLOQUÉE** : la réponse affecte désormais réellement l'affichage.
      Position dans la séquence toujours à décider.

---

## Modifications de contrat à répercuter

- `searchVenues` rend `SearchOutcome` (`ok` / `past-date` / `unreachable`), et
  gagnera `beyond-horizon` avec D227.
- `SearchView` reçoit `outcome`, non plus `results`.
- `AllExceptionsFilter` exporte `ROUTE_NOT_FOUND`.
- **Les classes de chrome `.wk-*` et `.wz-*` n'existent plus** — remplacées par
  `.zj-*`. Tout code externe accroché dessus casse **silencieusement** : le CSS
  ne rougit nulle part.
- Avec `availableOn`, `total` ne compte que les salles ayant au moins un créneau
  actif (D225).

## Review round 3 — Future-proofing pass (will it pass real tests?)

The single biggest correctness risk and its fix:

4. **Last-write-wins would cause double-bookings.** Generic LWW is fine for editing a profile, but applied to bookings/availability it silently overwrites a competing reservation = two weddings booked on the same date. Fixed: bookings and availability are now **server-authoritative** — the losing write is *rejected*, not merged — while LWW is restricted to non-conflicting editable fields. Added a pro-facing prompt when a write is rejected.
5. **Offline correctness gaps.** Added tombstones for offline deletes and a per-device "last pulled at" cursor, so deletions and incremental pulls sync correctly rather than resurrecting deleted rows.
6. **Tests that actually prove the guarantees.** Added three targeted tests: two concurrent bookings on the same slot (exactly one wins), offline-pro + online-client on the same date (no double-booking), and a replayed booking POST (same idempotency key → one booking).
7. **Soft-delete vs erasure-right conflict.** Law 18-07 erasure clashes with financial/legal retention. Added a task to **anonymize** rather than hard-delete records tied to invoices/payments, satisfying both.

### Still requires a human decision before build (unchanged, re-confirmed)
The blind-spots list above stands — especially the **commission model**, **payment timing (deposit online vs full)**, and **data residency**, because cancellation/refund logic, payout ledgers, and infra choice all hang on them. These are product/legal calls, not engineering gaps.

---

## Coverage audit — what was missing (Phase 23)

The earlier three passes hardened *correctness* but assumed a fairly transactional "browse → book → pay" product. Re-auditing as a real two-sided marketplace surfaced whole pillars that were absent, not just details:

- **Marketplace mechanics (biggest gap):** no venue self-onboarding, no client↔venue messaging, and no booking-*request* (accept/decline) model — only instant-book. Real venue markets run on inquiries and approvals. Added 23.1 + 23.2.
- **Calendar reality:** bookings were modeled as a whole date with no evening/half-day slots, no buffers, and no sync with the calendars venues already use (iCal/Google) — which would reintroduce the double-booking we just fixed. Added 23.3.
- **Money-safety beyond the happy path:** no recovery for "paid but booking failed", no webhook dead-letter, no legal sequential invoice numbering, and TVA/fees weren't shown to the client. Added 23.5.
- **Deliverability & admin security:** emails would land in spam (no SPF/DKIM/DMARC), Arabic SMS encoding unhandled, and admins handling money/data had no MFA. Added 23.6 + 23.7.
- **A real risk in the design itself:** the signature gold-on-cream palette likely fails WCAG AA contrast — added an explicit task to validate and adjust the tokens.
- **Plus** SEO/locale routing, phone/geocoding/Hijri-calendar localization, privacy depth (DPAs, breach procedure, consent-gated analytics, booking-contract PDF), and ops depth (connection pooling, cron framework, unsynced-data warning, anti-drift rule for the two apps).

These 66 additions are folded into existing phases via the labels; Phase 23 is just where they're listed. Net backlog ≈ 511 atomic tasks.

---

## Second coverage audit — what was still missing (Phase 24)

Phase 23 closed the marketplace-mechanics gaps. This pass found a further 52 tasks, now mostly in **commercial, scope, and resilience** territory rather than missing core features:

- **Monetization was barely modeled.** Only per-booking commission was on the table — no featured/promoted listings (a paid ad product), no subscription tiers, no recurring billing. For revenue, these matter.
- **Booking scope had unresolved branches:** whether **vendors transact on-platform** (a whole parallel flow), which **event types** are supported, **venue-initiated cancellation**, no-shows, and the **security/damage deposit** that venue rentals almost always require.
- **Payouts & disputes as processes**, not screens: collecting and verifying venue **bank details (KYB)**, disbursement runs, and a real dispute flow with evidence/mediation/escrow.
- **Two genuinely important engineering gaps:** **IndexedDB schema + sync-contract versioning** (without it, an app update can break or wipe an offline pro's unsynced data), and a **performance budget for low-end Android + slow networks** — which is not optional for the Algerian market.
- **Plus** third-party resilience (circuit breakers, maintenance mode, map-tile provider/cost), deeper security (WAF/DDoS, SAST/DAST, secrets scanning, disclosure policy, admin impersonation with audit), engineering governance (DoD, contract tests, staging PII scrubbing, synthetic monitoring), Algerian regulatory/fiscal registration, and bidi/UGC i18n edges.

### Honest status after three audit rounds
The backlog now spans the full lifecycle plus marketplace, commercial, resilience, security, legal and ops depth — ~563 atomic tasks. From here, "what else is missing" largely stops being *forgotten features* and becomes **(a) product/business-model decisions** (commission, vendor transactions, event types, deposit policy, payment timing, data residency) and **(b) continuous concerns** that are never "done" — security, performance, accessibility, observability, and iterating from real user feedback. Those aren't gaps to enumerate further; they're decisions to make and disciplines to sustain.

---

## PHASE A+ — Lots A9 → A12 (INTÉGRÉS ET VÉRIFIÉS)
*A6a/A6b/A7/A8 restaient réservés (médias Pro, éditeur de tour, recherche Client, détail Client) — d'où la reprise à A9. A11 a été scindé en A11a (Pro) / A11b (Client), conformément au « Pro d'abord, Client ensuite » du cadrage.*

> ✅ **Les cinq lots sont intégrés, corrigés et prouvés.** Ordre d'intégration
> retenu : A9 → A12 → A10 → A11a → A11b. Sept correctifs ont été nécessaires,
> tous trouvés à l'exécution et invisibles en relecture — ils sont listés dans
> `ZWADJ_CONTINUITE.md` et ne figurent dans AUCUN zip de Opus.
> Compteurs de référence : typecheck 8/8, lint 0, **39 fichiers / 339 tests**
> unitaires, **20 fichiers / 162 tests** d'intégration, i18n 354 = 354.

### A9 — Suppression réelle de `capacityMin` (D36) + unité monétaire (D43)
- [x] ~~Supprimer `/prisma/schema.prisma` (copie périmée à la racine)~~ — **sans objet : le fichier n'existait pas dans le zip reçu**
- [x] Migration `venue_drop_capacity_min` : `DROP CONSTRAINT venues_capacity_valid` (il portait sur les DEUX colonnes et aurait été emporté EN SILENCE), `DROP COLUMN capacity_min`, puis CHECK **reposé** sur `capacity_max > 0` [BACK][P0]
- [x] `@zwadj/types` : `capacityMin` retiré des schémas Zod et des 3 DTO, les 2 `superRefine` min≤max supprimés, `CAPACITY_RANGE_INVALID` supprimé [SHARED][P0]
- [x] i18n : `venue.validation.capacityMin`/`capacityMax` **ne sont PAS les clés du champ supprimé** mais les messages de BORNES du champ survivant — **renommées** `capacityTooSmall`/`capacityTooLarge` (les retirer aurait cassé la validation) [SHARED][P0]
- [x] D43 : libellé sans « (DA) », aide visible supprimée, boîte unique + `text-align: end`, focus sur `:focus-within`, **description masquée** reliée par `aria-describedby`. **`dir="ltr"` RETIRÉ de l'input** [FRONT][P0]
- [ ] **À VÉRIFIER À L'ŒIL, FR *et* AR** : anneau de focus au clavier, et unité à l'inline-end en RTL. C'est le retrait de `dir="ltr"` qui se valide ou s'infirme là [FRONT][P0]
- [x] Front Client : **no-op** — aucune occurrence de `capacity` dans `apps/client` (A7/A8 non livrés)

### A12 — Loader de marque (D44)
- [x] `packages/ui/src/brand-loader.tsx` + CSS + namespace i18n `common` + branchements (`RequireProSession`, `apps/client/src/app/[locale]/loading.tsx` en composant CLIENT — un fallback de Suspense doit se rendre SYNCHRONEMENT) [SHARED][P0]
- [ ] **À VÉRIFIER À L'ŒIL** : rendu, puis rendu avec « réduire les animations » activé — le logo doit rester ENTIER et STATIQUE, pas un fragment figé [SHARED][P0]

### A10 — API compte (chemins sensibles)
> Détail des endpoints et de l'exécution : voir **5.1bis** et **5.1ter** ci-dessus.
- [x] Deux migrations : `account_profile_email_change` (`phone2` + `email_change_tokens`) puis `account_deletion_request` (2 tables + enum + index unique partiel) [BACK][P0]
- [x] `AuthUserDTO` +4 champs (`phone`, `hasPassword`, `hasGoogle`, `proProfile.phone2`) ⇒ **7 fixtures manuelles** des deux apps + **2 assertions d'égalité exacte** en intégration mises à jour dans le même commit [SHARED][P0]
- [x] `passwordHash` désormais SÉLECTIONNÉ dans `AUTH_USER_SELECT` (`hasPassword` ne peut pas se dériver autrement) — `toAuthUserDTO()` construit champ par champ, **jamais par spread** [BACK][P0]
- [x] Revue humaine ligne à ligne **obligatoire** avant intégration (chemin sensible) [SHARED][P0] — faite, sept correctifs en résultent (voir `ZWADJ_CONTINUITE.md`)

### A11a — UI compte Pro
- [x] `useDismissLayer` extrait + `AccountMenu` + `AccountClient` (bâti sur `authedRequest` ⇒ mutex de refresh partagé, **`AuthClient` PAS étendu**) + page `/compte` (4 sections indépendantes) [PRO][P0]
- [x] `AuthContext` Pro : `applyUser` (le PATCH profil renvoie déjà le DTO) + `reloadUser` (`change-password` ne le renvoie pas — **sans lui, `hasPassword` reste `false` en mémoire et l'écran reste bloqué en mode « définir »**) [PRO][P0]

### A11b — UI compte Client
- [x] `AccountMenu` réutilisé sans « Ajouter une salle » ; page `/{locale}/compte` (serveur minimal + vue `"use client"`) ; profil porté par `User` ; `applyUser` ajouté (`refreshUser` existait déjà) ; `robots: noindex` [CLIENT][P0]
- [x] **Pas de promesse d'archivage** sur l'écran de suppression Client : un client n'a pas de salle [CLIENT][P0]

### A6a — Visite virtuelle Matterport (D45, remplace le tour maison de D34)
> Le brief initial d'A6a prévoyait médias + scènes/liaisons 360°. D45, décidée en cours de cadrage, a retiré tout le volet scènes/liaisons et annulé A6b (éditeur de tour) : ce lot ne portait donc plus que la visite virtuelle Matterport côté API/Pro, plus le volet photos resté à faire.
- [x] Migration `a6a_matterport_replace_360_tour` **écrite à la main** (`migrate dev --create-only`, jamais un diff généré) : `DROP TABLE` de `venue_photo_360_links` puis `venue_photos_360` (enfant → parent, sans CASCADE), ajout `venues.matterport_model_id` (`varchar(24)` nullable) + index unique. **Vérifié en base réelle** (`pg_tables`/`pg_constraint`/`pg_indexes`) : zéro résidu portant `360`, et les contraintes des AUTRES tables (`venues_capacity_valid`, `venues_cashback_rate_range`, `venues_commission_rate_range`, l'`EXCLUDE` gist `bookings_no_overlap_accepted_confirmed`) intactes [BACK][P0]
- [x] `parseMatterportInput` (`@zwadj/types`) : ID brut ou URL de partage, trois retours distincts (chaîne vide = désactivation, `null` = rejet, sinon l'ID canonique). **Ne peut pas utiliser `new URL()`** — ce paquet compile en `lib: ["ES2022"]` seule (ni DOM, ni `@types/node`) ; réécrit en découpage manuel de chaîne, avec retrait du userinfo et du port avant comparaison d'hôte [SHARED][P0]
- [x] `PATCH /venues/:id/virtual-tour` — **sans préfixe `pro/`** (les écritures pro restent toujours nues). 400 `INVALID_MATTERPORT_LINK` sur format invalide, jamais un échec muet [BACK][P0]
- [x] 409 `MATTERPORT_ALREADY_LINKED` [BACK][P0] — **code non prévu au cadrage, ajouté à l'exécution** : conséquence directe du `@unique` sur `matterportModelId` — le compte Matterport étant unique pour tout Zwadj, coller la même URL sur deux salles est l'accident le plus probable ; sans ce catch, le P2002 sous-jacent remontait en 500 brut
- [x] Section Pro « Visite virtuelle » (`virtual-tour-section.tsx`), **hors du `<form>` principal** : endpoint séparé du PATCH général de la salle, donc son propre bouton — un submit imbriqué aurait fait partir deux requêtes sur une touche Entrée [PRO][P0]
- [x] `VenuePhoto` (galerie classique) INTACTE : non-régression prouvée en intégration après la migration [BACK][P0]
- [x] i18n : 9 clés 360° retirées, 15 clés Matterport ajoutées. 360 = 360 [SHARED][P0]
- [x] **Volet photos d'A6a** (upload, ordre ↑/↓, alt FR/AR) [PRO][P0] — ✅ **livré au Lot A6a-P**, gates vertes, intégration 20/165 INCHANGÉE (l'API n'a pas été touchée : c'est la preuve)

### UI-P1 — Passe UI Pro (livrée)
- [x] `.btn` NUE était **invisible** : le reset global de `styles.css` retire `background`/`border`/`padding` de tout `<button>` et `.btn` ne reposait que la police — « Enregistrer la visite » et « Enregistrer le texte alternatif » s'affichaient comme du texte gras. `.btn` porte désormais le niveau SECONDAIRE ; les variantes pleines le recouvrent **filet compris** [SHARED][P0]
- [x] Aucun risque pour l'app Client : **zéro occurrence de `.btn` nue** chez elle (toutes portent `-accent`/`-ghost`/`-danger`) — vérifié par grep, puis build Next refait [SHARED][P0]
- [x] `ArrowBackIcon` (`@zwadj/ui`, SVG inline, **aucune dépendance d'icônes introduite**) sur les 6 `.backlink` du dépôt, **miroitée en RTL par la CSS** (`scaleX(-1)`) et non par un glyphe choisi par langue [SHARED][P0]
- [x] Sortie de page explicite : à côté de « Créer » sur la création, **à la toute fin** sur l'édition — un « Retour » dans la rangée du submit ferait croire que la page s'arrête là alors que photos et visite virtuelle suivent [PRO][P0]
- [x] Zéro clé i18n neuve : `venue.ui.form.back` disait déjà « Retour à mes salles » [SHARED][P0]
- [x] Garde-fou `apps/pro/src/ui-tokens.test.ts` — relit la feuille partagée et interdit le retour du bouton invisible. **Aucune assertion de couleur** : on n'y fige pas une esthétique [SHARED][P0]
- [ ] Hiérarchie visuelle plus large de l'app Pro (densité, échelle typographique, espacements) — **non traitée**, demanderait des arbitrages de direction artistique non posés [PRO][P2]

~~A6b (éditeur de tour Pannellum)~~ — **ANNULÉ ENTIÈREMENT (D45)**. Plus de clic-pour-placer, plus de `mouseEventToCoords`, plus d'aperçu de tour complet à coder côté Zwadj.

### Contrôles visuels restants (aucune automatisation ne les couvre)
- [ ] **D43, champ prix en FR *et* en AR** : anneau de focus sur la boîte au clavier, unité à l'inline-end en RTL. C'est là que le retrait de `dir="ltr"` se valide ou s'infirme [FRONT][P0]
- [ ] **D44, loader** : DevTools → Network → **Slow 3G** puis rechargement du Pro (le bootstrap dépasse alors les 200 ms d'anti-flash et le loader devient visible — en local il ne l'est jamais, c'est voulu). Puis `Ctrl+Shift+P` → « Show Rendering » → **Emulate prefers-reduced-motion: reduce** : le logo doit rester **entier et statique**, pas un fragment figé [SHARED][P0]

### Dette identifiée (à faire avant prod, non bloquante)
- [ ] **Communes** : 23 des 57 communes d'Alger sont seedées. Ajouter les 34 manquantes = une ligne chacune dans `apps/api/prisma/seed-data/cities.ts`, **zéro migration**. Graphies arabes officielles + coordonnées à valider avant usage marketing [BACK][P1]
- [ ] Normalisation E.164 `+213` des téléphones (libphonenumber, cf. 23.9) — **non faite**, ne pas la simuler à la main. Le format actuel est un simple `^\+213\d{8,9}$` [BACK][P1]
- [ ] Décider si un numéro **par salle** (`Venue.phone`) est nécessaire — aujourd'hui les numéros vivent sur le compte pro et sont partagés par toutes ses salles [PRODUCT][P2]
- [ ] **Nom de personne pour un compte pro** — reporté par Ko. L'API A10 rejette `firstName`/`lastName` pour un PRO ; si un vrai nom de contact devient nécessaire, c'est le contrat A10 qui bouge (schéma Zod + service + tests), pas l'écran [PRODUCT][P2]
- [ ] Liste `Amenity` (23 entrées) à valider par l'équipe terrain + l'expert SEO ; icône de `kosha` à choisir. Ajouter/retirer = une ligne de seed, jamais une migration [PRODUCT][P1]
- [ ] Révoquer/régénérer le `GOOGLE_CLIENT_SECRET` ayant circulé dans deux zips (jamais consommé, jamais nécessaire au flux ID-token) [INFRA][P0] — action Ko
- [ ] **Contrainte de compilation `packages/types`** : `lib: ["ES2022"]` seule (ni DOM, ni `@types/node`, cf. `packages/config/tsconfig/base.json`) — tout futur helper partagé touchant réseau/URL/fichiers doit en tenir compte, sous peine de `TS2304: Cannot find name`. Découvert au Lot A6a (`new URL()` indisponible dans `parseMatterportInput`) [SHARED][P2]

---

## TRANCHE R + Q — Correctifs UI, téléphone, machine à états du devis (14/08/2026)

⚠ **Collision de noms résolue.** Les lots de machine à états portaient `C1x`,
préfixe déjà pris par « Flux C, lot 1 » (livré). Renommés `Q0`→`Q5`.

### R2 — correctifs UI — ✅ LIVRÉS (D150→D157)
- [x] **R2a** — survol du bouton principal illisible : défaut de **spécificité**
      (`.wk-btn:hover:not(:disabled)` en (0,3,0) écrasait `.wk-btn-primary` en
      (0,1,0)). Contraste **1,10 → 19,73** en clair, 1,11 → 18,79 en sombre, les
      deux thèmes. Jeton fantôme `--accent-ink` éliminé. Filet du total en
      dégradé, crénage des titres, « 01 » sur l'accent. [PRO][P1]
- [x] **R2b** — panneau gauche réordonné, « Compte » retiré (atteignable par le
      bandeau, vérifié), quatre icônes lucide. 3 tests, 3 neutralisations. [PRO][P1]
- [x] **R2c** — chevrons de mois, client **et** pro. `aria-label` textuel + miroir
      RTL (`data-mirror-rtl` **et** classe `.btn`). Classe `.btn-icon` pour la
      cible tactile 34×34. [PRO][CLIENT][P1]
- [x] **R2d** — `apps/pro/src/lib/reveal.ts` : défilement **et** focus,
      `preventScroll`, `prefers-reduced-motion`. 6 + 3 tests. [PRO][P1]
- [x] **R2e** — prestations : case native redessinée (`appearance: none`, l'input
      reste l'unique autorité sur l'état), 4 contrats CSS. [PRO][P1]
- [ ] ⚠ **Bouton « annuler le devis »** — reporté : dépend de l'état `CANCELLED`,
      donc de **Q3**. [PRO][P1]

### R3 — téléphone — ✅ LIVRÉ (D158)
- [x] `packages/types/src/phone.ts`, fonction unique et partagée. 31 cas,
      idempotence mesurée. Message d'erreur refait FR/AR. [SHARED][P0]
- [x] ⚠ **Base vérifiée par Ko après livraison : aucune ligne non conforme.**
- [ ] ⚠ **Relecture humaine de l'arabe** du message `auth.validation.phoneInvalid`
      — écrit par un modèle. [I18N][P1]

### Q — machine à états du devis
- [x] **Q0** — cadrage écrit + 7 décisions arbitrées. **Remplace D101.** (D159→D167)
- [x] **Q1** — `quotes.sent_via` TEXT nullable + `CHECK`, jeu de valeurs dans
      `@zwadj/types`, aucune reprise de données. Test de migration **re-pointé**
      sur la nouvelle dernière migration et semant de vrais devis ; 3
      neutralisations. Intégration 405/405. (D168) [BACK][P0]
- [x] **Q2 — basculement.** `deliver(quoteId, sentVia)` remplace `send()` et
      n'écrit plus `SENT` ; `convert()` accepte `DRAFT` ; entonnoir sur `sentVia` ;
      `validUntil` / `isQuoteExpired` retirés du schéma, du DTO, du service et du
      formulaire ; `supersedeActive()` **supprimée** ; sélecteur des 4 canaux.
      Migration `20260814140000_quote_delivery_switch` (tri D166).
      ⚠ **QUATRE pièges traités, deux non prévus au cadrage** : `walkin-journey.tsx`
      appelait `send()` avant `convert()` (les deux issues du parcours principal
      cassaient au clic), et la garde de forme D120 de `dashboard-aside.tsx`
      portait sur `expired` — elle serait devenue définitivement fausse.
      **Intégration VERTE sur base réelle.** (D169→D177)
- [x] **Q3a** — `CANCELLED` absorbe `DECLINED`, **sans reprise de données**.
      Route `/decline` → `/cancel`, entonnoir sur les **deux** statuts perdus,
      historique retiré de l'écran. Aucune migration.
      **Intégration VERTE sur base réelle.** (D178→D181)
- [x] ~~**Q3b** — immuabilité en base + `revise()` qui écrase.~~ **ANNULÉ par la
      décision A** : le versionnement est conservé, donc il n'y a rien à garder.
      ⚠ D163 reposait sur une prémisse fausse — la réservation recopie déjà les
      montants, écraser un devis ne peut pas changer ce qui sera facturé.
- [x] **Q4** — `ALTER TABLE quotes DROP COLUMN valid_until`. ⚠ **Réduit à une
      seule colonne** : la décision A a retiré `chain_id` / `version` /
      `parent_quote_id` de ce lot, elles sont ACTIVES. Les **deux index partiels
      sont conservés** — l'un contraint les lignes héritées de D166 et sert de
      témoin à un `prisma migrate dev` égaré, l'autre redevient actif avec E3.
      ⚠ **Premier point de non-retour de la série.** Migration écrite,
      **non exécutée en bac à sable**. (D183→D186)
- [ ] **[PRO][P2]** Chemin de lecture des versions antérieures d'un devis (D180).
      ⛔ *(D342, 07/11/2026 : **FP-5 ARRÊTÉ** : aucune route d'ÉCRAN ne rend les versions antérieures ; leur retrait de l'écran est la décision A, qui tient (R-6). Rien n'est fait. Annoté à l'intégration, pas réécrit.)*
      L'historique a quitté l'écran ; la donnée reste en base mais n'est
      atteignable depuis **aucune** interface. Écran ou export — sans lui, la
      traçabilité conservée par la décision A est inaccessible le jour du litige.
- [ ] **[E3][P1]** `quotes_one_accepted_per_chain` redevient actif avec E3 : deux
      versions d'une même chaîne peuvent chacune porter une réservation
      (`convert()` ne regarde que le devis visé), donc deux passages en
      `ACCEPTED` violeraient l'index **en 500**. (D184)
- [x] ✅ **FERMÉE (20/08)** — les quatre arbitrages sont rendus et le lot est livré (D210→D215, D225). Énoncé d'origine conservé ci-dessous.
- [ ] ~~**[API][P0]** `availableOn` — CADRÉ, quatre arbitrages en attente.~~
      Voir `CADRAGE_AVAILABLE_ON.md`. Rappel du fait qui décide du coût : le
      moteur de disponibilité est **pur** et le service ne fait que **quatre
      requêtes**, toutes bornées par `venueId` — `venue_id IN (…)` les rend
      collectives sans en ajouter une. Annoter (grisé) coûte O(page) ; filtrer ou
      trier « disponibles d'abord » coûte O(catalogue).
      Arbitrages : ① `PENDING` grise-t-il ? ② tri « disponibles d'abord » hors
      lot ? ③ `robots`/`canonical` ici ou à part ? ④ date passée : refus ou
      annotation ?
- [x] ✅ **FERMÉE (20/08)** — ⚠ **l'énoncé était FAUX** : `/compte` portait déjà un `robots`. La règle existe (`lib/seo.ts` + 9 tests), câblée sur 9 pages (D216). Reste sa conséquence, voir `[SEO][P2]` plus bas.
- [ ] ~~**[SEO][P1]** Le dépôt n'a AUCUNE balise `robots` ni `canonical`~~ —
      vérifié. `availableOn` ouvrirait 365 URL par combinaison de filtres, mais le
      problème EXISTE DÉJÀ pour la pagination et les filtres actuels, en silence.
      Introduire la règle, pas seulement l'exception.
- [ ] **[CLIENT][P2]** ✅ **DÉBLOQUÉE (20/08)** — Réintégrer la DATE comme 5ᵉ étape de l'assistant, **après**
      `availableOn`. ⚠ Cette fois la réponse devra réellement affecter l'affichage
      (grisé), contrairement à la maquette qui la jette. Position dans la séquence
      à décider : avant ou après les invités.
- [ ] **[CLIENT][P2]** Filtre par **quartier** absent du contrat public : les
      puces de l'accueil ne sont donc pas cliquables (D204). Contrat neuf.
- [ ] **[CLIENT][P3]** Photos des catégories de prestataires : la zone média
      existe et attend des **visuels locaux** (D208). Un `<img>` à poser, rien
      d'autre. Ne pas rebrancher Unsplash en production.
- [ ] **[UI][P3]** ⚠ **RENFORCÉE (D223)** — c'est exactement le schéma qui a produit les trois écarts de chrome du point D ; `@zwadj/ui` héberge désormais du code de parcours partagé, l'endroit existe. `revealAndFocus` est DUPLIQUÉ : `apps/pro/src/lib/reveal.ts` et
      la garde `scrollIntoView?.()` recopiée dans `filter-wizard.tsx`. Deux copies
      d'un comportement d'accessibilité divergeront. À consolider dans `@zwadj/ui`.
- [ ] **[I18N][P1]** ⚠ **~136 clés arabes ajoutées cette session ne sont pas
      relues** par un locuteur (walkin, home, footer, wizard, payment). La porte
      de parité compte, elle ne lit pas.
- [ ] **[SEC][P0]** ⚠ **Rotation des identifiants — TOUJOURS PAS FAITE.**
      `GOOGLE_CLIENT_SECRET` (Lot 8) et ~~les clés Chargily de test~~, qui ont vécu en
      clair dans `.env.example` SUIVI (D200) et dans un fil de discussion.
      ⛔ **(D307, 25/09/2026) PARTIE CHARGILY CLOSE SUR LA DÉCLARATION DE KO** : « J'ai régénéré les clés de test
      Chargily ce jour. » Le compte était le sien (« les clés du 16/08 en venaient »). ⚠ Close sur **déclaration**, pas
      sur mesure : la session n'a pas lu `.env` (consigne de Ko) et n'a imprimé aucune valeur ; les deux anciennes clés
      restent dans l'historique de `main` (`dc63afb`, `d52c721` — relevé de D303, par leur forme seulement).
      ⇒ **RESTE OUVERTE : la rotation de `GOOGLE_CLIENT_SECRET`.**
- [ ] **[E3C][P0]** ⚠ **Webhook au `providerCheckoutId` INCONNU** : l'ignorer
      proprement, pas échouer. Un délai dépassé à la création peut laisser une
      session que nous n'avons jamais enregistrée. (D197)
- [ ] **[TEST][P1]** ⚠ **Rien ne relie une clé i18n LEVÉE par le code à une clé
      EXISTANTE au catalogue.** La porte de parité compare FR à AR : trois clés
      `payment.errors.*` ont vécu absentes **des deux côtés** sans rien faire
      rougir. Un test qui relève les littéraux `"x.errors.y"` des sources et
      exige leur présence rendrait ce silence bruyant — même angle mort que D182.
      (D199)
- [ ] **[E3][P1]** Trancher si `Venue.cashbackRateBps` (D35) **est** la remise de
      checkout ou un mécanisme distinct. `cashback_claims` décrit une réclamation
      vérifiée *après coup* — pas une réduction *au moment de payer*.
      `discountAppliedCents = 0` tant que ce n'est pas arbitré, et un test le
      fige : il rougira le jour de la décision. (D189)
- [ ] **[TEST][P2]** `contract-api-client.int-spec.ts` ne voit pas un chemin
      construit hors d'un appel direct à `request`. Un test qui **compte** les
      appels relevés par fichier client rendrait ce silence bruyant : aujourd'hui,
      un client dont tous les chemins deviennent invisibles ne fait rougir rien.
      (D182)
- [ ] **[I18N][P1]** Relecture humaine de l'arabe : **16 clés de Q2 + 3 de Q3a**
      (`stats`, `st_CANCELLED`, `cancel`). Deux choix de traduction signalés —
      registre de `sv_IN_PERSON`, et la négation de `deliverHint`. Même statut
      que R3 : écrit par le modèle, **non relu, à faire avant prod**.
- [x] **[REPO][P1]** ~~Remplacer `AGENTS.md` du **dépôt** par la copie du
      projet~~ — ✅ **clos le 16/08/2026** : l'écart mesuré dépôt ↔ projet était
      d'**une ligne vide finale**, pas de ~150 lignes. La resynchronisation avait
      déjà eu lieu ; c'est la dette qui était périmée.
- [ ] **[BACK][PRO][P3]** ⏸ **Q5 — REPORTÉ jusqu'aux comptes salariés (D193).**
      `Venue.ownerId` → `ProProfile.userId` **`@unique`** : une salle a
      **exactement un** utilisateur pro, aucune table d'appartenance. Un verrou
      exclusif n'a personne à exclure, et ses deux « cas limites » (onglet fermé,
      deux onglets du même pro) sont les **seuls** cas existants. **Rien n'est
      construit d'ici là.** Déclencheur de réouverture : le jour où une salle
      pourra avoir un second utilisateur.
- [ ] **[BACK][P2]** Divergence de chaîne sur `revise()` concurrent (D194) — **à
      ne pas confondre avec Q5**. Deux onglets créent deux **versions**, pas une
      écriture perdue ; deux `ACCEPTED` sur la même chaîne violeraient
      `quotes_one_accepted_per_chain` **en 500** (D184). Un verrou d'écran ne
      couvre pas ça : c'est un contrôle de version à l'écriture. Non cadré.

### Dettes ouvertes relevées pendant la tranche
- [ ] `venue.ui.aside.account` **orpheline** dans `fr.json`/`ar.json` depuis R2b
      (parité intacte). Nettoyer ou rétablir l'entrée. [I18N][P3]
- [ ] `e2e/baselines/a11y.json` : `h2` et `p` de « pro nouvelle salle » **non
      touchés** — à retirer seulement s'ils sont réellement résorbés au prochain
      passage complet, jamais par régénération globale (D152). [E2E][P2]
- [ ] Salle de fixture e2e : `/` reste `donneesPropres: false`, mesuré à vide.
      Solderait aussi la dette T2 du calendrier. [E2E][P2]
- [ ] ⚠ Commentaire **inversé** dans `schema.prisma` sur `quoteId` (« NULL pour un
      walk-in ») : c'est le parcours EN LIGNE qui le laisse nul (D159). [BACK][P3]
- [ ] Le panneau gauche et `ProNav` portent désormais les **mêmes** entrées dans
      le **même** ordre. La maquette duplique pareillement ; nommé pour que ce
      soit un choix. [PRO][P3]

## PHASE B+C — Flux B (créneaux/prix) et Flux C (visites) — ✅ LIVRÉS

> Audit du **01/08/2026** sur le zip de Ko. ⛔ **Le dépôt est actuellement CASSÉ** —
> voir la section « Dette de réconciliation » en fin de document, à traiter AVANT
> tout nouveau lot.

### Flux B — ✅ TERMINÉ (B1 → B6)
- [x] **B1** — CRUD créneaux de fête `/venues/:id/slot-templates` [BACK][P0]
- [x] **B2** — moteur de prix PUR + `PricingRule` par créneau (D46), FK composite, `roundToDinar` [BACK][P0]
- [x] **B3** — `GET /venues/:slug/availability` + blocages pro (D48–D51), moteur pur à 4 états [BACK][P0]
- [x] **B4a→d** — UI Pro : 9 méthodes `api-client`, créneaux+prix (D52), variantes (D53), blocages (D54) [PRO][P0]
- [x] **B5** — calendrier client de disponibilité et de prix (D56) [CLIENT][P0]
- [x] **B6** — calendrier de la salle côté pro, **lecture seule**, sur l'endpoint PUBLIC [PRO][P0]
- [x] ~~**À l'acceptation d'une réservation** (lot ultérieur) : attraper `bookings_no_overlap_accepted_confirmed` pour la traduire en conflit propre, **jamais la redoubler** applicativement [BACK][P0]~~ ⛔ **PÉRIMÉE, BARRÉE LE 23/09/2026 (D303)** — même entrée que celle de B3 (PHASE 10), même motif : la traduction existe depuis `909702a` et est mesurée ; c'est le chemin de F1 (cadrage du rang 23, § 9).

### Flux C — ✅ TERMINÉ (C1 → C5b)
- [x] **C1** — plages hebdomadaires de visite, CRUD pro, aucune migration [BACK][P0]
- [x] **C2** — `GET /venues/:slug/visit-slots`, moteur pur, durée fixe 30 min (D58) [BACK][P0]
- [x] **C2b** — exclusivité en base (D59) + canaux pro (D60), migration `visits_exclusive_and_pro_channels` [BACK][P0]
- [x] **C3** — 3 routes client (`POST /venues/:slug/visit-bookings`, `GET /me/visit-bookings`, `DELETE /visit-bookings/:id`), migration `visit_booking_contact_phone`, port WhatsApp + adaptateur dev (D61/D62/D63) [BACK][P0]
- [x] **C3b** — `GET`/`DELETE /pro/venues/:id/visit-bookings`, notification du CLIENT à l'annulation par le pro, section pro dédiée (D70) [BACK][PRO][P0]
- [x] **C4** — écran pro des plages de visite [PRO][P0]
- [x] **C5** — panneau de prise de rendez-vous sur la page salle + `createVisitBookingsClient` [CLIENT][P0]
- [x] **C5b** — « Mes rendez-vous » dans l'espace compte (liste, annulation, garde de forme) [CLIENT][P0]
- [ ] ⛔ **Surface de réglage des canaux D60** — le pro **subit** ses défauts (e-mail activé, WhatsApp désactivé) depuis C2b : schéma, `CHECK pro_profiles_one_channel_required` et `proNotificationChannelsSchema` existent, **aucun endpoint, aucun écran**. Dernière dette du Flux C [BACK][PRO][P0]
- [ ] **Fournisseur WhatsApp réel** — le port existe (D63), le transport non. Variables à ajouter à `PROD_REQUIRED_EXPLICIT` [BACK][P1]
- [ ] **Onglet « historique »** des rendez-vous pro — `listForVenue` autorise le passé (D70), l'écran ne demande que 92 jours à venir [PRO][P2]

### Tranche A13 — styles et type de mariage — ✅ LIVRÉE
- [x] **A13a** — migration `venue_styles_and_ceremony_type`, filtre styles en **OU** (D65), type de cérémonie **inclusif et asymétrique** (D66), plage de capacité (D68) [BACK][P0]
- [x] **A13b** — panneau de filtres au design : curseurs à **deux poignées**, règle « poignée en butée ⇒ paramètre OMIS » (D69) [CLIENT][P0]
- [x] **A13c** — saisie pro des styles et du type ; effacer le type envoie **`null`**, jamais rien [PRO][P0]
- [ ] **Leçon de découpage** — A13b a livré des filtres client sur une donnée que le pro ne pouvait pas encore saisir. **Un sujet API + pro + client tient désormais dans UN lot** (décision de Ko) [PROCESS][P0]

### Passes UI — ✅ LIVRÉES (UI-D1 → UI-D5)
- [x] **UI-D1** — onglet actif souligné + mode sombre (D64) ; `globals.css` MORT supprimé (543 lignes, palette framboise périmée) [CLIENT][P0]
- [x] **UI-D2** — correction de la régression causée par UI-D1 côté pro (accent à **1,12:1**, invisible) ; bascule de thème partagée dans `packages/ui` [SHARED][P0]
- [x] **UI-D3** — **clair par défaut** (`prefers-color-scheme` retiré des 3 feuilles) ; listes du panneau stylées ; icônes d'équipements partagées [SHARED][P0]
- [x] **UI-D4** — filtres en colonne gauche ; boutons langue/thème sur **toutes** les pages pro (`shell/pro-header.tsx`, pas `dashboard.tsx` qui n'est plus routé) ; seed de démonstration séparé [SHARED][P0]
- [x] **UI-D5** — cartes de résultats au design + jeu de salles fictives (`preview-venues.ts`, non-production, bandeau visible) ; `formatRating` [CLIENT][P0]
- [ ] ⛔ **Étiquette de tri « Recommandé » alors que la valeur reste `recent`** — l'écran annonce un classement que le serveur ne fait pas, et aucun algorithme n'est défini (23.8). Revenir au libellé honnête, ou tenir la promesse [PRODUCT][P0]

---

## ⛔ DETTE DE RÉCONCILIATION — à traiter AVANT tout nouveau lot

Trois régressions constatées sur le zip de Ko, **un seul mécanisme** : UI-D5 a été construit sur une base antérieure à C5/C5b et a écrasé des fichiers déjà corrigés.

- [ ] **①** Remettre dans `packages/api-client/src/index.ts` :
      `export { createVisitBookingsClient, type VisitBookingsClient } from "./visit-bookings-client";`
      — sans elle, **C5 et C5b ne compilent pas** (4 erreurs `TS2305`) [SHARED][P0]
- [ ] **②** Restaurer **21 clés i18n** dans les deux locales : les 8 de `account.ui.visits`, les 12 de `venueDetail.visit`. 6 tests en échec (`MISSING_MESSAGE`) [SHARED][P0]
- [ ] **③** Supprimer deux fichiers **orphelins** que les zips différentiels n'ont pas pu retirer : `apps/client/src/components/theme-toggle.tsx` et `apps/pro/src/venues/amenity-icon.tsx` [SHARED][P1]
- [ ] **④** Rejouer les six portes et vérifier les repères : **7 projets · 688 unitaires · 297 intégration · 631 = 631** [PROCESS][P0]

### Ce que cet incident apprend, à appliquer désormais
- [ ] **La porte i18n ne voit PAS une suppression symétrique.** 21 clés retirées des DEUX locales laissent `i18n-parity.spec.ts` **vert**. Comparer le **TOTAL** au repère du document de continuité, pas seulement FR à AR [PROCESS][P0]
- [ ] **Un zip différentiel ne peut pas exprimer une suppression.** Toute livraison qui supprime ou déplace un fichier doit le **dire explicitement** (`git diff --name-only --diff-filter=D`) [PROCESS][P0]
- [ ] **Un lot construit sur une base antérieure écrase les corrections.** Après chaque extraction : `git status --short`, et diff des fichiers PARTAGÉS (`index.ts`, JSON i18n) avant de commiter [PROCESS][P0]

---

## PHASE UIP — Refonte de l'app Pro — ✅ LIVRÉE (D130 → D149)

### Livré
- [x] **UIP-A — Coquille** : top panel 5 entrées, libellé adaptatif « Ma salle / Mes salles », panneau gauche sur le seul tableau de bord, table de routes régularisée (`/` = tableau de bord, `/salles` **déclarée**, `/demandes`, `/calendrier`, `/reservations`) [PRO][P0]
- [x] **UIP-B — Parcours « client sur place »** : trois étapes numérotées, total serveur, deux issues ⑥ (« Bloquer la date » = convert + accept ; « Enregistrer » = convert seul, ne verrouille rien) [PRO][P0]
- [x] **D135 — contact** : e-mail facultatif, téléphone obligatoire. ⚠ Aucune migration : la base le disait déjà, seules les bornes Zod étaient plus strictes [BACK][SHARED][P0]
- [x] **UIP-C — Assistant de salle en 7 étapes**, salle créée à la fin de l'étape 1, étape portée par l'URL [PRO][P0]
- [x] **Refonte graphique** : top panel en capitales, panneau gauche avec section « Devis » dépliable, calendrier réel comme sélecteur de date, labels visibles, « Modifier le devis » (révision, pas création) [PRO][P0]
- [x] **Correctif calendrier + visites** : route pro `GET /pro/venues/:id/availability` (D145/D146), fenêtre importée du contrat (D147) [BACK][PRO][P0]
- [x] **Correctif portes d'entrée** : `RedirectIfSession` sur connexion/inscription/mot-de-passe-oublié, exceptions assumées sur les deux routes à jeton (D148) [PRO][P0]

### ⛔ À faire par Ko — ces trois-là ne peuvent PAS être faites dans le bac à sable
- [ ] **Exécuter `pnpm test:int`.** ⚠ **Sept tests d'intégration écrits et JAMAIS exécutés** : 2 pour D135 (conversion sans e-mail ⇒ 201 + colonne NULL ; sans téléphone ⇒ 400), 5 pour D145/D147 (salle non publiée ⇒ 404 public / 200 pro ; égalité stricte des deux portes ; salle d'un autre pro ⇒ 404 ; CLIENT ⇒ 403 ; fenêtre 92 j ⇒ 200 / 93 j ⇒ 400). Ils sont le **seul** endroit qui prouve ces contrats [PROCESS][P0]
- [ ] **Régénérer ET RELIRE la baseline a11y** : `UPDATE_A11Y_BASELINE=1 pnpm test:e2e`. ⚠ Référence **bidirectionnelle** — une violation corrigée doit sortir du fichier. Écran neuf sans référence (tableau de bord), `pro nouvelle salle` reconstruit, top panel sur quatre écrans figés. Lire en premier : contraste des capitales 12 px, cases du calendrier [PROCESS][P0]
- [ ] **Vérification visuelle** de la refonte contre les maquettes : proportions dérivées des images, jamais comparées à un rendu réel [PRO][P1]

### Reste de la tranche UIP
- [ ] **UIP-D — PDF de devis** (génération serveur). ⛔ *(D326, 08/10/2026 : **le MOTEUR de rendu existe** — le port `PDF_RENDERER`, l'adaptateur Playwright, l'échappement structurel, les polices FR/AR embarquées, prouvés sur un devis arabe réel — mais **UIP-D n'est PAS construit** : le PDF du rang 33 est le **récapitulatif du devis**, son modèle est celui de `quote-document.ts` ; le PDF de l'acompte d'UIP-D reste à écrire sur le même port.)* ⚠ Mini-cadrage écrit AVANT code : bibliothèque, endpoint, `@Roles`, **PDF bilingue FR/AR** (polices embarquées + façonnage RTL — LA difficulté, à prouver sur un devis réel), montants venus du serveur, stockage à trancher [BACK][P1] ⛔ *(D325, 04/10/2026 : **demande de Ko, mot pour mot, pour le PDF RÉCAPITULATIF DE L'ACOMPTE et les boutons de remise — le LOT SUIVANT, rang 33** : « Reports du 04/10/2026 — rang 32 », première entrée. Le PDF de **devis** d'ici et le PDF **récapitulatif de l'acompte** de Ko ne sont pas nécessairement le même objet : la difficulté, elle, est la même (polices FR et AR, façonnage RTL, montants venus du serveur) — à trancher au cadrage du rang 33.)*
- [ ] **UIP-E — Fiche client** ⛔ *(D328, 11/10/2026 : **CADRÉE** — la fiche est par PRO, commune à ses salles, unique par `(pro, numéro)` ; lot L35-4 ; « Reports du 11/10/2026 — rang 35 ».)* : entrée « Clients » dans le menu du profil, rattachement d'un devis à une fiche, saisie à la volée au clic sur « Envoyer ». ⚠ Mini-cadrage écrit avant code [BACK][PRO][P1] ⛔ *(D327, 09/10/2026 : **Ko veut en parler JUSTE APRÈS le rang 34** — décision C, « base de données client » (« c'est un sujet fondamental ») ; **aucun cadrage n'est écrit** ; relevé 5 de D327 (aucune route ni écran de clients, un même client venu deux fois = deux lignes) ; entrée « DÉCISION C » de « Reports du 09/10/2026 — rang 34 » ; RANG 35 : EN ATTENTE, candidat désigné : le cadrage documentaire.)* ⛔ *(D336, 22/10/2026 : **l'e-mail est une clé de la fiche** — K-1 et K-2 amendés : une fiche porte un numéro OU un e-mail (consigne v3, section 2 g) ; lot L35-4 = rang 41.)* ⛔ *(D336, 23/10/2026 : **la fiche et son rattachement au devis sont CODÉS** (rang 41) : la saisie à la volée se fait à l'étape Contact du parcours sur place — la recherche (K-1), puis la création au « Continuer » de l'étape Client (K-2) ; l'entrée « Clients » du menu du profil reste à faire : **L36-8**.)*
- [ ] **Remonter `QuotesSection`**, démontée par la refonte : cinq gestes inatteignables (envoyer un brouillon existant, marquer refusé, convertir un devis ancien, historique des versions, réviser hors session) [PRO][P0] ⛔ *(D325, 05/10/2026 : **rang 32 clos — `QuotesSection` N'A PAS été remontée ni modifiée** ; son formulaire de conversion porte toujours trois champs de contact sans validation (entrée « `QuotesSection` (non montée) porte trois champs… », « Reports du 04/10/2026 — rang 32 ») ; **elle devra reprendre le champ de téléphone partagé `PhoneField`, la règle du nom et celle de l'e-mail** que le rang 32 a posés (`packages/types/src/contact.ts`, `packages/ui/src/phone-field.tsx`, `apps/pro/src/dashboard/walkin-contact.ts` en montre l'usage).)* ⛔ *(D320 : **point du chemin de l'argent « gestion des devis » nommé par Ko (D318)** — table de D315, « gestion des devis existants (`QuotesSection` non montée) », branches 1 et 2 ; s'ouvre seul, sur son arbitrage, sous la méthode renforcée ; la pause tient. Renvoi : `AGENTS.md`, point E3.)*
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*

### Ce que cette tranche apprend, à appliquer désormais
- [ ] **Un script de neutralisation compte ses EXÉCUTIONS, pas seulement ses remplacements.** `vitest -t <filtre>` sort en 0 quand rien ne correspond : trois gardes ont été lues « inutiles » alors qu'elles n'avaient jamais été mesurées (D144) [PROCESS][P0]
- [ ] **Une garde de forme se met devant un RENDU, jamais devant un chargeur sous `try/catch`** — là, elle transforme un échec honnête en valeur fausse (D133/D142) [PROCESS][P0]
- [ ] **Une décision de réutilisation d'endpoint se vérifie sur l'état RÉEL le plus courant de la donnée**, pas sur son état nominal (D146) [PROCESS][P0]
- [ ] **Un identifiant qui « ressemble » se relève, il ne se devine pas** : `Venue.ownerId` référence `ProProfile.id`, pas `User.id` (D149) [PROCESS][P0]
- [ ] **Toute borne côté front est importée du contrat**, jamais recopiée — les fenêtres se comptent **bornes incluses** (D147) [PROCESS][P0]
- [ ] **Recopier une référence, c'est parfois recopier la règle qu'on prétend réfuter** : deux fixtures d'acompte valaient pile 30 % du total, dont celles de la maquette, et ne prouvaient donc rien contre `Math.round(total * 0.3)` [PROCESS][P1]


## Lot R1 — réduction documentaire, part mécanique — 28/08/2026 (D267)

✅ **FAIT.** `ZWADJ_CONTINUITE.md` : **3 289 → 1 277 lignes**, **250 → 109 Ko** (−57 %).
Vingt-deux sections de journal déplacées **sans modification** vers trois fichiers de
`docs/history/`. ⛔ **Preuve de non-perte ligne à ligne : 0 ligne perdue**, vérifiée
contre l'archive reçue, pas contre ma propre sortie.

⚠ **Huit lignes ont été RETIRÉES, et c'est déclaré** : la consigne « exactement trois
fichiers » (caduque avec `CLAUDE.md`) et un état e2e périmé (« 33 passés », « E3 seul
verrou restant »). Retrait explicite, jamais perte silencieuse.

⛔ **Le registre des décisions D1 → D266 reste dans `ZWADJ_CONTINUITE.md`** : sans lui,
le fichier qui fait autorité sur la numérotation aurait cessé de contenir les numéros.
⚠ C'est un **LOCALISATEUR, pas un résumé** — chaque entrée est la ligne de définition
relevée dans le texte, jamais une reformulation. Mesuré : **217 des 241** numéros ont
une définition repérable, **22** n'ont qu'une mention (marquées `?`), **2** ne sont
ancrées que par leur section.

### Reste à faire — deux lots, tous deux pour Claude Code

- [ ] **[GOUVERNANCE][P0]** **R2 — réconcilier `ZWADJ_BACKLOG.md`.** 645 cases ouvertes,
      245 fermées. Les phases 0 à 24 sont le plan initial exhaustif : beaucoup de cases
      sont faites mais jamais cochées. ⚠ **Ce n'est pas une coupe, c'est un AUDIT** —
      chaque case se vérifie contre le code. Non mécanisable, donc pas faisable par
      archives : c'est un lot Claude Code.
- [ ] **[GOUVERNANCE][P1]** **R3 — `AGENTS.md` (619 lignes) vers `.claude/rules/`.**
      La documentation vise moins de 200 lignes ; un import `@` charge tout à chaque
      session, alors qu'une règle avec frontmatter `paths:` ne se charge que sur les
      fichiers correspondants. ⚠ **À vérifier avec `/context` après découpage** : le
      gain est nul s'il n'est pas mesuré.

- [ ] **[GOUVERNANCE][P2]** ⚠ **DIX-SEPT NUMÉROS DE DÉCISION NE SONT DOCUMENTÉS NULLE
      PART** — D7, D8, D13, D19 à D22, D24, D25, D28, D67, D104, D105, D108, D109, D112,
      D113. Aucun des trois documents ne les cite. Le trou préexiste à R1. ⛔ **Ne pas
      les reconstituer** : un numéro réinventé vaut moins que rien. Les rapporter et les
      considérer comme brûlés.

## Reports — bascule Claude Code — 28/08/2026 (D266)

- [x] **[E2E][P1]** ⛔ **`fetch failed` : DISPARU, PAS EXPLIQUÉ — NE PAS FERMER.**
      ⛔ *(D343, 07/11/2026 : **FERMÉE — CAUSE NOMMÉE PAR LA MESURE ET RÉPARÉE** : `fetch failed` ← `ECONNRESET` au premier appel du fixture = une boucle de worker bloquée plus longtemps que la fermeture serveur (≈ 6,0 s) envoie le premier appel du `fetch` global sur une connexion MORTE du pool (au moins deux connexions libres). Réparé dans `e2e/fixtures/harness.ts` (`connection: close`, jamais une nouvelle tentative), gardé par `e2e/specs/d265-socket-perimee.e2e.ts`. L'« hypothèse de tête (course keep-alive undici ↔ serveur Node) » ci-dessous est CONFIRMÉE, mais ce n'est PAS « un délai entre appels » seul : il faut ≥ 2 connexions libres, ce qui explique que D322 et D325 n'aient rien reproduit. Section D343, `docs/preuves/D343/reproduction/`. Annoté, pas réécrit.)*
      Les douze échecs ne se sont pas reproduits sur le run complet (34 passés, 1 sauté).
      Rien n'a été corrigé : seule l'instrumentation D265 a été ajoutée, et elle n'a pas
      parlé faute d'occurrence. ⚠ **Une intermittence qui ne se reproduit pas une fois
      n'est pas fermée** — l'absence est même compatible avec l'hypothèse de tête (course
      keep-alive undici ↔ serveur Node, qui dépend du délai entre appels et de la charge).
      L'instrumentation reste armée : à la prochaine occurrence, relever la CHAÎNE DES
      CAUSES et rouvrir avec elle.
      ⛔ *(D322, 02/10/2026 : **RÉAPPARU, chaîne des causes relevée** — détail dans l'entrée `[E2E][P0]` ci-dessous.)* Arbitrage toujours en attente sur une nouvelle
      tentative en mise en place.
      ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO** : « aucune nouvelle tentative automatique » ; « L'enquête sur D265 sera un lot à part, avant le lancement. » Texte complet : entrée « `fetch failed` / `ECONNRESET` (D265) », « Reports du 04/10/2026 ». **L'arbitrage qui était « en attente » est RENDU.**)*

- [x] **[E2E]** Les quinze tests B7/B8 masqués ont réellement tourné — compte réconcilié
      (17 + 2 + 1 + 15 = 35 = 34 + 1). Les trois violations de contraste de D264 ont
      disparu par la correction CSS, sans toucher à la référence.

- [ ] **[GOUVERNANCE][P0]** **Réduction documentaire — premier objet : `AGENTS.md`.**
      619 lignes importées à CHAQUE session Claude Code, contre les moins de 200
      recommandées. Total des trois documents : **496 Ko ≈ 141 k tokens**. **642 cases
      ouvertes** au backlog, dont une part correspond à des sujets déjà réglés.
      Découpage par deltas ancrés avec preuve de non-perte, jamais par régénération.
      Piste : `.claude/rules/` avec frontmatter `paths:` — ces règles ne se chargent que
      sur les fichiers correspondants, alors qu'un import `@` charge toujours tout.

- [ ] **[GOUVERNANCE][P1]** **Mémoire automatique de Claude Code : décision non prise.**
      Active par défaut, elle recharge des notes que le modèle écrit lui-même. Face à une
      discipline qui interdit de prendre un numéro de décision ailleurs que dans
      `ZWADJ_CONTINUITE.md`, c'est une seconde autorité. La couper ou l'accepter
      sciemment — mais trancher.

## Reports du lot e2e — 28/08/2026 (D265)

- [ ] **[E2E][P0]** ⛔ **`neutralize-b7.py` N'A PAS ÉTÉ EXÉCUTÉ** — Playwright n'est pas
      lançable dans l'environnement de rédaction. Les trois cibles sont écrites et leurs
      ancres vérifiées à l'unité, mais **tant que la campagne n'a pas tourné, la
      correction B7 n'est pas prouvée**. ⚠ Compter ~3 à 5 min par cible : chaque
      mutation relance une pile complète.

- [x] **[E2E][P0]** ⛔ **`fetch failed` : cause encore INCONNUE.** L'instrumentation la
      ⛔ *(D343, 07/11/2026 : **FERMÉE — la cause est NOMMÉE** (voir l'entrée « DISPARU, PAS EXPLIQUÉ » ci-dessus et la section D343). La « seconde piste » (`nest start --watch` qui redémarre l'API) était déjà écartée par D317 et D322 ; l'« arbitrage en attente » est rendu depuis D323 (« aucune nouvelle tentative automatique ») et **tenu** : aucune nouvelle tentative n'a été écrite. Annoté, pas réécrit.)*
      nommera au prochain run. Hypothèse de tête : course keep-alive undici ↔ serveur
      Node (asymétrie mesurée : seul `register` utilise le `fetch` global, `login` passe
      par `context.request` et ne tombe pas). Seconde piste : `nest start --watch`
      redémarre l'API pendant la suite — à écarter en lisant les journaux `webServer`
      (« Nest application successfully started » ne doit apparaître qu'UNE fois).
      ⛔ *(D317, 27/09/2026 : la **seconde piste est un mécanisme MESURÉ** — une écriture d'un
      fichier du programme de l'API pendant une suite la recompile et la redémarre (~2 s de
      `ECONNREFUSED`, un « successfully started » de plus par redémarrage) ; l'API de l'e2e ne
      tourne plus en surveillance depuis le rang 26. **La cause des échecs du 28/08 n'est pas
      établie pour autant** : section D317, étape 1.)*
      ⚠ **Arbitrage en attente** : si la cause est bien la socket, faut-il une nouvelle
      tentative sur les erreurs de CONNEXION dans le harnais ? Le `retries: 0` de la
      config vise les ASSERTIONS ; réessayer une mise en place n'est pas la même chose.
      Décision non prise.
      ⛔ *(D322, 02/10/2026 — **DEUX OCCURRENCES, ET L'INSTRUMENTATION A PARLÉ** : « `TypeError: fetch failed` ← `Error [ECONNRESET]: read ECONNRESET` », sur `POST /auth/register` (le `fetch` global), après **4 puis 7 ms**, au premier appel de la spec neuve du rang 30 (`r30-lien-calendrier-pro`, dans `beforeAll` → `createPublishedVenue`), dans la suite COMPLÈTE à deux workers, **deux passes sur deux** ; l'API **n'a pas redémarré** (« Nest application successfully started » ×1, « File change detected » ×0) ⇒ **la seconde piste est écartée pour ces deux occurrences**. **Jouée seule** (×2), ou **après la même spec voisine sur un seul worker** (×1) : **verte**. Hypothèse mise à l'épreuve : le semis (`seedReferentials`, `execFileSync`, **5,2 à 5,4 s** mesurés, au ras du `keepAliveTimeout` de 5 s du serveur) figerait la boucle et laisserait réutiliser une socket que le serveur ferme — **NON reproduite** dans un montage isolé (bras « blocage 7 s » négatif ; **0 échec sur 33 essais** de 4,6 à 5,6 s). **La cause reste inconnue** ; ce qui est établi : elle dépend de la suite complète, pas de la spec seule. La spec a **quitté `e2e/specs/`** pour ne pas rendre la suite rouge avant la certification (versée, `docs/preuves/D322/navigateur/`). Pièces : `docs/preuves/D322/navigateur/` (extraits des passes) et `docs/preuves/D322/mesures/` (montages, durée du semis). ⇒ **BLOQUE** : le retour de cette spec dans la suite ; ⇒ l'arbitrage sur une nouvelle tentative reste **dû à Ko**.)*
      ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO** : « aucune nouvelle tentative automatique » ; « L'enquête sur D265 sera un lot à part, avant le lancement. » Texte complet : entrée « `fetch failed` / `ECONNRESET` (D265) », « Reports du 04/10/2026 ». **L'arbitrage qui était « en attente » est RENDU.**)*

- [x] **[A11Y][P1]** **`.filters-reset` et `.range-value` sont TOLÉRÉES depuis toujours**
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-1** (`docs/preuves/front-client/FC-1/`, clôture `5f95ba3`) : les deux sélecteurs sont passés à `var(--accent-text)`. Annoté à l'intégration, pas réécrit.)*
      dans `a11y.json` (`client recherche de salles`). `--accent-text` (D264) les rend
      corrigeables : deux lignes de CSS, puis **retrait** de deux entrées de la référence.
      Gain net, hors du périmètre de D264. `.results-count-n` et `.wz-eyebrow` ne sont pas
      dans la référence — elles rougiront si l'étape 3 les atteint.

## Reports du lot B8 — contraste Client — 28/08/2026 (D264)

- [x] **[A11Y][P0]** ⛔ **CINQ AUTRES TEXTES EN `--accent`, mesurés, non corrigés** :
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-1** (`docs/preuves/front-client/FC-1/`, clôture `5f95ba3`) : **quatre** sélecteurs, pas cinq (« cinq » venait du titre de l'entrée) ; une garde à 4,5:1 sur le pire fond neutre les tient. Annoté à l'intégration, pas réécrit.)*
      `.filters-reset` (l. 104, 12 px, 4,16:1), `.range-value` (l. 194, 13 px, 4,16:1),
      `.results-count-n` (l. 395, 4,39:1), `.wz-eyebrow` (l. 1270, 12 px, 4,39:1).
      Toutes sous 4,5:1. Hors du périmètre validé de D264 (trois sélecteurs nommés).
      ⚠ **B8 s'est arrêté au premier écran** : ses onze tests suivants n'ont pas tourné.
      Ces quatre-là les feront rougir. Correctif identique : `var(--accent-text)`.
      `.locale-switch:hover` (l. 68 et 298) passe — elle est sur `--surface`.

- [ ] **[CSS][P3]** `.locale-switch:hover` est déclaré **deux fois à l'identique**
      (`theme.css` l. 68 et l. 298). Sans effet observable, mais deux endroits pour
      une même règle.

- [x] **[E2E][P1]** ⛔ **NE PAS RÉGÉNÉRER LA RÉFÉRENCE B7 AVANT LE CORRECTIF DU HARNAIS.**
      L'ajout de `--accent-text` fera légitimement rougir B7. La régénérer maintenant
      graverait au passage `--hm-gutter: ""` — une valeur vide prise pour une mesure.
      Ordre : correctif B7, PUIS régénération.
      ✅ **FERMÉE le 30/08/2026 — l'ordre prescrit A ÉTÉ respecté.** Relevé dans
      `e2e/baselines/tokens.json` (et non déduit) : `"--accent-text": "#b32c36"` en
      clair et `"#e07a84"` en sombre, `"--dark-accent-text": "#e07a84"`, et surtout
      `".hm --hm-gutter": "clamp(18px, 5vw, 80px)"` — **une vraie valeur**, pas la
      chaîne vide que l'entrée existait pour empêcher. Le correctif B7 (D265) a donc
      précédé la régénération. ⚠ Fermée sur la LECTURE DU FICHIER, pas sur un run e2e :
      la suite est validée par Ko (34 passés, 1 saut légitime T2).

## Reports du lot L1 — porte lint — 28/08/2026 (D263)

### ⛔ Ouverts, mesurés, NON corrigés

- [x] **[API][P0]** ⛔ **CHEMIN DE L'ARGENT — le statut de la demande est un LITTÉRAL.**
      `quote-store.prisma.ts` l. 140 écrit `status: "PENDING"` au lieu de
      `BookingStatus.PENDING`. Mesuré : le littéral est écrit **trois fois** et aucune
      des trois ne dérive de l'autorité — l'adaptateur, `quote-store.prisma.spec.ts`
      l. 254, `quotes.int-spec.ts` l. 449. Elles s'accorderaient entre elles et se
      tromperaient ensemble. Même classe que **D259** (`BookingSource`).
      ⚠ **Correctif tenu prêt, en attente d'arbitrage** : chemin de l'argent, donc
      analyse des modes de défaillance écrite avant code. Le lot tient en trois lignes
      + deux attentes reliées à l'autorité.
      ⛔ **L'import `BookingStatus` qui le signalait a été supprimé** pour fermer la
      porte lint : cette entrée et le commentaire posé sur `convertirEnDemande` sont
      désormais la seule trace.
      ✅ **FERMÉ le 30/08/2026 par D268** — mais **PAS comme demandé ici**, et l'écart
      est le cœur du lot : faire dériver les TROIS sites ne traitait pas le motif
      invoqué (« se tromperaient ensemble »), il le déplaçait — trois sites dérivés
      d'une même source s'accordent encore (D241). Retenu : l'adaptateur et la spec
      unitaire dérivent, **`quotes.int-spec.ts` GARDE son littéral** comme témoin
      indépendant contre PostgreSQL, exigé par une garde de source **bilatérale**.
      Motif complet en D268, pas seulement en commentaire. 3/3 cibles mordent.

- [ ] **[QUALITÉ][P1]** ⛔ **AUCUNE RÈGLE ESLINT À INFORMATION DE TYPES N'EST ACTIVE.**
      `packages/config/eslint/base.mjs` n'utilise que `tseslint.configs.recommended`.
      Sont donc éteintes : `no-floating-promises`, `await-thenable`,
      `no-misused-promises`, `only-throw-error`. Sur une base NestJS pleine d'`async`
      et de `$transaction`, **`no-floating-promises` est celle qui coûte** — une
      promesse non attendue sur le chemin de l'argent n'apparaît dans aucun test.
      ⚠ Découvert parce qu'une directive `eslint-disable` exemptait une règle qui
      n'avait jamais tourné : **une exemption peut être la preuve qu'une garde
      n'existe pas.** Les activer allumerait tout le dépôt : lot à part entière,
      à chiffrer avant de décider.

## Reports du lot S11-a — 28/08/2026 (D261, D262)

### ⛔ Défaut LIVRÉ puis corrigé — à ne pas oublier (D262)

- [x] **[QUALITÉ][P0]** ⛔ **L'archive S11-a a cassé la porte typecheck.** Une seule
      erreur (`TS2339` sur `SlotBounds`), dans un fichier de test, causée par
      `Parameters<>` appliqué à une fonction **générique** — qui efface le paramètre
      de type et le remplace par sa contrainte. **Corrigé.** ⛔ **La faute de méthode
      est plus grave que le défaut** : l'erreur était visible dans le bac à sable
      depuis le début, noyée dans 586 erreurs de talon, et `tsc` n'a **jamais été
      lancé** parce que la porte était déclarée « non mesurée ». Le harnais porte
      désormais une mesure `types` restreinte et **deux cibles que seul `tsc` voit**.
- [ ] **[INFRA][P2]** ⚠ **La mesure `types` du harnais est PARTIELLE et le dit.**
      Elle couvre `booking-admission.ts`, son spec et `availability-time.ts` — les
      seuls fichiers du lot sans import Prisma. `booking-notification-input.ts` et
      `bookings.service.ts` n'y sont pas : leur typecheck dépend du client généré.
      Se lève en autorisant `binaries.prisma.sh` en sortie du bac à sable (déjà au
      backlog).

⚠ Mêmes règles : mesurés, délibérément non corrigés. Un lot de refactoring rapporte un
défaut, il ne le corrige pas au passage.

### ⛔ Deux constats sur l'ÉTAT DU DÉPÔT REÇU, pas sur le code de ce lot

- [ ] **[QUALITÉ][P0]** ⛔ **LA PORTE LINT ÉTAIT DÉJÀ ROUGE À L'ENTRÉE.**
      `pnpm --filter @zwadj/api lint` rend **3 erreurs + 1 avertissement**, toutes dans
      `quotes.service.ts` : `BookingStatus` (l. 49), `QUOTE_SELECT` (l. 75) et
      `DevisChiffre` (l. 76) sont **importés et jamais utilisés** — restes de S10b-1/S10b-2.
      Vérifié : le fichier est **identique** dans l'archive reçue, donc le défaut préexiste
      à S11-a. ⛔ **S10b a été déclaré complet avec une porte rouge** — exactement ce que
      D218 interdit. Non corrigé ici : S11-a n'a pas à toucher `quotes.service.ts`.
      (Le quatrième signalement est un `eslint-disable` devenu inutile dans
      `domain-events.spec.ts` l. 122.)

- [ ] **[GOUVERNANCE][P0]** ⛔ **`AGENTS.md` DU DÉPÔT EST PÉRIMÉ DEPUIS ~LE 20/08.**
      Mesuré : la copie du dépôt fait **370 lignes**, celle de la base de connaissances
      **538**. Il lui manque **cinq sections entières** — « Harnais de neutralisation : cinq
      exigences », « Campagne DIP/ISP/SRP (S8→S10b) », « Campagne SOLID/Strategy », « Session
      des 23 et 24/08 », « Notes d'environnement (bac à sable) » — et son tableau d'état
      s'arrête au **16/08/2026**. Seules **2 lignes** existent côté dépôt sans exister côté
      base, et toutes deux sont **périmées** (le titre daté, et `availableOn` marqué « cadré,
      4 arbitrages en attente » alors que D227 est livré depuis le 24/08).
      ⚠ **Conséquence** : un repartir-d'un-export-frais donne les règles du 16/08 — c'est-à-dire
      sans la discipline des harnais ni les notes de bac à sable. L'archive de ce lot livre
      la version **complète** ; à vérifier côté dépôt de Ko avant de la reprendre.

### Décisions produit non prises

- **`cancelAsClient` ne publie AUCUN événement.** Mesuré : les quatre autres transitions
  appellent `events.publish`, celle-ci non. Le pro n'est donc **jamais prévenu** qu'un
  client annule — y compris depuis `ACCEPTED`, où D83 juge le préjudice assez sérieux pour
  exiger un motif du client. Soit le motif est demandé pour rien, soit la notification
  manque. **Personne n'a tranché.**

### Reports décidés, non oubliés

- **`addMonthsCivil(today, BOOKING_HORIZON_MONTHS)` est écrit dans QUATRE fichiers** :
  `venues-public.service.ts` l. 312, `visit-bookings.service.ts` l. 122,
  `availability-time.ts` l. 148, `booking-admission.ts` (déplacé depuis
  `bookings.service.ts`). La CONSTANTE est bien autorité unique (S1) ; l'EXPRESSION ne
  l'est pas. Sans effet tant que les quatre disent la même chose — à fermer le jour où
  l'une doit diverger, pas avant.
- ⚠ **Et les deux flux ne comparent PAS pareil** : la réservation refuse aussi le passé et
  le jour même (`<= today`), la visite ne borne que le haut (`> horizon`). C'est
  vraisemblablement voulu — une visite cet après-midi a du sens, un mariage ce soir non —
  mais ce n'est **écrit nulle part**. À consigner ou à corriger, pas à laisser deviner.
- **Un nom de client peut porter des espaces INTÉRIEURS.** `clientName` recolle prénom et
  nom puis `trim()` — qui ne nettoie que les bords. Mesuré (trois espaces au lieu de deux
  sur une fixture réaliste), consigné dans le test, **non corrigé** : resserrer une chaîne
  au passage d'un lot de refactoring, c'est changer le comportement en douce.
- **`BookingsService` reste sans spec unitaire.** S11-a rend ses DÉCISIONS mesurables en
  les sortant ; il ne mesure toujours pas l'orchestration (l'ordre des lectures, la
  publication après écriture). Cela demanderait un septième `as unknown as PrismaService`
  — voir D258. À rouvrir avec S11-b, pas avant.

## Reports de la campagne DIP/ISP/SRP — 28/08/2026 (D252 à D260)

⚠ Mêmes règles qu'en S : mesurés, délibérément non corrigés, chacun rattaché à son
D-numéro. Un lot de refactoring rapporte un défaut, il ne le corrige pas au passage.

### ⛔ Bloquants pour la suite

- **`migration-non-empty.int-spec.ts` — `beforeAll` bloqué à 60 000 ms, DEUX FOIS.**
  Ce n'est pas de la lenteur : c'est un `DROP DATABASE` qui attend, pile au plafond du
  hook. **Les sept tests sont SAUTÉS**, donc la garde de migration — la seule qui prouve
  qu'une migration passe sur une base ayant déjà servi — ne tourne plus. Un diagnostic a
  été posé (`statement_timeout = 20s`, occupants de `zwadj_migration_test` relevés et
  **nommés dans le message**), mais **la cause n'est pas établie**. Pistes non vérifiées :
  session pgAdmin/psql ouverte, process vitest tué lors d'un run précédent.
- **E3d-2 — expiration des `PENDING` (D255).** Cadrée, arbitrée à **30 minutes sous
  condition**, non livrée : la durée de vie d'un lien Chargily n'est pas mesurée, et une
  expiration plus courte qu'elle produit un **paiement orphelin**.

### Décisions produit non prises

- **`PROCESSING` doit-il bloquer comme `PENDING` ?** (D255) L'index partiel ne couvre que
  `PENDING`. Ce n'est pas une régression — `findFirst` ne regardait déjà que `PENDING` —
  mais personne n'a tranché.
- **Le trou au-dessus de `BUDGET_CEILING`** (D254, option (a) retenue) : aucun plafond
  entre 1 500 000 DA et l'infini n'est exprimable, alors que `basePriceSchema` n'a
  **aucune borne haute**. Sans effet tant qu'aucune salle n'y est publiée ; à rouvrir le
  jour où c'est le cas.

### Reports décidés, non oubliés

- ~~**S11 — SRP sur `BookingsService`**~~ — **S11-a LIVRÉ le 28/08 (D261).** ⚠ Deux
  points du découpage proposé se sont révélés faux à la vérification, et c'est consigné
  dans `ZWADJ_CONTINUITE.md` : (1) la mesure réelle de `create` était **189 lignes**, pas
  200 ; (2) mettre les aides de notification **dans** `booking-notifications.service.ts`
  aurait défait **D63** — le service aurait dû injecter son propre destinataire. Elles
  vivent dans un module pur voisin. **S11-b (chiffrage) reste entier**, cadrage exigé.
- **S12 à S14** — `AuthService` (825 lignes, 22 accès, double casté), `WalkinJourney`
  (798 lignes, 293 avertissements exemptés), longue traîne DIP. ⚠ Par la règle de **D258**,
  la longue traîne n'est PAS justifiée par le compte d'imports Prisma : seuls comptent les
  blocs transactionnels et les six doubles castés restants.
  ⛔ *(D302, 23/09/2026 : l'audit SOLID du 09/09 les retrouve — **A2, reste** : `BookingsService.create`,
  `QuotesService` (lectures et `Prisma.InputJsonValue`), `AuthService` ; **A4** : `WalkinJourney`, « un seul
  composant d'environ 650 lignes physiques » selon l'audit — le fichier en compte 798 à `HEAD` : deux définitions
  différentes, non soustraites (D290). **Pas d'entrée neuve.** Le chiffrage extrait par S11-b y est compté comme
  résolu.)*
- **Les six doubles `as unknown as PrismaService` restants** (D258) — c'est le défaut
  chiffrable, pas les 21 imports. `auth.service.spec.ts` est le plus gros, et il simule
  `$transaction` par un passe-plat.
- **`schema.prisma` vs énumérations partagées** (D237, confirmé par **D259**) —
  `BookingSource` manquait depuis l'origine dans `@zwadj/types`. Un test qui diffe les
  deux fermerait la classe entière ; il n'existe toujours pas.
- **`password.service.spec.ts`** — argon2 consomme 3,4 s d'un budget de 5 s au repos.
  Rougit sous charge. Non traité : relever le délai masquerait un vrai test devenu lent.
  ⛔ **REQUALIFIÉ EN BLOQUANT le 30/08/2026 (D269).** Mesuré **en isolation, machine
  libérée** : rouge (1/7) puis vert (7/7) sur deux runs consécutifs. Il est donc
  intermittent **AU REPOS**, pas seulement sous charge — la formulation ci-dessus le
  sous-estimait. C'est le SEUL rouge de la passe de portes du 30/08, et il suffit à
  empêcher « 6 portes fiables à 100 % », seuil posé avant S11-b.
  ⚠ Il avorte aussi les paquets suivants depuis `--workspace-concurrency=1` : client,
  pro et api-client n'ont pas tourné du run rouge. **Décision attendue de Ko** — la
  consigne « ne pas relever le délai » tient toujours, mais elle laisse la porte rouge.
- **Sept exemptions de la garde console** (D247/D256) — désormais **plafonnées et
  vérifiées**, plus décoratives. À faire décroître ; `walkin-journey.test.tsx` (293) ne
  baissera qu'avec S13.
- **`S6 · 6/6` à relire `2/6`** (D253) si la campagne n'a pas tourné avec `--int`.

## Reports de la campagne SOLID/Strategy — 22/08/2026 (D233 à D248)

⚠ Inscrits ici parce qu'ils ont été **mesurés puis délibérément non corrigés** : un lot de
refactoring rapporte un défaut, il ne le corrige pas au passage. Chacun porte son D-numéro.

⚠ ~~**Bloquant avant E3**~~ ⛔ **BLOQUE E3d** *(décision du relecteur (chat), déléguée par Ko le 23/09/2026, D303 — motif : c'est E3d qui pose `ACCEPTED`)* — `ACCEPTED` face à `quotes_sent_at_coherent` (D238) : un brouillon se convertit sans remise, E3 posera `ACCEPTED` sur une ligne à `sent_at` nul, la contrainte lèvera **sur le chemin de l'argent**. Non corrigé faute de test rouge (E3c en pause, `PAYMENTS_ENABLED=false`).

⚠ ~~**Avant E3c** — rendre atomique `findOrCreatePendingIntent` (D244) : la séquence chercher-puis-créer n'est pas transactionnelle ; le port est désormais l'endroit où la fermer sans toucher au service.~~ ✅ **CLOSE PAR D255** *(décision du relecteur (chat), déléguée par Ko le 23/09/2026, D303)* — l'index unique partiel `UNIQUE (booking_id) WHERE status = 'PENDING'` (migration `20260824120000_payment_one_pending_per_booking`) et la relecture du perdant ; cibles **E1 à E5** de `neutralisation/neutralize-e3d1-s8.py`, confirmées par D302. ⛔ **AVEC LA RÉSERVE DE R1** (décision du même jour) : ce harnais juge par le **seul code de sortie** et ses journaux ne gardent pas la sortie en échec (relevé D303) — tant qu'il n'est pas corrigé, E1 à E5 ne valent preuve que par une neutralisation dont on a **lu** l'échec. Entrée R1, reports de D302.

**Reports décidés, non oubliés :**
- **F2** — décomposition d'`AuthService`, `BookingsService`, `WalkinJourney`. À réévaluer maintenant que S5b a dégagé la concurrence. ⛔ *(D302 : même objet que l'A2 (reste) et l'A4 de l'audit SOLID du 09/09 — à ne pas confondre avec « audit SOLID 09/09 · F2 », un défaut de conversion de devis. Voir S12 à S14.)*
- **F7** — découpe de `VenueProClient` : pas de pression de changement.
- **Ports auth et devis** — écartés au cadrage S5a ; l'un demande F2 d'abord, l'autre n'a pas de consommateur.
- **Port de LECTURE de la réservation** — `ownedBooking`/`ownedVenue` portent les règles de propriété et restent mesurées en intégration seulement (D245).
- **Garde D166** — retirée (D239). La regagner demanderait un harnais qui sème AVANT une migration choisie, pas avant la dernière : autre chose que B9/D123.
- **Sept exemptions de la garde console** (D247) — 119 avertissements, datés et comptés dans les deux `test-setup.ts`. À faire décroître, jamais croître.
- **`schema.prisma` vs base** — rien ne les compare (D237). Un test qui diffe les énumérations fermerait la classe entière de défauts.
- ~~**D227 (hors horizon) et D228 (`maxPrice`)** — toujours non livrés~~ — **LIVRÉS**
  (D227/D228 le 24/08, défaut B fermé par **D254** le 25/08).

## Report — 30/08/2026, trouvé en marge du lot `BookingStatus.PENDING`

### ⛔ Ouverts, mesurés, NON corrigés

- [ ] **[API][P1]** ⚠ **`payment-intent.spec.ts` recopie SEPT statuts en littéraux — même
      classe que D263 et D259, un troisième site.** `BookingSnapshot.status`
      (`payment-intent.ts` l. 17) est typé `string`, pas `BookingStatus` : rien n'oblige les
      appelants à dériver de l'autorité. Le spec écrit en dur `"ACCEPTED"` (l. 11),
      `"PENDING"` (l. 23, 47, 50), `"CONFIRMED"` (l. 58, 69), et la liste de la ligne 58
      (`"PENDING", "CONFIRMED", "DECLINED", "CANCELLED", "COMPLETED", "NO_SHOW", "EXPIRED"`).
      ⚠ **Le commentaire des lignes 55-56 affirme le contraire du code** : « on boucle sur
      les statuts RÉELS de l'énuméré plutôt que sur une liste écrite ici » — mesuré, la
      liste EST écrite ici, à la main, et ne dérive de rien. C'est **D264** (« la règle
      existait, elle vivait dans un commentaire ») retourné : ici le commentaire décrit une
      garde qui n'existe pas.
      ⚠ **Deux valeurs de cette liste n'existent PAS dans `BookingStatus`** (`COMPLETED`,
      `NO_SHOW` — l'énuméré n'a que PENDING/ACCEPTED/DECLINED/EXPIRED/CONFIRMED/CANCELLED) :
      à vérifier si c'est un autre modèle de statut mélangé par erreur, ou une liste
      délibérément plus large que le domaine réel pour éprouver la robustesse à tout
      littéral inconnu. **Non tranché ici.**
      Non corrigé — hors périmètre du lot `BookingStatus.PENDING`, et chemin de l'argent
      (`payment-intent.ts` décide l'ouverture d'un paiement) : arbitrage écrit avant tout
      code, à la même exigence que lui.
      ⚠ **L'arbitrage de D268 s'y appliquera** : la question n'est pas « tout faire
      dériver » mais « quelle est l'autorité de CE site ». Ici il n'y a pas de témoin
      base à préserver — `payment-intent.spec.ts` est un module pur, sans I/O.

- [x] **[INFRA][P1]** ⛔ **LES 21 HARNAIS DE `neutralisation/` LÈVENT SUR LA CONSOLE
      WINDOWS et n'ont jamais tourné sur le poste de Ko.** Mesuré le 30/08 : au premier
      `✓` imprimé, `UnicodeEncodeError: '✓' … maps to <undefined>` (console cp1252,
      Python 3.13). ⚠ **Le pré-vol avait DÉJÀ tourné et était vert** — la trace Python
      ressemble donc à un défaut de harnais alors que la campagne allait bien, et invite
      à chercher au mauvais endroit.
      ✅ **CORRIGÉ le 30/08/2026 (D268)** — trois lignes propagées aux 21 scripts, ancre
      `import sys` unique dans chacun, compte vérifié avant et marqueur après. **22/22
      pourvus, CRLF pur, tous compilent.** Puis campagnes lancées **en série** (jamais en
      parallèle : elles mutent des sources partagées) : **164 gardes mordues sur
      173 cibles**, 0 muette, 9 `NON MESURÉE` déjà documentées.
      ⚠ **Le compteur du dépôt (« 19 scripts, 165 cibles ») est FAUX** : 22 et 173.
      Écart relevé, non expliqué.

- [ ] **[PRO][P0]** ⛔ **`venue-list.test.tsx` ÉCHOUE PAR INTERMITTENCE, ET CE N'EST PAS
      D273.** Relevé le 02/09/2026 pendant le barème de sortie de `PLAFONDS` : **3 passes
      de la suite pro sur 5** rouges sur ce fichier, message
      `Unable to find role="heading" and name "Salle El Ryad"` — c'est-à-dire une liste
      pas encore arrivée au moment de l'assertion. État machine relevé devant chaque
      passe (D270) : RAM libre 2 247–3 017 Mo, CPU 30–65 %, zéro node avant lancement.
      ⛔ **ATTRIBUÉ PAR CONTRÔLE, PAS SUPPOSÉ — et c'est le point de cette entrée.**
      L'arbre **d'avant D273** a été remonté (`git stash`) et mesuré dans les mêmes
      conditions : `venue-list.test.tsx` y échoue **aussi** (RAM 2 572 Mo, CPU 35 %).
      **Le défaut est donc ANTÉRIEUR à D273 et étranger à lui.** Sans ce contrôle, il se
      serait lu comme une régression de ce lot — et le lot aurait été refait pour rien.
      ⚠ **Famille probable : D269** — une assertion qui interroge par RÔLE et par NOM
      pendant que la donnée est encore en vol. À confronter à la règle désormais écrite
      dans `apps/pro/src/test-setup.ts` (« une attente interroge un nœud déjà tenu »),
      et à l'aide `laisserRetomber()` de `walkin-journey.test.tsx`, qui traite la même
      classe de défaut par une fenêtre `act` au lieu d'une attente.
      ⛔ **NE PAS le traiter en relevant un plafond** : ce fichier n'est pas dans
      `PLAFONDS`, et son échec n'est pas un avertissement — c'est une assertion qui
      tombe. Un plafond n'y peut rien.
      ⚠ **Deux autres fichiers ont été vus rouges une fois chacun** dans la même
      campagne — `account-settings-page.test.tsx` (avec 2 avertissements console) et,
      sous charge produite, une grappe qui touche jusqu'à 12 fichiers. **Ces derniers
      sont des EXPIRATIONS à 5 000 ms sous contention**, pas la même chose : ils
      apparaissent aussi sur l'arbre d'avant le lot, et relèvent de D270.

- [ ] **[PRO][P1]** ⛔ **LA GARDE DES SORTIES CONSOLE TOMBE SOUS CHARGE, ET LE FICHIER
      FAUTIF CHANGE — DEUX SESSIONS, MÊME SYMPTÔME.** Fil produit par la campagne du rang 6
      (03/09/2026) et **non suivi** : il sort du périmètre du lot.
      **Les trois occurrences, avec leurs mesures :**
      1. **02/09 (D272)** — `account-settings-page.test.tsx` classé **SENSIBLE à tort** par
         la sonde horloge : ses seuls échecs étaient `2 avertissement(s) de console`. La
         sonde écarte désormais un rouge dont toutes les causes sont cette garde.
      2. **02/09 (D273)** — pendant le barème de sortie de `PLAFONDS`, **3 passes sur 5**
         rouges : `venue-list.test.tsx` ×3, `account-settings-page.test.tsx` ×1.
      3. **03/09 (rang 6)** — sous **charge pure assertée** (RAM 2 408–3 020 Mo, CPU
         20–68 %, 4 processus de charge comptés devant chaque passe) : **2 rouges sur 15**,
         **tous deux `account-settings-page.test.tsx`**, message identique au caractère
         près — `Error: 2 avertissement(s) de console dans un fichier NON exempté`. Et
         **ZÉRO `venue-list` sur 30 passes**, plancher et charge confondus.
      ⚠ **HYPOTHÈSE, PAS CONCLUSION** : ce ne serait pas un fichier qui porte un défaut,
      mais **la garde console qui tombe sous charge sur le fichier que l'ordonnancement
      désigne** — le fautif variant d'une campagne à l'autre. C'est le motif que D270
      décrit pour la suite pro, vu ici sur un autre mécanisme que l'expiration.
      ⛔ **CE QUI N'EST PAS ÉTABLI** : par quel chemin la charge produit ces
      avertissements. D273 a mesuré que **sous charge, les avertissements sont la
      CONSÉQUENCE de tests interrompus** — donc un rouge de cette famille ne se juge pas
      sur une suite par ailleurs rouge. Ici la suite était **verte par ailleurs** (27/28),
      ce qui n'est pas le même cas et mérite d'être distingué.
      ⚠ **À vérifier AVANT d'ouvrir** : quels composants émettent ces deux avertissements,
      et si le nombre **2** est stable ou s'il flotte comme le compte de `walkin-journey`
      flottait (293 · 294 · 295). Un plafond n'y peut rien — c'est la question de savoir si
      la garde doit se juger différemment sous charge.
      ⛔ *(D340, 04/11/2026 — **R-10 de la note de Ko, annotation additive, forme D302** : **la garde des sorties console n'est PAS retombée sur secteur.** Le REJEU de `pnpm test` du 03/11 au soir (batterie, **NON CERTIFIANT**, R-7) l'a fait échouer deux fois — « 5 avertissement(s) de console dans un fichier NON exempté » dans `account-settings-view.test.tsx`, « 2 avertissement(s)… » dans `walkin-journey.test.tsx` (`docs/preuves/D340/portes/test-rejeu-1.txt`) ; la première passe de ce soir-là n'en portait aucun (`docs/preuves/D340/portes/test.txt`). La passe sur SECTEUR du 04/11 (une seule, règle écrite avant) : `pnpm test` à 0, **2 194 tests passés, 0 `×`, 0 `AssertionError`, 0 avertissement de console** (`docs/preuves/D340/portes/secteur/test.txt` ; `docs/preuves/D340/portes/regle-passe-secteur.md`, § 6 et § 7). ⇒ **BLOQUE** : rien de plus que cette entrée (inchangé) ; **à ordonner par Ko**. ⇒ **COÛT** : inchangé. ⚠ **Nuance mesurée** : la note rapproche cette garde de l'`AssertionError` de `walkin-journey.test.tsx` (« le bouton « sans coordonnées » : expected false to be true », test de D339) ; dans le rejeu ce sont **deux échecs distincts** du même fichier — l'`AssertionError` (un test) et la garde console (un autre test) — plus la garde console dans `account-settings-view.test.tsx` ; aucun n'est retombé sur secteur. **Ce que la batterie y fait n'est pas établi** (D291).)*

- [x] **[CLIENT][P2]** ⚠ **LA SUITE CLIENT ÉMET DES `act(...)`.** Vu le 03/09/2026 dans le
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-9** (`docs/preuves/front-client/FC-9/`, clôture `669cdae`) : les avertissements `act(…)` sont corrigés à la source, plus aucun fichier n'est exempté de la garde des sorties console. Annoté à l'intégration, pas réécrit.)*
      journal d'une passe racine (`pnpm test`), pendant la campagne du rang 6 :
      « When testing, code that causes React state updates should be wrapped into
      act(...) » y apparaît plusieurs fois pendant `@zwadj/client`, sur une suite pourtant
      **verte à 287/287**.
      ⛔ **C'EST TOUT CE QUI A ÉTÉ VU, ET RIEN DE PLUS.** Ni compte exact, ni composant
      émetteur, ni fichier de test : le journal n'a pas été dépouillé, et cette entrée
      n'affirme donc rien sur l'ampleur ni sur la cause. Famille APPARENTE D269/D273
      (`apps/pro`), dans une app que le lot en cours **ne touche pas**.
      ⚠ Point à vérifier AVANT d'ouvrir : `apps/client` a-t-il seulement une garde de
      sorties console équivalente à celle d'`apps/pro` ? Si non, ces avertissements n'ont
      jamais eu de quoi faire rougir quoi que ce soit, et l'entrée change de nature.

- [ ] **[INFRA][P1]** ⛔ **`--tout` NE JOUE PAS LES MESURES D'INTÉGRATION, ET NE LE DIT
      PAS.** Relevé le 07/09/2026 pendant la certification (D275), **non corrigé ici** :
      défaut croisé. `lancer-campagnes.py --tout` rend « **9 non mesurées** » sur
      `neutralize-e3d1-s8` (5) et `neutralize-solid-s6` (4) ; ces cibles portent
      `hors exécution : course / int-reservations / int-visites` et vivent derrière un
      drapeau **`--int`** que le tri n'emploie pas. ⛔ **Mesuré : les neuf MORDENT** —
      s6 **6/6**, e3d1-s8 **8/8**, soit **182 sur 182** au lieu des 173 annoncés.
      ⚠ **Ce sont des gardes du chemin de l'argent et des notifications** (index partiel
      d'intention de paiement, relecture du perdant sur P2002, abonnements
      `visit.booked`) : les laisser figurer comme « non mesurées » les fait lire comme
      structurellement inaccessibles, alors qu'elles sont mesurables **sur ce poste
      depuis le 30/08/2026**. C'est **D262/D268 une troisième fois** — un empêchement du
      bac à sable web recopié après sa disparition, qui couvre exactement ce qu'il
      prétend signaler.
      ⇒ **REMÈDE, deux options, à trancher** : soit `--tout` joue aussi les mesures
      `--int` (coût : ~10 min de plus, PostgreSQL requis), soit il **nomme le drapeau**
      dans son relevé au lieu d'écrire « non mesurées » sans dire par quoi. ⛔ Le
      relevé de référence « 164 mordues sur 173, 9 non mesurées déjà documentées » de
      D268 est à **relire à cette lumière** : il sous-estimait par construction.

- [ ] **[INFRA][P1]** ⛔ **LE RELEVÉ D'ÉTAT MACHINE N'A PAS D'INSTRUMENT DANS LE DÉPÔT.**
      Rapporté le 03/09/2026, **non corrigé ici** : c'est un défaut croisé, et le lot en
      cours parle de `venue-list`. ⚠ **Mesuré, pas supposé** : `LoadPercentage`,
      `FreePhysicalMemory`, `PerfFormattedData` et `Get-Counter` ont **zéro occurrence**
      dans tout le dépôt, `neutralisation/` compris. Depuis D270, **chaque** décision
      d'intermittence s'appuie sur un état machine relevé À LA MAIN, par un outil que
      personne ne peut nommer et que la session suivante ne peut pas reproduire.
      ⛔ **CE QUE ÇA A DÉJÀ COÛTÉ** : le « CPU 6 % » du cadrage D273 est devenu une cible
      inatteignable-par-construction, parce qu'on ne peut ni la reproduire ni la
      convertir — l'instrument retenu après calibration (`Win32_PerfFormattedData_PerfOS_Processor`)
      lit ~17 % là où l'écarté (`Win32_Processor.LoadPercentage`) lit `28, 30, 9, 0` sur
      la même machine à la même seconde.
      ⇒ **REMÈDE** : une sonde `neutralisation/sonde-etat-machine.py`, sur le modèle de
      `sonde-horloge.py` — un **instrument**, invoqué explicitement, pas une campagne
      (elle ne se nommerait donc pas `neutralize-*`, que le tri seul découvre). Elle rend
      RAM libre, compte de node, **inventaire des processus ≥ 100 Mo**, et CPU par
      **médiane de ≥ 5 relevés avec sa dispersion**, jamais un échantillon unique.
      ⛔ **PLUS le TOTAL des processus et leur NOMBRE — corrigé le 07/09/2026 après en
      avoir payé l'absence** (voir la section CERTIFICATION de `ZWADJ_CONTINUITE.md`).
      Cette spec portait exactement le défaut qu'elle devait corriger : un inventaire
      coupé à 100 Mo ne se compare qu'au-dessus de sa coupe, et **seul le total borne ce
      qui n'a pas été listé**. Sans lui, 300 Mo sur 1 500 sont restés inattribuables
      entre deux relevés à quatre jours d'écart. **Cinq quantités, pas trois.**
      ⚠ **Elle porte les trois lignes de reconfiguration UTF-8** (D268), sans quoi elle
      lèvera au premier caractère non-cp1252 sur ce poste.

- [ ] **[PRO][P0]** ⛔ **`act(…)` TARDIF DANS LA COQUILLE — deux fichiers de plus, et la
      porte pro n'est PAS fiable.** ⚠ **Diagnostic ISOLÉ le 30/08 (D268), pas supposé.**
      L'échec n'est **pas** une assertion : c'est la garde des sorties console
      (`apps/pro/src/test-setup.ts:172`) qui lève sur `2 avertissement(s) … dans un
      fichier NON exempté`, les deux `not wrapped in act(...)`, émis par **`BlocksSection`**
      et **`ProVenuesProvider`** — qui mettent à jour leur état APRÈS la fin du corps de
      test.
      ⛔ **C'est EXACTEMENT la cause déjà écrite** dans le commentaire de
      `venue-wizard.test.tsx` (`PLAFONDS`) : « une assertion qui finit avant la dernière
      mise à jour laisse un `act(…)` tomber après le test, tantôt un, tantôt deux ».
      **Fichiers concernés** : `services-section.test.tsx` (8ᵉ, déjà en commentaire dans
      `PLAFONDS`, « DÉCISION EN ATTENTE (Ko) ») et **`slots-section.test.tsx` (9ᵉ, jamais
      relevé)** — ce dernier reproductible **2/2** sous `--no-file-parallelism`.
      ⚠ **Trois hypothèses écartées PAR MESURE**, pour qu'on ne les reprenne pas :
      ce n'est pas un ordre de fichiers, pas un singleton i18n, **pas une pollution
      inter-fichiers** — apparié à chacun de ses pollueurs supposés (`blocks-section`,
      `a3-unexpected-responses`, `App`), `slots-section` **PASSE** ; **seul, il ÉCHOUE**.
      Les deux composants sont montés **transitivement** par le fichier lui-même
      (`EditVenuePage` dans `AppProviders`) — un grep du fichier de test ne le voit pas.
      ⚠ Le fichier fautif CHANGE selon l'ordonnancement (garde par fichier + compte qui
      flotte, D256) : `services-section` en parallèle, `slots-section` en série.
      ⚠ **Piège de diagnostic** : `pnpm test` (racine) et `pnpm --filter @zwadj/pro test`
      ne répartissent pas les fichiers pareil — le premier peut être VERT quand le second
      est ROUGE, sur le même arbre. Ne jamais conclure sur un seul des deux.
      ⚠ **Effet de bord** : le pré-vol de `neutralize-solid-s7.py` lance la suite pro
      entière, donc cette campagne **avorte au hasard**, zéro cible jouée.
      ⛔ **DÉCISION REQUISE (Ko), la même que pour le 8ᵉ fichier** : corriger les tests
      (attendre la décantation avant de rendre la main) ou inscrire des plafonds datés.
      Le dépôt tranche déjà contre la seconde : « le plafond contient le symptôme ; il ne
      soigne pas la cause ». ~~**Bloquant déclaré avant S11-b** : le chemin de l'argent
      ne s'attaque pas avec une porte fiable à 90 %.~~
      ⛔ **BARRÉ LE 08/09/2026 (D277) — LA LEVÉE DATE DU 07/09 ET N'AVAIT PAS TRAVERSÉ
      JUSQU'ICI.** La porte n'est plus « fiable à 90 % » : D275 l'a mesurée verte AU REPOS
      (six portes, e2e, **182 gardes mordues sur 182**), et D276 a ouvert le rang 8 en
      levant la consigne « aucun lot de produit ne s'ouvre avant que la porte soit verte ».
      ⛔ **DEUX AUTORITÉS NE PEUVENT PAS SE CONTREDIRE SUR « LE LOT PEUT-IL S'OUVRIR ».**
      `ZWADJ_CONTINUITE.md` ouvrait S11-b pendant que cette entrée — **ouverte**, donc lue
      comme courante — le déclarait bloqué.
      ⚠ **L'ENTRÉE, ELLE, RESTE OUVERTE, ET CE N'EST PAS UNE CONTRADICTION** : le défaut
      `act(…)` tardif sur ces deux fichiers **n'est pas corrigé**. Il est classé **défaut
      croisé de S11-b** (section « PROCHAIN LOT » de `ZWADJ_CONTINUITE.md`) : rapporté, à
      ne pas corriger dans ce lot-là. Ce qui est barré est le **verrou**, pas le défaut.
      ⚠ **Barré, pas effacé** : supprimée, la phrase se réécrirait de bonne foi plus tard.
      ⚠ **CORRECTIF LIVRÉ le 30/08/2026 (D269), ENTRÉE VOLONTAIREMENT ROUVERTE.**
      Les deux fichiers attendent désormais l'état final rendu, par deux idiomes relevés
      du dépôt. Mesuré 9/9 et 8/8 trois fois chacun, puis 17/17 deux fois ensemble.
      ⚠ Le 8ᵉ fichier (`services-section`) reste **commenté** dans `PLAFONDS` : la ligne
      n'a pas été décommentée, elle est devenue sans objet. Ne pas la réactiver.
      ⛔ **POURQUOI ELLE RESTE OUVERTE** : je l'avais cochée alors que la porte `test`
      était ROUGE (argon2). Un lot ne se certifie pas sous une porte rouge, même quand le
      rouge vient d'ailleurs — la provenance dit qui corrige, pas si la porte est verte.
      ⛔ Et la preuve manquait : j'avais mesuré la stabilité de DEUX FICHIERS, jamais
      celle des SUITES — or c'est la suite entière qui rougissait. Campagne de quinze
      exécutions demandée par Ko ; résultats consignés dans D269.

## Reports du 07/12/2026 — rang 74 CLOS SUR LE CODE, MFA-1 (D372)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D372 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D372/`. **Aucune de ces entrées n'a de rang** (D302).

- [x] ⛔ *(D373, 07/12/2026 : **RÉPONDUE par Ko : (b)** — la claim porte aussi `enrolled_at` (consigne du rang 75, 1 c) ; elle ne BLOQUE plus MFA-2. Annoté, pas réécrit.)* **[SEC][MFA][QUESTION À KO]** **LA-1 — LA VERSION D'UN FACTEUR RENAÎT À 1 APRÈS UNE REMISE À ZÉRO SUIVIE D'UNE RÉINSCRIPTION** (R-5 disait « suppression du facteur, version incrémentée » ; le cadrage § 3 place la version sur la ligne du facteur : une ligne supprimée n'a plus de version, la réinscription la fait renaître à `DEFAULT 1`). Conséquence quand MFA-2 posera la claim de version : un jeton d'accès émis AVANT une remise à zéro redevient valable dès la réinscription, pour le reste de ses quinze minutes (MD-13 rouvert dans ce cas). Options écrites (`docs/preuves/D372/lecture-adverse/lecture-adverse.md`, LA-1) : (a) une séquence pour la valeur par défaut de `version` (un objet SQL de plus : DR8, Ko) ; (b) la claim porte aussi `enrolled_at` (déjà au § 3) ; (c) la remise à zéro garde la ligne, rendue inutilisable, au lieu de la supprimer. ⇒ **BLOQUE** : MFA-2. ⇒ **COÛT** : (a) une migration ; (b) rien en base, la claim et sa lecture dans MFA-2 ; (c) le script et ses tests, une ligne gardée par compte.
- [ ] **[SEC][MFA]** **UNE VÉRIFICATION INTERROMPUE ENTRE LA DIXIÈME RÉSERVATION ET SON ÉCHEC LAISSE LE COMPTEUR À 10 SANS VERROU** (LA-2 : la réservation refuse au plafond, aucune ligne `mfa.lock` n'est écrite ; `admin:mfa-reset` rouvre). ⇒ **BLOQUE** : rien (aucune route avant MFA-2). ⇒ **COÛT** : code d'identité (`mfa-attempts.ts`, l'adaptateur), méthode RENFORCÉE, aucune migration ; à trancher avec MFA-2 (la route est le seul lieu où une requête s'interrompt).
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **LA ROTATION DE `MFA_ENCRYPTION_KEY` N'EST PAS CODÉE** (les secrets scellés portent `key_version`, mais aucun code ne déchiffre avec une ancienne clé ni ne rescelle) : la changer rend illisibles tous les facteurs. ⇒ **BLOQUE** : rien avant la production ; une clé compromise en production exigerait une remise à zéro de tous les administrateurs. ⇒ **COÛT** : code (le coffre et un script, patron de `staff:rotate-pins`), une seconde variable d'environnement le temps de la rotation, aucune migration (`key_version` existe).
- [ ] **[SEC][MFA]** **LE COÛT D'UN HMAC ET D'UNE TRANSACTION PAR VÉRIFICATION N'EST PAS MESURÉ** (M-2 de la règle des portes : aucune route en MFA-1). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure, avec MFA-2 (la première route qui vérifie).
- [ ] **[INFRA][À ORDONNER PAR KO]** **`verser.py` NE MASQUE PAS LES CODES DE LA MFA** (codes de secours et d'inscription, codes TOTP, clés base64 de 32 octets) : les journaux de campagne de ce lot les citaient (codes de la base jetable, vecteurs de la RFC 6238) ; `docs/preuves/D372/outils/chercher-codes.py` et `masquer-codes.py` les ont trouvés et masqués AVANT `verser.py` — ce sont des PIÈCES (D291), copiées par lot. ⇒ **BLOQUE** : rien ; MFA-2 à MFA-5 produiront les mêmes journaux. ⇒ **COÛT** : code d'un instrument (le lot COMPTE, D283), ou une copie des deux pièces à chaque lot de la MFA ; calibration sur ses deux bras (le chercheur a été corrigé deux fois avant d'être cru, section D372, écart 6).

## Reports du 12/12/2026 — rang 86 CLOS SUR LE CODE, un devis daté avant aujourd'hui (heure d'Alger) est refusé (D384)

Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. Détail : section D384 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D384/`. **Compteur POUR MÉMOIRE : SOIXANTE-QUATRE.**

- [ ] **[API][DÉFAUT CROISÉ][À ORDONNER PAR KO]** **QUATRE FORMULES DE « AUJOURD'HUI À ALGER » COEXISTENT, ET LE LOT D384 N'EN A PAS ÉCRIT UNE CINQUIÈME** : `civilTodayAt` (`apps/api/src/venues/availability-time.ts`, celle que D384 emploie), `algiersToday` (`apps/api/src/documents/quote-document.service.ts`), `algiersYear` (`apps/api/src/venues/quote-reference.ts`, l'année seule) et le module de date d'Alger de l'app Pro. Mesure : `docs/preuves/D384/mesure-avant/fonctions-aujourdhui-alger.md`. Deux formules concurrentes du même calcul finissent par diverger, en silence (« un seul endroit par formule »). ⇒ **BLOQUE** : rien aujourd'hui (chacune est juste à l'heure de la mesure). ⇒ **COÛT** : code (il COMPTE), `apps/api` et `apps/pro` ; chaque appelant doit être confronté à l'autorité unique ; le PDF écrit « émis le » (chemin de l'argent par « ce que le lot touche » : il imprime une date, pas un montant) ; aucune migration.
- [ ] **[TEST][À ORDONNER PAR KO]** **UNE INTERMITTENCE HORS LOT DANS `test:int` : `admin-mfa-stepup.int-spec.ts` (S5-3, le rejeu d'un pas TOTP)** — rouge à la première passe d'intégration du rang 86, vert seul (24 sur 24) et vert à la passe entière suivante (75 fichiers, 1 228 tests). Le pas TOTP ne se sert qu'une fois (D372) : un test qui dépend du pas de 30 s du moment dépend de l'horloge. Cause NON établie par ce lot ; le fichier n'est pas touché par D384. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code de test (compte), mesure sous charge d'abord (D378 : le taux se relève en centaines de passes, pas en dix) ; aucun fichier de production.
- [ ] **[I18N][À ORDONNER PAR KO]** **LE TEXTE ARABE `quote.errors.eventDatePast` N'EST RELU PAR PERSONNE** (consigne R-4 : limite écrite). ⇒ **BLOQUE** : rien tant que l'arabe n'est pas annoncé aux pros ; la relecture d'un arabophone est un geste, pas du code. ⇒ **COÛT** : aucun code ; une relecture et, au besoin, une ligne de `packages/i18n/messages/ar.json`.
- [ ] **[OUTILLAGE][À ORDONNER PAR KO]** **LE TRI DES CAMPAGNES NE DIT PAS LESQUELLES DEMANDENT `--int`** : la passe `lancer-campagnes.py --plage 8f750ce^..HEAD` a rendu `neutralize-r86.py` en sortie 1 (12 mesures d'intégration « NON JOUÉE ») et `neutralize-s11b.py` en sortie 3 (4 cibles non mesurées), sans rien dire de la cause dans le tableau final : il a fallu lire les deux journaux. Rejouées avec `--int`, `r86` mord 23 gardes sur 23 et `s11b` 13 sur 13. ⇒ **BLOQUE** : rien (le tri se lit et la cause est écrite). ⇒ **COÛT** : code d'outillage (compte), `neutralisation/lancer-campagnes.py` et sa calibration ; la sortie du tableau gagnerait une colonne « à rejouer avec --int ».
- [ ] **[TEST][À ORDONNER PAR KO]** **DES DATES ÉCRITES À LA MAIN RESTENT DANS D'AUTRES TESTS** : la liste comptée de R-1 (4) (`docs/preuves/D384/mesure-avant/tests-dependants-de-l-horloge.md`) a été traitée pour les fichiers qui créent ou révisent un devis ; la table d'expiration des dates du backlog (relevé du rang 6) garde ses autres lignes. ⇒ **BLOQUE** : le jour d'expiration de chaque date, le premier : **2027-01-01** pour `visits-section.test.tsx` et les `.spec.ts` listés. ⇒ **COÛT** : code de test (compte), un fichier à la fois ; figer l'horloge plutôt que décaler les dates.

⛔ **Annotation de la table d'expiration des dates (relevé du rang 6, plus bas dans ce fichier — pas réécrite)** *(D384, 12/12/2026)* : `apps/api/src/venues/quotes.service.spec.ts` (2027-01-01) fige maintenant l'horloge ; `apps/api/test/int/quotes.int-spec.ts` (2027-09-18), `quote-numbering.int-spec.ts`, `quote-document.int-spec.ts` et `quote-promote-actor.int-spec.ts` dérivent leur date de l'horloge (`Date.now()` plus 120 jours, plus une heure d'avance pour le jour d'Alger) : ces lignes de la table ne tombent plus au jour dit.

## Reports du 11/12/2026 — rang 85 CLOS SUR LE CODE, le tri des campagnes voit aussi ce que lisent les mesures (D383)

Détail : section D383 et bloc « ÉTAT À LA CLÔTURE DU RANG 85 (D383) » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D383/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée.

- [ ] **[OUTIL][À ORDONNER PAR KO]** **LE TRI NE SUIT PAS UN PARCOURS DE DOSSIER FAIT À L'EXÉCUTION** (D383) — une mesure qui PARCOURT un dossier (`readdirSync` dans `admin-routes-source-guard.spec.ts`, `intl-locale-guard.test.ts`) ne cite pas les fichiers qu'elle lit : `r72` n'est retrouvée que parce que sa mesure NOMME ses contrôleurs (`account/account-admin.controller.ts`). **Un contrôleur NEUF dans `apps/api/src`, ou un fichier neuf dans un arbre parcouru, ne désigne aucune campagne par l'outil** ; la porte `test` le voit, où la garde tourne. ⇒ **BLOQUE** : rien (écrit comme limite, R-2 du rang 85). ⇒ **COÛT** : code d'outil (compte, D283), `neutralisation/lancer-campagnes.py` et sa calibration ; piste NON mesurée : lire le dossier que la garde parcourt ; **à ordonner par Ko**.
- [ ] **[OUTIL][À ORDONNER PAR KO]** **DEUX CAMPAGNES N'ONT AUCUNE MESURE VUE PAR LE TRI** (D383) — `budgets` et `r75` : aucune chaîne qui désigne un fichier de test ou une spec ; le second niveau ne les désigne jamais, seul leur propre script le fait. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure (que lisent-elles, et par quel chemin) puis, au plus, du code d'outil ; **à ordonner par Ko**.
- [ ] **[OUTIL][À ORDONNER PAR KO]** **LES IMPORTS SANS EXTENSION D'UNE MESURE NE SONT PAS LUS** (D383) — le second niveau ne lit que les chaînes qui portent une extension (`.ts`, `.tsx`, `.css`, `.json`, `.sql`, `.mjs`, `.py`) : un `import x from "./y"` ne désigne pas `y`. Mesuré : les cinq plages n'en ont pas besoin. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code d'outil, avec un risque de bruit à mesurer avant (chaque test importe ses aides) ; **à ordonner par Ko**.

## Reports du 11/12/2026 — rang 84 CLOS SUR LE CODE, le tri des campagnes voit un lot commité (D382)

Détail : section D382 et bloc « ÉTAT À LA CLÔTURE DU RANG 84 (D382) » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D382/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée.

- [x] ⛔ *(D383, 11/12/2026 : **TRAITÉ** — rang 85 : `fc6` n'était PAS un manque (aucune de ses mesures ne lit `account-settings-view.test.tsx`, sa garde exclut les tests ; l'attendu du rang 80 est « `r32` seul ») ; `r72` est RETROUVÉE par la lecture des fichiers que citent les MESURES d'une campagne (`neutralisation/lancer-campagnes.py`, un niveau, par suffixe) : 15 sur 15 sur les cinq plages, 4 campagnes en plus (`r44`, `r56`, `r59`, `r71`, par `env.ts`) ; **la question à Ko est RÉPONDUE : aucune des quatre règles de voisinage** ; « BLOQUE : rien » et « 14 des 16 » ci-dessous sont PÉRIMÉS. Annoté, pas réécrit.)* **[OUTIL]** **LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN** (D382) — mesuré sur les cinq plages des rangs 79 à 83 : l'outil corrigé retrouve 14 des 16 désignations faites à la main ; **manquent `r72` (rang 79)**, dont la garde de source PARCOURT les contrôleurs d'`apps/api/src` (le lot en avait modifié un qu'elle ne cite pas), **et `fc6` (rang 80)**, qui cite `account-settings-view.tsx` quand le lot modifiait son test voisin `account-settings-view.test.tsx`. Aucune chaîne citée ne les désigne. Deux règles de voisinage ont été MESURÉES et ne sont PAS adoptées (`docs/preuves/D382/mesure-apres/voisinage.txt`) : « même dossier » retrouve les deux mais retient en plus 49, 1, 27, 4 et 28 campagnes sur les cinq plages ; « test frère » (`X.test.tsx` ↔ `X.tsx`) retrouve `fc6` mais PAS `r72`, et ajoute `fc6`, `r63` et `r64` au rang 82. ⇒ **BLOQUE** : rien (la désignation se complète à la main, et le dit) ; une session qui ne le sait pas rate ces deux familles sans que rien ne le signale. ⇒ **COÛT** : code d'outil (compte, D283), `neutralisation/lancer-campagnes.py` et sa calibration ; piste NON mesurée : une liste `VOISINS` déclarée par chaque campagne concernée (elle touche des `neutralize-*.py`) ; **à ordonner par Ko** (quelle règle, ou aucune).
- [ ] **[OUTIL][À ORDONNER PAR KO]** **LE RAPPROCHEMENT PAR SUFFIXE N'EST MESURÉ QUE SUR CINQ PLAGES (0 CAMPAGNE DE TROP)** (D382) — une chaîne citée qui contient un « / » désigne TOUS les fichiers suivis qui se terminent par ce chemin : si deux applications portent le même suffixe, les deux sont retenues (une passe de trop, jamais une de moins). Aucun cas sur les cinq plages ; non mesuré sur les autres. Un chemin construit à l'exécution (f-string, `os.path.join`) reste invisible, et `pnpm-workspace.yaml` (citée par les 92 campagnes comme garde du dossier courant) n'est volontairement PAS retenue. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure (rejouer `docs/preuves/D382/outils/mesure-apres.py` sur d'autres plages), documentaire ou code de test ; **à ordonner par Ko**.

## Reports du 10/12/2026 — rang 83 CLOS SUR LE CODE, la garde de D343 pour `postJson` (D381)

Détail : section D381 et bloc « ÉTAT À LA CLÔTURE DU RANG 83 (D381) » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D381/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : SOIXANTE ET UN, POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko ; aucune certification). Aucune de ces entrées n'est un rang.

- [ ] **[E2E][À ORDONNER PAR KO]** **LA CAUSE DU 4ᵉ APPEL DE `createVerifiedAccount` QUI NE REPREND PAS UNE CONNEXION MORTE N'EST PAS ÉTABLIE** (D381) — sur le vrai harnais, sous `connection: keep-alive`, trois `apiCall` laissent 2 sockets et le 4ᵉ appel rend `ECONNRESET` (×2) ; trois `createVerifiedAccount` successifs (1 socket) ou simultanés (3 sockets) laissent des sockets et **le 4ᵉ appel réussit** (×2 chacun) ; la matrice sur le `fetch` brut (POST, écart 0 : `ECONNRESET`) ne s'accorde pas avec le fixture réel ; les différences restantes (le travail PostgreSQL du fixture, le corps de réponse jamais lu, la simultanéité) ne sont pas séparées. ⇒ **BLOQUE** : rien (la garde livrée ne s'appuie sur aucune cause). ⇒ **COÛT** : code de test ou pièce de mesure (compte si du code), une ou deux sessions de mesure sur le vrai harnais (pièces `docs/preuves/D381/mesure-avant/reel/`), aucune migration, aucune ligne de production.
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — rang 84 : `neutralisation/lancer-campagnes.py` désigne un lot COMMITÉ (`--plage <début>..<fin>`), retient les `.py`, rapproche par suffixe les chemins relatifs à une application ou à `e2e/` et compte le script de la campagne elle-même ; mesuré sur les cinq plages des rangs 79 à 83 : 14 désignations à la main sur 16 retrouvées, 0 en plus (`docs/preuves/D382/mesure-apres/`). ⚠ **Deux manquent encore** (`r72`, `fc6`, des campagnes choisies pour un fichier voisin) : voir l'entrée « LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN » du 11/12/2026. ⛔ *(D383, 11/12/2026 : **PÉRIMÉ** — `r72` est retrouvée et `fc6` n'était pas un manque : voir l'entrée close.)* Annoté, pas réécrit.)* **[E2E][À ORDONNER PAR KO]** **`neutralisation/lancer-campagnes.py` NE DÉSIGNE PAS LES CAMPAGNES D'UN LOT COMMITÉ NI CELLES QUE NOMME UN FICHIER `.py`** (D381, qui prolonge S-448 et S-501) — il croise `git diff --name-only HEAD` (0 fichier quand tout est commité) avec les fichiers que lit chaque campagne ; `neutralize-r45.py` rend « AUCUN fichier détecté — cette campagne ne sera JAMAIS sélectionnée automatiquement ». D381 a désigné la campagne touchée à la main (ses propres fonctions sur la plage du lot). ⇒ **BLOQUE** : rien (une désignation fausse se rattrape par la règle des portes). ⇒ **COÛT** : code de test (compte) — `neutralisation/lancer-campagnes.py` ; une plage `A..B` en argument ; aucune migration.
- [ ] ⛔ *(D382, 11/12/2026 : **ANNOTÉ, PAS FERMÉ** — R-4 du rang 84 : `AGENTS.md` et `CLAUDE.md` portent une annotation (« sur le poste de Ko, `python` ; `python3` y est l'alias du Store »), les commandes ne sont pas réécrites ; l'entrée reste ouverte pour la décision de les réécrire. Annoté, pas réécrit.)* **[DOC][À ORDONNER PAR KO]** **LES FICHIERS D'AUTORITÉ ÉCRIVENT `python3` ET CETTE COMMANDE NE FAIT RIEN SUR CE POSTE** (D381) — `python3` résout vers le raccourci du Store (« Python was not found », EXIT 49, aucune campagne lancée) ; `python` (3.15.2) fonctionne. `CLAUDE.md` et `AGENTS.md` donnent `python3 neutralisation/neutralize-<lot>.py`. ⇒ **BLOQUE** : rien, mais une session qui copie la commande lit un échec qui ressemble à un défaut de harnais. ⇒ **COÛT** : documentaire (ne compte pas), `CLAUDE.md` et `AGENTS.md` (un mot) — décision de Ko : les deux fichiers sont des autorités.
- [ ] **[TEST][À ORDONNER PAR KO]** **`loginContext` (`context.request`, le client HTTP de Playwright) N'EST TOUJOURS PAS MESURÉ POUR D265** (D343, rappelé) — la garde de D265 ne couvre que les deux fonctions qui appellent le `fetch` global. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code de test (compte), une mesure sur le client de Playwright.
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — le texte de S-529 et de S-530, tel que la session D380 l'avait rapporté à Ko le 10/12/2026, est versé en annotation de la section D380 de `ZWADJ_CONTINUITE.md` (§ 11) ; c'était un défaut D276 du lot D380, et la règle de forme qui l'empêche est écrite dans `AGENTS.md` et `CLAUDE.md`. Annoté, pas réécrit.)* **[DOC][À ORDONNER PAR KO]** **LE TEXTE DE S-530 N'EST ÉCRIT NULLE PART DANS LE DÉPÔT** (D381) — la consigne du rang 83 ratifie « S-517 à S-530 (D380) » ; la section D380 définit S-517 à S-528, et S-529 est décrite par la consigne elle-même. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire (ne compte pas) ; réponse de Ko ou du relecteur.

## Reports du 10/12/2026 — rang 82 CLOS SUR LE CODE, la famille « `DeletionSection` pas attendue » (D380)

- [ ] **[TEST][À ORDONNER PAR KO]** **39 FICHIERS DE TEST MONTENT `AppProviders` SANS QU'ON SACHE S'ILS ATTENDENT LA FIN DES CHARGEMENTS** (D380, S-524) — le relevé R-1 les nomme (`docs/preuves/D380/releve/fichiers.txt`, colonne « non ») et ne les a **pas lus un à un** ; aucun n'a rougi pendant la mesure (300 passes) ni dans les entrées du backlog de cette famille. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : un relevé documentaire d'abord ; du code de test (compte) seulement pour un fichier qui rougit.
- [ ] **[TEST][À ORDONNER PAR KO]** **`apps/pro/src/staff/staff-team-section.test.tsx` MONTE LA PAGE COMPTE SANS ATTENDRE LA FIN DE `DeletionSection`** (D380, S-524) — un test (« dans la page Compte, l'ancre vise bien la section e-mail ») ; il n'a pas rougi dans les entrées lues. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code de test (un fichier, compte, D283), la même attente que le fichier de la page.
- [ ] **[TEST][À ORDONNER PAR KO]** **L'ATTENTE DE FIN DE CHARGEMENT N'EST PAS DÉMONTRÉE NÉCESSAIRE** (D380, S-522) — la mutation qui la retire seule rend 0 rouge sur 100, et un serveur lent n'en rend aucun : aucun témoin déterministe n'existe (D378 le disait déjà). Le seul rouge isolé en fréquence est la mutation d'ensemble (100 sur 100, par `AuthProvider`). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : un témoin qui fait tomber la mise à jour dans l'écart de quelques tours de microtâches entre la fin du test et son démontage (du code de test, compte) ; une mesure de plusieurs centaines de passes pour distinguer l'attente du seul titre de l'attente complète.
- [ ] **[TEST]** **LA PORTE `test` COMPLÈTE N'A ÉTÉ REMESURÉE QU'UNE FOIS APRÈS LA CORRECTION** (D380) — verte à la première passe ; la fréquence de la porte entière (D348 : 1 sur 5 sur une passe) n'est pas remesurée. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure (cinq passes de `pnpm test`, secteur), aucune ligne de code.
- [ ] **[TEST]** **LA GARDE CONSOLE DU PRO LÈVE UNE `Error`, CELLE DU CLIENT UNE `AssertionError`** (D380) — la consigne du rang 82 attendait « `AssertionError` » : le lecteur de D304/D316 ne reconnaît pas la forme du Pro comme une morsure. ⇒ **BLOQUE** : toute campagne qui voudrait lire la garde console du Pro en `AssertionError`. ⇒ **COÛT** : `apps/pro/src/test-setup.ts` (code de test, compte) ; interdit dans ce lot (R-6).

## Reports du 10/12/2026 — rang 81 CLOS SUR LE CODE, la spec `r62` ne rougit plus sur un nombre de la page (D379)

- [ ] **[TEST][À ORDONNER PAR KO]** **LA FAMILLE « `DeletionSection` PAS ATTENDUE » : DEUX APPLICATIONS, TROIS OCCURRENCES** (D379) — la porte `test` a rougi à D377 (`apps/client`, `account-settings-view.test.tsx`, corrigé à D378, fiabilité « plausible, pas prouvée »), puis à D379 sur le JUMEAU de l'application Pro, **`apps/pro/src/account/account-settings-page.test.tsx`** (« ⚠ des lettres, un dixième chiffre, un premier chiffre refusé… », « An update to `DeletionSection` inside a test was not wrapped in act(...) », 1 test sur 1 597, hors lot, verte au rejeu unique : `docs/preuves/D379/portes/lecture-test-rouge.md`). Le fichier Pro était nommé « hors lot » par la consigne du rang 80 (R-5). ⇒ **BLOQUE** : rien seul ; **chaque occurrence coûte un rejeu et une lecture à un lot qui n'y est pour rien**. ⇒ **COÛT** : un RELEVÉ d'abord (quels fichiers des deux applications montent `DeletionSection` sans l'attendre — la question de D378 devient celle-ci), puis du code de test (compte) ; aucun témoin déterministe n'est connu ; ne mord que sous charge ou par hasard (~2 % mesuré côté client). ⛔ *(D380, 10/12/2026 : **TRAITÉE par le rang 82** — ordonnée par Ko, relevée, mesurée (Pro 4 rouges sur 100, client 1 sur 200) et corrigée dans les DEUX fichiers par une attente placée AVANT le corps du test ; après : Pro 0 sur 100, client 0 sur 200. **Restent ouverts** : 39 autres fichiers qui montent `AppProviders` (non lus un à un) et `staff-team-section.test.tsx` (monte la page sans attendre) — voir « Reports du 10/12/2026 — rang 82 ». `docs/preuves/D380/`. Annoté, pas réécrit.)*
- [ ] **[TEST][À ORDONNER PAR KO]** **LA SPEC `r62` NE REGARDE NI L'HISTORIQUE NI UN STOCKAGE, QUE D360 NOMME** (D379) — « le PIN n'est ni dans le DOM rendu après l'envoi, ni dans l'adresse, ni dans l'historique, ni dans un stockage » : l'e2e garde le DOM et l'adresse ; l'historique et les stockages ne sont gardés que par la garde de SOURCE du Pro (aucun code ne les écrit). **MESURÉ** : `localStorage` et `sessionStorage` ne portent aucun PIN tirable à l'écran de `:168` (0 sur 9 790) ; l'historique n'est pas lisible par le navigateur (seulement sa longueur). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code de test (un périmètre de plus dans `capturePage`, compte, e2e exigée, une cible de neutralisation) ; aucune migration.
- [ ] **[TEST][À ORDONNER PAR KO]** **LES QUATRE MUTATIONS DE R-3 ET LE PIN FORCÉ SONT DES OUTILS VERSÉS, PAS DES CIBLES DE `neutralize-r62.py`** (D379, S-511) — la garde du nouveau test se rejoue à la main (`docs/preuves/D379/outils/neutraliser-r3.py`, `forcer-pin.py`) ; la campagne (69 sur 69) ne la mesure pas. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code d'un harnais (compte, D283), quatre cibles de substitution sur `staff-secret-screen.tsx` ; la campagne `r62` à rejouer EN ENTIER ; e2e exigée.
- [ ] **[TEST]** **`pin-fuite.ts` A ÉTÉ MESURÉ POUR UN ÉCRAN** (D379) — l'écran de `:168` n'affiche aucun nombre de quatre chiffres ; un écran qui en afficherait un (une date, un prix) ferait rougir la recherche dans le texte pour ce PIN. ⇒ **BLOQUE** : tout lot qui réutiliserait `endroitsOuLePinFuit` sur un autre écran. ⇒ **COÛT** : refaire `outils/sonde-r62-apres.e2e.ts` et `mesure-apres.ts` sur le nouvel écran (une mesure, aucun code de produit).

## Reports du 09/12/2026 — rang 80 CLOS SUR LE CODE, la garde des sorties console d'`apps/client` (D378)

- [ ] **[TEST][À ORDONNER PAR KO]** **LA FIABILITÉ DE `account-settings-view.test.tsx` EST PLAUSIBLE, PAS DÉMONTRÉE** (D378) — le fichier attend les trois chargements de sa page ; le taux d'échec de l'original est de l'ordre de 2 % : vingt passes vertes arrivent deux fois sur trois sans correctif. ⇒ **BLOQUE** : rien ; **si la porte `test` rougit de nouveau sur ce fichier (avertissements `act` de `BookingsSection`, `VisitBookingsSection` ou `DeletionSection`), le lot n'a pas tenu : rouvrir, ne pas rejouer en silence.** ⇒ **COÛT** : code de test d'`apps/client` (compte) si rouvert ; aucun témoin déterministe n'a été trouvé (un double à N tours de microtâches ne reproduit rien : `docs/preuves/D378/neutralisation/mordre-sortie.txt`). Pièces : `docs/preuves/D378/mesures/`. ⛔ *(D380, 10/12/2026 : **le chiffre mesuré est 1 rouge sur 200** — la correction de D378 (un `afterEach`) n'avait PAS tenu : le fichier est rouvert et corrigé au rang 82 par une attente avant le corps du test ; après : 0 sur 200, ce qui n'est pas probant (probabilité 0,37 sans correction). `docs/preuves/D380/mesure-avant/`, `mesure-apres/`. Annoté, pas réécrit.)*
- [ ] **[TEST][À ORDONNER PAR KO]** **LES AUTRES FICHIERS D'`apps/client` QUI MONTENT PLUSIEURS CHARGEMENTS SANS LES ATTENDRE NE SONT PAS RELEVÉS** (D378) — le relevé n'a porté que sur ce fichier. ⇒ **BLOQUE** : rien seul. ⇒ **COÛT** : un relevé d'abord (aucun correctif avant), code de test d'`apps/client` (compte) ; ne mord que sous charge, à ~2 %.
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — rang 84 : `neutralisation/lancer-campagnes.py` désigne un lot COMMITÉ (`--plage <début>..<fin>`), retient les `.py`, rapproche par suffixe les chemins relatifs à une application ou à `e2e/` et compte le script de la campagne elle-même ; mesuré sur les cinq plages des rangs 79 à 83 : 14 désignations à la main sur 16 retrouvées, 0 en plus (`docs/preuves/D382/mesure-apres/`). ⚠ **Deux manquent encore** (`r72`, `fc6`, des campagnes choisies pour un fichier voisin) : voir l'entrée « LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN » du 11/12/2026. ⛔ *(D383, 11/12/2026 : **PÉRIMÉ** — `r72` est retrouvée et `fc6` n'était pas un manque : voir l'entrée close.)* Annoté, pas réécrit.)* **[INFRA][À ORDONNER PAR KO]** **`lancer-campagnes.py` NE DÉSIGNE AUCUNE CAMPAGNE POUR UN TEST QUI N'EST CITÉ QUE PAR UNE CHAÎNE `_vitest("@zwadj/client", "src/…")`** (D378) — mesuré : le test modifié du rang 80 est joué par `neutralize-r32.py`, la désignation rend 0 campagne ; la règle de `CLAUDE.md` (« les campagnes que le lot TOUCHE ») est tenue par un geste à la main. Même famille que l'entrée de D374 (« `lancer-touchees.py` ne désigne pas les campagnes qui mesurent par un test modifié »). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code (outillage de `neutralisation/`, compte, D283) ; aucune migration.
- [x] **[TEST][À ORDONNER PAR KO]** **`r62` E-1 : UN PIN TIRÉ AU HASARD QUI S'ÉCRIT COMME UN NOMBRE DE LA PAGE FAIT ROUGIR LA SPEC (SECONDE OCCURRENCE)** (D378) — le test lit `expect(html).not.toContain(<PIN>)` sur la page entière ; avec le PIN « 0600 », la page contient `unicode-range: U+0600-06FF` (lu dans `docs/preuves/D378/portes/test-e2e-2.txt`). Première occurrence : « 5273 », le port (D363). ⇒ **BLOQUE** : rien seul ; coûte une passe e2e rejouée de temps en temps. ⇒ **COÛT** : code de test (une spec e2e, compte, e2e exigée) ; aucune migration ; fréquence : 2 occurrences connues, jamais mesurée. ⛔ *(D379, 10/12/2026 : **FAIT** — rang 81 : la spec cherche le PIN neuf là où il pourrait fuir (`e2e/fixtures/pin-fuite.ts`), jamais dans les `<style>` ni le port ; **MESURÉ** 57 PIN sur 9 790 avant (≈ 0,58 % par passe), 0 après ; `docs/preuves/D379/`. Annoté, pas réécrit.)*

## Reports du 09/12/2026 — rang 79 CLOS SUR LE CODE, MFA-5, le code de la MFA avant l'approbation irréversible (D377)

- [ ] ⛔ *(D378, 09/12/2026 : **TRAITÉE par le rang 80** — mesurée (reproduite sous charge, 1 passe sur 20) et corrigée dans le test ; **fiabilité plausible, non démontrée** : l'entrée reste OUVERTE tant que la porte n'a pas tenu ; voir « Reports du 09/12/2026 — rang 80 ». Annoté, pas réécrit.)* **[TEST][À ORDONNER PAR KO]** **LE PLAFOND DE CONSOLE D'`apps/client` A ROUGI UNE FOIS À LA PASSE DES PORTES, HORS DU LOT** (D377) — `account-settings-view.test.tsx > profil CLIENT — le téléphone (facultatif) est le champ partagé : mobile seulement > ⚠ un premier chiffre refusé reste SEUL avec son message — un fixe ne se tape pas` : « 5 avertissement(s) de console dans un fichier NON exempté » (`An update to BookingsSection / VisitBookingsSection inside a test was not wrapped in act(...)`), 5 contre 0. **Rejeu unique de la porte entière : code 0.** Le lot n'a touché aucune ligne d'`apps/client`. Le cas de D273 (« le compte d'avertissements `act` FLOTTE »). ⇒ **BLOQUE** : rien seul ; **mais la règle « aucun lot ne part sous une porte rouge » (D270) l'a fait passer par un rejeu**. ⇒ **COÛT** : code de test d'`apps/client` (compte) ; la mesure de l'intermittence sur plusieurs passes, sur secteur ; aucune migration. Pièce : `docs/preuves/D377/portes/test.txt` (la passe) et `test-rejeu-1.txt`.
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **UN CODE EST CONSOMMÉ SUR UNE DEMANDE DE SUPPRESSION DÉJÀ DÉCIDÉE** (D377, S-494) — la vérification précède la transaction (R-2) et donc le jugement du statut : deux administrateurs qui approuvent la même demande, le second reçoit le 400 de D350 ET a brûlé un code (un pas TOTP, ou un code de secours). Mesuré (S5-8, S5-9). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code d'identité, méthode RENFORCÉE (relire le statut avant la vérification rouvre « la même requête » de R-2) ; à ordonner par Ko.
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **DES CODES FAUX, PRÉSENTÉS AVEC UNE SESSION VOLÉE, PEUVENT METTRE EN PAUSE LE FACTEUR DU VRAI ADMINISTRATEUR** (D377) — c'est la conséquence de « le même vérificateur, le même compteur » (cinq échecs : pause de 15 minutes ; dix : verrou) ; un code ABSENT, lui, n'en compte aucun (S-493). La protection est la limite de débit, pas l'impossibilité. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : un compteur propre à l'approbation (une colonne : DR8, migration) — **à ordonner par Ko**.
- [ ] **[SEC][ADMIN][À ORDONNER PAR KO]** **LA FENÊTRE « RÉTROGRADÉ ENTRE LA VÉRIFICATION DU CODE ET L'APPROBATION » EST MESURÉE OUVERTE** (D377, S5-10) — « statut 200 ; demande APPROVED ; compte ANONYMIZED ; lignes d'approbation 1 ». Ko avait répondu « NON, pas de lot » (D370) ; MFA-5 ne la ferme ni ne l'élargit. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : relire le rôle sous le verrou de la transaction d'approbation ; code d'identité, méthode RENFORCÉE ; **à ordonner par Ko** (rouvre la question de D370).
- [ ] **[PRO][MFA][À ORDONNER PAR KO]** **LA BOÎTE D'APPROBATION N'A JAMAIS ÉTÉ VUE PAR UN HUMAIN, NI ESSAYÉE AU LECTEUR D'ÉCRAN** (D377) — l'e2e la joue dans un navigateur (sans code, un code faux, un bon code) ; les textes français ne sont relus par personne (S-421) ; le focus après l'apparition du champ n'est pas mesuré. ⇒ **BLOQUE** : rien avant le lancement ; les gestes de `docs/preuves/D377/scenarios-ko.md`. ⇒ **COÛT** : un geste de Ko ou un test navigateur ; aucune migration.
- [ ] **[MÉTHODE][À ORDONNER PAR KO]** **UN TEST DE LOT D'AVANT RÉÉCRIT PAR UN LOT EST UNE CIBLE DE CAMPAGNE D'AVANT : REJOUER LA CAMPAGNE AVANT DE COMMITER** (D377) — j'ai réécrit le test de D376 qui mesurait trois cibles de `neutralize-r78.py` (V-3, V-5, V-6) : elles sont devenues MUETTES, et c'est la campagne, rejouée trois fois, qui l'a dit — pas la relecture. ⇒ **BLOQUE** : rien ; ⇒ **COÛT** : documentaire (une ligne dans la liste des exigences des harnais) ; `lancer-touchees.py` désigne bien `r78` ici (7 fichiers en commun), la faute était de ne pas la rejouer entre deux retouches. **À ordonner par Ko.**
- [x] **[E2E][À ORDONNER PAR KO]** ⛔ *(D377 : l'entrée `r45` du rang 78 reste OUVERTE, inchangée : le lot n'y a pas touché ; la consigne la place « APRÈS MFA-5 », petit lot de test, candidat du rang 80.)* ⛔ *(D381 : l'entrée `r45` est FERMÉE — rang 83. Annoté, pas réécrit.)*

## Reports du 09/12/2026 — rang 78 CLOS SUR LE CODE, MFA-4, les écrans de la MFA d'un administrateur (D376)

- [x] **[E2E][À ORDONNER PAR KO]** **`r45` MORD 1 GARDE SUR 4 : UN ÉCART ANTÉRIEUR AU RANG 78, MESURÉ, NON CORRIGÉ** (D376) — `neutralisation/neutralize-r45.py --e2e` : R45-3 mord, **R45-1 et R45-2 rendent « SANS-TITRE »** (le test `postJson` de `e2e/specs/d265-socket-perimee.e2e.ts` ne rougit pas), **R45-4 rend VERT** (`postJson` contourne l'appel commun et la spec reste verte). Joué deux fois sur le code du lot (même résultat), puis UNE fois avec `e2e/fixtures/harness.ts` et `e2e/playwright.config.ts` remis à leur version de `52a9c7f` (restaurés, arbre propre vérifié) : **le MÊME résultat** — le lot n'en est pas la cause. La spec de garde, elle, passe (3 sur 3 sur le code non muté). **Cause non établie** (hypothèse non mesurée : le test `postJson` poste un corps, le test `apiCall` n'en poste pas). ⇒ **BLOQUE** : rien en production ; la garde « la correction de D343 tient » n'est pas prouvée pour `postJson` tant que R45-1, R45-2 et R45-4 ne mordent pas. ⇒ **COÛT** : code de test (compte, D283) — la spec ou la cible ; une campagne `r45` rejouée (≈ 5 minutes) ; aucune migration. Pièces : `docs/preuves/D376/neutralisation/touchees.txt` (sections `r45`). ⛔ *(D381, 10/12/2026 : **FAIT — rang 83.** La campagne rejouée en entier mord **4 gardes sur 4** ; la cause de D376 (« le test `postJson` poste un corps, le test `apiCall` non ») est **RÉFUTÉE par la mesure** (matrice de 24 bras : l'échec ne dépend que de l'écart entre les appels), et « R45-4 rend VERT » n'a aucune issue observable de comportement : elle est lue par une garde de SOURCE. « Cause non établie » reste vrai de la cause du 4ᵉ appel de `createVerifiedAccount` (entrée neuve du rapport D381). Annoté, pas réécrit.)*
- [ ] **[MÉTHODE][À ORDONNER PAR KO]** **UN LOT QUI CHANGE UN ASSISTANT D'E2E PARTAGÉ JOUE TOUTES LES SPECS QUI L'EMPLOIENT, PAS SEULEMENT LA SIENNE** (D376) — `accessTokenOf` d'un administrateur a gagné une attente (un pas TOTP ne sert qu'une fois) : la spec neuve et les quatre specs modifiées passaient chacune seule, et **la suite complète a rougi sur `r50` M-2 (90 s dépassées : six connexions du même compte)**. Défaut du lot, trouvé par la passe des portes, corrigé (`56f77a0`). ⇒ **BLOQUE** : rien ; la passe complète existe pour cela. ⇒ **COÛT** : documentaire (une règle dans `AGENTS.md`) — **à ordonner par Ko** ; ⚠ elle n'ajoute aucun contrôle mécanique. Pièce : `docs/preuves/D376/mesures/r50-m2-expiration.txt`.
- [ ] **[OUTIL][À ORDONNER PAR KO]** **`lancer-touchees.py` NE DÉSIGNE PAS `neutralize-pub1.py` ALORS QUE SA SPEC (`e2e/specs/r50-salle-publiee.e2e.ts`) EST MODIFIÉE PAR LE LOT** (D376) — l'outil désigne 8 campagnes sur 91 ; `pub1` n'en est pas, et rien ne l'a signalé : elle a été ajoutée à la main après le correctif. **Cause non établie** (inférence : `neutralize-pub1.py` écrit son chemin relatif à `e2e/` — `SPEC = "specs/r50-…"` — et l'outil compare des chemins depuis la racine). Même famille que l'aveuglement aux `.py` (S-448). ⇒ **BLOQUE** : rien ; la désignation se complète à la main (R-6). ⇒ **COÛT** : code d'outil (compte) ; une calibration à deux bras ; aucune migration.
- [ ] **[E2E][MFA]** **LE HARNAIS DE L'E2E CONSOMME LES CODES DE SECOURS D'UN ADMINISTRATEUR** (D376) — `accessTokenOf` emploie d'abord un code de secours gardé, puis le TOTP ; un administrateur connecté plus de dix fois par l'assistant attend de nouveau (jusqu'à 30 s par connexion). Aucune spec du dépôt n'en connecte autant. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code de test ; un compte neuf par spec règle le cas. **À ordonner par Ko.**
- [ ] **[PRO][MFA][À ORDONNER PAR KO]** **UN RECHARGEMENT ENTRE LA CONFIRMATION DE L'INSCRIPTION ET « JE LES AI NOTÉS » PERD LES DIX CODES DE SECOURS** (D376, S-488, MF-9) — les codes ne vivent que dans l'état du flux ; pas de garde `beforeunload` (elle ne couvre pas un plantage et ajoute un comportement non demandé). Recours : `admin:mfa-reset` rouvre l'inscription ; les scénarios de Ko le disent avant l'impression. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code `apps/pro` ; un test navigateur ; la garde ne couvre ni la fermeture brutale ni un plantage.
- [ ] **[A11Y][MFA][À ORDONNER PAR KO]** **AUCUN LECTEUR D'ÉCRAN RÉEL N'A ÉTÉ ESSAYÉ SUR L'ÉTAPE MFA, ET LE FOCUS APRÈS UN CHANGEMENT D'ÉCRAN N'EST PAS MESURÉ** (D376) — l'écran suivant remplace le précédent dans le même conteneur ; le champ a un `<label>` visible (D143) et le refus un `role="alert"`, mais **personne n'a vérifié où tombe le focus**. ⇒ **BLOQUE** : rien, avant le lancement ; ⇒ **COÛT** : un geste de Ko ou un test navigateur ; aucune migration.
- [ ] **[PRO][SEC][MFA][À ORDONNER PAR KO]** **LE LIEN `otpauth://` ET LA CLÉ SONT MONTRÉS EN TEXTE SEULEMENT** (D376, S-489 : jamais un `href`, jamais un attribut, aucun code QR) — l'administrateur recopie la clé à la main ou colle le lien. Un code QR est une dépendance et un rendu de plus (la clé ne doit alors figurer dans aucun attribut). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code `apps/pro` + une dépendance éventuelle (méthode RENFORCÉE : c'est un secret) ; **à ordonner par Ko**.

## Reports du 08/12/2026 — rang 77 CLOS SUR LE CODE, MFA-3, l'inscription d'un administrateur à la MFA (D375)

- [ ] **[PRO][TEST][À ORDONNER PAR KO]** ⛔ *(D376, 09/12/2026 : **`r33` jouée EN ENTIER au rang 78 : 95 sur 95, J-9 MORD en `AssertionError`** (`expected false to be true`, 2 en échec sur 175) — l'intermittence n'est PAS reproduite sur cette passe ; **la cause reste NON ÉTABLIE** (une passe qui mord ne l'explique pas) ; le « 94 sur 95 » ci-dessous est PÉRIMÉ ; pièce : `docs/preuves/D376/neutralisation/touchees.txt`. Annoté, pas réécrit.)* **J-9 DE `neutralize-r33.py` A ÉTÉ MUETTE À UNE PASSE COMPLÈTE** (« les boutons restent actifs pendant le travail : un double clic fait deux remises », mesure `pro-parcours`, `apps/pro/src/dashboard/walkin-journey.test.tsx`) : `TestingLibraryElementError: Unable to find a label with the text of: Téléphone` — une erreur de REQUÊTE, jamais une morsure (D352). Rejoué SEUL cinq fois : 5 sur 5 en `AssertionError`, le test attendu compris ; ce lot ne touche ni `apps/pro` ni ce parcours. **Cause non établie** (inférence : intermittence sous la charge de la campagne). ⇒ **BLOQUE** : rien (la garde mord seule ; la campagne `r33` compte un « 94 sur 95 » tant que la passe complète n'est pas rejouée). ⇒ **COÛT** : code de test (compte, D283) — le test et/ou la cible J-9 ; une passe complète de `r33` rejouée, soit 68 minutes mesurées ; aucune migration. Pièces : `docs/preuves/D375/neutralisation/bilan-touchees.txt`, `touchees/r33.txt`, `touchees/r33-j9-essais.txt`.
- [ ] **[OUTIL][À ORDONNER PAR KO]** **`neutralize-r33.py` N'A PAS DE REPRISE D'UNE CIBLE SANS RÉPARATION DE TOUTE LA CAMPAGNE** : `R33_FILTRE` n'est admis qu'avec `R33_DECOUVERTE=1` (aucun verdict), et la variable `R33_SEULEMENT` que j'ai crue exister n'existe pas — j'ai lancé la campagne ENTIÈRE par erreur (arrêtée, un fichier resté muté restauré depuis le manifeste, `git` propre vérifié). Les harnais récents (`r76`, `r77`) ont `R7x_SEULEMENT`. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code d'outil (`neutralisation/`, compte, D283), un fichier ; la même rédaction que `neutralize-r76.py`.
- [ ] **[MÉTHODE][À ORDONNER PAR KO]** **UN LOT DOIT JOUER TOUTE LA SUITE UNITAIRE DE SON PAQUET AVANT SES ROUGES, PAS SEULEMENT SES PROPRES TESTS** : `admin-routes-source-guard.spec.ts` (D370, liste fermée des fichiers qui nomment ADMIN) était rouge à cause de ce lot, et ne l'a été vu que par le PRÉ-VOL de `r72`, après le code. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire (une ligne de la règle des portes d'un lot : `pnpm --filter <paquet> test` avant le commit du code) ; ne compte pas (D283).
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **LE CODE D'INSCRIPTION N'EST PAS LIÉ AU `start` QUI L'A VÉRIFIÉ** (D375, LA-3) : un code NEUF délivré par `admin:promote` entre `start` et `confirm` (5 minutes au plus) est accepté par `confirm`, qui ne cherche que « un code vivant ». Non exploitable sans le code valide à `start`. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une colonne ou une table (migration, DR8, décision de Ko), ou consommer le code à `start` au lieu de `confirm` (changement de comportement que la consigne n'autorise pas : décision de Ko) ; code d'identité, méthode RENFORCÉE.
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **« COMPTÉ PAR COMPTE » (MD-9) N'A PAS DE COMPTEUR PROPRE POUR LE CODE D'INSCRIPTION ET LE PREMIER CODE TOTP** (D375, LA-2) : la ligne du facteur n'existe pas encore. Bornes réelles : le budget du défi (5), la limite du login et celle de la route (10 / 15 min / IP) ; **inféré** : 31¹² combinaisons, aucun compteur n'est nécessaire à la sûreté. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une colonne (migration, DR8) ; code d'identité, méthode RENFORCÉE.
- [ ] **[TEST][MFA]** **LA COPIE DE « SE SOUVENIR DE MOI » AU COOKIE DE LA SESSION D'INSCRIPTION N'EST JOUÉE PAR AUCUN TEST** (D375 : `persistent` du défi → la ligne de rafraîchissement et le cookie de `confirm`) ; ni le calcul payé sur un secret illisible. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : un ou deux tests d'intégration (`admin-mfa-enroll.int-spec.ts`), code de test (compte).
- [ ] **[SEC][MFA]** **`Cache-Control: no-store` N'EST PAS MESURÉ SUR LES 401 DES ROUTES D'INSCRIPTION** (aucun secret n'y passe). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une assertion de plus dans l'intégration.
- [x] **[SEC][MFA]** **MFA-3 — L'INSCRIPTION : FAIT** (D375, rang 77) — voir l'entrée « MFA-3 — L'INSCRIPTION » de la section de D374, cochée.

## Reports du 07/12/2026 — rang 76 CLOS SUR LE CODE, MFA-2, la connexion à deux temps d'un administrateur (D374)

- [ ] **[PRO][CLIENT][TEST]** **LA PORTE `test` ROUGE À LA PASSE ET AU REJEU UNIQUE DE D374, SUR DEUX TESTS DIFFÉRENTS HORS DU LOT** — passe : `apps/pro/src/staff/staff-lock.test.tsx` (« une lecture SILENCIEUSE qui échoue … ne met PERSONNE dehors ») ; rejeu : `apps/client/src/components/account/account-settings-view.test.tsx` (la garde des sorties console : 5 avertissements `act(...)` de `BookingsSection` et `VisitBookingsSection`). Chacun vert seul (5 sur 5, 3 sur 3, `docs/preuves/D374/portes/`). **Bloque : la poussée de D374** (D270) — décision de Ko. **Coût** : code de test (compte, D283) ; deux fichiers de test ; aucune e2e ; aucune migration. ⛔ *(D374, 08/12/2026, forme D302 — **`staff-lock` : FAIT ; `account-settings-view` : RESTE OUVERT, non touché** : réponse du relecteur du 08/12/2026. **`staff-lock.test.tsx`** : l'intermittence est ANTÉRIEURE au lot (MESURÉE : 2 échecs sur 20 sur `31c8c3d`, 7 sur 20 sur `66e07f2`, toutes séries ; la porte complète alternée 0 sur 5 contre 2 sur 5), sa cause est MESURÉE (effets passifs non vidés à la sortie de `monteActif`, 11 sur 1 000) et corrigée par `813a753` (synchronisation seule) ; cinq portes `test` vertes sur 5 ensuite ; pièces `docs/preuves/D374/staff-lock/` et `portes/frequence/`, `portes/cinq/`. **`account-settings-view.test.tsx`** (client) : 1 occurrence sur le rejeu de `66e07f2` (5 avertissements `act(...)` de `BookingsSection`), même famille que `account-settings-page.test.tsx` (Pro, 1 sur 5 sur `31c8c3d` : `portes/frequence/passe-03-test.txt`) ; ne bloque rien ; coût : code de test, compte ; à ordonner par Ko. Annoté, pas réécrit.)*
- [ ] **[MÉTHODE][CAMPAGNES]** **`docs/preuves/D355/neutralisation/lancer-touchees.py` NE DÉSIGNE PAS UNE CAMPAGNE QUI MESURE PAR UN TEST MODIFIÉ** (D374, 08/12/2026) — pour le diff `31c8c3d..HEAD` qui contient `apps/pro/src/staff/staff-lock.test.tsx`, il désigne les mêmes 8 campagnes qu'avant (`docs/preuves/D374/staff-lock/campagne/touchees-apres.txt`) et **pas `neutralisation/neutralize-r62.py`**, qui mesure ce fichier (`_pro("src/staff/staff-lock.test.tsx")`, mesure `verrou`) : l'outil lit les fichiers que les campagnes MUTENT, pas les fichiers de test qu'elles lisent comme mesure. Même genre que R-6 de D374 (les `.py`). `r62` a été jouée À LA MAIN (69 sur 69). **Ce que ça bloque** : à ordonner par Ko — l'outil est une pièce (D295 : il se corrige avec ses sorties, au lot qui en a l'usage) ; **coût** : code d'outil sous `docs/preuves/` (exempt, D292), `fichiers_lus()` de `neutralisation/lancer-campagnes.py` à étendre aux fichiers de test de chaque cible (un lot de code si l'extension touche `neutralisation/`) ; ni migration, ni e2e. Cadrage chemin de l'argent : sans objet.
- [ ] **[API][TEST]** **LA GARDE DE SOURCE DE D372 NE VOIT PAS UN IMPORT NU** (`import "../x";`, sans `from`) — `apps/api/src/mfa/mfa-source-guard.spec.ts`, expression `IMPORT` : la cible S-2 de `neutralize-r76.py` a d'abord été MUETTE pour cette raison (D374, écart 7). Un module pur peut charger un module à effet de bord sans que la garde le voie. **À ordonner par Ko.** **Coût** : code de test (compte) ; un fichier ; une calibration à deux bras.
- [ ] **[I18N]** ⛔ *(D376, 09/12/2026 : **MFA-4 est livré et son écran n'affiche AUCUNE de ces clés** (R-7 : « sauf si l'écran les affiche ») — ses textes sont dans `admin-texts.ts`, français seul (S-421) ; l'entrée reste donc OUVERTE, et « **Bloque : MFA-4** » est PÉRIMÉ (elle ne bloque plus rien). Les trois clés sont désormais mortes, ni affichées ni catalogues : les retirer du serveur ou les catalogues est une décision à ordonner par Ko. Annoté, pas réécrit.)* **TROIS CLÉS DE MESSAGE SANS CATALOGUE** : `auth.errors.mfaInvalid`, `auth.validation.mfaCodeRequired`, `auth.validation.mfaCodeInvalid` (D374, S-459). **Coût** : catalogues FR et AR (relecture arabe due) OU leur retrait ; **à ordonner par Ko**.
- [x] ⛔ *(D376, 09/12/2026 : **FAIT** — rang 78, R-3 : l'API de l'e2e tourne `ADMIN_MFA_ENFORCED=true`, un assistant partagé (`e2e/fixtures/mfa-admin.ts`), la spec `r78-mfa-admin.e2e.ts` joue l'inscription et la connexion, deux passes vertes de suite. Annoté, pas réécrit.)* **[E2E][MFA-4]** **L'E2E NE JOUE PAS LE CHEMIN À DEUX TEMPS** (D374, LA-18 : le drapeau ne se lève pas par l'environnement, R-1). ⛔ *(D375 : l'INSCRIPTION (`start`, `confirm`) n'est pas non plus jouée en e2e, pour la même raison — la spec de MFA-4 joue les deux parcours.)* **Bloque : MFA-4** (le lot qui lève la constante écrira la spec). **Coût** : code de test ; une spec ; le code TOTP calculé par le module pur de MFA-1.
- [ ] **[API][MFA]** **MD-15 ET LE CONTRÔLE « CONSOMMÉ » DE LA RÉSERVATION DU DÉFI NE SONT PAS NEUTRALISÉS** (mutations équivalentes, S-458) ; la latence d'un refus n'est pas égalisée (seul le calcul l'est, S-452) ; les codes de secours perdants d'une course sont brûlés (LA-6) ; un jeton émis drapeau fermé ouvre les routes sans `@Roles` jusqu'à son expiration une fois le drapeau levé (LA-16). **À ordonner par Ko.** **Coût** : selon le point ; aucun ne demande de migration.

## Reports du 07/12/2026 — rang 75 CLOS, l'audit de secrets ne relance plus une recherche par alerte (D373)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D373 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D373/`. **Aucune de ces entrées n'a de rang** (D302).

- [ ] **[INFRA][À ORDONNER PAR KO]** **LE MOTIF `jeton` PÈSE L'ESSENTIEL DES ALERTES DE CHAQUE AUDIT** (R-4 de la consigne du rang 75) — relevé dans l'audit (b) de D373 : `jeton=10709` sur 12 744 alertes (la consigne disait « environ 9 000 »). **Hypothèse à vérifier (D295)** : un motif au compte invraisemblablement haut compte tout et ne mesure rien ; la plupart sont des liens de l'e2e déjà masqués (384 rien que pour les deux journaux e2e de D373), qu'il recompte à chaque lot. ⇒ **STATUT** : constaté, non mesuré (aucune ventilation par forme n'a été faite). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure (ventiler les alertes `jeton` par forme), puis peut-être un réglage du motif — un changement de sens de l'instrument, donc une preuve propre (D290 : deux passes qui se comparent comptent la même chose).
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — rang 84 : `neutralisation/lancer-campagnes.py` désigne un lot COMMITÉ (`--plage <début>..<fin>`), retient les `.py`, rapproche par suffixe les chemins relatifs à une application ou à `e2e/` et compte le script de la campagne elle-même ; mesuré sur les cinq plages des rangs 79 à 83 : 14 désignations à la main sur 16 retrouvées, 0 en plus (`docs/preuves/D382/mesure-apres/`). ⚠ **Deux manquent encore** (`r72`, `fc6`, des campagnes choisies pour un fichier voisin) : voir l'entrée « LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN » du 11/12/2026. ⛔ *(D383, 11/12/2026 : **PÉRIMÉ** — `r72` est retrouvée et `fc6` n'était pas un manque : voir l'entrée close.)* Annoté, pas réécrit.)* **[OUTILLAGE][À ORDONNER PAR KO]** **LE TRI DES CAMPAGNES TOUCHÉES EST AVEUGLE AUX FICHIERS `.py`** — `neutralisation/lancer-campagnes.py` (ligne 79, `CHEMIN`) ne retient que les chaînes en `.ts|.tsx|.css|.json|.sql|.mjs` ; une campagne qui mute un `.py` (comme `neutralize-r75.py`) est déclarée « sans fichier détecté », et un lot qui touche un `.py` de `neutralisation/` rend « 0 campagne concernée » sans l'avoir vérifié. Mesuré au rang 75 (`docs/preuves/D373/neutralisation/touchees.txt`), le zéro confronté par `grep` (S-448). ⇒ **BLOQUE** : rien ; un lot d'outillage suivant doit refaire la même confrontation à la main. ⇒ **COÛT** : code (un instrument de `neutralisation/`, il compte), une ligne d'expression et sa calibration ; le tri de `--tout` n'est pas concerné (il joue tout).
- [x] ⛔ *(D374, 07/12/2026 : **CONFIRMÉE** — S-441 est ACCEPTÉE par le relecteur et ratifiée par adoption de la consigne du rang 76, § 1 b : « la preuve d'identité en deux comparaisons est ACCEPTÉE » ; aucun rejeu de 73 minutes.)* **[DOC][À CONFIRMER PAR LE RELECTEUR]** **S-441 : R-1 PROUVÉ EN DEUX COMPARAISONS** (A = B à l'octet, puis C = B plus les trois lignes du bras), parce que R-1 à la lettre est inatteignable pour une version qui porte le bras exigé par R-2. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : si la lecture est refusée, un rejeu de l'ancienne version sur un arbre figé (mesuré : 4 363,9 s).

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « `neutralisation/audit-secrets.py` LANCE UN `git grep` PAR OCCURRENCE D'ALERTE » (06/12/2026) : **FAIT, rang 75 (D373)**.
- « LA-1 — LA VERSION D'UN FACTEUR RENAÎT À 1 » (D372) : **RÉPONDUE par Ko : (b)** (la claim porte aussi `enrolled_at`) ; elle ne bloque plus MFA-2.
- « MFA-2 — LA CONNEXION À DEUX TEMPS » (D371) : **rang 76 désigné** (consigne du rang 75, 1 c) ; « candidat proposé du rang 75 » est périmé.

## Report du 06/12/2026 — l'audit de secrets, constaté pendant le rang 74 (D372)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Constaté le 06/12/2026 par une session de diagnostic en LECTURE SEULE, pendant l'audit (a) de D372 (lancé à 20:44, sortie scellée à 22:22) ; **le lot du rang 74 n'en est pas l'objet et n'y touche pas** (CLAUDE.md : un défaut croisé se rapporte). **Cette entrée n'a pas de rang** (D302).

- [x] ⛔ *(D373, 07/12/2026 : **FAIT — rang 75** : le cache en mémoire, le compteur, le bras « contextes » ; R-1 tenu (A = B à l'octet, sceau compris), R-3 mesuré (4 363,9 s → 142,7 s) ; `neutralize-r75.py` 3 sur 3. Annoté, pas réécrit.)* **[INFRA][À ORDONNER PAR KO]** **`neutralisation/audit-secrets.py` LANCE UN `git grep` PAR OCCURRENCE D'ALERTE, ET LEUR NOMBRE CROÎT À CHAQUE LOT** — `contextes_de()` (ligne 325) appelle `git grep -l -F -- <valeur>` pour CHAQUE occurrence, chaque appel balaie tout l'arbre suivi, `docs/preuves/` compris, dont le résultat est ensuite JETÉ (`if not x.startswith("docs/preuves/")`). ⇒ **Ce qui se vérifie dans le dépôt** (les lignes « valeur deja presente » des sorties SCELLÉES) : 96 recherches à `docs/preuves/D309/audit-secrets-d309.txt`, 2 622 à `D350/audit-secrets-d350b.txt`, 6 293 à `D360/audit-secrets-d360a.txt`, 11 013 à `D371/audit-secrets-d371b.txt` — **environ +400 par lot**, sur un arbre qui grossit aussi : le coût croît à peu près comme le CARRÉ du nombre de lots. ⇒ **Relevé hors dépôt, pièces NON versées — INFÉRENCES jusqu'à leur rejeu (D291)** : (1) l'audit (a) de D372 a duré **environ 1 h 38** ; (2) **11 028 appels pour 161 valeurs DISTINCTES**, une seule valeur de 6 caractères en portant **8 704** ; (3) un appel coûte ~0,8 s, dont ~0,09 s de lancement du processus et ~0,6 s de balayage de `docs/preuves/` (même appel avec `':(exclude)docs/preuves'` : ~0,19 s) ; (4) tout le reste du script (lecture, classement, motifs) : ~2 min. Mesures prises **sous la charge de l'audit lui-même, sur secteur : non certifiantes** (D290). **Ce n'est pas** une regex pathologique, un verrou disque, ni principalement l'antivirus ou le lancement de processus.
  ⇒ **LA CORRECTION RETENUE** : un **cache en mémoire** dans `contextes_de()` — un dictionnaire valeur → résultat de la recherche, pour la durée d'UNE exécution (environ 3 lignes). La sortie est **identique par construction** tant que l'arbre ne bouge pas pendant l'audit, ce que D270 exige déjà (`git grep` lit l'arbre vivant : le cache en fait un instantané).
  ⇒ **LE BRAS DE CALIBRATION À AJOUTER** (D286 : deux bras) : la partie « contextes » n'en a **AUCUN** aujourd'hui — `calibrer()` n'exerce que `compter()`. Exigé : une pièce FICTIVE en mémoire portant la MÊME valeur deux fois produit **deux lignes de contexte identiques** et **UN seul appel** à la recherche (compté par un compteur de l'instrument, jamais supposé) ; et une valeur connue pour être présente hors preuves rend encore **≥ 1** fichier (la recherche a bien EU LIEU : un cache qui ne cherche plus rien rendrait 0 partout, et rien d'autre ne le verrait). Un bras qui manque son verdict fait abandonner, comme les cinq existants.
  ⇒ **ÉCARTÉES, à écrire dans l'en-tête de l'instrument (D286)** : (a) **charger en mémoire tous les fichiers suivis** (`git ls-files` puis recherche d'octets) — il faudrait reproduire `git grep` sur les binaires, la casse, les attributs, les fichiers suivis absents du disque et l'encodage des valeurs remplacées par U+FFFD : beaucoup d'écarts possibles pour un gain marginal sur le cache ; (b) **`':(exclude)docs/preuves'`** — résultat équivalent sur le papier (ces chemins sont filtrés ensuite), mais c'est un second changement de sens, à prouver séparément s'il est voulu.
  ⇒ **PREUVE D'ÉQUIVALENCE EXIGÉE** : l'ancienne et la nouvelle version jouées sur le **MÊME arbre figé**, sorties hors dépôt, comparées **octet pour octet** (sceau compris : même contenu, même sceau) ; les deux bras ci-dessus mordus par neutralisation (cache retiré, recherche court-circuitée), échec LU. Les sorties déjà scellées **ne bougent pas** : elles restent ce qu'elles sont, et la nouvelle version, sur le même arbre, rend les mêmes octets (D295 : rien à rectifier).
  ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code (un instrument de `neutralisation/` : le lot **COMPTE**, D283), **UN fichier** (`neutralisation/audit-secrets.py`), aucune migration, aucune dépendance, aucun contrat, pas d'e2e ; **un rejeu de l'ANCIENNE version** (≈ la durée d'un audit d'aujourd'hui) **sur secteur** pour la comparaison ; D298 s'applique (recalibration sur tous ses bras, rejeu intégral de l'étape, défaut écrit avec sa sortie brute).

## Reports du 06/12/2026 — rang 73 CLOS (cadrage), la MFA des comptes ADMIN (D371)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D371 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D371/` (`cadrage.md`, § 6 pour le découpage). **Aucune de ces entrées n'a de rang** (D302) : Ko arbitre chacune, **après ses réponses à Q1 à Q5**. ⛔ *(D372, 07/12/2026 : **Q1 à Q5 sont RÉPONDUES** (consigne du rang 74, 1 a) ; MFA-1 est fait (rang 74). Annoté, pas réécrit.)*

- [x] **[SEC][MFA][À ORDONNER PAR KO]** **MFA-1 — LE MOTEUR ET LA BASE** (modules purs : TOTP et Base32 sur `node:crypto`, coffre AES-GCM, codes de secours et d'inscription, décision de pause et de verrou ; la variable `MFA_ENCRYPTION_KEY` ; le drapeau `ADMIN_MFA_ENFORCED` ; la migration ; le port et son adaptateur ; `admin:mfa-reset` ; `admin:promote` qui délivre le code d'inscription). ⇒ **BLOQUE** : MFA-2 à MFA-5, donc **tout déploiement** (D-7). ⇒ **COÛT** : code (compte), **UNE migration** (la seule de la série : DR8, Ko l'autorise en adoptant le lot), aucun contrat, aucune dépendance si Q1 (a), méthode **RENFORCÉE** (chemin d'identité), e2e non exigée (aucune route) ; **touche `first-admin.ts` et son test d'intégration EXISTANT `first-admin.int-spec.ts`** (à déclarer à la table d'ouverture du lot) ; complète la liste « Migrations » d'`AGENTS.md` (objets que `prisma migrate diff` propose de supprimer). ⛔ *(D372, 07/12/2026 : **FAIT — rang 74** : le moteur et la base, drapeau fermé, aucune route ; la migration `20261206120000_admin_mfa` (cinq tables, une colonne nulle, un index partiel, onze `CHECK`, ajoutés à la liste « Migrations » d'`AGENTS.md`) ; `first-admin.ts` et `first-admin.int-spec.ts` touchés, déclarés ; `neutralize-r74.py` 30 sur 30. Ce qui reste : « Reports du 07/12/2026 — rang 74 ». Annoté, pas réécrit.)*
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **MFA-2 — LA CONNEXION À DEUX TEMPS** (le défi ; `POST /auth/login` en union ; `POST /auth/mfa/verify` ; `mfa_verified_at` copié à la rotation ; `refresh()` et son chemin de grâce ; la claim de version ; `RolesGuard`). ⇒ **BLOQUE** : MFA-3, MFA-4, **tout déploiement**. ⇒ **COÛT** : code d'identité, **contrat d'API neuf** (login en union, verify), `@zwadj/types` et `@zwadj/api-client` touchés, méthode **RENFORCÉE**, e2e exigée ; **le premier acte est de JOUER le défaut du renouvellement** (lu à `auth.service.ts:580` et `:621`, jamais rejoué) ; **mesure** : une seule requête SQL pour la relecture D370 (Prisma : une ou deux ? inférence ouverte) ; **tri des 28 fichiers de tests** qui nomment ADMIN et se connectent (borne haute). ⛔ *(D372, 07/12/2026 : **MFA-1 est FAIT** (rang 74) : MFA-2 n'attend plus que son rang — candidat proposé du rang 75 — et la réponse de Ko à **LA-1** ⛔ *(D373, 07/12/2026 : **PÉRIMÉ** — MFA-2 est le **rang 76** désigné, et LA-1 est répondue (b) ; annoté, pas réécrit)* (la version d'un facteur renaît à 1 : elle décide la claim de version de ce lot). Annoté, pas réécrit.)*
- [x] **[SEC][MFA][À ORDONNER PAR KO]** **MFA-3 — L'INSCRIPTION** (`enroll/start`, `enroll/confirm`, codes de secours rendus une fois, relecture du rôle sous verrou). ⇒ **BLOQUE** : MFA-4, **tout déploiement**. ⇒ **COÛT** : code d'identité, **contrat d'API neuf** (deux routes), méthode **RENFORCÉE**, e2e exigée. ⛔ *(D375, 08/12/2026 : **FAIT** — rang 77, `POST /auth/mfa/enroll/start` et `/confirm`, drapeau fermé, sans écran ; l'e2e n'est PAS jouée (le drapeau ne se lève pas par l'environnement). Reste : **MFA-4** (les écrans) et MFA-5 ; la MFA bloque toujours tout déploiement. Annoté, pas réécrit.)*
- [x] ⛔ *(D376, 09/12/2026 : **FAIT** — rang 78 : l'étape du code, l'inscription, les dix codes de secours, le message des 30 s, rendus par la page de connexion ; `ADMIN_MFA_ENFORCEMENT_AVAILABLE` vaut `true` ; la production RESTE fermée par `ADMIN_MFA_STEPUP_AVAILABLE = false` jusqu'à MFA-5 ; « **BLOQUE** : la levée du drapeau en production » se lit désormais « MFA-5 ». Voir la section « Reports du 09/12/2026 » de D376. Annoté, pas réécrit.)* **[SEC][MFA][À ORDONNER PAR KO]** **MFA-4 — LES ÉCRANS** (l'étape du code et l'inscription sous `/admin`, le portillon qui route sur l'union). ⇒ **BLOQUE** : la levée du drapeau en production, donc **tout déploiement**. ⇒ **COÛT** : code `apps/pro` (compte), méthode NORMALE + scénarios de Ko (forme C), e2e exigée ; **textes en français seul si S-421 est confirmée**, sinon bilingues et relus ; gestes de Ko (téléphone, impression, heure).
- [x] **[SEC][MFA][À ORDONNER PAR KO]** **MFA-5 — LE CODE AVANT L'APPROBATION IRRÉVERSIBLE** (Q2 (c), recommandé). ⇒ **BLOQUE** : rien seul ; sans lui, une session volée mais ouverte peut approuver. ⇒ **COÛT** : code d'identité, **contrat** (un champ au corps de `approve`), méthode **RENFORCÉE** (route irréversible), e2e exigée.
- [x] ⛔ *(D377, 09/12/2026 : **FAIT** — rang 79 : `mfaCode` au corps d'`approve`, vérifié par le même vérificateur que la connexion avant la transaction, `mfa.stepup` dans la transaction, la boîte de l'application Pro, `ADMIN_MFA_STEPUP_AVAILABLE = true` ; ⛔ **D-7 : MFA-1 à MFA-5 CODÉS ; D-7 levée à la condition des gestes de Ko** ; ce qui reste est dans « Reports du 09/12/2026 — rang 79 ». Annoté, pas réécrit.)*
- [ ] **[SEC][MFA][SI Q1 (c)]** **MFA-6 — LA CLÉ D'ACCÈS (WebAuthn)**, seulement si Ko répond Q1 (c). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : dépendance neuve (`@simplewebauthn/server` 14.1.0, 869 933 o, 10 dépendances directes), une table, deux cérémonies, HTTPS et un nom de domaine fixe ; ≥ 1 × ADM-2 (estimé).
- [ ] **[SEC][ADMIN][À ORDONNER PAR KO]** **PLAFONNER LA DURÉE D'UNE SESSION D'ADMINISTRATEUR** (le cadrage a relevé que « à chaque connexion » veut dire, en pratique, une fois par navigateur et par mois : session de 30 jours glissants, cookie persistant par défaut — Q2). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code d'auth, **une colonne** (le début de la lignée de session), contrat ni nouveau, méthode RENFORCÉE.
- [x] **[SEC][MFA]** **L'ANONYMISATION D'UN ADMINISTRATEUR N'EFFACE PAS SES LIGNES DE FACTEUR** (`anonymize` fait un `UPDATE`, `ON DELETE CASCADE` ne joue pas ; le garde refuse un compte non `ACTIVE`, mais un secret chiffré resterait en base). ⇒ **BLOQUE** : MFA-1 (il décide, recommandé : l'effacer). ⇒ **COÛT** : code, dans la transaction d'approbation (route irréversible : méthode RENFORCÉE). ⛔ *(D372, 07/12/2026 : **FAIT — rang 74**, réponse de Ko (1 e, la recommandation) : l'approbation d'une suppression efface les lignes des cinq tables du compte dans sa transaction, après l'anonymisation, avant la ligne de journal ; garde de SOURCE et intégration. Annoté, pas réécrit.)*
- [ ] **[SEC][MFA][À ORDONNER PAR KO]** **LA ROTATION DE LA CLÉ DE CHIFFREMENT** (une version de clé est écrite pour qu'elle reste possible sans migration). ⇒ **BLOQUE** : rien en v1. ⇒ **COÛT** : un script de ré-chiffrement sur le patron de `staff:rotate-pins`, méthode RENFORCÉE, procédure de Ko.
- [x] ⛔ *(D376, 09/12/2026 : **CLOSE — Ko l'a CONFIRMÉE** (consigne du rang 78, 1 d : « français seul sous `/admin` »), et l'écran de MFA-4 est écrit ainsi ; « **BLOQUE** : MFA-4 » est PÉRIMÉ. Annoté, pas réécrit.)* **[DOC][À CONFIRMER PAR KO]** **S-421 : L'ÉTAPE DU CODE ET L'INSCRIPTION VIVENT SOUS `/admin`, EN FRANÇAIS SEUL** — c'est **ma lecture** de la borne de D-2 (« bornée aux écrans `/admin` »), pas une parole de Ko. ⇒ **BLOQUE** : MFA-4. ⇒ **COÛT** : documentaire ; si Ko veut ces écrans bilingues, des textes arabes à faire relire.
- [ ] **[SEC][PROCESSUS]** **UNE SESSION ADVERSE À FROID SUR LES LOTS D'IDENTITÉ DE LA MFA** (la lecture adverse de ce cadrage est faite par la session elle-même, S-427). ⇒ **BLOQUE** : rien tant que les certifications sont en pause (D336) ; **à la reprise des certifications, D332 (première condition) exige une certification immédiate après chaque lot d'identité**. ⇒ **COÛT** : une session B, aucune ligne de code.
- [ ] **[INFRA][EMAIL]** **UN CODE PAR E-MAIL (Q1 (b)) NE PEUT PAS PRÉCÉDER LE LOT DE L'E-MAIL RÉEL** (mesuré : un seul adaptateur, un logueur ; aucune dépendance d'envoi ; SPF/DKIM/DMARC ouverts, entrées de la PHASE 8 et 23). ⇒ **BLOQUE** : Q1 (b) seulement. ⇒ **COÛT** : celui du lot de l'e-mail réel (dépendance, domaine, DNS), non chiffré ici.

## Reports du 06/12/2026 — rang 72 CLOS, e3-c (la relecture du rôle et du statut en base sur les routes ADMIN) (D370)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D370 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D370/`.

- [ ] **[SEC][API][À ORDONNER PAR KO]** **LA FENÊTRE « RÉTROGRADÉ PENDANT UNE ACTION EN COURS » RESTE OUVERTE** (MD-5, écrite, mesurée par un entrelacement forcé : `apps/api/test/int/admin-live-role.int-spec.ts`) : le garde lit AVANT le traitement ; une action déjà passée se termine, y compris **l'approbation d'une suppression de compte, irréversible** ; c'est le geste SUIVANT qui est refusé. ⇒ **BLOQUE** : rien (D-9 dit « à chaque appel », pas « à chaque écriture »). ⇒ **COÛT** : code d'identité, méthode RENFORCÉE (un chemin irréversible), une relecture du compte DANS la transaction de l'approbation (patron de `row-lock.ts` pour l'entrelacement), aucune migration, e2e exigée. **Question de Ko : faut-il la fermer pour cette seule route ?** ⛔ *(D371, 06/12/2026 : **RÉPONDUE par Ko : NON, pas de lot.** Motif : la fenêtre dure le temps d'un appel ; un administrateur rétrogradé pile pendant son propre clic l'avait encore au moment du clic. Ce qui protège l'approbation, irréversible, c'est que personne d'autre ne puisse cliquer à sa place : la MFA. Le cadrage n'a trouvé **aucune raison mesurée** de la fermer (l'approbation est une seule transaction, lue, non chronométrée). L'entrée reste ouverte comme **limite écrite**, plus comme question. Annoté, pas réécrit.)*
- [ ] **[SEC][API][À ORDONNER PAR KO]** **LE JETON D'UN COMPTE CLIENT OU PRO SUSPENDU VAUT QUINZE MINUTES SUR SES PROPRES ROUTES** (D4 : le rôle et l'identité sont des claims ; D-9 ne vise que les routes ADMIN). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code d'auth qui relirait le statut à chaque appel authentifié (une lecture de plus par appel, coût non mesuré), ou un jeton plus court ; contrat ni migration ; e2e exigée.
- [ ] **[API][OUTILLAGE][À ORDONNER PAR KO]** **LE COÛT D'UNE LECTURE DE PLUS PAR APPEL ADMIN N'EST PAS MESURÉ** (MD-16 : une lecture par clé primaire, deux colonnes, huit routes d'administration). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure, sur secteur, avec l'état machine relevé avant (D270), documentaire si rien ne change.
- [ ] **[ADM][DOC][À ORDONNER PAR KO]** **UN COMPTE PROMU ADMINISTRATEUR DOIT SE RECONNECTER** (S-405 : la base ne REHAUSSE jamais un droit que le jeton refuse ; son jeton « client » reste refusé sous `/admin` jusqu'au prochain rafraîchissement). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire (une phrase dans `docs/preuves/D349/premier-admin-ko.md` et dans la sortie du script de promotion).
- [ ] **[API][NETTOYAGE][À ORDONNER PAR KO]** **`RolesGuard` ET `JwtAuthGuard` SONT AUSSI LISTÉS DANS LES `providers` D'`AuthModule`** (instances sans usage de garde : seuls les `APP_GUARD` d'`AppModule` s'exécutent) — c'est ce qui a rendu le premier câblage du fournisseur rouge à l'amorçage (extension 4 de D370). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code (compte), `auth.module.ts` seul, aucune mesure de comportement ; un lot de nettoyage.
- [ ] **[TESTS][API]** **SEULS LE SPEC UNITAIRE DU GARDE ET `rbac.int-spec.ts` ÉPINGLENT LA VALEUR ABSOLUE DU MESSAGE DU REFUS** ; `admin-live-role.int-spec.ts` compare le refus d'un compte relu à celui d'un CLIENT lu dans la même exécution (une référence relative : la cible G-6 de `neutralize-r72.py` n'est donc mesurée que par l'unitaire). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une ligne de test, ou rien.
- [ ] **[SEC][MFA]** **LA MFA DES COMPTES ADMIN (D-7) : SON CADRAGE EST LE RANG 73 (proposé)** ⛔ *(D371, 06/12/2026 : **FAIT — rang 73 clos (cadrage)** : `docs/preuves/D371/cadrage.md` ; les entrées de la MFA sont dans « Reports du 06/12/2026 — rang 73 ». « proposé » est **PÉRIMÉ**. Annoté, pas réécrit.)* — lot documentaire (il ne compte pas) avec ses questions à Ko en options nommées. L'entrée historique (« MFA/2FA for admin & super-admin accounts », PHASE 23, et l'entrée `[SEC]` « Second facteur (MFA) pour les comptes ADMIN ») reste ouverte et **BLOQUE TOUT DÉPLOIEMENT**.


## Reports du 05/12/2026 — rang 71 CLOS, L36-3c (la fin de session côté serveur) et deux trous du verrou dans le Pro (D369)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D369 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D369/`.

- [ ] **[KO][BASE]** **LA MIGRATION DU RANG 71 SUR LA BASE DE DÉVELOPPEMENT DE KO** (`20261205100000_staff_session_pin_secret_rotated`, une valeur d'énumération ; geste 0 de `docs/preuves/D369/scenarios-ko.md`). ⇒ **BLOQUE** : les gestes de Ko de ce rang, et toute rotation du secret sur sa base. ⇒ **COÛT** : un geste de Ko (l'API arrêtée), aucune ligne de code.
- [ ] **[API][OUTILLAGE][À ORDONNER PAR KO]** **LE SCRIPT DE ROTATION ET L'API LISENT `@zwadj/types` COMPILÉ** (`packages/types/dist/`, le `main` du paquet) : avec une version compilée d'avant ce lot, la rotation est refusée par la `CHECK` `pro_staff_sessions_ended_coherent` (la raison écrite est nulle), sans rien écrire — mesuré (`docs/preuves/D369/corrections-tests-apres-rouges.txt`). `pnpm dev` à la racine construit les types ; `pnpm --filter @zwadj/api dev` seul, non ; les portes construisent avant `test:int`, donc ne le voient pas. ⇒ **BLOQUE** : rien (le refus est sans dégât) ; une rotation en production suppose une construction. ⇒ **COÛT** : décision d'outillage (faire lire la source par `tsx`, ou exiger la construction dans le script) ; aucun contrat.
- [ ] **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **P-PIN AU CHANGEMENT OBLIGATOIRE : LE PIN RENDU PAR K-18 DISPARAÎT QUAND LA SESSION SE TERMINE AILLEURS** (mesuré, `docs/preuves/D369/mesures/lecture-mesures.md`, R-4 : non changé) ; après K-15 et K-14 il reste affiché jusqu'à l'acquittement. ⇒ **BLOQUE** : rien ; un PIN perdu se récupère par trois PIN faux puis le mot de passe. ⇒ **COÛT** : du code Pro (le portillon ou l'écran du changement) et un test ; aucune migration. ⛔ *(D370, 06/12/2026 : **Ko a répondu OUI** — au changement OBLIGATOIRE du mot de passe, le PIN que le serveur vient de rendre reste affiché jusqu'à « Je l'ai noté », même si la session se termine ailleurs ; **à faire AVANT LE PILOTE** ; le verrou garde sa règle (S-401). Reste « à ordonner par Ko » pour son rang. Annoté, pas réécrit.)*
- [ ] **[TESTS][PRO]** **UNE INTERMITTENCE OBSERVÉE UNE FOIS : `apps/pro/src/admin/session-switch.test.tsx`** (« PRO A → ADMIN → PRO B… », « expected 'loading' to be 'Salle de B' », le `waitFor` d'une seconde après une lecture libérée), dans `pnpm test` sur l'arbre du code du lot ; ensuite 5 fois sur 5 seul, et la suite Pro entière verte (une autre fois rouge sur `staff-lock.test.tsx`, l'intermittence connue) ; pièce : `docs/preuves/D369/mesures/session-switch-une-fois.txt`. Le test monte le fournisseur du portillon que le lot modifie : le lien n'est ni établi ni exclu. ⇒ **BLOQUE** : rien ; une porte `test` peut rougir une fois de plus (un rejeu unique, règle des portes). ⇒ **COÛT** : une instruction (des passes répétées, avant et après le lot), puis peut-être un test durci.
- [ ] **[OUTILLAGE]** **UNE REMISE EN ÉTAT PAR `git stash` RÉÉCRIT EN CRLF LES FICHIERS LF** (`core.autocrlf=true` ; mesuré, `docs/preuves/D369/corrections-tests-apres-rouges.txt`) : le contenu reste le même pour `git`, les octets changent. ⇒ **BLOQUE** : rien ; tout rejeu « contre le code d'avant » se vérifie par empreinte. ⇒ **COÛT** : documentaire (une ligne dans la méthode des rejeux), ou un outil de remise sans `git`.
- [ ] **[OUTILLAGE]** **L'OUTIL « AUCUN MOT DE PASSE TEMPORAIRE » TROUVE SA PROPRE VALEUR D'ESSAI** (R-7 de la consigne : une ligne de backlog) — la constante synthétique de calibration écrite dans `chercher-temporaires.py` est de la forme cherchée, et l'outil sort en 1 sur sa propre pièce. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une pièce d'outillage (assembler la valeur d'essai à l'exécution).
- [ ] **[OUTILLAGE][PREUVES][À ORDONNER PAR KO]** **LES PIN TIRÉS PAR L'API DE TEST ENTRENT DANS LES PIÈCES DES CAMPAGNES `r58`** — la mesure `[int-emission]` de `neutralize-r58.py` (`apps/api/test/int/staff-pin-issue.int-spec.ts`) imprime, sous trois mutations, le PIN que l'API de test vient de tirer sur la base jetable (« … expected '<PIN>' to be null ») ; `docs/preuves/D361/outils/verser-pieces.py` masque les jetons et le nom d'utilisateur, **pas les PIN** ; le contrôle ciblé des pièces de session ne les cherche pas. Mesuré au rang 71 (`docs/preuves/D369/outils/pin-dans-pieces.txt`) : **33 occurrences dans 11 pièces de 8 lots déjà poussés** (D356, D357, D360 à D364, D368), et 3 dans une pièce de D369 — masquées à HEAD, l'historique de `7fbbf68` les garde (S-403). Ce sont des PIN de membres fictifs d'une base détruite à chaque passe, qui n'ouvrent rien. ⇒ **BLOQUE** : rien ; mais chaque rejeu de `r58` en reverse trois, contre la règle « aucun PIN n'entre dans une pièce ». ⇒ **COÛT** : une pièce d'outillage (masquer la forme au versement — `docs/preuves/D369/outils/masquer-pin-serveur.py` en est le patron), OU ne plus imprimer la valeur dans le message de l'assertion (une ligne d'un test d'intégration, la campagne `r58` rejouée) ; pour les pièces déjà poussées, réécrire l'historique publié est une décision de Ko (ce qui ne se défait pas).
- [ ] **[I18N][À ORDONNER PAR KO]** **LA CLÉ ARABE `staff.ui.members.secretLost` N'A ÉTÉ RELUE PAR PERSONNE** (`docs/preuves/D369/arabe-a-relire.md`). ⇒ **BLOQUE** : la partie arabe de (D). ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code (catalogues).

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « ME-15 EST RÉELLE — MESURÉE DANS UN NAVIGATEUR » (D361) : **FAIT, rang 71 (D369)** — la déconnexion du compte ferme la session du membre et efface son cookie ; le bras (a) de D361 échoue désormais.
- « L36-3c : UNE VALEUR DE PLUS À `StaffSessionEndReason` / `end_reason`… » et « L36-3c — FIN DE SESSION CÔTÉ SERVEUR… » (D358) : **FAIT, rang 71 (D369)** — la valeur s'appelle `PIN_SECRET_ROTATED`.
- « LA ROTATION DU SECRET NE MET PAS FIN AUX SESSIONS OUVERTES (S-287) » (D357) : **FAIT, rang 71 (D369)**.
- « LA BOÎTE « CHANGER MON MOT DE PASSE » DU MENU RESTE AU-DESSUS DE L'ÉCRAN DE VERROUILLAGE » (D368) : **FAIT, rang 71 (D369)**.

## Reports du 05/12/2026 — rang 70 CLOS, L36-4e : la gestion des membres (D368)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D368 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D368/`.

- [x] ⛔ *(D369, 05/12/2026 : **FAIT — rang 71, (C)** : la boîte se ferme au verrou, par l'état et au rendu. Annoté, pas réécrit.)* **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **LA BOÎTE « CHANGER MON MOT DE PASSE » DU MENU RESTE AU-DESSUS DE L'ÉCRAN DE VERROUILLAGE** (`pro-header.tsx`, D359 ; un portail dans `document.body`, hors du conteneur masqué ; MESURÉ : `mesures/`, LA-6). ⇒ **BLOQUE** : à ordonner par Ko (question de ce rang). ⇒ **COÛT** : du code Pro (fermer la boîte au verrou, comme les boîtes du rang 70), un test, un e2e.
- [ ] **[PRO][PRODUIT]** **LE MESSAGE D'UNE DEMANDE CHANGÉE AILLEURS, À REVOIR APRÈS LES GESTES DE KO À DEUX MEMBRES** (B-8, B-9 ; consigne du rang 70, 1 c : NON pour l'instant) : elle quitte la liste et son message avec elle. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (un message de section pour ce seul cas), tests et e2e.
- [ ] **[PRO][À ORDONNER PAR KO]** **LA LISTE DES VISITES : UNE ANNULATION QUI ÉCHOUE REMPLACE LA LISTE** (rappel du rang 69, consigne 1 c : LU, non mesuré). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro, un test ; le helper `row-failures.tsx` peut le porter.
- [ ] **[PRO][À ORDONNER PAR KO]** **QUITTER LA PAGE PENDANT QUE LE MOT DE PASSE TEMPORAIRE EST AFFICHÉ LE PERD** : il faut réinitialiser (limite écrite, P9). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (un avertissement avant de partir), tests ; aucun contrat.
- [ ] **[I18N][À ORDONNER PAR KO]** **LES 26 CLÉS ARABES `staff.ui.members.*` N'ONT ÉTÉ RELUES PAR PERSONNE** (`docs/preuves/D368/arabe-a-relire.md`). ⇒ **BLOQUE** : la partie arabe de L36-4e. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code (catalogues).

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « L36-4e — LA GESTION DES MEMBRES » (D358) : **FAIT, rang 70 (D368)**.
- « LES DEUX GESTES DE KO DU LOT b À DEUX MEMBRES (B-8, B-9) ATTENDENT LE LOT e » (D360) : **le lot e est livré** ; les gestes sont écrits dans `docs/preuves/D368/scenarios-ko.md`, dus par Ko.

## Reports du 04/12/2026 — rang 69 CLOS, un « Accepter » refusé garde son message à l'écran (D367)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D367 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D367/`.

- [ ] **[PRO][PRODUIT][À ORDONNER PAR KO]** **UN GESTE REFUSÉ PARCE QUE LA DEMANDE A CHANGÉ AILLEURS NE LAISSE AUCUN MESSAGE** : la relecture la fait quitter la liste (« Demandes » → « Réservations », ou l'inverse), et le message part avec elle (la règle R-3 à la lettre ; question de ce rang à Ko). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (un message de section pour ce seul cas), tests et e2e.
- [ ] **[PRO][À ORDONNER PAR KO]** **UNE ANNULATION DE RENDEZ-VOUS DE VISITE QUI ÉCHOUE REMPLACE TOUTE LA LISTE PAR LE MESSAGE** (`visits-section.tsx`, `cancel` : `error` posé, sans relecture ; la liste revient au rechargement ; LU, non mesuré ; lecture adverse LA-19). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro, un test.
- [ ] **[TESTS][À ORDONNER PAR KO]** **DES FAUX SERVEURS DE L'APP PRO RENDENT LE MÊME OBJET À CHAQUE LECTURE** (`mockResolvedValue([...])`) : un effet qui dépend de la référence n'y rejoue pas, et un test peut rester vert sur un défaut (mesuré sur les tests de D367 avant leur correction ; les autres fichiers ne sont PAS recensés). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code de test.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « LA RELECTURE D'UNE LISTE EFFACE LE MESSAGE D'ÉCHEC D'UNE DEMANDE (LD-13) » (D362) : **FAIT, rang 69 (D367)**.
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **candidat du rang 70**, pas arbitré (rang 69, 1 a). ⛔ *(D368 : FAIT, rang 70. Annoté, pas réécrit.)*

## Reports du 04/12/2026 — rang 68 CLOS, « Accepter » juge la même heure que l'écran ; les campagnes r61 à r67 redeviennent jouables (D366)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D366 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D366/`.

- [ ] **[API][PRODUIT][À ORDONNER PAR KO]** **UNE SALLE « UNE RÉSERVATION PAR JOUR » PEUT GARDER DEUX CRÉNEAUX ACTIFS** : un créneau actif de plus est refusé (`SLOT_TEMPLATE_SINGLE_MODE`), mais le changement de mode d'une salle à deux créneaux n'a aucune garde (`PATCH /venues/:id`, LA-5). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code API et un test ; un code d'erreur neuf serait un contrat (arrêt, décision de Ko).
- [ ] **[API][PRODUIT][À ORDONNER PAR KO]** **ENTRE DEUX RÉSERVATIONS, L'ÉCRAN ET « ACCEPTER » DIVERGENT** dans une salle « une réservation par jour » (LA-14, MESURÉ, `mesures/sortie-mesure-apres.txt`, O1) : la soirée de la veille s'affiche « Réservé » à cause de la réservation du lendemain (sa journée stockée), alors qu'« Accepter » la veille est admis. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code API (le moteur d'affichage), méthode renforcée (pause), tests et e2e.
- [ ] **[API][À ORDONNER PAR KO]** **UN CRÉNEAU OU LE MODE D'UNE SALLE MODIFIÉ PENDANT UNE ACCEPTATION N'EST PAS SÉRIALISÉ** (LA-13) : ni la modification d'un créneau ni le changement de mode ne prennent le verrou de salle ; une acceptation concurrente peut juger d'anciennes heures. ⇒ **BLOQUE** : rien au lancement connu. ⇒ **COÛT** : du code API (le verrou de salle dans deux services), un test de course sur PostgreSQL ; méthode renforcée.
- [ ] **[INFRA][À ORDONNER PAR KO]** **`verifier-mutations.py` NE VOIT PAS UN HARNAIS QUI S'ARRÊTERAIT EN MODE VERDICT SUR UN NOM JAMAIS DÉFINI** (D366, § 8 : `NameError` après la découverte verte) : un contrôle statique des noms existe comme pièce (`docs/preuves/D366/neutralisation/construction/noms-libres.py`), pas comme instrument. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code d'instrument (il compte), sa calibration.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « LES CONTRÔLES DE PÉRIMÈTRE DE `neutralize-r61.py`, `r62`, `r63`, `r64` ET `r66` ARRÊTENT LEUR CAMPAGNE » (D365) : **FAIT, rang 68 (D366, R-6)**, `r67` compris ; six campagnes rejouées en entier, toutes mordues.
- « DANS UNE SALLE « UNE RÉSERVATION PAR JOUR », UN BLOCAGE À DES HEURES JUGE DIFFÉREMMENT À L'ÉCRAN ET À « ACCEPTER » » (D365) : **FAIT, rang 68 (D366)** — mesuré puis corrigé.
- « LES COMMENTAIRES DE `packages/api-client` DÉCRIVENT L'ANCIENNE RÈGLE » (D365) : **FAIT, rang 68 (D366)**.
- « LA RELECTURE D'UNE LISTE EFFACE LE MESSAGE D'ÉCHEC D'UNE DEMANDE (LD-13) » (D362) : ⛔ *(D367 : **FAIT**, rang 69.)* ~~**reste ouverte ; elle se voit désormais dans les gestes de D366**~~ (un « Accepter » refusé pour période bloquée n'affiche aucun message durable ; mesuré à la trace) — la question de ce rang à Ko.
- « LA PHRASE DE « MA SALLE » » (D365) : **hors du rang 68 (R-7)**, elle attend le geste 10 de Ko.
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **candidat du rang 69**, pas arbitré (rang 68, 1 a).

## Reports du 04/12/2026 — rang 67 CLOS, la règle du jour : « bloquer le 13 » ne ferme que les créneaux qui commencent le 13 (D365)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D365 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D365/`.

- [x] ⛔ *(D366 : **FAIT**, rang 68 (R-6), `r67` compris ; les six campagnes rejouées en entier, toutes mordues. Annoté, pas réécrit.)* **[INFRA][À ORDONNER PAR KO]** **LES CONTRÔLES DE PÉRIMÈTRE DE `neutralize-r61.py`, `r62`, `r63`, `r64` ET `r66` ARRÊTENT LEUR CAMPAGNE AVANT TOUTE MESURE** (MESURÉ, contrôle joué seul : `docs/preuves/D365/neutralisation/controles-perimetre.txt`) : chacun compare le départ de son lot à **l'arbre d'aujourd'hui** et compte les 7 fichiers d'`apps/api` de ce lot comme s'ils étaient les siens ; `neutralize-r67.py` aura le même défaut dès qu'un lot touchera `packages/`, `apps/client` ou `apps/api/prisma`. La forme corrigée est écrite (D365, `neutralize-r65.py` : la plage CLOSE du lot, du départ à sa clôture, et un refus si la plage est vide). ⇒ **BLOQUE** : `lancer-campagnes.py --tout` avant une LIVRAISON (cinq campagnes n'y mesurent plus rien), et tout lot qui touche un fichier qu'elles désignent. ⇒ **COÛT** : code de harnais (six fichiers, un commit de fin par lot), six campagnes à rejouer en entier ; **il COMPTE**.
- [x] ⛔ *(D366 : **FAIT**, rang 68 : mesuré puis corrigé. Annoté, pas réécrit.)* **[API][PRODUIT][À ORDONNER PAR KO]** **DANS UNE SALLE « UNE RÉSERVATION PAR JOUR », UN BLOCAGE À DES HEURES JUGE DIFFÉREMMENT À L'ÉCRAN ET À « ACCEPTER »** (LU au code, non mesuré, préexistant ; lecture adverse LA-13) : `[13 00:00, 13 02:00)` affiche la soirée du 12 « Bloqué » mais l'acceptation d'une demande du 12 passe ; `[12 08:00, 12 09:00)` refuse l'acceptation de la journée du 12 alors que la soirée s'affiche libre. Cause : la réservation d'une telle salle est stockée `[D 00:00, D+1 00:00)`, le calendrier juge le créneau. ⇒ **BLOQUE** : rien (c'est la question que la session pose à Ko). ⇒ **COÛT** : code API (le moteur ou l'acceptation) — **il COMPTE** ; un refus à l'acceptation : la méthode (D325) à classer par le relecteur ; tests d'intégration, e2e ; aucune migration prévisible.
- [ ] **[PRO][PRODUIT][À ORDONNER PAR KO]** **UN BLOCAGE « À DES HEURES » SAISI DE 00:00 À 00:00 EST LU COMME DES JOURNÉES** (R-3 : la forme décide ; S-365) : « du 13 à 00:00 au 14 à 00:00 » ne ferme pas la soirée du 12. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : soit un texte d'aide dans « Ma salle » (catalogues FR et AR, il compte), soit une colonne qui distingue les deux saisies (migration, DR8, décision de Ko).
- [ ] **[PRO][I18N][À ORDONNER PAR KO]** **LA PHRASE DE « MA SALLE » « Une période contenant une réservation confirmée ne peut pas être bloquée » (`venue.ui.blocks.hint`) EST DEVENUE IMPRÉCISE** : on bloque le 13 alors que la soirée du 12 acceptée occupe la salle jusqu'à 02:00 (S-367 ; geste 10 des scénarios). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une phrase FR et AR (il compte, deux catalogues), l'arabe à relire.
- [x] ⛔ *(D366 : **FAIT**, rang 68. Annoté, pas réécrit.)* **[DOC][À ORDONNER PAR KO]** **LES COMMENTAIRES DE `packages/api-client` DÉCRIVENT L'ANCIENNE RÈGLE** (`bookings-client.ts`, « un blocage recouvre la plage » ; `venue-client.ts`, « 409 si la plage recouvre une réservation » ; lecture adverse LA-17, hors périmètre R-1). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : des commentaires dans deux fichiers de code — **il COMPTE** (D283).

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « LA RÈGLE « UNE JOURNÉE = SES CRÉNEAUX QUI COMMENCENT CE JOUR-LÀ » » (D364) : **FAITE, rang 67 (D365)**, voie (A), sans migration.
- « L'EFFET DE MINUIT D'UN BLOCAGE » (D363) : **FAIT, rang 67 (D365)**.
- « LES COULEURS DE LA LÉGENDE SONT TRÈS PÂLES » (D364) : **hors du rang 67 (R-7) — les couleurs et la marque « réservé » en thème sombre attendent le regard de Ko sur D364.**
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **candidat du rang 68**, pas arbitré (rang 67, 1 a).

## Reports du 03/12/2026 — rang 66 CLOS, ce qu'une case du Calendrier montre : chaque créneau ; la règle du jour mesurée (D364)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D364 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D364/`.

- [x] **[API][PRODUIT][~~CANDIDAT DU RANG 67~~ — FAITE, RANG 67, D365]** **LA RÈGLE « UNE JOURNÉE = SES CRÉNEAUX QUI COMMENCENT CE JOUR-LÀ »** (réponse de Ko, consigne du rang 66, 1 d : « bloquer le 13 » ne ferme que les créneaux qui commencent le 13 ; la soirée du 12 appartient au 12). **MESURÉE, PAS CODÉE** : `docs/preuves/D364/regle-du-jour.md` (M0 à M7, les sept prédictions tiennent). Recommandation de la session : la voie (A), dans le serveur, sans migration — pour Ko : « Bloquer le 13 » ne ferme plus la soirée du 12, une soirée du 12 qui finit à 02:00 n'empêche plus de bloquer le 13, un créneau ajouté plus tard le 13 est bien fermé, et les journées déjà bloquées rouvrent aussitôt la soirée de la veille. ⇒ **BLOQUE** : rien aujourd'hui ; la réponse de Ko attend sa mise en œuvre. ⇒ **COÛT** (voie A, LU au code, non mesuré) : `availability-engine.ts` et sa spec, `availability-blocks.service.ts`, `booking-locks.prisma.ts`, un helper de l'API, `block-time.ts` côté Pro ; tests d'intégration (blocages, acceptation, calendrier et liste publics), e2e ; aucune migration ; ⚠ le refus à l'ACCEPTATION est la garde d'un changement de statut côté serveur : **la méthode (normale ou renforcée, D325) se classe par le relecteur** ; **il COMPTE**. La variante (A2), une colonne, demande une migration (DR8, décision de Ko). Les deux réservations au même moment restent interdites par la base (`bookings_no_overlap_accepted_confirmed`, mesuré M7). ⛔ *(D365, 04/12/2026 : **FAITE**, voie (A), sans migration — section D365. Annoté, pas réécrit.)*
- [ ] **[PRO][PRODUIT][À ORDONNER PAR KO]** **LES COULEURS DE LA LÉGENDE SONT TRÈS PÂLES POUR UNE MARQUE** (contraste du remplissage sur blanc CALCULÉ : libre 1,00 · demandé 1,10 · réservé 1,27 · bloqué 1,28 ; en thème sombre la marque « réservé » est faible sur la capture `docs/preuves/D364/navigateur/calendrier-fr-1280-sombre.png`). Les marques ont une bordure nette ; leur distinction à l'œil est le regard de Ko (`docs/preuves/D364/scenarios-ko.md`, geste 9). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : des jetons de couleur de la légende (`theme.css` du Pro, thèmes clair et sombre), les gardes de `calendar-style.test.ts` ; **il COMPTE** ; un regard de Ko. ⛔ *(D365 : hors du rang 67 (R-7) — les couleurs et la marque « réservé » en thème sombre attendent le regard de Ko sur D364.)*
- [ ] **[I18N][À ORDONNER PAR KO]** **LES 2 TEXTES ARABES DES MARQUES N'ONT ÉTÉ RELUS PAR PERSONNE** (`venue.ui.calendar.slotState`, `venue.ui.calendar.slotSeparator`, `docs/preuves/D364/arabe-a-relire.md`). ⇒ **BLOQUE** : la partie arabe de la grille lue par un lecteur d'écran. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « L'EFFET DE MINUIT D'UN BLOCAGE » (D363) : **la question est RÉPONDUE par Ko** (rang 66, 1 d) ; la mesure est versée ; la mise en œuvre est le candidat du rang 67. ⛔ *(D365 : **FAITE**, rang 67.)*
- « LA SPEC `r62` ROUGIT SI LE PIN NEUF VAUT « 5273 » » (D363) : **la piste du relecteur y est écrite** (R-7).
- « LA SORTIE DE L'AUDIT DE SECRETS PORTE LE NOM D'UTILISATEUR DU POSTE » (D362) : **renvoyée à un lot d'outillage plus tard** (R-7).
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **candidat du rang 68**, pas arbitré (rang 66, 1 a).

## Reports du 01/12/2026 — rang 65 CLOS, bloquer une date depuis le Calendrier : le Manager et l'employé (D363)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D363 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D363/`.

- [x] **[API][PRODUIT][À ORDONNER PAR KO]** **L'EFFET DE MINUIT D'UN BLOCAGE : LA SOIRÉE DE LA VEILLE SE FERME, ET UNE SOIRÉE ACCEPTÉE QUI FINIT APRÈS MINUIT REFUSE LE BLOCAGE DU LENDEMAIN** (MESURÉ dans un navigateur, `[MESURE minuit]`, D363 ; lu dans `availability-engine.ts` et `availability-blocks.service.ts`) : un blocage de la journée D couvre `D 00:00 → D+1 00:00` ; une soirée de 20:00 à 02:00 (le créneau d'un mariage) couvre `D-1 20:00 → D 02:00` : (1) bloquer D rend la soirée du jour D-1 « Bloquée » ; (2) bloquer D est REFUSÉ (409 « Cette période contient une réservation confirmée ») si la soirée de D-1, acceptée, finit après minuit — alors que D est libre à l'écran. C'est le comportement de « Ma salle » depuis B3 (D51) ; le Calendrier le rend visible en un clic. ⇒ **BLOQUE** : rien (c'est la question que la session pose à Ko). ⇒ **COÛT** : code API (la règle d'un blocage ou la table des créneaux qui franchissent minuit) — **il COMPTE, et il touche ce que le serveur valide** (une réservation, un blocage : la méthode, normale ou renforcée, se décide au cadrage par le relecteur), tests d'intégration, e2e ; peut-être un texte d'erreur ; aucune migration prévisible. **Décision de Ko** : garder, ou faire qu'un blocage de la journée ne ferme que les créneaux dont le DÉBUT est dans la journée. ⛔ *(D364, 03/12/2026 : **Ko a tranché** (rang 66, 1 d) : un blocage de journée ne doit fermer que les créneaux qui COMMENCENT ce jour. **Mesurée, pas codée** : `docs/preuves/D364/regle-du-jour.md` ; mise en œuvre = l'entrée « LA RÈGLE « UNE JOURNÉE = SES CRÉNEAUX… » » du rang 66, candidate du rang 67. Annoté, pas réécrit.)* ⛔ *(D365, 04/12/2026 : **FAIT** — rang 67. Annoté, pas réécrit.)*
- [x] **[TESTS][À ORDONNER PAR KO]** **LA SPEC `r62` ROUGIT SI LE PIN NEUF VAUT « 5273 »** (le numéro de port du serveur Pro, contenu dans l'adresse de la page : `expect(page.url()).not.toContain(pinNeuf)`, `e2e/specs/r62-pin-verrouillage.e2e.ts:170` ; vu à la seconde passe e2e de D363, `docs/preuves/D363/portes/echec-r62-passe-2.md`). ⇒ **BLOQUE** : rien — mais elle peut faire rougir n'importe quelle passe e2e, de l'ordre d'une chance sur 9 790 (dérivation, non mesurée). ⇒ **COÛT** : du code de test (e2e), une ligne : comparer le PIN au chemin et à la requête de l'adresse, pas à l'adresse entière ; **il compte** (D283) ; la campagne `r62` à rejouer EN ENTIER si sa spec cible est touchée. ⛔ *(D364, 03/12/2026 — **piste du relecteur** (consigne du rang 66, R-7), mot pour mot : « chercher le PIN dans son champ et non dans la page, ou tirer un PIN qui n'apparaît pas dans l'adresse ». Annoté, pas réécrit.)* ⛔ *(D379, 10/12/2026 : **FAIT** — rang 81 : la spec cherche le PIN neuf là où il pourrait fuir (`e2e/fixtures/pin-fuite.ts`), jamais dans les `<style>` ni le port ; **MESURÉ** 57 PIN sur 9 790 avant (≈ 0,58 % par passe), 0 après ; `docs/preuves/D379/`. Annoté, pas réécrit.)*
- [ ] **[INFRA][À ORDONNER PAR KO]** **UN OUTIL QUI MASQUE LE NOM D'UTILISATEUR DANS LA SORTIE D'UN AUDIT ET LA RE-SCELLE** (la faisabilité est MESURÉE, D363 : le masqueur seul casse le sceau, l'audit suivant recompterait 7 915 alertes d'écho ; masquer puis re-sceller par `sceller()` de l'outil, sans le modifier, rend une sortie exclue de l'audit, nom absent). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : un script neuf dans `neutralisation/` (code, il COMPTE, D283) ; deux calibrations à deux bras ; **première utilisation** : vérifier le tri différentiel (`alertes-nouvelles.py`) sur la première sortie masquée (inférence, non mesurée : ses 68 lignes qui portaient le nom y seraient « nouvelles » une fois).
- [ ] **[PRO][PRODUIT][À ORDONNER PAR KO]** **LES LIMITES ÉCRITES DU GESTE DU CALENDRIER** : (a) on ne bloque ni ne débloque une date PASSÉE (l'API écrête la fenêtre à aujourd'hui, `clampWindow` ; « Ma salle » le permet) ; (b) ni plage horaire, ni motif, ni période de plusieurs jours (« Bloquer cette date » = la journée entière, motif nul) ; (c) « Débloquer » lève la période ENTIÈRE, jamais « un seul jour » d'une période. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (une plage et un motif dans le panneau ; lever un jour d'une période = deux écritures : lever puis re-poser, ou un contrat neuf), textes FR et AR, e2e ; **il COMPTE**.
- [ ] **[PRO][À ORDONNER PAR KO]** **LE COÛT D'UNE LECTURE DE LA LISTE DES BLOCAGES À CHAQUE JOUR CHOISI N'EST PAS MESURÉ** (`GET /pro/venues/:id/availability-blocks` sur une fenêtre d'un jour, une fois par clic sur un jour du Calendrier). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : une mesure (réseau et base), et, si elle l'exige, charger les blocages d'un MOIS avec la disponibilité.
- [ ] **[I18N][À ORDONNER PAR KO]** **LES 6 TEXTES ARABES DU CALENDRIER N'ONT ÉTÉ RELUS PAR PERSONNE** (5 clés neuves et la phrase de lecture amendée, `venue.ui.calendar.*`, `docs/preuves/D363/arabe-a-relire.md`). ⇒ **BLOQUE** : la partie arabe du geste. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « UN EMPLOYÉ NE PEUT PLUS BLOQUER UNE DATE (LD-9) » (D362) : **FAIT, rang 65 (D363)**.
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **candidat du rang 66**, pas arbitré ; sa condition « d avant e » reste remplie. ⛔ *(D364 : le rang 66 est « les marques du Calendrier » ; **L36-4e est le candidat du rang 68**, pas arbitré. Annoté, pas réécrit.)*
- « LA SORTIE DE L'AUDIT DE SECRETS PORTE LE NOM D'UTILISATEUR DU POSTE » (D362) : **la faisabilité du masquage est MESURÉE** (oui, à condition de re-sceller) ; l'entrée reste ouverte.

## Reports du 01/12/2026 — rang 64 CLOS, L36-4d : les capacités à l'écran (D362)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D362 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D362/`.

- [x] ⛔ *(D363, 01/12/2026 : **FAIT — rang 65, clos sur le code** : le Calendrier offre « Bloquer cette date » et « Débloquer » à l'employé et au Manager ; ce qui reste est dans « Reports du 01/12/2026 — rang 65 ». Annoté, pas réécrit.)* **[PRO][PRODUIT][À ORDONNER PAR KO]** **UN EMPLOYÉ NE PEUT PLUS BLOQUER UNE DATE (LD-9)** : le serveur le lui permet (capacité agenda, écriture) mais les blocages ne se posent que dans l'étape 4 de « Ma salle », que Q2 (a) lui cache. ⇒ **BLOQUE** : le pilote du personnel si la salle veut qu'un employé bloque des dates. ⇒ **COÛT** : du code Pro (poser les blocages ailleurs, par exemple sur le Calendrier), textes, e2e ; aucun contrat neuf. Décision de Ko.
- [ ] **[PRO][PRODUIT][À ORDONNER PAR KO]** **UN EMPLOYÉ NE CONSULTE PLUS LA FICHE DE SA SALLE** : l'assistant n'a pas de mode lecture (R-8 ; le serveur lui permet de LIRE salle, prix, prestations). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (un mode lecture de l'assistant), e2e.
- [x] ⛔ *(D367 : **FAIT**, rang 69 : le message reste sous la demande après la relecture. Annoté, pas réécrit.)* ⛔ *(D366 : **reste ouverte, et se voit dans les gestes du rang 68** : un « Accepter » refusé pour période bloquée n'affiche aucun message durable — mesuré à la trace, `docs/preuves/D366/construction/e1-trace-reseau.txt` ; question à Ko. Annoté, pas réécrit.)* **[PRO][À ORDONNER PAR KO]** **LA RELECTURE D'UNE LISTE EFFACE LE MESSAGE D'ÉCHEC D'UNE DEMANDE (LD-13)** : `booking-requests-section.tsx`, `run` : l'erreur est posée, la relecture réussie l'efface (le 409 « créneau déjà pris » compris) ; seul le refus de capacité est maintenu depuis D362. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro, un test.
- [ ] **[PRO][À ORDONNER PAR KO]** **LA LIGNE `reservations` DE LA TABLE DES CAPACITÉS NE COMMANDE RIEN (LD-11)** : aucun contrôleur ne la déclare, l'écran « Réservations » se juge par `demandes` au serveur comme à l'écran. ⇒ **BLOQUE** : une décision qui voudrait la changer seule. ⇒ **COÛT** : code API (une déclaration), méthode d'un lot qui touche les capacités.
- [ ] **[TESTS][À ORDONNER PAR KO]** **LA SPEC `r64` NE CLIQUE PAS TOUS LES GESTES D'UN EMPLOYÉ** : « Modifier le devis », le brouillon et « Rendre officiel », la boîte du nom, « Enregistrer sans bloquer ». ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code de test (e2e).
- [ ] **[TESTS][À ORDONNER PAR KO]** **`apps/pro/src/staff/staff-lock.test.tsx` EST INSTABLE SOUS CHARGE, AVANT ET APRÈS D362** (mesuré : au repos 20/20 des deux côtés ; sous charge contrôlée, 3 rouges sur 20 avec le code d'avant `1f55363`, 1 sur 20 avec celui du lot ; deux échecs de plus pendant la session, dont l'arrêt au pré-vol de la campagne `r62` ; `docs/preuves/D362/construction/enquete-lecture.md`). Cause INFÉRÉE : un délai fixe de 25 ms (`laisseRepondre`) au lieu d'attendre l'état. ⇒ **BLOQUE** : peut arrêter une porte `test` ou une campagne (`r62`) sans qu'une ligne ait changé. ⇒ **COÛT** : du code de test (un fichier), puis `neutralize-r62.py` rejoué. ⛔ *(D374, 08/12/2026, forme D302 — **FRÉQUENCE MESURÉE, CAUSE MESURÉE, CORRIGÉE** : sous la charge de la porte COMPLÈTE `pnpm test` (alternée, secteur) : `31c8c3d` 0 échec sur 5, `66e07f2` 2 sur 5 (deux tests différents) ; suite Pro seule : 1 sur 3 (`31c8c3d`, S-297), 0 sur 3 (`66e07f2`) ; fichier SEUL sous 12 boucles CPU occupées : 1 sur 12 (`31c8c3d`), 5 sur 12 (`66e07f2`) ; **passe SEUL au repos**. Cause MESURÉE (sonde, `docs/preuves/D374/staff-lock/sonde/`) : à la sortie de `monteActif`, ni la minuterie d'interrogation ni l'écouteur `focusin` n'étaient posés dans 11 montages sur 1 000 ; 0 sur 1 000 avec `act(async () => {})`. Corrigée par le commit `813a753` (`viderLesEffets` dans `monteActif` et `verrouillePar`, la boîte de « la session a expiré » attendue au lieu d'être lue) : 24 exécutions sous charge vertes sur 24, 12 sur chaque commit, puis cinq portes `test` consécutives vertes. Ce qui RESTE : `expected 1 to be +0` (le nettoyage d'un effet) couvert par la même correction mais NON mesuré par la sonde ; les attentes réelles de 25 ms qui attendent un NON-événement ; la fréquence plus haute vue sur `66e07f2` (p ≈ 0,13) non expliquée. Ne bloque rien. Annoté, pas réécrit.)*
- [ ] ⛔ *(D363, 01/12/2026 : **FAISABILITÉ MESURÉE** — oui sans toucher l'outil d'audit, À CONDITION de RE-SCELLER la sortie après l'avoir masquée : `docs/preuves/D363/faisabilite-masquage-audit.md`. L'entrée reste ouverte : l'écrire en outil est un lot de code. Annoté, pas réécrit.)* **[INFRA][À ORDONNER PAR KO]** **LA SORTIE DE L'AUDIT DE SECRETS PORTE LE NOM D'UTILISATEUR DU POSTE** (68 lignes de contexte tirées de pièces de D359 ; même compte à D360, D361 et D362) alors que la règle de Ko le veut masqué dans toute pièce neuve. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : modifier l'instrument (code, il compte) ; la sortie est scellée. ⛔ *(D364 : hors du rang 66 — « backlog, lot d'outillage plus tard » (consigne, R-7). Annoté, pas réécrit.)*
- [ ] **[I18N][À ORDONNER PAR KO]** **LES 4 CLÉS ARABES NEUVES DE L36-4d N'ONT ÉTÉ RELUES PAR PERSONNE** (`staff.ui.denied.*`, `docs/preuves/D362/arabe-a-relire.md`). ⇒ **BLOQUE** : la partie arabe de L36-4d. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « L36-4d — LES CAPACITÉS À L'ÉCRAN » (D358) : **FAIT, rang 64 (D362)**.
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **sa condition « d avant e » est REMPLIE** ; candidat du rang 65, pas arbitré ⛔ *(D363, 01/12/2026 : le rang 65 est « bloquer une date depuis le Calendrier », AVANT L36-4e ; **L36-4e est le candidat du rang 66**, pas arbitré. Annoté, pas réécrit.)* ; ses gestes de Ko recevront aussi le scénario d du cadrage. ⛔ *(D364 : L36-4e est devenu le candidat du rang 68 — le rang 66 est « les marques du Calendrier ». Annoté, pas réécrit.)*

## Reports du 30/11/2026 — rang 63 CLOS, L36-4c : l'activation par le propriétaire, la seule porte de la couche du personnel (D361)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D361 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D361/`.

- [x] ⛔ *(D369, 05/12/2026 : **FAIT — rang 71, (A)** : `/auth/logout` ferme la session du membre présentée et efface son cookie ; le bras (a) de D361, rejoué tel quel, échoue désormais. Annoté, pas réécrit.)* **[API][IDENTITÉ][À ORDONNER PAR KO]** **ME-15 EST RÉELLE — MESURÉE DANS UN NAVIGATEUR (D361, R-4)** : `POST /auth/logout` du compte de la salle ne ferme pas la session du membre ; si K-16 échoue à « Quitter ce poste », le même compte reconnecté sur le même navigateur ouvre l'application AU NOM du membre précédent, sans PIN (`docs/preuves/D361/me15/lecture-me15.md` : bras (a) la fenêtre, bras (b) le témoin). Écrite en tête des scénarios de Ko. ⇒ **BLOQUE** : la mise en production du personnel (c'est L36-3c, entrée plus bas). ⇒ **COÛT** : celui de L36-3c ; **le bras (a) de la mesure est le rouge tout prêt de ce lot** (il se rejoue par `docs/preuves/D361/me15/jouer-me15.py`).
- [ ] **[I18N][À ORDONNER PAR KO]** **LES 21 CLÉS ARABES NEUVES DE L36-4c N'ONT ÉTÉ RELUES PAR PERSONNE** (`staff.ui.team.*` ; `docs/preuves/D361/arabe-a-relire.md` les liste avec leur français, lues dans les catalogues) ; elles s'ajoutent aux 13 de L36-4b et aux 33 de L36-4a. ⚠ L'avertissement « لا يمكن التراجع عن ذلك… » engage le propriétaire. ⇒ **BLOQUE** : la partie arabe de L36-4c. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code (catalogues).
- [ ] **[PRO][À ORDONNER PAR KO]** **LA SECTION E-MAIL NE SAIT PAS FAIRE VÉRIFIER UNE ADRESSE (LC-14)** : la carte « vérifiez d'abord votre adresse e-mail » de la section « Équipe » renvoie vers la section e-mail, qui ne propose que de CHANGER d'adresse (ce qui repose la vérification à la confirmation) ; aucun bouton « renvoyer le lien de vérification » (`resendVerification` existe dans le client et n'est appelé que par la connexion, l'inscription et la page de vérification). ⚠ Aujourd'hui un compte de salle non vérifié ne peut pas se connecter (`auth.service.ts:278`) : la carte est une précondition défensive (LC-13). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (un bouton, ses textes FR et AR), aucun contrat neuf.
- [ ] **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **UN PIN PERDU AVANT D'ÊTRE NOTÉ NE SE REVOIT PAS ET N'EST PAS RÉÉMIS TANT QU'IL EST VALABLE (LC-18)** — à l'activation (rechargement, départ de la page pendant l'écran du secret, réponse de K-14 perdue) comme à la connexion (LA-18 de D359). Le chemin qui existe : trois PIN faux le verrouillent, puis la connexion par mot de passe en rend un neuf (l'aide permanente le dit). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : un **contrat neuf** (réémettre un PIN sur demande, chemin d'identité, méthode RENFORCÉE) ou un texte de plus à l'écran du secret ; décision de Ko.
- [ ] **[PRO][À ORDONNER PAR KO]** **SOUS UN VERROU, L'APPLICATION REMONTÉE RELIT SES DONNÉES SANS SESSION ET REÇOIT DES 401** (mesuré par la trace de l'e2e `r63`, première passe : après « Verrouiller » sur la page Compte, deux `GET /api/v1/me/deletion-request` en 401 `STAFF_SESSION_REQUIRED` ; `docs/preuves/D361/neutralisation/construction/trace-e1-premiere-lecture.txt`). C'est la conséquence de l'époque qui avance au verrou voulu (L36-4a : l'application est remontée, masquée, pour que la personne suivante la trouve neuve) ; chaque 401 relance l'interrupteur et K-17. Inoffensif (rien n'est montré ni écrit), mais des appels voués au refus. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (ne remonter l'application qu'à l'ouverture, ou suspendre ses lectures sous le verrou), e2e ; **à ordonner par Ko**.
- [ ] ⛔ *(D368, 05/12/2026 : **le lot e est livré** (rang 70) ; les gestes sont écrits dans `docs/preuves/D368/scenarios-ko.md`, dus par Ko. Annoté, pas réécrit.)* **[PRO][IDENTITÉ]** **LES DEUX GESTES DE KO DU LOT b À DEUX MEMBRES (B-8, B-9 de `docs/preuves/D361/scenarios-ko.md`) ATTENDENT LE LOT e** (S-336) : aucun écran ne crée un employé avant L36-4e. ⇒ **BLOQUE** : rien (l'e2e `r62` les joue, l'employé créé par l'API). ⇒ **COÛT** : des gestes de Ko, à la clôture du lot e.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « L36-4c — L'ACTIVATION PAR LE PROPRIÉTAIRE (LA PORTE) » (D358) : **FAIT, rang 63 (D361)**.
- « L36-4d — LES CAPACITÉS À L'ÉCRAN » (D358) : **sa condition « la porte avant d » est REMPLIE** ; candidat du rang 64, pas arbitré. ⛔ *(D362, 01/12/2026 : **FAIT**, rang 64. Annoté, pas réécrit.)*
- « L36-4e — LA GESTION DES MEMBRES » (D358) : **ses gestes de Ko recevront B-8 et B-9 du lot b** (S-336). ⛔ *(D362, 01/12/2026 : sa condition « d avant e » est **REMPLIE** (rang 64 clos) ; candidat du rang 65, pas arbitré ⛔ *(D363 : devenu le candidat du rang 66 — le rang 65 est « bloquer une date depuis le Calendrier » ; annoté, pas réécrit)* ; le scénario d du cadrage s'y jouera aussi. Annoté, pas réécrit.)* ⛔ *(D364 : L36-4e est devenu le candidat du rang 68 — le rang 66 est « les marques du Calendrier ». Annoté, pas réécrit.)*
- « L36-3c — FIN DE SESSION CÔTÉ SERVEUR » (D358) : **le « constat de lecture (non joué) » de ME-15 est MESURÉ** (D361, bras (a) et (b)).
- « LES 13 CLÉS ARABES NEUVES DE L36-4b » (D360) et « LES 33 CLÉS ARABES » (D359) : **21 clés de plus** (L36-4c), non relues.
- « UN PIN RENDU ET JAMAIS LU EST PERDU (LA-18) » (D359) : **le même défaut existe à l'activation** (entrée neuve LC-18 ci-dessus).

## Reports du 30/11/2026 — rang 62 CLOS, L36-4b : le PIN et le verrouillage, à l'écran (D360)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D360 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D360/`.

- [ ] **[I18N][À ORDONNER PAR KO]** **LES 13 CLÉS ARABES NEUVES DE L36-4b N'ONT ÉTÉ RELUES PAR PERSONNE** (`staff.ui.pin.*`, `staff.ui.entry.backToPin` ; `docs/preuves/D360/arabe-a-relire.md` les liste avec leur français) ; elles s'ajoutent aux 33 de L36-4a et aux 24 clés d'erreur existantes (entrée « LES 33 CLÉS ARABES » de D359). ⇒ **BLOQUE** : la partie arabe de L36-4b. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code (catalogues, parité rejouée).
- [ ] **[INFRA][À ORDONNER PAR KO]** **LA MONTÉE DE NODE 22 VERS UNE VERSION PLUS RÉCENTE : UN LOT DÉDIÉ, AVANT LE LANCEMENT, PAS MAINTENANT** (consigne de reprise de Ko du 28/11/2026, point 5). Le poste réinstallé tourne en Node 22.23.5 (`.nvmrc` = 22). ⇒ **BLOQUE** : le lancement. ⇒ **COÛT** : du code et de la configuration (`.nvmrc`, `engines`, l'image de déploiement), les six portes et l'e2e rejouées, une dépendance (Node) ; pas de migration.
- [ ] **[MÉTHODE][TESTS]** **VITEST LANCÉ DEPUIS UN RÉPERTOIRE DONT LA LETTRE DE LECTEUR EST EN MINUSCULE (`c:\…`) CHARGE REACT DEUX FOIS** : tous les tests qui montent `AppProviders` tombent en « Invalid hook call » (`useRef` de `null`) ; depuis `C:\…` ils passent (mesuré sur `staff-gate.test.tsx` : 12 échecs contre 4, ceux attendus ; `docs/preuves/D360/corrections-tests-apres-rouges.txt`). Les portes passent par `git rev-parse --show-toplevel`, qui rend `C:/…` ; **une session dont le répertoire de travail est `c:\…` (l'extension de VS Code) qui lance vitest sans `cd` obtient des rouges sans objet.** ⇒ **BLOQUE** : rien. ⇒ **COÛT** : la note d'environnement est ÉCRITE (`AGENTS.md`, notes du poste de Ko, D360) ; une réparation serait du code de configuration de vitest — **cause NON établie** (inférence : le même fichier résolu sous deux chemins qui ne diffèrent que par la casse de la lettre) ; à ordonner par Ko.
- [ ] **[MÉTHODE]** **LE NOM D'UTILISATEUR DANS LES PIÈCES D'AVANT D360 ET DANS L'HISTORIQUE GIT RESTE** (consigne du rang 62, 1 c, réponse de Ko) : à partir de D360 il est masqué dans toute pièce NEUVE (`docs/preuves/D360/masquage/masquer-utilisateur.py`) ; **les pièces déjà versées ne sont pas retouchées** (D295 : une archive qui ne reproduit plus la sienne) et **l'historique git n'est pas réécrit** (irréversible, et le dépôt est public). ⚠ **Deux entrées ANCIENNES de ce fichier-ci le portent aussi** (des chemins `C:\Users\<nom>\…` cités en clair ; relevé par D360 : la recherche sur `ZWADJ_CONTINUITE.md`, `AGENTS.md` et `ZWADJ_BACKLOG.md` rend 0, 0 et 2) ; ce lot ne les retouche pas (hors de son objet) — à ordonner par Ko avec le reste. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire ; le défaire demanderait une réécriture de l'historique (décision de Ko, irréversible).
- [ ] **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **LA FENÊTRE D'ME-4 N'EST PAS FERMÉE** : entre le retour de focus d'un onglet et la réponse de K-17 (quelques centaines de millisecondes), un clic peut partir au nom du membre AFFICHÉ alors que le serveur l'attribue à un autre membre, connecté depuis un autre onglet ; seules les actions qui journalisent le membre sont concernées (le serveur, lui, juge par la session) ; `r62` E-4 ne la mesure pas. ⇒ **BLOQUE** : rien (écrite au cadrage, LA-17). ⇒ **COÛT** : du code Pro (inerte tant que la relecture n'a pas répondu, ou un en-tête « membre attendu » — un contrat neuf, donc un lot serveur), e2e exigée.
- [ ] **[PRO][TESTS]** **LE COÛT DE L'INTERROGATION DE K-17 N'EST PAS MESURÉ** (un appel toutes les 30 s par onglet visible et par membre identifié, plus un au retour de focus ; S-323 : aucun tant que la couche est éteinte, mesuré par E-5 de `r62`). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire à la mesure (charge de l'API sur un poste à plusieurs onglets).
- [ ] **[PRO][À ORDONNER PAR KO]** **UN PAVÉ DE BOUTONS POUR LE PIN N'EXISTE PAS** (S-324 : le champ ouvre le clavier numérique du système). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : du code Pro (un composant, ses textes FR et AR, la conversion des chiffres déjà pure), e2e exigée — **seulement si Ko le veut après ses gestes du lot c**.
- [ ] **[INFRA]** **LA CAUSE DU BLOCAGE DE LA PREMIÈRE SONDE DE LA LIMITE 2 (26/11/2026) N'EST PAS ÉTABLIE** (`docs/preuves/D360/rouges/blocage-sonde-1.md`) : le battement du journal de Docker s'arrête à 11:31:13 et reprend à 19:32:17 ; mise en veille du poste ou Docker/WSL figé, le journal système qui les départagerait a été perdu avec la réinitialisation. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire ; une reproduction demanderait de remettre le poste sur batterie pendant une e2e (geste de Ko).
- [ ] **[INFRA]** **LA BASE DE DÉVELOPPEMENT DE KO A ÉTÉ PERDUE AVEC LA RÉINITIALISATION DU POSTE (28/11/2026)** : le volume `zwadj_zwadj_pgdata` est neuf, migré et semé par Ko (déclaration de Ko, consigne de reprise) ; ce que l'ancienne base portait n'existe plus — **son contenu n'a jamais été relevé par une session** (règle de D337 : seules ses écritures déclarées sont connues) et **aucune sauvegarde n'est connue de la session**. ⇒ **BLOQUE** : les gestes de Ko qui supposaient l'ancienne base (`docs/preuves/D353/scenarios-ko.md` et suivants) — à rejouer sur la base neuve. ⇒ **COÛT** : un geste de Ko ; une procédure de sauvegarde de la base de développement est **à ordonner par Ko**.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « L36-4b — LE PIN ET LE VERROUILLAGE » (D358) : **FAIT, rang 62 (D360)** ; L36-4c à e restent à ordonner.
- « L36-4c — L'ACTIVATION PAR LE PROPRIÉTAIRE (LA PORTE) » (D358) : **sa dépendance « L36-4a ET L36-4b livrés » est REMPLIE** ; il reste candidat du rang 63, pas arbitré. ⛔ *(D361 : FAIT, rang 63. Annoté, pas réécrit.)*
- « UN PIN RENDU ET JAMAIS LU EST PERDU (LA-18) » (D359) : **L36-4b existe** — le chemin de sortie est maintenant atteignable à l'écran (trois PIN faux, puis le mot de passe, qui rend un PIN neuf) ; un chemin plus court reste à ordonner par Ko.
- « LES PIÈCES VERSÉES PORTENT LE NOM D'UTILISATEUR DU POSTE » (D359) : **RÉPONDUE par Ko** (consigne du rang 62, 1 c) — l'entrée neuve ci-dessus dit ce qui reste.
- « LES TEXTES D'ÉCRAN DU PERSONNEL : ~100 CLÉS » (D358) : **13 clés de plus écrites pour L36-4b** (FR et AR), non relues.
- « LE COÛT DE LA COUCHE ET SES INTERROGATIONS NE SONT PAS MESURÉS » (D358) : **l'interrogation EXISTE maintenant** (rang 62) ; son coût n'est toujours pas mesuré (entrée neuve ci-dessus).

## Reports du 26/11/2026 — rang 61 CLOS, L36-4a : le portillon du personnel par mot de passe (D359)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D359 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D359/`.

- [ ] **[I18N][À ORDONNER PAR KO]** **LES 33 CLÉS ARABES `staff.ui.*` N'ONT ÉTÉ RELUES PAR PERSONNE** (`docs/preuves/D359/arabe-a-relire.md` les liste avec leur français) ; s'y ajoutent les 24 clés d'erreur et de validation de D341 à D356, jamais relues non plus. ⇒ **BLOQUE** : la partie arabe de L36-4a à L36-4e. ⇒ **COÛT** : un geste de Ko (un arabophone) ; ensuite du code (catalogues).
- [ ] **[PRO][IDENTITÉ]** **UN PIN RENDU ET JAMAIS LU EST PERDU (LA-18).** K-15 ouvre la session et pose le cookie AVANT que l'écran du secret soit lu ; une page rechargée avant « Je l'ai noté » laisse un PIN valable que personne n'a vu, et K-15 n'en réémet pas (la règle d'émission de D356). ⇒ **BLOQUE** : ~~rien tant que L36-4b n'existe pas~~ ⛔ *(D360, 30/11/2026 : **L36-4b existe** (rang 62) — le chemin de sortie est atteignable à l'écran : trois PIN faux, puis le mot de passe, qui rend un PIN neuf ; l'entrée ne bloque toujours rien, un chemin plus court reste à ordonner par Ko. Annoté, pas réécrit.)*. ⇒ **COÛT** : le chemin existe (trois mauvais essais verrouillent le PIN, le mot de passe en émet alors un neuf ; K-21) ; un chemin plus court demanderait un contrat (une route qui réémet) — **à ordonner par Ko**.
- [ ] **[PRO]** **UNE PAGE QUI AVAIT ÉCHOUÉ SA LECTURE PENDANT UN VERROU GARDE SON ÉTAT D'ERREUR APRÈS LE DÉVERROUILLAGE** (seule la liste des salles est retentée, S-312). Et **le passage « éteint → entrée » (ME-13) remonte l'application une fois.** ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code Pro, il compte ; e2e ; **à ordonner par Ko**.
- [ ] **[PRO][TESTS]** **K-17 À CHAQUE DÉMARRAGE DE SESSION DE PRO, COUCHE ÉTEINTE COMPRISE : COÛT NON MESURÉ** (au plus deux lectures par montage en développement, vu par l'e2e `r61`). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire à la mesure ; **à ordonner par Ko**.
- [ ] **[MÉTHODE]** **L'AUDIT DE SECRETS (D298) NE LIT QUE `docs/preuves/`** (`neutralisation/audit-secrets.py`, ligne 358) : les fichiers de `apps/`, `e2e/`, `neutralisation/` n'y sont que du corpus de comparaison ; **une phrase du tri « a » de D359 disait le contraire** (corrigée par le tri « b »). Et il dure ≈ 40 minutes, deux fois par lot. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code (l'instrument) ou décision de Ko sur sa portée ; **à ordonner par Ko**.
- [x] ⛔ *(D360, 30/11/2026 : **RÉPONDUE par Ko** (consigne du rang 62, 1 c) — masqué dans toute pièce NEUVE ; les pièces d'avant et l'historique git ne sont pas retouchés : « Reports du 30/11/2026 — rang 62 ». Annoté, pas réécrit.)* **[MÉTHODE]** **LES PIÈCES VERSÉES PORTENT LE NOM D'UTILISATEUR DU POSTE** (la ligne de commande du jeu des rouges : `C:\\Users\\<nom>\\AppData\\…\\pnpm.CMD`), comme celles de D357 (cinq occurrences). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire ; **décision de Ko** (masquer sans casser « octet pour octet »).
- [ ] **[PRODUIT][À ORDONNER PAR KO]** **RÉPONSES DE KO AUX CINQ QUESTIONS DE D358 : DEUX « AVANT LE LANCEMENT ».** Q1 (b) : un lot serveur et ses écrans pour réactiver un membre et changer un rôle (une désactivation reste définitive d'ici là, le nom reste pris). Q4 (b) : un écran `/admin` « réinitialiser le mot de passe d'un Manager » (chemin d'identité, RENFORCÉE, audit) ; **d'ici là Ko est le recours, par SQL manuel, et aucune procédure écrite n'existe** (`UPDATE pro_staff_members`, 0 fichier dans `docs/preuves`). ⇒ **BLOQUE** : le lancement du personnel. ⇒ **COÛT** : deux lots serveur et écrans, chemin d'identité.
- [x] ⛔ *(D369, 05/12/2026 : **FAIT — rang 71, (B)** : la valeur s'appelle `PIN_SECRET_ROTATED`, une migration d'une ligne. Annoté, pas réécrit.)* **[API][IDENTITÉ][À ORDONNER PAR KO]** **L36-3c : UNE VALEUR DE PLUS À `StaffSessionEndReason` / `end_reason` (réponse de Ko du 22/11/2026, migration autorisée, DR8), puis `/auth/logout` ferme la session du personnel et la rotation du secret ferme toutes les sessions.** Entrée existante (D358) : **annotée**, la décision est prise. ⇒ **BLOQUE** : la mise en production du personnel. ⇒ **COÛT** : migration d'une ligne, chemin d'identité, RENFORCÉE.

### Entrées existantes ANNOTÉES par ce lot (D277, les deux sens)

- « L36-4a — LE PORTILLON PAR MOT DE PASSE » (D358) : **FAIT, rang 61 (D359)** ; L36-4b à e restent à ordonner.
- « LES CINQ QUESTIONS DU CADRAGE DE L36-4 » (D358, § 8) : **RÉPONDUES** (Q1 (a)/(b), Q2 (a), Q3 (a), Q4 (a)/(b), Q5 (a)).
- « LES TEXTES D'ÉCRAN DU PERSONNEL : ~100 CLÉS » : **33 clés écrites pour L36-4a** (FR et AR), non relues ; le reste vient avec b à e.
- « le brouillon du parcours sur place ne porte que la salle » (entrée `[PRO][L36-4]`, D346) : **FAIT, rang 61 (R-4)**.

## Reports du 22/11/2026 — rang 60 CLOS, cadrage de L36-4 : les écrans du personnel et du PIN (D358)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D358 de `ZWADJ_CONTINUITE.md` ; cadrage : `docs/preuves/D358/cadrage.md` ; pièces : `docs/preuves/D358/`. Lot documentaire : il ne compte pas.

- [x] ⛔ *(D359, 26/11/2026 : **FAIT — rang 61, clos sur le code** ; ce qui reste est dans « Reports du 26/11/2026 — rang 61 ». Annoté, pas réécrit.)* **[PRO][IDENTITÉ]** **L36-4a — LE PORTILLON PAR MOT DE PASSE** (cadrage D358, § 6.3) : `StaffLayerProvider`, `StaffGate` dans `RequireProSession`, K-17, l'interrupteur unique de 401 `STAFF_SESSION_REQUIRED`, le classement des erreurs, la connexion (K-15), l'écran du secret rendu une fois, le changement de mot de passe (K-18, obligatoire et volontaire), « Verrouiller » et « Quitter ce poste », la clé du brouillon (compte, membre). ⇒ **BLOQUE** : L36-4b à e. **Dépend de** : les réponses de Ko à Q1 à Q5 (surtout Q5 pour b), la ratification de S-294 à S-309. ⇒ **COÛT** : **code Pro, il COMPTE (D283)** ; aucune migration, aucun contrat d'API neuf ; méthode NORMALE et scénarios de Ko (forme C) ; harnais `neutralize-r<N>.py` (les modes ME-1, ME-2, ME-6, ME-10, ME-11, ME-12, ME-16 sont ses cibles) ; e2e exigée (auth) ; **~100 clés FR et AR à écrire** ; **trente fichiers de test montent la coquille** (valeur par défaut `enabled:false`, S-309). Taille **estimée** ≈ 0,6 à 0,9 × ADM-2.
- [x] ⛔ *(D360, 30/11/2026 : **FAIT — rang 62, clos sur le code** ; ce qui reste est dans « Reports du 30/11/2026 — rang 62 ». Annoté, pas réécrit.)* **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **L36-4b — LE PIN ET LE VERROUILLAGE** : le choix du membre sur un poste reconnu et le clavier du PIN (K-23), l'aide « trois essais » permanente, l'écran de verrouillage (l'app montée mais inerte et invisible, la saisie gardée masquée), l'interrogation de K-17 toutes les 30 s et au focus, l'effacement du brouillon quand un autre déverrouille, les chiffres arabo-indiens. ⇒ **BLOQUE** : L36-4c. **Dépend de** : ~~L36-4a, Q5~~ ⛔ *(D359, 26/11/2026 : **L36-4a est FAIT (rang 61) et Q5 est répondue (a)** — plus rien ne l'empêche que l'arbitrage de son rang par le relecteur et Ko. Annoté, pas réécrit.)* ⇒ **COÛT** : **code Pro, il COMPTE** ; aucune migration ; **le premier test écrit rouge d'abord doit prouver que K-17 ne rend aucun membre après dix minutes d'inactivité** (aujourd'hui lu, pas joué) ; e2e exigée ; **gestes de Ko** : l'arabe à 360 px, le gestionnaire de mots de passe ; si Ko veut la méthode RENFORCÉE pour ce lot, c'est sa décision. Taille ≈ 0,5 à 0,7.
- [x] ⛔ *(D361, 30/11/2026 : **FAIT — rang 63, clos sur le code** ; ce qui reste est dans « Reports du 30/11/2026 — rang 63 ». Annoté, pas réécrit.)* **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **L36-4c — L'ACTIVATION PAR LE PROPRIÉTAIRE (LA PORTE)** : la carte « Équipe » de la page Compte (avertissement « cela ne se défait pas », confirmation, précondition e-mail vérifié), K-14, l'écran du secret. ⇒ **BLOQUE** : L36-4d. **Dépend de** : ~~L36-4a ET L36-4b livrés~~ ⛔ *(D360, 30/11/2026 : **REMPLIE** — L36-4a (rang 61) et L36-4b (rang 62) sont livrés ; candidat du rang 63, pas arbitré. Annoté, pas réécrit.)* (« la porte s'ouvre en dernier » : c'est la seule route par laquelle un écran allume la couche), Q3. ⇒ **COÛT** : **code Pro, il COMPTE** ; aucune migration ; e2e exigée ; **le premier lot après lequel un pro réel peut allumer la couche**. Taille ≈ 0,2 à 0,3.
- [x] ⛔ *(D362, 01/12/2026 : **FAIT — rang 64, clos sur le code** ; ce qui reste est dans « Reports du 01/12/2026 — rang 64 ». Annoté, pas réécrit.)* **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **L36-4d — LES CAPACITÉS À L'ÉCRAN** : la table « entrée → capacité » côté Pro lue par `peut()`, une garde de source contre les déclarations du serveur, ce que Ko choisit à Q2, le message du 403 comme un refus. ⇒ **BLOQUE** : L36-4e (un employé ne doit pas pouvoir exister avant). **Dépend de** : ~~Q2~~ ⛔ *(D359, 26/11/2026 : **Q2 est répondue (a)** — les entrées sont CACHÉES à l'employé. Annoté, pas réécrit.)* ⇒ **COÛT** : **code Pro, il COMPTE** ; **première tâche : relever, écran par écran, les actions d'écriture de salle, prix et prestations dans les écrans qu'un employé ouvre** (calendrier, demandes, tableau de bord : non fait au cadrage) ; aucune migration. Taille ≈ 0,3 à 0,5. ⛔ *(D361, 30/11/2026 : sa condition « la porte avant d » est **REMPLIE** — L36-4c est livré (rang 63) ; candidat du rang 64, pas arbitré. Annoté, pas réécrit.)*
- [x] ⛔ *(D368, 05/12/2026 : **FAIT — rang 70, clos sur le code** ; ce qui reste est dans « Reports du 05/12/2026 — rang 70 ». Annoté, pas réécrit.)* ⛔ *(D367, 04/12/2026 : le rang 69 est « le message d'un refus reste à l'écran » ; **L36-4e est le candidat du rang 70**, pas arbitré. Annoté, pas réécrit.)* ⛔ *(D366, 04/12/2026 : le rang 68 est « Accepter juge la même heure » ; **L36-4e est le candidat du rang 69**, pas arbitré. Annoté, pas réécrit.)* **[PRO][IDENTITÉ][À ORDONNER PAR KO]** **L36-4e — LA GESTION DES MEMBRES** : la liste (K-19), la création (K-20), la réinitialisation (K-21), la désactivation (K-22), le secret rendu une fois (mot de passe temporaire, échéance en date d'Alger), les confirmations, « Changer mon mot de passe ». ⇒ **BLOQUE** : le pilote du personnel (la salle ne peut pas créer d'employé sans lui). **Dépend de** : L36-4d, ~~Q1~~ ⛔ *(D359, 26/11/2026 : **Q1 est répondue (a) pour le pilote, (b) avant le lancement** — la réactivation et le changement de rôle sont une entrée de « Reports du 26/11/2026 — rang 61 ». Annoté, pas réécrit.)* ⇒ **COÛT** : **code Pro, il COMPTE** ; aucune migration ; e2e ; scénario de Ko « créer, noter, réinitialiser, désactiver, dernier Manager ». Taille ≈ 0,5 à 0,7. ⛔ *(D361 : ses gestes de Ko recevront B-8 et B-9 du lot b — S-336, `docs/preuves/D361/scenarios-ko.md`. Annoté, pas réécrit.)* ⛔ *(D362, 01/12/2026 : sa condition « d avant e » est **REMPLIE** ; candidat du rang 65, pas arbitré ⛔ *(D363 : devenu le candidat du rang 66 — le rang 65 est « bloquer une date depuis le Calendrier » ; annoté, pas réécrit)* ; le scénario d du cadrage s'y jouera aussi. Annoté, pas réécrit.)* ⛔ *(D364 : L36-4e est devenu le candidat du rang 68 — le rang 66 est « les marques du Calendrier ». Annoté, pas réécrit.)*
- [x] ⛔ *(D369, 05/12/2026 : **FAIT — rang 71**, (A) et (B). Annoté, pas réécrit.)* **[API][IDENTITÉ][À ORDONNER PAR KO]** **L36-3c — FIN DE SESSION CÔTÉ SERVEUR : `/auth/logout` FERME LA SESSION DU PERSONNEL (M13, ME-15) ET LA ROTATION DU SECRET FERME TOUTES LES SESSIONS (réponse de Ko du 22/11/2026, D358).** Constat de lecture (non joué) ⛔ *(D361, 30/11/2026 : **MESURÉ dans un navigateur** — la fenêtre est réelle, `docs/preuves/D361/me15/lecture-me15.md`. Annoté, pas réécrit.)* : `POST /auth/logout` ne ferme aucune session du personnel et n'efface pas `zwadj_ss` ; qui ouvre le même compte commun sur ce navigateur dans les dix minutes agit en tant que le membre précédent, sans PIN. Réponse de Ko pour la rotation : OUI, « sans migration ». ⛔ **Réserve de la lecture adverse (LA-13) : `end_reason` est un type à CINQ valeurs (`IDLE`, `LOGOUT`, `DISABLED`, `PASSWORD_CHANGED`, `PIN_LOCKED`) ; aucune ne dit « rotation ».** Réemployer une valeur ferait mentir le journal ; en ajouter une est une migration (DR8, décision de Ko). ⇒ **BLOQUE** : **la mise en production du personnel** (pas les écrans). ⇒ **COÛT** : **code API, il COMPTE**, **chemin d'identité, méthode RENFORCÉE**, essais d'intégration par entrelacement forcé ; **migration possible** (la valeur de fin) ; le script `staff:rotate-pins` est touché. ⛔ *(D357 : l'entrée « LA ROTATION DU SECRET NE MET PAS FIN AUX SESSIONS OUVERTES (S-287) » plus haut est la même question : sa réponse est celle de Ko ci-dessus.)*
- [x] ⛔ *(D359, 26/11/2026 : **RÉPONDUES** par Ko (Q1 (a)/(b), Q2 (a), Q3 (a), Q4 (a)/(b), Q5 (a)) ; les deux « avant le lancement » sont des entrées de « Reports du 26/11/2026 — rang 61 ». Annoté, pas réécrit.)* **[PRODUIT]** **LES CINQ QUESTIONS DU CADRAGE DE L36-4 (D358, § 8).** Q1 réactivation et changement de rôle (recommandation : pas pour le pilote, un lot serveur avant le lancement) · Q2 ce que voit un employé (recommandation : les entrées cachées, y compris la lecture de la salle) · Q3 l'activation (recommandation : section « Équipe » de la page Compte, sans retour) · Q4 le recours d'un Manager seul (recommandation : vous, en SQL, pour le pilote ; un écran admin avant le lancement) · Q5 l'inactivité (recommandation : seulement les appels au serveur). ⇒ **BLOQUE** : le cadrage du rang 61. ⇒ **COÛT** : documentaire ; chaque option qui demande un contrat neuf se range dans un lot serveur (chemin d'identité, RENFORCÉE).
- [ ] **[I18N][À ORDONNER PAR KO]** **LES TEXTES D'ÉCRAN DU PERSONNEL : ~100 CLÉS À ÉCRIRE EN FR ET EN AR, DONT LA RELECTURE ARABE.** Aujourd'hui 24 clés `staff.*`, toutes d'erreur ou de validation (M07) : zéro clé d'écran. ⇒ **BLOQUE** : L36-4a à e pour leur partie arabe. ⇒ **COÛT** : **code** (catalogues, parité à rejouer) ; relecture par un arabophone (geste de Ko).
- [ ] **[TESTS][PRO][À ORDONNER PAR KO]** **LE COÛT DE LA COUCHE ET SES INTERROGATIONS NE SONT PAS MESURÉS** (un appel K-17 au démarrage de chaque session de pro, couche éteinte comprise ; un par 30 s et par onglet visible, S-297). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire à la mesure (compteur de requêtes de l'e2e).


## Reports du 21/11/2026 — rang 59 CLOS, deux finitions du PIN : le haché lié au membre et la rotation du secret par effacement (D357)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D357 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D357/`. **Une entrée du rang 58 est FERMÉE par ce lot** (la rotation du secret, cochée et annotée à sa place).

- [x] ⛔ *(D369, 05/12/2026 : **FAIT — rang 71, (B)** : la rotation ferme toutes les sessions vivantes par `PIN_SECRET_ROTATED`. Annoté, pas réécrit.)* **[API][IDENTITÉ][À ORDONNER PAR KO — LA QUESTION DU RAPPORT DE D357]** **LA ROTATION DU SECRET NE MET PAS FIN AUX SESSIONS OUVERTES (S-287, D357).** `pro_staff_sessions` ne dit pas comment une session a été ouverte (`end_reason` dit comment elle a FINI) : le script d'effacement ne peut donc pas viser « les sessions ouvertes par PIN ». Une session déjà ouverte vit jusqu'à 10 minutes d'inactivité ou 12 heures, et n'a pas besoin du PIN. ⇒ **BLOQUE** : rien aujourd'hui ; une rotation après une fuite de secret, si l'on veut aussi fermer les sessions. ⇒ **COÛT** : **migration** (une colonne, DR8 — décision de Ko), **code** (compte, D283), chemin d'identité (méthode RENFORCÉE). ⛔ *(D358, 22/11/2026 : **RÉPONDUE PAR KO : OUI, mais SANS migration** (consigne du rang 60, 1 c) — le script révoquera TOUTES les sessions du personnel ; **réserve de la lecture adverse (LA-13) : `end_reason` n'a aucune valeur « rotation »** ; l'entrée « L36-3c » des reports du 22/11/2026 la porte, avec la décision DR8 qui reste à Ko. Annoté, pas réécrit.)*
- [ ] **[API][IDENTITÉ][À ORDONNER PAR KO]** **LA ROTATION EN PRODUCTION, SA DURÉE ET SON REJEU PAR UN HUMAIN NE SONT PAS MESURÉS (D357).** Le script est joué par les tests d'intégration contre `zwadj_test` (sous-processus : arguments, confirmation, codes de sortie, effacement, une ligne) ; aucun déploiement n'existe ; aucun humain ne l'a joué sur une base avec des membres. ⇒ **BLOQUE** : le lancement du personnel en production. ⇒ **COÛT** : une mesure sur une base de la taille cible ; documentaire si elle ne change rien.
- [ ] **[API][IDENTITÉ][P3]** **UN IDENTIFIANT DE MEMBRE EN MAJUSCULES S'ÉCRIT TEL QUEL DANS `entity_id` DES LIGNES `staff.pin_login_failed` ET `staff.pin_lock` (D357, relevé par LECTURE, NON MESURÉ).** Le schéma de K-23 et `::uuid` acceptent un UUID en majuscules ; `recordPinFailure` transmet `input.memberId` (la chaîne du corps) à l'audit, alors que le haché, lui, utilise `member.id` lu en base (cible S-5 de r59). Les lignes `staff.pin_login` (identifiant lu en base) ne sont pas touchées. ⇒ **BLOQUE** : rien ; une requête « qui a fait quoi » par `entity_id` raterait ces lignes. ⇒ **COÛT** : **code** (compte), une ligne par site (`input.memberId` → l'identifiant lu), une mesure d'intégration d'abord.
- [ ] **[TESTS][MÉTHODE][À ORDONNER PAR KO]** **`neutralize-r59.py` EST FABRIQUÉ PAR UN CONSTRUCTEUR QUI LIT `neutralize-r58.py`** (chaîne : r58 ← r57 ← r56 ← r44). Même entrée que D354, D355 et D356 : une correction du moteur ne se propage pas sans reconstruire. **Et `neutralize-r58.py` PÉRIME SES ANCRES ET SES TITRES À CHAQUE LOT QUI TOUCHE LE HACHEUR OU LE SERVICE** (onze ancres et quatre titres au rang 59 ; vingt ancres au rang 58) : une cible dont le titre de test a changé se lit « muette » alors que la mutation mord (SANS-TITRE) — le même défaut de FORME que D356 avait relevé. ⇒ **BLOQUE** : rien (rejouée en entier à chaque lot). ⇒ **COÛT** : **documentaire** pour la note ; un titre dérivé plutôt que copié serait du **code** de harnais (compte).
- [ ] **[TESTS][INFRA][P3]** **UN AUDIT DE SECRETS COÛTE ~38 MINUTES ET NE SE RÉPÈTE PAS À LA LÉGÈRE (D357 : trois audits, 31 à 38 min chacun).** Chaque versement de pièces en exige un (D298) ; le lot en a donc passé ~2 heures. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** d'outil (un audit différentiel limité aux fichiers neufs serait un instrument concurrent, à écarter ou à mesurer) ; à ordonner par Ko.
- [ ] **[TESTS][DOC][P3]** **LES JOURNAUX DE CAMPAGNE DE `r44`, `r56`, `r57` ET `r58` NE SONT PAS VERSÉS** (seules leurs sorties de campagne le sont ; les 61 journaux de `r59` le sont, masqués). Le motif de D356 (198 journaux de r58) n'a pas été reproduit pour les campagnes rejouées. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** (pièces).


## Reports du 21/11/2026 — rang 58 CLOS, L36-3b : le PIN du personnel côté serveur (D356)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D356 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D356/`. **Une entrée du rang 57 est FERMÉE par ce lot** (`quote.promote` n'écrit pas `actor_member_id`, S-260) ; elle est cochée et annotée à sa place. **L'entrée de l'intermittence de `Reflector` reçoit une annotation ADDITIVE** (elle n'est pas revenue pendant ce lot).

- [x] **[API][IDENTITÉ][À ORDONNER PAR KO]** **LA ROTATION DU SECRET DU PIN NE RÉÉMET PAS LES PIN (S-277, D356).** Faire tourner `STAFF_PIN_HMAC_SECRET` invalide tous les PIN stockés (ils ne se vérifient plus), mais la connexion par mot de passe n'émet un PIN que s'il est absent, expiré ou verrouillé : un PIN non expiré est « valable » pour la base. Les membres restent avec un PIN qu'aucun ne peut taper jusqu'à ce qu'un Manager réinitialise leur mot de passe (K-21 efface le PIN) ou que l'échéance de 90 jours passe. **Écrit, non mesuré** (le commentaire de `env.ts` le dit, le geste de Ko aussi). ⇒ **BLOQUE** : toute rotation du secret en production ; avant le lancement. ⇒ **COÛT** : **code**, **compte** (D283), chemin d'identité (méthode RENFORCÉE) ; un moyen de dire à la base « ce PIN n'a pas été haché avec le secret courant » (une colonne : migration, DR8) ou d'effacer tous les PIN à la rotation (un geste de mise en service, sans code). ⛔ *(D357, 21/11/2026 : **FAIT** — rang 59, R-2 : la rotation se fait par EFFACEMENT, `pnpm --filter @zwadj/api run staff:rotate-pins` (`--dry-run`, `--confirmer <nom de la base>`), procédure `docs/preuves/D357/rotation-secret-pin-ko.md`. Il reste, au rapport du rang 59 : la fin des sessions ouvertes (colonne, migration), la rotation en production non mesurée. Annoté, pas réécrit.)*
- [ ] **[API][IDENTITÉ][À ORDONNER PAR KO]** **LE RECOURS D'UN MANAGER SEUL, LA RÉACTIVATION, LE CHANGEMENT DE RÔLE, ET LE DÉBLOCAGE D'UN PIN PAR UN AUTRE QUE LE MOT DE PASSE (R-8, D356).** Un Manager qui oublie son mot de passe ET dont le PIN est verrouillé n'a aucun recours dans l'API (SQL manuel). Le nom d'un membre désactivé reste pris. Inchangé par ce lot. ⇒ **BLOQUE** : le lancement du personnel en production ; L36-4 (les écrans) en dépend pour ce qu'ils offrent. ⇒ **COÛT** : **code**, compte, chemin d'identité, probablement une migration.
- [ ] **[API][MESURE][À ORDONNER PAR KO]** **LE COÛT DE LA COUCHE ACTIVÉE N'EST TOUJOURS PAS MESURÉ, ET UN CALCUL DE HMAC ET UNE TRANSACTION DE PLUS PAR CONNEXION S'Y AJOUTENT (D356).** Aucun budget n'est écrit. ⇒ **BLOQUE** : rien ; avant le lancement. ⇒ **COÛT** : une mesure sur un serveur de la taille cible ; documentaire si elle ne change rien.
- [ ] **[API][SÉCURITÉ][À ORDONNER PAR KO]** **UN PIN FAIBLE HORS DE LA LISTE FERMÉE N'EST PAS ÉVALUÉ ; LA LISTE (210 SUR 10 000) EST LE CHOIX DE LA CONSIGNE, PAS UNE MESURE DU RISQUE (D356).** Le PIN est tiré par le serveur : le membre ne le choisit pas, donc ce risque est celui du tirage et du compteur (trois essais, verrou), pas d'un PIN prévisible. Un PIN de quatre chiffres reste dans un espace de 10 000 valeurs : sa sûreté est le compteur ET le secret HMAC ET l'appareil reconnu. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire (une analyse de risque).
- [ ] **[TESTS][MÉTHODE][À ORDONNER PAR KO]** **LES CAMPAGNES EXISTANTES PÉRIMENT LEURS ANCRES À CHAQUE LOT QUI TOUCHE LE MAGASIN DU PERSONNEL : VINGT ANCRES ET DEUX MUTATIONS RÉVISÉES PAR D356 (r44 : 11 + A-31, r56 : 5, r57 : 4 + A-5).** Cause répétée : une ancre `membre === undefined` ou `AND status = 'ACTIVE'` devient ambiguë dès qu'une SECONDE méthode (`openSessionByPin`) reçoit le même texte. Une ancre qui n'est plus unique est attrapée au DÉPART (« ARBRE NON CONFORME ») ; **une ancre qui reste unique mais change de SITE** (A-5, A-31) est attrapée seulement quand la mesure rougit pour une AUTRE raison — c'est ce qui l'a fait trouver, pas une règle. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** de test (compte), pas de chemin de l'argent ; une vérification « le test qui doit rougir est bien celui du site visé » ajoutée au moteur.
- [ ] **[TESTS][MÉTHODE]** **`neutralize-r58.py` A ÉTÉ FABRIQUÉ PAR UN CONSTRUCTEUR QUI LIT `neutralize-r57.py`** (lui-même fabriqué depuis r56, lui-même depuis r44). Même entrée que D354 et D355 : une correction du moteur ne se propage pas sans reconstruire. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** ; **à ordonner par Ko**.
- [ ] **[TESTS][INFRA][À ORDONNER PAR KO]** **`migration-non-empty.int-spec.ts` A ROUGI UNE FOIS (`DROP DATABASE … statement_timeout 20 s`) PENDANT UNE SUITE D'INTÉGRATION CONCURRENTE DE L'AUDIT DE SECRETS** (durée de la suite : 13 min 36 s). Rejoué seul : vert ; aux portes : vert. **Hypothèse non mesurée** : la charge de la machine. ⇒ **BLOQUE** : rien ; peut faire rougir une porte. ⇒ **COÛT** : **code** de test si le délai de 20 s est jugé trop serré (compte) ; sinon aucun.
- [ ] **[DOC][P3]** **L'AUDIT DE SECRETS « b » A PARCOURU UN FICHIER DE PLUS QUE LE DISQUE N'EN PORTE (écart de −1, NON ÉLUCIDÉ, `docs/preuves/D356/tri-audit-d356b.txt` — **le MÊME écart à l'audit « c »** (`tri-audit-d356c.txt`) : il persiste, l'hypothèse d'un fichier temporaire est affaiblie).** ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** ; à instruire au prochain versement qui porte un audit.
- [ ] **[TESTS][DOC][P3]** **LE TITRE « CINQ variables exigées explicitement » DE `env.spec.ts` N'EST PLUS EXACT** : la liste `PROD_REQUIRED_EXPLICIT` a une entrée de plus avec `STAFF_PIN_HMAC_SECRET`. Titre seul ; les assertions, elles, ont été mesurées (cibles V-2 et V-3). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** de test (compte), une ligne.
- [ ] **[API][IDENTITÉ]** **CE QUE LE PIN NE COUVRE PAS, ÉCRIT POUR NE PAS SE LIRE COMME TENU (D356).** (1) **personne ne LIT** le journal du PIN ; (2) **aucun écran** ne rend le PIN ni ne le saisit (L36-4) : l'invariant « le PIN est rendu UNE fois » n'est mesuré qu'à la réponse de l'API, pas à l'écran ; (3) **une ligne écrite après la réservation** (`staff.pin_login_failed`) peut se perdre si le processus s'arrête entre les deux (le compteur, lui, est juste — la même limite que le mot de passe) ; (4) **K-23 ne rend pas `no-store`** (la réponse ne porte pas de PIN) ; (5) **le garde ne relit toujours pas le rôle en base** pour un ADMIN (D321). ⇒ **BLOQUE** : L36-4 pour (2). ⇒ **COÛT** : documentaire.

## Reports du 20/11/2026 — rang 57 CLOS, les restes de L36-3a-2 : une connexion ne survit plus à une réinitialisation, le journal des fiches client (D355)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D355 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D355/`. **Deux entrées du rang 56 sont FERMÉES par ce lot** (« Reports du 19/11/2026 — rang 56 », les deux premières : le défaut croisé de la connexion, l'audit des fiches) ; elles sont cochées et annotées à leur place, rien n'est effacé.

- [ ] **[INFRA][TESTS][À ORDONNER PAR KO — LA QUESTION DU RAPPORT DE D355]** ⚠ **L'INJECTION DE `Reflector` ÉCHOUE PAR INTERMITTENCE À L'AMORÇAGE DE L'APPLICATION D'INTÉGRATION ; LA CAUSE N'EST PAS ÉLUCIDÉE (D355).** `createTestApp()` a rendu, cinq lancements de suite (19/11/2026, 21:58 → 22:01) puis jamais plus sur une dizaine, « Nest can't resolve dependencies of the JwtAuthGuard (JwtService, ?) … argument Reflector at index [1] » — toutes les suites du fichier « skipped », aucune assertion jouée. **Mesuré** : le code de production du lot n'est pas en cause (douze fichiers à l'empreinte identique avant et après la fenêtre, bissectés par groupe, par paire et en entier), ni l'ordre des imports de la spec ; une seule copie de `@nestjs/core` dans le magasin pnpm. **Lu, INFÉRENCE non mesurée** : `vite-node` 3.2.4, `isValidNodeImport` (`server.mjs`, lignes 112 à 128), rend « inline » sur toute exception de lecture ou d'analyse et le résultat est mis en cache pour le lancement. **Essayé et NON reproduit** : forcer l'inline du fichier qui définit `Reflector`. Un processus lourd (l'audit de secrets du lot) lisait l'arbre pendant la fenêtre — **corrélation**, pas cause (il lisait aussi pendant les réussites suivantes). ⇒ **BLOQUE** : la fiabilité de `test:int` (un rouge qui n'est pas du code) ; rien d'autre. ⇒ **COÛT** : **code de configuration de test (compte, D283)** : `apps/api/vitest.config.int.ts` ; une piste **non essayée**, forcer l'externalisation de `@nestjs/*` (`server.deps.external`), qui court-circuite la décision lue ; une mesure à refaire avec l'état de la machine relevé PENDANT une fenêtre ; pas de migration, pas de contrat. Pièces : `docs/preuves/D355/intermittence/`. ⛔ *(D356, 21/11/2026 — annotation ADDITIVE : elle **DORT** (réponse de Ko, consigne du rang 58, 1 e) ; **elle n'est pas revenue** pendant ce lot — la suite d'intégration complète (63 fichiers) et les campagnes `--int` ont été jouées sans cette erreur d'amorçage ; aucune trace à verser ; rien n'a été commité dans la configuration d'intégration.)*
- [x] **[API][IDENTITÉ][À ORDONNER PAR KO]** **`quote.promote` N'ÉCRIT PAS `actor_member_id` (S-260).** La ligne d'audit de la promotion d'un devis (D339) date d'avant la couche du personnel : elle porte le compte commun, pas le membre qui a promu. DR5 dit « toute action de personnel » ; la liste entre parenthèses est-elle limitative ? Relevé par la carte du journal de DR5 (`docs/preuves/D355/carte-journal-dr5.md`), **non corrigé** (« un défaut croisé se rapporte »). ⇒ **BLOQUE** : la traçabilité « qui a promu ce devis » dès qu'un client réel active la couche. ⇒ **COÛT** : **code (compte)** ; `quote-store.prisma.ts` (`promouvoir`) et son service, le contrôleur ; changement de statut d'un devis côté serveur = **méthode RENFORCÉE** (D325) ; chemin d'identité ; pas de migration (la colonne existe) ; mêmes gardes que D355 (la ligne passe par un constructeur pur, l'échec forcé). ⛔ *(D356, 21/11/2026 : **FERMÉE** — rang 58, R-6 : `quote.promote` porte `actor_member_id` (le membre dont la session a passé le garde ; `NULL` couche éteinte) ; la promotion ne change pas ; 4 tests d'intégration, cibles Q-1 à Q-3. Réponse de Ko (consigne, 1 d) : toute ligne EXISTANTE écrite par une action de personnel porte le membre. Annoté, pas réécrit.)*
- [ ] **[API][IDENTITÉ]** **LE JOURNAL DES FICHES : CE QU'IL NE COUVRE PAS, ÉCRIT POUR NE PAS SE LIRE COMME TENU (D355).** (1) **personne ne LIT le journal** : aucun écran, aucune route (la liste « qui a fait quoi » est du lot L36-5 ou d'un écran du personnel) ; (2) **une fiche écrite hors de l'API** (accès direct à la base, DBeaver) n'est pas journalisée — la carte ne couvre que le code de production de l'API ; (3) **K-3b journalise les champs ENVOYÉS, pas ceux qui ont réellement changé** (renvoyer la même valeur écrit une ligne) ; (4) **le coût d'une transaction de plus sur K-2 et K-3 n'est pas mesuré** ; (5) **la conversion d'un devis et le parcours sur place n'écrivent aucune fiche** (S-256) — si un jour ils en écrivent une, la garde de SOURCE (`client-record-writes.spec.ts`) rougit. ⇒ **BLOQUE** : rien aujourd'hui ; la traçabilité demandée par un client réel (point 1). ⇒ **COÛT** : (1) **code** (une route de lecture = un NOUVEAU contrat d'API, « s'arrêter et demander ») ; (3) **code (compte)**, une comparaison avant/après sous le verrou de K-3b ; (4) **documentaire** si c'est une mesure ; **à ordonner par Ko**.
- [ ] **[TESTS][MÉTHODE]** **`verifier-harnais.py` NE LIT PAS LES HARNAIS D'UN FORMAT ANCIEN (`s10b`, `booking-status`).** Joué par D355 sur les huit harnais que le lot touche, il a rendu `TypeError: tuple indices must be integers or slices, not str` sur `s10b` : ces deux harnais déclarent leurs cibles en tuples, non par `cible(...)`. Ils ne se vérifient donc que **en étant joués** (leur ancre périmée s'y arrête en « ERREUR DE SCRIPT »). ⇒ **BLOQUE** : rien (ils ont été joués, 20 sur 20 et 3 sur 3). ⇒ **COÛT** : **documentaire** (une note) ; l'instrument est une pièce de D354 : un instrument et la pièce qu'il a produite se corrigent ensemble ou pas du tout (D295) ; **à ordonner par Ko**.
- [ ] **[DOC][P3]** **`neutralisation/neutralize-r57.py` A ÉTÉ FABRIQUÉ PAR UN CONSTRUCTEUR QUI LIT `neutralize-r56.py`, lui-même fabriqué depuis `neutralize-r44.py`.** Même entrée que celle de D354 : une correction du moteur de `r44` ou de `r56` ne se propage pas à `r57` sans le reconstruire. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** ; **à ordonner par Ko**.

## Reports du 19/11/2026 — rang 56 CLOS, L36-3a-2 : le personnel et ses capacités côté serveur (D354)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D354 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D354/`.

- [x] **[API][IDENTITÉ][À ORDONNER PAR KO]** ⛔ *(D355, 20/11/2026 : **FAIT** — rang 57 (D355), R-1 : le check-and-set d'`openSession` porte le hachage lu à la réservation (un seul endroit, que le PIN réutilisera) ; mesuré rouge d'abord par quatre chemins dont la route (200 là où 401), puis vert par un entrelacement forcé sur PostgreSQL réel. Cochée, pas effacée ; le texte qui suit dit ce qui était vrai AVANT.)* ⚠ **UNE CONNEXION DONT LE MOT DE PASSE A ÉTÉ VÉRIFIÉ AVANT UNE RÉINITIALISATION OUVRE UNE SESSION APRÈS ELLE (défaut croisé trouvé par D354, MESURÉ, non corrigé).** `StaffSessionService.login` enchaîne : chercher le membre → RÉSERVER la tentative → VÉRIFIER le mot de passe (argon2) → `openSession`, dont le check-and-set ne conditionne que `status = 'ACTIVE'` et la salle — **jamais le hachage lu à la réservation**. Entre la vérification et `openSession`, une réinitialisation (K-21) ou un changement de mot de passe (K-18) remplace le hachage et met fin à TOUTES les sessions et appareils ; la connexion qui avait vérifié l'ANCIEN mot de passe ouvre alors une session que rien n'a révoquée. **Mesuré** (`docs/preuves/D354/mesures/`, la séquence jouée au niveau du magasin, avec la vraie route K-21 pour l'événement intercalé, sur PostgreSQL réel) : `openSession` rend `ok = true` APRÈS la réinitialisation, **1 session vivante**. ⚠ La mesure ne dit PAS la fréquence en production : la fenêtre est celle d'un `argon2` (de l'ordre d'une centaine de millisecondes) et exige de connaître l'ancien mot de passe — c'est exactement le cas qu'une réinitialisation de sécurité veut fermer (un employé parti, un mot de passe divulgué). ⇒ **BLOQUE** : le premier client réel qui active la couche (une réinitialisation doit couper l'ancien mot de passe, sans fenêtre) ; rien d'autre. ⇒ **COÛT** : **code (compte, D283)** ; chemin d'identité, méthode RENFORCÉE ; fichiers `apps/api/src/staff/staff-store.prisma.ts` (le check-and-set d'`openSession` conditionné au hachage rendu par la réservation), `staff-store.types.ts`, `staff-session.service.ts` et leurs specs ; **pas de migration, pas de contrat d'API neuf** (le même 401 `STAFF_INVALID_CREDENTIALS`) ; une course à mesurer sur PostgreSQL réel (entrelacement forcé par `row-lock.ts`) ; e2e : non exigée.
- [x] **[PRODUIT][À ORDONNER PAR KO — LA QUESTION DU RAPPORT DE D354]** ⛔ *(D355, 20/11/2026 : **FAIT** — rang 57 (D355), R-2 : Ko a répondu OUI à la question du rapport ; les quatre écritures d'une fiche écrivent chacune UNE ligne `audit_logs` dans leur transaction. Cochée, pas effacée ; le texte qui suit dit ce qui était vrai AVANT.)* **L'AUDIT DES FICHES CLIENT N'EST PAS ÉCRIT (S-240).** La consigne (R-6) dit « L'audit des fiches (DR5, S-108) » puis décrit des actions du PERSONNEL (« chaque création, réinitialisation et désactivation, acteur = le membre Manager ») ; le cadrage (§ 5.5, « lot 2 ») y met en plus « les lignes d'audit « création et modification de fiche » » dans `apps/api/src/clients/pro-clients.service.ts` — du code du rang 41, déjà livré. **Lecture de la session : l'audit livré est celui des trois actions du personnel** (`staff.member_create`, `staff.member_reset_password`, `staff.member_disable`, dans la transaction, le Manager pour acteur) ; **le service des fiches n'est pas touché**. ⇒ **BLOQUE** : rien tant que la couche du personnel reste éteinte ; la traçabilité des modifications de fiches au premier client réel qui en a besoin. ⇒ **COÛT** : **code (compte)** ; `pro-clients.service.ts` et la transaction de la création de fiche (rang 41) ; chemin d'identité, méthode RENFORCÉE ; une `audit_logs` par création et par modification, **sans nom, numéro ni e-mail** (D349) ; pas de migration ; **si Ko répond « oui » : un rang**.
- [ ] **[PRODUIT][À ORDONNER PAR KO]** ⚠ **UNE DÉSACTIVATION EST DÉFINITIVE, ET LE RÔLE D'UN MEMBRE NE SE CHANGE PAS : IL N'EXISTE NI RÉACTIVATION NI CHANGEMENT DE RÔLE.** Relevé en écrivant K-22 (la consigne, R-8, laisse le changement de rôle hors lot « si la mesure le montre utile ») : l'unicité du nom de compte est `UNIQUE (pro_profile_id, account_name_key)` — **non partielle**, donc le nom d'un membre désactivé reste PRIS (409 `STAFF_ACCOUNT_NAME_TAKEN`) ; un Manager qui a désactivé la mauvaise personne, ou créé un employé qui devait être Manager, ne peut ni la réactiver ni la recréer sous le même nom — il doit choisir un autre nom. ⇒ **BLOQUE** : les écrans du personnel (L36-4), qui montreront un bouton « désactiver » sans retour. ⇒ **COÛT** : **code (compte)** ; deux routes ou une (réactiver / changer le rôle) = **un NOUVEAU contrat d'API (« s'arrêter et demander »)** ; un index partiel sur le nom serait une migration (DR8, à Ko) ; chemin d'identité, méthode RENFORCÉE ; l'invariant « jamais zéro Manager » s'applique aussi au changement de rôle.
- [ ] **[API][SÉCU]** ⚠ **LE COÛT D'UN `argon2` PAR CRÉATION ET PAR RÉINITIALISATION EST BORNÉ PAR LE LIMITEUR PAR DÉFAUT, PAS PAR UNE LIMITE PROPRE (limite écrite, `regle-portes.md` § 7).** K-20 et K-21 hachent un mot de passe temporaire (64 Mio, comme la connexion) ; les quatre routes neuves restent au limiteur par défaut de D128 (un seul levier, jamais un second mécanisme) — un Manager authentifié peut en déclencher autant que ce limiteur le permet. ⇒ **BLOQUE** : rien aujourd'hui ; la mise en service derrière une IP partagée. ⇒ **COÛT** : **documentaire** si c'est une mesure de charge ; **code (compte)** si une limite propre est ajoutée (`auth.throttle.ts`, un seul levier) ; **à ordonner par Ko**.
- [ ] **[TESTS][MÉTHODE]** ⚠ **UN TEST QUI DÉRÉFÉRENCE UN CORPS SANS GARDE ROUGIT EN `TypeError`, QUE LA LECTURE R1 CLASSE PAS-ASSERTION (A-27, D354).** La campagne r56 a trouvé trois trous de garde dont la preuve ne mordait pas (T-3, S-2, A-27) ; **A-27** était un test d'intégration qui lisait `res.body.member.state` avant d'avoir assertée la réponse : sous la mutation, un 500 sans corps plantait le test en `TypeError`. **Corrigé pour ce test** (`member?.state`) ; **au moins sept autres lignes de la même forme** (`(res.body as { member: { … } }).member.…`) restent dans `staff-members`, `staff-last-manager`, `staff-password-expiry` et `staff-capabilities` : les cibles de r56 les ont toutes mordues par assertion, mais une mutation future qui change un statut peut les faire planter autrement. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code de test (compte)** ; quatre fichiers de `apps/api/test/int/` ; un relevé à faire d'abord (la forme est-elle partout ?) ; **à ordonner par Ko**.
- [ ] **[DOC][P3]** ⚠ **`docs/preuves/D354/neutralisation/` PORTE LES INSTRUMENTS DE LA CAMPAGNE EN COPIE (D291), ET `neutralisation/neutralize-r56.py` A ÉTÉ FABRIQUÉ PAR UN CONSTRUCTEUR QUI LIT `neutralize-r44.py`.** Le moteur de r56 est celui de r44 (même lecteur, même calibration, même boucle), copié par `construire-r56.py` : **une correction du moteur de r44 ne se propage pas à r56** sans le reconstruire. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** (une note dans `neutralisation/`) ; **à ordonner par Ko**.

## Reports du 19/11/2026 — rang 55 CLOS, la mémoire du site client : une réponse VIDE d'un référentiel n'est plus crue, le `no-store` de la carte est gardé, « sans créneau actif » est joué sur la carte (D353)

*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)* Détail : section D353 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D353/`.
- [ ] **[CLIENT][PERF][À ORDONNER PAR KO]** **LE COÛT DE LA RELECTURE D'UNE RÉPONSE VIDE N'EST PAS MESURÉ** (`lireReferentiel`, `apps/client/src/lib/api.ts`, D353) : une lecture d'API de plus PAR LISTE ET PAR RENDU, **seulement tant que la liste gardée est vide** (jamais pour une liste pleine) — jusqu'à trois de plus par vue de `/salles` et une de plus par vue de l'accueil, pendant la durée de vie de l'entrée vide (une heure). **La question posée à Ko dans le rapport du rang 55** : mesurer avant le lancement, ou accepter parce que l'état ne joue que sur un déploiement non semé. ⇒ **BLOQUE** : rien. Coût : mesure sur un build de production avec un compteur d'appels (un instrument comme `docs/preuves/D353/mesures/pieces/instrument-r55.mjs`, pièce : ne compte pas, D292) ; ni migration ni contrat ; e2e non exigée. ⛔ *(D354, 19/11/2026 : **réponse de Ko : NON, accepté sans mesure** — consigne du rang 56, § 1 e. Motif de la consigne : la relecture ne joue que tant qu'un référentiel est VIDE (une base non semée, ou zéro style publié) ; elle coûte alors une lecture d'API par vue, ce que la recherche (`searchVenues`, `no-store`) coûte déjà à chaque vue. **À revoir seulement si un référentiel peut rester vide en production.** L'entrée reste ouverte, annotée, pas réécrite : la question posée à Ko est répondue.)*
- [ ] **[TESTS][À ORDONNER PAR KO]** **`getVenueBySlug` N'A AUCUNE GARDE UNITAIRE DE SON `no-store`** (lecture adverse de D353, R-4.a) : le « patron : `venue-detail-view.test.tsx` l. 374 pour la fiche » garde `getVisitSlots`, pas la fiche ; la garde de la fiche est l'e2e `r50` M-3 et la cible PUB1-20 de `neutralize-pub1.py` (D348), qui ne jouent que sur les serveurs de développement. Le défaut que cette option garde a été MESURÉ sur un build de production (D348). ⇒ **BLOQUE** : rien. Coût : code de test (compte) — un test sur le second argument de `fetch` dans `api.test.ts` (le patron de R-4) et une cible de `neutralize-r55.py` ou de `neutralize-pub1.py` ; ni migration ni contrat ; `getVenueBySlug` n'est pas modifié.
- [ ] **[E2E][INFRA][À ORDONNER PAR KO]** **LA SUITE COMPLÈTE N'EST VERTE QUE PAR L'EFFET DE BORD D'UN AUTRE SPEC (MESURÉ pour le mécanisme, INFÉRÉ pour le spec)** : `r48` jouée SEULE est rouge depuis un cache neuf (« puces de STYLES : attendu 4, reçu 0 ») et depuis un cache empoisonné (`valeurCommune` vide) ; la suite complète est verte (109 passés) parce qu'un rechargement du navigateur (`Cache-Control: no-cache`) rafraîchit le cache de données de développement — **un spec antérieur recharge `/fr/salles` après le semis, aucune bissection ne l'a identifié**. Depuis D353 la relecture de l'application couvre le symptôme : `r48` seule est verte ; la cible R55-10 garde que c'est bien la relecture qui la rend verte. ⇒ **BLOQUE** : rien. Coût : code de test (compte) pour la bissection ; **e2e exigée** ; la correction e2e candidate (trois gestes) est versée comme option écartée (`docs/preuves/D353/mesures/choix/candidat-e2e-correction-ecartee.diff`) et redevient **nécessaire si la relecture de l'application est retirée** (S-232).
- [ ] **[E2E][INFRA][À ORDONNER PAR KO]** **LA SONDE DE DISPONIBILITÉ DU SERVEUR CLIENT REND L'ACCUEIL AVANT `globalSetup`, SUR LA BASE LAISSÉE PAR LA PASSE PRÉCÉDENTE** (Playwright 1.50.1 démarre les `webServer` AVANT les `globalSetup` : `createGlobalSetupTasks`) ; le serveur de développement garde la réponse EN MÉMOIRE — purger `fetch-cache` ne l'efface pas (mesuré, M1 : `valeurCommune` vide malgré semis et purge ; **le lieu de la mémoire est une INFÉRENCE**). Non corrigé (S-232) ; sans conséquence tant que la relecture de l'application est en place. ⇒ **BLOQUE** : rien. Coût : code de test (compte), `e2e/playwright.config.ts` (`url` du client vers `/icon.svg`) — le diff est versé ; e2e exigée.
- [ ] **[CLIENT][MESURE][À ORDONNER PAR KO]** **LA VALEUR RÉELLE DE 3 600 s, UN AUTRE HÉBERGEUR ET UN `next start` SOUS `Cache-Control: no-cache` NE SONT PAS MESURÉS** : la fenêtre de la mesure de production est de 20 s sur une copie (la consigne le permettait) ; l'effet d'un rechargement n'a été mesuré que sur `next dev` ; D348 avait mesuré une fenêtre de 300 s à sa valeur réelle. ⇒ **BLOQUE** : le lancement ? **à ordonner par Ko**. Coût : mesure (instrument versé comme pièce, ne compte pas, D292) ; durée de la fenêtre réelle (une heure par cas) ; ne mord qu'en production.
- [ ] **[DOC][P3 de cette session — à ordonner par Ko]** **LE TABLEAU DE `next build` MARQUE `● /[locale]/salles` (SSG, « prerendered as static HTML ») ALORS QUE LA ROUTE N'EST PAS PRÉCHAUFFÉE** : `prerender-manifest.json` ne liste que `/_not-found` et `/icon.svg`, `.next/server/app/fr/` ne porte que `auth`, la page est `force-dynamic` — **relevé, pas expliqué** (D353, `mesures/r2-production.md`). ⇒ **BLOQUE** : rien. Coût : documentaire.
- [ ] **[MÉTHODE][P3 de cette session]** **L'ENVELOPPE DES COMMANDES RETIRE UN NIVEAU DE BARRES OBLIQUES INVERSES, ET UN `\b` DEVIENT UN CARACTÈRE DE CONTRÔLE (`\x08`)** — mesuré DEUX fois dans ce lot, sur le même outil d'édition : deux expressions régulières (`\bseed`, `S-(2\d\d)\b`) se sont retrouvées avec un octet `0x08` à la place de `\b` (et `\d` avec un avertissement « invalid escape sequence »), sans qu'aucun test ne les voie ; trouvées par un balayage d'octets (« 0 octet < 0x20 hors LF et tab », attendu 0) et réparées en construisant l'octet par `bytes([92])`. Corollaire de D289 (« aucun texte destiné à un fichier ne transite par une couche qui l'interpole ») : **un balayage d'octets de contrôle s'ajoute au contrôle de relecture** ; les barres se posent par l'outil d'écriture ou d'édition (texte littéral), jamais par un script dont le texte traverse l'enveloppe. ⇒ **BLOQUE** : rien. Coût : documentaire (une ligne d'`AGENTS.md`, à ordonner par Ko).

## Reports du 18/11/2026 — rang 54 CLOS, la liste « Mes salles » dit « Refusée » et les 29 gardes des écrans `/admin` en assertion native (D352)
*(Forme des entrées neuves, D302 : ce qu'elle bloque, son coût en termes qui se relèvent, aucune durée estimée.)*
- [ ] **[PRO][À ORDONNER PAR KO]** **L'EN-TÊTE DE L'ASSISTANT D'UNE SALLE (`PublicationHeaderState`) AFFIRME ENCORE « EN ATTENTE DE PUBLICATION PAR ZWADJ » AVANT LA RÉPONSE DE LA ROUTE DU REFUS, puis « Refusée »** — le saut que ce lot a fermé sur la liste (critère 3 de `docs/preuves/D352/regle-portes.md`). **Lu dans le code, NON mesuré** dans l'assistant (la mesure de ce lot porte sur la carte de la liste). ⇒ **BLOQUE** : rien. Coût : code Pro (`publication-review.tsx`, `edit-venue-page.tsx`), un test ; **compte** (D283) ; aucune clé neuve (`PublicationBadge status={null}` existe depuis ce lot). ⛔ *(D353, 19/11/2026 : **RÉPONSE DE KO : « APRÈS »** — le saut est à fermer, comme S-219 l'a fermé sur la liste ; l'entrée reste **ouverte et SANS RANG** (« le même saut que S-219 a fermé sur la liste »), piste : le patron de S-219 (`PublicationListBadge` : rien d'affirmé avant la réponse, `PublicationBadge status={null}`, `aria-busy`). La consigne du rang 55 la présentait comme « à écrire » : **elle existait déjà, elle est annotée et non dupliquée** (S-235). Annoté, pas réécrit.)*
- [ ] **[E2E][À ORDONNER PAR KO]** **D'AUTRES SPECS PEUVENT LIRE UN TEXTE REMPLI DE FAÇON ASYNCHRONE SANS L'ATTENDRE — la classe que `r50` M-2 a montrée (D352).** Une lecture `innerText()` juste après `toBeVisible()` passait parce que l'API locale répond en quelques millisecondes ; **mesuré rouge avec 1,5 s de latence** (`docs/preuves/D352/mesures/e2e-latence.md`). **Seul `r50` M-2 a été mesuré** ; `r37`, `r52`, `ca6`, `fc2` ont été **lus** (assertions web-first, ou aucun propos sur le badge), pas rejoués sous latence ; aucun balayage des autres specs de la suite. ⇒ **BLOQUE** : rien. Coût : un balayage documentaire des lectures `innerText`/`textContent` suivies d'une affirmation, puis, par spec trouvée, une ligne d'attente (code de test : compte) ; e2e exigée.
- [ ] **[TESTS][À ORDONNER PAR KO]** **LES SIX FICHIERS DE TEST DES ÉCRANS `/admin` ET DU REFUS GARDENT DES MATCHERS JEST-DOM APRÈS LA PRÉSENCE NATIVE** (`toHaveTextContent`, `toHaveAttribute("lang"/"dir")`…, des affinages posés derrière un `elementPresent`/`elementAttendu`). **Aucune des 84 cibles de `neutralize-adm2.py` ne les voit comme premier échec** (la campagne rejouée en entier le dit), mais une cible FUTURE pourrait rougir d'abord par eux, et se lirait « PAS-ASSERTION » (cible muette). ⇒ **BLOQUE** : rien. Coût : code de test (compte), six fichiers ; ou une décision de Ko : ces affinages sont-ils permis après la présence native (lecture de ce lot : oui, `native-presence.ts` l'écrit).
- [ ] **[PRO][NE MORD QUE SI UN PRO A BEAUCOUP DE SALLES]** **UNE RELECTURE VOULUE DE LA LISTE (changement de visibilité, suppression, création) RELIT L'ÉTAT DE PUBLICATION DE CHAQUE SALLE NON PUBLIÉE** (les cartes sont démontées puis remontées : mesuré, 3 lectures → 6 pour trois salles non publiées, `docs/preuves/D352/mesures/diagnostic-appels.md`). Borné par le nombre de salles non publiées (« un pro a 1 à 3 salles », `venue-list-page.tsx`). ⇒ **BLOQUE** : rien. Si ce nombre grandit : la voie (B) de R-1 (un champ booléen « refusée » dans la liste du pro) ou une route de lecture groupée — **un contrat d'API : s'arrêter et demander**.
- [ ] **[DOC][P3 de cette session — à ordonner par Ko]** **UN COMMENTAIRE PÉRIMÉ DANS `apps/pro/src/venues/edit-venue-page.tsx` (l. 369)** : « le REFUS … un composant neuf, `venue-form.tsx` n'est pas touché » — `venue-form.tsx` EST touché depuis D352 (`PublicationBadge` accepte `status={null}` et `busy`). Les deux autres occurrences (`publication-review.tsx`, `publication-review.test.tsx`) sont ANNOTÉES par ce lot ; celle-ci est hors de sa table. Coût : documentaire dans un fichier de code (compte, D283) ; une ligne.
- [ ] **[SÉCU / MÉTHODE][RAPPEL, hors de ce lot]** **LA MFA ET LA RELECTURE DU RÔLE EN BASE SUR LES ROUTES ADMIN BLOQUENT TOUJOURS TOUT DÉPLOIEMENT** (D-7, D-9 e3-c, D321) ; **le fournisseur des fonds de carte de production et la relecture juridique de `ce-qui-part-vers-le-tiers.md` BLOQUENT LE LANCEMENT** (D351). Ce lot n'y touche pas. ⛔ *(D370, 06/12/2026 : **la relecture du rôle et du statut en base (e3-c) est FAITE** — rang 72 : sur toute route dont `@Roles` contient ADMIN, le compte est relu à chaque appel ; **la MFA (D-7) reste À FAIRE et BLOQUE toujours tout déploiement** (le rang 73 la cadrera). Annoté, pas réécrit.)*
- [x] **[SITE CLIENT][CANDIDAT DU RANG 55 — le relecteur le cadrera, consigne du rang 54, R-5]** **« LA MÉMOIRE DU SITE CLIENT »** : (i) le `no-store` de `getVenueMap` qu'aucun test ne garde (entrée `[TESTS][CARTE]` de D351, mutation mesurée : la suite client reste verte) ; (ii) « sans créneau actif (avec une date) » non joué sur la carte (entrée `[TESTS][CARTE]` de D351) ; (iii) le cache d'une heure des référentiels (wilayas, équipements, styles : `revalidate: 3600` ×3 dans `apps/client/src/lib/api.ts`, relevé au SHA `95b68af`) — **le message qui le décrivait, `claude/rang50-message.md`, n'est dans AUCUN fichier du dépôt** (lecture adverse de D352, contrôle R-5) : à renuméroter et à recadrer. Motif du regroupement (le relecteur) : les trois touchent ce que le site client garde ou ne garde pas, et D348 a mesuré qu'une réponse non-200 laisse l'ancienne entrée du cache de Next en place. ⇒ **BLOQUE** : rien. Coût : à cadrer ; code (`apps/client`) et tests (compte) ; pas de migration. ⛔ *(D353, 19/11/2026 : **FAIT** — le rang 55 est arbitré par Ko par adoption de la consigne du relecteur et CLOS SUR LE CODE : ses trois points sont les trois entrées closes ci-dessus. Annoté, pas réécrit.)*
- [ ] **[MÉTHODE][P3 de cette session]** **L'AUDIT DE SECRETS PARCOURT SA PROPRE SORTIE (inférence, non lue dans le code de l'instrument)** : le fichier `--sortie` existe quand l'instrument marche `docs/preuves/` ; un rapprochement « disque après = parcourus » ferme, « disque avant = parcourus » ne ferme pas (`docs/preuves/D352/tri-audit-d352b.txt`, rectification du tri « a »). ⇒ **BLOQUE** : rien. Coût : lire `neutralisation/audit-secrets.py` et écrire la règle dans son en-tête (code d'instrument : compte) — ou la laisser dans les tris.

## Reports du 18/11/2026 — rang 53 CLOS, l'intégration de `par-carte` dans `main`, rejouée sur le poste de Ko (D351)

Détail : section D351 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D351/` (portes, campagnes, preuve R-4) et `docs/preuves/parallele/carte/` (le BILAN, `a-reporter-au-backlog.md`, `ce-qui-part-vers-le-tiers.md`, `arabe-a-relire.md`, qui RESTENT où elles sont, D295). Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). **Aucune n'est un rang.** Les entrées de `a-reporter-au-backlog.md` entrent ici ADDITIVEMENT (consigne, R-7) ; deux limites que ce fichier ne portait pas (le glissement du point du pro, le build de production) sont écrites depuis le BILAN, § 3.

### Ce qui BLOQUE LE LANCEMENT (décisions de Ko ; aucune ne bloque le déploiement du code)
- [ ] **[INFRA][BLOQUE LE LANCEMENT]** **CHOISIR LE FOURNISSEUR DU FOND DE CARTE DE PRODUCTION — décision de Ko.** État : la carte marche en DÉVELOPPEMENT sur les tuiles publiques d'OpenStreetMap (défaut écrit à UN endroit, `DEV_MAP_TILES` dans `packages/ui/src/map/map-tiles.ts`) ; en PRODUCTION, tant que `NEXT_PUBLIC_MAP_TILES_URL` + `…_ATTRIBUTION` (site client) et `VITE_MAP_TILES_URL` + `…_ATTRIBUTION` (application Pro) ne sont pas posées, **toutes les cartes affichent « carte indisponible »** : ouvrir le site au public sans cette décision, c'est l'ouvrir sans carte. Les trois options (consigne de la branche, R-2), SANS recommandation : (1) les tuiles publiques d'OpenStreetMap ; (2) un fournisseur avec clé ; (3) des tuiles hébergées par Zwadj. ⛔ **CE QUE CHAQUE OPTION COÛTE N'A PAS PU ÊTRE RELEVÉ, ET RIEN N'EST ÉCRIT DE MÉMOIRE** : les six pages demandées n'ont pas pu être lues (sites hors du réseau du conteneur cloud) ; pages À LIRE : `https://operations.osmfoundation.org/policies/tiles/` (option 1), `https://www.openstreetmap.org/copyright` (l'attribution), `https://www.maptiler.com/cloud/pricing/` · `https://www.thunderforest.com/pricing/` · `https://stadiamaps.com/pricing/` (option 2 : trois EXEMPLES choisis pour avoir des pages de prix, pas une présélection), `https://switch2osm.org/serving-tiles/` (option 3). Ce que le CODE impose à l'option retenue (mesuré) : des tuiles IMAGE en `https` à une adresse `…/{z}/{x}/{y}.png` (la clé éventuelle est dans l'adresse, donc PUBLIQUE), une mention d'attribution en texte, son lien de licence facultatif ; changer de fournisseur = trois variables d'environnement par application, sans toucher au code. ⇒ **BLOQUE** : le lancement. Coût : décision produit + configuration de déploiement (six variables) ; aucun fichier du dépôt si l'option tient dans le gabarit ; un lot de code si le fournisseur exige autre chose (tuiles vectorielles, en-tête d'autorisation).
- [ ] **[JURIDIQUE][BLOQUE LE LANCEMENT]** **`docs/preuves/parallele/carte/ce-qui-part-vers-le-tiers.md` À FAIRE RELIRE PAR UN JURISTE.** Quand un visiteur AFFICHE une carte, son navigateur télécharge les tuiles chez le fournisseur : celui-ci voit **l'adresse IP du visiteur et la zone qu'il regarde** (niveau de zoom et numéros de tuile), l'en-tête `User-Agent` et le `Referer` (origine seule, par défaut ; une politique `no-referrer` n'est PAS posée). Rien d'autre ne part : aucun identifiant de compte, aucun filtre, aucune salle. **Sur l'ACCUEIL, il n'y a pas de clic** : faire défiler jusqu'à la section suffit (décision R-9 de la branche) ; si le juriste exige un consentement explicite avant tout appel à un tiers, c'est cet écran qu'il faut changer (le bouton « Afficher la carte » existe déjà : il suffirait de retirer le déclenchement au défilement). Question pour le juriste : si la loi 18-07 qualifie ce transfert et ce qu'elle exige. **La page de confidentialité du site n'a PAS été modifiée.** La pièce a été relue par cette session pour une valeur réelle : 0 (`docs/preuves/D351/tiers/relecture.md`). ⇒ **BLOQUE** : le lancement. Coût : documentaire (un avis), puis éventuellement du code (le déclenchement de l'accueil, la page de confidentialité) ; **à ordonner par Ko**.
- [ ] **[I18N][À RELIRE PAR UN HUMAIN]** **LES 29 CLÉS ARABES DU BLOC `map` (`packages/i18n/messages/ar.json`) SONT ÉCRITES PAR LA SESSION CLOUD, SANS RELECTEUR ARABOPHONE** (`docs/preuves/parallele/carte/arabe-a-relire.md` : chaque clé avec son français). Parti pris à valider : les comptes sont écrits « libellé : nombre » (« القاعات على الخريطة: 3 ») pour ne pas accorder le nom au nombre. Leur parité est mesurée (`i18n-parity.spec.ts`, 1 296 clés), leur justesse ne l'est pas. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : documentaire (une relecture), puis éventuellement 29 lignes de catalogue (parité FR = AR, repère de `i18n-parity.spec.ts` à ne pas baisser).

### Corrections de ce que la branche a reporté, et ce que la fusion rejouée sur le poste de Ko a changé
- [ ] **[HARNAIS][DIAGNOSTIC DU BILAN CORRIGÉ]** **`neutralize-horizon.py`, CIBLE H6 : l'ancre N'EST PAS PÉRIMÉE.** Le BILAN et `a-reporter-au-backlog.md` écrivaient « ancre périmée AVANT la session » (`ERREUR DE SCRIPT`, « 0 occurrence(s), 1 attendue ») ; **mesuré (lecture adverse [R-3.c], puis la campagne)** : l'ancre `    case "ok":\r\n    case "unreachable":\r\n      return null;` est TROUVÉE (1 occurrence) dans `search-view.tsx` sur l'arbre Windows de ce poste (CRLF) et dans le blob git avec `\n` seul ; **elle échoue seulement dans un clone en LF**, parce que le harnais écrit `\r\n` EN DUR — la même classe que les trois entrées suivantes. Sur le poste de Ko : **6 sur 6, sortie 0, H6 mordue**. ⇒ **BLOQUE** : rien sur le poste de Ko ; toute campagne `--tout` jouée dans un clone en LF. Coût : code de harnais (compte, D283), 1 fichier (`neutralisation/neutralize-horizon.py`), ni e2e ni migration ; le socle `socle_front_client.py` montre la forme (`_adapter`) ; **à ordonner par Ko**.
- [ ] **[HARNAIS]** **`neutralize-available-on.py`, CIBLE 6 : l'ancre porte un `\r\n` en dur** (cinq occurrences dans le source) — la campagne s'arrête dans un clone en LF. Sur le poste de Ko : **10 sur 10, sortie 0, cible 6 mordue**. ⇒ **BLOQUE** : rien sur le poste de Ko. Coût : code de harnais (compte), 1 fichier ; même remède (`_adapter`).
- [ ] **[HARNAIS]** **`neutralize-r49.py` : 29 occurrences de `\r\n` en dur** (le BILAN disait « douze » sans dire ce qu'il compte) — le pré-vol refuse de démarrer dans un clone en LF (« ARBRE NON CONFORME AU DÉPART »). Sur le poste de Ko : il démarre, **0 cible jouée en mode unitaire — les 36 sont d'un mode `--e2e`, NON JOUÉES par le rang 53** (sortie 3). ⇒ **BLOQUE** : rien sur le poste de Ko. Coût : code de harnais (compte), 1 fichier ; même remède ; jouer `--e2e` est une campagne de navigateur (compte, e2e exigée).
- [ ] **[HARNAIS][TEST]** **`neutralize-r33.py`, CIBLE M-12, « LA DATE D'UN ÉVÉNEMENT DÉRIVE DU FUSEAU DU SERVEUR » : sa morsure DÉPEND DU FUSEAU DE LA MACHINE QUI LA JOUE.** Muette sur un serveur en UTC (BILAN : 61 passés, 0 échec dans le conteneur cloud), **mordue sur le poste de Ko, qui est en UTC−5** (`Eastern Standard Time`, relevé) ; D350 la jouait déjà verte sur ce poste. Une garde de fuseau ne peut pas mordre quand le serveur est en UTC (leçon S11-a : épingler `process.env.TZ`). ⇒ **BLOQUE** : rien sur ce poste ; toute campagne `--tout` jouée sur une machine en UTC (Linux, CI, session cloud). Coût : code de test ou de harnais (compte), 1 ou 2 fichiers.
- [ ] **[HARNAIS][RESTE DE LA LECTURE DE R-3]** **62 CIBLES RESTENT « NON JOUÉES » (111 non mesurées en `--tout`, moins 49 jouées à part)**, dans huit campagnes que la fusion ne touche pas : `e3d1-s8` (5), `r25` (4), `r26` (4), `r45` (4), `s11b` (4), `solid-s6` (4), `fc10` (1) et `r49` (36, `--e2e`). **Non jouées, pas vertes** ; elles se jouent avec `--int` ou `--e2e` par un lot qui les touche (`docs/preuves/D351/neutralisation/rapport-campagnes.md`, § 6). ⇒ **BLOQUE** : rien. Coût : campagnes de navigateur et d'intégration (e2e, PostgreSQL), aucun fichier du dépôt ; **à ordonner par Ko**.

- [ ] **[INFRA][TEST]** **LA RÉSERVE DU BILAN (§ 2) — « `test:int` ROUGE DANS LE CONTENEUR CLOUD » — EST LEVÉE SUR LE POSTE DE KO.** Les quatre tests de requêtes simultanées de `pro-clients.int-spec.ts` (MD-1 ×2) et de `quote-numbering.int-spec.ts` (F-1, F-2) que la session cloud voyait tomber en `read ECONNRESET` **passent** sur le poste de Ko (`test:int` : 51 fichiers / 807 tests, 0 échec, première passe ; les deux fichiers : 32 et 20 tests verts). La cause du rouge du conteneur (PostgreSQL 16 sans Docker, Linux) n'est pas établie et n'a pas à l'être ici : **toute session cloud retrouvera `test:int` rouge à l'entrée**. ⇒ **BLOQUE** : rien sur le poste de Ko. Coût : enquête documentaire d'abord ; aucun fichier connu à toucher.
- [ ] **[CATALOGUES][À ORDONNER PAR KO]** **TROIS CLÉS DE CATALOGUE SONT MORTES ET RESTENT : `search.map.title`, `search.map.soon` (plus lues depuis CA-2) et `home.map.soon` (plus lue depuis CA-3)** — présentes, FR et AR, dans les deux catalogues à 1 296 clés. `a-reporter-au-backlog.md` demande de les retirer « à l'intégration » : ce lot ne le fait PAS (R-6 : aucun code neuf ; R-5 : « le baisser, jamais » — retirer trois clés ferait reculer le total de 1 296 à 1 293, et le repère de `i18n-parity.spec.ts` devrait être baissé AVEC elles). ⇒ **BLOQUE** : rien. Coût : code (deux catalogues, parité, le repère à relever APRÈS le retrait, jamais avant) — compte (D283) ; **à ordonner par Ko**.
- [ ] **[PRODUIT][À ORDONNER PAR KO]** **LE TITRE DE L'ACCUEIL « Carte des salles · Alger » (`home.map.title`) ALORS QUE LA CARTE MONTRE TOUTES LES SALLES SITUÉES, OÙ QU'ELLES SOIENT.** Décision n° 20 du BILAN, ratifiée telle quelle par la consigne (« c'est un texte de Ko, il pourra le changer ») : garder « Alger » tant que le catalogue est algérois, ou retirer la ville. ⇒ **BLOQUE** : rien. Coût : deux valeurs de catalogue (FR et AR, parité, relecture arabe humaine) ; documentaire + catalogues (compte, D283).

### Les trous que la preuve de R-4 a trouvés (consigne R-4 : « un trou ⇒ entrée de backlog, pas de code ici »)
- [x] **[TESTS][CARTE]** **LE `no-store` DE `getVenueMap` N'EST AFFIRMÉ PAR AUCUN TEST NI AUCUNE CIBLE DE HARNAIS.** `apps/client/src/lib/api.ts` : `fetch(…/api/v1/venue-map…, { cache: "no-store", signal })` ; `api.test.ts` ne lit que le chemin et la requête ; aucune cible de `neutralize-ca1.py` à `ca6.py` ne cite `no-store`. **MESURÉ (D351, `docs/preuves/D351/r4/`) : la mutation `cache: "no-store"` → `cache: "force-cache"` dans `getVenueMap` laisse la suite ENTIÈRE du client verte (47 fichiers / 564 tests, code de sortie 0) — le trou est établi par la mesure, pas supposé** (ancre unique, restauration prouvée à l'octet). ⚠ La fonction est appelée depuis le NAVIGATEUR : l'invariant de D348 (le cache de données de Next, pour la fiche rendue par le serveur) ne la concerne pas ; l'option écarte ici le cache HTTP du navigateur. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code de test (compte) — une assertion sur le second argument de `fetch` dans `api.test.ts`, et une cible de harnais. ⛔ *(D353, 19/11/2026 : **FAIT** — rang 55, R-4 : le test « la carte est lue SANS CACHE » (`apps/client/src/lib/api.test.ts`) affirme `cache: "no-store"` (valeur lue par `toBe`) ; **rouge : la mutation de D351 rejouée SOUS le test neuf — la suite client passe de 564/564 verts à `1 failed | 564 passed (565)`, `AssertionError: expected 'force-cache' to be 'no-store'`** (`docs/preuves/D353/rouges/r4-mutation-no-store-sous-test-neuf.txt`) ; cible R55-1 de `neutralize-r55.py` (mordue). Annoté, pas réécrit.)*
- [x] **[TESTS][CARTE]** **« SANS CRÉNEAU ACTIF » (AVEC UNE DATE) N'EST PAS JOUÉE SUR LA CARTE.** `venue-map.int-spec.ts` joue brouillon, masquée, indisponible, supprimée (donc aussi « compte du pro supprimé » : ses salles sont archivées, `deletedAt`, D41) ; la salle sans créneau actif exclue quand une date est demandée (`slotTemplates: { some: ACTIVE_SLOT }`) est jouée sur la LISTE (r50 M-2) et passe par le même `publicFilter`, mais aucune spec ne l'ouvre sur la carte. ⇒ **BLOQUE** : rien. Coût : code de test (compte) — une salle de fixture et une requête `availableOn` dans `venue-map.int-spec.ts`. ⛔ *(D353, 19/11/2026 : **FAIT** — rang 55, R-5 : `venue-map.int-spec.ts` joue trois salles publiques et situées (créneau actif, aucun créneau, seul créneau inactif), horloge figée, date dérivée de l'horloge ; sans date les trois des deux côtés, avec date seule la salle à créneau ACTIF, des deux côtés, même total, même écho. **La carte NE DIVERGE PAS de la liste** (vert dès la première passe sur PostgreSQL réel, aucun correctif de filtre) ; cibles R55-2 et R55-3 de `neutralize-r55.py` (mordues). Annoté, pas réécrit.)*

### Reports de la branche (`a-reporter-au-backlog.md`), à ordonner par Ko — rien n'est écrit ici que la branche n'ait écrit
- [ ] **[CARTE][HORS SESSION PAR DÉCISION, R-8 et R-10 de la branche — chacune « à ordonner par Ko »]** **L'adresse déduite du point posé par le pro (« géocodage inverse »)** : service tiers, décision de Ko ; coût : un contrat d'API neuf ou un appel direct à un tiers depuis le navigateur du pro, dépendance à un fournisseur (et ses conditions), code Pro (`venue-pin-map.tsx`, `venue-form.tsx`) — **entrée d'origine : « Map pin-drop + reverse geocoding during venue creation » (annotée : le pin-drop est livré, le géocodage inverse non)**. **« Près de moi »** : la position du visiteur est une donnée personnelle (loi 18-07), avis du juriste d'abord ; coût : code client, aucun contrat d'API si le calcul reste dans le navigateur. **Tri par distance** : contrat d'API (paramètres de position), requête SQL de distance, rend utile l'index géographique. **Itinéraire vers la salle** : un lien sortant vers une application de cartes suffit (aucune dépendance) ; un itinéraire dans la page demande un service tiers. **Filtre par quartier** : contrat d'API (un filtre de plus, sur la liste ET la carte : `publicFilter` le rend unique), écran de filtres. **Regroupement des points proches (décision n° 21 du BILAN)** : non fait, aucune mesure ne le rend nécessaire (plafond de 500 points, une poignée en base de test) ; à rouvrir quand une ville porte assez de salles pour que les points se recouvrent ; coût : une dépendance de plus (greffon de Leaflet) ou du code maison dans `leaflet-canvas.tsx`. **Index géographique sur les coordonnées** (entrée d'origine « Add index on `Venue` coords + city », restée partielle) : non fait, sur consigne (aucune migration) ; la route de points filtre par les mêmes colonnes que la liste et lit au plus 500 lignes ; coût le jour venu : une migration écrite à la main. **Délais et coupe-circuits sur les appels de carte** (entrée d'origine « Circuit breakers + timeouts on payment/SMS/email/maps calls ») : sans objet côté serveur à ce jour (l'API n'appelle aucun service de carte ; seul le navigateur parle au fournisseur de tuiles) ; à rouvrir avec le géocodage inverse s'il passe par l'API.
- [ ] **[CARTE][LIMITES CONNUES DE CE QUI EST LIVRÉ — à ordonner par Ko]** **La molette ne zoome pas la carte** (voulu : sur une page qui défile elle doit faire défiler la page ; on zoome par les boutons, le double-clic, le pincement ; sur un téléphone un doigt posé sur la carte la déplace au lieu de faire défiler la page, la carte est bornée en hauteur pour laisser de quoi défiler autour ; aucune mesure d'usage réel). **Le point du pro ne se pose pas au clavier** (la carte du pro est un confort de souris ou de doigt ; le chemin clavier est celui des deux champs, qui restent). **La carte est en clair dans le thème sombre** (les tuiles sont des images du fournisseur : un fond sombre est une propriété du fournisseur choisi). **La vue « carte » n'est pas dans l'adresse** (décision n° 4 du BILAN : un lien partagé ouvre toujours la grille). **La maquette de l'écran de carte n'est pas au dépôt** : la carte n'a été confrontée à aucun visuel de référence. **Une salle qui n'a qu'UNE coordonnée compte comme « sans position »** (n° 5). **Le plafond est de 500 salles par carte** (n° 3 : au-delà, la carte le dit et invite à filtrer).
- [ ] **[CARTE][NON JOUÉ — à ordonner par Ko]** **LE GLISSEMENT DU POINT DU PRO N'A JAMAIS ÉTÉ JOUÉ DANS UN NAVIGATEUR** (seul le clic l'est : `ca6-carte.e2e.ts`, test « pro »), **ET AUCUN BUILD DE PRODUCTION N'A ÉTÉ JOUÉ DANS UN NAVIGATEUR** (l'e2e tourne contre les serveurs de développement ; `pnpm build` compile) ; **PERSONNE N'A ENCORE VU LA CARTE AVEC SON VRAI FOND** (l'e2e intercepte les tuiles). Ces trois limites viennent du BILAN, § 3 (elles ne sont pas dans `a-reporter-au-backlog.md`). ⇒ **BLOQUE** : rien ; le regard de Ko (`docs/preuves/D351/scenarios-ko.md`, gestes 6 et 7) est la seule mesure. Coût : un regard ; un test de glissement serait du code de test (compte).

### Suite de D350, ratifiée par la consigne du rang 53
- [x] **[PRO][À ORDONNER PAR KO — RÉPONSE DE KO REÇUE]** **LA LISTE « MES SALLES » DU PRO DOIT DIRE « REFUSÉE » POUR UNE SALLE REFUSÉE** (consigne du rang 53, 1 d : « oui »). C'est l'entrée « LA LISTE « MES SALLES » DIT ENCORE « EN ATTENTE DE PUBLICATION PAR ZWADJ » » de « Reports du 17/11/2026 — rang 52 », dont la question est RÉPONDUE ; ce n'est PAS le lot D351 : c'est le **candidat du rang 54**. ⇒ **BLOQUE** : rien. Coût (inchangé, D350) : **contrat d'API — s'arrêter et demander** (un champ de plus dans la liste, ou une route de lecture groupée), code Pro (`venue-list-page.tsx`), catalogues FR et AR (parité, relecture arabe humaine) ; compte (D283). ⛔ *(D352, 18/11/2026 : **FAIT** — rang 54, CLOS SUR LE CODE. La carte de « Mes salles » lit l'état de chaque salle NON publiée par `GET pro/venues/:id/publication` (**voie (A), sans contrat neuf** : mesurée suffisante, `docs/preuves/D352/mesures/`) ; elle dit « Refusée » (clé `publicationReview.refusedBadge`, FR et AR, **déjà relue au rang 52** — aucune clé neuve), n'affirme AUCUN état avant la réponse (badge « Publication » seul, `aria-busy`), dit « Impossible de vérifier… » sur une panne, et **ne rend jamais le motif** ; section D352 de `ZWADJ_CONTINUITE.md`. Barré avec son motif, pas effacé.)*
- [x] **[TESTS][MÉTHODE][CANDIDAT DU RANG 54]** **S-192 EST REFUSÉE (R-8) : LES 29 GARDES D'ÉCRAN DE `neutralize-adm2.py` QUI SE LISENT EN ERREUR DE REQUÊTE DE TESTING LIBRARY PASSENT EN ASSERTION NATIVE, AU RANG 54 (le lot qui retouche ces écrans), HARNAIS REJOUÉ EN ENTIER.** Motif (AGENTS.md, D304 et D316 : « sous une lecture fermée, un verdict s'écrit en assertion native » ; précédents D325, neuf gardes, et D345, deux gardes) : une garde qui ne rougit que par une requête de Testing Library reçoit une assertion native dans son test. L'entrée d'origine (« 29 GARDES D'ÉCRAN DE `neutralize-adm2.py` SE LISENT EN ERREUR DE REQUÊTE… (S-192) », « Reports du 17/11/2026 — rang 52 ») est annotée : **S-192 REFUSÉE**. ⇒ **BLOQUE** : rien ; candidat du rang 54. Coût : code de test (compte) — 29 verdicts à écrire en assertion native, campagne rejouée en entier. ⛔ *(D352, 18/11/2026 : **FAIT** — rang 54, CLOS SUR LE CODE. Les 29 gardes ont reçu une assertion NATIVE (`apps/pro/src/test-support/native-presence.ts`), le harnais ne reconnaît PLUS une erreur de requête de Testing Library comme une morsure (l'écart de son en-tête est barré avec son motif), `neutralize-adm2.py` est rejoué EN ENTIER ; section D352 de `ZWADJ_CONTINUITE.md`. Barré avec son motif, pas effacé.)*

## Reports du 17/11/2026 — rang 52 CLOS SUR LE CODE, ADM-2, les écrans `/admin` de l'application Pro (D350)

Détail : section D350 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D350/`. Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [ ] **[ADM][BLOQUE TOUT DÉPLOIEMENT — RAPPEL]** **LA MFA (D-7) ET LA RELECTURE DU RÔLE ET DU STATUT EN BASE SUR LES ROUTES ADMIN (D-9, e3-c) NE SONT TOUJOURS PAS FAITES ET ADM-2 NE LES LÈVE PAS** : un administrateur rétrogradé ou suspendu garde ses droits jusqu'à l'expiration de son jeton d'accès (`JWT_ACCESS_TTL`, `15m` par défaut), et un mot de passe d'administrateur volé suffit à approuver une suppression de compte, irréversible ; ADM-2 met cette approbation à un clic derrière une fenêtre de confirmation, qui n'est pas un second facteur. Les entrées d'origine restent ouvertes (« Reports de D321 » ; « Reports du 17/11/2026 — rang 51 », rappel). ⇒ **BLOQUE** : **tout déploiement** (Ko, D321). Coût : MFA = code, dépendance, migration, contrat de connexion modifié ; e3-c = code d'auth (une lecture de plus par route ADMIN) ; **à ordonner par Ko**. ⛔ *(D370, 06/12/2026 : **la relecture du rôle et du statut en base (e3-c) est FAITE** — rang 72 : sur toute route dont `@Roles` contient ADMIN, le compte est relu à chaque appel ; **la MFA (D-7) reste À FAIRE et BLOQUE toujours tout déploiement** (le rang 73 la cadrera). Annoté, pas réécrit.)*
- [ ] **[I18N][À RELIRE PAR UN HUMAIN]** **LES SIX CLÉS ARABES DU BLOC `publicationReview` (`packages/i18n/messages/ar.json`) SONT ÉCRITES PAR LA SESSION, SANS RELECTEUR ARABOPHONE** : `refusedBadge`, `noticeTitle`, `noticeDate`, `noticeHelp`, `loadError`, `retry` ; leur parité avec le français est mesurée (`i18n-parity.spec.ts`), leur justesse ne l'est pas. Ce sont les seuls textes arabes que ce lot affiche, et c'est le PRO qui les lit. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : documentaire (une relecture), puis éventuellement six lignes de catalogue ; ces deux fichiers sont de la liste de `par-carte` (R-9) : une retouche s'ajoute au rang 53. ⛔ *(D351 : « une retouche s'ajoute au rang 53 » — **le rang 53 n'a retouché AUCUNE de ces six clés** : la fusion ajoute le bloc `map` (29 clés) ; le catalogue porte 1 296 clés, FR = AR.)*
- [x] **[PRO][À ORDONNER PAR KO]** **LA LISTE « MES SALLES » DIT ENCORE « EN ATTENTE DE PUBLICATION PAR ZWADJ » POUR UNE SALLE REFUSÉE (S-193, B3 de la lecture adverse de D350).** L'en-tête de l'assistant et l'étape « Publication » lisent le refus ; la liste ne le lit pas, parce que `VenueProDTO` ne porte pas le refus (D349, R-3) et qu'une lecture par carte coûterait un appel par salle. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : **contrat d'API — s'arrêter et demander** (un champ de plus dans la liste, ou une route de lecture groupée) ; code Pro (`venue-list-page.tsx`), catalogues FR et AR (parité, relecture arabe humaine) ; compte (D283). ⛔ *(D351 : **RÉPONSE DE KO REÇUE — oui, la liste doit dire « Refusée »** ; candidat du rang 54, contrat d'API : s'arrêter et demander.)* ⛔ *(D352, 18/11/2026 : **FAIT** — rang 54, CLOS SUR LE CODE. La carte de « Mes salles » lit l'état de chaque salle NON publiée par `GET pro/venues/:id/publication` (**voie (A), sans contrat neuf** : mesurée suffisante, `docs/preuves/D352/mesures/`) ; elle dit « Refusée » (clé `publicationReview.refusedBadge`, FR et AR, **déjà relue au rang 52** — aucune clé neuve), n'affirme AUCUN état avant la réponse (badge « Publication » seul, `aria-busy`), dit « Impossible de vérifier… » sur une panne, et **ne rend jamais le motif** ; section D352 de `ZWADJ_CONTINUITE.md`. Barré avec son motif, pas effacé.)*
- [ ] **[MÉTHODE][CROISÉ]** **UNE GARDE DE SOURCE D'UNE APPLICATION QUI LIT LES SOURCES DE L'AUTRE N'EST PAS JOUÉE PAR LA SUITE DE L'APPLICATION QU'ON ÉCRIT** (D350, première passe des portes). `apps/client/src/lib/intl-locale-guard.test.ts` (FC-6) lit `apps/pro/src` ; les 838 tests du Pro, seuls joués pendant l'écriture du lot, ne la contiennent pas — elle n'a rougi qu'à `pnpm test` à la racine, trois formateurs `Intl` du lot sans `intlLocale`. Les autres gardes de source du Client qui lisent le Pro (`login-path-guard.test.ts`, `phone-literal-guard.test.ts`) sont de la même famille. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : documentaire (une ligne de la section « Portes » : jouer `pnpm --filter @zwadj/client test` après toute écriture dans `apps/pro/src`) ou code (un script) ; compte seulement s'il touche un fichier de test ou un script (D283).
- [ ] **[TESTS][INFRA][P3]** **UN ARGUMENT INCONNU LANCE LA CAMPAGNE : `neutralize-*.py` NE SAIT PAS REFUSER UNE OPTION** (vécu, D350 : `python3 neutralisation/neutralize-adm2.py --help` a démarré la campagne en mode unitaire, pendant un audit de secrets ; arrêtée par la session, `git diff` vide vérifié). Le harnais lit `--int` et `--e2e` par appartenance à `sys.argv`, sans rien refuser d'autre ; **cette classe vaut pour tous les harnais copiés de la même souche**. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code de test (compte, D283) — un refus d'option inconnue dans chaque harnais, ou dans le module partagé s'il en existe un ; harnais modifié ⇒ campagne rejouée en entier.
- [x] **[TESTS][MÉTHODE]** **29 GARDES D'ÉCRAN DE `neutralize-adm2.py` SE LISENT EN ERREUR DE REQUÊTE DE TESTING LIBRARY, PAS EN ASSERTION (S-192).** Écart déclaré dans l'en-tête du harnais ; le lot n'est pas du chemin de l'argent (D325). ⇒ **BLOQUE** : rien ; **à ordonner par Ko** (ratifier S-192, ou exiger la lecture fermée aussi pour les écrans). Coût : code de test (compte) — 29 verdicts à écrire en assertion native, une campagne rejouée en entier. ⛔ *(D351 : **S-192 REFUSÉE (R-8)** — les 29 gardes passent en assertion native au rang 54, harnais rejoué EN ENTIER.)* ⛔ *(D352, 18/11/2026 : **FAIT** — rang 54, CLOS SUR LE CODE. Les 29 gardes ont reçu une assertion NATIVE (`apps/pro/src/test-support/native-presence.ts`), le harnais ne reconnaît PLUS une erreur de requête de Testing Library comme une morsure (l'écart de son en-tête est barré avec son motif), `neutralize-adm2.py` est rejoué EN ENTIER ; section D352 de `ZWADJ_CONTINUITE.md`. Barré avec son motif, pas effacé.)*
- [ ] **[ADM][REPORTS DE R-11 — RAPPEL]** **HORS LOT, NON CODÉS** : l'e-mail du rejet (D-5 p1, « avec le lot de l'e-mail réel »), l'écran du journal (D-8), **la rétrogradation d'un administrateur (un geste SQL manuel)**, le taux de commission modifiable depuis la page (le taux reste en lecture seule ; la condition « jusqu'à la reprise du chemin de l'argent », annotée par D325, reste à dire), le cashback, le KYC, la gestion des utilisateurs, l'import de salles, le cache des référentiels du client (sans rang). Les entrées d'origine restent ouvertes ; **aucune n'est écrite de nouveau ici**. ⇒ **À ordonner par Ko**.
- [ ] **[E2E][À ORDONNER PAR KO]** **LES SPECS DE `r52` NE MESURENT PAS UN REGARD HUMAIN : LISIBILITÉ DES ÉCRANS ET JUSTESSE DE L'ARABE.** Les six gestes de Ko (`docs/preuves/D350/scenarios-ko.md`) sont la seule mesure de ce que lit un humain ; leur résultat s'écrira au rang suivant (la condition de clôture des rangs 37, 38, 39 et 42 a suivi la même forme). ⇒ **BLOQUE** : rien. Coût : un regard de Ko.

⛔ *(D350, 17/11/2026 — **ENTRÉES DE D349 CLOSES OU ANNOTÉES**, voir leur annotation en place : le second rejet à motif différent (la décision est TRANCHÉE : l'admin corrige), ADM-2 (fait), la file de suppression lue avant la transaction (fait, R-2), le texte français des codes d'erreur neufs (fait, dans `admin-texts.ts`). Annoté, pas réécrit.)*

## Reports du 17/11/2026 — rang 51 CLOS SUR LE CODE, ADM-1, l'API de la page d'administration (D349)

Détail : section D349 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D349/`. Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [x] ⛔ *(D350, 17/11/2026 : **TRANCHÉE ET FAITE** — la consigne du rang 52 (R-3) décide que l'admin corrige : 200, le nouveau motif remplace l'ancien, UNE ligne de journal qui porte l'ancien et le nouveau ; le 409 `VENUE_ALREADY_REJECTED` ne reste que pour une correction concurrente perdante. L'entrée garde sa date.)* **[ADM][DÉCISION DE KO / DU RELECTEUR]** **UN SECOND REJET À MOTIF DIFFÉRENT SUR UNE SALLE DÉJÀ REJETÉE : LE COMPORTEMENT EST PROVISOIRE (R-2 de la consigne du rang 51, B4 de la lecture adverse de D349).** R-2 dit que « déjà rejetée » suit les MD-ADM ; **MD-ADM-4 couvre le rejeu de la MÊME requête**, aucun ne dit ce qu'on fait d'un motif différent. Posé en attendant : même motif → 200, même réponse, aucune ligne de journal ; **motif différent → 409 `VENUE_ALREADY_REJECTED`, le motif stocké n'est pas écrasé**. L'autre option est de LAISSER l'admin corriger un motif (écrire le nouveau, une ligne de journal qui porte l'ancien et le nouveau). ⇒ **BLOQUE** : l'écran « Rejeter » d'ADM-2 (il doit savoir s'il propose de corriger le motif d'une salle déjà rejetée) ; **à ordonner par Ko**. Coût : code (compte) — une branche de `reject` et ses tests ; la route et le contrat ne changent pas ; aucune migration.
- [x] ⛔ *(D350, 17/11/2026 : **FAIT** — rang 52, clos sur le code ; le premier compte admin reste un geste de Ko, `docs/preuves/D350/scenarios-ko.md`. L'entrée garde sa date.)* **[ADM][ADM-2 — CANDIDAT DU RANG 52]** **LES ÉCRANS : une section `/admin` dans l'application Pro** (D-1, arbitrage de Ko) — la garde de rôle ADMIN (D23 devient « un PRO hors de `/admin`, un ADMIN sous `/admin` seulement »), les textes en français hors de `packages/i18n` (D-2), la file « en attente » (consomme `listPendingVenues`, `getVenue`, `publishVenue`, `rejectVenue`), le taux en LECTURE seule, la file des suppressions de compte (consomme `listDeletionRequests`, `approveDeletion`, `rejectDeletion`), l'étape « Publication » du pro qui lit son refus (consomme `getPublicationReview`), et l'e2e du parcours. Le premier compte admin se crée à ce moment, par la procédure versée (`docs/preuves/D349/premier-admin-ko.md`). ⇒ **BLOQUE** : rien ; **le rang 52 attend le cadrage du relecteur**. Coût : code (compte), e2e exigée, sans migration ; les fichiers de `par-carte` (`venue-form.tsx`, `venue-detail-view.tsx`…) ne sont à toucher qu'avec une lecture de `docs/preuves/D349/par-carte-fichiers.txt`.
- [ ] **[ADM][BLOQUE TOUT DÉPLOIEMENT — RAPPEL]** **LA MFA (D-7) ET LA RELECTURE DU RÔLE ET DU STATUT EN BASE SUR LES ROUTES ADMIN (D-9, e3-c) NE SONT PAS FAITES ET ADM-1 NE LES LÈVE PAS** : un ADMIN rétrogradé ou suspendu garde ses droits jusqu'à l'expiration de son jeton d'accès (`JWT_ACCESS_TTL`, `15m` par défaut), et un mot de passe volé suffit à approuver une suppression de compte, irréversible. Les deux entrées d'origine restent ouvertes (« Reports de D321 » ; « MFA/2FA for admin & super-admin accounts »). ⇒ **BLOQUE** : **tout déploiement** (Ko, D321). Coût : MFA = code, dépendance, migration, contrat de connexion modifié ; e3-c = code d'auth (une lecture de plus par route ADMIN). ⛔ *(D370, 06/12/2026 : **la relecture du rôle et du statut en base (e3-c) est FAITE** — rang 72 : sur toute route dont `@Roles` contient ADMIN, le compte est relu à chaque appel ; **la MFA (D-7) reste À FAIRE et BLOQUE toujours tout déploiement** (le rang 73 la cadrera). Annoté, pas réécrit.)*
- [x] ⛔ *(D350, 17/11/2026 : **FAIT, ET MESURÉ ROUGE D'ABORD** — R-2 : quatre courses forcées par un verrou de ligne échouaient contre le code d'avant sur PostgreSQL réel ; le statut d'une demande se décide désormais DANS la transaction, en check-and-set. « Lu dans le code, non reproduit » est périmé : il est reproduit. L'entrée garde sa date.)* **[API][CROISÉ — LU DANS LE CODE, NON REPRODUIT]** **LES DÉCISIONS DE LA FILE DE SUPPRESSION LISENT « `PENDING` » AVANT LA TRANSACTION ET ÉCRIVENT PAR `id` (D117 / D121 NON TENU), ET `reject` N'AVAIT AUCUNE TRANSACTION.** `account-deletion.service.ts` : `loadPending` (lecture du statut) puis, dans `approve`, `accountDeletionRequest.update({ where: { id } })` sans condition de statut ; deux approbations simultanées rejouent l'anonymisation, la seconde calculant `emailHash` sur l'adresse DÉJÀ anonymisée. **Ce que D349 en a fait** : `reject` entre dans une transaction avec sa ligne de journal (R-5) et `approve` reçoit la ligne dans la sienne ; **le contrôle de statut n'est PAS déplacé** (modification de comportement d'une action irréversible que la consigne ne demande pas ; « Un défaut croisé se RAPPORTE »). Le compte de lignes de journal sous cette course n'est pas mesuré : deux approbations simultanées écriraient deux lignes. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code (compte) sur un chemin sensible et irréversible — `updateMany` conditionné à `PENDING`, compte = 1 exigé (patron de D305), une course à l'intégration ; aucune migration ; méthode renforcée à décider par le relecteur.
- [x] ⛔ *(D350, 17/11/2026 : **FAIT** — les textes, y compris ceux des deux codes neufs, sont dans `apps/pro/src/admin/admin-texts.ts`, hors de `packages/i18n` (D-2). L'entrée garde sa date.)* **[ADM][P3]** **UN TEXTE FRANÇAIS POUR LES DEUX CODES D'ERREUR NEUFS (`VENUE_NOT_DRAFT`, `VENUE_ALREADY_REJECTED`) ET POUR LES CLÉS `admin.validation.*` / `admin.errors.*`** : D-2 (Ko) les met hors de `packages/i18n` ; ADM-1 n'écrit AUCUN texte. ⇒ **BLOQUE** : l'écran d'ADM-2 (il traduit le code en texte) ; coût : documentaire et code d'écran, avec l'écran.
- [ ] **[TYPES][P3]** **LES BORNES DE PAGINATION D'A3-⑤ (`pageSize` ≤ 50, défaut 12) SONT RÉPÉTÉES DANS `venue-moderation.ts`** (`VENUE_PENDING_PAGE_SIZE_*`) parce que `venue.ts` ne les exporte pas et que `venue.ts` est dans la liste de `par-carte` (R-8). ⇒ **BLOQUE** : rien ; à faire **après l'intégration de `par-carte`** (exporter deux constantes de `venue.ts` et les importer ici : « un seul endroit par formule »). Coût : code (types), deux fichiers, aucune migration.
- [ ] **[TESTS][INFRA]** **`pnpm exec vitest run -c vitest.config.int.ts <fichier>` ÉCHOUE SUR TOUT FICHIER D'INTÉGRATION (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector »), `pnpm run test:int <fichier>` RÉUSSIT.** Mesuré le 17/11/2026 sur `venues-admin.int-spec.ts` d'avant le lot (5 sur 5 par le script ; 0 sur 5 par `pnpm exec`, dossier `apps/api`). **Cause non instruite** ; les harnais d'avant (`neutralize-r43.py`, …) appellent `pnpm --filter @zwadj/api exec vitest run -c …` — leur forme n'a pas été rejouée ici. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : documentaire (instruire).
- [ ] **[ADM][TESTS]** **L'ENVELOPPE DU SCRIPT DU PREMIER ADMIN N'EST JOUÉE PAR AUCUN TEST** : `apps/api/prisma/promote-first-admin.ts` (arguments, connexion, impression) ; seule la fonction qu'elle appelle (`promoteFirstAdmin`) est mesurée, en unitaire et sur la base d'intégration. Relevé à la main, sans connexion : quatre appels mal formés (aucun argument, `--dry-run` seul, option inconnue, deux adresses) rendent le message d'usage et le code 2. ⇒ **BLOQUE** : la première promotion réelle, avec ADM-2 (Ko lit « Base visée » avant d'écrire : `docs/preuves/D349/premier-admin-ko.md`) ⛔ *(D350 : ADM-2 est fait ; **la première promotion réelle reste le geste 0 de Ko**, `docs/preuves/D350/scenarios-ko.md`, toujours à faire — jamais jouée par une session.)* ; **à ordonner par Ko**. Coût : code de test (compte) — lancer le script par `tsx` avec `DATABASE_URL` posée sur la base d'INTÉGRATION, un processus par cas ; jamais sur la base de développement.
- [ ] **[API][P3 — NON MESURÉ]** **LA FILE « EN ATTENTE » EST PAGINÉE PAR DÉCALAGE (`skip`/`take`) SUR DEUX COMPTES ET DEUX LECTURES D'UNE MÊME TRANSACTION À L'ISOLATION PAR DÉFAUT** : une salle publiée ou rejetée pendant qu'on lit les pages peut faire sauter ou répéter une ligne d'une page à l'autre (inhérent à la pagination par décalage). Aucune mesure ; une file de quelques dizaines de salles ne le montre pas. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** si la file grossit. Coût : code (compte) — pagination par curseur (`createdAt`, `id`), contrat modifié.
- [ ] **[DB][P3]** **`venues.rejection_reason` EST UN `TEXT` SANS BORNE SQL ; LES 1000 CARACTÈRES SONT BORNÉS PAR LE SCHÉMA ZOD SEULEMENT** (`VENUE_REJECTION_REASON_MAX`) — une écriture directe en base ne l'est pas. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : **migration** (une `CHECK`) — DR8, extension du schéma : décision de Ko ; non faite par ce lot.
- [ ] **[ADM][REPORTS DE R-10 — RAPPEL]** **HORS LOT, NON CODÉS** : l'e-mail du rejet (D-5 p1, « avec le lot de l'e-mail réel »), l'écran du journal (D-8), le cashback, le KYC, la gestion des utilisateurs, le taux de commission modifiable depuis la page, l'import de salles, le cache des référentiels du client (ex-rang 50, sans rang). Les entrées d'origine restent ouvertes ; **aucune n'est écrite de nouveau ici**. ⇒ **À ordonner par Ko**.

## Reports du 16/11/2026 — rang 50 CLOS SUR LE CODE, une salle publiée se voit sur le site client (D348)

Détail : section D348 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D348/`. Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [ ] **[TESTS][PRO]** ⚠ **UN TEST DE `apps/pro` ÉCHOUE UNE FOIS SUR CINQ : `account-settings-page.test.tsx`, GARDE DES AVERTISSEMENTS `act(...)` — ET IL A ROUGI LA PORTE `test` DE CE LOT.** Mesuré (D348, `docs/preuves/D348/portes/test-rouge-instruction.md`) : une passe des six portes (`test` rouge, 1 échec sur 727), puis le fichier rejoué SEUL cinq fois : 4 verts, 1 rouge, **le même message** (« An update to `DeletionSection` … `ProVenuesProvider` … not wrapped in act(...) ») sur un AUTRE test du même bloc (« Canaux de notification — D60 »). Le test qui porte l'échec change : c'est la mise à jour d'un composant (`DeletionSection`, `ProVenuesProvider`) qui tombe après la fin d'un test, pas l'un des tests. ⚠ **Non mesuré sur `26ad5c7`** : l'attribution « antérieur à D348 » est un argument de dépendance (aucun fichier commun), pas une mesure. ~~⇒ **BLOQUE** : la poussée de la clôture de D348 (D270 : aucun lot ne part sous une porte rouge) ; **à ordonner par Ko**.~~ ⛔ *(D348, suite, 16/11/2026 : **« BLOQUE : la poussée » est PÉRIMÉ** — Ko a décidé de ne pas réparer ce test dans le lot ; la porte `test` a été REJOUÉE une fois, **verte, 727 sur 727 en `apps/pro`** (`docs/preuves/D348/portes/lecture-rejeu.md`), et la clôture est poussée. **L'entrée reste ouverte : le défaut intermittent n'est pas réparé.** ⇒ **BLOQUE** : rien ; **à ordonner par Ko**.)* Coût : code de test d'`apps/pro` (le fichier de test, éventuellement `test-setup.ts`) — compte (D283) ; pas d'API, pas de migration. ⛔ *(D374, 08/12/2026, forme D302 — **UNE OCCURRENCE DE PLUS, SUR `31c8c3d`, le commit d'AVANT le lot D374** : passe 3 de la mesure de fréquence (`pnpm test` complet, alternée, secteur, `docs/preuves/D374/portes/frequence/passe-03-test.txt`) : « Canaux de notification — D60 > décocher LES DEUX annonce le refus AVANT d'envoyer », « 1 avertissement(s) de console dans un fichier NON exempté » : **1 sur 5** sur `31c8c3d`, 0 sur 5 sur `66e07f2` ; même famille côté client (`account-settings-view.test.tsx`, 1 sur le rejeu de `66e07f2`). Non touchée (consigne du relecteur, D374, point 4) ; ne bloque rien ; à ordonner par Ko. Annoté, pas réécrit.)* ⛔ *(D380, 10/12/2026 : **TRAITÉE par le rang 82** — mesuré fichier seul : 4 sur 100 (pas 1 sur 5 : l'écart avec D348, qui mesurait une passe de portes, n'est pas expliqué), toujours `DeletionSection` ; corrigé dans le test seul ; après : 0 sur 100. Annoté, pas réécrit.)*
- [ ] **[PRO][À ORDONNER PAR KO]** **LE PRO NE LIT NULLE PART : QUAND SA SALLE EST PUBLIÉE, OÙ ELLE EST VISIBLE, NI POURQUOI ELLE NE L'EST PAS (R-8 de la consigne du rang 50).** Relevé (D348, M-2, `docs/preuves/D348/mesures/m2-table.md`) : le pro lit l'état de publication (« En attente de publication par Zwadj » / « Publiée ») et la visibilité qu'il a choisie ; il ne lit **ni** un message à la publication, **ni** un lien « voir ma salle sur le site », **ni** qu'une salle « temporairement indisponible » reste ouverte par son adresse (D33), **ni** qu'une salle publiée sans créneau actif disparaît des recherches datées. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code Pro (liste des salles, assistant), les deux catalogues FR et AR (parité exigée, relecture arabe humaine) ; le lien exige l'adresse du site client dans l'application Pro (aujourd'hui `VITE_CLIENT_URL` ?) — **non relevé** ; le message de publication exigerait un événement côté serveur (contrat neuf : s'arrêter et demander). Compte (D283). ⛔ *(D348, suite, 16/11/2026 — **R-4 (iii) : SCINDÉE en trois entrées, juste en dessous** (une par constat, chacune avec ce qu'elle bloque) ; l'entrée groupée reste, pour mémoire. Annotation additive.)*
- [ ] **[PRO][À ORDONNER PAR KO]** **UNE SALLE « TEMPORAIREMENT INDISPONIBLE » RESTE OUVERTE PAR SON ADRESSE, ET LE PRO NE LE LIT NULLE PART (constat 1 de M-2, D348).** Mesuré (`docs/preuves/D348/mesures/m2-table.md`) : une salle publiée dont la visibilité est « temporairement indisponible » est absente de la liste publique et **reste servie par son adresse** (`/salles/<slug>`, 200) — c'est voulu (D33). Aucun écran du pro ne le dit : il peut croire sa salle fermée alors que son adresse l'ouvre (par exemple un lien déjà partagé — c'est une conséquence, non observée en usage). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code Pro (un texte dans l'assistant ou la liste des salles), les deux catalogues FR et AR (parité exigée, relecture arabe humaine) ; pas d'API, pas de migration ; compte (D283).
- [ ] **[PRO][À ORDONNER PAR KO]** **UNE SALLE PUBLIÉE SANS CRÉNEAU ACTIF DISPARAÎT DES RECHERCHES DATÉES, ET LE PRO NE LE LIT NULLE PART (constat 2 de M-2, D348).** Mesuré : sous une date demandée, une salle sans créneau actif est retirée de la liste (`availableOn`, exclusion de la « situation B ») alors qu'elle reste dans la liste sans date et ouverte par son adresse. L'API REFUSE de produire cet état (retirer le dernier créneau d'une salle publiée : 409) ; **la mesure ne l'a obtenu que par la base jetable** — l'entrée est donc un constat sur ce que le pro lirait SI l'état existait, pas un défaut observé en usage. Aucun écran du pro ne la signale. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code Pro (un avertissement), deux catalogues FR et AR ; pas d'API, pas de migration ; compte (D283).
- [ ] **[PRO][À ORDONNER PAR KO]** **LE PRO NE SAIT PAS QUAND SA SALLE EST PUBLIÉE (constat 3 de M-2, D348).** Mesuré (M-2) : il lit « En attente de publication par Zwadj » puis « Publiée » **sur « Mes salles »** (la liste est relue à l'entrée de « Ma salle », D331 : ce qu'il lit est à jour quand il y retourne) ; **aucune notification**, aucun message à la publication, aucun lien « voir ma salle sur le site ». ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : un message à la publication exigerait un **événement côté serveur — contrat neuf : s'arrêter et demander** ; le lien exige l'adresse du site client dans l'application Pro (**non relevée**) ; code Pro, deux catalogues FR et AR ; compte (D283).
- [ ] **[CLIENT][PERF][À MESURER]** **LE COÛT DE LA FICHE SANS CACHE N'EST PAS MESURÉ (S-164 de D348).** `getVenueBySlug` lit l'API à chaque vue ; la déduplication des deux lectures d'une même vue (métadonnées et rendu) n'est pas mesurée. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** si le trafic le demande. Coût : documentaire d'abord (compter les appels d'API par vue, sur un build de production), puis éventuellement du code ; toute alternative qui garde un cache exige un moyen de l'invalider (contrat d'API ou événement) — **non cadrée**. ⛔ *(D348, suite, 16/11/2026 — **R-5, annotation additive** : l'étiquette est désormais **`[CLIENT][PERF]`** ; **l'option, écrite comme une option et NON comme une décision** : un cache de la fiche **invalidé à la publication, au masquage et à la suppression** d'une salle (le client relit alors l'API seulement après l'un de ces événements) ; il exigerait un moyen d'être prévenu — un contrat d'API ou un événement, donc **s'arrêter et demander** — et il rouvrirait la classe de défaut mesurée (une salle masquée ou supprimée servie périmée) si l'invalidation manquait un cas. **Rien n'est décidé ni cadré ; la fiche reste sans cache (S-164, ratifiée).**)*
- [ ] **[CLIENT][À MESURER]** **LES LISTES DE RÉFÉRENTIELS (`revalidate: 3600`) PEUVENT SUBIR LE MÊME MÉCANISME QUE LA FICHE : UNE RÉPONSE NON-200 NE REMPLACE PAS L'ENTRÉE (inférence de D348).** `getWilayas`, `getAmenities`, `getVenueStyles` ; ils servent des listes quasi immuables, l'effet probable est faible ; non mesuré. **Annote l'entrée `[E2E][INFRA]` du 09/11/2026** (le cache d'une heure des référentiels, candidat sans rang) : elle reste candidate et ce mécanisme est un terme de plus à y mesurer. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : documentaire d'abord.
- [ ] **[E2E][À ORDONNER PAR KO]** **LA SUITE E2E NE MESURE PAS LE BUILD DE PRODUCTION : LE DÉFAUT DE LA FICHE N'ÉTAIT VISIBLE QUE LÀ.** Les serveurs de l'e2e sont des serveurs de développement (raison de D115, `playwright.config.ts`) ; la mesure M-3 a été faite à la main (`docs/preuves/D348/mesures/pieces/m3-instrument.mjs`, `m3-instrument-apres.mjs`). La garde M-3 de la spec rougit bien en développement (rouge 1 de D348) ; rien ne rejoue la mesure sur `next start`. Le commentaire de `playwright.config.ts` annonçait déjà « un second projet « prod » a sa place plus tard pour A5 ». ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code de test (un projet de plus, `next build` dans la suite : temps et mémoire à mesurer) — compte (D283).
- [ ] **[API][À ORDONNER PAR KO]** **AUCUN CODE N'ÉCRIT `UserStatus.SUSPENDED`, ET NI LA LISTE NI LA FICHE NE LISENT LE COMPTE DU PRO.** Relevé (D348, M-2) : si une suspension de compte est un jour écrite, les salles du pro suspendu resteront visibles tant que la requête publique ne lit pas son compte. ⇒ **BLOQUE** : la suspension d'un compte, si elle est un jour décidée (ADM-1 / ADM-2 ne la couvrent pas aujourd'hui) ; **à ordonner par Ko**. Coût : API (`PUBLIC_BASE_WHERE`, branche (5) de la règle de portée ? — **à classer par le relecteur** : la visibilité n'est pas un montant) — pas de migration.
- [ ] **[CLIENT][PRODUIT]** **EN DÉVELOPPEMENT, UNE RECHERCHE FILTRÉE SANS RÉSULTAT AFFICHE LES SALLES FICTIVES ET LE BANDEAU « LA RECHERCHE N'A RIEN RENVOYÉ »** (lu dans `search-view.tsx:157` : `results.items.length === 0`, pas seulement le catalogue vide) — **lu dans le code, non mesuré dans un navigateur**. Jamais en production (`previewVenuesFor`). La consigne du rang 50 (R-8) laisse « le retrait des salles fictives du dépôt » à Ko. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code Client (`preview-venues.ts`, `home-view.tsx`, `search-view.tsx`, `page.tsx` ×2, deux tests, deux catalogues FR et AR) — **fichiers de la liste de `par-carte`** (`home-view.tsx`, `search-view.tsx`) : à faire après son intégration.
- [ ] **[DOC][P3]** **UNE BRANCHE DISTANTE NON ANNONCÉE, `integration-45` (`63511ce`), ET UN FICHIER CITÉ ABSENT, `claude/rang50-message.md`** (lecture adverse de D348, lignes A5 et A7). Aucun effet sur le lot. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** (dire ce que devient la branche). Coût : documentaire.
- [ ] **[E2E][INFRA]** **LE HARNAIS `neutralize-pub1.py` S'ARRÊTE SUR UNE MESURE NON JUGEABLE, ET UNE CAMPAGNE LONGUE N'A PAS DE REPRISE AUTOMATIQUE APRÈS UNE PANNE DE LA MACHINE.** Vécu (D348) : Docker s'est arrêté en pleine campagne, la cible en cours n'a produit aucune sortie, la reprise a dû se faire à la main par `--seulement`. Le script de D340 refuse déjà de démarrer sans Docker ; le harnais, lui, ne vérifie pas que le serveur de base répond **avant chaque cible**. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. Coût : code de test (un pré-vol par cible) — compte (D283).

## Reports du 10/11/2026 — rang 49 CLOS, le parcours « Nouvelle réservation » du pro retrouve une spec navigateur (D347)

Détail : section D347 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D347/`. Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [ ] **[MÉTHODE][CAMPAGNES]** **LA CAMPAGNE DE `r49` N'A PAS ÉTÉ JOUÉE D'UN SEUL TENANT** (deux passes, la seconde partielle par `--seulement` ; deux incidents d'instrument : une mutation équivalente et une ancre contenue dans son remplacement). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : aucun code (le harnais est déjà celui de la reprise) ; une campagne complète d'un coup dure plus d'une heure sur secteur ; **à ordonner par Ko**.
- [ ] **[E2E]** **`r49` NE MESURE NI LE MODE SOMBRE NI LES ÉTAPES « DATE » ET « DEVIS » À 360 px, NI UNE SALLE SANS WEEK-END LIBRE DANS LE MOIS AFFICHÉ.** ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code de test (compte, D283) ; e2e exigée ; **à ordonner par Ko**.
- [ ] **[E2E]** **LES MONTANTS DE `r49` SONT COMPARÉS À UN `Intl` `fr-DZ` ÉCRIT DANS LA SPEC**, pas à `formatDZD` (l'e2e n'importe pas `@zwadj/types`, S-163) : la formule existe à deux endroits. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code de test + dépendance de l'e2e sur un paquet du dépôt ; **à ordonner par Ko**.
- [ ] **[MÉTHODE][CAMPAGNES]** **`lancer-campagnes.py` NE REGISTRE PAS `neutralize-r49.py` AUX FICHIERS QU'IL LIT** (aucune des mutations ne passe par son tri : le lot ne touche pas `apps/` mais ses cibles y vivent). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : code (`neutralisation/lancer-campagnes.py`) ; **à ordonner par Ko**. ⚠ À vérifier d'abord : le tri relevé à D347 rend « 0 campagne concernée » parce que le lot est déjà commité (même défaut que l'entrée de D345).

## Reports du 09/11/2026 — rang 48 CLOS, le panneau de filtres de `/salles` suit l'adresse (D346)

Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [x] **[E2E][INFRA]** ⚠ **LES LISTES DE RÉFÉRENTIELS DU CLIENT SONT MISES EN CACHE UNE HEURE, SUR DISQUE, ET LE PRÉCHAUFFAGE DE LA SUITE LES LIT AVANT LE SEMIS : ELLES SONT VIDES POUR TOUT TEST QUI SUIT.** Mesuré (D346, `docs/preuves/D346/reproduction/reproduction.md`, écart 3) : `getWilayas`, `getAmenities`, `getVenueStyles` (`apps/client/src/lib/api.ts`) appellent `fetch(…, { next: { revalidate: 3600 } })` ; `apps/client/.next/cache/fetch-cache` survit aux relances ; `warmup.setup.ts` visite `/fr/salles` avant `seedReferentials()` ; l'assistant a affiché « Aucun style publié » avec 4 styles en base. **BLOQUE** : toute spec e2e qui compte sur des puces de styles ou d'équipements dans la suite complète (la spec du rang 48 les tolère et le dit). **Coût** : code de test (`e2e/specs/warmup.setup.ts` ou `e2e/global-setup.ts`) — **compte** (D283) ; ni migration ni API ; e2e exigée ; **à ordonner par Ko**. ⚠ **Piste, NON établie** : en production, une liste vide rendue par l'API une fois (démarrage, base vide) resterait servie une heure — à mesurer avant d'écrire un correctif. ⛔ *(D353, 19/11/2026 : **FAIT, ET LA PISTE EST ÉTABLIE** — rang 55 (le message `claude/rang50-message.md` n'a jamais été adopté, ce rang le remplace). **Mesuré sur un build de production** (`docs/preuves/D353/mesures/r2-production.md`) : une réponse 200 VIDE est gardée toute la fenêtre (la page reste vide 4 sondes de suite pendant que l'API est pleine) ; un 500, une API arrêtée, une exception ne sont PAS gardés ; une liste pleine survit à plus de trois fenêtres de panne. **Corrigé dans l'application** : `lireReferentiel` (`apps/client/src/lib/api.ts`) relit SANS cache une réponse vide et rend la relecture ; neuf cibles de `neutralize-r55.py`. **La partie e2e** : `r48` n'a plus de tolérance (S-153 de D346 retirée) ; la suite COMPLÈTE était déjà verte (un spec antérieur recharge la page) — le rouge est celui de `r48` jouée SEULE ; **la correction e2e à trois gestes est mesurée et NON LIVRÉE** (nécessaire avant la relecture, redondante après : S-232). Annoté, pas réécrit.)*
- [ ] **[PRODUIT]** **L'ASSISTANT N'A PAS DE BOUTON « PRÉCÉDENT ».** La consigne du rang 48 le supposait ; l'assistant se revisite par la liste d'étapes, le récapitulatif (« Modifier ») et le bouton retour du navigateur (lecture adverse de D346, ligne 7). **BLOQUE** : rien ; **à ordonner par Ko** (décision produit : en veut-on un ?). Coût : code (`filter-wizard.tsx`, deux catalogues FR et AR, parité exigée, relecture arabe humaine) — compte (D283).
      ⛔ *(D347, 10/11/2026 — ANNOTATION ADDITIVE, réponse de Ko à la question de D346 : **« pas maintenant »** — pas de bouton « Précédent » pour l'instant ; l'entrée reste OUVERTE, sans rang.)*
- [ ] **[CLIENT][À MESURER]** **UNE SAISIE NON SOUMISE DU PANNEAU EST PERDUE QUAND L'ASSISTANT RÉPOND.** Voulu (l'adresse est l'autorité, D229) et non mesuré en navigateur. **BLOQUE** : rien ; **à ordonner par Ko** si le geste le gêne. Coût : documentaire d'abord (un geste de Ko), puis éventuellement du code.

## Reports du 08/11/2026 — rang 47 CLOS, le parcours « Nouvelle réservation » garde son étape entre les onglets (D345)

Détail : section D345 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D345/`. Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [ ] **[PRO][L36-4]** ⚠ **LE BROUILLON D'UN CLIENT RESTE EN MÉMOIRE TANT QUE L'ONGLET VIT : EFFACER AUSSI AU VERROUILLAGE DU POSTE ET AU CHANGEMENT DE MEMBRE DU PERSONNEL (R-4 du rang 47).** Aujourd'hui seuls la déconnexion, la fin de parcours, « Recommencer », le changement de salle et le rechargement l'effacent : sur un poste de comptoir partagé, un autre membre qui s'assoit devant le MÊME compte voit le numéro et le nom du client d'avant. ⇒ **BLOQUE** : **L36-4** (les écrans du personnel : le verrouillage et le changement de membre n'existent pas encore côté écran). ⇒ **COÛT** : **code Pro** (le fournisseur `walkin-draft-context.tsx` expose déjà `effacer()` ; il faut l'appeler depuis ces deux gestes) + un test + une cible de harnais ; **il COMPTE** (D283) ; aucune migration, aucun contrat d'API.
      ⛔ *(D346, 09/11/2026, R-7 de la consigne du rang 48 — ANNOTATION ADDITIVE ; rien n'est codé)* **LE BROUILLON DE D345 NE PORTE QUE LA SALLE, PAS SON PROPRIÉTAIRE.** Au changement de membre par PIN (L36-3b), l'identité changera **sans déconnexion** : le brouillon d'un membre pourrait se lire sous un autre. **À mesurer à L36-4**, sur le parcours **À L'ÉCRAN au moment du changement** (pas sur le code seul). Piste, **non établie** : le brouillon porte son propriétaire (l'identifiant du membre) et la lecture le vérifie. Annoté, pas réécrit.
- [ ] **[PRO]** **LA COPIE DU NOM COMPLÉTÉE PAR LA BOÎTE DE LANGUE (K-5) N'EST PAS GARDÉE DANS LE BROUILLON.** Au retour d'un changement d'onglet, `versionRendue` est vide : la révision envoie les noms de l'écran (`copiePourRevision(…, null)`), et K-5 reposera sa question au prochain téléchargement dans l'autre langue. Aucune donnée fausse, une question de plus. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code Pro** (garder, dans le brouillon, les deux copies du dernier devis rendu — sans restaurer le devis AFFICHÉ, R-3) + un test ; **à ordonner par Ko** ; **il COMPTE**.
- [ ] **[I18N]** **RELECTURE ARABE DE `venue.ui.walkin.reset` = « إعادة البدء »** — repris du catalogue du client (`fr.json:1497` / `ar.json:1497`, même mot), **jamais relu par un arabophone** dans ce contexte (un bouton de remise à zéro d'un parcours). ⇒ **BLOQUE** : **le lancement** (même entrée que « relecture arabe des seize clés neuves », D342). ⇒ **COÛT** : **documentaire** (relecture de Ko ou d'un tiers) ; correction éventuelle d'une clé en parité FR = AR.
- [ ] **[E2E]** **LA SPEC `r47` NE JOUE NI LA DÉCONNEXION NI LE CHANGEMENT DE COMPTE NI LE CHANGEMENT DE SALLE EN NAVIGATEUR** : ils sont mesurés en vitest (`walkin-draft.test.tsx` ; R47-17, R47-19, R47-20 mordent). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code de test (compte)** ; deux passes e2e (règle de D343/D344) ; à ordonner par Ko.
- [ ] **[PRO]** **LE MONTAGE DU FOURNISSEUR DANS `AppProviders` N'A PAS DE MORSURE SOUS LA LECTURE DU HARNAIS** : le retirer fait LEVER chaque test (`useWalkinDraft` jette hors fournisseur), une erreur et non une assertion (D304). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code de test (compte)** — un test qui rend `AppProviders` et affirme par `expect(...).toBe(...)` que le fournisseur est joignable — et une cible R47-26 ; documentaire sinon.
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — rang 84 : `neutralisation/lancer-campagnes.py` désigne un lot COMMITÉ (`--plage <début>..<fin>`), retient les `.py`, rapproche par suffixe les chemins relatifs à une application ou à `e2e/` et compte le script de la campagne elle-même ; mesuré sur les cinq plages des rangs 79 à 83 : 14 désignations à la main sur 16 retrouvées, 0 en plus (`docs/preuves/D382/mesure-apres/`). ⚠ **Deux manquent encore** (`r72`, `fc6`, des campagnes choisies pour un fichier voisin) : voir l'entrée « LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN » du 11/12/2026. ⛔ *(D383, 11/12/2026 : **PÉRIMÉ** — `r72` est retrouvée et `fc6` n'était pas un manque : voir l'entrée close.)* Annoté, pas réécrit.)* **[MÉTHODE][CAMPAGNES]** **`lancer-campagnes.py` NE VOIT PAS UN LOT DÉJÀ COMMITÉ** : son tri croise `git diff --name-only HEAD` et les fichiers non suivis, donc **vide** dès que le code est commité (relevé à D345 : « 12 fichier(s) modifié(s) depuis HEAD → 0 campagne(s) concernée(s) » alors que 16 campagnes lisent des fichiers du lot). La liste a été calculée à la main sur `git diff <SHA de départ>..HEAD`. ⇒ **BLOQUE** : rien (mais un lot qui commite avant de lancer le tri **rate** ses campagnes sans le dire — c'est la classe « une porte verte qui ne regarde rien »). ⇒ **COÛT** : **code de harnais (compte)** : une option `--depuis <SHA>` ; ou **documentaire** : écrire dans `CLAUDE.md` qu'on lance le tri AVANT de commiter ; **à ordonner par Ko**.
- [ ] **[MÉTHODE][E2E]** **LA CALIBRATION DE L'ATTENTE DES PORTS DU PILOTE DES DEUX PASSES EST INCOMPLÈTE** (`docs/preuves/D345/portes/defaut-pilote-ports.md`) : le bras « un port qui ne se libère jamais ⇒ refus » n'est pas mesuré, et le bras « un port qui se libère pendant l'attente » n'a pas été exercé. Le même défaut existe dans le pilote de **D344** (`docs/preuves/D344/portes/deux-passes-e2e.sh`), qui ne l'a pas rencontré par chance. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire / instrument** (un listener lié AVANT la lecture des ports, vérifié par `netstat`, puis le pilote ; archivé comme pièce, jamais promu en instrument, D291) ; à ordonner par Ko.
- [ ] **[PRO]** **UN PARCOURS COMMENCÉ SUR LA SALLE 1 RESTAIT, AVANT D345, À LA MÊME ÉTAPE SUR LA SALLE 2 (défaut préexistant, corrigé par la clé de salle).** ⇒ **À VÉRIFIER PAR KO** dans un navigateur si le pro a deux salles : geste 6 de `docs/preuves/D345/scenarios-ko.md`. ⇒ **COÛT** : un regard de Ko ; aucun code. *(Cause = inférence, non mesurée à part : le même composant reste monté.)*

## Reports du 08/11/2026 — rang 46 CLOS, r30 revenue dans la suite, r32 arrêtée par R-3 (D344)

Entrées neuves, forme D302 (ce qu'elles bloquent, leur coût en termes qui se relèvent, aucune durée). Aucune n'est un rang.

- [ ] **[E2E]** ⚠ **LE PARCOURS « NOUVELLE RÉSERVATION » DU PRO N'A PLUS DE SPEC NAVIGATEUR.** La spec du rang 32 (`docs/preuves/D325/navigateur/r32-nouvelle-reservation.e2e.ts`, cinq tests) est **ARRÊTÉE** (R-3 de D344) : l'application d'aujourd'hui la contredit dès son premier écran (l'étape Client est scindée depuis le rang 41, D336 : identifiant d'abord, une raison de blocage au lieu de quatre, plus de champ « Prénom » au départ — `docs/preuves/D344/arret-spec.md`). Ses gardes **ne sont plus mesurées dans un navigateur** : l'espacement entre deux champs, la boîte du téléphone en LTR dans une page arabe, la fenêtre de confirmation qui ne s'ouvre qu'APRÈS la réponse du serveur, le hachurage et la teinte d'un jour bloqué de week-end, « Bloquer la date » qui écrit ACCEPTED, un échec serveur qui n'ouvre rien, la disposition arabe à 360 px. `e2e/specs/r41-fiche-client.e2e.ts` et `r43-devis-brouillon.e2e.ts` jouent la saisie d'aujourd'hui, pas ces gardes. ⇒ **BLOQUE** : rien d'ouvert ; à ordonner par Ko. ⇒ **COÛT** : **code de test (il COMPTE, D283)** ; réécrire la saisie (`remplirClient`) et la première série d'assertions de r32, ou écrire une spec neuve, ou reporter ; une mutation à la main de chaque garde (patron `docs/preuves/D325/neutralisation-e2e/rejouer.py`, 7 cibles E-1 à E-7 prêtes à rejouer contre un écran réécrit) ; la suite complète jouée DEUX fois (règle de D343/D344) ; **la règle des montants de D325** s'applique (le montant affiché est celui du serveur) ; aucun fichier d'`apps/`, aucune migration.
      ⛔ *(D347, 10/11/2026 — ANNOTATION ADDITIVE : **REMPLACÉE PAR r49** pour les gardes reprises — `e2e/specs/r49-nouvelle-reservation.e2e.ts`, six tests, la carte `docs/preuves/D347/carte.md`. Gardes de r32 NON reprises : G1f (sans objet à l'écran d'aujourd'hui) et `remplirClient` (écran scindé au rang 41) ; aucune n'est arrêtée pour contradiction. Rien n'est réécrit.)*
      ⛔ *(D345, 08/11/2026 : **PLACÉE PAR LE RELECTEUR (R-8 de la consigne du rang 47) : APRÈS le rang 48 et AVANT L36-4** — motif : un filet e2e complet doit précéder les écrans du personnel (R-1 de D344), et le rang 47 a changé le même écran, une spec écrite avant aurait été à reprendre. ⚠ Ce que le rang 47 y ajoute : `e2e/specs/r47-brouillon-onglet.e2e.ts` joue l'aller-retour d'onglet, « Recommencer » et le rechargement contre l'écran d'aujourd'hui (fr et ar) ; elle ne reprend rien de r32 et **ne rend aucune des gardes de r32 mesurée** (espacement, boîte du téléphone en LTR, fenêtre de confirmation, week-end bloqué, « Bloquer la date », échec serveur, arabe à 360 px). Annoté, pas réécrit.)*
- [ ] **[E2E]** **UNE ANCRE QUI EXISTE N'EST PAS UNE ANCRE QUI SE COMPORTE PAREIL — la lecture adverse statique de D344 ne pouvait pas voir l'arrêt de r32.** Ses contrôles 13 et 14 ont rendu ✓ (47 chemins de messages et 14 jetons CSS existaient encore) ; c'est le COMPORTEMENT de l'étape Client qui avait changé, et seul le départ joué l'a montré. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** si la leçon doit entrer dans la méthode (jouer le départ avant la lecture adverse d'un retour de spec). ⇒ **COÛT** : **documentaire** (une phrase de méthode) ; ne compte pas (D283).

## Reports du 07/11/2026 — rang 45 (suite) CLOS, D265 nommé et réparé dans le harnais e2e (D343)

Détail : section D343 et point d'entrée « ÉTAT À LA CLÔTURE DU RANG 45 (D343) » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D343/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : DIX-NEUF, POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko ; aucune certification). Aucune de ces entrées n'est un rang.

- [ ] **[E2E]** ⚠ **LES SPECS SORTIES DE LA SUITE À CAUSE DE D265 PEUVENT REVENIR.** Deux specs ont quitté `e2e/specs/` pour ne pas rendre la suite rouge : celle du lien du calendrier (D322, `docs/preuves/D322/navigateur/`) et celle du rang 32 (D325, `docs/preuves/D325/navigateur/r32-nouvelle-reservation.e2e.ts`, « la remettre = un déplacement de fichier, son en-tête dit les trois chemins à rétablir »). Ko, 04/10/2026 : « l'enquête sur D265 sera un lot à part, avant le lancement. Elle bloque le retour de la spec dans la suite » — **l'enquête est faite et la cause est réparée (D343)**. ⇒ **BLOQUE** : rien ; le retour de chacune est un lot que **Ko ordonne**. ⇒ **COÛT** : **code de test (il COMPTE, D283)** ; un déplacement par spec + `typecheck` et `lint` de `e2e` ; ⚠ **la spec déplacée n'est plus couverte par `tsc` ni `eslint`** tant qu'elle vit sous `docs/preuves/` ; la suite jouée DEUX fois de suite (règle de D343) avant de la déclarer remise.
      ⛔ *(D344, 08/11/2026 : **LA SPEC DU LIEN (r30) EST REVENUE DANS LA SUITE** — copie identique à l'octet de l'archive, verte, elle mord (K-1) ; **la spec du rang 32 (r32) N'EST PAS REVENUE : elle est ARRÊTÉE par R-3** (l'écran « Client » a changé au rang 41) — « la remettre = un déplacement de fichier » est **FAUX** pour elle : c'est une spec à réécrire (entrée « LE PARCOURS « NOUVELLE RÉSERVATION » DU PRO N'A PLUS DE SPEC NAVIGATEUR », « Reports du 08/11/2026 »). « Le retour de chacune est un lot que Ko ordonne » : accompli pour r30, **périmé** pour r32. Annoté, pas réécrit.)*
- [ ] **[E2E]** ⚠ **`loginContext` N'A PAS ÉTÉ MESURÉ POUR LA MÊME FAILLE.** `loginContext` appelle `context.request.post`, le client HTTP de **Playwright** — pas le `fetch` global que D343 a réparé. S'il garde ses propres connexions et si la boucle du worker est bloquée plus longtemps que la fermeture serveur (≈ 6,0 s), il pourrait reprendre une connexion morte de la même façon. **Non mesuré, non écarté.** ⇒ **BLOQUE** : rien aujourd'hui (aucun échec relevé ne le met en cause). ⇒ **COÛT** : **documentaire** si la mesure est négative (une reproduction du même genre que `docs/preuves/D343/reproduction/`, avec les vraies fonctions), **code de test** (qui compte) si elle est positive.
- [ ] **[E2E]** ⚠ **`seedReferentials()` BLOQUE LA BOUCLE DU WORKER (`execFileSync`).** Mesuré à 3,5 s sur un poste au repos (D343) et à 5,2–5,4 s à D322 ; c'est l'INFÉRENCE de D343 qu'il soit la source du blocage dans les échecs de la suite — jamais confirmée (sa durée pendant les passes qui ont échoué n'a pas été relevée). La réparation de D343 supprime la classe de défaut sans toucher au semis. Le rendre asynchrone (un processus enfant attendu, pas bloquant) supprimerait le blocage lui-même. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code de test (compte)** : `e2e/fixtures/harness.ts`, une seule fonction, onze specs l'appellent dans un `beforeAll` synchrone (`fc10`, `fc2`, `fc8`, `r25-demande`, `r25-lien`, `r26`, `r33`, `r37`, `r41`, `r42`, `r43`) — chacun devient `async` ; la garde de D343 doit rester verte.
- [ ] **[E2E]** ⚠ **UNE SECONDE CLASSE DE ROUGE DE L'E2E EXISTE ET D343 NE LA TRAITE PAS : `Timed out 7000ms waiting for expect(locator).toHaveURL`.** Relevée à D340 (`r25-demande-reservation:32`, `r25-lien-connexion:30`), sur batterie : une route non préchauffée qui dépasse l'attente de 7 s (D127 ; D326 avait mesuré `r25-lien-connexion` à 3,1–3,4 s après avoir préchauffé la route de connexion). Elle n'a pas reparu dans les passes sur secteur relevées depuis (D340, D342, D343). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : à ordonner par Ko ; **documentaire** (mesure de chaque route à froid) puis, au plus, une route de plus dans `warmup.setup.ts` (**code de test, compte**).
- [x] **[SÉCU]** ⚠ **UNE VALEUR DE FORME SECRÈTE SE TROUVE DANS UN COMMENTAIRE DE `apps/api/.env` (fichier local, ignoré par git).** Un relevé des NOMS de variables, pendant D343, a imprimé dans le terminal une ligne de commentaire de ce fichier qui contient, collée à la fin d'une phrase, une valeur du format des secrets de client Google (préfixe `GOCSPX-`). **Elle n'a été écrite dans aucun fichier du dépôt ni dans aucun message** ; elle figure dans l'historique du terminal de la session. Cela recoupe l'entrée ouverte « Hygiène secrets… retirer `GOOGLE_CLIENT_SECRET` de `apps/api/.env` » et « Révoquer/régénérer le `GOOGLE_CLIENT_SECRET` ayant circulé » (`[INFRA][P0]`, action de Ko). ⇒ **BLOQUE** : le déploiement (cette valeur ne doit pas rester dans un fichier que l'on copie) ; **à ordonner par Ko**. ⇒ **COÛT** : **une action de Ko** (retirer la ligne, révoquer la valeur si elle est réelle) ; **aucun code**.
      ⛔ *(D344, 08/11/2026 : **KO A DÉCLARÉ, en tête de la session du rang 46, mot pour mot : « secret Google régénéré, ancien supprimé, ligne retirée du .env »** — la session **ne l'a pas vérifié** : les `.env` sont ignorés par git et elle ne les lit pas (elle n'en relève que l'empreinte et les hôtes locaux, D330). L'entrée reste COCHABLE par Ko ; la session ne la coche pas à sa place (S-143). Annoté, pas réécrit.)*
      ⛔ *(D345, 08/11/2026 : **LIGNE RETIRÉE : MESURÉ PAR COMPTAGE, 0** (R-9 de la consigne du rang 47) — le préfixe `GOCSPX` compte **0** occurrence dans `apps/api/.env` (38 lignes parcourues), `apps/client/.env` (10) et `apps/pro/.env` (5), calibré sur ses deux bras ; nombres seuls, aucune valeur lue, versée ni écrite (`docs/preuves/D345/comptage-secret.md`). ⚠ **Cochée POUR CETTE PARTIE SEULEMENT** : « ancien secret supprimé dans Google Cloud » reste **déclaré par Ko, non vérifiable ici** ; et le comptage cherche un PRÉFIXE, il ne voit pas une valeur de forme secrète d'un autre format. Annoté, pas réécrit.)*
- [ ] **[MÉTHODE][CAMPAGNES]** ⚠ **NEUF CIBLES `--e2e` DE L'UNION DE D342 NE SONT PAS MESURÉES** : `fc1` ×2, `fc2` ×1, `fc8` ×2, `fc10` ×1, `r25` ×3. L'outil de l'union (`docs/preuves/D342/neutralisation/jouer-union.py`, copie de celui de D341) joue le mode unitaire, et `--int` pour sept campagnes ; il ne joue JAMAIS `--e2e` (la pile complète à chaque cible). Les gardes concernées (contraste d'en-tête mesuré dans un navigateur, débordement à 360 px, assistant, données structurées, parcours de demande) n'ont donc été neutralisées par aucune passe de D342 ou de D343. ⚠ Relevé aussi : **`neutralize-r32.py` a eu un pré-vol rouge à sa première exécution** par la garde des sorties console de `account-settings-page.test.tsx` (« 2 avertissement(s) »), qui **flotte** — cela recoupe l'entrée `[PRO]` « LA GARDE DES SORTIES CONSOLE A TOMBÉ DE NOUVEAU » (backlog, plus haut). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** (jouer ces cinq campagnes avec `--e2e` : une pile complète par cible, de 2 à 5 minutes chacune) ; le rejeu de `r32` est fait (65 sur 65).

## Reports du 07/11/2026 — rang 45, l'intégration de `front-client` dans `main` (D342)

Détail : section D342 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D342/` et `docs/preuves/front-client/` (BILAN § 5 et § 6). Forme de Ko (D302). Entrées demandées par R-6, R-8 et R-9 de la consigne du rang 45 ; les entrées que la branche a traitées sont **cochées à leur place** avec le renvoi au lot (`FC-1`, `FC-2`, `FC-4`, `FC-5`, `FC-7`, `FC-8`, `FC-9`, `FC-10`), celles qu'elle a traitées en partie sont annotées.

- [ ] **[API][PRO][I18N]** ⚠ **FC-6 N'EST TENU QU'EN PARTIE : LES MONTANTS D'UN DEVIS RESTENT EN FRANÇAIS, À L'ÉCRAN ET DANS LE PDF, ENSEMBLE (R-8).** « Les dates et les nombres en arabe se formatent en `ar-DZ` » (arbitrage de Ko, 04/10/2026, « avant le lancement ») : les dates sont faites ; les **montants d'un devis** restent en français (`QUOTE_AMOUNT_LOCALE`), parce que le PDF est rendu par `apps/api` et que l'écran et le PDF doivent montrer le même texte. ⇒ **BLOQUE** : **le lancement** (motif de Ko). ⇒ **COÛT** : **code**, un lot qui touche `apps/api` ET `apps/pro` ensemble ; **chemin de l'argent par la règle de D325** (« tout ce qui affiche, imprime ou envoie un montant ») : méthode normale + la règle d'affichage ; e2e exigée (le PDF) ; aucune migration.
- [ ] **[API]** **FP-3 + 1 c (Ko : « oui, pour FP-3 ») : LA COPIE DU NOM COMPLÉTÉE PAR LA BOÎTE DE LANGUE (K-5) DOIT SURVIVRE À UNE RÉVISION POUR UNE FICHE LIÉE.** Le serveur ne le fait pas : « pour une fiche liée, la copie complétée par K-5 est donc perdue à la révision, et K-5 reposera sa question » (BILAN § 5). ⇒ **BLOQUE** : rien aujourd'hui (le comptoir reprend la copie de la version courante, FP-3). ⇒ **COÛT** : **code d'API** (lot d'API, **à ordonner**) ; touche le devis, donc **méthode RENFORCÉE** (D325) ; une garde de base si la copie est écrite par la révision.
- [ ] **[PRO][API]** **FP-2 : UN `GET /quotes/:id` SERAIT PLUS SOBRE** que de relire la liste des devis de la salle pour reprendre la copie après le 409 de K-5. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **un contrat d'API neuf** (s'arrêter et demander, `CLAUDE.md`) ; **à ordonner par Ko**.
- [ ] **[PRO][I18N]** **LE CATALOGUE DES PRESTATIONS DU PRO AFFICHE PALIER ET UNITÉ EN FRANÇAIS, EN ARABE** (`apps/pro/src/venues/services-section.tsx`). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (Pro, un composant + des clés `packages/i18n` en parité FR = AR) ; relecture arabe de Ko.
- [ ] **[CLIENT]** **`/salles` SANS JAVASCRIPT RESTE SUR SON INDICATEUR DE CHARGEMENT.** ⇒ **BLOQUE** : rien (les pages publiques en SSR/SSG portent le reste). ⇒ **COÛT** : **code** (Client, rendu serveur de la liste) ; à ordonner par Ko.
- [ ] **[SEO][CLIENT]** ⚠ **AUCUN `hreflang`, AUCUN SITEMAP, AUCUN `robots`** (FC-10 les a relevés sans les toucher). ⇒ **BLOQUE** : **le lancement** (règle SEO de D216). ⇒ **COÛT** : **code** (Client, métadonnées + deux routes) ; `NEXT_PUBLIC_SITE_URL` obligatoire en production ; e2e utile (statuts HTTP).
- [ ] **[MÉTHODE][CAMPAGNES]** **LES HARNAIS À ANCRES CRLF EN DUR** — les harnais de la branche écrivent des ancres multi-lignes avec `\r\n` : ils cessent de mordre si un fichier change de fin de ligne. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code de harnais (compte)**, à ordonner par Ko.
- [ ] **[PRO]** **LE RÉCAPITULATIF DU COMPTOIR MONTRERAIT L'IDENTIFIANT D'UN CRÉNEAU TOUT JUSTE CRÉÉ** (FP-4, **non reproduit**). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **documentaire** d'abord (le reproduire), code ensuite si l'affichage est confirmé.
- [ ] **[I18N]** **RELECTURE ARABE DES SEIZE CLÉS NEUVES ET DE LA CLÉ MODIFIÉE DE LA BRANCHE (BILAN § 4)** — proposées par la session cloud, **jamais relues par un arabophone** ; elles sont en parité FR = AR. ⇒ **BLOQUE** : **le lancement**. ⇒ **COÛT** : **documentaire** (relecture de Ko ou d'un tiers) ; correction éventuelle = `packages/i18n/messages/ar.json`.
- [ ] **[FRONT]** **FC-11 (ARRÊTÉ) : LA LIMITE DES 404 DE NEXT 15.5.20 EST ÉCRITE, L'ÉTAT EST GARDÉ (R-6).** Le « HTML initial vide » des deux pages 404 est le rendu des 404 de Next 15.5.20, pas un défaut de ce dépôt (prémisse fausse, mesurée sur un build de production). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : aucun, sauf une montée de version de Next (à re-mesurer alors).

## Reports du 06/11/2026 — rang 44 (suite), L36-3a-1 : la couche du personnel et son Manager (D341)

Détail : section D341 et point d'entrée « ÉTAT À LA CLÔTURE DE LA SESSION D341 » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D341/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : QUATRE, POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko ; aucune certification). Aucune de ces entrées n'a de rang.

- [x] **[API][IDENTITÉ]** ⚠ **S-104 N'EST PAS CODÉE : UN MOT DE PASSE EXPIRÉ OUVRE UNE SESSION, ET RIEN N'OBLIGE À EN CHANGER (MP-14, MP-25).** Relevé à la clôture de D341 (`staff-session.service.ts`, `staff-store.prisma.ts`) : `mustChangePassword` voyage dans les réponses mais **aucun code ne l'écrit à `true`** ; `password_expires_at` est écrit à 90 jours à l'activation et au changement, **aucun refus ne le lit**. La consigne de L36-3a-1 (R-2) a ratifié S-104 et l'a laissée à L36-3a-2. ⇒ **BLOQUE** : L36-3a-2 (qui la porte) et le premier client réel qui active la couche du personnel (MS-6, DR9). ⇒ **COÛT** : **code (compte)** ; chemin d'identité, méthode RENFORCÉE ; fichiers `staff-session-policy.ts` (décision pure), `staff-store.prisma.ts`, un refus neuf si l'expiration doit se dire (code à nommer : un nouveau contrat d'API, « s'arrêter et demander ») ; pas de migration (les colonnes existent) ; e2e : écran absent. ⛔ *(D354, 19/11/2026 : **FAIT** — rang 56 (L36-3a-2). `staff-account-state.ts` porte la règle (UNE copie lue par le garde et par la connexion) ; **aucun code d'erreur neuf** (S-242) ; mesurée rouge d'abord (12 tests par assertion contre l'état d'avant), puis verte ; 117 gardes mordues sur 117. L'entrée est close ; le défaut croisé que ce lot a trouvé (« connexion ‖ réinitialisation ») est une entrée à part, « Reports du 19/11/2026 — rang 56 ». Annoté, pas réécrit.)*
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — rang 84 : `neutralisation/lancer-campagnes.py` désigne un lot COMMITÉ (`--plage <début>..<fin>`), retient les `.py`, rapproche par suffixe les chemins relatifs à une application ou à `e2e/` et compte le script de la campagne elle-même ; mesuré sur les cinq plages des rangs 79 à 83 : 14 désignations à la main sur 16 retrouvées, 0 en plus (`docs/preuves/D382/mesure-apres/`). ⚠ **Deux manquent encore** (`r72`, `fc6`, des campagnes choisies pour un fichier voisin) : voir l'entrée « LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN » du 11/12/2026. ⛔ *(D383, 11/12/2026 : **PÉRIMÉ** — `r72` est retrouvée et `fc6` n'était pas un manque : voir l'entrée close.)* Annoté, pas réécrit.)* **[MÉTHODE][CAMPAGNES]** ⚠ **LE TRI DE `lancer-campagnes.py` A UN ANGLE MORT : IL NE VOIT QUE LES CHEMINS ÉCRITS DEPUIS LA RACINE.** Relevé à la clôture de D341 : `test/int/migration-non-empty.int-spec.ts` s'écrit **relativement à `apps/api`** dans six campagnes (`neutralize-r4.py`, `-r41`, `-r42`, `-r43`, `-s11b`, et `-r39` déjà retenue par ses catalogues) ; ce fichier **se retarge à chaque migration** (règle d'`AGENTS.md`), donc chaque lot de migration le modifie — et **cinq campagnes ne sont pas jouées par le tri**. Leur pré-vol (une exécution non mutée du même fichier) est couvert par `test:int` ; **leurs mutations ne sont pas rejouées** : une cible de migration peut cesser de mordre sans qu'aucune porte le dise. ⛔ *Rejoué par D341* : le complément (cinq campagnes, calculées par rapport au diff et non de mémoire) a été joué après l'union — 200 gardes mordues, 0 muette(s), 0 non mesurée(s) ; ce qui reste est l'outil lui-même, qui ne les retient toujours pas. ⇒ **BLOQUE** : la fiabilité du tri pour tout lot qui ajoute une migration. ⇒ **COÛT** : **code (compte, D283 : `neutralisation/lancer-campagnes.py` est un script)** ; un fichier ; pas de migration ; chemin de l'argent : non ; **à ordonner par Ko**.
- [ ] **[API][SÉCU]** ⚠ **LE COÛT D'UNE RAFALE DE CONNEXIONS DU PERSONNEL EST BORNÉ PAR LE DÉBIT PAR IP, PAS PAR LA PAUSE (S-116, S-123).** MP-17 du cadrage disait « ne déclenchent pas 20 `argon2` » ; la consigne (R-3 de D341) exige que la requête mise en pause paie un `argon2` **factice**, au même coût que le vrai. Les deux ne tiennent ensemble que sous la lecture « au plus cinq vérifications du VRAI hachage, les autres paient le factice » : vingt connexions parallèles font encore **vingt** `argon2` (64 Mio chacun). La pause protège le COMPTE, pas le COÛT ; le coût total est borné par `staffLogin` (10 connexions de personnel / 15 min / IP). ⚠ Derrière une IP partagée (CGNAT), dix connexions par quart d'heure sont un plafond à surveiller. ⇒ **BLOQUE** : rien aujourd'hui ; la mise en service derrière une IP partagée. ⇒ **COÛT** : **documentaire** si c'est une mesure de charge ; **code (compte)** si le plafond bouge (`auth.throttle.ts`, un seul levier, D128) ; **à ordonner par Ko**.
- [ ] **[MESURE]** ⚠ **LE COÛT DE LA COUCHE ACTIVÉE N'EST PAS MESURÉ.** D341 a mesuré le garde **couche éteinte** (+1,851 ms par requête Pro, +11,8 %, `docs/preuves/D341/mesure/`) ; une requête sous couche **activée** fait en plus une écriture (la prolongation de la session) — **non mesurée**. ⇒ **BLOQUE** : le premier client réel qui active la couche. ⇒ **COÛT** : **documentaire** (une mesure versée sous `docs/preuves/`, qui ne compte pas) ; **à ordonner par Ko**.
- [ ] **[I18N]** ⚠ **LES MESSAGES ARABES DU PERSONNEL N'ONT PAS ÉTÉ RELUS PAR UN ARABOPHONE.** La parité FR = AR est mesurée (même ensemble de clés, aucune vide, le message de R-3 mot pour mot en français) ; la qualité de la traduction ne l'est pas. ⇒ **BLOQUE** : L36-4 (les écrans qui afficheront ces messages). ⇒ **COÛT** : **documentaire** (relecture par Ko ou un tiers ; `packages/i18n/messages/ar.json`, bloc `staff`) ; si une correction est demandée : code, un fichier, parité à rejouer ; **à ordonner par Ko**. ⛔ *(D354, 19/11/2026 : **SIX messages de plus** (`staff.errors.capabilityDenied`, `memberNotFound`, `memberDisabled`, `lastManager`, `staff.validation.roleRequired`, `roleInvalid`) sont dans les DEUX catalogues, parité mesurée, **traduction arabe non relue**. Annoté, pas réécrit.)*
- [ ] **[PRODUIT][À RATIFIER PAR KO]** **S-113 À S-129 (D341)** — les décisions que la session a prises seule pendant L36-3a-1, section D341, § 4 (le libellé d'appareil, les bornes du nom de compte, l'audit à sept actions, le débit, la lecture de l'état qui n'écrit rien, `GET /auth/me` exemptée…). ⚠ **S-116 change ce que MP-17 promettait** : à lire en premier. ⇒ **BLOQUE** : rien ; **à ratifier par le relecteur ou par Ko**, une par une ou en bloc. ⇒ **COÛT** : documentaire.
- [ ] **[PRODUIT][TÂCHE DE KO]** **APPLIQUER LA MIGRATION `20261104170000_staff_layer` À LA BASE DE DÉVELOPPEMENT (FACULTATIF)** — S-129 : le lot ne l'y a pas appliquée (aucune écriture sur cette base, mesuré par la sonde de dérive qui COPIE la base). Elle n'est utile que pour essayer l'API du personnel à la main. ⇒ **BLOQUE** : rien ; les premiers essais à la main de la couche (avant L36-4, aucun écran ne l'appelle). ⇒ **COÛT** : une écriture de Ko sur sa base (`pnpm --filter @zwadj/api run prisma:migrate`), **à déclarer** au rapport de fin du lot qui la fait (règle permanente de D337) ; aucun code.

## Reports du 03/11/2026 — rang 43, L36-2 : la clôture du devis brouillon non officiel (D339)

Détail : section D339 et point d'entrée « ÉTAT À LA CLÔTURE DU RANG 43 (D339) » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D339/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : TROIS, POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko ; aucune certification) — ⛔ la ligne « DEUX, POUR MÉMOIRE » de la section du 27/10 ci-dessous est **PÉRIMÉE** : le code est parti. Aucune de ces entrées n'a de rang.

- [ ] **[DOC][MÉTHODE]** **UNE SESSION ARRÊTÉE APRÈS SES PREMIERS COMMITS LAISSE UN ÉTAT QUE `ZWADJ_CONTINUITE.md` NE DIT PAS** — texte proposé par le relecteur, adopté par Ko tel quel (consigne de reprise du rang 43, § 4) : « relevé le 30/10/2026 : les 10 commits de D339 étaient locaux et non poussés, et le point d'entrée du rang 43 disait encore « en attente des réponses de Ko » ; seule la comparaison de HEAD et d'origin/main l'a montré. Les règles de rafraîchissement (D282, D294) ne couvrent pas une session qui s'arrête avant de clore. » ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : documentaire ; une règle à écrire dans `AGENTS.md`, par exemple : toute reprise compare HEAD local à origin/main et relit l'arbre AVANT de rapporter l'état. ⚠ **La règle n'est PAS écrite par D339** : l'entrée la propose, Ko l'ordonne.
- [ ] **[DB][SIGNALEMENT]** **`UPDATE quotes SET is_official = false` N'EST PAS INTERDIT PAR LA BASE** — lu dans la migration `20261028100000_quote_unofficial_draft` ; **non mesuré sur une base** : une `CHECK` n'a pas de mémoire (elle ne lit que sa ligne), et le déclencheur `bookings_quote_must_be_official` est sur `bookings`, pas sur `quotes`. Un devis officiel déjà rattaché à une réservation pourrait redevenir un brouillon. Aucun code n'écrit ce sens (une garde de source le dit). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)**, **migration** (un déclencheur `BEFORE UPDATE OF is_official ON quotes`, précédent `venues_number_immutable`), mesure sur base d'abord ; chemin de l'argent **par sa fonction** (un devis converti changerait de nature) : méthode à décider au cadrage.
- [ ] **[API][DB]** **L'ERREUR DU DÉCLENCHEUR `bookings_quote_must_be_official` N'A PAS DE TRADUCTION EN ERREUR MÉTIER** — inatteignable par l'API aujourd'hui (le drapeau ne va que de faux à vrai, et `convert` refuse un brouillon avant d'écrire) ; un code futur qui contournerait `convert` verrait un 500 (SQLSTATE 23514, contrainte `bookings_quote_must_be_official`), **bruyant, pas silencieux**. Même famille que `bookings_contact_reachable` (ML-13 de D337). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** — une traduction du 23514 et du nom de la contrainte dans `quote-store.prisma.ts` / `quotes.service.ts` ; un test d'intégration.
- [ ] **[NEUTRALISATION][SIGNALEMENT]** **UN SITE DE `promouvoir` N'A AUCUNE CIBLE : LE REFUS QUI RENDS LE STATUT COURANT** — `apps/api/src/venues/quote-store.prisma.ts`, `return { ok: false, raison: "statutConflit", statutActuel: fresh.status }` **dans `promouvoir`** ; ni `neutralize-r43.py` ni `neutralize-s10b.py` ne le mutent (celui de `checkAndSet`, au même libellé, l'est par `s10b`, ré-ancré par D339) ; un test l'asserte (`quote-store.prisma.spec.ts:787`) mais **personne ne l'a muté** : sa garde n'est pas prouvée mordante. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **harnais (compte)** — une cible dans `neutralisation/neutralize-r43.py` ; aucun code de produit.
- [ ] **[PRODUIT][TÂCHE DE KO]** **LES SIX GESTES DE KO POUR L36-2** (`docs/preuves/D339/scenarios-ko.md`) — dont la lisibilité du filigrane en français et en arabe sur un brouillon de plusieurs pages (S-82 : elle ne se mesure pas). ⇒ **BLOQUE** : la levée de la condition de clôture du rang 43 (le rang est clos **sur le code**, pas sur ce regard ; précédents des rangs 33, 37, 38, 39 et 42) ; **à jouer par Ko**. ⇒ **COÛT** : aucun code ; **avant les gestes**, appliquer la migration à la base de développement (`pnpm --filter @zwadj/api run prisma:migrate`) et redémarrer l'API — **elle n'y est pas** (31 migrations sur 32, mesuré à la clôture).
- [ ] **[PRODUIT][À RATIFIER PAR KO]** **S-83 À S-97 (D339)** — les décisions de la session, section D339 (S-83 à S-90 : celles de la session du 28/10 ; S-91 à S-97 : celles de la reprise). ⇒ **BLOQUE** : rien ; **à ratifier par Ko**, une par une ou en bloc. ⇒ **COÛT** : documentaire.

## Reports du 28/10/2026 — rang 43 (suite), L36-2 : le code du devis brouillon non officiel (D339)

Détail : section D339 et point d'entrée du rang 43 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D339/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. Compteur de lots de code non certifiés tenu **POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko).

- [ ] **[API][DEVIS][PRODUIT]** **L'API CRÉE ENCORE UN DEVIS OFFICIEL SANS FICHE (Q4 (b), S-49, rang 41)** — texte proposé par le relecteur, adopté par Ko tel quel (consigne du rang 43 suite, 3 a) : « L'API crée encore un devis OFFICIEL sans fiche (S-49, rang 41) : la règle de Ko du 21/10/2026 (« Pour un vrai devis, il faut le numéro ou l'adresse e-mail », ZWADJ_CONTINUITE.md:2041) n'est tenue que par l'écran et la promotion de L36-2. » ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : code (compte) ; `quoteCreateSchema` et les tests qui créent des devis sans fiche (au moins 3 fichiers d'intégration, 9 appels HTTP : relevé partiel de D338, M10).

## Reports du 27/10/2026 — rang 43, L36-2 : le devis brouillon non officiel (D338)

Détail : section D338 et point d'entrée du rang 43 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D338/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : DEUX, POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko ; aucune certification) — il passe à TROIS seulement si du code part. Aucune de ces entrées n'a de rang.

- [ ] **[API][DB]** **LE `CHECK bookings_contact_reachable` TESTE NULL SEULEMENT : UNE CHAÎNE VIDE PASSE** — lu dans la migration `20261024100000` ; non mesuré sur une base. Seul le contrat refuse `""` ; c'était déjà vrai de `contact_phone` avant D337. (Texte proposé par le relecteur, adopté par Ko tel quel — consigne du rang 43, R-3 et 3 b ; motif : la garde de la base teste « vide » au sens de NULL seulement.) ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)**, **migration**, mesure sur base d'abord.
- [x] **[PRODUIT][À RÉPONDRE PAR KO]** ⛔ *(D339, 03/11/2026 : **FAIT** — Ko a répondu le 28/10/2026, par adoption du message du relecteur : Q1 (a), Q2 (a), Q3 (a), Q4 (a) pour ce lot, Q5 (b) ; le code est écrit, le rang 43 est CLOS SUR LE CODE. « BLOQUE : le code de L36-2 (le rang 43 est OUVERT) » ci-dessous est **PÉRIMÉ**.)* **L36-2 — LES CINQ QUESTIONS DU CADRAGE (Q1 à Q5)** — `docs/preuves/D338/cadrage.md`, section 6, et point d'entrée du rang 43 de `ZWADJ_CONTINUITE.md` : Q1 l'écran qui crée un brouillon ; Q2 le nom sur un brouillon ; Q3 le sort d'une révision ; Q4 la création d'un devis officiel sans fiche par l'API ; Q5 la garde de la conversion en base (écart de schéma, DR8). ⇒ **BLOQUE** : le code de L36-2 (le rang 43 est OUVERT) ; **à répondre par Ko** (a)/(b), et (a)/(b)/(c) pour Q5. ⇒ **COÛT** : documentaire ; la suite est du **code (compte)**, méthode **RENFORCÉE**, **migration** (`quotes.is_official` et sa `CHECK`, et selon Q5 un déclencheur ou une clé étrangère composite), contrats nommés (champ de création, route de promotion, `QuoteDTO.isOfficial`, deux codes de refus), le PDF (filigrane), l'écran ; harnais ; e2e ; compteur DEUX → TROIS.
- [ ] **[API][SIGNALEMENT]** **`QuotesService.revise` ACCEPTE N'IMPORTE QUELLE VERSION OUVERTE, PAS SEULEMENT LA DERNIÈRE** — relevé par le cadrage de D338 (lu : `quotes.service.ts:253`, aucun contrôle de version ; `REVISE.to = null` : l'ancienne version reste ouverte après sa révision). L'écran ne révise que la dernière (`chainQuoteId`) ; l'API ne l'impose pas. Ce n'est pas jugé : c'est signalé parce que L36-2 doit décider de quel drapeau hérite une révision (cadrage, D-7). ⇒ **BLOQUE** : rien tant que L36-2 n'a pas de règle d'héritage ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** si une règle est voulue ; `quotes.service.ts`, `quote-transitions.ts` ; changement de comportement (une révision d'une ancienne version serait refusée) — décision de Ko.
- [ ] **[API][E3]** **`quotes_sent_at_coherent` EXIGE `sent_at` POUR TOUT STATUT HORS DRAFT/CANCELLED, DONC POUR `ACCEPTED`** — la migration `20260821000100_quote_cancel_without_delivery` le dit elle-même : « À trancher AVANT que E3 n'écrive son premier `ACCEPTED` » ; un brouillon se convertit sans remise (D160), donc `sent_at` peut être NUL à l'acceptation. Rappelé par le cadrage de D338 (la `CHECK` de L36-2 ajoute un second verrou sur ACCEPTED pour un non officiel). ⇒ **BLOQUE** : E3 (paiement en ligne, en pause) ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** et **migration**, chemin de l'argent, méthode RENFORCÉE ; aucune mesure ne l'exerce aujourd'hui (aucun écrivain d'ACCEPTED).
- [ ] **[PRO]** **LA GARDE DES SORTIES CONSOLE A TOMBÉ DE NOUVEAU : `account-settings-page.test.tsx`, 2 AVERTISSEMENTS « not wrapped in act(...) »** — première passe de `pnpm test` de D338 (`docs/preuves/D338/portes/test.txt`) : 1 échec sur 2 049 tests (`DeletionSection` et `ProVenuesProvider`), message identique au caractère près à l'entrée ouverte « LA GARDE DES SORTIES CONSOLE TOMBE SOUS CHARGE, ET LE FICHIER FAUTIF CHANGE » (D272, D273, rang 6) ; rejeu seul sur le même arbre : 0 échec (`test-rejeu-1.txt`). **Mesuré** : l'arbre n'avait aucun code modifié entre les deux passes. **Non mesuré** : la cause — les horodatages écartent la charge de la session (son balayage a fini à 00:04:03, la suite pro a démarré à 00:04:24), mais l'état machine n'a pas été relevé (D270) : aucune autre charge n'est ni incriminée ni écartée. ⇒ **BLOQUE** : rien (le rejeu est vert) ; **à ordonner par Ko**. ⇒ **COÛT** : relevé d'état machine avant toute mesure ; **code (compte)** seulement si une correction est décidée — `apps/pro/src/test-setup.ts`, `account-settings-page.test.tsx` ; ⛔ ne pas relever un plafond (D273). ⛔ *(D340, 04/11/2026 — **R-10 de la note de Ko, annotation additive, forme D302** : **la garde des sorties console n'est PAS retombée sur secteur.** Le REJEU de `pnpm test` du 03/11 au soir (batterie, **NON CERTIFIANT**, R-7) l'a fait échouer deux fois — « 5 avertissement(s) de console dans un fichier NON exempté » dans `account-settings-view.test.tsx`, « 2 avertissement(s)… » dans `walkin-journey.test.tsx` (`docs/preuves/D340/portes/test-rejeu-1.txt`) ; la première passe de ce soir-là n'en portait aucun (`docs/preuves/D340/portes/test.txt`). La passe sur SECTEUR du 04/11 (une seule, règle écrite avant) : `pnpm test` à 0, **2 194 tests passés, 0 `×`, 0 `AssertionError`, 0 avertissement de console** (`docs/preuves/D340/portes/secteur/test.txt` ; `docs/preuves/D340/portes/regle-passe-secteur.md`, § 6 et § 7). ⇒ **BLOQUE** : rien de plus que cette entrée (inchangé) ; **à ordonner par Ko**. ⇒ **COÛT** : inchangé. ⚠ **Nuance mesurée** : la note rapproche cette garde de l'`AssertionError` de `walkin-journey.test.tsx` (« le bouton « sans coordonnées » : expected false to be true », test de D339) ; dans le rejeu ce sont **deux échecs distincts** du même fichier — l'`AssertionError` (un test) et la garde console (un autre test) — plus la garde console dans `account-settings-view.test.tsx` ; aucun n'est retombé sur secteur. **Ce que la batterie y fait n'est pas établi** (D291).)* ⛔ *(D348, 16/11/2026 — **R-3 de la consigne « RANG 50 (SUITE) », annotation additive, forme D302** : **le défaut n'est pas seulement « sous charge ».** Mesuré (D348) : la porte `test` a rougi **sur secteur** sur ce même fichier (`docs/preuves/D348/portes/test.txt` : 1 échec sur 727, `DeletionSection` et `ProVenuesProvider`) avec **4 058 à 4 800 Mo de RAM libre** (`portes/etat-machine-pendant.txt`) — **plus** que le rejeu vert (2 569 à 3 854 Mo, `portes/rejeu-etat-machine.txt`) : la RAM libre n'explique pas l'échec ; le fichier rejoué SEUL cinq fois : **4 verts, 1 rouge, même message**, sur un AUTRE test du même bloc (`portes/test-rejeux-fichier-seul.txt`) ; puis la porte ENTIÈRE rejouée **verte** (`portes/rejeu-test.txt`, `portes/lecture-rejeu.md`). ⚠ **Non mesuré** : l'état machine des cinq rejeux du fichier seul (il n'a pas été relevé) ; **le comportement sur `26ad5c7`** ; la cause. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : inchangé — code de test d'`apps/pro` (compte, D283) ; ⛔ ne pas relever un plafond (D273).)* ⛔ *(D380, 10/12/2026 : **TRAITÉE par le rang 82 pour `account-settings-page.test.tsx`** (voir l'entrée de D379) ; le rejeu de D338 donnait aussi `walkin-journey.test.tsx`, non traité. Annoté, pas réécrit.)*

## Reports du 24/10/2026 — rang 42, L36-1 : la réservation par e-mail seul (D337)

Détail : section D337 et point d'entrée du rang 42 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D337/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : DEUX, POUR MÉMOIRE** (la limite de cinq est SUSPENDUE par Ko ; aucune certification). **« RANG 43 : EN ATTENTE D'ARBITRAGE DE KO »** (candidat proposé : L36-2, pas arbitré). ⛔ *(D338 : arbitré par Ko le 27/10/2026 ; RANG 43 OUVERT, EN ATTENTE DES RÉPONSES DE KO.)* ⛔ *(D339, 03/11/2026 : « OUVERT, EN ATTENTE DES RÉPONSES DE KO » est **PÉRIMÉ** — rang 43 CLOS SUR LE CODE. Annoté, pas réécrit.)*

- [x] **[PRODUIT][TÂCHE DE KO]** **LES GESTES DE KO POUR L36-1** — `docs/preuves/D337/scenarios-ko.md` (six gestes : réserver avec l'e-mail seul, ne rien mettre, un e-mail mal tapé, la demande vue par le pro, un devis converti par e-mail seul, l'arabe). Le rang 42 est clos **sur le code**, pas sur ce regard (précédent des rangs 33, 37, 38, 39). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : tâche de Ko, hors dépôt ; ⚠ redémarrer l'API et les deux sites (le client Prisma a été régénéré). ⛔ *(D338, 27/10/2026 : **FAITS** — les six gestes de `docs/preuves/D337/scenarios-ko.md` ont été joués par Ko avant le 27/10/2026 (déclaration de Ko, consignée telle quelle : la session ne les rejoue pas) ; la condition de clôture du rang 42 est levée.)*
- [ ] **[API][DOC]** **S-55 — L'E-MAIL D'UNE RÉSERVATION N'EST PAS NORMALISÉ COMME CELUI D'UNE FICHE** — `contactEmailSchema` (réservation en ligne et conversion) ROGNE seulement ; `normalizeContactEmail` (fiche : rogné, NFKC, minuscules) fait davantage : « Amina@Example.DZ » est gardé tel que saisi sur `bookings.contact_email` (épinglé par un test, ML-3), « amina@example.dz » désigne une fiche. Signalé par la consigne du rang 42 (3 b), **non aligné**. ⇒ **BLOQUE** : le rapprochement d'une réservation et d'une fiche par l'e-mail (L35-6, la fusion) ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; `packages/types/src/booking.ts`, `quote.ts`, `contact.ts` et ses specs ; ⚠ modifie un comportement existant (l'e-mail stocké change de casse) — décision de Ko ; pas de migration pour les lignes existantes sauf décision.
- [ ] **[I18N]** **LA CLÉ `venue.ui.walkin.needPhone` N'EST PLUS PRODUITE PAR AUCUN CODE** — le `Blocker` « le téléphone est obligatoire » a disparu avec la règle « numéro OU e-mail » (`needIdentifier`) ; la clé reste dans les deux catalogues parce que le plancher du TOTAL de clés de `apps/api/src/common/i18n-parity.spec.ts` interdit de la retirer sans décision. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : documentaire + catalogues (`fr.json`, `ar.json`) + le plancher du test ; **code (compte)** ; sans migration.
- [ ] **[PRO]** **`QuotesSection` (NON MONTÉE) EXIGERAIT ENCORE UN NUMÉRO SI ELLE ÉTAIT REMONTÉE** — son corps de conversion envoie `contactPhone: contact.phone.trim()` et son bouton exige les quatre champs ; le contrat n'exige plus que « un numéro OU un e-mail » (D337). Entrée voisine : « Remonter `QuotesSection`, démontée par la refonte… » (gestion des devis). ⇒ **BLOQUE** : la remontée de `QuotesSection` ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; `apps/pro/src/venues/quotes-section.tsx` et son test ; écran seul.
- [ ] **[API]** **LE `CHECK bookings_contact_reachable` N'A PAS DE TRADUCTION EN ERREUR MÉTIER (ML-13)** — par l'API il est inatteignable (le schéma, qui est la même fonction que l'écran, refuse avant) ; un code futur qui contournerait le schéma verrait une 500 (code SQL `23514`). « Toute violation de contrainte se traduit en erreur métier » (`AGENTS.md`) : le traduire serait une seconde vérité sur la même borne (D55). ⇒ **BLOQUE** : rien ; **à ordonner par Ko** (ou à fermer par une décision écrite « inatteignable »). ⇒ **COÛT** : **code (compte)** ; `bookings.service.ts`, `quote-store.prisma.ts` ; chemin de l'argent ? **non** — aucun montant ne change ; méthode NORMALE.
- [ ] **[OUTIL]** **`jouer-union.py` JOUE `r25`, `r26` ET `solid-s6` SANS LEURS DRAPEAUX** — `r25` exige `--e2e` PUIS `--int` (deux lancements, 11 cibles : 7 + R25-8 + 3), `r26` exige `--e2e`, `solid-s6` exige `--int` : sans eux, le premier jeu de D337 a rendu « 12 non mesurées » (`union-jeu.txt`) ; les rejeux sont dans `union-jeu-2.txt`. ⇒ **BLOQUE** : rien (le rejeu à la main suffit) ; **à ordonner par Ko**. ⇒ **COÛT** : outil sous `docs/preuves/` (ne compte pas, D292) ; une liste de drapeaux par campagne dans la copie suivante.

## Reports du 23/10/2026 — rang 41, L35-4 amendé : la fiche client d'un pro (numéro OU e-mail) et le nom sur le devis (D336)

Détail : section D336 et point d'entrée du rang 41 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D336/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. Compteur tenu **POUR MÉMOIRE** (la limite de cinq est suspendue par Ko, 22/10/2026) : **UN** à la clôture ; **aucune certification** (pause de Ko ; périmètre : DR1 (D336)). Aucune de ces entrées n'a de rang : SEUL le rang 41 était arbitré (consigne v3, section 5).

### Les lots HORS LOT de la consigne v3 (section 6, « HORS LOT » ; section 8) — ouverts, sans rang

- [x] **[API][PRO][RÉSERVATION]** **L36-1 — LA RÉSERVATION PAR E-MAIL SEUL** — DR3 (D336) : `bookings.contact_phone` devient facultatif, avec `CHECK (contact_phone IS NOT NULL OR contact_email IS NOT NULL)` ; le formulaire en ligne exige l'un des deux ; les écrans du pro affichent l'e-mail à défaut du numéro. D'ici là, la conversion d'un devis marche comme aujourd'hui (`POST /quotes/:id/convert` inchangé), et une fiche sans numéro fait DEMANDER le numéro à l'écran de conversion (K-12, livré par D336). ⇒ **BLOQUE** : la conversion d'un devis dont le client n'a donné qu'une adresse ; la précision (5) de l'entrée L35-4 et C-C1 tiennent jusqu'à lui. ⇒ **COÛT** : **code (compte)** ; **migration** sur `bookings` (tranche [L36-1] du schéma ratifié) ; `contact_phone` dans une quinzaine de fichiers TypeScript de production (DR3 : le décompte exact se refait à l'ouverture) ; **contrats modifiés** (`bookingCreateSchema`, `quoteConvertSchema` : s'arrêter et demander) ; e2e du parcours de réservation ; méthode NORMALE (section 5 : « 42 », proposé, pas arbitré) ; **à ordonner par Ko**. ⛔ *(D337, 24/10/2026 : **FERMÉE — RANG 42 CLOS SUR LE CODE** : `bookings.contact_phone` facultatif et `CHECK bookings_contact_reachable` (migration `20261024100000_booking_contact_phone_optional`, sur base non vide), `bookingCreateSchema` et `quoteConvertSchema` : numéro OU e-mail par UNE fonction (`hasContactChannel`), l'e-mail à défaut du numéro dans la liste du pro et la notification, le formulaire en ligne et l'écran de conversion, e2e d'une réservation par e-mail seul ; section D337 de `ZWADJ_CONTINUITE.md`. La précision (5) de l'entrée L35-4 et C-C1 sont PÉRIMÉES. **Les gestes de Ko restent à jouer** (entrée du 24/10/2026).)* ⛔ *(D338 : joués par Ko, 27/10/2026.)*
- [ ] **[API][PDF][DEVIS]** **L36-2 — LE DEVIS BROUILLON NON OFFICIEL** — DR4 (D336) : même compteur que les devis officiels, référence `BROUILLON-AAAA-SSSS-NNNN`, filigrane sur chaque page et préfixe du nom de fichier ; promotion = même ligne, même numéro, `is_official` passe à vrai (exige une fiche avec numéro ou e-mail), ligne d'audit ; un brouillon n'est ni accepté, ni marqué remis, ni converti (garde serveur et `CHECK`) ; NB-6 y entre si Ko le place là. ⇒ **BLOQUE** : **à ordonner par Ko** (section 5 : « 43 », proposé). ⇒ **COÛT** : **code (compte)**, méthode **RENFORCÉE** ; **migration** (`quotes.is_official` et son `CHECK`, tranche [L36-2]) ; `quotes.service.ts` (`deliver`, `convert`), le PDF et le nom de fichier, l'écran ; harnais ; e2e. ⛔ *(D338, 27/10/2026 : **ARBITRÉ par Ko (rang 43, option (a)) ; NB-6 placé HORS de ce lot ; la règle d'arrêt a JOUÉ** — cadrage et cinq questions pour Ko dans `docs/preuves/D338/cadrage.md` ; le code attend ses réponses. L'entrée reste OUVERTE.)*
- [ ] **[API][IDENTITÉ]** **L36-3 — LE PERSONNEL ET LE PIN, CÔTÉ SERVEUR** — DR5 (D336) : un second jeton opaque (la session de personnel), vérifié par un garde global dès que `staff_layer_enabled_at` est posé ; PIN haché par HMAC avec un secret hors base ; jeton d'appareil ; trois essais comptés atomiquement ; expirations ; inactivité côté serveur ; membres désactivés, jamais supprimés ; capacités par rôle ; `audit_logs.actor_member_id`. ⇒ **BLOQUE** : L36-4. ⇒ **COÛT** : **code (compte)**, **chemin d'identité** ; **migrations** (`pro_profiles`, `pro_staff_members`, `pro_staff_devices`, `pro_staff_sessions`, `audit_logs` : tranche [L36-3]) ; **une variable d'environnement de production** (le secret du PIN, à ajouter à `PROD_REQUIRED_EXPLICIT`) ; contrats neufs (s'arrêter et demander) ; essai de concurrence (20 essais parallèles = exactement 3 comptés) ; e2e ; **à ordonner par Ko** (section 5 : « 44 », proposé). ⛔ *(D340, 03/11/2026 : **CADRAGE POUSSÉ, RÈGLE D'ARRÊT JOUÉE, AUCUN CODE** — `docs/preuves/D340/cadrage.md`. Le lot ne tient pas en une session (taille ≈ 2,8 × L36-2) ; la frontière de R-5 est contredite par la tranche (`device_id`) ; la nullabilité de la tranche n'est pas écrite (DR8). **Découpe proposée en trois lots, sans rang (D302)** : **L36-3a-1** « la couche et son Manager » (migration de toute la tranche, garde global fermé par défaut, cookies, activation, connexion, déconnexion, état, changement de mot de passe, pause de 5 échecs, inactivité — K-14 à K-18) ; **L36-3a-2** « le personnel et ses capacités » (K-19 à K-22, table des capacités, audit des fiches) ; **L36-3b** « le PIN » (K-23 et le secret HMAC). ⇒ **BLOQUE** : L36-4 (inchangé) ; **et, avant tout code : la réponse du relecteur** (trois lots ou deux), **la ratification du schéma par Ko** (DR8 : nullabilité, § 5.2 ; garanties de base hors tranche, § 5.3) et **celle des dix contrats K-14 à K-23** (« s'arrêter et demander »). ⇒ **COÛT** : inchangé en nature (code qui compte, chemin d'identité, migrations, une variable de production en 3b, essais de concurrence, e2e) ; **la liste des mots de passe courants** (taille et provenance) est à fixer en 3a-1 ; **les lignes d'audit « création et modification de fiche »** que DR5 liste modifient du code du rang 41 (`pro-clients.service.ts`) ; **le recours administrateur d'un Manager sans second Manager n'est pas livré** (voir l'entrée suivante).)* ⛔ *(D341, 06/11/2026 : **L36-3a-1 EST CODÉ ET CLOS SUR LE CODE** — K-14 à K-18, le quatrième garde global, toute la tranche migrée d'un bloc ; la question du relecteur (trois lots ou deux) est répondue (trois), le schéma est adopté (DR8). **Restent sans rang : L36-3a-2 et L36-3b** ; K-19 à K-23 ne sont pas ratifiés. ⛔ *(D354, 19/11/2026 : **L36-3a-2 est FAIT** (rang 56) ; **K-19 à K-22 sont adoptés par Ko et codés** ; L36-3b et K-23 restent sans rang. Annoté, pas réécrit.)* Section D341 de `ZWADJ_CONTINUITE.md`.)*
- [x] **[API][SÉCU]** ⚠ **SIG-1 — LE `Set-Cookie` DE RÉPONSE EST JOURNALISÉ EN CLAIR : LA VALEUR DE `zwadj_rt` EST DANS LE JOURNAL DES REQUÊTES.** Relevé le 03/11/2026 (D340, `docs/preuves/D340/signalements.md`, mesure M27) : `LoggerModule.forRoot({ pinoHttp: { redact: ["req.headers.authorization", "req.headers.cookie"] } })` (`apps/api/src/app.module.ts:25-32`) masque les en-têtes **entrants** et non le `Set-Cookie` de **réponse** ; avec cette configuration exacte, `pino-http` 10.5.0 l'écrit en clair (bras de contrôle : les entrants sont masqués ; bras du remède : `res.headers["set-cookie"]` ajouté à `redact` le masque). ⚠ **Mesuré au niveau de `pino-http`, pas à travers l'application Nest démarrée.** ⇒ **BLOQUE** : rien aujourd'hui ; **L36-3a-1 doit le fermer pour ses propres cookies** (S-112 du cadrage) ; le réparer avant : **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; `apps/api/src/app.module.ts` (une ligne) et un test qui lit la sortie **réelle** du journal ; pas de migration, pas de dépendance, pas de chemin de l'argent ; e2e : la règle d'`AGENTS.md` l'exige avant un lot qui touche l'auth (à lire par Ko) ; ne mord qu'à partir de `LOG_LEVEL` ≤ `info`, c'est-à-dire en production par défaut. ⛔ *(D341, 06/11/2026 : **RÉPARÉ** — premier commit de code du lot, SEUL (`56b0fd8`) : `res.headers["set-cookie"]` est masqué dans `app.module.ts`, et `apps/api/test/int/log-set-cookie.int-spec.ts` lit la SORTIE RÉELLE du journal de l'application Nest démarrée (D340 ne l'avait mesuré qu'au niveau de `pino-http`) ; la garde est mordue par `neutralize-r44.py`. Les cookies du personnel sont couverts par la même rédaction.)*
- [ ] **[API][IDENTITÉ]** ⚠ **LE RECOURS ADMINISTRATEUR D'UN MANAGER SANS SECOND MANAGER N'EXISTE PAS.** DR5 (`:2116`) : « Manager qui perd son mot de passe : un second Manager le réinitialise (deux conseillés) ; sinon l'administrateur Zwadj après vérification ». Le lot L36-3 ne touche pas aux routes ADMIN (consigne du rang 44, 3 a) : une salle activée dont l'unique Manager perd son mot de passe n'a pour issue qu'un **SQL manuel** (DBeaver) — la procédure n'est écrite nulle part. Aucun client réel n'existe (DR1) ; **cette limite se lève avant le premier**. ⇒ **BLOQUE** : le premier client réel qui active la couche du personnel (MS-6, DR9). ⇒ **COÛT** : **code (compte)** si c'est une route ADMIN (elle relèverait de l'administration, ADM-1 / ADM-2) ; **documentaire** si c'est la procédure SQL seule (ne compte pas) ; chemin d'identité ; **à ordonner par Ko**. ⛔ *(D341, 06/11/2026 : **TOUJOURS OUVERT, ET LA LIMITE MORD DÉSORMAIS** — la couche est ACTIVABLE par l'API depuis L36-3a-1 (K-14) : une salle peut avoir un unique Manager, et le lot ne livre aucune route ADMIN (MP-44) ; la procédure reste un SQL manuel, écrite nulle part. Section D341, § 9.)*
- [x] ⛔ *(D368, 05/12/2026 : **les cinq lots d'écrans sont livrés** (L36-4a à L36-4e) ; restent L36-3c et la réactivation / le changement de rôle, chacun dans son entrée ; les essais de Ko restent dus. Annoté, pas réécrit.)* **[PRO][IDENTITÉ]** **L36-4 — LE PERSONNEL ET LE PIN, LES ÉCRANS** — DR5 (D336) : activation par le propriétaire, écran de verrouillage, gestion des membres. ⇒ **BLOQUE** : **à ordonner par Ko** (section 5 : « 45 », après L36-3). ⇒ **COÛT** : **code (compte)** ; méthode NORMALE et **essais de Ko (forme C de D330)** ; dépend de L36-3 ; écrans de l'app Pro, catalogues FR et AR ; e2e. ⛔ *(D356, 21/11/2026 : **L36-3 est LIVRÉ** (3a-1, 3a-2, 3b : le PIN côté serveur) ; L36-4 reste **à ordonner par Ko** — la mention « dépend de L36-3 » n'est plus un obstacle, elle n'est pas une permission : le rang 59 est « EN ATTENTE DE CADRAGE DU RELECTEUR ». Annoté, pas réécrit.)* ⛔ *(D358, 22/11/2026 : **CADRÉE** — `docs/preuves/D358/cadrage.md` : cinq lots d'écrans L36-4a à L36-4e, dans cet ordre, aucun contrat d'API neuf, aucune migration ; entrées « Reports du 22/11/2026 » ; le rang 61 attend les réponses de Ko à Q1 à Q5. Annoté, pas réécrit.)*
- [ ] **[API][IDENTITÉ]** **L36-5 — L'ANNUAIRE** — DR2 (D336) ; son contrat est **K-13** (entrée suivante). ⇒ **BLOQUE** : **à ordonner par Ko** (section 5 : « 51 », proposé) ; le numéro attend **L35-5** (numéro vérifié), l'e-mail vérifié peut précéder ; **MS-4** (la base légale) avant toute mise en service réelle. ⇒ **COÛT** : **code (compte)**, **chemin d'identité** ; **migration** (`users.directory_visible`, `directory_visibility_changed_at` : tranche [L36-5]) ; quota (30 par jour, 5 par minute et par membre) ; journal (`audit_logs`, l'identifiant en HMAC, jamais en clair) ; normalisation des noms arabes ; e2e.
- [ ] **[API][IDENTITÉ]** **K-13 — LE CONTRAT DE L'ANNUAIRE (NEUF)** — DR2 (D336) ; consigne v3, section 2 d : « l'annuaire est un contrat à part (K-13, lot L36-5), consenti, gardé, journalisé ». Accès : au moins une salle publiée et non supprimée, relu à CHAQUE requête ; entrée : un identifiant vérifié et le nom (nom et prénom seuls refusés) ; sortie : oui ou non ; `directory_visible` faux ⇒ la réponse est identique à « inconnu ». ⚠ La propriété de K-1 (réponse identique pour tout identifiant sans fiche, mesurée par D336) n'est PAS changée par K-13. ⇒ **BLOQUE** : L36-5. ⇒ **COÛT** : **nouveau contrat d'API** (« s'arrêter et demander ») ; le reste est celui de L36-5.
- [ ] **[API][PRO]** **L36-6 — LA TRADUCTION DES NOMS** — DR6 (D336) : proposition automatique, jamais bloquante ; le pro corrige sur place ; le client confirme depuis son compte ; quatre statuts ; dictionnaire et règles dans l'API de Zwadj, AUCUN service externe ; port `NameTransliterator`. ⇒ **BLOQUE** : **à ordonner par Ko** (section 5 : « 52 », proposé) ; le taux de bonnes propositions se mesure sur les **~50 noms réels de Ko** (tâche de Ko, plus bas) avant toute annonce. ⇒ **COÛT** : **code (compte)** ; **migration** (`name_ar_source`, `name_latin_source` sur `pro_client_records` et `quotes` : tranche [L36-6]) ; l'écran du parcours (la question du nom de D336 y devient une proposition) ; aucune dépendance externe.
- [ ] **[API][PRO]** **L36-7 — « POUR LUI-MÊME / POUR QUELQU'UN D'AUTRE »** — tranche [L36-7] du schéma ratifié : `event_for_self`, et le prénom, le nom et le lien de la personne fêtée quand ce n'est pas le client. ⇒ **BLOQUE** : **à ordonner par Ko** (section 5 : « 53 », proposé). ⇒ **COÛT** : **code (compte)** ; **migration** sur `quotes` et `bookings` ; contrats de création du devis et de la réservation modifiés (s'arrêter et demander) ; l'écran ; le PDF.
- [ ] **[PRO][CLIENT]** **L36-8 — L'ONGLET « CLIENTS » DU PRO ET « MES DEVIS » DU CLIENT** — section 5 : « 54 », proposé. ⇒ **BLOQUE** : **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; contrats de LECTURE neufs (la liste des fiches d'un pro ; les devis d'un client) — s'arrêter et demander ; écrans des deux applications ; K-3b (la modification d'une fiche, livrée par D336 sans écran) y trouve son écran.
- [ ] **[API][NOTIFICATIONS]** **L36-9 — LES NOTIFICATIONS E-MAIL ET WHATSAPP** — DR7 (D336) : chaque lot qui change l'état d'un devis ou d'une réservation émet un événement métier ; ce bloc final branche l'e-mail et WhatsApp dessus, et rend `notifications` capable d'écrire à une fiche SANS compte ; les fournisseurs restent derrière leurs ports (J-6). ⇒ **BLOQUE** : les envois réels (le point de branchement `remittance-hook.ts` ne fait rien) ; **à ordonner par Ko** (section 5 : en dernier). ⇒ **COÛT** : **code (compte)** ; **migration** (`notifications.user_id` facultatif et un destinataire hors compte : tranche [L36-9]) ; **dépend des deux comptes fournisseurs** (e-mail, WhatsApp : tâches de Ko au backlog) ; MS-5 (transferts à l'étranger).
- [ ] **[TYPES][TÉLÉPHONE]** **UN MÉLANGE DE CHIFFRES ARABO-INDIENS ET LATINS EST ACCEPTÉ COMME NUMÉRO** — consigne v3, § 6 h, mot pour mot : « connu et HORS LOT : un MÉLANGE de chiffres arabo-indiens et latins est accepté aujourd'hui (« ٠555123456 » rend +213555123456) — ne pas le corriger ici, l'ouvrir au backlog » ; un numéro écrit TOUT en chiffres arabo-indiens est refusé (`packages/types/src/phone.ts`, mesuré par la consigne). ⚠ D336 ne l'a pas corrigé : la fiche (K-1, K-2, K-3b) passe par le même `dzPhoneSchema`. ⇒ **BLOQUE** : **à ordonner par Ko** ; **décision due** : refuser le mélange, ou convertir les chiffres arabo-indiens. ⇒ **COÛT** : **code (compte)** ; `packages/types/src/phone.ts` (`normalizePhone`) et ses tests — partagé par TOUS les champs de téléphone (client, pro, fiches) ; harnais `neutralisation/neutralize-r32.py` (le téléphone) à revérifier.

### Les tâches de Ko NEUVES (section 8) — hors dépôt

- [ ] **[CONFORMITÉ][TÂCHE DE KO]** **LA DÉCLARATION PRÉALABLE DU TRAITEMENT À L'AUTORITÉ (MS-1)** — loi 18-07, art. 12 à 21 : fiches clients, annuaire, personnel. ⇒ **BLOQUE** : la **mise en service réelle**, pas le développement (Ko : « ne pas attendre les retours du juriste »). ⇒ **COÛT** : tâche de Ko, hors dépôt ; aucun fichier.
- [ ] **[CONFORMITÉ][TÂCHE DE KO]** **LE DÉLÉGUÉ À LA PROTECTION DES DONNÉES (MS-2)** — loi 25-11, art. 41 bis. ⇒ **BLOQUE** : la mise en service réelle. ⇒ **COÛT** : tâche de Ko, hors dépôt.
- [ ] **[PRODUIT][TÂCHE DE KO]** **LES ~50 NOMS RÉELS** — le jeu de mesure de L36-6 (DR6 : « le taux de bonnes propositions est mesuré sur les ~50 noms de Ko avant toute annonce » ; « aucun apprentissage sur de vrais noms »). ⇒ **BLOQUE** : la mesure de L36-6. ⇒ **COÛT** : tâche de Ko ; ⚠ de vrais noms sont des données personnelles : le lieu où ils vivent (jamais le dépôt, qui est public) se décide avec L36-6.
- [ ] **[PRODUIT][TÂCHE DE KO]** **LES RÔLES DE LA SALLE PILOTE (Q7)** — DR5 : « MANAGER = tout ; EMPLOYEE = agenda, demandes, devis, clients, réservations, annuaire ; […] (Défaut du relecteur ; à confirmer avec les instructions de la salle pilote, Q7.) ». ⇒ **BLOQUE** : la table des capacités de L36-3. ⇒ **COÛT** : tâche de Ko ; la réponse s'écrit dans un fichier d'autorité AVANT L36-3.
- [ ] **[CONFORMITÉ][TÂCHE DE KO]** **LA LISTE DE CONTRÔLE DE LA MISE EN SERVICE RÉELLE, MS-1 À MS-6** — DR9 (D336), proposée par le relecteur, adoptée par Ko tel quel : MS-1 la déclaration ; MS-2 le délégué ; MS-3 le registre des traitements et le carnet horodaté des accès (loi 25-11, art. 41 bis 2 et 41 bis 3 — les lignes d'audit des lots y servent ; voir « Maintain data-processing register ») ; MS-4 la base légale de l'annuaire (consentement, le défaut de L36-5, ou intérêt légitime — avis du juriste ; le défaut ne change qu'avec lui) ; MS-5 les transferts à l'étranger (art. 44 : hébergement, fournisseur d'e-mail, WhatsApp — rejoint J-6) ; MS-6 la relecture extérieure (forme D de D330) des chemins d'identité (personnel et PIN, annuaire) avant le premier vrai client. Résumés lus, pas un avis juridique. ⇒ **BLOQUE** : la mise en service réelle ; **pas** le développement. ⇒ **COÛT** : tâches de Ko et du juriste, hors dépôt.

### Les limites de ce lot — mesurées, NON corrigées

- [ ] **[PRO]** **APRÈS UN REFUS DE K-5 (409 : la copie a été complétée ENTRE-TEMPS), L'ÉCRAN GARDE SA COPIE VIDE** — la boîte de langue redemande le nom au clic suivant, et le serveur refuse de nouveau ; le client d'API n'a aucune lecture d'UN devis (`GET /quotes/:id` n'existe pas) : l'écran ne peut pas se remettre à jour. Cas : deux personnes (ou deux onglets) complètent le même devis en même temps ; le PDF de l'AUTRE langue, et la conclusion, restent possibles. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; soit un contrat de lecture neuf (s'arrêter et demander), soit une relecture de la liste des devis de la salle ; `apps/pro/src/dashboard/walkin-journey.tsx` et ses tests.
- [ ] **[PRO]** **UNE RÉVISION NE REPREND PAS LE NOM COMPLÉTÉ PAR LA BOÎTE DE LANGUE** — la révision (vN+1) reçoit les noms de l'étape Client de l'écran (K-4) ; le nom complété sur vN par la boîte (K-5) n'y est pas, sauf s'il a aussi été tapé à l'étape Client : le PDF de vN+1 dans cette langue redemande le nom. Quand C-C3 a complété la fiche, l'écran ne la relit pas. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; écran seul (reporter le nom complété dans les noms de l'écran — ⚠ jamais pour une fiche liée, que K-4 refuserait en `409 CLIENT_RECORD_LINKED`) ; `apps/pro/src/dashboard/walkin-journey.tsx` et ses tests.
- [x] **[NEUTRALISATION]** **LE REFUS DE `clientId` À LA CRÉATION D'UN DEVIS (DB-15) N'A AUCUNE CIBLE** — deux tests le mesurent (`apps/api/src/common/client-record.spec.ts`, `apps/api/test/int/quotes.int-spec.ts`), verts ; aucune cible de `neutralisation/neutralize-r41.py` ne le neutralise (relevé : 0 occurrence de `clientId` et de « DB-15 » dans le harnais). Une garde dont la morsure n'est pas prouvée n'est qu'une moitié de garde. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **harnais (compte, D283)** ; une cible dans `neutralize-r41.py` (par exemple la clé `clientId` rendue facultative au schéma de création), son titre relevé par la découverte ; aucun code produit. ⛔ *(D337, 24/10/2026 : **FERMÉE** — la cible T-9 de `neutralize-r41.py` (insertion de `clientId: z.string().uuid().optional(),` avant `clientRecordId`, ancre 1→1, marqueur 0→1) **MORD** : `client-record.spec.ts:138` et `quotes.int-spec.ts:725` rougissent par `AssertionError` (201 au lieu de 400) ; campagne entière 70 sur 70 ; pièces `docs/preuves/D337/dette-r41/`.)*

## Reports du 17/10/2026 — rang 40 REPRIS, la certification (D335)

Détail : section D335 et point d'entrée du rang 40 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D335/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : ZÉRO** à la clôture (rang 40 documentaire, il ne compte pas ; la marque est posée : « Portes vertes AU REPOS le 17/10/2026, et D331, D332 et D333 en font partie »). Les entrées NB-1, NB-3, NB-5 et NB-6 de la section suivante (D334) sont **annotées sur place** par l'arbitrage de Ko du 17/10/2026. **« RANG 41 : EN ATTENTE D'ARBITRAGE DE KO »** (candidat désigné : L35-4).

- [ ] **[TEST][S11-C1 de la lecture adverse de D335] HUIT MUTATIONS PROPRES DE LA SESSION ADVERSE NE SONT MORDUES QUE PAR SES SONDES, PAS PAR UNE SUITE DU DÉPÔT** — MA-3, MA-5, MA-7, MB-7, MB-8, MB-9, MB-10, MB-11 (recompte de `docs/preuves/D334/session-adverse/sortie-5-mutations.txt`, 51 mordues parcourues : aucun canal vitest `unit-api`, `int` ni `pro` ne les mord par une `AssertionError` ; pour MA-3 et MB-10 le canal `int` rend « ÉCHEC SANS ASSERTION », D304). D334 n'en nomme qu'une (MB-9, dans NB-7) ; la décision 1 du relecteur demandait « lis chaque échec (assertion native) ». *Bloque* : rien — la garde est mordue quand on la sonde, et la suite du dépôt (`neutralize-r39.py`, 51 cibles) est jouée par la passe. *Coût* : documentaire pour compléter NB-7 (ne compte pas) ; **si Ko veut qu'une suite du dépôt rougisse pour ces huit gardes** : tests / harnais, compte comme lot de code, méthode renforcée ; **à ordonner par Ko**. ⚠ *Non vérifié* : lesquelles de ces huit gardes `neutralize-r39.py` mord déjà. La passe a joué ses 51 cibles (51 mordues, 0 muette), mais **ne dit pas** lesquelles recouvrent ces huit mutations : il faut rapprocher les deux listes une à une (documentaire, ne compte pas) ; l'entrée se précise à ce rapprochement.
- [ ] **[DOC][P3][S8-C1 de la lecture adverse de D335] « 52 MUTATIONS PROPRES MORDUES SUR 54 » SE LIT 51 SUR 52 PLUS DEUX ÉTALONS.** Les 54 mutations jouées comptent l'étalon positif CAL+ (mord, comme exigé) et l'étalon négatif CAL− (muet, comme exigé) ; les 52 mordues incluent donc CAL+, et la seule mutation propre muette est S-2. La formule est écrite dans la section D334, le point d'entrée du rang 40, le registre (D334) et le RAPPORT de la session adverse ; la pièce `RAPPORT.txt` ne se retouche pas (un instrument et sa pièce se corrigent ensemble ou pas du tout, D295). *Bloque* : rien. *Coût* : documentaire, rectification écrite **à côté** (section D335) ; ne compte pas.
- [ ] **[OUTIL][P3][découvert à la clôture de D335] LE CONTRÔLE « 0 VALEUR RÉELLE » DE D299 (`docs/preuves/D299/outils/aucune-valeur-reelle.py`) ABANDONNE SUR UN JOURNAL QUI NE PORTE AUCUNE VALEUR** (sa calibration ne peut pas placer un positif) : il a fallu retirer de la liste le journal du premier essai de rejeu de la spec du lien (échec d'import, 0 jeton) ; le contrôle cookie de D315, lui, l'accepte. *Bloque* : rien (le journal sans valeur n'a rien à chercher). *Coût* : outil sous `docs/preuves/` (ne compte pas) — une branche « journal à 0 valeur : compté, non calibré » + calibration à deux bras ; **à ordonner par Ko**.
- [ ] **[DOC][P3][découvert à la clôture de D335] LA SPEC DU LIEN DU CALENDRIER (rang 30, `docs/preuves/D322/navigateur/r30-lien-calendrier-pro.e2e.ts`) NE SE REJOUE QUE COPIÉE DANS `e2e/specs/`** : ses imports sont relatifs à ce dossier (`../../packages/i18n/messages/fr.json`, `../playwright.config`, `../fixtures/harness`). Un fichier de configuration qui ne change que le dossier de test échoue (D335, premier essai). *Bloque* : rien — la procédure « copie octet pour octet, rejeu, retrait » est celle de D330 et D335. *Coût* : documentaire (une phrase au protocole des certifications) ; ne compte pas ; **à ordonner par Ko**.
      ⛔ *(D344, 08/11/2026 : **REVENUE DANS LA SUITE** — `e2e/specs/r30-lien-calendrier-pro.e2e.ts`, copie identique à l'octet de l'archive ; verte au départ, deux passes complètes vertes, mord (K-1). « Son retour dans la suite attend la cause de D265 » et « ne se rejoue que copiée dans `e2e/specs/` » / « aucune configuration de rejeu » sont **PÉRIMÉS** : la spec est dans la suite, jouée par sa configuration. Annoté, pas réécrit.)*

## Reports du 15/10/2026 — rang 40, la session adverse de L35-3 et la certification (D334)

Détail : section D334 et point d'entrée du rang 40 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D334/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : TROIS** à l'écriture de ces entrées (rang 40 documentaire, il ne compte pas ; la passe n'a pas eu lieu à cette écriture). ⛔ *(D335, 17/10/2026 : **ZÉRO** — la passe a eu lieu et la marque est posée.)*

- [ ] **[DOC]** **D333 : TROIS IMPRÉCISIONS D'EXACTITUDE ET CINQ LIMITES DE PREUVE, TROUVÉES PAR LA LECTURE ADVERSE DE D334** — **C-C2** (le contrôle de fin de lot dit « 158 chemins déclarés » dans la table à `bd13bb0` : recompté, 152 chemins DISTINCTS, 161 occurrences — ni l'un ni l'autre n'est 158 et la définition du compte n'est pas écrite, D290) ; **C-C3** (le diff de `packages/types/src/quote.ts` ajoute, en plus des deux fonctions de K-6 et K-7, trois exports PUBLICS que F-17 ne nomme pas : `QUOTE_REFERENCE_YEAR_MAX`, `QUOTE_REFERENCE_YEAR_MIN`, `QuoteReferenceParts` — pas des contrats d'API) ; **P-C2** (`etat-machine.txt` et la section D333 écrivent « RAM libre 4 703 Mo … sous la barre » alors que la barre de la sonde est 4 579 Mo : 4 703 lui est supérieur) ; limites : **R-C1** (les 29 tests de `algiersYear` n'ont aucune ligne ROUGE : le fichier n'a pas pu être collecté contre l'état d'avant, et la section range ce point sous « 21 rouges / 6 morsures »), **R-C2** (« les 40 autres rouges … composants neufs : import absent, ou `TypeError` » : les premières lignes de ces blocs sont `TypeError` 23, `Error` 8, `PrismaClientKnownRequestError` 5, `TestingLibraryElementError` 3, `error` 1), **C-C1** (tests et code partent dans le même commit `330762f` — fermé pour le PROCHAIN lot par la décision 2 du relecteur), **P-C1** (le recompte des déclarations `it(` ne retrouve pas +73 pour l'API : `it.each`), **K-C1** (la concurrence est mesurée par des clients du même processus). ⇒ **BLOQUE** : rien (aucun n'a d'effet sur une porte). ⇒ **COÛT** : **documentaire** (ne compte pas) — annoter à leur site les passages de la section D333 ; **à ordonner par Ko**.

### Entrées de la fin de session du 15/10/2026 — la session adverse de L35-3 (NB-1 à NB-9) et la passe qui n'a pas démarré

Forme de Ko (D302) : **ce que l'entrée bloque**, ou « à ordonner par Ko » ; **coût** en termes qui se relèvent. Source : `docs/preuves/D334/session-adverse/RAPPORT.txt`. **Aucune n'a été corrigée par la session adverse (elle ne corrige rien).**

- [x] **[BLOQUANT POUR LA CERTIFICATION — À LA MAIN DE KO] LA RAM LIBRE EST SOUS LA BARRE.** ⛔ **FERMÉE le 17/10/2026 (D335)** — Ko a libéré la mémoire de son poste (arbitrage du 17/10, point 5) ; la passe `r40-20261017-reprise` a démarré (porte dure VERTE : ouverture 5 632,5 puis 5 650 Mo contre la barre 4 579) et **la marque est posée** ; `docs/preuves/D334/passe-r40-20261017-reprise/`. Texte d'origine ci-dessous, conservé : Passe `r40-20261015-1316` : médiane 3 662 puis 3 756,5 Mo, bas de bande 3 649 puis 3 660, **barre 4 579 Mo** ⇒ porte dure d'ouverture rouge, sortie 3, rien lancé. *Bloque* : la certification du rang 40 (D331, D332, D333) et donc **tout lot de code** (condition de Ko : méthode renforcée ⇒ certification immédiate). *Coût* : aucun code ; **environ 1 Go à libérer sur le poste de Ko** (`msedge` : 5 processus non mesurés), puis une session de reprise. Pièces : `docs/preuves/D334/passe-NON-DEMARREE-r40-20261015-1316/`.
- [ ] **[API][NB-1 / F12-C1] UN COMPTEUR DE DEVIS EN RETARD EST UNE PANNE PERMANENTE.** Chaque création de la salle et de l'année échoue (500, `23505`), son incrément est annulé avec la transaction, le compteur ne rattrape donc **jamais** le maximum, jusqu'à un `UPDATE` à la main. Ko a ratifié « 500 en v1 » (F-12) ; **la permanence est un fait de plus** et l'entrée reste ouverte. *Bloque* : rien aujourd'hui (le compteur n'est touché que par la transaction de création). *À ordonner par Ko.* *Coût* : code qui COMPTE (le service de devis), **chemin de l'argent par la règle « ce que le lot touche » (le serveur enregistre une référence)** ⇒ méthode renforcée ; un test d'intégration sur base réelle ; pas de migration. ⛔ *(D335, 17/10/2026 — Ko, point 3 de l'arbitrage, mot pour mot : « NB-1 : la remise à niveau des compteurs de devis entre dans la procédure de restauration d'une sauvegarde (NB-3), piste du déploiement ; l'entrée de code reste ouverte, à ordonner par moi. » ⇒ la réparation à la main du compteur (`UPDATE` au maximum des numéros) est désormais prescrite par la procédure de NB-3 ; **l'entrée de CODE ci-dessus reste OUVERTE, à ordonner par Ko**.)*
- [ ] **[BASE][NB-2 / R-C1, R-C2] LA RÉFÉRENCE D'UN DEVIS N'EST PAS IMMUABLE EN BASE**, à la différence du numéro de salle : `UPDATE quotes SET reference_number = …` et `SET venue_id = …` sont ACCEPTÉS pour une tête sans révision (la clé composite `ON UPDATE RESTRICT` ne protège que les têtes qui ont des révisions, `23001` mesuré). Aucune route de l'API n'émet un tel `UPDATE`. *À ordonner par Ko.* *Coût* : migration à la main (un déclencheur d'immuabilité, comme `venues.number`) + test sur base non vide (D123) ; compte comme lot de code ; méthode renforcée.
- [ ] **[DOC][NB-3 / F6-C1] LA PROCÉDURE DE RESTAURATION D'UNE SAUVEGARDE** n'est pas écrite : après une restauration qui ramène la séquence des salles en arrière, N créations de salle échouent (9 mesurées) avant que la séquence ne dépasse le maximum ; aucun doublon n'est jamais écrit. *Bloque* : le déploiement en production (« ne mord qu'en production »). *Coût* : documentaire (`.md` d'autorité), ne compte pas ; une commande `setval` à prescrire. ⛔ *(D335, 17/10/2026 — Ko, point 3 : « NB-1 : la remise à niveau des compteurs de devis entre dans la procédure de restauration d'une sauvegarde (NB-3), piste du déploiement ». ⇒ **cette procédure porte maintenant DEUX remises à niveau** : la séquence des salles (`venue_number_seq`, `setval` à la valeur maximale de `venues.number`) **et les compteurs de devis** (la table des compteurs `(salle, année)`, à remettre au maximum des numéros de devis de chaque couple — c'est l'`UPDATE` à la main de NB-1). Toujours *documentaire*, ne compte pas ; ***piste du déploiement*** : bloque la production, pas un lot de code. L'entrée de code de NB-1 reste ouverte, à ordonner par Ko.)*
- [ ] **[DOC][NB-4 / DR-C1] LA LISTE « `prisma migrate dev` est INTERDIT » D'`AGENTS.md` NE NOMME NI `quotes_chain_head_fkey` NI `venue_number_seq`** (avec le défaut de `venues.number`) : `prisma migrate diff` propose de les supprimer. *Bloque* : rien. *Coût* : documentaire, deux noms à ajouter dans la liste de `AGENTS.md` (annotation, pas réécriture) ; ne compte pas.
- [x] **[POSTE DE KO][NB-5] LA BASE DE DÉVELOPPEMENT `zwadj` N'A PAS LES DEUX MIGRATIONS** (27 appliquées sur 29) : l'application de développement ne démarrera pas sur cette base avant `pnpm --filter @zwadj/api run prisma:migrate`. *Bloque* : tout usage de l'application de développement sur cette base (dont le constat de Ko sur les scénarios, déjà joué). *Coût* : une commande sur le poste de Ko, hors dépôt ; la migration s'applique proprement à une copie (sonde 1, 29 ✓). ⛔ **FERMÉE le 17/10/2026 (D335)** — Ko, point 1 de l'arbitrage, mot pour mot : « Le 17/10, j'ai appliqué les migrations (`prisma migrate deploy`) et rejoué les six scénarios : ils sont bons. » ; **vérifié** par la lecture adverse de D335 (contrôle X5, SELECT de lecture seule : 29 migrations appliquées et terminées sur `zwadj`, pour 29 dossiers de migration dans le dépôt, comptés par `git`). `docs/preuves/D335/lecture-adverse/confronter-sortie.txt`.
- [x] ⛔ *(D384, 12/12/2026 : **FAIT — rang 86** : un devis daté avant aujourd'hui (heure d'Alger) est refusé à la création et à la révision, `QUOTE_EVENT_DATE_PAST`, 400 ; aujourd'hui passe ; hors périmètre : conversion, promotion, PDF, devis déjà en base. Annoté, pas réécrit.)* **[API][NB-6 / A-13] UN DEVIS POUR UNE DATE D'ÉVÉNEMENT PASSÉE (1999-01-01) EST ACCEPTÉ (201)** : comportement d'**avant** le lot, relevé par la session adverse. *À ordonner par Ko* (« toute modification de comportement non demandée » : on s'arrête et on demande). *Coût* : code (validation de date) + test ; frontière avec la doctrine des bornes (D55) à écrire d'abord. ⛔ *(D335, 17/10/2026 — **DEVIENT UNE DÉCISION DE KO** (point 4 de l'arbitrage, mot pour mot) : « NB-6 : un devis pour une date d'événement antérieure à aujourd'hui (heure d'Alger) sera refusé ; petit lot de code, à placer par moi. » ⇒ **le comportement est tranché ; le LOT est à PLACER par Ko** (un rang). ⚠ *Dérivé par la session, pas une parole de Ko — à confirmer à son cadrage* : le cadrage du lot écrira (a) « aujourd'hui » **en heure d'Alger, jamais dérivé d'une locale ni du fuseau du serveur** (D48 ; le module `algiersYear` de L35-3 est le précédent de lecture de l'horloge) ; (b) **la frontière avec la doctrine des bornes (D55)** — avant d'écrire la borne, écrire le cas RÉEL qu'elle doit accepter (un devis pour un événement AUJOURD'HUI, à Alger, doit passer ; la révision d'un devis dont la date est devenue passée ; la conversion), et ne pas valider la borne deux fois (D55) ; (c) l'horloge **hors du schéma Zod** (D213) ; (d) le code d'erreur et le message bilingues sont un **contrat d'API** : on s'arrête et on demande. *Coût* : code qui COMPTE, **chemin de l'argent** par « ce que le lot touche » (le serveur valide une entrée du devis) ⇒ méthode renforcée.)*
- [ ] **[TEST][NB-7] TROIS MUTATIONS MUETTES OU À MORSURE UNIQUE** : **S-2** (la deuxième lecture de l'horloge du service n'est inéquivalente que si l'horloge avance entre deux lectures : aucune mesure ne la voit), **Q-5** (`createdAt` retiré : n'est mordue que par le test unitaire, Prisma pose `now()` côté client), **MB-9** (la vérification qui LÈVE désarmée : une seule garde la voit). *Bloque* : rien. *Coût* : tests / harnais `neutralize-r39.py` — compte comme lot de code ; à ordonner par Ko.
- [ ] **[BASE][NB-8 / F8-C1] LE DÉCLENCHEUR D'IMMUABILITÉ DE `venues.number` REFUSE LA MODIFICATION, PAS « SUPPRIMER PUIS RÉ-INSÉRER »** une salle sans devis sous un autre numéro. Aucune route ne l'émet (la suppression d'une salle est un soft delete). *Bloque* : rien. *Coût* : migration (un déclencheur de plus) si Ko le veut ; sinon à fermer avec sa raison.
- [ ] **[MESURE][NB-9] NON MESURÉ : LA FILE D'ATTENTE SUR LA LIGNE DE COMPTEUR AU-DELÀ DU DÉLAI D'UNE TRANSACTION INTERACTIVE PRISMA (5 s).** 40 sessions `psql` et 30 requêtes HTTP ensemble n'y arrivent pas. *Bloque* : rien. *Coût* : un test de charge sur base réelle (e2e ou intégration), n'exige pas de code produit ; à ordonner par Ko.
- [ ] **[HARNAIS][R1] LES ÉTIQUETTES DE `r37`, `r38` ET `r39` NE SONT PAS CLASSÉES** selon les branches (1) à (6) du chemin de l'argent : le protocole de la certification les compte « non classées » (D313). *Bloque* : la **reprise de R1** (D313), pas la certification. *Coût* : documentaire pour le classement (une pièce datée), à décider par le relecteur.
- [ ] **[OUTIL][P2] LE RELEVÉ DE `headless_shell` DE LA PASSE EST UN INVENTAIRE À TROIS POINTS (ouverture, après l'e2e, clôture), PAS UN ÉCHANTILLON À CHAQUE RELEVÉ.** La règle 4 de Ko (`headless_shell` = 0 porte dure) est tenue à ces trois points ; un `headless_shell` apparu et disparu entre deux points ne se voit pas. *À ordonner par Ko.* *Coût* : outil de passe (sous `docs/preuves/`, ne compte pas) + calibration à deux bras.
- [ ] **[DOC][P3] « Reports du 16/10/2026 »** : la table d'ouverture et sa recopie dans `ZWADJ_CONTINUITE.md` nomment ainsi la section de ce fichier ; la date réelle est le **15/10/2026** (le titre ci-dessus est juste). La table n'est pas retouchée (recopiée à l'identique de son premier commit). *Bloque* : rien. *Coût* : aucun (écrit ici et dans la section D334).

## Reports du 15/10/2026 — rang 39, L35-3 la numérotation des devis (D333)

Détail : section D333 et point d'entrée du rang 39 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D333/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : TROIS** à l'écriture de ces entrées (rang 39 clos sur le code ; limite de CINQ ; **méthode RENFORCÉE ⇒ certification IMMÉDIATE avant tout autre lot de code**).

- [ ] **[API][CONTRAT]** **F-12 — UN COMPTEUR DÉSACCORDÉ FAIT ÉCHOUER LA CRÉATION D'UN DEVIS EN 500** *(D333, cadrage § 6 point 1, mesuré par le test F-12 et par la mutation E-4 de l'e2e à la main)* — si une ligne de `quote_number_counters` est supprimée ou remise en arrière (restauration partielle, intervention manuelle), la création produit un numéro déjà pris : la base refuse (`quotes_reference_head_unique`), **rien n'est écrit**, aucun doublon n'existe, mais le client de l'API reçoit une **500** sans code métier. ⇒ **BLOQUE** : rien (l'échec est bruyant, c'est le comportement voulu pour une base désaccordée). ⇒ **COÛT** : **code** (compte), **contrat d'API neuf** (un code d'erreur et son message dans les deux catalogues) — donc **décision de Ko avant tout code** ; la traduction vit dans `quote-store.prisma.ts` ; **à ordonner par Ko**. ⛔ *(D334, 15/10/2026 : **arbitrage de Ko, point 3, mot pour mot** : « F-12 : un compteur désaccordé reste une erreur 500 en v1 ; l'entrée du backlog reste ouverte. » — l'entrée reste OUVERTE, rien n'est traduit en erreur métier dans cette version.)*
- [ ] **[EXPLOITATION]** **LA PROCÉDURE DE RESTAURATION D'UNE SAUVEGARDE N'EXISTE PAS POUR LA SÉQUENCE ET LES COMPTEURS** *(D333, cadrage § 6 point 2)* — `setval` de `venue_number_seq` à la valeur maximale n'est que dans la migration ; une restauration d'une sauvegarde plus ancienne pourrait faire reprendre une valeur déjà imprimée. Le test F-6 prouve que la **base refuse** une répétition ; il ne prouve pas qu'une procédure existe. ⇒ **BLOQUE** : la **première restauration réelle** (« ne mord qu'en production »). ⇒ **COÛT** : **documentaire** (ne compte pas, D283 amendé par D292) — écrire la procédure (relire le maximum de `venues.number` et de chaque `last_number` avant de rouvrir) quand l'exploitation existera ; **à ordonner par Ko**.
- [ ] **[MÉTHODE][HARNAIS]** **`lancer-campagnes.py` COMPARE À `HEAD` ET NE SAIT PAS QU'UNE CIBLE EXIGE `--int`** *(D333, mesuré ; s'ajoute aux entrées de D331 et D332)* — sur le lot D333, l'union calculée par le script calibré retient **14 campagnes sur 37** ; le tri seul **9** ; le tri tel que lancé contre `HEAD` **0** (le code est commité). Et `e3d1-s8` et `s11b` rendent des cibles **« non mesurées »** (5 et 4) quand elles sont jouées sans `--int` : le lanceur ne le dit pas avant de jouer. ⇒ **BLOQUE** : rien tant que l'union est rejouée par chaque lot (`docs/preuves/D333/neutralisation/jouer-union.py` en est la pièce). ⇒ **COÛT** : **code** (compte) — `neutralisation/lancer-campagnes.py` : comparer au SHA de départ du lot, par chemin et par nom, et déduire `--int` de ce que la campagne annonce ; **à ordonner par Ko**.
- [ ] **[UI]** **LA RÉFÉRENCE D'UN DEVIS AU-DELÀ DE 9 999 N'EST PAS MESURÉE À 360 px** *(D333, F-11)* — `formatQuoteReference` ne tronque jamais (`10000` reste `10000`) ; une référence à cinq chiffres (`DEVIS-2026-10000-10000 v12`) est plus longue que celles des captures (`DEVIS-2026-0001-0004 v1`, 272 px de boîte à 360 px de fenêtre, sans débordement). ⇒ **BLOQUE** : rien (« ne mord que dans longtemps »). ⇒ **COÛT** : **code** (compte) — une capture ou un test de largeur sur une référence longue, app Pro ; **à ordonner par Ko**.
- [ ] **[TEST]** **`migration-non-empty.int-spec.ts` SE RETARGE ENCORE À LA MIGRATION SUIVANTE** *(D333, rappel de la leçon de D123)* — la sonde épingle la migration de D282 par son NOM (`NOM_D282`) et dérive les attentes de L35-3 ; la prochaine migration l'obligera à bouger encore. ⇒ **BLOQUE** : le prochain lot qui ajoute une migration (il doit retarger la sonde, sinon elle est verte et muette). ⇒ **COÛT** : **code** (compte) — rien à faire avant ce lot ; entrée de rappel ; **à ordonner par Ko** si Ko veut une sonde qui se retarge seule.
- [ ] **[DOC]** **D332 : DEUX ÉCARTS D'EXACTITUDE ET QUATRE CONSTATS, TROUVÉS PAR LA LECTURE ADVERSE DE D333** — **C10 et C-C1** (« 68 fichiers déclarés par une extension » : recompté, 67 fichiers du diff hors la table elle-même ; 68 si l'on compte la table — hypothèse non établie) ; **N6 et N-C2** (la sortie de l'union liste 29 fichiers au « HEAD 1f7b85f » alors que le diff commité en compte 28 : le script comparait à l'ARBRE DE TRAVAIL) ; **R-C1** (le tableau de D332 attribue « 9 rouges, 0 morsure » à la fenêtre de choix ET à la règle du libellé ; les 9 rouges d'import absent sont tous ceux de la fenêtre de choix) ; **N-C1** (« 321 gardes mordues » additionne `r33` sans `--int` (87) et avec (95) alors que les 87 sont des 95 : **234** gardes distinctes ; 321 compte des mesures). ⇒ **BLOQUE** : rien (aucun n'a d'effet sur une porte). ⇒ **COÛT** : **documentaire** (ne compte pas) — annoter à leur site les passages de la section D332 ; **à ordonner par Ko**.
- [ ] **[DOC]** **LE MESSAGE DU COMMIT `f61fa44` ANNONCE DE MAUVAIS COMPTES** *(D333, faute n° 1)* — « 6 + 7 + 4 + 9 + 23 + 12 » : le total vrai est **76 rouges, 36 morsures** (`docs/preuves/D333/rouge/`). Le commit est poussé et **n'est pas réécrit** ; la section D333 fait foi. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **aucun** (entrée de mémoire, pour qu'un lecteur du journal git ne recopie pas le chiffre) ; **à ordonner par Ko** s'il veut la voir fermée.
- [x] **[DOC]** **FERMÉES PAR CE LOT** — les deux entrées de D332 « la condition de clôture du rang 38 » et « la cellule de détail vide d'une ligne « fixe » » ont été fermées **à leur place** dès l'ouverture du lot (commit `f3ae95d`), avec renvoi ; rien n'est supprimé (D276).

## Reports du 14/10/2026 — rang 38, L35-2 le PDF (D332)

Détail : section D332 et point d'entrée du rang 38 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D332/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : DEUX** à l'écriture de ces entrées (rang 38 clos sur le code ; limite de CINQ). Les deux entrées de D331 que ce lot ferme le sont **à leur place**, avec renvoi (« [x] » et une note datée) ; rien n'est supprimé (D276).

- [x] **[PDF][CONDITION DE CLÔTURE]** **LE REGARD DE KO SUR LES SIX PAGES RASTÉRISÉES DE TROIS DEVIS RÉELS, EN FRANÇAIS ET EN ARABE** ⛔ *(D333, 15/10/2026 : **FERMÉE** — Ko a regardé les six pages : « elles sont bonnes. La case vide de la ligne « fixe » me convient. La condition de clôture du rang 38 est levée. » (mot pour mot, `ZWADJ_CONTINUITE.md`, « ARBITRÉ LE 15/10/2026 PAR KO — LE RANG 39 »). L'entrée garde son texte, qui dit ce qui était demandé.)* *(D332, décision 4 du relecteur)* — `docs/preuves/D332/navigateur/pages/` : `devis-sans-prestation-{fr,ar}-p1.png`, `devis-prestations-fixes-{fr,ar}-p1.png`, `devis-quantites-palier-{fr,ar}-p1.png` (envoyées à Ko dans le rapport de fin de lot). À constater : pas de tableau vide ; le récapitulatif (location, prestations, total, acompte) en bloc séparé ; en arabe, de droite à gauche, sans débordement ; la colonne de détail seulement quand une ligne en a un. ⇒ **BLOQUE** : **la levée de la condition de clôture du rang 38** — le rang est clos sur le code (compteur DEUX), pas sur ce regard (précédents des rangs 33 et 37). ⇒ **COÛT** : aucun code ; si Ko constate un défaut, il devient une entrée **à ordonner par Ko**.
- [x] **[PDF][À OBSERVER]** **LA CELLULE DE DÉTAIL D'UNE LIGNE « FIXE » EST VIDE QUAND LA COLONNE EXISTE** ⛔ *(D333, 15/10/2026 : **FERMÉE** — acceptée par Ko : « La case vide de la ligne « fixe » me convient. » ; le rendu de D332 est le rendu voulu, aucun code. L'entrée garde son texte.)* *(D332)* — dans le devis à quantités et à palier, « Décoration florale » (fixe) laisse vide sa cellule de la colonne « Détail » parce que d'autres lignes y ont un détail ; c'est DB-9 (« fixe : rien »), pas un oubli, mais **ce peut ne pas être le rendu voulu** (un tiret, par exemple). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte) — `quote-document.ts` et son spec, un test ; **à ordonner par Ko**.
- [ ] **[TEST]** **LA GARDE DE SOURCE « LE MODÈLE NE CONTIENT AUCUNE MULTIPLICATION NI DIVISION » EST AVEUGLE À `Cents * variable`** *(D332, cible M-9)* — l'expression de `quote-document.spec.ts` ne voit que `Cents` multiplié ou divisé par un **littéral numérique** (`* 0.3`) ; remplacer `formatDZD(l.lineTotalCents)` par `formatDZD(l.lineTotalCents * l.quantity)` ne la fait pas rougir (trois tests de COMPORTEMENT rougissent, eux). Le titre de la garde annonce plus que ce qu'elle mesure. ⇒ **BLOQUE** : rien (la règle des montants est tenue par le comportement). ⇒ **COÛT** : **code** (compte) — une expression de garde élargie sans rougir sur le CSS (`* { box-sizing }`), fichier `quote-document.spec.ts`, la cible M-9 retrouve sa seconde mesure ; **à ordonner par Ko**.
- [ ] **[MÉTHODE][HARNAIS]** **`lancer-campagnes.py` COMPARE À `HEAD` : DÈS QUE LE CODE EST COMMITÉ, IL NE RETIENT PLUS RIEN** *(D332, mesuré ; s'ajoute à l'entrée de D331 sur les chemins relatifs au paquet)* — `neutralisation/lancer-campagnes.py` croise `git diff --name-only HEAD` : sur le lot D332, **7 campagnes** citent un fichier du diff, le tri tel que lancé en retient **0** une fois le code commité (la pièce `docs/preuves/D332/neutralisation/union-sortie.txt`). La décision 1 du relecteur (l'union) a **contourné** le défaut par un script calibré versé comme PIÈCE, pas promu en instrument. ⇒ **BLOQUE** : rien tant que l'union est rejouée par chaque lot ; **la réparation de l'outil** (comparer au SHA de départ du lot, et par chemin relatif au paquet et par nom) reste **à ordonner par Ko**. ⇒ **COÛT** : **code** (compte) — `neutralisation/lancer-campagnes.py` et sa calibration (l'angle mort doit être un bras du test) ; pas d'e2e.
- [ ] **[HARNAIS]** **UNE CAMPAGNE DONT LE PRÉ-VOL ÉCHOUE LAISSE DES FICHIERS `.sauvegarde` DANS L'ARBRE** *(D332)* — `neutralize-act-plafonds.py` et `neutralize-horloge.py` posent `apps/pro/src/dashboard/walkin-journey.test.tsx.sauvegarde` et `apps/pro/src/test-setup.ts.sauvegarde` AVANT leur témoin ; quand le témoin échoue (« ERREUR DE SCRIPT »), les copies restent, **non suivies**, jusqu'au lancement suivant qui les restaure (mesuré : l'arbre était intact, les copies identiques). Un lot qui s'arrête là laisse un arbre sale qu'une reprise ne sait pas lire. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte) — le nettoyage dans `finally` ou la sauvegarde après le témoin, deux harnais ; **à ordonner par Ko**.
- [ ] **[TEST]** **AUCUNE CIBLE DE `neutralize-r38.py` NE REJOUE L'INTÉGRATION** *(D332, S-19)* — les quatre rouges de `quote-document.int-spec.ts` sont versés contre l'état d'avant, mais aucune mutation n'est jouée sur la base réelle et le vrai moteur de rendu pour ce lot (celles du contrôleur et de l'adaptateur restent dans `neutralize-r33.py --int`, 95 sur 95). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte) — un mode `--int` à `neutralize-r38.py` et ses cibles, PostgreSQL réel ; **à ordonner par Ko**.
- [ ] **[DOC]** **D331 : QUATRE ÉCARTS D'EXACTITUDE ET DEUX CONSTATS, TROUVÉS PAR LA LECTURE ADVERSE DE D332** — **R14** (la phrase « par AUCUN fichier hors `docs/` » des rouges de D331 est inexacte à la lettre : les `.md` d'autorité sont à la racine ; l'écart n'est qu'eux), **N24** et **N-C2** (les numéros de ligne a2:161 et a2:191 de la neutralisation à la main pointent un commentaire et une ligne blanche : décalage d'une ligne), **N25b** (« deux fichiers restaurés » : un seul), **T3** et **T-C1** (« 79 lignes de tableau » : 79 est le compte de la version d'avant l'extension 5 ; la table de la clôture en compte 81). ⇒ **BLOQUE** : rien (aucun n'a d'effet sur une porte). ⇒ **COÛT** : **documentaire** (ne compte pas, D283 amendé par D292) — annoter à leur site les passages de la section D331 ; **à ordonner par Ko**.
- [ ] **[MÉTHODE]** **LA NEUTRALISATION À LA MAIN D'UNE SPEC E2E EST UNE PROCÉDURE VERSÉE, PAS UN INSTRUMENT** *(D332 ; prolonge l'entrée de D331 « LES FAITS DE L'E2E DE « MA SALLE » NE SONT NEUTRALISÉS QU'À LA MAIN »)* — `docs/preuves/D332/neutralisation/e2e-a-la-main.py` rejoue deux mutations de `walkin-journey.tsx` contre la spec ciblée et lit le bloc d'échec ; elle n'est pas dans `lancer-campagnes.py` et le lecteur de la règle de D323 (une assertion web-first expirée EST une morsure ; un délai d'action n'en est pas une) n'y est pas codé. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte) — un harnais e2e calibré à deux bras, les lecteurs de `r25`, `r26`, `r29` ; e2e exigée ; **à ordonner par Ko**.

## Reports du 13/10/2026 — rang 37, L35-1 « Ma salle » (D331)

Détail : section D331 et point d'entrée du rang 37 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D331/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, en termes qui se relèvent, sans durée. **Compteur de lots de code non certifiés : UN** à l'écriture de ces entrées (rang 37 clos sur le code). Les entrées fermées ou annotées par ce lot le sont **à leur place**, avec renvoi ; rien n'est supprimé (D276).

- [x] **[PRO][CONDITION DE CLÔTURE]** **LE CONSTAT DE KO SUR « MA SALLE » : TROIS CHEMINS, DANS UN NAVIGATEUR, SANS RECHARGEMENT** ⛔ *(D332, 14/10/2026 : **FERMÉE** — Ko a joué les trois scénarios et la condition de clôture du rang 37 est levée ; `ZWADJ_CONTINUITE.md`, « ÉTAT À LA CLÔTURE DU RANG 37 » annoté et « ARBITRÉ LE 14/10/2026 PAR KO — LE RANG 38 ». L'entrée garde son texte, qui dit ce qui était demandé.)* *(D331, décision 1 du relecteur)* — créer une salle, la modifier, la supprimer depuis l'assistant, chacun suivi d'un retour à « Ma salle » **sans rechargement**. Les trois scénarios sont écrits en langage simple dans `docs/preuves/D331/table-ouverture.md` et au point d'entrée du rang 37 de `ZWADJ_CONTINUITE.md` ; les captures (français et arabe, 1 280 et 360 px) sont dans `docs/preuves/D331/navigateur/images/`. ⇒ **BLOQUE** : **la levée de la condition de clôture du rang 37** — le rang est clos sur le code (compteur UN), pas sur ce regard (précédent du rang 33 : D327 a montré que « clos sur le code » et « constaté par Ko » ne sont pas la même chose) — **et la condition de clôture du rang 33** (constat 4 de Ko, « Ma salle »). Elle ne bloque l'ouverture d'aucun autre rang. ⇒ **COÛT** : un geste de Ko dans un navigateur, documentaire (le constat s'écrit dans un fichier d'autorité, il ne compte pas) ; **à faire par Ko**. La publication n'a pas de scénario pour Ko : aucun geste de Ko ne peut publier une salle aujourd'hui (e2e).
- [ ] **[MÉTHODE][CERTIFICATION]** **L'ÉTAPE 0 DE LA PROCHAINE CERTIFICATION ÉCRIT LES DEUX PORTES QUE KO A ARBITRÉES LE 13/10** *(D331, points 2 et 4 de son texte)* — `headless_shell` = 0 comme **porte dure** (aujourd'hui `passe.py` le relève sans en faire une porte) et le jugement « l'ouverture **ET** la clôture au-dessus de la barre » (aujourd'hui la porte dure ne juge que les relevés d'ouverture). Une règle sans l'outil qui la tient est une garde qui ne mord pas. ⇒ **BLOQUE** : **la prochaine certification** (C1 de la séquence de D-10). ⇒ **COÛT** : documentaire — copie de `passe.py` sous `docs/preuves/<Dnnn>/outils/`, modification déclarée et comptée, calibrée à deux bras, commitée avant la mesure ; ne compte pas (D292). **À écrire dans le protocole de la certification.**
- [ ] **[MÉTHODE][HARNAIS]** **LE TRI `lancer-campagnes.py` NE RETIENT PAS UNE CAMPAGNE DONT LES MESURES SE DÉCLARENT RELATIVEMENT AU PAQUET** *(D331)* — le tri croise `git diff --name-only HEAD` avec les chemins entre guillemets que lit chaque campagne **et qui existent à la racine** ; `neutralize-r33.py` déclare ses mesures `_vitest("@zwadj/pro", "src/venues/create-venue-page.test.tsx")`, un chemin relatif au paquet : réécrire ce test n'a pas fait retenir la campagne, et **c'est une vérification manuelle** (la découverte de `r33`) qui a vu que sa cible C-1 attendait un titre qui ne rougissait plus. **Étendue relevée** (pièce `docs/preuves/D331/releve-chemins-relatifs.txt`, script calibré à deux bras archivé à côté) : **30 campagnes sur 35 déclarent au moins un chemin relatif au paquet** (5 n'en déclarent aucun : `argon2`, `b7`, `budgets`, `horloge`, `r26`) ; c'est un compte de CHEMINS DÉCLARÉS, pas de tests manqués. ⇒ **BLOQUE** : rien aujourd'hui ; **pour ces 30 campagnes, un changement de TEST (et non de la source mutée) peut périmer une cible sans que le tri le dise**. ⇒ **COÛT** : **code** (compte — il touche `neutralisation/lancer-campagnes.py`, un harnais) ; un relevé des mesures relatives au paquet d'abord (D275), une calibration à deux bras, les campagnes touchées rejouées ; pas de migration, pas de contrat ; **à ordonner par Ko**.
- [ ] **[PRO]** **LE PANNEAU GAUCHE ET LE SÉLECTEUR DE SALLE NE SONT RAFRAÎCHIS QU'À L'ENTRÉE DE LA LISTE OU À UN ENREGISTREMENT** *(D331, limite écrite d'avance, S-4)* — les créneaux, les prestations, l'acompte, les photos et la visite virtuelle ne déclenchent pas de relecture ; le tableau de bord, les demandes, le calendrier et les réservations ne relisent pas à leur entrée. Un nom ou une photo de couverture modifiés dans une de ces sections ne se voient dans le panneau gauche qu'après un passage par « Ma salle ». ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte), fichiers `apps/pro/src/venues/*-section.tsx` et le fournisseur, tests, harnais ; pas de migration, pas de contrat ; e2e non exigée ; **à ordonner par Ko**.
- [ ] **[PRO]** **UNE SALLE SUPPRIMÉE AILLEURS, ET LE PRO ENREGISTRE : LA LISTE RESTE PÉRIMÉE JUSQU'À L'ENTRÉE** *(D331)* — `saveAndGo` sur un 404 passe à l'état « introuvable » sans relire ; le libellé « Mes salles » et la salle courante gardent la salle disparue jusqu'à la prochaine entrée dans « Ma salle ». ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (une ligne dans `edit-venue-page.tsx`, un test) ; **à ordonner par Ko**.
- [x] **[PRO][À OBSERVER]** **LE TITRE DE LA LISTE RESTE « MES SALLES » QUAND LE MENU DIT « MA SALLE »** ⛔ *(D332, 14/10/2026 : **FERMÉE** — S-11 faite au rang 38 : le titre de la page et le menu importent la MÊME règle, `venuesLabelKey` (`apps/pro/src/shell/venues-label.ts`) ; « Ma salle » jusqu'à une salle, « Mes salles » dès la seconde ; mesuré par `venue-list.test.tsx`, `venues-label.test.ts`, `App.test.tsx`, les cibles T-1 à T-5 de `neutralize-r38.py` et les captures `docs/preuves/D332/navigateur/sortie/salles-{fr,ar}-1280.png`. L'entrée garde son texte.)* *(D331, observé sur les captures)* — avec une seule salle, le menu du haut dit « Ma salle » et le `<h1>` de la page « Mes salles ». D78 ne rend adaptatif que le libellé du **menu** ; **ce peut être voulu**. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : si Ko le veut, **code** (compte) — une clé de message et un test, fichiers `venue-list-page.tsx` et les deux catalogues ; **à ordonner par Ko**.
- [ ] **[TEST]** **LA PROTECTION DE `idleRef` CONTRE LE MONTAGE DOUBLÉ DE `StrictMode` N'EST MESURÉE PAR AUCUN TEST** *(D331, limite)* — React regroupe les deux mises à jour : sans le garde, la relecture d'entrée ne part pas deux fois en test ; seule la neutralisation L-1 (retirer la demande de relecture) met F-5 au rouge. Le commentaire de la garde A2 prétendait le contraire avant d'être confronté à la neutralisation à la main (faute n° 3, section D331). De même, la capture instantanée de `listMine` « à l'appel » du faux serveur n'est mesurée que par la cible P-6. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte) — un test ou une cible qui mesure le garde, ou le retrait du garde s'il est inutile ; fichier `pro-venues-context.tsx` et son test ; **à ordonner par Ko**.
- [ ] **[TEST][E2E]** **LES FAITS DE L'E2E DE « MA SALLE » NE SONT NEUTRALISÉS QU'À LA MAIN** *(D331)* — la pièce `docs/preuves/D331/neutralisation/e2e-a-la-main.txt` porte la sortie, la procédure n'est pas versée comme instrument (D291) ; la règle du relecteur de D323 (une assertion web-first expirée est une morsure si l'échec lu montre l'appel `expect`) n'est codée dans aucun lecteur de harnais. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (compte) — un harnais e2e pour `r37` et les lecteurs de `r25`, `r26`, `r29` (D323 : « les signatures se RELÈVENT et se calibrent à deux bras avant d'être codées ») ; e2e exigée ; **à ordonner par Ko**.
- [ ] **[DOC][INFRA]** **LES JOURNAUX BRUTS DES SIX PORTES DE D331 NE SONT PAS VERSÉS, ET L'EXTRACTEUR EST JETABLE** *(D331)* — `docs/preuves/D331/portes/*.txt` porte le SHA-256 du journal brut et ce que l'extracteur a parcouru, mais ni les journaux (celui de l'e2e porte des jetons) ni l'extracteur ne sont au dépôt : **les chiffres des extraits ne se rejouent pas à partir du dépôt**. La calibration de l'extracteur (cas vrai : les journaux versés de D330) a eu lieu et est dite dans la section D331. ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire sous `docs/preuves/D331/portes/` (ne compte pas, D292) : une extension de la table, les cinq journaux sans jeton (`typecheck`, `lint`, `build`, `test`, `test-int`) et l'extracteur archivé comme pièce, un audit de secrets ; **à ordonner par Ko**.
- [ ] **[DOC]** **D330 : UNE BORNE ABSENTE ET UNE PHRASE FAUSSE DE LA BASE LOCALE** *(D331, constats P-C1 et P-C2 de la lecture adverse)* — (a) le bloc « ÉTAT DE FIN DE SESSION » de D330 écrit « 230 fichiers au diff depuis 4202dd4, 0 hors » sans nommer le SHA de fin (230 vaut jusqu'à `77de612` ; 433 à la clôture) — **annoté à son site par ce lot** ; (b) « ce qui prouvait la faute n'existe plus dans git » est faux de la base locale tant que le reflog retient `0b74877` — **copie versée** (`docs/preuves/D331/lecture-adverse/d330-table-avant-amend-0b74877.md`). ⇒ **BLOQUE** : rien ; **FAIT** par ce lot ; l'entrée reste pour garder la trace d'une imprécision de borne que D330 n'a pas vue lui-même.

## Reports du 13/10/2026 — rang 36 (reprise) : la seconde passe de la certification qui couvre D325 et D326 (D330)

Détail : section D330 et point d'entrée du rang 36 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D330/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée. **Compteur de lots de code non certifiés : DEUX** à l'écriture de ces entrées (rangs 32 et 33) — la seconde passe n'a pas eu lieu quand elles sont écrites ; l'état à jour est celui du point d'entrée. **Aucune de ces entrées n'a de rang** (règle de D302) : chacune attend l'arbitrage de Ko. ⛔ *(D330, fin de session : **la seconde passe a eu lieu, la marque est posée, le compteur est à ZÉRO** ; les deux entrées ajoutées en fin de cette section portent le rang 37 et la question de la RAM.)*

- [ ] **[REVUE][IDENTITÉ]** **LA RELECTURE HUMAINE EXTÉRIEURE DE LA VÉRIFICATION DU TÉLÉPHONE ET DE LA FUSION, AVANT LA MISE EN LIGNE RÉELLE** *(« D », proposition du relecteur adoptée par Ko le 12/10/2026, troisième texte : « D au backlog, piste du déploiement »)* — un relecteur humain extérieur (développeur ou spécialiste sécurité) relit L35-5 (la vérification du téléphone) et L35-6 (la fusion) **une fois**, avant la mise en ligne réelle ; **pas à chaque lot**. ⇒ **BLOQUE** : **la mise en service réelle de L35-5 et de L35-6** (pas leur code, qui suit la forme B plus la liste C). ⇒ **COÛT** : hors dépôt (une personne extérieure, ce que Ko choisit) ; documentaire ensuite ; **à ordonner par Ko**. ⛔ *(D336, 22/10/2026 : **SUSPENDUE avec la pause** des certifications ; elle reste une condition de la MISE EN SERVICE RÉELLE, non levée ; **MS-6** (DR9, D336) l'étend au personnel, au PIN et à l'annuaire.)*
- [ ] **[TEST][INFRA]** **LA RÉPARATION DURABLE : LES TESTS D'INTÉGRATION IMPOSENT LEURS URL** — à D329 deux tests ont rougi parce que le `.env` local de Ko (lu par `dotenv/config` dans `apps/api/test/int/setup-env.ts`) portait des URL de tunnel ; la voie (b) de D329 (« un lot de code fixe les URL dans `setup-env.ts` ») est **FERMÉE comme voie de déblocage** (Ko a choisi (a) : il a remis `CLIENT_URL` et `CORS_ORIGINS` à leur valeur locale, et la passe se rejoue en entier) — mais **la fragilité demeure** : tout autre `.env` modifié l'exposerait de nouveau. ⇒ **BLOQUE** : rien dans le critère courant (la porte d'ouverture sur les `.env` de la seconde passe couvre la certification) ; **lot de code APRÈS la certification**. ⇒ **COÛT** : **code (compte)** : 1 fichier de test (`apps/api/test/int/setup-env.ts`) et son test, pas du chemin de l'argent, pas de migration, pas de contrat ; **à ordonner par Ko**.
- [ ] **[REVUE][NAVIGATEUR]** **LES LISTES C DE L35-5 ET DE L35-6, ÉCRITES AVANT LE CODE** *(décision 4 du relecteur, 12/10/2026)* — chacune à partir des modes de défaillance du lot, **versée au cadrage du lot** ; le rapport de clôture du lot dit, **scénario par scénario**, ce que Ko a constaté. Elles sont des scénarios en langage simple, 10 à 15, que Ko joue dans le navigateur sur la pile de développement ; il ne lit pas de code. ⇒ **BLOQUE** : le premier fichier de code de L35-5 et de L35-6. ⇒ **COÛT** : documentaire (le cadrage de chaque lot) ; **à ordonner par Ko** avec le rang de chaque lot.
- [ ] **[DOC]** **TROIS ÉCARTS D'EXACTITUDE DE D329, RAPPORTÉS PAR LA LECTURE ADVERSE DE D330, NON CORRIGÉS DANS D329** — **T1** : la table d'ouverture de D329 n'est pas recopiée dans un `.md` d'autorité (0 ligne sur 17 ; D328 : 18 sur 18) — **la règle 3 de l'ordre des commits (`AGENTS.md`, D328) n'a pas été tenue** ; **R41** : « l'IDE +110 Mo » vaut +111 dans les inventaires ; **O5** : « quatre bras de calibration de plus » — `lire-campagnes.py` en ajoute cinq (le douzième est un contrôle de déclaration, sans bras négatif ; « 12 bras sur 12 » est exact). Et deux constats : **C-C1** (la lettre de la règle des extensions n'est pas tenue à l'octet pour les 198 chemins de l'extension 2 : le correctif `1235ef4` suit le commit des pièces) ; **O-C2** (le « 16 » de l'en-tête de `simuler-non-demarrage.py` est un `grep -c` du fichier entier, non du seul code : 13 lignes). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : documentaire (annotations, jamais de réécriture) ; **à ordonner par Ko**. *Sortie : `docs/preuves/D330/lecture-adverse/confronter-sortie.txt`.*
- [ ] **[ORDRE][CERTIFICATION]** **LE RANG 37 ET LA SUITE ARBITRÉE APRÈS LA MARQUE DU 13/10/2026** *(D330, clôture)* — compteur **ZÉRO** ; la révision de D-10 s'exécute : [L35-1, L35-2] → certification → [L35-3, L35-4] → certification → ADM-1 → certification → ADM-2 → certification, **chaque lot au rang que Ko lui donne** (D302). Candidat désigné du **rang 37** : **L35-1 (« Ma salle »)**. ⇒ **BLOQUE** : L35-1 à L35-4, ADM-1, ADM-2 (aucun n'a de rang). ⇒ **COÛT** : l'arbitrage lui-même (documentaire) ; deux lots de code non certifiés sont tenables, un troisième ne l'est pas (D270) ; **à ordonner par Ko**. ⛔ *(D331, 13/10/2026 : **rang 37 ARBITRÉ PAR KO (L35-1) et CLOS SUR LE CODE** ; compteur ZÉRO → UN ; **« RANG 38 : EN ATTENTE D'ARBITRAGE DE KO »**, candidat désigné : **L35-2** (le PDF). La suite : L35-2 → certification → [L35-3, L35-4] → certification → ADM-1 → certification → ADM-2 → certification, chaque lot au rang que Ko lui donne. Reste ouvert : L35-2 à L35-4, ADM-1, ADM-2.)*
- [x] **[MÉTHODE][CERTIFICATION]** **LA MARQUE DU 13/10/2026 EST POSÉE MALGRÉ UNE RAM SOUS LA BARRE EN COURS DE FENÊTRE — DÉCISION DE KO** *(D330)* — 1 relevé de sonde sur 21 (`sonde-avant-int-solid-s2`, médiane 4 559,5 contre 4 579, bande 4 551-4 567) et 248 échantillons sur 312 (2 à `node` = 0, min 2 454 Mo) sont sous la barre, `chrome` à 0 partout ; la porte dure d'ouverture et le relevé de clôture sont au-dessus. La session a lu le point 7 **tel qu'écrit** (écart n° 9, écrit avant la mesure). ⇒ **BLOQUE** : rien tant que Ko ne retire pas la marque ; **s'il la retire, le compteur revient à DEUX et le rang 36 se rouvre**. ⇒ **COÛT** : décision de Ko — documentaire ; **à ordonner par Ko**. *Annote et reprend l'entrée « L'AMBIANT A PASSÉ SOUS LA BARRE ENTRE LES MESURES » de « Reports du 12/10/2026 ».* ⛔ *(D331, 13/10/2026 : **FERMÉE PAR KO** — point 1 de son texte, mot pour mot : « La marque de D330 est gardée. » ; point 2 : la RAM se jugera, pour les prochaines certifications, à l'ouverture ET à la clôture, `chrome` > 0 disqualifie toujours, un relevé intermédiaire sous la barre est noté (règle permanente, `AGENTS.md`). Le compteur ne revient pas à DEUX ; le rang 36 reste clos. Lecture adverse de D331, M-C1 et V-C2.)*

## Reports du 12/10/2026 — rang 36, la certification qui couvre D325 et D326 : passe jouée, marque REFUSÉE (D329)

Détail : section D329 et point d'entrée du rang 36 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D329/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée. **Compteur de lots de code non certifiés : DEUX, inchangé** — la passe `r36a-20261012-1651` a eu lieu, `test:int` est rouge (2 tests), **aucune marque** : aucun lot de code ne s'ouvre (D270). **Aucune de ces entrées n'a de rang** (règle de D302) : chacune attend l'arbitrage de Ko. ⛔ *(D330, 13/10/2026, fin de session : **PÉRIMÉ** — compteur **ZÉRO**, marque posée le 13/10/2026, « aucun lot de code ne s'ouvre » est levé ; entrée « Reports du 13/10/2026 ».)*

- [ ] **[TEST][INFRA]** **`test:int` LIT LE `.env` LOCAL DE KO, ET C'EST CE QUI A REFUSÉ LA MARQUE** — `apps/api/test/int/setup-env.ts` importe `dotenv/config` : toute variable du `apps/api/.env` (ignoré par git, modifié le 12/10/2026 à 11:43) entre dans les tests. `CLIENT_URL` et `CORS_ORIGINS` y pointent un tunnel de développement ; deux tests attendent `http://localhost:3000` — `register.int-spec.ts` (« inscrit un CLIENT : 201… email FR avec lien /fr ») et `forgot-password.int-spec.ts` (« le lien pointe vers le bon front »). **Mesuré** (`docs/preuves/D329/diagnostic-test-int/`, hors passe, ne certifie rien) : sans rien changer, **2 échecs sur 10** ; avec `CLIENT_URL=http://localhost:3000` en variable d'environnement, **10 sur 10**. Le code est celui de D326 (468/38 vert à sa clôture) ; **ce n'est pas un défaut de D325 ni de D326**. ⇒ **BLOQUE** : la certification du rang 36 (donc tous les lots de code, D270). ⇒ **COÛT** : deux voies, au choix de Ko — **(a)** il ramène `CLIENT_URL`/`CORS_ORIGINS` à leur valeur locale et la passe se REJOUE EN ENTIER (aucun code ; une passe partielle ne certifie pas, D218) ; **(b)** un lot de **code** fixe les URL dans `setup-env.ts` (1 fichier de test : **COMPTE**, D283/D292 ; pas du chemin de l'argent) — la même fragilité guette alors toute autre variable du `.env` ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : voie **(a) FAITE par Ko** (« J'ai remis `CLIENT_URL` et `CORS_ORIGINS` à leur valeur locale ; la passe se rejoue en entier »), voie **(b) FERMÉE** comme déblocage ; **la réparation durable** (les tests imposent leurs URL) reste ouverte : « Reports du 13/10/2026 ».)*
- [ ] **[MÉTHODE][CERTIFICATION]** **L'ARBRE IMMOBILE NE VOIT PAS UN FICHIER IGNORÉ PAR GIT, ET UNE ENTRÉE DE `test:int` EN EST UN** — `arbre-1` à `arbre-6` rendent `HEAD` et 0 ligne de statut : exacts, et muets sur `apps/api/.env`, modifié cinq heures avant la passe. ⚠ **L'avertissement était dans la session dès son ouverture** (l'IDE de Ko avait ce fichier ouvert) et n'a pas été relevé à l'étape 0. ⇒ **BLOQUE** : toute certification future (une entrée non relevée la rend rouge sans qu'aucun contrôle ne dise pourquoi). ⇒ **COÛT** : documentaire/outillage sous `docs/preuves/` (ne compte pas, D292) : relever l'**empreinte SHA-256 et la date** de `apps/api/.env` — jamais ses valeurs — à l'étape 0 et aux six contrôles ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **EN PARTIE FAIT pour la seconde passe** — décision 2 du relecteur : l'empreinte SHA-256 et l'hôte de chaque variable d'URL des `.env` que lit une porte sont relevés à l'ouverture et à la clôture, sans valeur ; un hôte non local à l'ouverture empêche la passe de démarrer. L'entrée reste ouverte pour les six contrôles intermédiaires.)* ⛔ *(D331, 13/10/2026 : **DÉCIDÉE PAR KO** — point 3 de son texte : le contrôle des `.env` (empreinte et hôte de chaque variable d'URL, sans valeur ; hôte non local à l'ouverture = la passe ne démarre pas ; empreintes différentes à la clôture = marque refusée) **devient une règle permanente de toute certification** (`AGENTS.md`). Reste ouvert : **les six contrôles intermédiaires** (l'arbre immobile), non décidés.)*
- [ ] **[MÉTHODE][SÉCU]** **LE VERSEMENT NE REFUSE QUE LE NOM `e2e.log`** — `outils/verser.py` (copie de D319) copie tout le dossier de la passe sauf ce nom. Le journal brut de `test:int` n'avait jamais porté de valeur ; à D329 deux assertions échouées ont fait imprimer par vitest le TEXTE REÇU de deux e-mails (deux liens `…?token=` de 43 caractères sur un hôte de tunnel). Il a fallu le retirer à la main avant le versement (extrait par `outils/extraire-testint.py`, 2 lignes retirées sur 473). ⇒ **BLOQUE** : la prochaine passe dont une porte échoue ; ⇒ **COÛT** : documentaire (le versement doit chercher les valeurs AVANT de copier, au lieu de refuser un nom) ; **à ordonner par Ko**.
- [x] **[MÉTHODE][RAM]** **L'AMBIANT A PASSÉ SOUS LA BARRE ENTRE LES MESURES** — 11 relevés de sonde sur 21 sous 4 579 Mo, et **12 échantillons sur 23 à `node` = 0** (min 3 888 Mo) ; sur les 310 échantillons sous la barre (sur 326), 298 ont des `node` — la charge qu'on certifie (point 7) — et 12 n'en ont pas. Ce qui a bougé entre l'ouverture et la clôture (inventaires de `sonde-ouverture-1.txt` et `sonde-cloture.txt`) : `vmmemWSL` 395 → 792 Mo (la base de `test:int`), `powershell` 357 → 590 Mo (l'échantillonneur et les sondes), l'IDE +110 Mo. Les clauses écrites du point 7 ne disqualifient que `chrome` > 0 ; la porte dure ne porte que sur l'ouverture. ⇒ **BLOQUE** : rien (la marque est refusée pour une autre raison) ; ⇒ **COÛT** : décision de Ko — une barre tenue à l'ouverture seulement suffit-elle ? — documentaire ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **REPRISE À LA SECONDE PASSE** — 1 relevé de sonde sur 21 sous la barre (11 à D329) et 248 échantillons sur 312 (310 sur 326 à D329), `chrome` 0 partout ; la marque est posée sur le point 7 tel qu'écrit ; la décision de Ko est l'entrée « LA MARQUE DU 13/10/2026 EST POSÉE MALGRÉ UNE RAM SOUS LA BARRE » ci-dessus.)* ⛔ *(D331, 13/10/2026 : **FERMÉE PAR KO** — réponse à la question « une barre tenue à l'ouverture seulement suffit-elle ? » : **non**, pour les prochaines certifications — point 2 de son texte (« l'ouverture et la clôture doivent être au-dessus de la barre »). La passe de D330 satisfait la règle (lecture adverse de D331, M9). L'outil qui la tient reste à écrire à l'étape 0 de la prochaine certification (entrée de « Reports du 13/10/2026 — rang 37 »).)*
- [ ] **[MÉTHODE][OUTIL]** **`declarees.py` (D310) EST PÉRIMÉ POUR `r32` ET `r33`** — il rend `n = None` pour les deux (cibles construites par une fonction) et range `r33` « `--tout` » (`INT = "--int" in sys.argv[1:]`) : total déclaré **249** au lieu de **416**, et `r33` n'aurait jamais été rejoué en `--int`. Adapté à D329 par des COPIES (`docs/preuves/D329/outils/`, modifications comptées) ; la pièce de D310 n'est pas retouchée (instrument et pièce se corrigent ensemble, D295). ⇒ **BLOQUE** : la prochaine certification, qui reprendra les copies de D329 ou refera l'adaptation ; ⇒ **COÛT** : documentaire ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **reconduit** — la seconde passe a repris les COPIES de D329 (`passe.py`, `lire-campagnes.py`, `verser.py` sous `docs/preuves/D330/outils/`, modifications comptées) ; la pièce de D310 n'est pas retouchée ; l'entrée reste ouverte.)*
- [ ] **[PRODUIT][DOC]** **LES 167 CIBLES DE `r32` (65) ET `r33` (102) SONT « NON CLASSÉES »** — aucune décision ne les range dans une branche (1) à (6) ; `r33` contient « le PDF imprime la valeur STOCKÉE » (M-1 à M-3, I-4) : l'instruction de paiement (branche 6) ? ⇒ **BLOQUE** : le poids de l'étiquette (D313), pas une marque ; ⇒ **COÛT** : décision de Ko ou du relecteur, documentaire ; **à ordonner par Ko**.
- [ ] **[E2E]** **LA SPEC DU LIEN N'A AUCUNE CONFIGURATION DE REJEU** — `docs/preuves/D322/navigateur/r30-lien-calendrier-pro.e2e.ts` suppose `e2e/specs/` (chemins relatifs `../playwright.config`, `../fixtures/harness`) ; D329 l'a rejouée par une copie octet pour octet dans `e2e/specs/`, retirée ensuite (arbre propre vérifié), 2 passés. ⇒ **BLOQUE** : rien ; l'enquête D265 est le lot qui la remet dans la suite ; ⇒ **COÛT** : documentaire ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **reconduit** — rejouée une seconde fois par la même copie octet pour octet dans `e2e/specs/` (`cmp` identique), retirée ensuite, arbre propre : 2 passés ; l'entrée reste ouverte.)*
      ⛔ *(D344, 08/11/2026 : **REVENUE DANS LA SUITE** — `e2e/specs/r30-lien-calendrier-pro.e2e.ts`, copie identique à l'octet de l'archive ; verte au départ, deux passes complètes vertes, mord (K-1). « Son retour dans la suite attend la cause de D265 » et « ne se rejoue que copiée dans `e2e/specs/` » / « aucune configuration de rejeu » sont **PÉRIMÉS** : la spec est dans la suite, jouée par sa configuration. Annoté, pas réécrit.)*
- [ ] **[DOC][BACK]** **QUATRE CONSTATS DE LA LECTURE ADVERSE DE D328, RAPPORTÉS ET NON DÉCIDÉS** — **(a)** « la règle de la tranche A10 » a un TITRE au backlog (`### 5.1ter … Lot A10 — chemins sensibles, revue humaine obligatoire`) mais aucune procédure : ni QUI relit, ni QUAND — **BLOQUE** L35-5 et L35-6 (leur méthode) ; **(b)** D61 est le corps de la demande de VISITE, la demande de réservation de fête exige `contactPhone` *(⛔ D337 : périmé — numéro OU e-mail)* : la portée de DB-8 (décision 2 du relecteur) est à confirmer — **BLOQUE** L35-4 ; **(c)** DB-11 (« modifier une fiche ») n'a aucun contrat dans K-1 à K-11 — contrat neuf à nommer, **s'arrêter et demander** — **BLOQUE** L35-4 ; **(d)** DB-17 × R8 : quand le nom du devis diffère de la fiche, la langue complétée par la boîte irait dans la fiche et mélangerait deux identités — **BLOQUE** L35-4 et la boîte de L35-2. ⇒ **COÛT** : documentaire ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **(a) TRANCHÉ par Ko** — forme B plus C pour L35-5 et L35-6, D au backlog ; **(b) erratum du relecteur** : D61 est vrai de la visite, faux de la réservation — la règle de Ko ne change pas ; **(c)** le contrat « modifier une fiche » est **nommé à l'entrée de L35-4** ; **(d) DÉCIDÉ par Ko** : la boîte complète toujours la copie du nom sur le devis, la fiche seulement si les deux noms sont les mêmes. L'entrée n'est plus un blocage de L35-4, L35-5 et L35-6.)*
- [ ] **[DOC]** **LES NEUF DÉCISIONS DE LA SESSION DE D328 RESTENT À RATIFIER PAR KO** (huit numérotées + la lecture de « A10 », dont l'affirmation « aucune autre définition » est fausse) — liste, une phrase chacune, au rapport de fin de lot de D329. ⇒ **BLOQUE** : rien de code ; ⇒ **COÛT** : documentaire ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **RATIFIÉES par Ko le 12/10** — 1 à 6 et 8 ; la 7 comme proposition, à trancher dans L35-4 ; la 9 tranchée ; et les dix décisions de la session D329 le sont aussi.)*

## Reports du 11/10/2026 — rang 35, le cadrage de la base de données client et du lot correctif (D328)

Détail : section D328 et « ⛔ CADRAGE DU RANG 35 » de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D328/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée. **Lot documentaire : aucune ligne de code n'est écrite ; le compteur de lots de code non certifiés reste DEUX** — aucune entrée ci-dessous ne s'ouvre avant la certification (D270). **Aucune de ces entrées n'a de rang** (règle de D302) : chacune attend l'arbitrage de Ko. ⛔ **La place arbitrée par Ko** : certification → lot correctif → ADM-1 → certification → ADM-2 → certification.

- [x] **[CERTIFICATION]** **LA CERTIFICATION QUI COUVRE D325 ET D326 — CANDIDAT DÉSIGNÉ DU RANG 36, NON ARBITRÉ** — première marche de l'ordre arbitré ; ramène le compteur de DEUX à ZÉRO. ⇒ **BLOQUE** : **tous les lots ci-dessous** (aucun lot de code ne s'ouvre avant elle, D270). ⇒ **COÛT** : lot de certification (ne compte pas), protocole commité avant toute mesure (règle de Ko, D321), planchers et campagnes du lanceur ; **à ordonner par Ko**. ⛔ *(D329, 12/10/2026 : **ARBITRÉ PAR KO** (« Rang 36 : j'arbitre la certification. »), **passe jouée, MARQUE REFUSÉE** — `test:int` rouge, 2 tests, `.env` local ; rang 36 OUVERT, NON CLOS ; compteur DEUX ; entrées « Reports du 12/10/2026 ».)* ⛔ *(D330, 13/10/2026 : **SECONDE PASSE** — Ko a remis `CLIENT_URL` et `CORS_ORIGINS` à leur valeur locale (option (a)) ; la passe se rejoue en entier ; section D330 et point d'entrée du rang 36.)* ⛔ *(D330, 13/10/2026, fin de session : **FAITE — LA MARQUE EST POSÉE** : « Portes vertes AU REPOS le 13/10/2026, et D325 et D326 en font partie » ; compteur ZÉRO ; rang 36 CLOS ; l'entrée « Reports du 13/10/2026 » porte le rang 37 et la question de la RAM.)*
- [ ] **[PRO]** **L35-1 — « MA SALLE » : RELIRE LA LISTE APRÈS TOUTE MODIFICATION** — décision 3 de Ko (10/10/2026) : « le correctif relit la liste après toute modification (création, édition, publication, suppression), chaque chemin avec son test rouge d'abord ». **Mesuré** (relevé 4 de D327) : édition, publication par l'administrateur, suppression depuis l'assistant et correction après création laissent la liste périmée ; la création seule ne l'est pas. La publication se fait chez l'ADMINISTRATEUR : la relecture se fait à l'**entrée** de la liste. Le double de serveur de `create-venue-page.test.tsx` fabrique la salle avant de répondre : à corriger. ⇒ **BLOQUE** : la condition de clôture du rang 33 (constat 4 de Ko). ⇒ **COÛT** : **code** (compte) ; 8 fichiers de production, 4 de test, 2 specs e2e, 3 harnais ; **aucune migration, aucun contrat** ; méthode NORMALE ; **à ordonner par Ko**. *Annote et précise l'entrée « Ma salle n'est pas réparée » de « Reports du 09/10/2026 ».* ⛔ *(D331, 13/10/2026 : **CODE FAIT — rang 37 clos sur le code** : la liste est relue après l'édition, après la suppression depuis l'assistant et à l'entrée de la liste (la publication) ; la création relisait déjà et son faux serveur est honnête ; rouges LUS puis verts, `neutralize-r37.py` 21/21, e2e, 16 captures. **Reste OUVERT : le constat de Ko** (entrée « LE CONSTAT DE KO SUR « MA SALLE » », « Reports du 13/10/2026 — rang 37 »), qui porte la condition de clôture du rang 33 (constat 4). Section D331.)*
- [ ] **[PDF][PRO]** **L35-2 — LE PDF : TABLEAU SANS COLONNE VIDE, BLOC RÉCAPITULATIF SÉPARÉ, BOÎTE DE LANGUE, RETRAIT DE LA BRANCHE « LANGUE DU CLIENT »** — constat 1 de Ko (08/10) et décision A. Le nom manquant que la boîte demande attend L35-4 ; la règle d'affichage de la quantité est la décision DB-9. ⇒ **BLOQUE** : la condition de clôture du rang 33 (constat 1). ⇒ **COÛT** : **code** (compte) ; 9 fichiers de production, 6 de test, 1 spec e2e (`r33`), 3 harnais ; aucune migration ; **aucun contrat neuf** (`locale` existe) ; méthode NORMALE **avec la règle des montants** ; **à ordonner par Ko**.
- [ ] **[API][PDF]** **L35-3 — LA NUMÉROTATION (SALLE, DEVIS) ET LA RÉFÉRENCE `DEVIS-2026-0001-0089 v1`** — R3, ratifiée. Séquence de salle, table de compteurs par `(salle, année)`, clé étrangère composite de chaque version vers sa tête de chaîne, remplissage des devis existants, test de concurrence, remplacement de `id.slice(0, 8)`. ⇒ **BLOQUE** : rien dans le critère courant — **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; 12 fichiers de production, 8 de test, 1 spec e2e, 5 harnais ; **2 migrations** sur tables non vides (`migration-non-empty` à re-pointer) ; 2 contrats modifiés (`QuoteDTO`, `Content-Disposition`) ; méthode **RENFORCÉE** (elle s'écrit dans la transaction qui enregistre les montants du devis) ; e2e exigée.
- [x] **[API][PRO]** **L35-4 — LA FICHE CLIENT D'UN PRO ET LE NOM SUR LE DEVIS** — décision C, R1, R4, R8. Fiche par pro, unique par `(pro, numéro)` ; recherche par numéro de réponse identique pour un numéro connu ou inconnu ; copie du nom (arabe et latin) sur le devis ; la boîte de dialogue complète sans jamais écraser. ⇒ **BLOQUE** : le constat 2 de Ko (le nom du client sur le devis) ; L35-6 et L35-7. ⇒ **COÛT** : **code (compte)** ; 15 fichiers de production, 20 de test, 9 harnais ; 1 migration ; **3 contrats neufs** (`POST /pro/clients/lookup`, `POST /pro/clients`, `PATCH /pro/clients/:id/names`), 2 modifiés, plus `POST /quotes/:id/client-name` ; méthode NORMALE avec la garde d'égalité stricte ; e2e du parcours de réservation ; **à ordonner par Ko**. *Annote l'entrée « UIP-E — Fiche client ».* ⛔ *(D330, 13/10/2026 : **précisions arbitrées, à porter par le lot** — (1) **le contrat « modifier une fiche » (DB-11) est un contrat NEUF**, à nommer dans la table des contrats de L35-4 (K-3 ne fait que COMPLÉTER un nom manquant et « ne remplace jamais ») : **s'arrêter et demander** (décision 3 du relecteur ; aucune décision de Ko n'est due) ; (2) **au moins UN des deux noms (arabe ou latin) est obligatoire à la création de la fiche** — confirmé par Ko ; (3) **C-C3** : la boîte de dialogue de langue complète TOUJOURS la copie du nom sur le devis ; elle ne complète la FICHE que si le nom du devis est le même que celui de la fiche (R8, amendée une seconde fois) ; (4) **la décision n° 7 de D328** (le `CHECK` de forme de la colonne neuve de la fiche, malgré la migration `20260730…` : « une borne ne se valide jamais deux fois ») est ratifiée COMME PROPOSITION, **à trancher dans ce lot** ; (5) D61 : le numéro de la fiche est obligatoire ; la demande de VISITE d'un client qui a un compte garde un téléphone facultatif, la demande de RÉSERVATION exige `contactPhone` *(⛔ D337 : périmé — numéro OU e-mail)*.)* ⛔ *(D336, 22/10/2026 : **ARBITRÉ — RANG 41**, L35-4 AMENDÉ (consigne v3, § 6) : la fiche porte un numéro OU un e-mail ; la précision (5) — la demande de réservation exige `contactPhone` *(⛔ D337 : périmé — numéro OU e-mail)* — reste vraie jusqu'au lot **L36-1** (« la réservation par e-mail seul est possible », Q2, Ko 22/10) ; K-3b et K-12 sont NEUFS ; point d'entrée « PROCHAIN LOT — rang 41 » de `ZWADJ_CONTINUITE.md`. L'entrée se ferme à la clôture du rang.)* ⛔ *(D336, 23/10/2026 : **FERMÉE — RANG 41 CLOS SUR LE CODE** : la fiche (numéro OU e-mail) et K-1, K-2, K-3, K-3b ; la copie du nom sur le devis (K-4) ; son complément par la boîte de langue, la fiche sous C-C3 (K-5) ; le PDF qui imprime la copie de SA langue (S-52) ; la conversion préremplie (K-12) ; section D336 de `ZWADJ_CONTINUITE.md`. **La condition de clôture du rang 33 reste OUVERTE** jusqu'au constat de Ko (scénarios 2 et 3 de `docs/preuves/D336/scenarios-ko.md`). ⛔ *(D337, 24/10/2026 : **LEVÉE** — constat visuel de Ko, 23/10/2026.)* Ce que l'entrée bloquait — L35-6 et L35-7 — ne l'est plus par elle ; la précision (5) tient jusqu'à **L36-1**.)* ⛔ *(D337, 24/10/2026 : **LA PRÉCISION (5) EST PÉRIMÉE** — L36-1 est livré : la demande de réservation n'exige plus `contactPhone` (numéro OU e-mail). **La condition de clôture du rang 33 est LEVÉE** (Ko, 23/10/2026).)*
- [ ] **[API][IDENTITÉ]** **L35-5 — LA VÉRIFICATION DU TÉLÉPHONE DU COMPTE PAR CODE WHATSAPP** — R7. `phone_verified_at`, unicité partielle, codes hachés, reprise d'un numéro recyclé, `PATCH /me` qui remet la vérification à zéro. ⇒ **BLOQUE** : L35-6 ; **la mise en service** attend le compte fournisseur (entrée ci-dessous). ⇒ **COÛT** : **code (compte)** ; 15 fichiers de production, 11 de test ; 1 migration ; 2 contrats neufs, 1 modifié ; **chemin d'identité (règle A10) : revue humaine obligatoire** ; e2e exigée (auth) ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **FORME DE REVUE ARBITRÉE par Ko** — « revue de L35-5 et L35-6 : forme B (D302) plus mes essais dans le navigateur (C) ; D au backlog, piste du déploiement ». **B** : une autre session, ouverte à froid, tente de casser le lot (modes de défaillance du cadrage, chaque garde neuve neutralisée, rien de corrigé, elle rapporte) ; le relecteur audite son rapport contre le dépôt et décide ; Ko garde le veto. **C** : la **liste de 10 à 15 scénarios** que Ko joue dans le navigateur est **écrite AVANT le code**, à partir des modes de défaillance, **versée au cadrage du lot** (décision 4 du relecteur) ; le rapport de clôture dit, scénario par scénario, ce que Ko a constaté. **D** : relecture humaine extérieure avant la **mise en service réelle** (« Reports du 13/10/2026 »). Cela REMPLACE « revue humaine obligatoire (règle A10) » ci-dessus.)* ⛔ *(D336, 22/10/2026 : forme de revue — **B suspendue avec la pause**, **C conservée** (liste écrite AVANT le code), D condition de la mise en service réelle (consigne v3, section 2 c) ; position 49 de l'ordre PROPOSÉ (section 5), sans rang.)*
- [ ] **[API][IDENTITÉ]** **L35-6 — LA FUSION : LE CLIENT CONFIRME CHAQUE FICHE** — R6. ⇒ **BLOQUE** : L35-7. ⇒ **COÛT** : **code (compte)** ; objets à créer, non relevés ; 1 contrat (3 routes) ; chemin d'identité (revue humaine) ; e2e exigée ; **à ordonner par Ko**. ⛔ *(D330, 13/10/2026 : **même forme de revue que L35-5** — forme B (D302, étendue par D303) plus la liste C de Ko, écrite AVANT le code et versée au cadrage du lot ; D (relecture extérieure) avant la **mise en service réelle**. Cela REMPLACE « chemin d'identité (revue humaine) » ci-dessus. La liste C de la fusion contient, entre autres, « l'écran de confirmation de fusion ne montre aucun montant » et « *ce n'est pas moi* ne fusionne rien » (exemples du relecteur).)* ⛔ *(D336, 22/10/2026 : forme de revue — **B suspendue avec la pause**, **C conservée** (liste écrite AVANT le code), D condition de la mise en service réelle (consigne v3, section 2 c) ; position 50 de l'ordre PROPOSÉ (section 5), sans rang.)* ⛔ *(D337, 24/10/2026, **S-56 — précision de la consigne du rang 42 (2 c)** : **L35-6 devra dire ce que devient une fiche LIÉE quand le client supprime son compte.** `pro_client_records.linked_user_id` est `ON DELETE RESTRICT` (migration `20261022120000`) : une fiche liée empêche aujourd'hui la suppression en dur du compte (la suppression de compte est une DEMANDE, D37, et J-1 reste ouverte). La fusion ne peut pas naître sans cette réponse ; elle appartient au cadrage de L35-6, avant son premier fichier de code.)*
- [ ] **[API][ARGENT]** **L35-7 — L'ORIGINE FIGÉE ET, PEUT-ÊTRE, L'ÉCRIVAIN DE `Commission`** — R5. L'origine se fige à la création de la version 1 (`origin_booking_id` / `origin_visit_id`) ; **aucun code n'écrit `Commission` aujourd'hui** (0 écriture, 0 ligne ; `CHECK` 100–500 pb) — l'écrivain est la décision DB-6. ⇒ **BLOQUE** : rien dans le critère courant — **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** ; 1 migration ; méthode **RENFORCÉE** ; e2e exigée ; cadrage chemin de l'argent complet si l'écrivain y entre.
- [ ] **[INFRA][PRODUIT]** **LE COMPTE FOURNISSEUR WHATSAPP — TÂCHE DE KO** — le transport est un logueur de développement (D63) ; le fournisseur exige « un compte business vérifié, un numéro dédié et un modèle de message approuvé » (en-tête du port) ; **0 variable d'environnement** WhatsApp aujourd'hui. ⇒ **BLOQUE** : la **mise en service** de L35-5 et L35-6 ; le code et ses tests passent sans lui, sur le logueur. ⇒ **COÛT** : hors dépôt (compte, numéro, modèle approuvé — **délai du fournisseur**) ; puis du **code** (variables à ajouter à `PROD_REQUIRED_EXPLICIT`) ; **à ordonner par Ko**. ⛔ *(D336, 23/10/2026 : **annotée, pas recréée** (consigne v3, section 8) — l'envoi réel par WhatsApp est **L36-9** (DR7), en dernier ; **MS-5** (transferts à l'étranger, art. 44) le concerne ; la vérification du numéro par code (L35-5) en dépend toujours.)*
- [ ] **[DOC][BACK]** **LES DIX-SEPT DÉCISIONS DUES À KO, SANS RECOMMANDATION (DB-1 à DB-17)** — origine (de quand, quels statuts), « en cours », deux champs de nom pour un compte, `bookings.contact_*` existants, client sans WhatsApp, écrivain de `Commission`, remboursement sans origine, numéro du pro tapé comme client, règle d'affichage de la quantité, affichage de la référence, droits sur la fiche, paramètres du code, invitation à confirmer, contenu de l'écran de confirmation, sort de `quoteCreateSchema.clientId`, conservation des fiches non fusionnées, **un numéro / deux personnes**. ⇒ **BLOQUE** : le lot qui porte chacune (§ 6 du cadrage) ; la recommandation viendra du relecteur. ⇒ **COÛT** : documentaire ; **à ordonner par Ko**.
- [ ] **[JURIDIQUE]** **LES SEPT QUESTIONS POUR LE JURISTE (J-1 à J-7)** — écrites sous « 23.11 Privacy & legal depth » : suppression des données d'un client, responsable du traitement et consentement pour la fiche d'une personne sans compte, carte d'identité (hors v1), conservation, numéro recyclé, transport WhatsApp hors d'Algérie, information préalable. ⇒ **BLOQUE** : **toute ligne** sur la carte d'identité ; la suppression d'une fiche ou d'une copie de nom (J-1) ; la décision DB-16. ⇒ **COÛT** : hors dépôt ; documentaire ensuite ; **à ordonner par Ko**.
- [ ] **[API][IDENTITÉ]** **R7(4) À REJOUER SUR LA BASE CIBLE AVANT TOUTE MIGRATION D'UNICITÉ** — le relevé des doublons de téléphone n'a été fait que sur la base de **développement** (0 groupe sur les comptes, 1 sur les contacts de réservation : le numéro du pro). ⇒ **BLOQUE** : la migration de L35-5. ⇒ **COÛT** : une sonde `SELECT` (`docs/preuves/D328/etat-des-lieux/sondes.py`, § 4) ; documentaire ; **à ordonner par Ko**.
- [x] **[API][SÉCU]** ⛔ *(D336, 23/10/2026 : **FERMÉE — le défaut n'existe plus** : `clientId` est RETIRÉ du contrat de création du devis (DB-15, K-4 amendé) ; `quoteCreateSchema`, strict, le refuse — test unitaire `apps/api/src/common/client-record.spec.ts` (« `clientId` est une clé INCONNUE ») et test d'intégration `apps/api/test/int/quotes.int-spec.ts` (« DB-15 — `clientId` est RETIRÉ du contrat ») ; le service n'écrit plus `clientId`. ⚠ **Aucune cible de `neutralize-r41.py` ne neutralise ce refus** (relevé : 0 occurrence de `clientId` et de « DB-15 » dans le harnais) : la garde n'est **pas prouvée mordante** — entrée ouverte « Les limites de ce lot », reports du 23/10/2026. Ce qui suit est l'entrée d'origine, gardée.)* **`quoteCreateSchema.clientId` : UN PRO PEUT RATTACHER N'IMPORTE QUEL COMPTE À UN DEVIS** — `quotes.service.ts:471` (`clientId: input.clientId ?? null`) ; les seules occurrences de `clientId` dans ce service sont aux lignes 329, 331, 471 et 527, **aucune ne vérifie le rôle du compte ni un lien avec la salle** ; seule la clé étrangère garantit l'existence. *Défaut croisé relevé, non corrigé* (règle de lot unique). ⇒ **BLOQUE** : la garde d'égalité stricte de M-4 (un pro qui apprend qu'un compte existe) ; décision DB-15. ⇒ **COÛT** : **code** (compte) ; 1 contrat modifié ; **à ordonner par Ko**.
- [ ] **[API]** **`PATCH /me` ÉCRIT LE NUMÉRO D'UN COMPTE SANS CODE ; LA VISITE RETOMBE SUR CE NUMÉRO NON VÉRIFIÉ** — `account.service.ts:109`, `:125` ; `visit-bookings.service.ts:156` (`input.phone ?? client.phone`). *Relevé, non corrigé.* ⇒ **BLOQUE** : L35-5 (le numéro actuel du compte devient « non vérifié » sans migration de données). ⇒ **COÛT** : inclus dans L35-5.
- [ ] **[INFRA][API]** **`pg-boss` EST PRESCRIT PAR `AGENTS.md` ET N'EST NI DÉCLARÉ NI IMPORTÉ** — 0 import, 0 déclaration dans `apps/api/package.json` (relevé du code, § 7). ⇒ **BLOQUE** : toute tâche différée — dont l'entrée « expiration des demandes `PENDING` via pg-boss », déjà ouverte au backlog. ⇒ **COÛT** : **code** + dépendance (justification exigée par `AGENTS.md`) ; **à ordonner par Ko**.
- [ ] **[DOC]** **LE COMMENTAIRE D'EN-TÊTE DE `packages/types/src/phone.ts` DIT `(venueId, phone)`** — contredit par « Fiche : par pro, commune à toutes ses salles » (Ko, 11/10/2026). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : **code** (un commentaire dans un fichier de `packages/types` : le lot qui le change **compte**, D283 amendé par D292) ; à corriger **au premier lot qui ouvre `phone.ts`** (L35-4 ou L35-5) ; **à ordonner par Ko**. ⛔ *(D336, 23/10/2026 : **L35-4 n'a pas ouvert `phone.ts`** (il n'est ni dans sa table ni dans son diff) : la correction reste due au premier lot qui l'ouvre, **L35-5** désormais.)*
- [ ] **[BACK][JURIDIQUE]** **LA SUPPRESSION D'UN COMPTE (D37) N'EFFACE AUCUNE COORDONNÉE COPIÉE** — `bookings.contact_*` (NOT NULL), `visit_bookings.contact_phone`, nom sur les devis et PDF remis survivent (relevé du code, § 8). ⇒ **BLOQUE** : l'avis du juriste (J-1) avant toute ligne. ⇒ **COÛT** : **code** + migration possible ; **à ordonner par Ko**.
- [x] **[DOC][MÉTHODE]** ✅ **L'ORDRE DES COMMITS D'UN LOT EST ÉCRIT DANS `AGENTS.md`** (règle de Ko, 11/10/2026) et **appliqué pour la première fois par D328** : table d'ouverture seule, lecture adverse avant toute écriture d'autorité, arbitrages en première écriture. *Ferme le constat Q5-C1 de D327 et P-C1 de D328 pour les lots à venir.*
- [x] **[DOC]** ✅ **LES RATIFICATIONS DE KO (10 et 11/10/2026)** — les sept décisions de la session de D327 ; les décisions 1 à 6 et 8 à 12 de D326 (la 7 est périmée) ; « un devis accepté est imprimable » (aucun des deux boutons n'écrit de statut) ; l'écart Q3j se ferme ; la « question 2 » de D327 (l'acompte) se ferme (R9) ; la question due sur le lot correctif est répondue. Annotées dans `ZWADJ_CONTINUITE.md`.
- [x] **[DOC]** ✅ **LES DEUX ÉCARTS DE LA LECTURE ADVERSE DE D327** — Q9 (la constante `NOM_DE_FICHIER` est aux lignes 65 et 80, pas 81) et Q42 (« au plus 1 319 » vaut 1 320) : consignés dans la section D328 ; la section D327 n'est pas réécrite.
## Reports du 09/10/2026 — rang 34, le relevé du PDF, du nom du client, de la référence et de « Ma salle » (D327)

Détail : section D327 de `ZWADJ_CONTINUITE.md` ; pièces : `docs/preuves/D327/`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée. **Lot documentaire : aucune ligne de code n'est écrite** ; chaque entrée ci-dessous est du **code** (ou un cadrage) qui **attend le rang que Ko lui donnera**. ⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : l'entrée `UIP-E` (phase UIP), l'entrée « la langue du client n'est jamais lue » et l'entrée « la liste des salles n'est relue qu'à la création » (rang 33), **annotées** ; l'entrée du stepper et de « Ma salle » (rang 33, fermée), **annotée**.
⛔ **Pourquoi ce sont des entrées et pas des corrections** (décision 1 du relecteur, D327, mot pour mot) : « un lot clos ne se rouvre pas ; la réparation est du code, interdite avant la certification (D270) ». Le compteur est à **DEUX**.

- [ ] **[PDF][PRO]** **LE TABLEAU DU PDF : « Qté » SANS VALEUR QUAND IL N'Y A PAS DE PRESTATION, COLONNES QUI SE DÉPLACENT, RÉCAPITULATIF QUI NE S'ALIGNE SUR RIEN** ⛔ *(D328 : lot L35-2 ; la règle d'affichage de la quantité est la décision DB-9.)* — constat 1 de Ko (08/10/2026), **mesuré** (`docs/preuves/D327/releve/pdf/analyse-pdf.txt`, six PDF) : trois colonnes (Prestation / Qté / Montant) **toujours présentes**, même sans ligne ; « Qté » **sans aucune valeur** pour un devis sans prestation (hypothèse de Ko **confirmée** pour ce cas) ; avec des prestations FIXED elle porte « 1 » (la quantité stockée), avec PER_GUEST / PER_UNIT / TIERED 150, 3, 1 ; **sa position change avec le contenu** (x0 342,9 / 417,9 / 365,9 pt pour les devis A / B / C) ; le récapitulatif est **un bloc de 95 mm collé à la fin de ligne** (début 286,5 pt) dont les libellés ne s'alignent ni sous « Prestation » (40,5) ni sous « Qté ». **Ce que Ko veut, mot pour mot** : « un tableau sans colonne vide et aligné : les prestations choisies en lignes (avec une quantité seulement quand elle existe), et le récapitulatif (location, prestations, total, acompte) dans un bloc séparé ». ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code**, qui **compte** dans le compteur ; fichiers : `apps/api/src/documents/quote-document.ts` (balisage et CSS), sa spec, `apps/api/test/int/quote-document.int-spec.ts`, les cibles de `neutralisation/neutralize-r33.py` qui lisent ce balisage, la spec e2e `e2e/specs/r33-remise-devis.e2e.ts` si le rendu change ; **ni migration, ni contrat d'API** ; méthode **normale avec la règle des montants** (le PDF imprime la valeur stockée : les 24 comparaisons chiffres imprimés / valeurs stockées du relevé sont égales) ; une garde d'alignement se mesure sur les **positions** du PDF (`analyser-pdf.py`), pas sur le HTML. ⚠ **« Une quantité seulement quand elle existe »** : le serveur n'écrit **aucune ligne sans quantité** (entier exigé par `parseStoredLines`) ; ce que la phrase désigne (ne pas imprimer « 1 » pour une prestation fixe ?) est **une décision de Ko**, pas un fait.
- [x] **[API][PRO]** **LE NOM DU CLIENT N'EST PAS SUR LE DEVIS : LE PDF LIT « — »** ⛔ *(D328 : **cadré** — lot L35-4 : copie du nom, arabe et latin, sur le devis.)* — constat 2 de Ko, **soupçon confirmé** (relevé 2) : le prénom, le nom, le mobile et l'e-mail saisis dans le parcours sur place ne sont enregistrés que sur **`bookings.contact_*`**, par `POST /quotes/:id/convert`, **à la conclusion** ; `quotes` n'a **aucune colonne de contact** (19 colonnes lues), le contrat de création est `.strict` sans champ de contact, et le PDF est téléchargé **à la remise, avant** la conclusion ; **après** la conclusion le PDF lit encore « — » (devis `DRAFT`, `client_id` nul, aucun compte). ⇒ **BLOQUE** : **dépend de la base de données client (décision C, entrée ci-dessous)** — « le nom manquant sur le PDF et les initiales dans le nom de fichier en dépendent » (Ko) ; **à ordonner par Ko**. ⇒ **COÛT** : **code**, qui **compte** ; **nouveau contrat d'API** (⛔ « s'arrêter et demander ») et, selon la réponse de C, **une migration** sur `quotes` ; touche `packages/types/src/quote.ts`, `walkin-journey.tsx` (le nom est connu AVANT « Calculer le devis »), `quotes.service.ts`, `quote-document-source.prisma.ts` ; méthode **à décider par le relecteur** (le serveur enregistre une donnée qui n'est pas un montant, mais la table est celle des devis). ⛔ *(D336, 23/10/2026 : **CODÉ** — le devis porte la copie du nom, en arabe et en lettres latines (K-4) ; le PDF imprime celle de SA langue, et seulement elle (S-52) ; quand elle manque, la boîte de langue la DEMANDE avant de télécharger (K-5). **L'entrée reste OUVERTE jusqu'au constat de Ko** (condition de clôture du rang 33 ; scénarios 2 et 3 de `docs/preuves/D336/scenarios-ko.md`). ⛔ *(D337, 24/10/2026 : **FERMÉE** — Ko a fait le constat visuel le 23/10/2026 (gestes 1 à 3 du rapport de D336) : la condition de clôture du rang 33 est LEVÉE.)* Le nom du fichier reste celui de la référence (rang 39, K-7) : ce lot n'y ajoute rien.)*
- [ ] **[PRO]** **« MA SALLE » N'EST PAS RÉPARÉE : LA LISTE N'EST RELUE QU'À LA CRÉATION** ⛔ *(D328 : décision 3 de Ko du 10/10/2026 — lot L35-1.)* — constat 4 de Ko : « j'ai reproduit le défaut. Une salle créée n'apparaît toujours qu'après actualisation de la page. Ce n'est pas urgent pour moi, mais le point 11(c) du rang 33 n'est donc pas tenu. » **Relevé 4** (huit scénarios, un vrai navigateur, `docs/preuves/D327/releve/ma-salle/`) : **la création seule n'est PAS reproduite** (S1, S2, S3 : la salle est dans la liste sans rechargement, avec ou sans salle existante, par le lien « Ma salle » ou « Retour à mes salles ») ; **sont reproduits** : l'**édition** (S4 : ancien nom), la **création suivie d'une correction dans la même session** (S8), la **publication** par l'administrateur (S5 : badge « En attente de publication » jusqu'au rechargement), la **suppression depuis l'assistant** (S6 : la salle supprimée est **encore listée**) ; la suppression depuis la liste (S7) est à jour. **Cause lue** : `ProVenuesProvider.reload` n'est appelé que par `create-venue-page.tsx` (une fois) et `venue-list-page.tsx` ; **jamais** par `edit-venue-page.tsx`. **Pourquoi D326 l'a déclaré réparé** : son test (`create-venue-page.test.tsx`) ne couvre que la création, avec un double qui **fabrique la salle avant de répondre** ; le geste exact de Ko **n'est pas connu**. ⇒ **BLOQUE** : le point 11(c) du rang 33 (condition de clôture OUVERTE) ; **à ordonner par Ko**. ⇒ **COÛT** : **code**, qui **compte** ; `apps/pro/src/venues/edit-venue-page.tsx` (+ `create-venue-page.tsx`), tests de composant (le double doit **lire** le fournisseur, pas fabriquer la salle) et **e2e** (jsdom ne voit pas ce que les scénarios S4 à S8 ont montré) ; **une seule source** (D78 : le libellé « Ma salle / Mes salles » et la liste lisent la même). **Complète** l'entrée « la liste des salles n'est relue qu'à la création » (rang 33, ci-dessous), qui disait « lu dans le code, non reproduit » : **reproduit**. ⛔ *(D331, 13/10/2026 : **CODE FAIT** (L35-1, rang 37) — l'édition, la publication (relecture à l'entrée) et la suppression depuis l'assistant relisent la liste ; la création relisait déjà ; la correction après création est couverte (e2e « CRÉER puis CORRIGER »). **Reste ouvert** : le constat de Ko, dans un navigateur, sans rechargement — entrée « LE CONSTAT DE KO SUR « MA SALLE » ».)*
- [ ] **[PDF][PRODUIT]** **DÉCISION A (ARBITRÉE PAR KO, 08/10/2026) — LA LANGUE DU PDF SE CHOISIT À CHAQUE TÉLÉCHARGEMENT** ⛔ *(D328 : **cadrée** — lot L35-2 ; la boîte de dialogue ne demande que le nom manquant, avec L35-4.)* — Ko, mot pour mot : « A. Langue du PDF : je remplace la règle « langue du client, sinon langue du pro » par une boîte de dialogue au moment du téléchargement, où je choisis français ou arabe. Elle s'applique à chacun des boutons qui produisent le PDF. » **Les boutons** : les cinq canaux de remise (`walkin-journey.tsx`, `remettre`). ⇒ **BLOQUE** : rien ; **arbitrée, à placer par Ko**. ⇒ **COÛT** : **code**, qui **compte** ; **retire** la branche « langue du client » (décision 3 du relecteur : « une règle remplacée ne laisse pas de code mort ») : `chooseDocumentLocale`, `DocumentLocaleBranch` (`quote-document-policy.ts`), l'appel et le champ `branch` (`quote-document.service.ts`), la lecture de `users.locale` (`quote-document-source.ts`, `quote-document-source.prisma.ts`), la description de la route (`quote-document.controller.ts`), les tests PO-5 à PO-7, SV-6, SV-7, I-6 et leurs cibles de `neutralize-r33.py`, la ligne `locale` du contrat de la route ; **ajoute** une fenêtre (accessible, **bilingue** : clés FR et AR sous la porte de parité) aux cinq boutons, `locale` restant le paramètre **obligatoire** de la route ; ni migration ni nouvel endpoint. ⚠ **Cette fenêtre de choix ne doit pas être confondue avec la fenêtre de confirmation de la remise** (quatre issues, D326).
- [ ] **[PDF][PRODUIT]** **DÉCISION B (ARBITRÉE PAR KO, 08/10/2026) — LA RÉFÉRENCE ET LE NOM DU FICHIER : `ko_01_ab_fr_v1.pdf`** ⛔ *(D328, 11/10/2026 : **REMPLACÉE par Ko** — « Plus d'initiales du client, de la salle ni de code commune » ; le nom devient `DEVIS-2026-0001-0089_fr_v1.pdf`, la référence `DEVIS-2026-0001-0089 v1` (R3) ; les règles proposées ci-dessous sont **retirées** ; lot L35-3.)* — Ko, mot pour mot : « B. Nom de fichier et référence : je veux un nom lisible, de la forme [initiales de la salle]_[numéro qui s'incrémente]_[initiales du client]_[fr ou ar]_v[version].pdf. Exemples : salle Koceila, cliente Amel Bentaleb → ko_01_ab_fr_v1.pdf ; salle Dune et Plage → dp_01_ab_fr_v1.pdf. Cette référence remplace l'actuelle (01a11e6d-v1) sur le PDF et dans l'application. Si tu vois mieux, propose-le. Écris noir sur blanc : [suivent cinq questions — les initiales de la salle, le numéro par salle, le client absent, un nom en arabe, un numéro jamais attribué deux fois ; texte complet : `ZWADJ_CONTINUITE.md`, ordre des rangs, arbitrage du rang 34] ». **LES RÈGLES PROPOSÉES PAR LE RELECTEUR — NON ARBITRÉES, elles se valideront au cadrage — mot pour mot** : « Référence (application et PDF) : `ko_01_ab_v1`, sans la langue. Fichier : `ko_01_ab_fr_v1.pdf`. Minuscules sans accent, chiffres et `_` seulement. » · « Salle : nom latin, minuscules, accents retirés. On retire « salle des fêtes » / « salle de fêtes », « salle », « et », et les articles « le, la, les, l', de, des, du, d' ». Il reste un mot : ses deux premières lettres. Deux ou plus : la première lettre des deux premiers. Rien : les deux premières lettres du nom d'origine. » · « Numéro : par salle et par devis (une révision garde son numéro, seul `v` change) ; à partir de `01` ; jamais réutilisé, trous permis. » · « Unicité : compteur sur la salle incrémenté dans la transaction de création par une écriture atomique ; contrainte d'unicité (salle, numéro) en base ; test de concurrence sur PostgreSQL réel ; anciens devis numérotés par la migration, par ordre de création. » · « Client : même règle que la salle, sans mots retirés. Absent : `xx`. Nom en arabe : table fixe « première lettre arabe → lettre latine », transcription algérienne à la française (à écrire au cadrage, relue par Ko). » · « Initiales et numéro figés à la création, jamais recalculés. » **Ce que le relevé 3 a mesuré, sans rien conclure** : où la référence actuelle est fabriquée, affichée, testée (chemins complets) ; **les cinq salles de la base de développement, toutes du même pro, donnent `ko`** (une référence distincte pour cinq salles) ; le semis ne collisionne pas ; **le nom du client est absent à la création pour 14 chaînes de devis sur 14** ; un compteur par salle toucherait la ligne `venues` (déjà verrouillée `FOR UPDATE` par l'acceptation d'une réservation et la création d'un blocage) et `venues.updated_at` (clé de tri de la liste des salles du pro) ; **les initiales du client dans le nom du fichier contredisent à la lettre la règle D-o de D326** (« aucune donnée personnelle dans le nom du fichier », cible SV-8). ⇒ **BLOQUE** : **les initiales du client dépendent de la base de données client (décision C)** ; **à ordonner par Ko**, et **les règles proposées se valident au cadrage** (dont : la contradiction avec D-o, le cas d'un nom sans lettre latine, un `d` ou un `l` seul, deux salles du même pro aux mêmes initiales). ⇒ **COÛT** : **code + migration** (une colonne de compteur sur `venues`, un numéro sur `quotes`, une contrainte d'unicité, la numérotation des devis existants — sur des tables **non vides**, D123, `migration-non-empty.int-spec.ts` à re-pointer) + **test de concurrence sur PostgreSQL réel** + `quoteDocumentFilename` (`@zwadj/types`, formule partagée serveur / écran) + les gardes de `neutralize-r33.py` (M-11, SV-8, T-3, J-13) ; **méthode à décider par le relecteur** (les tables sont celles des devis et des salles).
- [ ] **[BACK][PRODUIT]** **DÉCISION C (SUJET FONDAMENTAL, DONNÉ PAR KO) — LA BASE DE DONNÉES CLIENT** ⛔ *(D328 : **CADRÉE** — « ⛔ CADRAGE DU RANG 35 » de `ZWADJ_CONTINUITE.md` ; lots L35-4 à L35-7.)* — Ko, mot pour mot : « C. Base de données client : c'est un sujet fondamental, je veux en parler juste après ce lot. Dis-moi si c'est déjà au backlog. Le nom manquant sur le PDF et les initiales dans le nom de fichier en dépendent. » ; second texte : « La discussion sur la base de données client vient ensuite, avec le relecteur, puis son cadrage. » ⇒ **RÉPONSE À KO — « déjà au backlog ? » : en partie.** **`UIP-E — Fiche client`** (phase UIP, `[BACK][PRO][P1]`, ouverte, **aucun cadrage écrit**) : « entrée « Clients » dans le menu du profil, rattachement d'un devis à une fiche, saisie à la volée au clic sur « Envoyer » » ; `ZWADJ_CONTINUITE.md`, « Dette restante » : « envoyer un lien ou un PDF au devis lui-même demanderait des colonnes sur `quotes` — non décidé (UIP-E) » ; l'entrée « `QuotesSection` (non montée) porte trois champs de contact sans validation ». **Rien** sur : le dédoublonnage (un même client venu deux fois est aujourd'hui **deux lignes indépendantes**, relevé 5), la clé d'identité (le téléphone n'est **pas** unique, l'e-mail l'est), le lien contact de réservation ↔ compte, ce que devient `bookings.contact_*`. **Ce que le relevé 5 établit** : aucune route ni aucun écran ne liste ou ne cherche des clients (79 routes d'API, 14 routes de l'app Pro) ; la navigation du Pro n'a **pas** de « Clients » ; `GET /pro/venues/:id/bookings` ne porte aucun identifiant de client ; `users` a trois index uniques (`email`, `google_sub`, `id`). ⇒ **BLOQUE** : la décision B (initiales du client) et l'entrée « le nom du client n'est pas sur le devis » ; **à ordonner par Ko — RANG 35, candidat désigné par le relevé : le cadrage DOCUMENTAIRE de la base clients, après la discussion de Ko avec le relecteur** (un lot documentaire ne compte pas). ⇒ **COÛT** : **cadrage documentaire** d'abord ; puis **code + migrations + nouveaux contrats d'API** (⛔ « s'arrêter et demander »), et des **données personnelles** (loi 18-07 : la section « Privacy & legal » de ce fichier). ⛔ *(D336, 23/10/2026 : **L35-4 FAIT** (rang 41, clos sur le code) — la fiche d'un pro et le nom sur le devis ; restent L35-5 à L35-7 et les lots L36-1 à L36-9 de la consigne v3 (« Reports du 23/10/2026 — rang 41 »).)*
- [x] **[PRO][API]** **LE PARCOURS SUR PLACE NE PEUT PAS CHOISIR UNE PRESTATION PER_UNIT NI TIERED** — **mesuré** (relevé 1, API réelle) : l'écran envoie `services: [{ serviceId }]`, jamais de `quantity` ni de `tierId` ; **PER_UNIT sans `quantity` rend 409 `SERVICE_QUANTITY_OUT_OF_RANGE`, TIERED sans `tierId` rend 409 `SERVICE_TIER_MISMATCH`** ; l'étape des prestations **liste pourtant les quatre types** (un badge `pt_<type>` par service, `walkin-journey.tsx:833`). Défaut **croisé**, relevé en dressant le tableau du PDF : « un défaut croisé se rapporte, il ne se corrige pas dans un lot qui parle d'autre chose ». ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code**, qui **compte** ; `walkin-journey.tsx` (saisir une quantité, choisir un palier), le contrat existe déjà (`bookingServiceChoiceSchema`) ; méthode **à décider par le relecteur** (la donnée saisie entre dans le calcul d'un montant : branche (5) de D311, **annotée par D325** — « ce que le serveur calcule » reste renforcé).
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FP-1** (`docs/preuves/front-client/FP-1/`, clôture `8fb0296`, méthode RENFORCÉE sous la pause) : le comptoir envoie `quantity` (PER_UNIT) et `tierId` (TIERED) ; le montant reste calculé par le SERVEUR, l'écran ne fait que saisir. À regarder : geste de Ko n° 5 (`docs/preuves/D342/scenarios-ko.md`). Annoté à l'intégration, pas réécrit.)*
- [ ] **[API]** **LA RÉFÉRENCE IMPRIMÉE (`id.slice(0, 8)` D'UN UUIDv7) NE DISTINGUE PAS DEUX DEVIS CRÉÉS À MOINS DE 65,536 s** ⛔ *(D328 : remplacée par la numérotation arbitrée — lot L35-3.)* — **mesuré** (relevé 3) : les trois devis du relevé 1, créés à quelques secondes d'écart, portent **la même** « Référence 01a11ec3-v1 » ; dans la base de développement, **15 devis, 13 préfixes distincts** (un préfixe partagé par 3 devis) ; mécanisme : un UUIDv7 porte un horodatage en ms sur 48 bits, ses 8 premiers caractères sont les 32 bits de poids fort, soit un pas de 65 536 ms. `quoteReference` (`quote-document.ts:52`) ; sa garde (M-11) ne mesure que la présence de la version. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** — **disparaît si la décision B est codée** (elle remplace cette référence). ⇒ **COÛT** : **code** (ou disparition avec B) ; le nom du fichier `devis-<date>-v<n>-<8 caractères>.pdf` porte le même défaut atténué par la date.
- [ ] **[DOC][MÉTHODE]** **LES ÉCARTS ET LES CONSTATS DE LA LECTURE ADVERSE DE D326** ⛔ *(D328, 11/10/2026 : l'écart Q3j (« ouvert ou accepté ») est **RATIFIÉ par Ko** ; la question de l'acompte est fermée (R9).)* (D327 ; 139 contrôles) — **quatre écarts** : **G1** aucune pièce brute ne porte les résultats des portes de D326 (0 sur 106 ; D325 avait `resume-portes.txt`) — **les chiffres se retrouvent** par comptage (+62, +9, 0, +50, +24) **mais pas les durées ni les trois passes e2e** (non vérifiable) ; **P8a** pnpm a réécrit la ligne `prisma:migrate:dev` de `apps/api/package.json` (`\u2014` → « — », équivalente à l'exécution, non déclarée) ; **T4** le bloc de clôture de D326 numérote ses décisions « à ratifier » de 7 à 11, la section de 7 à 12 ; **Q3j** **l'ACCEPTED est imprimable** alors que le contrat d'ouverture, le relevé d'ouverture et la décision n° 1 à ratifier disaient « statut ouvert » — **mesuré** : DRAFT, SENT, ACCEPTED rendent 200 ; CANCELLED, DECLINED, SUPERSEDED rendent 409 ; **ACCEPTED n'est écrit par aucun code de production** (E3, en pause) ; *décision due à Ko : ratifier « ouvert ou accepté » ou revenir à « ouvert »*. **Constats** : le `pdftotext` du poste est un **Xpdf 4.00** (D326 écrit « poppler 4.00 », sans conséquence sur ce qu'il a conclu) ; l'audit de secrets final de D326 est commité **avant** les trois `.md` ; « déclarée AVANT d'écrire le fichier » ne laisse aucune trace que `git` lise (constat récurrent : D325, D326). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **documentaire** pour G1, T4 et les constats (ne compte pas) ; **P8a** touche un fichier de code (`apps/api/package.json` : il **compterait**) ; **Q3j** est une décision de Ko sur un comportement déjà livré.
- [x] **[PDF]** ⛔ **SANS OBJET — « L'ACOMPTE SI LA QUESTION 2 LE MONTRE ABSENT » (décision 1 du relecteur, D327) : L'ACOMPTE N'EST PAS ABSENT** — il est imprimé dans les six PDF du relevé, égal à la valeur stockée (54 000 / 76 500 / 177 300 DA ; relevé 1). **Aucune entrée « acompte absent » n'est ouverte.** ⚠ La référence « question 2 » **n'est pas établie** : les constats de Ko sont numérotés 1, 2 et 4 (« 3 » manque) et sa « question 2 » est le nom du client. ⇒ **BLOQUE** : rien. ⛔ *(D328, 11/10/2026 : **RÉPONDUE** — R9 : la « question 2 » visait « L'ACOMPTE » (consigne du rang 34) ; le relevé 1 y a répondu, l'acompte est imprimé ; l'entrée « sans objet » est juste et la question se ferme.)* ⇒ **QUESTION DUE À KO** : *si « la question 2 » visait autre chose que le nom du client, Ko le dit.*

## Reports du 05/10/2026 — rang 33, le PDF du devis (D326)

Détail : section D326 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée. Écrit à l'**ouverture** (partie A) ; les reports de la clôture s'ajoutent en dessous.

- [ ] **[DÉPLOIEMENT]** **LE MOTEUR DU PDF EST UN NAVIGATEUR : SON COÛT SE DÉCOUVRIRAIT AU DÉPLOIEMENT** — *décision 5 du relecteur (D326, 05/10/2026), mot pour mot : « Le coût au déploiement (navigateur dans l'image, mémoire) devient une entrée du backlog, piste du déploiement. Motif : ce coût ne doit pas se découvrir au déploiement. »* ⇒ **Ce que le lot introduit** : `playwright-core` (1.50.1) devient une dépendance d'**exécution** de l'API ; il lance un **Chromium par rendu** et le ferme. **Ce qu'il faut RELEVER, pas supposer, avant tout déploiement** : (1) le navigateur **dans l'image** (`playwright install --with-deps chromium` ou équivalent ; chemin `PLAYWRIGHT_BROWSERS_PATH`), sa **taille** ; (2) la **mémoire** d'un rendu et le nombre de rendus simultanés que l'instance supporte (le lot borne les rendus simultanés ; la borne est écrite, pas mesurée sur l'hébergeur) ; (3) les **polices système d'une image Linux** : la preuve de l'arabe du rang 33 est faite **sur le poste de Ko (Windows)**, où le bras témoin retombe sur une police système arabe — **sur une image sans police arabe, seule la police embarquée porte l'arabe** : à prouver sur l'image réelle ; (4) le **nom du processus** et sa visibilité à la porte `chrome` = 0 (mesuré sur Windows dans la preuve de l'arabe ; à mesurer sur l'hébergeur). ⇒ **BLOQUE** : **le déploiement de la route `GET /quotes/:id/document`** ; ne mord **qu'en production**. ⇒ **COÛT** : **documentaire** (relevés) puis, si l'image ne tient pas, **code d'infrastructure** ; **à ordonner par Ko**.

- [ ] **[INFRA]** **LA PORTE `chrome` = 0 DES CERTIFICATIONS NE VOIT PAS LE NAVIGATEUR DU PDF : IL S'APPELLE `headless_shell`** — **mesuré** (`docs/preuves/D326/arabe/sortie/processus.txt`, décision 3 du relecteur : « le nom du processus du Chromium de Playwright sous Windows, et s'il est compté par `Get-Process chrome` ») : `chromium.executablePath()` rend `…\chromium-1155\chrome-win\chrome.exe`, **mais les processus lancés sont QUATRE `headless_shell.exe`** (`chromium_headless_shell-1155`) ; **`Get-Process chrome` rend 0 pendant le rendu**, le compte par le chemin « ms-playwright » rend 4, puis 0 après la fermeture. ⇒ **un Chromium non fermé par le PDF ne ferait PAS échouer la porte `chrome` = 0** (D288) — la garde que la décision 3 invoquait ne mord pas sur ce navigateur. ⇒ **BLOQUE** : la **valeur** de la porte `chrome` = 0 comme garde contre une fuite du moteur du PDF (le lot se garde lui-même : un test mesure la fermeture) ; **à ordonner par Ko**. ⇒ **COÛT** : **code d'instrument qui COMPTE** (`neutralisation/sonde-etat-machine.ps1` et le critère des certifications : compter aussi `headless_shell`, ou compter par le chemin) — compte pour la règle de D283 ; calibration à deux bras ; ⚠ **le protocole d'une certification qui change sa porte dure se nomme avant la mesure** (règle de D321). Ne mord pas à l'e2e du dépôt : son navigateur n'est pas celui-là — **à mesurer**, pas supposé. ⛔ *(D331, 13/10/2026 : **VALEUR DÉCIDÉE PAR KO** — point 4 de son texte : « `headless_shell` = 0 devient une porte dure de toute certification, comme `chrome` = 0 ». « À ordonner par Ko » est levé pour la **valeur** de la porte ; reste **l'outil** : la sonde et l'outil de la passe comptent `chrome`, `headless_shell` n'est qu'un relevé de `inventaire.py` — étape 0 de la prochaine certification, entrée « L'ÉTAPE 0 DE LA PROCHAINE CERTIFICATION ÉCRIT LES DEUX PORTES QUE KO A ARBITRÉES LE 13/10 » de « Reports du 13/10/2026 — rang 37 ».)*

### Reports de la PARTIE B du rang 33 (code) — écrits à la clôture, le 08/10/2026

Détail : section D326, « partie B », de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée. Les entrées de l'ouverture du rang 33 (ci-dessus) sont **fermées ou complétées** à leur place.

- [ ] **[PRO][API]** **L'ENVOI RÉEL DU SMS ET DE L'E-MAIL N'EXISTE PAS : LE POINT DE BRANCHEMENT NE FAIT RIEN** — `apps/pro/src/dashboard/remittance-hook.ts` (`onQuoteRemitted(canal, devis)`) est appelé pour le SMS et l'e-mail, une fois la remise **enregistrée**, et ne fait **rien** (aucun appel d'API, aucun contrat) ; la fenêtre dit « Zwadj n'envoie pas encore… » (`remitNotSentSMS`, `remitNotSentEMAIL`). ⇒ **BLOQUE** : l'envoi réel — **à ordonner par Ko** (Ko, 04/10/2026 : « fonctionnalité SMS complète à prévoir plus tard » ; le transport SMS est WhatsApp, D60) ; **le jour où il envoie, ce lot-là change les textes `remitNotSent*`** : deux tests les gardent (K-3, K-4 de `neutralize-r33.py`). ⇒ **COÛT** : **code (compte)** ; **un contrat d'API neuf** (destinataire, gabarit, accusé de réception) — **s'arrêter et demander** (`CLAUDE.md`) ; un fournisseur (dépendance à justifier) ; e2e : oui ; migration : à étudier (un accusé).
- [x] **[API][PRODUIT]** ⛔ **FERMÉE LE 09/10/2026 (D327) — REMPLACÉE PAR LA DÉCISION A DE KO** (« je remplace la règle « langue du client, sinon langue du pro » par une boîte de dialogue au moment du téléchargement ») : voir l'entrée « DÉCISION A » de « Reports du 09/10/2026 — rang 34 » ; la branche « langue du client » sera retirée au lot correctif. *(Ce qui suit est l'entrée d'origine, gardée.)* **LA LANGUE DU CLIENT N'EST JAMAIS LUE POUR UN DEVIS DU PARCOURS SUR PLACE** — la branche « langue du compte » du PDF est **écrite et mesurée** (PO-5 à PO-7, I-6), mais **aucun écran n'envoie de `clientId`** à la création d'un devis (recherche dans `apps/pro`, `apps/client` et `packages/api-client` : zéro occurrence hors tests ; la route l'accepte, il est facultatif) : le PDF suit **toujours** la langue du PRO au moment du clic. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** (lier le devis à un compte, ou demander la langue du client dans le parcours sur place). ⇒ **COÛT** : **code (compte)** ; selon l'option, un champ du formulaire et le contrat `quoteCreateSchema` (**un contrat d'API — s'arrêter et demander**), ou rien ; migration : à étudier si le devis porte une langue.
- [ ] **[DÉPLOIEMENT][TEST]** **CE QUE LE LOT A ÉCRIT SANS LE MESURER** (complète l'entrée « le moteur du PDF est un navigateur », ci-dessus) : la borne de **deux rendus simultanés** (`MAX_CONCURRENT_RENDERS`) et le **délai de 30 s** (`RENDER_TIMEOUT_MS`) sont des valeurs écrites, **pas mesurées sur l'hébergeur** ; la **preuve de l'arabe n'a été faite que sur ce poste** (le témoin sans la police y retombe sur une police système arabe ; sur une image Linux sans police arabe il montrerait des glyphes manquants) ; la **nécessité** des `unicode-range` **n'est pas établie** (mesuré par la cible F-1 : retirées, l'intégration reste verte). ⇒ **BLOQUE** : le **déploiement** du PDF ; **à ordonner par Ko**. ⇒ **COÛT** : **documentaire + mesure** sur l'image de production (aucun code tant que la mesure ne dit rien) ; si elle dit quelque chose : code (compte) — `playwright-pdf.renderer.ts`, `quote-document-fonts.ts`.
- [ ] **[CATALOGUE]** **`quote.validation.sentViaInvalid` n'existe dans AUCUN des deux catalogues** — c'est la clé que `quoteSentViaSchema` pose (`packages/types/src/quote.ts`), **antérieure au lot** (le message d'erreur du schéma n'a pas bougé) : un canal inconnu rend un 400 dont le message n'a pas de traduction. **Relevée, non corrigée** (« un défaut croisé se rapporte »). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** — deux catalogues, la parité l'exige des deux côtés ; e2e : non.
- [ ] **[PRO]** **LA LISTE DES SALLES N'EST RELUE QU'À LA CRÉATION** ⛔ *(D327, 09/10/2026 : **REPRODUIT** dans un navigateur — édition, publication, suppression depuis l'assistant, correction après création ; la création seule ne l'est pas ; Ko l'a reproduit (constat 4) ; l'entrée « « Ma salle » n'est pas réparée » de « Reports du 09/10/2026 — rang 34 » la complète.)* — `apps/pro/src/venues/edit-venue-page.tsx` n'appelle jamais `reload` du `ProVenuesProvider` : un renommage, une publication ou une dépublication ne se verraient dans « Ma salle » (et dans le nom du panneau) qu'après un rechargement. ⚠ **Lu dans le code, NON reproduit dans un navigateur : une hypothèse** (le correctif de « Ma salle » du rang 33 ne couvre que la création). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** — un appel dans l'écran d'édition (la suppression d'une salle : à vérifier) ; **un test rouge d'abord** (D231) ; e2e : non. ⛔ *(D331, 13/10/2026 : **CODE FAIT** (L35-1, rang 37) — l'édition, la publication (relecture à l'entrée) et la suppression depuis l'assistant relisent la liste ; la création relisait déjà ; la correction après création est couverte (e2e « CRÉER puis CORRIGER »). **Reste ouvert** : le constat de Ko, dans un navigateur, sans rechargement — entrée « LE CONSTAT DE KO SUR « MA SALLE » ».)*
- [ ] **[API][MÉTHODE]** **LA DATE « EN TOUTES LETTRES » S'ÉCRIT AU MOINS QUATRE FOIS** — relevé par recherche (`dateStyle: "long"` et `month: "long"`) : `apps/api/src/documents/quote-document.ts` (`longDate`), `apps/api/src/venues/booking-notifications.service.ts` (`dateLabel`), `apps/api/src/venues/visit-notifications.service.ts` (ligne 208), `apps/pro/src/dashboard/walkin-journey.tsx` (ligne 111, l'écran du pro) — **leurs sorties ne sont pas confrontées une à une** : « un seul endroit par formule » (`AGENTS.md`). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** — un formateur partagé (⚠ `packages/types` compile avec `lib: ["ES2022"]` seule : relever si `Intl` y est disponible avant de promettre) et un test par appelant ; e2e : non.
- [ ] **[TEST][MÉTHODE]** **`.expect(<statut>)` DE SUPERTEST DANS LES AUTRES SPECS D'INTÉGRATION** — D305 (mesuré) : un statut inattendu lève une `Error`, pas une `AssertionError`, donc **n'est pas lu comme une morsure** par les harnais ; ce lot a réécrit **51** appels dans son seul fichier d'intégration (T-2, I-1, I-2, I-3, I-7, I-8 l'avaient montré). **584 appels `.expect(<trois chiffres>)` restent dans 19 fichiers de `apps/api/test/int/`** (relevé par `grep`, non triés : un statut n'est pas toujours la garde mesurée). ⇒ **BLOQUE** : **R1 à la reprise** (déjà écrit : « sur le chemin de l'argent, un verdict s'écrit par `expect` de vitest ») ; **à ordonner par Ko**. ⇒ **COÛT** : **code test (compte)**, mécanique (le motif `statut(n)` de `quote-document.int-spec.ts`), plusieurs fichiers ; `test:int` exigé.

## Reports du 04/10/2026 — rang 32, réparations de l'app Pro (D325)

Détail : section D325 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans durée.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : l'entrée `UIP-D — PDF de devis` (phase 10), **annotée** de la demande de Ko ci-dessous ; l'entrée du stash
(« Correctif esquissé par Ko… ») et l'entrée « Remonter `QuotesSection` », **annotées** à la clôture.

- [x] **[PRO][CLIENT]** ⛔ **FERMÉE LE 08/10/2026 (D326) — RANG 33 CLOS : les cinq boutons, le PDF généré côté serveur, la fenêtre aux quatre issues, le point de branchement qui ne fait rien, la phrase retirée de l'écran** — `ZWADJ_CONTINUITE.md`, section D326 partie B et bloc « CLÔTURE DU 08/10/2026 ». *(Ce qui suit est la demande d'origine, gardée.)* ⛔ **ARBITRÉ PAR KO LE 05/10/2026 — RANG 33 (D326), lot de CODE ; l'entrée se ferme à la clôture du rang 33. Ce que Ko a tranché, mot pour mot : ordre des rangs de `ZWADJ_CONTINUITE.md` (« ARBITRÉ LE 05/10/2026 PAR KO — le RANG 33 ») ; ce que le relecteur a décidé : bloc D326 de la méthode renforcée.** ⚠ **`UIP-D` reste distinct et n'est PAS construit ici.** **LE PDF RÉCAPITULATIF DE L'ACOMPTE, LES BOUTONS DE REMISE (SMS, E-MAIL, CINQUIÈME BOUTON) ET LE RETRAIT D'UNE PHRASE — le LOT SUIVANT (rang 33)** —
  ⛔ **DEMANDE D'ORIGINE DE KO, MOT POUR MOT (04/10/2026) :**
  « Les quatre boutons actuels (« Imprimé et remis », « Envoyé par SMS », « Annoncé de vive voix », « Convenu par téléphone ») doivent chacun : télécharger un PDF
  récapitulatif de l'acompte, ET afficher une pop-up de confirmation, en plus du texte déjà affiché. Envoyé par SMS : télécharge le PDF + envoie un SMS au client avec
  les détails du devis (fonctionnalité SMS complète à prévoir plus tard — pour l'instant, prévoir juste le branchement, pas l'envoi réel). Ajouter un cinquième bouton
  manquant : « Envoyé par e-mail », avec le même comportement (téléchargement PDF + pop-up). Retirer la phrase « Zwadj n'imprime rien et n'envoie rien à votre place. »
  **Ajouté par Ko : tant que l'envoi réel n'existe pas, aucun écran ne dit que Zwadj a envoyé quoi que ce soit.**
  ~~⇒ **BLOQUE** : le **rang 33** — **candidat DÉSIGNÉ par Ko** (« forment le LOT SUIVANT (rang 33), sous la méthode normale avec la règle des montants »), **pas encore arbitré** : « RANG 33 : EN ATTENTE D'ARBITRAGE DE KO ».~~ ⛔ *(D326, 08/10/2026 : arbitré le 05/10/2026, **clos le 08/10/2026** ; la question « le branchement du SMS : un nouveau contrat d'API ? — s'arrêter et demander » n'a pas eu lieu d'être : le point de branchement ne fait AUCUN appel.)* ⇒ **COÛT** : **code (compte)** ; **méthode normale, avec la règle des montants** (décision 2 du relecteur, D325) — le PDF
  **imprime** un montant, il vient du **serveur**, jamais recalculé dans le navigateur, et un test prouve que le montant imprimé est celui du serveur ; fichiers : l'écran du
  devis (`apps/pro/src/dashboard/walkin-journey.tsx`), le catalogue FR/AR (`packages/i18n/messages/`), une **génération de PDF** — **dépendance à justifier** (bibliothèque,
  polices **FR et AR** avec façonnage RTL : la difficulté de `UIP-D`) ; **e2e** : oui (le téléchargement et la fenêtre) ; **le « branchement » du SMS sans envoi réel** : **un nouveau
  contrat d'API ? — s'arrêter et demander** (`CLAUDE.md`) ; **migration** : non ; **cadrage chemin de l'argent** : non (la pause se réduit au paiement en ligne, arbitrage de Ko de D325).
  ⚠ **Ce que le lot DOIT garder** : « **tant que l'envoi réel n'existe pas, aucun écran ne dit que Zwadj a envoyé quoi que ce soit** » — ce qui touche le texte actuel du parcours
  (« Remise enregistrée : {canal} », « Ces boutons enregistrent comment vous avez remis le devis. Zwadj n'imprime rien et n'envoie rien à votre place. »).
- [ ] **[API][MÉTHODE RENFORCÉE]** **POINT 12 DU RANG 32 — LE CRÉNEAU 20 h → 2 h COLORE DEUX JOURS : ARRÊTÉ ET RAPPORTÉ, pas corrigé** — **mesuré**
  (`docs/preuves/D325/ouverture/sonde-minuit.ts`, sortie versée) : sur la base de dev de Ko (salle `SINGLE_SLOT`, créneau 1200 → 1560), **6 réservations qui bloquent
  colorent 11 jours** — le moteur dilate une réservation de journée entière sur la VEILLE, parce que le créneau de la veille va jusqu'à 2 h. **Deux jeux de réservations différents
  rendent la même réponse** ({18, 19} et {17, 18, 19}) : la réponse ne dit pas quel jour porte la réservation ⇒ **un correctif d'affichage seul est impossible sans cacher une
  réservation réelle ou en inventer une**. Ko demandait « un changement d'affichage seul : le calcul de disponibilité et de chevauchement ne change pas » ; **la borne de Ko ferme
  ce qui le permettrait**. ⇒ **BLOQUE** : le point 12 du rang 32 ; **à ordonner par Ko**, avec son choix entre (a) un champ de plus dans la réponse de disponibilité (un **nouveau
  contrat d'API**, qui dit le jour où la réservation COMMENCE) et (b) un autre modèle de plage en `SINGLE_SLOT` (la plage de la journée entière devient la plage du créneau). ⇒ **COÛT** :
  **code serveur — le calcul de disponibilité** (`apps/api/src/venues/availability-engine.ts`, `availability.service.ts`) — **méthode renforcée** (décision 2 : le blocage de la date côté
  serveur), **un cadrage avec ses modes de défaillance d'abord** ; e2e : oui ; migration : **non pour (a), à étudier pour (b)** (les plages stockées) ; dépendance : non. ⚠ **À vérifier,
  pas affirmé** : en `SINGLE_SLOT`, le moteur d'admission d'une NOUVELLE réservation et l'affichage appliquent-ils le même recouvrement ? (la contrainte de base compare des plages de
  journée qui ne se chevauchent pas, le moteur compare des fenêtres de créneau qui, elles, se chevauchent) — c'est la question de (b).
- [ ] **[PRO]** **`QuotesSection` (non montée) porte trois champs de contact SANS validation** — nom, prénom, téléphone (champ libre) et e-mail du formulaire de conversion ; **hors du
  produit** tant qu'elle n'est pas remontée, donc **non modifiée par le rang 32** (« un défaut croisé se rapporte »). ⇒ **BLOQUE** : « Remonter `QuotesSection` » (entrée ci-dessus,
  point « gestion des devis » de D318 ; **sort de la pause** par l'arbitrage de Ko de D325) — **elle devra reprendre le champ de téléphone partagé, la règle du nom et celle de
  l'e-mail** que le rang 32 pose. ⇒ **COÛT** : code (compte) avec l'entrée à laquelle elle se rattache ; aucun fichier de plus.
- [ ] **[CLIENT][MONTANTS]** **`booking-request-panel.tsx` RECALCULE un aperçu d'acompte dans le navigateur** (`previewDeposit`, `lineTotal`, A3) — ce que la **règle des montants** de
  la décision 2 du relecteur (D325) interdit : « le montant vient du serveur, jamais recalculé dans le navigateur ». **Relevé en lisant le fichier** pour y changer le champ du
  téléphone ; **non modifié** (la borne de D316 est tenue : ni l'aperçu d'acompte, ni le transport de la date). ⇒ **BLOQUE** : rien d'ouvert — **à ordonner par Ko**. ⇒ **COÛT** :
  **code (compte)** ; **méthode normale avec la règle des montants** ; **un endpoint d'aperçu serait un nouveau contrat d'API — s'arrêter et demander** ; e2e : oui (`r25`, `r26` lisent le
  panneau) ; migration : non.

- [ ] **[ADMIN][DOC]** **LE TAUX DE COMMISSION « EN LECTURE SEULE JUSQU'À LA REPRISE DU CHEMIN DE L'ARGENT » (D320) ET « LE RÉGLAGE DES TAUX N'EST PAS JOURNALISÉ PENDANT LA PAUSE » (D321) — LEUR CONDITION A CHANGÉ**
  — la **pause se réduit au paiement en ligne** (arbitrage de Ko, D325) ; le motif écrit par le relecteur — « le modifier valide un taux (branche 1), et le chemin de l'argent est en pause »
  — **ne tient plus tel quel**. **Rien n'est levé** : le taux reste en lecture seule et `setRates` non journalisé. ⇒ **BLOQUE** : **ADM-1** (la page d'administration et son journal) ; **décision
  due à Ko ou au relecteur** : que devient la condition ? ⇒ **COÛT** : **documentaire** (une décision à écrire) ; si le taux devient éditable ou journalisé : **code qui valide un montant (le taux)
  — méthode renforcée** (décision 2 de D325), cadrage d'abord.

### Reports de la PARTIE B du rang 32 (code) — écrits à la clôture, le 05/10/2026

- [ ] **[E2E]** **LA SPEC e2e DU RANG 32 EST HORS DE LA SUITE : `fetch failed` ← `ECONNRESET` (D265) L'A FRAPPÉE DEUX PASSES SUR DEUX** — **mesuré** (`docs/preuves/D325/e2e/porte-e2e-passe-1.txt` et
      ⛔ *(D343, 07/11/2026 : **LE BLOQUANT « l'enquête sur D265 » EST LEVÉ** : la cause est nommée et réparée ; le retour de la spec dans la suite est un lot que Ko ordonne (entrée neuve « LES SPECS SORTIES DE LA SUITE À CAUSE DE D265 PEUVENT REVENIR »). Annoté, pas réécrit.)*
      ⛔ *(D344, 08/11/2026 : « la spec est **sortie de la suite** … la remettre = un déplacement » est **PÉRIMÉ** — la cause de D265 est réparée (D343) mais **r32 ne revient pas** : l'application d'aujourd'hui la contredit dès son premier écran (R-3, `docs/preuves/D344/arret-spec.md`). Elle reste dans `docs/preuves/D325/navigateur/`. Entrée « Reports du 08/11/2026 ». Annoté, pas réécrit.)*
  `-passe-2.txt`) : dans la suite complète, son **premier test** a échoué par « `POST …/auth/register a échoué après 6 ms` » puis « **7 ms** », chaîne `TypeError: fetch failed` ← `Error [ECONNRESET]: read ECONNRESET` —
  **avant toute ligne du lot** ; **seule**, elle passe (neuf passes isolées, et 5 sur 5 depuis son nouvel emplacement). C'est la forme de D322 (« après 4 puis 7 ms »). **Lu dans le code, ce n'est PAS une cause établie** :
  `seedReferentials()` (`e2e/fixtures/harness.ts`) appelle **`execFileSync`**, **synchrone** — il bloque la boucle du worker pendant `pnpm db:seed` (D322 : « 5,2 à 5,4 s ») — et précède l'appel qui échoue, dans le `beforeAll`
  de quatre specs (`r25-demande`, `r25-lien`, `r26`, `r32`). **L'hypothèse « une socket keep-alive du pool du client meurt pendant ce blocage » a été mise à l'épreuve dans un montage isolé à trois bras** (`docs/preuves/D325/enquete-d265/` :
  sans blocage, 3 s, 6,5 s ; serveur `node:http` aux réglages par défaut dans SON processus ; un processus client neuf par essai ; 5 essais par bras) : **les trois bras rendent « succès », 15 sur 15 — le bras positif n'échoue pas : le
  montage NE REPRODUIT PAS le défaut**, comme celui de D322 (K6), donc **n'établit rien**. ⚠ Sa première version avait un **défaut d'instrument** (le serveur vivait dans le processus du client, que le blocage figeait aussi) :
  gardée en pièce (`sonde-d265-v1-sortie-DEFAUT-INSTRUMENT.txt`). ⇒ **HYPOTHÈSE non reproduite, pas écartée ; la cause reste inconnue.**
  ⇒ **DÉCISION DE LA SESSION, ~~À RATIFIER PAR KO~~ ⛔ *(D326, 05/10/2026 : RATIFIÉE par Ko — « PARTIE B : les six décisions sont ratifiées telles quelles »)*** (précédent de D322 et arbitrage de Ko du 04/10, D323 (c)) : la spec est **sortie de la suite** — `docs/preuves/D325/navigateur/r32-nouvelle-reservation.e2e.ts`, extension 10 de la table —
  parce qu'un premier test rouge à chaque passe complète apprend à ignorer la suite (D127). **La remettre = un déplacement de fichier** (son en-tête dit les trois chemins à rétablir). ⇒ **BLOQUE** : **le retour de la spec du
  rang 32 dans la suite** — avec celle du lien (D322) — **et le lancement** (« l'enquête sur D265 sera un lot à part, avant le lancement », Ko). ⇒ **COÛT** : l'enquête — documentaire **ou** code selon ce qu'elle trouve ; le retour de la
  spec : **un déplacement** + typecheck/lint de `e2e`. ⚠ **La spec déplacée n'est plus couverte par `tsc` ni par `eslint`** : `docs/preuves/` est hors des deux.
- [x] **[E2E]** ⛔ **FERMÉE LE 08/10/2026 (D326) — la route `/fr/auth/connexion` du client est dans le préchauffage ; MESURÉ sur trois passes complètes : `r25-lien-connexion` (fr) 3,4 · 3,1 · 3,2 s (contre 6,9 s à D324, 10,1 et 11,3 s à D325), trois passes vertes, le coût ne s'est pas montré ailleurs (aucune durée n'est relevée test par test hors ce test) ; aucune assertion ne peut la garder — un délai n'est pas une morsure (D323) — et `neutralize-r33.py` le dit.** ⛔ **ENTRE AU RANG 33 (D326, arbitrage de Ko du 05/10/2026 : « Les deux réparations bonus (préchauffage connexion, Pro à 360px) : ok, ajoutées au rang 33 »).** **`r25-lien-connexion` (fr) vit à la limite de son attente de 7 s : la route `/fr/auth/connexion` du CLIENT n'est pas dans le préchauffage** — **mesuré** : la pièce de D324 le relève à **6,9 s** (3,7 s en arabe) ; au rang 32,
  **10,1 s**, **11,3 s**, puis **rouge** (`toHaveURL` : 7 000 ms sans changement d'URL) à la 3ᵉ passe de la suite livrée (`docs/preuves/D325/e2e/porte-e2e-passe-3.txt`) ; **seul**, 7,4 à 14,0 s en français (cinq répétitions concurrentes,
  onze passés). `warmup.setup.ts` liste `/fr`, `/ar`, `/fr/salles`, `/fr/compte` du client, la fiche (route dynamique) et `/auth/connexion` du **Pro** — **pas** `/fr/auth/connexion` du client : le premier test qui la demande la compile
  à la demande, dans sa mesure (D127). **Le lot n'y est pour rien — mesuré avant/après**, une pile neuve par mesure, un seul worker (`docs/preuves/D325/e2e/comparaison-lien-connexion-lot-contre-head.txt`) : **lot 10,6 / 10,8 / 10,9 s,
  `HEAD` 10,5 / 11,6 / 13,1 s** (`ar` 5,0–5,3 contre 5,1–5,5), restauration 19 fichiers sur 19. ⇒ **BLOQUE** : la lisibilité de la suite (un rouge sur ce test se lit comme du bruit) ; **à ordonner par Ko**. ⇒ **COÛT** : **code e2e
  (compte)** — une ligne de `e2e/specs/warmup.setup.ts`, **e2e exigée** ; ⚠ le même tour doit **mesurer** que le coût payé au préchauffage ne se déplace pas ailleurs (D127 : un échec qui se déplace).
- [x] **[PRO]** ⛔ **FERMÉE LE 08/10/2026 (D326) — la colonne du panneau se déclare UNE fois, avant le repli ; `layout-style.test.ts` lit l'ORDRE de la feuille (rouge 2 sur 2) ; débordement 0 px sur les douze mesures, dont 360 px en français et en arabe.** ⛔ **ENTRE AU RANG 33 (D326, arbitrage de Ko du 05/10/2026 : « Les deux réparations bonus (préchauffage connexion, Pro à 360px) : ok, ajoutées au rang 33 »).** **À 360 PX LE TABLEAU DE BORD DU PRO EST INUTILISABLE : `.pro-layout` est déclarée DEUX FOIS, et la seconde l'emporte sur le repli à une colonne** — **mesuré** (`docs/preuves/D325/navigateur/sonde-360-sortie.txt` ; captures
  `pro-06-360-tel-quel-fr.png` et `-ar.png`) : `getComputedStyle(.pro-layout).gridTemplateColumns` rend **« 292px 68px »** à 360 px, le contenu tient dans ~50 px, la page **déborde de 110 px en français et de 58 px en arabe**. **La règle qui le
  ramène à une colonne existe** (`@media (max-width: 860px)`, `apps/pro/src/theme.css`) **mais est déclarée AVANT** `.pro-layout { grid-template-columns: 292px minmax(0, 1fr); }` (même spécificité : la dernière gagne). **Antérieur au lot** :
  `git diff HEAD` ne touche aucune de ces lignes et `HEAD` porte déjà le même ordre. **Contre-mesure** : avec la seule règle `.pro-layout { grid-template-columns: minmax(0, 1fr) }`, le débordement tombe à **0 px dans les deux langues**. ⇒ **BLOQUE** :
  tout usage du Pro sur un téléphone ; **à ordonner par Ko** (ce n'était pas l'un des quatorze points). ⇒ **COÛT** : **code (compte)** — **une règle** de `apps/pro/src/theme.css` ; e2e : la spec du rang 32 porte déjà la mesure et la contre-mesure
  (elle **note** le défaut et le neutralise le temps de sa mesure ; réparé, elle passe sans changer).
- [x] **[I18N]** ⛔ **FERMÉE LE 05/10/2026 (D326) — RELUES PAR KO, « Arabe : bon, rien à corriger » (mot pour mot, arbitrage de Ko du 05/10/2026, ordre des rangs de `ZWADJ_CONTINUITE.md`). La clé sans consommateur `venue.ui.walkin.clientNeeded` est retirée PAR LE RANG 33 (décision 13 du relecteur : parité mesurée avant et après). Texte d'origine conservé ci-dessous.** **Les clés ARABES NEUVES du rang 32 ne sont PAS RELUES par un arabophone** — **31 feuilles** ajoutées à `ar.json` (1098 → 1129, parité avec `fr.json` mesurée) : `common.phone.{country,placeholder,leadingDigit}.DZ`,
  `common.phone.incomplete`, `booking.validation.contactInvalid`, `quote.validation.nameInvalid`, `venue.ui.walkin.*` (exemples, erreurs, raisons de blocage, « Précédent », « Nouveau devis », fenêtre de confirmation), `venue.ui.form.nothingToSave` ;
  et deux textes d'aide `phoneHint` réécrits. **Écrites par la session, jamais relues** : une phrase arabe fausse ne se voit pas à la parité. ⇒ **BLOQUE** : rien d'ouvert ; **à ordonner par Ko**. ⇒ **COÛT** : **documentaire** si la relecture ne
  change rien, **code (compte)** sinon (`packages/i18n/messages/ar.json`, un fichier) ; e2e : non. ⚠ **Clé devenue SANS CONSOMMATEUR, ~~non retirée~~ ⛔ *(retirée par le rang 33, D326)*** : `venue.ui.walkin.clientNeeded` (la liste des raisons la remplace ; **mesuré** : aucune
  occurrence dans `apps/` ni `packages/`, hors catalogues) — à retirer au même passage, avec sa jumelle arabe, ~~**parité 1129 → 1127**~~ ⛔ *(D326, 08/10/2026 : **faite** — la clé est retirée avec sa jumelle arabe ; la parité mesurée est 1 129 = 1 129 → **1 158 = 1 158**, le lot ajoutant 30 clés par langue et en retirant 1)*.
- [ ] **[TEST]** **`e2e/fixtures/panneau-reservation.ts` ne lit que `fr.json`, et le harnais ne crée aucune plage de visite** — deux limites relevées en prenant les captures du rang 32 : **(a)** `choisirUneDate` cherche « …, disponible » :
  **aucune e2e en arabe ne peut choisir une date du panneau** (la capture a dû réécrire l'aide, `docs/preuves/D325/navigateur/captures.capture.ts`, `choisirUneDateEn`) ; **(b)** `createPublishedVenue` ne crée **aucune plage de visite** : le panneau de
  visite du client n'a **ni capture ni e2e** (« SANS OBJET » dans les sorties), seuls ses 5 tests unitaires (`visit-booking-panel.test.tsx`) le gardent. ⇒ **BLOQUE** : toute e2e arabe du panneau de demande, toute e2e de la visite ; **à ordonner par
  Ko**. ⇒ **COÛT** : **code test (compte)** — la fixture lit les messages de la langue jouée, le harnais crée une plage par la route existante (⚠ **relever la forme chez un appelant existant**, jamais de mémoire) ; e2e exigée.
- [ ] **[MÉTHODE][CODE]** ⛔ **RELEVÉ DE D326 (décision 14 du relecteur, 05/10/2026) : `toE164` N'EST PAS la fonction de `dzPhoneSchema`.** `toE164(id, digits)` = `PHONE_COUNTRIES[id].dialCode + digits` (`packages/types/src/phone.ts`) — une **concaténation** ; `dzPhoneSchema` appelle `normalizeDzPhone` → `normalizePhone("DZ", ·)`. ⇒ **réponse « non » ⇒ « retirer dans un lot placé par Ko » : l'entrée RESTE OUVERTE** (ce n'est pas « garder et fermer »). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : inchangé (ci-dessous). **Quatre `toE164` et une branche de `applyPhoneInput` sont des mutations ÉQUIVALENTES — redondances laissées en place, dites** — **mesuré** (`neutralisation/neutralize-r32.py`, commentaires Q-5/7/8/10 et T-5 ;
  `docs/preuves/D325/neutralisation/decouverte-r32-passe-2.txt` et `-passe-4.txt`) : retirer `toE164` à l'envoi de l'inscription du client, du compte client, du compte pro (premier numéro) et de l'inscription du pro laisse **5, 10, 31 et 18 tests
  passés, 0 en échec** : ces quatre écrans passent le numéro par `validate(<schéma partagé>)`, et `dzPhoneSchema` (`.transform` → `normalizeDzPhone`) le re-canonise ; de même la première branche de `applyPhoneInput` (« saisie suivante
  bloquée ») rend le même résultat que la suivante tant que l'état précédent vient de la fonction elle-même (55 passés, 0 en échec). **La forme envoyée y est garantie par le CONTRAT** (`phone.spec.ts`) ; la conversion explicite y est **redondante**,
  pas fausse. ⇒ **BLOQUE** : rien ; **à ordonner par Ko** (retirer les redondances = une seule autorité de conversion ; les garder = une ceinture : une décision de style). ⇒ **COÛT** : **code (compte)**, quatre fichiers et `phone.ts` ; les cibles
  Q-5/7/8/10 sont retirées et T-5 réorientée, par écrit.
- [ ] **[MÉTHODE]** **`neutralize-act-plafonds.py` et `neutralize-horloge.py` FIGENT le nombre de tests de `walkin-journey.test.tsx` (`NB_TESTS_ATTENDU`) : chaque lot qui ajoute un test à ce fichier les fait refuser de démarrer** — **vécu au rang 32** :
  « ERREUR DE SCRIPT : 41 tests attendus » devant **76** (+35). Le garde-fou de D144 a fait son travail (rien n'a été lu comme « la garde est inutile ») et `lancer-campagnes.py` l'a rendu visible (sortie 1, 0 mordue / 0 muette) ; corrigé **à la main**,
  constante **relevée** (41 déclarations à `HEAD`, 76 dans l'arbre, « Tests 76 passed (76) »), campagnes rejouées : **4/4 et 2/2**. ⇒ **BLOQUE** : le prochain lot qui touche ce fichier de test ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)**
  — deux scripts : dériver le compte du fichier au lieu de le figer (⚠ un compte dérivé ne détecte plus un filtre qui rend 0 : il faut une borne basse écrite), ou le garder et le mettre à jour à chaque lot. ⛔ *(D326, 08/10/2026 : **SECONDE OCCURRENCE** — le rang 33 ajoute 19 tests à ce fichier : 76 → 95, constante **relevée** avant l'écriture (extension 2), campagnes rejouées 4/4 et 2/2 ; le motif tient : **chaque lot qui ajoute un test à ce fichier refait ce geste**.)*
- [x] **[PRO]** ⛔ **FERMÉE LE 08/10/2026 (D326) — le stepper de l'assistant est `JourneyRail`, le rail du parcours sur place (constat « avant » : `decimal`, « 01L'essentiel » ; « après » : `none`) ; « Ma salle » relit sa liste après la création (false → true, rejoué contre `HEAD`) ⛔ *(D327, 09/10/2026 : **Ko a reproduit un défaut de « Ma salle »** — constat 4 ; entrée ouverte « « Ma salle » n'est pas réparée », « Reports du 09/10/2026 — rang 34 » ; cette fermeture ne s'ouvre pas : un lot clos ne se rouvre pas.)* ; les étapes restent cliquables à l'édition.** ⛔ **ENTRE AU RANG 33 (D326, arbitrage de Ko du 05/10/2026 : « corrige-le maintenant plutôt que plus tard » + « le fil d'Ariane de l'assistant doit devenir un stepper visuellement cohérent avec celui du parcours sur place » + « une nouvelle salle créée doit apparaître automatiquement dans la liste »). RELEVÉ D'OUVERTURE : `.wizard-steps` n'a AUCUNE règle de feuille de style dans le dépôt (0 occurrence dans les `*.css` de `apps/` et `packages/`) — le « 1. 01L'essentiel » est un `<ol>` du navigateur sans CSS ; à CONSTATER dans un navigateur d'abord (décision 11 a).** **L'assistant de salle affiche sa liste d'étapes en liste numérotée brute — « 1. 01L'essentiel », numéro collé au libellé** — **constaté sur une capture, NON mesuré** (`docs/preuves/D325/navigateur/pro-10-enregistrer-etape7-fr.png`) : les sept
  étapes s'affichent en `<ol>` du navigateur, le chiffre de la liste doublé de l'« 01 » du libellé, sans espace entre « 01 » et le texte. **À confirmer dans un navigateur avant toute correction** ; antérieur au lot (`edit-venue-page.tsx` n'a été touché
  que pour « Enregistrer »). ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code (compte)** — le balisage ou la feuille de l'assistant ; e2e : non.

## Reports du 04/10/2026 — rang 31, partie B : la certification (D324)

Détail : section D324 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302).

- [ ] **[MÉTHODE]** **`r25` et `r26` n'ont AUCUN plancher mesuré** — écart n° 1 de D324, reconduit de D319 : preuve de démarrage LUE (calibration embarquée + collecte par cible), **moins profonde** que celle d'`available-on-api`, parce que la cale de `PATH` n'a **jamais été éprouvée** sur la forme `pnpm … exec playwright test`. ⇒ **BLOQUE** : rien d'ouvert ; **à ordonner par Ko**. ⇒ **COÛT** : **documentaire** — procédure archivée comme preuve sous `docs/preuves/` (ne compte pas, D292) : prouver d'abord la cale sur cette forme (deux bras), puis simuler le non-démarrage de `r25` (`--int --e2e`) et de `r26` (`--e2e`) ; ⚠ l'e2e exige la base et des ports libres, et un non-démarrage doit s'arrêter à leur pré-vol — **à mesurer, pas à supposer**.
- [ ] **[INFRA]** **La sonde d'état machine COMPTE les `node` sans les NOMMER** — à l'ouverture de la partie B elle a rendu « `NODE=9` » ; il a fallu un `Get-CimInstance` à part pour voir que ce sont les serveurs de dev de Ko (`pnpm dev` : next, vite, nest `--watch`, `tsc --watch`). Une session ne devrait pas avoir à deviner si elle peut les arrêter. ⇒ **BLOQUE** : rien ; **à ordonner par Ko**. ⇒ **COÛT** : **code d'instrument qui COMPTE** (`neutralisation/sonde-etat-machine.ps1` : un inventaire des `node` avec leur ligne de commande, comme celui du détail > 150 Mo) ; calibration à deux bras ; la marque de D324 vaut pour un poste **sans** serveurs de dev, ce que la sonde pourrait dire.

## Reports du 04/10/2026 — rang 31, la certification qui couvre D321 et D322 (D323)

Détail : section D323 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : **ce que l'entrée bloque** (ou « à ordonner par Ko ») et **son coût**, sans
durée. ⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : les entrées de D322 « `REQUESTED` », « le week-end est défini DEUX fois », « les noms
de mois… `ar` / `ar-DZ` », « une assertion Playwright qui EXPIRE… », « la vérification navigateur du lien… » et « l'avertissement de build…
`outputFileTracingRoot` », l'entrée de D321 « Un créneau `REQUESTED` n'est pas choisissable » et les deux entrées du `fetch failed` de D265,
**annotées** de l'arbitrage de Ko qui les tranche ; les entrées de D321 « les deux calendriers » et « les autres adresses de pages écrites en dur »,
annotées du lot « source unique » ; l'entrée `[DOC][P3]` « POURQUOI (b) ».
⛔ **« TOUT CE QUE LES ARBITRAGES DE KO REPOUSSENT DEVIENT UNE ENTRÉE OUVERTE »** (Ko, D321) — les cinq premières ci-dessous, mot pour mot. ⛔ *(D324, 04/10/2026 : **compteur ZÉRO** — la certification est passée ; « aucun lot de code ne s'ouvre avant la certification », écrit dans des entrées ci-dessous, est **LEVÉ**. Chaque entrée garde ce qu'elle bloque et son coût ; **aucune n'a de rang**.)*

- [x] **[CLIENT]** **Le jour déjà demandé (`REQUESTED`) devient SÉLECTIONNABLE, avec un avis** — ⛔ **ARBITRÉ PAR KO le 04/10/2026, mot pour mot :
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-4** (`docs/preuves/front-client/FC-4/`, clôture `e537bb1`) : le jour et le créneau déjà demandés se choisissent, avec l'avis arbitré par Ko. ⚠ Le bord pointillé du jour demandé et le cadre de l'avis n'ont **jamais été regardés dans un navigateur** (geste de Ko n° 2). Annoté à l'intégration, pas réécrit.)*
  « Le jour déjà demandé (`REQUESTED`) devient sélectionnable, avec un avis indiquant que d'autres demandes sont en attente. Motif : l'API accepte
  plusieurs demandes sur une même date, et le pro voit le conflit. Bloquer la date sur une simple demande fait perdre des demandes. Se fait au
  prochain lot client. »** ⇒ **BLOQUE** : rien d'ouvert — « au prochain lot client » ne **donne** pas de rang ; **aucun lot de code ne s'ouvre avant
  la certification** (compteur DEUX). ⇒ **COÛT** : **code (compte)** — le prédicat du jour choisissable (`apps/client/src/lib/booking-calendar.ts`)
  et celui du créneau (`booking-request-panel.tsx`), un texte d'avis au catalogue **FR et AR** (parité, relecture arabe), leurs tests ; e2e : `r25`,
  `r26`, `r29` à relire. ⚠ *Dérivé par la session* : `booking-request-panel.tsx` porte `setChosen` (borne de D316) — **le relecteur classe le
  changement avant tout code** (D304) ; l'avis dit « d'autres demandes sont en attente » : il est **affiché** par le client, donc la source du
  « autres demandes » (la disponibilité, `availability-engine.ts`) se **relève** avant d'être promise.
- [ ] **[I18N][CLIENT][PRO]** **Les dates et les nombres en arabe se formatent en `ar-DZ` ; le catalogue et les routes restent `ar`** — ⛔ **ARBITRÉ
      ⛔ *(D342, 07/11/2026 : **TENUE EN PARTIE par FC-6** (`b595bde` → `06261c3`) : les dates et les nombres de l'écran sont en `ar-DZ` ; **les montants d'un devis restent en français, à l'écran ET dans le PDF, ensemble** (`QUOTE_AMOUNT_LOCALE`) — entrée neuve « FC-6 N'EST TENU QU'EN PARTIE » (R-8), qui BLOQUE le lancement. Annoté à l'intégration, pas réécrit.)*
  PAR KO le 04/10/2026, mot pour mot : « Les dates et les nombres en arabe se formatent en `ar-DZ`. Le catalogue et les routes restent `ar`. Le lot
  qui le fera relèvera d'abord, dans le navigateur, ce que `ar` et `ar-DZ` affichent pour un mois, une date et un prix. Avant le lancement ; à
  ordonner par moi. »** ⇒ **BLOQUE : LE LANCEMENT** (Ko : « Avant le lancement ») ; **à ordonner par Ko**. ⇒ **COÛT** : un **relevé navigateur
  d'abord** (mois, date, prix, en `ar` et en `ar-DZ`, les deux apps), **puis code (compte)** — la locale passée à `Intl` pour les dates et les
  nombres, `formatDZD` et ses appelants, les deux applications ; relecture arabe ; e2e AR à relire. ⚠ *Dérivé par la session* : **D56 tient** —
  `Intl.Locale("ar-DZ").getWeekInfo()` rend `firstDay` samedi ; formater en `ar-DZ` ne doit **pas** ré-importer la semaine CLDR (le calendrier ne
  se dérive jamais de la locale). ⚠ Le prix change : un formateur de montant **calcule-t-il ou affiche-t-il** ? `formatDZD` reçoit un montant du
  serveur — conversion **depuis** le serveur (D307), donc hors chemin de l'argent ; **le relecteur le confirme avant tout code** (D304).
- [ ] **[E2E]** **`fetch failed` / `ECONNRESET` (D265) : aucune nouvelle tentative automatique ; l'enquête est un LOT À PART, avant le lancement** — ⛔ *(D325, 05/10/2026 : **DEUX OCCURRENCES DE PLUS** — le premier test de la spec e2e du rang 32, deux passes complètes sur deux, « après 6 ms » puis « 7 ms » ; **la spec est sortie de la suite** sur le précédent de D322, **décision de la session à ratifier par Ko** ; un **montage à trois bras** de l'hypothèse « `execFileSync` du semis + socket keep-alive » **ne la reproduit pas** (15 sur 15 « succès »). Entrée « LA SPEC e2e DU RANG 32 EST HORS DE LA SUITE », « Reports de la PARTIE B du rang 32 » ; pièces : `docs/preuves/D325/enquete-d265/`.)* —
      ⛔ *(D343, 07/11/2026 : **L'ENQUÊTE EST FAITE** — la cause de D265 est nommée par la mesure et réparée dans le harnais (`e2e/fixtures/harness.ts`, `connection: close`), **sans aucune nouvelle tentative** : l'arbitrage de Ko, ci-dessous, est **TENU**. Le bloquant « elle bloque le retour de la spec dans la suite » est **LEVÉ** ; le retour de chaque spec est un lot que Ko ordonne (entrée « LES SPECS SORTIES DE LA SUITE À CAUSE DE D265 PEUVENT REVENIR »). Section D343. Annoté, pas réécrit.)*
  ⛔ **ARBITRÉ PAR KO le 04/10/2026, mot pour mot : « `fetch failed` / `ECONNRESET` (D265) : aucune nouvelle tentative automatique. La spec du lien
  reste hors de la suite, versée en pièce ; le test unitaire garde le lien. L'enquête sur D265 sera un lot à part, avant le lancement. Elle bloque le
  retour de la spec dans la suite. »** ⇒ **BLOQUE : LE LANCEMENT** (l'enquête est « avant le lancement ») **et le retour de la spec du lien dans la
  suite** (`docs/preuves/D322/navigateur/r30-lien-calendrier-pro.e2e.ts`). ⇒ **COÛT** : l'enquête — documentaire **ou** code selon ce qu'elle
  trouve ; ⚠ *Dérivé par la session, d'après la lecture adverse de D322 (constat K6)* : le montage isolé de l'hypothèse « socket keep-alive »
  **n'a pas montré qu'il savait la reproduire** (son bras positif rend « succès ») — elle est **non reproduite, pas écartée** ; l'enquête part de
  là, et d'un montage dont **les deux bras** sont calibrés. Le test unitaire (`calendar-link.test.tsx`) et les cibles R30-7 et R30-8 gardent le
  lien dans la suite.
  ⛔ *(D339, 03/11/2026 — **ANNOTATION ADDITIVE, R-10 (décision du relecteur, déléguée par Ko, note du 03/11/2026)** : **le 03/11/2026, D265 a mordu une spec DANS la suite** — `r41-fiche-client.e2e.ts:65`, le premier appel du fixture (`POST /auth/register`), **après 3 ms**, `fetch failed` ← `ECONNRESET`, sur une passe complète de `test:e2e` (62 passés, 1 échec, 1 ignoré). Les trois passes isolées de `r41` sont vertes ; un rejeu unique, décidé à la main (R-6), est vert (63 passés, 0 échec, 1 ignoré). Sur le même code de produit : trois passes complètes, deux vertes, une rouge. **Cause inconnue** : le relevé de l'état machine PENDANT le rejeu (RAM libre de 3 246 à environ 950 Mo) n'établit rien, la passe rouge n'ayant pas été échantillonnée. Pièces : `docs/preuves/D339/portes/arret-e2e-r41.md`. Ni rang ni entrée nouvelle (D302) : **l'enquête reste le lot à part de cette entrée**.)* ⛔ *(D342, 07/11/2026 : **D265 A MORDU TROIS TESTS DIFFÉRENTS SUR LES DEUX PASSES de l'e2e de l'intégration de `front-client`** — passe des portes : `fc2-debordement-360` (dans son `beforeAll`, les cinq autres tests de la spec « did not run ») et `r43-devis-brouillon:85` ; rejeu unique (R-6 de D339) : `r26-parcours-reservation:108` ; la MÊME chaîne à chaque fois, `POST …/api/v1/auth/register a échoué après 3-4 ms` ← `fetch failed` ← `ECONNRESET`, au premier appel du fixture, jamais une assertion d'écran ; **chaque test non ignoré est vert dans au moins une des deux passes** (croisement calculé des deux sorties brutes). Mesuré : `docs/preuves/D342/portes/rejeu-resultat.md`. **Ni la cause ni l'hypothèse de D265 ne sont testées.** ⇒ **BLOQUE : la poussée de l'intégration de `front-client` (rang 45)** — D270 interdit de pousser sous une porte rouge « même quand le rouge vient d'ailleurs » ; *dérivé par la session* : sauf décision contraire du relecteur ou de Ko, écrite. Annotation additive, forme de R-10 de D339 ; l'entrée reste OUVERTE.)*
- [ ] **[CLIENT][PRO]** **Le week-end : UNE SEULE définition, partagée par le client et le pro** — ⛔ **ARBITRÉ PAR KO le 04/10/2026, mot pour mot :
  « Le week-end : une seule définition, partagée par le client et le pro. Se fait avec un lot « source unique » : adresses de pages, deux
  calendriers, week-end. »** ⇒ **BLOQUE** : rien d'ouvert ; le **lot « source unique »** (adresses de pages, deux calendriers, week-end) est **à
  ordonner par Ko**. ⇒ **COÛT** : **code (compte)** — `WEEK_START_DAY` et `WEEKEND_DAYS` montent dans `@zwadj/types` (comme le fuseau, D48), les deux
  applications les importent, `calendar.spec.ts` et `pro-calendar.spec.ts` s'y confrontent ; les **deux calendriers** et les **adresses de pages
  écrites en dur** (entrées de D321, ci-dessous) sont le **même lot** ; e2e : non pour le week-end, à relire pour les adresses.
- [ ] **[INFRA]** **`outputFileTracingRoot` : Ko retire le lockfile égaré hors dépôt ; la racine est fixée explicitement dans `next.config`** — ⛔
  **ARBITRÉ PAR KO le 04/10/2026, mot pour mot : « `outputFileTracingRoot` : je vérifie et retire moi-même, hors dépôt, le `package-lock.json`
  égaré de mon dossier personnel. La racine sera fixée explicitement dans `next.config`, avec la piste du déploiement. »** ⇒ **DEUX gestes** :
  **(i)** celui de Ko, **hors dépôt**, sur `C:\Users\benla\package-lock.json` — **aucun fichier du dépôt, aucune porte touchée, aucun lot** ;
  **(ii)** `outputFileTracingRoot` dans `apps/client/next.config.ts` — **code (compte)**, client seul, `pnpm build` à relire, **rattaché à la piste du
  déploiement** (pas à un lot client). ⇒ **BLOQUE** : le **déploiement** (une racine fausse change ce que Next trace pour un déploiement
  `standalone`) ; **à ordonner par Ko**. ⚠ *Dérivé par la session* : tant que le lockfile égaré est là, **chaque `pnpm build`** (donc chaque certification)
  porte l'avertissement ; **le retirer ne change aucune garde** et ne se prouve que par un build sans l'avertissement.
- [ ] **[TEST][MÉTHODE]** **Relever et calibrer les signatures Playwright, puis les coder dans les lecteurs de `r25`, `r26` et `r29`** — décision du
  relecteur (chat), **déléguée par Ko le 04/10/2026** (bloc D323 de la méthode renforcée, `AGENTS.md` point E3) : une assertion web-first qui expire
  EST une morsure **si l'échec lu montre l'appel `expect` avec l'attendu et le reçu** ; le délai d'un test ou d'une action N'EST PAS une morsure ;
  « les signatures se RELÈVENT et se calibrent à deux bras avant d'être codées […] dans un futur lot de code ». ⇒ **BLOQUE** : **la reprise de R1,
  pour ses harnais e2e** ; **à ordonner par Ko**. ⇒ **COÛT** : **code d'instrument (compte)** — `neutralisation/neutralize-r25.py`, `r26`, `r29` ;
  un relevé des signatures **d'abord** (deux bras par signature) ; `--e2e` exigée pour la preuve. ⚠ **Dans la certification du rang 31, R26-2 et R26-4
  se vérifient À LA MAIN**, sur leur sortie lue — ce lot-ci ne touche à aucun lecteur.
  ⛔ *(D324, 04/10/2026 — **LECTURE À LA MAIN FAITE**, sur la sortie de la passe de certification : R26-2 et R26-4 (et R26-1, R26-3) satisfont la règle 1 — l'appel `expect(locator)…` avec son attendu et son reçu est imprimé — ; **aucune signature de délai de test ou d'action** (`P/lecture-main-r26.txt`, rang 31). **Ce que le futur lecteur devra séparer** : DEUX formes d'ouverture de bloc — « Error: Timed out 7000ms waiting for expect(locator)… » (R26-2 ACCEPTE, R26-4) et « Error: <message maison> » suivi du même « Timed out … » (R26-1, R26-3, R26-2 REFUSE) — **et** le délai d'un test ou d'une action, absent ici. L'entrée reste ouverte : le lecteur n'est pas codé.)*
- [ ] **[PRO][MÉTHODE]** **8 lignes non commitées, sans origine écrite, dans `apps/pro/src/venues/edit-venue-page.tsx`, trouvées à l'ouverture du
  rang 31** — `setFormError(t("venue.ui.wizard.step1Invalid"))` + `scrollTo` sur les erreurs, `setNotice(t("venue.ui.form.saved"))` + `scrollTo` sur un
  diff vide sans étape suivante ; commentaire : « étape 7 : « Enregistrer » ne faisait RIEN, sans requête ni message ». `mtime` 02/10/2026 20:21:29,
  3 h 24 après le commit de D322 ; **0** mention dans les trois fichiers d'autorité. ⇒ **BLOQUE : LA PARTIE B DU RANG 31 (la certification)** — une
  certification ne part pas d'un arbre dont la provenance n'est pas certifiable ; **décision due à Ko (D323-1)** : point d'entrée du rang 31, options
  (a) à (d). ⇒ **COÛT** : **(b) ou (c)** — un geste de Ko, **aucun lot** ; **(a)** — **code (compte) sans rang** et **compteur DEUX → TROIS** (aucune
  certification sans exception, D311), donc un rang à arbitrer **avant** la certification ; dans tous les cas, **le défaut que ces lignes corrigent**
  (« Enregistrer » à l'étape 7 : sans requête ni message) **reste un défaut ouvert** tant qu'il n'est pas entré par un rang. ⚠ **Même classe que
  D262 et D232** : le contrôle de fin de lot par **nom de fichier** ne voit pas ces lignes (le fichier figure à la table de D322) ; **il faudrait un
  contrôle par CONTENU** — lot de code ou documentaire, à ordonner par Ko (« le `git diff` ne contient que les fichiers attendus » ne suffit pas).
  ⛔ *(D323, suite, 04/10/2026 : **BLOQUAIT la partie B — LEVÉ** : origine **déclarée par Ko** (« de Ko, écrites le 02/10 pour repeupler la base de dev et corriger un défaut à la création d'une salle »), lignes **mises de côté** (stash `85a7f052…`, pièce versée) ; entrée « Correctif esquissé par Ko pour la création d'une salle, EN STASH » ci-dessous. **Reste ouvert** : le contrôle de fin de lot par **CONTENU** (dernier alinéa).)*
- [x] **[PRO]** ⛔ **FERMÉE LE 05/10/2026 (D325, rang 32, point 14) — REPRISE : les 8 lignes de Ko ont été classées, reproduites par un rouge, puis reprises SAUF UN POINT.** Renvoi : section D325 de `ZWADJ_CONTINUITE.md`, point 14 ; test : `apps/pro/src/venues/edit-venue-save.test.tsx`
  (6 tests) ; **rouge LU sans le correctif** (`docs/preuves/D325/rouge/pro-edit-venue-save.txt`) : 3 échecs, dont U-b par `AssertionError` ; **vert** avec lui ; cible de neutralisation U-1 et U-2 (`neutralisation/neutralize-r32.py`, mordues).
  **L'écart avec les 8 lignes de Ko, DIT** : la branche « diff vide sans étape suivante » posait `setNotice(t("venue.ui.form.saved"))` — **« Modifications enregistrées » alors qu'aucune requête n'est partie** ; elle pose désormais
  `venue.ui.form.nothingToSave` (« Rien à enregistrer : la salle est à jour. »), et un test (U-c) l'exige (« l'écran dit ce que le serveur a écrit, il ne le suppose pas »). **Le STASH `85a7f052…` est SUPPRIMÉ** après vérification que la pièce
  `docs/preuves/D323/arbre-sale/edit-venue-page.diff` en porte le contenu **à l'octet** (914 octets, même empreinte `9e6e03bc…`). Texte d'origine, conservé ci-dessous :
  **[PRO]** **Correctif esquissé par Ko pour la création d'une salle, EN STASH — contenu versé en pièce ; à reprendre avec le défaut « Enregistrer à l'étape 7 » dans le lot des réparations de l'app Pro** — ⛔ **mot pour mot (Ko, 04/10/2026)** : « correctif esquissé par Ko pour la création d'une salle, en stash, contenu versé en pièce ; à reprendre avec le défaut « Enregistrer à l'étape 7 » dans le lot des réparations de l'app Pro ». ⇒ **STASH** `85a7f052e902835c943d78335a0d34ea1af5f39a` (« D323 : 8 lignes de Ko, edit-venue-page.tsx, création de salle, 02/10 ») — **local** ; ⇒ **PIÈCE** `docs/preuves/D323/arbre-sale/` (`edit-venue-page.diff` de 914 octets, `ORIGINE.txt`, `stash.txt`). ⇒ **BLOQUE** : rien d'ouvert ; **à ordonner par Ko** (« le lot des réparations de l'app Pro » n'a pas de rang). ⇒ **COÛT** : **code (compte)** — `apps/pro/src/venues/edit-venue-page.tsx` et son test ; les deux clés de catalogue référencées **existent déjà**, FR et AR ; e2e : à relire pour l'assistant d'édition. ⚠ *Dérivé par la session* : les 8 lignes **changent le comportement du bouton « Enregistrer »** (un message d'erreur quand les champs fautifs vivent sur une autre étape ; la notice « Modifications enregistrées » sur un diff vide à la dernière étape) — **le lot qui les reprend écrit son mode de défaillance et son rouge AVANT** (D231, « reproduire avant de corriger ») ; et il confronte la branche « diff vide » au commentaire de `saveAndGo` (« un diff VIDE n'est plus une anomalie à signaler », écrit pour « Suivant », pas pour le dernier « Enregistrer »). L'origine est une **déclaration** de Ko, pas une mesure.
- [ ] **[DOC]** **Trois constats de la lecture adverse de D322, annotés dans la section D322** : **N1b** (« 66 s chacune » sans pièce pour la passe 1),
  **K7** (l'empreinte `2f11ca72…` est celle des octets CRLF versés ; la version LF n'a pas de pièce), **C7** (les hauteurs à 360 px baissent aussi, de
  148 px). ⇒ **BLOQUE** : rien. ⇒ **COÛT** : aucun (annotés) ; le **K6** est repris dans l'entrée `fetch failed` ci-dessus.


## Reports du 02/10/2026 — rang 30, le calendrier, suite (D322)

Détail : section D322 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302). ⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** :
les **61 entrées** cochées par D321 annotées « niveau `L` » (en-tête des reports de D321 et entrée `[DOC]` des 62) ; les
entrées de D321 « `REQUESTED` », « deux calendriers » et « adresses de pages écrites en dur », annotées ; les deux entrées du `fetch failed` de D265 (`[E2E][P1]` et `[E2E][P0]`), **annotées** de ses deux occurrences et de leur chaîne des causes ; l'entrée B6 (`/salles/:id/calendrier`) et l'entrée `[DOC][P3]` « POURQUOI (b) », annotées.

**Partie A (documentaire)** :
- [ ] **[INFRA]** **L'avertissement de build Next « inferred your workspace root » / `outputFileTracingRoot`** — à chaque `next
  build` : « We detected multiple lockfiles and selected the directory of `C:\Users\benla\package-lock.json` as the root
  directory ». **Cause, lue dans le message** : un `package-lock.json` **hors dépôt**, dans le dossier personnel du poste de Ko,
  daté du 24/03/2026 (`stat`, hors `git`) ; Next prend ce dossier pour racine de l'espace de travail. **Ancienneté relevée par
  `git`** : présent dans **14 journaux de build Next versés sur 14** (`docs/preuves/D291` → `D321`) ; le plus ancien est celui de
  D291, commit `0fd62fb` du **13/09/2026** — et `docs/preuves/` n'existe que depuis `f8b578d` (13/09/2026) : **aucune pièce
  antérieure ne peut dire s'il précède**, l'ancienneté réelle peut être plus grande. Jamais mentionné par une section avant
  ce lot (contrôle G14 de la lecture adverse de D321). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : soit retirer le lockfile **hors
  dépôt** (aucun fichier du dépôt, aucune porte touchée — geste sur le poste) ; soit poser `outputFileTracingRoot` dans
  `apps/client/next.config.ts` (**code, compte** ; client seul ; `pnpm build` à relire) ; ⚠ **ne mord que sur ce poste** tant
  que le build de production se fait ailleurs — mais une racine fausse change ce que Next **trace** pour un déploiement
  `standalone`, s'il est un jour choisi.
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO**, mot pour mot : « `outputFileTracingRoot` : je vérifie et retire moi-même, hors dépôt, le `package-lock.json` égaré de mon dossier personnel. La racine sera fixée explicitement dans `next.config`, avec la piste du déploiement. » Entrée « `outputFileTracingRoot` », « Reports du 04/10/2026 » : **les deux** options de cette entrée sont retenues, chacune à sa place.)*

**Partie B (code) — ce que le lot a VU sans le corriger** (un défaut croisé se rapporte, il ne se corrige pas en passant) :
- [x] **[CLIENT]** **Le jour déjà demandé (`REQUESTED`) — DÉCISION PRODUIT DUE À KO** (point 2 du rang 30, arrêté sur consigne) :
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-4** (`docs/preuves/front-client/FC-4/`, clôture `e537bb1`) : la décision de Ko du 04/10/2026 (« sélectionnable, avec un avis ») est codée ; « DUE À KO » est périmé. Voir l'entrée « Le jour déjà demandé … devient SÉLECTIONNABLE ». Annoté à l'intégration, pas réécrit.)*
  mesures et citations dans l'entrée de D321 « Un créneau `REQUESTED` n'est pas choisissable », annotée. ⇒ **BLOQUE** : rien
  d'ouvert. ⇒ **COÛT** (si Ko l'ouvre) : code (compte) — le prédicat du jour choisissable (`apps/client/src/lib/booking-calendar.ts`)
  et celui du créneau (`booking-request-panel.tsx`), un texte au catalogue FR et AR (parité), leurs tests ; e2e : `r25`/`r26`
  à relire ; ⚠ `booking-request-panel.tsx` porte `setChosen` (borne de D316) : la ligne ne bouge pas, mais le relecteur classe
  le changement avant tout code (D304 : en cas de doute, demander).
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO**, mot pour mot : « Le jour déjà demandé (`REQUESTED`) devient sélectionnable, avec un avis indiquant que d'autres demandes sont en attente. Motif : l'API accepte plusieurs demandes sur une même date, et le pro voit le conflit. Bloquer la date sur une simple demande fait perdre des demandes. Se fait au prochain lot client. » Entrée « Le jour déjà demandé (`REQUESTED`) devient SÉLECTIONNABLE, avec un avis », « Reports du 04/10/2026 », ci-dessus : **elle** porte ce que la décision bloque et coûte. Cette entrée-ci n'est plus « décision due à Ko » : elle garde les **mesures**.)*
- [x] **[CLIENT][PRO]** **Le week-end est défini DEUX fois** — `WEEK_START_DAY` et `WEEKEND_DAYS` dans
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-5** (`docs/preuves/front-client/FC-5/`, clôture `b595bde`) : `WEEK_START_DAY` et `WEEKEND_DAYS` vivent dans `@zwadj/types` ; les calendriers du client et du pro les importent. Annoté à l'intégration, pas réécrit.)*
  `apps/client/src/lib/calendar.ts` ET dans `apps/pro/src/venues/pro-calendar.ts`, chacun avec sa spec (`calendar.spec.ts`,
  `pro-calendar.spec.ts`). Les deux codent D56 et disent la même chose aujourd'hui ; « un seul endroit par formule »
  (`AGENTS.md`) — le jour où l'une bouge, l'autre non, et aucun test ne rougit. Relevé au point 3 du rang 30, **non
  corrigé** (hors de la demande). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code (compte) ; la constante monte dans
  `@zwadj/types` (comme le fuseau, D48), les deux applications l'importent, les deux specs s'y confrontent ; e2e : non.
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO**, mot pour mot : « Le week-end : une seule définition, partagée par le client et le pro. Se fait avec un lot « source unique » : adresses de pages, deux calendriers, week-end. » Entrée « Le week-end : UNE SEULE définition », « Reports du 04/10/2026 ». Ce n'est plus « à ordonner par Ko » pour le **choix** ; le **lot** « source unique » reste à ordonner.)*
- [x] **[I18N][CLIENT]** **En arabe, les noms de mois sont ceux de l'arabe GÉNÉRAL, pas de l'Algérie** — la page déclare
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-6** (`b595bde` → `06261c3`) : les dates et les noms de mois en arabe passent par `ar-DZ` (une seule règle) ; ⚠ les MONTANTS d'un devis restent en français (entrée « FC-6 N'EST TENU QU'EN PARTIE »). Annoté à l'intégration, pas réécrit.)*
  `lang="ar"`, et `Intl` rend pour `ar` « يناير · فبراير · مارس · أبريل · مايو · يونيو · يوليو · أغسطس… », pour `ar-DZ`
  « جانفي · فيفري · مارس · أفريل · ماي · جوان · جويلية · أوت… » (mesuré, Node 22.14, ICU 76.1 ; le navigateur suit la même
  donnée CLDR). La consigne du rang 30 — « dans la langue de la page » — est **tenue** ; quelle langue la page DOIT
  déclarer (`ar` ou `ar-DZ`) est une **décision produit**, qui touche aussi les nombres et les dates de toute l'application
  arabe, pas le seul calendrier. ⇒ **À ordonner par Ko.** ⇒ **COÛT** : décision d'abord ; puis code (compte) — la locale
  passée à `Intl` (et peut-être à next-intl), les deux applications ; relecture arabe ; e2e AR à relire.
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO**, mot pour mot : « Les dates et les nombres en arabe se formatent en `ar-DZ`. Le catalogue et les routes restent `ar`. Le lot qui le fera relèvera d'abord, dans le navigateur, ce que `ar` et `ar-DZ` affichent pour un mois, une date et un prix. Avant le lancement ; à ordonner par moi. » Entrée « Les dates et les nombres en arabe se formatent en `ar-DZ` », « Reports du 04/10/2026 ». La « décision produit » de cette entrée est **tranchée** ; reste le lot, **avant le lancement**.)*
- [ ] **[TEST][MÉTHODE]** **Une assertion Playwright qui EXPIRE compte-t-elle comme une morsure sur le chemin de
  l'argent ?** — R26-4 (D321) « mord » par « `Timed out 7000ms waiting for expect(locator).toHaveCount` » : le lecteur de
  `neutralize-r26.py` la range parmi les assertions **par construction** (bras `_EXPECT` de sa calibration), et c'est la
  sémantique de Playwright (l'assertion réessaie jusqu'à son délai). Mais la règle R1 « **un délai dépassé n'est jamais une
  morsure** » (D305) a été écrite sur vitest, et son extension aux assertions à réessai de Playwright n'est écrite **nulle
  part**. Sans conséquence aujourd'hui (R26-4 n'est pas classée au chemin de l'argent) ; relevé par la lecture adverse de
  D321 (constat N5). ⇒ **BLOQUE** : la reprise de R1, pour ses harnais e2e (`r25`, `r26`) ; **question au relecteur**. ⇒
  **COÛT** : décision d'abord ; puis documentaire, ou code d'instrument (le lecteur de `r26` et de `r25`) qui compte.
  ⛔ *(D323, 04/10/2026 — **question RÉPONDUE par le relecteur (chat), déléguée par Ko** : une assertion web-first qui expire après ses réessais EST une morsure si l'échec lu montre l'appel `expect` avec l'attendu et le reçu ; le délai d'un test ou d'une action N'EST PAS une morsure. Bloc D323 de la méthode renforcée ; `AGENTS.md`, point E3. **Ce que la reprise de R1 bloque** reste vrai pour les harnais e2e : les signatures se relèvent et se calibrent à deux bras **avant** d'être codées — entrée « Relever et calibrer les signatures Playwright », « Reports du 04/10/2026 ».)*
- [ ] **[E2E]** **La vérification navigateur du lien « Calendrier de la salle » est une PIÈCE, pas une spec de la suite** —
      ⛔ *(D343, 07/11/2026 : la cause de D265 est **nommée et réparée** ; « son retour dans la suite attend la cause de D265 » est **périmé** — le retour de la spec est un déplacement de fichier que Ko ordonne (entrée « LES SPECS SORTIES DE LA SUITE À CAUSE DE D265 PEUVENT REVENIR »). Le test unitaire qui garde le lien reste. Annoté, pas réécrit.)*
      ⛔ *(D344, 08/11/2026 : **REVENUE DANS LA SUITE** — `e2e/specs/r30-lien-calendrier-pro.e2e.ts`, copie identique à l'octet de l'archive ; verte au départ, deux passes complètes vertes, mord (K-1). « Son retour dans la suite attend la cause de D265 » et « ne se rejoue que copiée dans `e2e/specs/` » / « aucune configuration de rejeu » sont **PÉRIMÉS** : la spec est dans la suite, jouée par sa configuration. Annoté, pas réécrit.)*
  `docs/preuves/D322/navigateur/r30-lien-calendrier-pro.e2e.ts` a donné son rouge et son vert jouée seule ; dans la suite
  complète elle est tombée **deux fois sur deux** dans sa mise en place (`ECONNRESET` sur `POST /auth/register` — le `fetch
  failed` de D265, annoté ci-dessus). Sortie de `e2e/specs/` pour ne pas rendre la suite rouge avant la certification. ⇒
  **BLOQUE** : rien d'ouvert ; **son retour dans la suite attend la cause de D265** (ou l'arbitrage de Ko sur une nouvelle
  tentative). ⇒ **COÛT** : un fichier de test e2e (compte) ; e2e : la suite complète, deux workers.
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO**, mot pour mot : « `fetch failed` / `ECONNRESET` (D265) : aucune nouvelle tentative automatique. La spec du lien reste hors de la suite, versée en pièce ; le test unitaire garde le lien. L'enquête sur D265 sera un lot à part, avant le lancement. Elle bloque le retour de la spec dans la suite. » L'« arbitrage de Ko sur une nouvelle tentative » de cette entrée est **rendu : non**.)*

## Reports du 01/10/2026 — rang 29, la page de réservation du client (D321)

Détail : section D321 et cadrage du rang 28, § 6, de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302). ⚠ **Ce que ce lot a écrit
AILLEURS dans ce fichier** : **61 entrées cochées** avec renvoi ⛔ *(D322 : preuve de niveau `L` de D315 — la PRÉSENCE d'ancres dans le code, **aucun comportement exercé** ; contrôle E4, `docs/preuves/D322/lecture-adverse/`.)* et **1 annotée sans être cochée** (B:650, « ± » et bornes
absents) — les 62 « RÉALISÉ » de D315 re-confrontées au code à `b5bd382` (`docs/preuves/D321/entrees/`) ; l'en-tête « No
`apps/admin` » et la décision de la PHASE 12 (**tiennent**, D-1) ; D23 (« Pro auth + role-gated routing », D-1) ; la MFA
admin (D-7) ; « Integrate transactional email provider » (le lot de l'e-mail réel, D-5).
⛔ **TOUT CE QUE LES ARBITRAGES DE KO REPOUSSENT DEVIENT UNE ENTRÉE OUVERTE** (Ko) — les quatre premières ci-dessous.
⚠ **L'homonymie « D4 »**, que Ko demande de signaler « si ce n'est pas déjà fait » : **déjà faite** par D320 — entrée
`[DOC]` « « D4 » désigne deux décisions différentes », section des reports de D320, juste en dessous ; **non dupliquée**.

- [ ] **[SEC]** **Second facteur (MFA) pour les comptes ADMIN — REPOUSSÉ, PAS ANNULÉ** (arbitrage de Ko D-7 : « avant le
  lancement, hors v1 »). ⇒ ⛔ **BLOQUE : TOUT DÉPLOIEMENT** (Ko : « Elle BLOQUE tout déploiement. »). Entrée historique :
  « MFA/2FA for admin & super-admin accounts » (PHASE 23, annotée). ⇒ **COÛT** : code (compte) ; **dépendance** neuve (TOTP
  ou WebAuthn) ; **migration** (secret ou clé par compte) ; **contrat d'API** de connexion modifié ; e2e exigée (auth),
  horloge figée ; procédure de récupération à écrire. Options : cadrage du rang 28, § 2.e. ⛔ *(D371, 06/12/2026 : **CADRÉE** — `docs/preuves/D371/cadrage.md` (rang 73) : cinq lots MFA-1 à MFA-5, cinq questions à Ko Q1 à Q5, vingt modes de défaillance ; **rien n'est codé, elle BLOQUE toujours tout déploiement**. La dépendance que cette entrée annonçait est **évitée** si Ko répond Q1 (a) : un TOTP se calcule avec `node:crypto` seul (mesuré, M72). Annoté, pas réécrit.)* ⛔ *(D372, 07/12/2026 : **MFA-1 est CODÉ** (rang 74, Q1 (a) : aucune dépendance) — le moteur et la base, **pas l'imposition** : aucune route ne lit ces tables ; la production exige le drapeau et le drapeau est refusé tant que MFA-2 n'existe pas — **aucune production ne démarre**. **La MFA BLOQUE toujours tout déploiement.** Annoté, pas réécrit.)* ⛔ *(D374, 07/12/2026 : **MFA-2 EST CODÉ** (rang 76, la connexion à deux temps côté serveur, drapeau fermé) ; « aucune route ne lit ces tables » est **PÉRIMÉ** (le login et `POST /auth/mfa/verify` les lisent drapeau levé) ; « refusé tant que MFA-2 n'existe pas » se lit désormais « … tant que **MFA-4** n'existe pas » (R-1 du rang 76) ; restent **MFA-3, MFA-4 et MFA-5** ; **la MFA BLOQUE toujours tout déploiement** ; cette entrée reste OUVERTE. Annoté, pas réécrit.)* ⛔ *(D375, 08/12/2026 : **MFA-3 est FAIT** (rang 77) ; restent **MFA-4 et MFA-5** ; cette entrée reste OUVERTE. Annoté, pas réécrit.)* ⛔ *(D376, 09/12/2026 : **MFA-4 est FAIT** (rang 78) ; « refusé tant que MFA-4 n'existe pas » est **PÉRIMÉ** — `ADMIN_MFA_ENFORCED=true` est admis hors production, la production reste refusée par `ADMIN_MFA_STEPUP_AVAILABLE` tant que MFA-5 n'existe pas ; reste **MFA-5** ; cette entrée reste OUVERTE. Annoté, pas réécrit.)*
- [x] **[SEC]** **Relire rôle et statut EN BASE sur les routes ADMIN (e3-c) — REPOUSSÉ, PAS ANNULÉ** (arbitrage de Ko D-9 :
  « avant le lancement, avec la MFA »). Aujourd'hui (e3-a, arbitré pour la v1) : un ADMIN rétrogradé ou suspendu garde ses
  droits jusqu'à l'expiration de son jeton d'accès, ≤ `JWT_ACCESS_TTL` (`15m` par défaut) — écrit dans `AGENTS.md`,
  invariants, bloc « ADMINISTRATION ». ⇒ ⛔ **BLOQUE : TOUT DÉPLOIEMENT** (Ko : « Il BLOQUE tout déploiement. »). ⇒
  **COÛT** : code d'auth (compte) — une lecture de plus par appel ADMIN ; s'écarte de D4 (claims du jeton) pour ces routes ;
  ni contrat ni migration ; e2e exigée (auth). ⛔ *(D370, 06/12/2026 : **FAIT — rang 72** : la relecture en base sur les routes ADMIN, rôle et statut, une lecture par appel ADMIN, sans migration ni contrat ; **mesuré** (le défaut d'avant : jamais 403 sur les huit routes), gardé (`neutralize-r72.py` 19 sur 19). Ce qui reste, écrit dans « Reports du 06/12/2026 — rang 72 » : la fenêtre « rétrogradé pendant une action », les jetons CLIENT et PRO. **La MFA (D-7), l'entrée juste au-dessus, BLOQUE toujours tout déploiement.** Annoté, pas réécrit.)*
- [ ] **[ADMIN]** **L'e-mail au pro quand sa salle est rejetée (D-5, p1) — REPOUSSÉ** (Ko : « L'e-mail (p1) est REPOUSSÉ au
  lot de l'e-mail réel. »). ⇒ **BLOQUE** : rien ; **se fait AVEC le lot de l'e-mail réel** — « Integrate transactional email
  provider » (8.1, annotée). Ce qui vient avant, en v1 : le pro lit le refus et son motif à l'étape « Publication » (p2,
  ADM-1/ADM-2). ⇒ **COÛT** : code (compte) ; textes FR **et** AR dans `packages/i18n` (sous la porte de parité — l'exemption
  de D-2 ne couvre pas ce que lit le pro) ; envoi **après commit** (patron de la décision de suppression) ; e2e : non.
- [ ] **[ADMIN]** **L'écran du journal des actions admin (D-8) — REPOUSSÉ** (Ko : « L'écran du journal est REPOUSSÉ. »). Le
  journal lui-même (`audit_logs`, écrit dans la transaction de publier, rejeter, approuver ou rejeter une suppression) est
  dans ADM-1. ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code (compte) ; une route ADMIN de lecture (**contrat neuf**) ; un écran
  sous `/admin` (textes français hors `packages/i18n`, D-2) ; ni migration ; e2e à décider.

**Partie B (code) — ce que le lot a VU sans le corriger** (un défaut croisé se rapporte, il ne se corrige pas en passant) :
- [ ] **[I18N]** **Trois clés arabes neuves, NON RELUES par un humain** : `venueDetail.booking.dayFree` (« {date}، متاح »),
  `dayFull` (« {date}، غير متاح »), `chosen` (« اختيارك: {date} · {slot} ») — les deux premières reprennent les mots de
  `venueDetail.calendar.status.AVAILABLE` / `BLOCKED`. Rejoignent les clés arabes non relues déjà inscrites. ⇒ **BLOQUE** :
  rien d'ouvert ; à faire **avant la production**. ⇒ **COÛT** : documentaire hors dépôt (relecture) puis une ligne par clé ;
  e2e : non.
- [ ] **[CLIENT]** **En arabe, le panneau de demande affiche les noms de créneaux, de prestations, de paliers et d'unités EN
  FRANÇAIS** — `slotNames` lit `nameFr` (`booking-request-panel.tsx`), et les prestations `nameFr`, `labelFr`, `unitNameFr` ;
  le DTO porte pourtant `nameAr`, `labelAr`, `unitNameAr`. **Relevé dans le code**, pas sur une capture (les captures AR de
  D321 sont anonymes : aucun créneau n'y est ouvert) ; **non corrigé** : hors de la demande de Ko (calendrier, libellés, adresse, gardes) — un changement de comportement non
  demandé s'arrête et se demande (`CLAUDE.md`). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code (compte) ; client seul ; aucun
  contrat ; e2e AR à étendre ; ⚠ les libellés de prestation touchent l'**instruction de paiement** (branche 6) — classement
  par le relecteur avant tout code.
- [ ] **[CLIENT]** **La fiche salle porte DEUX calendriers** — celui de disponibilité et de prix (B5, `availability-calendar.tsx`,
  18 mois, un appel par mois) et celui du panneau de demande (rang 29, la fenêtre de six mois déjà chargée). Même grille,
  mêmes classes, deux sources. ⇒ **À ordonner par Ko** (fusion, retrait de l'un, ou statu quo). ⛔ *(D322 : toujours vrai à `5a362d7` ; **non traité au rang 30**, consigne de Ko : « Ne les traite pas dans ce lot ». Le rang 30 a ajouté une GARDE sur la vue du panneau (noms, week-end) ; celle de B5 partage la grille (`lib/calendar.ts`) et la garde de source des noms la lit aussi.)* ⇒ **COÛT** : code (compte) ;
  client seul ; e2e : la fiche ; ⚠ le calendrier B5 affiche des prix (formatés, reçus du serveur — hors du chemin de l'argent
  par le principe de direction, D307).
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO** : le lot « source unique » — « adresses de pages, deux calendriers, week-end ». Entrée « Le week-end : UNE SEULE définition », « Reports du 04/10/2026 » : même lot.)*
- [x] **[CLIENT]** **Un créneau `REQUESTED` n'est pas choisissable dans le panneau**, alors que le serveur accepte qu'une
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-4** (`e537bb1`) : le jour et le créneau déjà demandés se choisissent, avec un avis ; « Non tranché ici — à ordonner par Ko » est tranché (Ko, 04/10/2026) et codé. Annoté à l'intégration, pas réécrit.)*
  demande en chevauche une autre en attente (décision produit, `AGENTS.md`) — comportement d'AVANT ce lot (`free = status ===
  "AVAILABLE"`), conservé tel quel par la borne de D316. Écart ou choix ? **Non tranché ici.** ⇒ **À ordonner par Ko.** ⇒
  **COÛT** : décision d'abord ; puis code (compte), une ligne et ses tests ; ⚠ transport de la date vers le prix : classement
  par le relecteur.
  ⛔ *(D322, 02/10/2026 — **point 2 du rang 30 : MESURÉ, puis ARRÊTÉ ET RAPPORTÉ**, consigne de Ko, mot pour mot : « Si rien ne tranche : arrête ce point et rapporte-le-moi. C'est une décision produit. » (a) **L'ancien panneau ne le permettait pas** : à `b5bd382`, `const free = slot.status === "AVAILABLE"` désactivait le créneau `REQUESTED` (affiché « pris »), et c'est sa ligne d'origine (`909702a`, création du fichier) ⇒ **pas une régression** ; (b) **l'API l'accepte** : test d'intégration « DEUX demandes concurrentes sur la même date coexistent en PENDING » (201 puis 201), rejoué vert par `test:int` de D322 ; (c) **les décisions écrites règlent le MODÈLE et l'affichage, pas ce que le PANNEAU offre** — `AGENTS.md` : « Chevauchement de créneaux entre demandes "pending" est autorisé (la salle tranche manuellement laquelle accepter) » ; B3 : « `REQUESTED` ne verrouille rien mais **on le dit** » ; D101 de `booking.ts` (une demande en attente « ne grise RIEN dans la liste publique ») ⇒ **rien ne tranche**. **Aucun code.** ⇒ **BLOQUE** : rien d'ouvert ; **décision produit due à Ko** (rendre le créneau choisissable avec un avis « d'autres demandes sont en attente », ou le garder fermé — par écrit). Mesures : `docs/preuves/D322/mesures/`.)*
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO**, mot pour mot : « Le jour déjà demandé (`REQUESTED`) devient sélectionnable, avec un avis indiquant que d'autres demandes sont en attente. Motif : l'API accepte plusieurs demandes sur une même date, et le pro voit le conflit. Bloquer la date sur une simple demande fait perdre des demandes. Se fait au prochain lot client. » Entrée « Le jour déjà demandé (`REQUESTED`) devient SÉLECTIONNABLE, avec un avis », « Reports du 04/10/2026 », ci-dessus : **elle** porte ce que la décision bloque et coûte. Cette entrée-ci n'est plus « décision due à Ko » : elle garde les **mesures**.)*
- [x] **[CLIENT][PRO]** **Les autres adresses de pages écrites en dur** — relevé en lecture seule, consigne de Ko : client
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-5** (`docs/preuves/front-client/FC-5/`, clôture `b595bde`) : source unique des adresses de pages (voir `FC-5/rapport.md` pour ce qui est traité et ce qui reste). Annoté à l'intégration, pas réécrit.)*
  **38** occurrences de **13** adresses (dont la constante de connexion), pro **40** de **15** (dont la constante, et `/auth/me`
  qui est une route d'API — faux positif lu au contexte). Détail : `docs/preuves/D321/adresses/releve.txt`. Les plus
  fréquentes : `/salles` (12 côté client, 9 côté pro), `/calendrier`, `/salles/nouvelle` (4 chacune côté pro). ⇒ **À ordonner
  par Ko.**
  ⛔ *(D322, 02/10/2026 — **UN EXEMPLE MESURÉ DE CE QUE COÛTE UNE ADRESSE ÉCRITE EN DUR**, consigne de Ko : le lien « Calendrier de la salle » de l'assistant pro (`apps/pro/src/venues/edit-venue-page.tsx:422` à `5a362d7`, gabarit `` `/salles/${state.venue.id}/calendrier` ``) visait une route **supprimée par UIP-A (D130)** ; `<Route path="*">` le redirigeait vers `/`, **sans 404** — rouge lu dans Chromium : « Expected …/calendrier · Received …/ ». ⚠ **Il figurait DANS ce relevé**, compté parmi « 4 × /calendrier » avec la vraie route (`docs/preuves/D321/adresses/releve.txt`) : un relevé par TEXTE ne dit pas si l'adresse est une route déclarée. **Réparé au rang 30** (point 4) ; le patron de sa garde — la table de routes RÉELLE rend la page À l'adresse du lien, sans la quitter (`apps/pro/src/venues/calendar-link.test.tsx`) — vaut pour les autres adresses. L'entrée reste **à ordonner par Ko**.)* ⇒ **COÛT** : code (compte) ; les deux applications ; patron prêt (`LOGIN_PATH` et sa garde).
  ⛔ *(D323, 04/10/2026 — **ARBITRÉ PAR KO** : le lot « source unique » — « adresses de pages, deux calendriers, week-end ». Entrée « Le week-end : UNE SEULE définition », « Reports du 04/10/2026 » : même lot.)*
- [ ] **[TEST]** **Des tests écrivent encore l'adresse de connexion en dur** — hors de la portée de LA garde, qui ne lit que
  les sources (écrit dans son en-tête) : `apps/client/src/components/auth/google-signin.test.tsx` (attendu
  `"http://localhost:5173/auth/connexion"`), `login-form.test.tsx` (`usePathname`), `apps/pro/src/App.test.tsx` (quatre
  `renderAt("/auth/connexion")`), `e2e/specs/r25-lien-connexion.e2e.ts` (l'URL attendue). Un attendu écrit de mémoire (D209,
  n° 6). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code de test (compte) ; e2e : une spec.
- [x] **[CLIENT]** **À 360 px, la fiche salle FRANÇAISE déborde de 4 px — par l'en-tête du site** : `.header-auth`
      ⛔ *(D342, 07/11/2026 : **TRAITÉE par FC-2** (`docs/preuves/front-client/FC-2/`, clôture `7113356`) : la barre de l'en-tête passe à la ligne (propriétés logiques) ; mesuré dans un navigateur à 360 px, en FR et en AR : 0 débordement. L'en-tête fait une ligne de plus : c'est voulu, à regarder (geste de Ko n° 1). Annoté à l'intégration, pas réécrit.)*
  (« العربية · Connexion · Inscription ») va de 20 à 364 px ; l'arabe ne déborde pas ; **le panneau de demande : 0 élément**.
  MESURÉ (`docs/preuves/D321/captures/debordement.txt`). Préexistant : **inférence** — ce lot n'a changé dans l'en-tête que
  l'attribut `href` d'un lien. ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code client (compte) ; CSS de l'en-tête ; e2e : à
  360 px ; chemin de l'argent : non.
- [ ] **[DOC]** **Trois entrées du backlog portent un constat FAUX, relevé par D315 et resté** : B:571 (à `ffd32e9`)
  « pg-boss already installed » — absent de tous les `package.json` ; B:781 « aucune méthode pour les visites » —
  `visit-bookings-client` existe ; « DÉFAUT B » (B:1325, résolu par D254). Elles n'étaient pas dans la consigne du rang 29
  (« les 62 réalisées et ouvertes ») : non touchées. ⇒ **À ordonner par Ko.** ⇒ **COÛT** : documentaire (ne compte pas) ;
  `ZWADJ_BACKLOG.md` seul ; re-confronter à `HEAD` avant d'écrire (le patron : `docs/preuves/D321/entrees/`).

## Reports du 01/10/2026 — rang 28, le cadrage de la page d'administration (D320)

Détail : section D320 et « ⛔ CADRAGE DU RANG 28 » de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302). ⚠ **Ce que ce lot a écrit
AILLEURS dans ce fichier** : « No `apps/admin` » (en-tête) et la décision de la PHASE 12, **annotés** (passe D277 — D318 ne
l'avait pas faite) ; les entrées de la PHASE 12 (rejet, procédure DBeaver), `AuditLog` (3.7) et la MFA admin (23.6),
**annotées** d'un renvoi au cadrage ; les **quatre points du chemin de l'argent** de D318 (F7, `QuotesSection`, expiration
des demandes, B4), **annotés** d'un renvoi ; le report `[TEST]` « côté CLIENT » de D317, **annoté** (le relecteur a répondu,
D318) ; l'entrée `[DOC][P3]` « POURQUOI (b) » (annotée : elle suit désormais « RANG 29 »).
⚠ **Les onze décisions du cadrage ne sont PAS des entrées de ce fichier** : elles attendent Ko dans l'ordre des rangs
(« DÉCISIONS DUES À KO, SANS RANG (D320) ») — une décision n'est pas un travail à venir.

- [ ] **[DOC]** **« D4 » désigne deux décisions différentes** — au registre de `ZWADJ_CONTINUITE.md`, « D4 | F | Passes UI
  (D1 → D4) » ; dans le code de l'auth (`auth.types.ts:4`, « Claims du JWT d'accès (D4) ») et dans les arbitrages de Ko
  (« D4 : rôle valide jusqu'à l'expiration du jeton »), les claims du jeton de la tranche Auth. Une reprise qui cherche « D4 »
  au registre lit une décision d'interface. ⇒ **À ordonner par Ko.** ⇒ **COÛT** : documentaire (ne compte pas) — le registre
  ou une note de correspondance ; aucun code ; e2e : non ; migration : non.
- [ ] **[INFRA]** **Le protocole de certification de D319 rejoue `r25` AVEC `--e2e` sans relever les ports** —
  `docs/preuves/D319/outils/passe.py`, étape 6 : `sonde` et `pg_isready` seulement, alors que l'étape 6b relève les ports
  3100/3101/5273 et `node` avant `r26`. Tenu de fait à `r27a-20261001-0155` (sonde « node 0 », pré-vol e2e de `r25` passé),
  **pas vérifié**. ⇒ **BLOQUE** : rien d'ouvert ; à reprendre par le **protocole de la prochaine certification** qui joue un
  harnais à drapeaux combinés. ⇒ **COÛT** : documentaire (outil sous `docs/preuves/`, exemption de D292) ; e2e : non.

## Reports du 27/09/2026 — rang 26, le parcours de réservation joué de bout en bout (D317)

Détail : section D317 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**. ⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : l'entrée `[TEST]` des recompilations de
D316, **cochée avec son motif** ; l'entrée `[CLIENT]` des 182 boutons, **annotée** (décision 1 du relecteur) ; l'entrée
`[E2E][P0]` `fetch failed` de D265, **annotée** (sa seconde piste, mesurée) ; l'entrée `[DOC][P3]` « POURQUOI (b) »
(annotée : elle suit désormais « RANG 27 »).

- [x] ✅ *(D321, 01/10/2026 : **FAIT au rang 29, ordonné par Ko**, permis par la décision du relecteur de D318 — cibles
  **R26-3** (le libellé de statut que lit le client, dont « Acceptée — acompte à régler », branche 6 : MESURE, pas changement)
  et **R26-4** (sa liste) dans `neutralisation/neutralize-r26.py` : **4 gardes mordues sur 4, toutes lues** — R26-3 rougit sur
  « le client ne voit pas l'acceptation » et « le client ne voit pas le refus » ; arbre restauré, vérifié au départ et à
  l'arrivée. Pièces : `docs/preuves/D321/neutralisation/r26/`. ⚠ La sortie de « Demandes » après acceptation (branche 2,
  partage « Demandes » / « Réservations ») n'est **toujours pas** neutralisée : non ordonné.)*
  **[TEST]** **Côté CLIENT, les gardes du parcours ne sont prouvées que par leurs DEUX BRAS dans la spec, pas par une
  neutralisation** — `e2e/specs/r26-parcours-reservation.e2e.ts` exige le libellé du résultat ABSENT pendant l'attente, puis
  PRÉSENT après la réponse du pro, par le même localisateur. La mutation qui ferait rougir ces assertions toucherait la section
  « Mes réservations », qui présente les montants et « Acceptée — acompte à régler » (**une instruction de paiement, branche
  6**) ; de même, la sortie de la demande hors de « Demandes » après acceptation n'est prouvée que par ses deux bras : le
  partage « Demandes » / « Réservations » décide d'où une réservation s'annule (**branche 2**). Le harnais du lot n'y touche
  pas : la décision 2 permet un TEST, elle ne dit rien d'une neutralisation (bloc D317). ⇒ **À ordonner par Ko**, après
  réponse du **relecteur** : une mutation temporaire et restaurée d'un code du chemin de l'argent est-elle permise pendant la
  pause ? ⇒ **COÛT** : harnais (compte) ; `neutralisation/neutralize-r26.py` ; e2e exigée ; chemin de l'argent : **oui**
  (les cibles) ; migration : non.
  ⛔ *(D320, 01/10/2026 : **le relecteur a répondu le 01/10/2026 (D318)** — « une NEUTRALISATION qui mute un comportement du
  chemin de l'argent le temps d'une mesure, puis le restaure (restauration prouvée), est une mesure, pas un changement :
  elle est permise » (`AGENTS.md`, point E3). Reste **à ordonner par Ko**. D318 n'avait pas annoté cette entrée — passe
  D277 de D320, sens « ce qui devient permis ».)*
- [ ] **[TEST]** **Les harnais écrivent leurs journaux par cible au MÊME chemin à chaque passe : un tri ou un rejeu écrase
  ceux de la passe comptée** — MESURÉ : chez D316, le tri `lancer-campagnes.py` (7 cibles, 03:26:42 → 03:27:23) a écrasé
  `.neutralisation-journaux/r25/R25-1.log` à `R25-7.log` de la passe officielle, et ce sont ses journaux qui ont été versés
  sous `passe-officielle/` (rectification posée à côté des pièces, D317) ; chez D317, le rejeu de `neutralize-r25.py --e2e`
  aurait écrasé ceux de D316 — copiés deux minutes après son lancement, avant la première cible (11 sur 11, empreintes
  vérifiées). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code d'instruments (compte) — un dossier par passe dans les harnais, ou
  dans `lancer-campagnes.py` ; les harnais du chemin de l'argent en font partie (branche 4) : pause ; e2e : non ; migration :
  non.
- [x] ✅ *(D321, 01/10/2026 : **FAIT au rang 29, ordonné par Ko** — `apps/api/src/common/e2e-api-sans-surveillance.spec.ts`
  lit la configuration par l'AST et RÉSOUT le script que `pnpm` lancera (`run dev` ⇒ `nest start --watch`) ; jouée à chaque
  `pnpm test` ; calibrée sur la configuration d'avant D317 ; neutralisée par R29-15, rouge lu.)*
  **[TEST]** **Aucune garde ne tient l'API de l'e2e hors surveillance** — le correctif de l'étape 1 est une ligne de
  `e2e/playwright.config.ts` (`nest start` au lieu de `run dev`) ; si `--watch` y revient, **rien ne rougit** avant la
  prochaine écriture concurrente. La mesure qui l'a prouvé est versée et rejouable (`docs/preuves/D317/etape1/`, rouge 21 + 23
  sondes en échec, vert 0), elle n'est pas une porte. ⇒ **À ordonner par Ko.** ⇒ **COÛT** : e2e (compte) — le paquet `e2e`
  n'a pas de tests unitaires ; une garde de source sur la configuration, ou la mesure promue en spec ; chemin de l'argent :
  non ; migration : non.

## Reports du 26/09/2026 — rang 25, les trois défauts de D315 réparés (D316)

Détail : section D316 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**. ⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : les trois entrées de D315 qu'il répare,
**cochées avec leur motif** (reports de D315, ci-dessous) ; l'entrée `[DOC][P3]` « POURQUOI (b) » (annotée : elle suit
désormais « RANG 26 »).

- [x] ✅ *(D321, 01/10/2026 : **FAIT au rang 29, ordonné par Ko** — les neuf, les deux vers la SPA pro
  (`${PRO_URL}${LOGIN_PATH}`) et la métadonnée canonique de la page passent par `LOGIN_PATH` ; le Pro reçoit SA constante
  (`apps/pro/src/routes.ts`, huit liens et la route) ; **une garde** (`apps/client/src/lib/login-path-guard.test.ts`, AST des
  sources des deux applications) rougit si l'adresse réapparaît ailleurs — rouge lu sur l'arbre d'avant (21 adresses),
  neutralisée par R29-12 à R29-14.)*
  **[CLIENT]** **Neuf liens écrivent encore `href="/auth/connexion"` en littéral** — relevé le 26/09/2026 dans
  `apps/client/src` (hors tests ; `grep -c` par fichier) : `account-settings-view.tsx`, `auth-ui.tsx`, `recovery-forms.tsx`
  (×3), `register-form.tsx`, `verify-email-view.tsx`, `site-chrome.tsx`, `visit-booking-panel.tsx` — plus deux liens vers la
  SPA pro (`${PRO_URL}/auth/connexion`, autre application). **Tous justes aujourd'hui.** ⚠ Ce décompte a d'abord été écrit
  « dix », de tête ; le recompte l'a démenti (section D316, fautes). Le rang 25 a créé `LOGIN_PATH`
  (`apps/client/src/lib/routes.ts`), gardé contre le fichier de la page, pour le seul lien fautif — un lot à la fois. Les
  converger ôterait la classe du défaut 2 (un chemin écrit en dur que rien ne vérifie). ⇒ **À ordonner par Ko.** ⇒ **COÛT** :
  code client (compte) ; huit fichiers et leurs tests ; e2e : non exigée (les liens sont justes) ; chemin de l'argent : non ;
  migration : non.
- [ ] **[I18N]** **Une clé arabe neuve, non relue par un humain : `venueDetail.booking.loadFailed`** (« تعذّر تحميل تواريخ
  هذه القاعة. أعد المحاولة بعد قليل. »), calquée sur `venueDetail.calendar.error`. Rejoint les clés arabes non relues déjà
  inscrites ; **aucune relecture humaine de l'arabe n'est tracée** (D315). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : relecture
  humaine ; `packages/i18n/messages/ar.json` ; e2e : non ; chemin de l'argent : non.
- [x] ✅ *(D321, 01/10/2026 : **FAIT au rang 29, ordonné par Ko** — un calendrier par mois dans la même fenêtre de 182 jours
  (`booking-date-picker.tsx`, module pur `lib/booking-calendar.ts`), dates indisponibles inactives, clavier, lecteur d'écran,
  arabe de droite à gauche ; hauteur de la fiche mesurée sur les captures de D321 ; neutralisé par `neutralize-r29.py`.)*
  **[CLIENT]** **La fiche salle fait ~14 500 px de haut : le panneau de demande liste 182 boutons, un par jour ×
  créneau** — MESURÉ sur les captures d'après correctif (`docs/preuves/D316/captures/`, 04 : 1280 × 14 487 ; 26 : 1280 ×
  14 798). Le composant annonçait une fenêtre « assez courte pour que la liste reste lisible sur un téléphone » ; tant que le
  panneau était cassé (D315), personne ne pouvait le voir. **Révélé par la réparation, non corrigé** (un lot à la fois).
  ⇒ **À ordonner par Ko** (question de produit : forme de la liste — par mois, calendrier, pagination). ⇒ **COÛT** : code
  client (compte) ; `booking-request-panel.tsx` et son test ; e2e : la spec du rang 25 la visite ; chemin de l'argent :
  **fichier sur la carte** — la forme de la liste ne touche ni montant ni transport de la date, mais c'est au **relecteur**
  de le dire (principe de D316 : par la fonction) ; migration : non.
  ⛔ *(D317, 27/09/2026 — **DIT par le relecteur** (décision 1, bloc D317) : ce n'est **pas** du chemin de l'argent, « c'est
  la présentation des choix. La date choisie et son transport vers le calcul du prix ne changent pas. Même borne que D316 » ;
  le correctif, **un calendrier**, est à ordonner par Ko. L'entrée reste ouverte.)*
- [x] **[TEST]** **L'API de développement recompile parfois d'elle-même pendant l'e2e, et tout appel tombé dans la fenêtre
  échoue en `ECONNREFUSED`** ⛔ **(D317, 27/09/2026) RÉPARÉ AU RANG 26, ÉTAPE 1**, arbitré par Ko : **mesuré** — une ÉCRITURE
  d'un fichier du programme de l'API (`apps/api/src`, `packages/types/src`, `packages/i18n/messages/*.json`) la recompile et
  la REDÉMARRE, ~2 s de `ECONNREFUSED` ; une lecture, un recul du dernier accès, `prisma db seed`, `prisma migrate deploy` : non.
  L'API de l'e2e est lancée par `nest start`, compilée une fois (`e2e/playwright.config.ts`) : rouge 21 + 23 sondes en échec,
  vert 0. ⚠ Les écrivains des deux fenêtres de D316 ne sont **pas** identifiés, et « aucun fichier suivi ne change » n'avait
  pas de pièce (lecture adverse de D317). Section D317. — MESURÉ deux fois le 26-27/09 (« File change detected » : une fois avant le préchauffage, trois
  fois dans un `beforeAll` — campagne `neutralize-r25.py`, cible R25-E2, jugée désormais NON DÉMARRÉE). **Aucun fichier suivi
  ne change dans ces fenêtres** (relevé par horodatage) : la cause n'est **pas identifiée**. Ce n'est pas un défaut du
  produit ; c'est une source d'échecs sans objet, du type que D127 décrit (« un échec qui se déplace »). ⇒ **À ordonner par
  Ko.** ⇒ **COÛT** : diagnostic d'abord (quel fichier voit `tsc --watch`) ; `e2e/playwright.config.ts` ou la configuration
  de `nest start --watch` ; e2e exigée ; chemin de l'argent : non ; migration : non.

## Reports du 26/09/2026 — rang 24 CLOS, l'état du produit (D315)

Détail : section D315 de `ZWADJ_CONTINUITE.md` ; **l'état lui-même est une pièce datée** :
`docs/preuves/D315/etat-produit/ETAT-PRODUIT.md` (et `ENTREES-CONFRONTEES.md`). Forme de Ko (D302) : ce que l'entrée
**BLOQUE** ou « **à ordonner par Ko** », et son **COÛT**. ⚠ Ko (rang 24) : **aucun classement** — ces entrées ne sont pas
ordonnées entre elles ; l'ordre des lots suivants sera proposé par le relecteur et arbitré par Ko.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : l'entrée `[DOC][P3]` « POURQUOI (b) ET PAS (a) » (annotée : elle suit
désormais « RANG 25 »). **Aucune entrée n'a été cochée ni barrée** : les verdicts vivent dans la pièce (consigne de Ko).

- [x] **[CLIENT]** ⛔ **La demande de réservation est CASSÉE À L'ÉCRAN : le panneau demande 182 jours de disponibilités, le
  contrat en refuse plus de 92 — MESURÉ.** ⛔ **(D316, 26/09/2026) RÉPARÉ AU RANG 25**, arbitré par Ko : la demande de six
  mois est **découpée** en fenêtres que le contrat accepte (`apps/client/src/lib/availability-windows.ts`, module pur,
  borne importée) ; tout échec de chargement s'affiche comme un **échec**, jamais « aucune date » ; le double de `fetch`
  du test applique le schéma du contrat. Spec e2e `e2e/specs/r25-demande-reservation.e2e.ts` : **rouge lue** avant
  (« aucune date » sur une salle publiée), **verte** après (confirmation affichée, demande `PENDING` en base).
  *Chemin de l'argent : décision du relecteur, hors du chemin* (méthode renforcée, bloc D316). Section D316. `booking-request-panel.tsx:36` (`WINDOW_DAYS = 182`) contre
  `AVAILABILITY_MAX_WINDOW_DAYS = 92` bornes incluses (`packages/types/src/venue.ts:988`) : **400 `windowTooWide`**, que
  `getVenueAvailability` change en `null`, que le panneau affiche « Cette salle ne propose aucune date pour le moment » ; aucun
  créneau n'est sélectionnable, « Envoyer ma demande » reste inactif. Témoin à 92 jours : 200. L'API accepte la demande (201).
  Pièces : `docs/preuves/D315/mesures/mesurer-fenetre-panneau-sortie.txt`, capture 26. Depuis `909702a` (03/08/2026) ; la
  règle qui l'interdit (D147, « toute borne côté front est IMPORTÉE du contrat ») date du 16/08 et a été appliquée aux
  visites seulement. ⚠ **Pourquoi aucune porte ne l'a vu** : le double de `fetch` de `booking-request-panel.test.tsx` répond
  `ok` quelle que soit l'URL ; aucune spec e2e ne charge la fiche salle (A5 : `test.skip`, « nécessite une salle de
  fixture »). ⇒ **BLOQUE** : le parcours client « demande » depuis l'écran — **à ordonner par Ko**. ⛔ **Chemin de l'argent** :
  le fichier est sur la carte (D304, branche 1 : `previewDeposit`) ; la ligne fautive ne calcule aucun montant — **à trancher
  par le relecteur** ; **pendant la pause, ne s'ouvre pas sans Ko**. ⇒ **COÛT** : code client (compte) ; un fichier et son
  test (le double doit refuser la fenêtre fautive) ; e2e : aucune spec ne visite la fiche ; migration : non ; dépendance : non.
- [x] **[CLIENT]** ⛔ **« Se connecter pour demander » mène à une 404 — MESURÉ.** ⛔ **(D316, 26/09/2026) RÉPARÉ AU RANG
  25** : la cible est une constante (`apps/client/src/lib/routes.ts`, `LOGIN_PATH`), gardée contre le **fichier** de la page
  (D249) ; spec e2e `e2e/specs/r25-lien-connexion.e2e.ts`, **français et arabe** : **rouge lue** avant (`/fr/connexion`,
  `/ar/connexion`), **verte** après (URL, titre de connexion, 200 à froid). Aucun autre lien vers `/connexion` dans les
  deux applications. Section D316. Le panneau de demande pointe `/connexion`
  (`booking-request-panel.tsx:431`) ; la page est `/auth/connexion` — tous les autres liens de connexion du client, dont celui
  du panneau de visite voisin, visent la bonne. `/fr/connexion` rend **404** (capture 25 ; M1 et M2 de
  `docs/preuves/D315/captures/releve.txt`). Depuis `909702a`. Aucun test ne l'assertit. ⇒ **BLOQUE** : l'entrée du visiteur
  anonyme dans le parcours de demande — **à ordonner par Ko**. ⇒ **COÛT** : code client (compte) ; même fichier, et un test ;
  e2e : idem ; chemin de l'argent : même fichier — **à trancher par le relecteur**, pause ; migration : non.
- [x] ✅ *(D321, 01/10/2026 : **FAIT au rang 29, ordonné par Ko** — chaque champ du panneau a un `<label>` VISIBLE associé
  (`Field` du client : astérisque hors du label, `required` sur les obligatoires — D32) ; palier et quantité compris ; rouge
  lu avant (8 champs sans libellé), vert après ; neutralisé par R29-10 et R29-11. Aucun texte neuf : les libellés existaient.)*
  **[CLIENT]** **Le panneau de demande porte 1 `<label>` pour 8 champs (D143)** — 7 `<input>` et 1 `<textarea>`, 6
  `placeholder`, 8 `aria-label` (compté dans le source ; capture 26). ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code client
  (compte) ; même fichier, messages FR/AR ; e2e : B8 ne visite pas la fiche ; chemin de l'argent : même fichier ; migration :
  non.
- [x] **[SHARED]** ⛔ **La section « Supprimer mon compte » est en ERREUR pour tout compte sans demande, dans les DEUX
  applications — MESURÉ.** ⛔ **(D316, 26/09/2026) RÉPARÉ AU RANG 25, CÔTÉ API** — le côté qui enfreignait le contrat
  écrit (`DeletionRequestDTO | null`, `@ApiOkResponse` ; le transport partagé refuse délibérément un corps vide hors
  204) : `account.controller.ts` émet le JSON `null`. Intégration `account.int-spec.ts` : l'assertion **tolérante** (« vide
  ou `null` ») remplacée par l'octet exact, **rouge lue** avant (`expected '' to be 'null'`) ; client d'API prouvé par
  `account-client.test.ts` (neuf) ; spec e2e `e2e/specs/r25-suppression-compte.e2e.ts`, client et pro × sans et avec
  demande : **rouge lue** avant (les deux « sans demande »), **verte** après. Section D316. `GET /api/v1/me/deletion-request` rend **200 avec un corps vide** (`Content-Length: 0`) quand il
  n'y a pas de demande ; `authedRequest` (`packages/api-client/src/auth-client.ts:155-156`) ne tolère un corps vide que sur un
  204 et appelle `res.json()`, qui lève ; `DeletionSection` affiche « Impossible de vérifier l'état de votre demande » et **ne
  propose pas la demande** (D37). Le commentaire de `account-client.ts` affirme normaliser ce cas : la normalisation vient
  **après** le `res.json()` qui a levé. Pièces : `docs/preuves/D315/mesures/mesurer-deletion-request-sortie.txt` (deux bras),
  captures 27 et 46. Aucun test de `account-client.ts`. ⇒ **BLOQUE** : le droit à l'effacement par l'écran — **à ordonner par
  Ko**. ⇒ **COÛT** : code (compte) — soit le client partagé (`auth-client.ts` ou `account-client.ts`, les deux applications à
  la fois), soit l'API (`account.controller.ts` : changer la réponse est un **contrat d'API**, à demander avant, `CLAUDE.md`) ;
  e2e exigée (auth, compte) ; chemin de l'argent : non ; migration : non.
- [x] ✅ *(D321, 01/10/2026 : **ordonné par Ko et FAIT pour les 62** — « Re-confronte chacune à HEAD… Coche celles qui
  tiennent, avec renvoi » : **61 cochées**, **1 ne tient pas** (B:650, ni « ± » ni bornes — annotée, laissée ouverte) ; ⛔ *(D322 : preuve de niveau `L` de D315 — la PRÉSENCE d'ancres dans le code, **aucun comportement exercé** ; contrôle E4, `docs/preuves/D322/lecture-adverse/`.)*
  `docs/preuves/D321/entrees/`. ⚠ Les **constats faux** nommés ci-dessous (B:571, B:781, « DÉFAUT B ») ne sont pas dans la
  consigne : ils restent, entrée neuve aux reports de D321.)*
  **[DOC]** **62 entrées ouvertes des phases 6, 8, 9, 10 et 12 sont RÉALISÉES dans le code**, et quelques-unes portent un
  constat faux (B:571 « pg-boss already installed » : absent de tous les `package.json` ; B:781 « aucune méthode pour les
  visites » : `visit-bookings-client` existe). Hors de ces phases, au moins « DÉFAUT B » (B:1325, résolu par D254) est dans le
  même cas. Verdicts un à un : `docs/preuves/D315/etat-produit/ENTREES-CONFRONTEES.md` (renvois à `ffd32e9`). ⇒ **À ordonner
  par Ko** — le sort de ces entrées (cocher, barrer avec leur motif, ou laisser) est une décision de forme, **voisine de celle
  des étiquettes P0-P3** (D302). ⇒ **COÛT** : documentaire (ne compte pas) ; `ZWADJ_BACKLOG.md` seul ; e2e : non.
- [ ] **[SÉCU]** **Swagger (`/api/docs`) est monté sans condition d'environnement** (`apps/api/src/main.ts:33` ;
  `docs/preuves/D315/etat-produit/verifier-deploiement-sortie.txt`, [3]) — le backlog ne le relevait que comme documentation à
  publier (PHASE 20). **Constat, non un audit** : aucune source externe ne le classe. ⇒ **À ordonner par Ko.** ⇒ **COÛT** :
  code API (compte) ; `main.ts` ; e2e : non ; chemin de l'argent : non ; ne mord qu'en production.
- [ ] **[MÉTHODE]** **Le balayage D277 « après écriture » est pris AVANT la dernière écriture, dans quatre lots de suite —
  MESURÉ.** Le texte commité est plus long que l'arbre balayé de 411 (D311), 1 850 (D312), 1 586 (D313) et 1 771 (D314)
  caractères aplatis (`docs/preuves/D315/lecture-adverse/corpus-apres-ecriture-sortie.txt`) ; pour D314, les comptes écrits
  (« 133 », « cette section (11) ») ne sont pas ceux du texte commité (136, 14) — la phrase qui rapporte la ventilation cite
  elle-même trois motifs (`docs/preuves/D314/passe-d277/RECTIFICATION-D315.txt`). ⇒ **À ordonner par Ko.** ⇒ **COÛT** :
  documentaire (ne compte pas) ; forme de la passe D277 (rejouer après la dernière écriture, ou écrire l'écart) ; e2e : non.

## Reports du 26/09/2026 — rang 23 CLOS, la certification (D314)

Détail : section D314 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : F1 et F5 (**closes**) ; tête du chemin de l'argent et reports de
D308 (la certification est **passée**, la pause **a commencé**) ; report `[MÉTHODE]` de D312 sur le point 12 (**close**).

- [ ] **[OUTIL]** **`neutralize-available-on.py` et `neutralize-journey.py` comptent « mordue » une mesure qui n'a PAS
  démarré — la classe de D310, mesurée.** Sous la cale A de l'étape 0 de D314, `available-on` rend 10 « ✓ » sur 10, code 0,
  en 0,43 s ; `journey` 7 sur 7, code 0, en 0,36 s (`docs/preuves/D314/plancher/journaux/sim-A-*.log`). Ils jugent au code
  seul, sans pré-vol qui prouve le démarrage. **Le plancher de D314 les attrape** (P = 36,51 s et 36,57 s) ; un
  non-démarrage **partiel**, non ; et une certification sans plancher les compterait. ⇒ **BLOQUE : rien — à ordonner par
  Ko** (le point 12 s'applique par le plancher tant qu'ils ne lisent pas leur sortie). ⇒ **COÛT** : code de `neutralisation/`
  (compte), deux harnais — lecture de la sortie et pré-vol par mesure, patron de D312 ; calibration à cinq bras ; e2e : non ;
  chemin de l'argent : non (cibles « non classées », D313) ; migration : non ; dépendance : non.
- [ ] **[OUTIL]** **Trois harnais laissent leurs copies `.sauvegarde` quand ils meurent avant leur purge** (`act-plafonds` 2,
  `argon2` 1, `horloge` 1 — mesuré sous la cale de D314) ; `available-on-api` laisse un `.neutralisation-sauvegarde` **vide**
  quand sa calibration abandonne. Sans perte (chaque copie identique à sa source intacte ; restaurée puis purgée au démarrage
  suivant), mais une passe où l'un d'eux abandonnerait aurait un arbre non conforme — le contrôle d'arbre le verrait.
  ⇒ **BLOQUE : rien — à ordonner par Ko.** ⇒ **COÛT** : code de `neutralisation/` (compte), quatre harnais au plus ; e2e :
  non ; chemin de l'argent : non ; migration : non ; dépendance : non.

## Reports du 26/09/2026 — rang 23, arbitrages de Ko, décisions du relecteur, lecture adverse de D312 (D313)

Détail : section D313 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : report `[MÉTHODE]` de D312 (**arbitré** par Ko ; « onze » annoté) ;
reports de D311 — `[MÉTHODE]` « 209 autres » (**tranché** : bloque la reprise de R1, reste ouverte), `[MÉTHODE]` portée de R1
et `available-on-api` (**close**), `[MÉTHODE]` D288 (**close**) ; reports de D310 (`[OUTIL]` et marques : D288 annoté) ;
entrée R1 (décisions de D313).

- [ ] **[MÉTHODE]** **« Collectés » dans le cadrage de R1 et dans le lecteur de D306 : la quantité que D312 a mesurée
  insuffisante** — constat 3 de la lecture adverse de D312. Sous `-t`, le total entre parenthèses compte les tests
  **écartés** (« `Tests 25 skipped (25)` », code 0 — sonde S2 de D312) ; la quantité qui prouve le démarrage est **passés +
  en échec** (`AGENTS.md`, règle de D312). Le cadrage de R1 compte encore le total : **MD-R1-1** (« un filtre ne correspond
  plus ») et le **témoin VERT** du § 6 (« collectés = N, N > 0 ») ; `docs/preuves/D306/outils/lire.py`, qu'emploie
  `lire-rang23.py`, aussi. ⚠ La règle de R1 elle-même tient (une assertion en échec suppose un test exécuté).
  ⇒ **BLOQUE : la reprise de R1** (son cadrage et son module partagé comptent « exécutés ») ; **rien** pour la
  certification du rang 23 (sa preuve LUE se calcule à part, protocole). ⇒ **COÛT** : documentaire (cadrage de R1, par le
  relecteur) ; puis code du module de R1 (compte — le lot R1) ; le lecteur de D306 est une **pièce** : il ne se retouche
  pas (D295), un lecteur neuf le remplace ; e2e : non ; chemin de l'argent : oui (branche 4) ; migration : non ;
  dépendance : non.

## Reports du 26/09/2026 — rang 23, lot de déblocage (D312)

Détail : section D312 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : entrée `[OUTIL]` d'`available-on-api` (reports de D310, **close**) ;
entrée `[OUTIL]` du tri de `lancer-campagnes.py` (reports de D308, **reproduit**).

- [x] **[MÉTHODE]** **Le point 12 du critère, à la certification qui vient : comment chaque AUTRE campagne prouve-t-elle
  que ses mesures ont DÉMARRÉ ?** Le lot de déblocage le prouve pour `available-on-api` seul, par une sortie lue. Les 27
  autres harnais ne le font pas tous — ceux qui jettent la sortie de leur mesure (D310, faute n° 2). Le point 12 admet « à
  défaut, une durée au-dessus d'un plancher déclaré au protocole ». ⇒ **BLOQUE : le protocole de la certification qui
  clôt le rang 23** — il doit dire, campagne par campagne, laquelle des deux preuves il exige, AVANT toute mesure.
  ⇒ **COÛT** : documentaire (le protocole ; les durées par campagne sont déjà dans la table de `--tout`, les journaux par
  mesure là où un harnais les écrit) ; aucun fichier de code ; e2e : non ; chemin de l'argent : non pour la règle, oui pour
  les onze harnais qu'elle lit.
  ⛔ *(D313, 26/09/2026 — **ARBITRÉ PAR KO** : preuve LUE (passés + en échec > 0) pour `rang23` et `available-on-api` ;
  **plancher de durée** mesuré à l'étape 0, sur un non-démarrage simulé, pour les autres ; limite écrite telle quelle —
  critère du rang 9, point 12, annotation D313. **Le protocole de la certification (partie B) ferme cette entrée.**
  ⚠ *Lecture adverse de D313* : « les **onze** harnais » était **périmé à l'écriture** — D311 avait fait entrer `s11a`
  (S11a-7, S11a-11) : **douze**.)*
  ✅ *(D314, 26/09/2026 — **APPLIQUÉ** : plancher mesuré à l'étape 0 et protocole commité avant toute mesure (`0057748`) ;
  certification **passée**, point 12 tenu : 26 campagnes au-dessus de leur plancher, `rang23` et `available-on-api` LUES.
  **Close.**)*

## Reports du 26/09/2026 — rang 23, arbitrages de Ko et lecture adverse de D310 (D311)

Détail : section D311 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : entrée `[OUTIL]` d'`available-on-api` (reports de D310,
**arbitrée**) ; entrées `[MÉTHODE]` « lignes de verdict » et « marques » (reports de D310, **closes**) ; entrée R1
(`s11a` entre dans sa portée pour deux cibles).

- [ ] **[MÉTHODE]** **Les branches (5) et (6) de la règle de portée n'ont été appliquées qu'à DEUX cibles** (S11a-7,
  S11a-11 — décision du relecteur, D311). Les **209 autres** cibles déclarées n'ont pas été reclassées sous elles ; la
  carte de D304 et le tri de D307 sont des pièces **datées**, relevées avant ces branches. Une cible qui porte un créneau,
  un nombre d'invités ou des prestations jusqu'à un calcul, ou un montant présenté au client comme à payer, peut y être
  classée « hors chemin ». ⇒ **BLOQUE** : la séparation « chemin de l'argent / hors chemin » de la **prochaine
  certification** n'est exacte que pour les cibles classées — ⚠ *dérivé par la session* ; **à ordonner par Ko** (ou à
  trancher par le relecteur : reclasser avant la certification, ou certifier sur la carte datée plus les deux cibles).
  ⇒ **COÛT** : documentaire (une pièce datée : les 211 cibles lues sous les six branches, script calibré, tri à la main) ;
  aucun fichier de code ; e2e : non ; chemin de l'argent : c'est son objet ; migration : non ; dépendance : non.
  ⛔ *(D313, 26/09/2026 — **TRANCHÉ PAR LE RELECTEUR (chat)**, délégué par Ko : « Le classement des 209 autres cibles
  selon les branches (1) à (6) BLOQUE LA REPRISE DE R1, pas cette certification. » *Motif* : « la certification étiquette
  chaque morsure selon la façon dont elle a été jugée, “lue” ou “code de sortie seul”. Le classement change le poids de
  l'étiquette, pas la validité de la passe. » ⇒ Le « **BLOQUE** » ci-dessus est **remplacé** : **BLOQUE : la reprise de
  R1.** À la certification : « non prouvée (R1) » là où la carte ou une décision classe la cible ou son harnais dans le
  chemin, « non classée » ailleurs. **Reste ouverte.**)*
- [x] **[MÉTHODE]** **La portée ÉCRITE de R1 nomme `available-on-api`, que D310 dit hors de R1** — constat 3 de la lecture
  adverse de D310. Le harnais est hors du chemin de l'argent par ses cibles ; la portée de R1 est « les vingt » par
  décision (D304). Le lot de déblocage lui donne une **preuve de démarrage**, pas la lecture fermée de R1. ⇒ Question **au
  relecteur** : R1 le garde-t-il ? ⇒ **BLOQUE : rien avant la reprise du chemin de l'argent** (R1 est en pause, D307).
  ⇒ **COÛT** : documentaire (une décision) ; si R1 le garde, un harnais de plus dans son module partagé (code, compte).
  ⛔ *(D313, 26/09/2026 — **TRANCHÉ PAR LE RELECTEUR (chat)**, délégué par Ko : la portée de R1 est une **règle** — au
  moins une cible du chemin de l'argent, branches (1) à (6) — et **`available-on-api` en sort**. **Close.** Méthode
  renforcée, bloc D313.)*
- [x] **[MÉTHODE]** **D288 : « 13 cibles jamais jouées » est MESURABLE, pas seulement inférable** — constat 1 de la
  lecture adverse de D310 : le versement de D293 horodate le journal d'`available-on-api` à la même seconde que celui
  d'`argon2` (00:57:18), sous l'attribution inférée des 26 journaux à D288. L'arbitrage 1b de Ko écrit « inféré » ; la
  session l'a écrit tel quel, avec le constat. ⇒ **BLOQUE : rien — à Ko** (le statut d'une annotation). ⇒ **COÛT** :
  documentaire.
  ⛔ *(D313, 26/09/2026 — **TRANCHÉ PAR KO**, mot pour mot : « **mesuré, sur des journaux dont l'attribution à D288 est inférée** » — « plus exact
  que “inféré”, et plus exact que “mesuré” ». Annotations du rang 12 et règle de D312 dans `AGENTS.md`. **Close.**)*

## Reports du 26/09/2026 — rang 23, certification ÉCHOUÉE (D310)

Détail : section D310 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**. **Rien n'est corrigé** (consigne de Ko).

- [x] **[OUTIL]** ⛔ **`neutralize-available-on-api.py` NE LANCE JAMAIS SA MESURE SUR CE POSTE, ET COMPTE L'ÉCHEC « ROUGE ».**
  `_binaire("apps/api/node_modules/.bin/vitest")` rend un chemin **relatif**, lancé avec `cwd="apps/api"` : « `'apps' is
  not recognized as an internal or external command` », code 1 en 0,02 s ; sortie capturée **jamais imprimée** ; **pas de
  pré-vol** ; tout code non nul = « ROUGE ». Reproduit **sans mutation**, 13 cibles sur 13
  (`docs/preuves/D310/aoa/`) ; avec le binaire en chemin absolu, 13 sur 13 démarrent et passent (15 tests). **Mesuré** à
  la certification de D310 et dans les passes versées de **D293** et **D299** (13 « mordues » en 0 s) ; **inféré** pour
  D275, D283, D288 (même code depuis `538b014`, 30/08). ⛔ *(D313 — D288 : « **mesuré, sur des journaux dont l'attribution à D288 est inférée** »,
  Ko.)*
  ⇒ **BLOQUE : la certification du rang 23** (et toute certification tant que l'exigence « jouées = déclarées » de Ko s'y
  applique) — ⚠ *dérivé par la session* : le correctif est du **code** de `neutralisation/`, donc un **troisième** lot non
  certifié (D270, « trois, non ») : **à Ko**. ⇒ **COÛT** : code (compte) — un fichier, `neutralize-available-on-api.py`
  (binaire absolu, **pré-vol** qui exige un vert sur l'arbre non muté, sortie lue) ; calibration à deux bras (le défaut
  actuel doit être REFUSÉ par le pré-vol ; le chemin absolu accepté) ; e2e : non ; cadrage chemin de l'argent : **non**
  (harnais hors de la carte de D307) ; migration : non ; dépendance : non ; ne mord que sous Windows (`cmd.exe`).
  ⛔ *(D311, 26/09/2026 — **ARBITRÉ PAR KO** : exception bornée à D270, **un seul lot de déblocage** — ce harnais, et les
  tests qui feraient mordre ses cibles si elles s'avèrent muettes ; aucun code produit ; troisième lot non certifié ; puis
  la certification, protocole neuf. **C'est la partie B de la session de D311**, qui fermera cette entrée ou dira pourquoi
  elle ne le peut pas. Point d'entrée du rang 23, bloc « ARBITRAGE DE KO (D311) ».)*
  ⛔ *(D312, 26/09/2026 — **FAIT** : lancement des harnais qui fonctionnent, pré-vol par mesure, morsure = un test EN ÉCHEC
  lu, refus de juger une mesure non démarrée, calibration à cinq bras dont **le défaut de D310 rejoué tel quel ⇒ NON
  DÉMARRÉE** ; **13 cibles sur 13 MORDUES, LUES** ; aucune muette, aucun test touché. **Close.** Section D312.)*
- [x] **[MÉTHODE]** **« Lignes de verdict = cibles déclarées » ne prouve pas qu'une campagne a JOUÉ ses cibles** — faute n° 2
  de D310 : le lecteur `docs/preuves/D310/outils/lire-campagnes.py` a rendu « 28 sur 28 » ; c'est la **durée** (0 s) qui a
  montré l'échec. Tout harnais qui **jette la sortie** de sa mesure et juge au code peut imprimer un verdict sans avoir
  démarré. ⇒ Question pour Ko : quelle **preuve de démarrage** une certification exige-t-elle (tests collectés > 0 par
  mesure — c'est R1 sur le chemin de l'argent ; une durée plancher ; un pré-vol par harnais) ?
  ⇒ **BLOQUE : à ordonner par Ko** (lié à R1 et à l'entrée ci-dessus). ⇒ **COÛT** : documentaire (règle) ; puis code de
  `neutralisation/` si elle s'outille (compte).
  ⛔ *(D311, 26/09/2026 — **TRANCHÉ PAR KO** : point 12 du critère du rang 9, mot pour mot — « une cible ne compte que si sa
  mesure a DÉMARRÉ. Preuve : une sortie lue qui montre des tests collectés, ou, à défaut, une durée au-dessus d'un
  plancher déclaré au protocole. » Motif : « D310 a vu le défaut par une durée de 0 s, pas par une lecture. » **Close** :
  la règle est écrite au critère ; l'outillage de la prochaine certification l'applique à son protocole.)*
- [x] **[MÉTHODE]** **Les marques de D293 (rang 15) et D299 (rang 19) ont compté 13 cibles non jouées** — mesuré dans leurs
  tables `--tout` versées ; « 195 » était 182 jouées, « 199 » était 186. **Aucun en-tête n'est réécrit** ; les blocs de
  clôture sont annotés. ⇒ **BLOQUE : à ordonner par Ko** — ce que valent ces marques est sa décision. ⇒ **COÛT** :
  documentaire.
  ⛔ *(D311, 26/09/2026 — **TRANCHÉ PAR KO** : « les marques passées valent pour ce qu'elles ont mesuré ». Chacune est
  annotée « 13 cibles d'`available-on-api` jamais jouées » — **mesuré** pour D293 et D299, **inféré** pour D275, D283 et
  D288 ; aucune retirée, aucun en-tête réécrit. **Close.** ⚠ Constat pour D288 : entrée des reports de D311.)*
  ⛔ *(D313 : D288 tranché par Ko — « **mesuré, sur des journaux dont l'attribution à D288 est inférée** ».)*
- [ ] **[OUTIL]** **Trois harnais n'ont pas de garde `__main__`** (`neutralize-act-plafonds.py`, `-argon2.py`,
  `-horloge.py`) : les **importer** exécute leur campagne — faute n° 1 de D310, hors de toute fenêtre, arbre restauré.
  ⇒ **BLOQUE : rien — à ordonner par Ko.** ⇒ **COÛT** : code de `neutralisation/` (compte), trois fichiers ; e2e : non ;
  chemin de l'argent : non.

## Reports du 26/09/2026 — rang 23, lecture adverse de D308 et décisions du relecteur (D309)

Détail : section D309 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par
Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : l'entrée `[MÉTHODE]` « la pièce versée d'une campagne… » des
reports de D308, **close** (décision 3 du relecteur).

- [ ] **[MÉTHODE]** **Les lots NON certifiants ne tiennent ni le point 9 ni le point 10 du critère du rang 9, et leur
  « 0 valeur réelle » ne laisse AUCUNE pièce** — constats 2 et 4 de la lecture adverse de D308. D305 et D308 jouent le
  contrôle « 0 valeur réelle » **après** l'audit final et en renvoient le résultat « au rapport de fin de lot » : il vit
  dans le chat (D276), aucune reprise ne peut le confronter. Et leur extrait e2e est une liste **noire** (retrait des
  `[WebServer]`), sans arrêt sur `token=` — celui de D308 porte en plus le `+1` de D294 (« 822 » pour 821, rectifié à
  côté des pièces). Le critère (points 9 et 10) ne s'impose qu'aux certifications ; D299 et la certification du rang 23
  le tiennent. ⇒ Question : la forme du critère vaut-elle pour tout lot qui verse un journal e2e ?
  ⇒ **BLOQUE : rien — à ordonner par Ko.** ⇒ **COÛT** : documentaire (une règle de versement, ou une extension du
  critère) ; aucun fichier de code ; les outils de D299 (`extraire-e2e.py`, `aucune-valeur-reelle.py`) existent déjà.

## Reports du 25/09/2026 — rang 23, 23a-2 : les gardes C1 à C5 de D306 (D308)

⚠ **Les constats de D306 hors de son périmètre d'écriture, TRAITÉS ici sur ordre de Ko** (« traite-les »). Détail :
section D308 de `ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par Ko** », et
son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : tête de la section du chemin de l'argent et entrées F1, F5 (23a-2
fait, **restent ouvertes jusqu'à la certification**). ⛔ *(D310 : certification **échouée** — elles restent ouvertes.)*
✅ *(D314 : certification **passée** — elles sont **closes**.)*

- [ ] **[API]** **`assertStatus` (`bookings.service.ts`) n'a AUCUN appelant** — constat de D306, relevé par D307 : né à
  `909702a` (03/08/2026) ; appelé 4 fois, puis 3 (`871aef8`), puis **0 depuis `682ea4c`** (22/08/2026, S5b, qui a déplacé
  la relecture D117 dans l'adaptateur). **Pas retiré par 23a** ⇒ consigne de Ko : « dis d'où il vient et n'y touche
  pas » — **non touché** par 23a-2. La documentation de `allowedFrom` (`booking-transitions.ts`) le cite encore comme
  consommateur. Du code mort, et une doc qui l'annonce vivant.
  ⇒ **BLOQUE : rien — à ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; `bookings.service.ts` (la méthode) et
  `booking-transitions.ts` (sa doc) ; e2e : celle du lot porteur ; cadrage chemin de l'argent : **oui** — les deux fichiers
  sont sur la carte, branche (2) ; ⇒ *dérivé par la session* : il attend donc la **reprise du chemin de l'argent** ;
  migration : non ; dépendance : non ; ne mord nulle part (aucun appelant).
  ⛔ *(D325, 04/10/2026 : **la pause se réduit au paiement en ligne** (Ko : « seulement le paiement par carte via Chargily (E3), avec R1 qui le précède »). Cette entrée
  n'est **pas nommée** par Ko parmi ce qui sort de la pause ; **la phrase « reprise du chemin de l'argent » ci-dessus ne se lit plus comme un bloquant** — elle attend un rang,
  et sa méthode se décide par ce qu'elle touche (méthode renforcée, bloc D325).)*
- [x] ⛔ *(D309, 26/09/2026 : **TRANCHÉ par le relecteur (chat), délégué par Ko** — « une ligne de la table des portes
  cite le dossier versé de SA passe (horodatage ou identifiant de passe). Toute autre passe versée se nomme comme telle. »
  Motif : « D306 a trouvé chez D305 des sorties versées qui n'étaient pas celles de la passe comptée. » Écrit au **point
  11 du critère du rang 9** (`ZWADJ_CONTINUITE.md`) et au point E3 d'`AGENTS.md` ; appliqué à la certification du rang 23.
  Ne pas lire la suite comme l'état courant.)*
  **[MÉTHODE]** **La pièce versée d'une campagne doit-elle être celle de la passe dont le chiffre est cité ?** —
  constat de D306 (lecture adverse, point 1) : la campagne `rang23` comptée dans la table des portes de D305 (5/5) était
  celle de 01:00, dont les sorties n'étaient pas versées ; les pièces versées venaient d'une passe antérieure, et leurs
  homonymes locaux avaient été réécrits. D306 les a copiées et lues (5 sur 5) : **tient au fond**. Posé par D306 **au
  relecteur** ; ⚠ **appliqué de fait par D308** : ses pièces de campagne sont celles de la passe dont les chiffres sont
  cités (section D308).
  ⇒ **BLOQUE : à ordonner par Ko — au relecteur.** ⚠ La certification qui clôt le rang 23 cite des chiffres de
  campagne : la réponse la concerne. ⇒ **COÛT** : documentaire (une règle de versement) ; aucun fichier de code.
- [x] ⛔ *(D382, 11/12/2026 : **FAIT** — rang 84 : `neutralisation/lancer-campagnes.py` désigne un lot COMMITÉ (`--plage <début>..<fin>`), retient les `.py`, rapproche par suffixe les chemins relatifs à une application ou à `e2e/` et compte le script de la campagne elle-même ; mesuré sur les cinq plages des rangs 79 à 83 : 14 désignations à la main sur 16 retrouvées, 0 en plus (`docs/preuves/D382/mesure-apres/`). ⚠ **Deux manquent encore** (`r72`, `fc6`, des campagnes choisies pour un fichier voisin) : voir l'entrée « LE TRI NE VOIT PAS UNE CAMPAGNE CHOISIE POUR UN FICHIER VOISIN » du 11/12/2026. ⛔ *(D383, 11/12/2026 : **PÉRIMÉ** — `r72` est retrouvée et `fc6` n'était pas un manque : voir l'entrée close.)* Annoté, pas réécrit.)* **[OUTIL]** ⛔ **`lancer-campagnes.py` NE VOIT PAS CE QU'UNE CAMPAGNE MESURE — mesuré par D308.** Son tri
  (`fichiers_lus`) relève dans le source de chaque harnais les chaînes qui finissent en `.ts` **et existent depuis la
  racine** ; or les MESURES des harnais sont écrites **relativement à `apps/api`** (« `test/int/bookings.int-spec.ts` »,
  « `src/venues/booking-transitions.spec.ts` ») et le fichier du harnais lui-même n'est pas compté. ⇒ **Un lot qui ne
  touche que des tests ne déclenche AUCUNE campagne.** Cas réel : D308 modifie deux specs et `neutralize-rang23.py` —
  `--liste` rend « **0 campagne concernée sur 28** », alors que **sept** mesurent par ces specs (`rang23`, `s11b` en
  `--int`, `solid-s1`, `-s2`, `-s3`, `-s5b`, `-s6`) et que le harnais de l'une d'elles venait de changer. Sa docstring
  promet « les fichiers que cette campagne mute **ou mesure** ». D308 les a relevées **à la main** et jouées (section
  D308). ⚠ C'est la classe « un tri qui rate en silence est pire qu'un tri absent » que l'outil signale lui-même pour les
  campagnes « aveugles » — ici il répond, et sa réponse a la forme d'un « rien à faire ».
  ⇒ **BLOQUE : à ordonner par Ko** — ⚠ mais toute fin de lot qui ne touche que des tests ou un harnais s'appuie
  aujourd'hui sur un tri qui ne voit rien. ⇒ **COÛT** : code de `neutralisation/` (compte) — `lancer-campagnes.py`
  (résoudre les chemins de mesure relatifs à leur paquet ; compter le harnais lui-même) ; calibration à deux bras (une
  spec seule modifiée doit sélectionner ses campagnes ; un fichier sans rapport, aucune) ; e2e : non ; cadrage chemin de
  l'argent : *non, dérivé par la session* — il sélectionne des campagnes, il ne prouve aucune garde ; migration : non ;
  dépendance : non.
  ⛔ *(D312, 26/09/2026 — **REPRODUIT** : le lot de déblocage ne modifie qu'un harnais ; `lancer-campagnes.py` rend « **60
  fichier(s) modifié(s) depuis HEAD → 0 campagne(s) concernée(s) sur 28** » (`docs/preuves/D312/campagne/lancer-campagnes.txt`).
  Le harnais du lot a été joué **directement**, deux fois, et lu.)*
- [ ] **[TEST]** **`pg` avertit « Calling client.query() when the client is already executing a query is deprecated
  and will be removed in pg@9.0 »** — croisé par D308 dans la sortie de `bookings.int-spec.ts`. **Pas introduit par 23a
  ni 23a-2** : relevé dans les journaux versés, **14** occurrences par passe `test:int` dès `docs/preuves/D291/portes/`,
  et de même à D293, D297, D298. Quel code l'émet : **non relevé**. ⚠ Il **mordra** le jour où `pg` passera en 9 : une
  connexion brute qui empile deux requêtes cessera de marcher — et c'est le mécanisme des rivaux de course (patron de
  `payment-intent-race.int-spec.ts`, T1 à T5, C2).
  ⇒ **BLOQUE : à ordonner par Ko** (rien avant une montée de `pg` en 9). ⇒ **COÛT** : d'abord un **relevé** (quel spec,
  quelle ligne) ; puis code de test (compte) ; cadrage chemin de l'argent : **oui si** l'émetteur est un spec du chemin
  (`bookings.int-spec.ts`, `payment-intent-race.int-spec.ts`) — *à relever, non tranché* ; e2e : non ; migration : non ;
  dépendance : non (la montée de `pg` en serait une).

## Reports du 25/09/2026 — rang 23, sous-lot 23a : F1 et F5 codés (D305)

⚠ **Ce que 23a a croisé se RAPPORTE ici** (un lot, un objet). Détail : section D305 de `ZWADJ_CONTINUITE.md`. Forme de
Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : tête de la section « chemin de l'argent » (décision reçue, 23a
codé) ; entrées F1 et F5 (codées, **restent ouvertes**) ; entrée R1 (décisions du § 9, trois constats proposés comme
modes, `neutralize-rang23.py` dans sa portée).

- [ ] **[OUTIL]** **Le lint de l'API ne couvre pas `test/int`** — `apps/api` lance `eslint src prisma` (relevé dans le
  journal de la porte, `docs/preuves/D305/portes/lint.log`) : les specs d'intégration, dont celles du chemin de l'argent
  (`bookings.int-spec.ts`, `payment-intent-race.int-spec.ts`), ne sont vues que par `tsc`. Combien de fautes de lint y
  dorment : **non relevé**.
  ⇒ **BLOQUE : à ordonner par Ko.** ⇒ **COÛT** : code (le script ou la configuration eslint de `apps/api`, compte) ;
  et ce que le premier passage trouvera dans `test/int`, non estimé ; e2e : non ; cadrage chemin de l'argent : non —
  *dérivé par la session* : un outil de lint ne prouve aucune garde ; migration : non ; dépendance : non.
- [x] ⛔ **CLOSE LE 25/09/2026 (D307) — TRANCHÉE PAR LE RELECTEUR (chat), déléguée par Ko** : « `budgets` garde un
  budget de temps, pas un montant : il reste hors de R1. S'il y entre un jour, “délai” se déclare cible par cible. »
  ✅ Vérifié : `budgets` n'est pas parmi les 20 (liste de D303 ; ses quatre cibles mutent `testTimeout`,
  `docs/preuves/D307/r1/budgets-cibles-sortie.txt`). Écrit au § 9 du cadrage de R1, point 9. ~~Ancien énoncé :~~
  **[MÉTHODE]** **La décision 4 du § 9 de R1 (« un délai dépassé n'est JAMAIS une morsure ») contre
  `neutralize-budgets.py`**, dont la garde **EST** un délai (rang 17 : il lit « Test timed out in N ms » dans le
  JUnit, **par construction**). `budgets` est **hors** de la portée de R1 (décision 4 de D304) : aujourd'hui rien ne
  se contredit. ⚠ Mais le **module de lecture partagé** (décision 2 du § 9) pourrait un jour servir à `budgets`, et
  « jamais » y serait faux. Question de portée, **au relecteur**, pas une faute de `budgets`.
  ⇒ **BLOQUE** : l'usage du module de R1 par un harnais hors de sa portée — rien avant. ⇒ **COÛT** : documentaire (une
  phrase de portée) ; aucun fichier de code tant que `budgets` n'utilise pas le module.
- [ ] **[API]** ⚠ **Pour 23b, AVANT son cadrage de code : la garde « déjà converti » de `convert` protège ce que
  l'écriture conditionnelle au statut ne couvre pas** — la conversion laisse le devis en `DRAFT` (MD-F2-2), donc un
  devis déjà converti passe toute condition de statut ; ce qui arrête la seconde conversion est l'index unique
  `bookings_quote_id_key` et la traduction de son P2002 (MD-F2-3). *Lecture de code à `6e87430`, non mesurée* ; écrite
  au § 8 du cadrage du rang 23, **au relecteur** (« dis-le avant 23b : la décision changerait »).
  ⇒ **BLOQUE : 23b** (la décision 2 du relecteur pour F2 en dépend). ⇒ **COÛT** : documentaire jusqu'à la décision ;
  puis dans 23b, sans fichier de plus que ceux du § 6. ⛔ *(D307 : 23b est en pause — **bloqué par la reprise du chemin
  de l'argent, pause décidée par Ko** ; la question attend avec lui et reste due avant son code.)*
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*

## Reports du 24/09/2026 — rang 23 : ordre des sous-lots, décisions du relecteur, cadrage de R1, deux inférences mesurées (D304)

⚠ **Lot DOCUMENTAIRE : ce qu'il a croisé se RAPPORTE ici.** Détail : section D304 et « ⛔ CADRAGE DE R1 » de
`ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier** : tête de PHASE 7 (décisions D304) ; entrée `[OUTIL]` Chargily
(ce qu'elle bloque, forme de la correction) ; entrée R1 (ordonnée au rang 23, cadrée, portée, coût) ; entrée F5
(branche (2)) ; ligne de tête des entrées F1, F2, F6 (ordre arbitré).

- [ ] **[OUTIL]** ⚠ **LES SEPT HARNAIS HORS DE LA PORTÉE DE R1 NE SÉPARENT PAS NON PLUS UNE ASSERTION D'UN PLANTAGE —
  mesuré.** `horizon`, `maxprice`, `404` et `argon2` comptent une cible mordue sur « × » + titre ; or un plantage
  (`TypeError`) et un délai dépassé portent aussi « × » (`docs/preuves/D304/r1/signatures/`). `404` compte en outre deux
  cibles (C1, C3) sur une ANCRE LIBRE — une collecte en échec —, **par écrit dans le harnais** (« ne prouve pas la
  garde de C2 ») ; `act-plafonds` et `horloge` comptent les collectés puis jugent au code seul. `budgets` lit une
  signature nommée (« Test timed out in ») et n'est pas concerné. Relevé : `docs/preuves/D304/r1/lecture-sortie*`.
  ⇒ **BLOQUE : à ordonner par Ko.** ⇒ **COÛT** : code de `neutralisation/` (compte) ; six harnais ; le module de
  lecture de R1 s'il existe (sinon le même travail deux fois) ; calibration à deux bras ; e2e : non ; cadrage chemin
  de l'argent : non — *dérivé par la session* : aucun de ces six ne mute un fichier de la carte de D304 ; migration :
  non ; dépendance : non.

## Reports du 23/09/2026 — rang 23 : décisions du relecteur, et cadrage de F1, F2, F5, F6 (D303)

⚠ **Lot DOCUMENTAIRE : ce qu'il a croisé se RAPPORTE ici.** Détail : section D303 et « ⛔ CADRAGE DU RANG 23 » de
`ZWADJ_CONTINUITE.md`. Forme de Ko (D302) : ce que l'entrée **BLOQUE** ou « **à ordonner par Ko** », et son **COÛT**.
⚠ **Ce que ce lot a écrit AILLEURS dans ce fichier, pour qu'une reprise le retrouve** : le fait « pas de compte
Chargily en mode test » (PHASE 7, tableau des sous-lots et pause d'E3c) ; les décisions du relecteur (tête de PHASE 7 ;
R1, F8, R2 dans les reports de D302) ; D238 → « bloque E3d » et `findOrCreatePendingIntent` close (reports du 22/08) ;
les deux entrées « traduire l'`EXCLUDE` », barrées (B3 et Flux B) ; l'entrée « point 10 », sortie des audits et close.

### Ouverts, mesurés, NON corrigés

- [ ] **[OUTIL]** ⛔ **L'AUDIT DE SECRETS EST AVEUGLE À LA FORME D'UNE CLÉ CHARGILY — mesuré sur le seul cas réel du
  dépôt.** Les onze motifs de `neutralisation/audit-secrets.py` (D293, D298), appliqués aux **deux lignes** qui
  portaient les clés au format Chargily (`test_pk_` / `test_sk_` + 40 caractères) dans `apps/api/.env.example` aux
  commits `dc63afb` et `d52c721`, rendent **0 alerte** ; le fichier entier en rend 7, **sur d'autres lignes**
  (`docs/preuves/D303/releves/motifs-contre-cas-chargily-sortie.txt`). Le motif `chargily` exige « key » ou « secret »
  dans les 40 caractères qui SUIVENT le mot : sur ces lignes, « Chargily » est suivi de « : » puis de la valeur, et le
  mot « secrète » le précède ; une valeur nue ne porte rien de tout cela. ⇒ Une clé Chargily
  seule dans une pièce versée passerait l'audit. ⚠ D303 a ajouté un contrôle de forme **à part**, dans son enveloppant
  (`docs/preuves/D303/outils/audit-copie-hors-depot.py`) — l'instrument, lui, n'est pas retouché (D295).
  ⇒ ~~**BLOQUE : à ordonner par Ko**~~ — ⚠ mais c'est l'audit qui passera sur les **charges utiles capturées d'E3** le jour
  où elles existeront. ⛔ **(D304) BLOQUE LA REPRISE D'E3, c'est-à-dire tout lot qui manipule des clés Chargily** —
  *décision du relecteur (chat), déléguée par Ko le 24/09/2026* ; *motif* : « la seule fuite connue du dépôt a cette
  forme, et l'instrument ne la voit pas ». ✅ **La cause que la décision cite est portée par cette entrée** — vérifié le
  24/09/2026 contre la source : motif `"char" + "gily" + r"[^\n]{0,40}(k" + "ey|sec" + "ret)"`, appliqué avec
  `re.IGNORECASE` (`neutralisation/audit-secrets.py`, table `MOTIFS`). ⇒ **Forme de la correction, décidée** : la
  valeur se reconnaît **par sa FORME, pas par les mots voisins** — forme relevée par D303 : `test_pk_` ou `test_sk_`
  suivis de **40** caractères alphanumériques ; ⚠ **la variante de production est à vérifier dans la documentation
  Chargily** (non vérifiée à D304). ⇒ ~~**COÛT** : code de `neutralisation/` (compte) ; l'instrument et sa calibration (un bras
  positif de la forme réelle, un bras négatif), et sa sortie corrigée avec lui (D295) ; e2e : non ; cadrage chemin de
  l'argent : non ; migration : non ; dépendance : non.~~ ⛔ *(D304 : « forme réelle » se lisait comme « une vraie clé ».)*
  ⇒ **COÛT** : code de `neutralisation/` (compte) ; l'instrument et sa calibration — **bras positif : une valeur
  SYNTHÉTIQUE de cette forme, ASSEMBLÉE À L'EXÉCUTION, jamais une vraie clé sur le disque** ; bras négatif — et sa
  sortie corrigée avec lui (D295) ; e2e : non ; cadrage chemin de l'argent : non — *dérivé par la session, pas
  tranché* : l'audit n'est ni un calcul, ni une transition, ni le paiement, ni un harnais de garde ; migration : non ;
  dépendance : non.
- [ ] **[API]** ⚠ **UNE ATTENTE DE VERROU PLUS LONGUE QUE LE DÉLAI D'UNE TRANSACTION INTERACTIVE SORT EN 500 — INFÉRENCE,
  NON MESURÉE.** `acceptUnderVenueLock` attend le verrou de salle dans un `$transaction` interactif ; au-delà du délai de
  la transaction, l'erreur remonterait sans traduction. Relevé par le cadrage du rang 23 (« Transverse ») comme
  **existant, non introduit, non codé** ; la correction de F1 et F2 ajoute des attentes de même nature.
  ⇒ **BLOQUE : à ordonner par Ko.** ⇒ **COÛT** : d'abord une **mesure** (un rival qui tient le verrou au-delà du délai,
  sur PostgreSQL réel) ; code API si elle confirme (compte) ; e2e exigée (concurrence) ; cadrage chemin de l'argent :
  oui (`accept`) ; migration : non ; dépendance : non.

## Reports du 23/09/2026 — rang 22 : arbitrages de Ko, et les deux audits externes du 09/09 (D302)

⚠ **Lot DOCUMENTAIRE : ce qu'il a croisé se RAPPORTE ici.** Détail : section D302 de `ZWADJ_CONTINUITE.md`.
⛔ **PREMIÈRES ENTRÉES À LA FORME DE KO** (règle dans `AGENTS.md`, « Méthode ») : chaque entrée dit **CE QU'ELLE
BLOQUE** ou « **à ordonner par Ko** », et son **COÛT** en termes qui se relèvent. **Aucune étiquette P0-P3** : un
« P1 » ou « P2 » cité ici est celui **de l'audit**, et se lit comme le sien.
⇒ **SOURCES, octet pour octet** : `docs/preuves/D302/sources/zwadj-solid-strategy-audit.md` (SHA-256
`f2ab7a58…`) et `docs/preuves/D302/sources/zwadj-audit-securite.md` (`f53fe074…`) — empreintes **égales** à
celles que Ko a données. Audits faits sur `zwadj(6).zip`, mis à jour le 09/09/2026.
⇒ **« REPRODUIT PAR L'AUDIT »** : l'auditeur a rejoué le défaut avec le vrai code et une persistance **simulée**,
sous Node 24.19.0 et pnpm 11.19.0 — **ni PostgreSQL, ni ce dépôt**. Ce n'est jamais « mesuré au dépôt ». **Aucun
compteur de l'audit ne s'écrit ici comme état courant.**
⇒ **LA BASE DE L'ARCHIVE, ET CE QUI A BOUGÉ DEPUIS** — *inférence confrontée, pas une preuve d'origine* : les
fichiers que l'audit dit modifiés sont ceux de `3b327c0` (S11-b, étapes 1→3, 08/09) ; son lockfile
(`99018400…`) est celui du dépôt sous sa forme CRLF, à `3b327c0` **et à `HEAD`**. Depuis `3b327c0`, dans `apps/`,
`packages/` et à la racine, **seuls** ont bougé `bookings.service.ts` (échéances, D282 et D285),
`booking-deadline.ts` (neuf), une migration, quatre configs de test et `docker-compose.yml` (D292) : **tout autre
fichier que les audits citent est identique.** `neutralize-s11b.py` a bougé (rangs 8 et 10).
⇒ **CONFRONTATION PAR SYMBOLE, JAMAIS PAR NUMÉRO DE LIGNE** (le code a bougé depuis l'archive) : chaque entrée
nomme le symbole relu à `HEAD` (`d0a1ec4`) et son statut — **ouvert**, **clos** (par quel commit), **partiel**
ou **non confrontable**. **Nommage** : préfixé par la source — le dépôt a déjà un « F1 » (canaux D60) et des « F2 »,
« F7 » (campagne du 22/08).

### ⛔ CHEMIN DE L'ARGENT — décisions du relecteur (chat), déléguées par Ko le 23/09/2026

⚠ **La session ne les a pas prises** : elle les écrit telles que Ko les a transmises, avec leur motif (règle de
Ko, `AGENTS.md`, point E3). Un motif non transmis est écrit **non transmis**, pas complété.
⛔ **(D303, 23/09/2026) F1, F2, F6 ci-dessous — et F5, plus bas — sont CADRÉS AU RANG 23** (arbitrage de Ko) :
`ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 23 ». Aucune ligne de code ; les entrées restent ouvertes jusqu'aux sous-lots.
⛔ **(D304, 24/09/2026) ORDRE ARBITRÉ PAR KO** : 23a (F1 + F5) → R1 → certification → 23b (F2) → 23c (F6) →
certification, tous au rang 23. ⛔ *(D307 : ordre changé par Ko — ci-dessous.)* ~~**23a attend la décision du relecteur sur les choix 1 à 4 du § 8 du cadrage.**~~
⛔ **(D305, 25/09/2026) Décision reçue** (méthode renforcée, bloc D305) **et 23a CODÉ** — F1 et F5 ci-dessous. Elles
restent **ouvertes** : la forme de revue ratifiée exige encore la session adverse, la décision du relecteur, puis la
certification ~~(bloquée par R1)~~.
⛔ **(D307, 25/09/2026) Session adverse faite (D306), décision du relecteur REÇUE : comportement de 23a ACCEPTÉ.** F1 et
F5 restent ouvertes jusqu'à ~~**23a-2** (C1 à C5 de D306) et~~ la **certification**, qui clôt le rang 23 — R1 **ne la bloque
plus** (décision du relecteur, pause). ⛔ *(D308 : **23a-2 fait** — C1 à C5 gardés, 8 mutations de D306 et une neuve
rejouées, toutes LUES ; reste la certification.)* ⛔ *(D310, 26/09/2026 : la certification **a ÉCHOUÉ** — une campagne
hors du chemin de l'argent, `available-on-api`, n'a joué aucune de ses cibles ; rien ne se clôt, F1 et F5 restent
ouvertes, **la pause ne commence pas** ; reports de D310.)* ✅ *(D314, 26/09/2026 : la seconde certification est
**PASSÉE** — F1 et F5 **closes** ; le rang 23 est clos ; **LA PAUSE DU CHEMIN DE L'ARGENT A COMMENCÉ** ; section D314.)* ⛔ **PAUSE DU CHEMIN DE L'ARGENT (Ko)** : **F2 (23b), F6 (23c) et R1** sortent du
rang 23 — **bloqués par la reprise du chemin de l'argent, pause décidée par Ko** ; leur reprise sera un rang que Ko
arbitrera.

- [x] **[API]** ⛔ **audit SOLID 09/09 · F1 — `accept` peut écrire `ACCEPTED` par-dessus un `DECLINED` ou un
  `CANCELLED` déjà commité** (P1 de l'audit). **OUVERT à `HEAD`** : `PrismaBookingLocks.acceptUnderVenueLock` lit
  le statut sous le verrou de **salle**, puis écrit `tx.booking.update({ where: { id } })` **sans condition sur le
  statut de départ** ; `transition` (refus, annulations) écrit par `updateMany` conditionné **sans** prendre ce
  verrou. Fichier inchangé depuis `682ea4c`. Reproduit par l'audit.
  ⇒ **BLOQUE E3d.** *Décision du relecteur (chat), déléguée par Ko le 23/09/2026* — **motif** : l'invariant 1
  d'E3 repose sur des transitions conditionnées par leur état de départ.
  ⇒ **COÛT** : code API (compte) ; `booking-locks.prisma.ts` et sa mesure d'intégration sur PostgreSQL réel
  (accept contre refus, accept contre annulation) ; e2e exigée (concurrence) ; cadrage chemin de l'argent : oui ;
  migration : aucune nommée par l'audit ; dépendance : non ; mord sous concurrence, pas seulement en production.
  ⛔ **(D305, 25/09/2026) CODÉ AU SOUS-LOT 23a — forme (ii)** (décision du relecteur) : l'`updateMany` d'`accept` est
  conditionné au statut source, compte = 1 exigé, verrou de salle conservé. Rouge avant correctif et vert après **sur
  PostgreSQL réel** ; cibles R23-F1-a et -b, échecs LUS ; la relecture D117 reste pour l'ordre des refus (MD-F1-8, cible
  S5b-2 réorientée) et le verrou de salle pour la création de blocage concurrente (MD-F1-5, test T5, cible S5b-1
  réorientée — trouvée muette par `lancer-campagnes.py`). ~~**Reste ouvert** jusqu'à la session adverse, la décision du relecteur et la certification.~~
  Détail : `ZWADJ_CONTINUITE.md`, section D305. ⛔ *(D307, 25/09/2026 : session adverse **faite** (D306), décision du
  relecteur **reçue** — comportement accepté. **Reste ouvert jusqu'à 23a-2** (C1 à C5 de D306) **et la certification**
  qui clôt le rang 23.)* ⛔ *(D308 : 23a-2 **fait** — reste ouvert jusqu'à la **certification**.)* ⛔ *(D310 : la certification a eu lieu et a **ÉCHOUÉ** — reste ouvert.)* ✅ *(D314, 26/09/2026 : la seconde certification
  est **PASSÉE** — marque posée, D305 et D308 en font partie ; **close**.)*
- [ ] **[API]** ⛔ **audit SOLID 09/09 · F2 — un devis annulé entre-temps se convertit ; `revise` ne revalide pas le
  statut du parent** (P1 de l'audit). **OUVERT à `HEAD`** : `QuotesService.convert` contrôle le statut
  (`assertStatus`) **avant**, puis `PrismaQuoteStore.convertirEnDemande` crée la réservation **sans transaction ni
  relecture** du statut du devis ; `creerRevision` verrouille la chaîne (`verrouillerChaine`) sans relire le statut
  du parent, contrôlé avant par `QuotesService.revise`. Conversion reproduite par l'audit ; `revise` relevé au
  source par l'audit. ⚠ `bookings_quote_id_key` (migration `20260707000000_init`) empêche la **double** conversion,
  pas celle d'un devis annulé (D186 : cherché dans les migrations).
  ⇒ **BLOQUE E3d.** *Décision du relecteur (chat), déléguée par Ko le 23/09/2026* — **motif** : le montant de la
  réservation vient du devis.
  ⇒ **COÛT** : code API (compte) ; `quote-store.prisma.ts`, `quotes.service.ts` et leurs mesures d'intégration
  (conversion contre annulation, révision contre annulation) ; e2e exigée ; cadrage chemin de l'argent : oui ;
  migration : aucune nommée ; dépendance : non ; mord sous concurrence.
  ⛔ **(D307, 25/09/2026) 23b — BLOQUÉ PAR : reprise du chemin de l'argent, pause décidée par Ko.** Sorti du rang 23 ;
  sa reprise sera un rang que Ko arbitrera. Son cadrage reste celui du rang 23 (§ 2, § 3, § 5), et la question « déjà
  converti » (§ 8) reste due avant son code.
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*
- [ ] **[API]** ⛔ **audit SOLID 09/09 · F6 — l'enrichissement de notification, attendu après le commit et hors du
  `catch` du publieur, fait échouer une opération déjà faite** (P2 de l'audit). **OUVERT à `HEAD`** :
  `BookingsService.accept`, `.decline` et `.cancelAsPro` écrivent
  `await this.events.publish(…, await this.notificationFor(…))` — `notificationFor` s'évalue **avant** `publish`,
  donc hors de son `catch`. Reproduit par l'audit. Lié à A5 ci-dessous.
  ⇒ **BLOQUE E3d.** *Décision du relecteur (chat), déléguée par Ko le 23/09/2026* — **motif** : la même forme
  après un `PAID` ferait lire un échec sur un paiement abouti.
  ⇒ **COÛT** : code API (compte) ; `bookings.service.ts` (trois sites), et `domain-events.ts` si la correction passe
  par A5 ; e2e exigée (argent) ; cadrage chemin de l'argent : oui ; migration : non ; dépendance : non ; mord à
  toute panne de lecture postérieure au commit.
  ⛔ **(D307, 25/09/2026) 23c — BLOQUÉ PAR : reprise du chemin de l'argent, pause décidée par Ko.** Sorti du rang 23 ;
  sa reprise sera un rang que Ko arbitrera. Son cadrage reste celui du rang 23 (MD-F6-1 à -5, technique de l'espion
  mesurée par D304) ; `solid-s6`, qui garde son terrain, est **dans** le chemin de l'argent (décision du relecteur, D307).
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*
- [ ] **[API]** ⛔ **audit SOLID 09/09 · F8 — un `null` JSON du fournisseur échappe à `PAYMENT_PROVIDER_MALFORMED`**
  (P2 de l'audit). **OUVERT à `HEAD`** : `ChargilyGateway.readSession` fait
  `body = (await response.json()) as ChargilyCheckoutResponse` ; le `catch` ne couvre que l'échec d'analyse — un
  `null` valide passe, puis `typeof body.id` lève une `TypeError`. Reproduit par l'audit (réponse HTTP simulée).
  ⇒ **BLOQUE LA LEVÉE DU DRAPEAU DES PAIEMENTS** (`PAYMENTS_ENABLED`). *Décision du relecteur (chat), déléguée par
  Ko le 23/09/2026* — ~~**motif : non transmis avec la décision.**~~ ⛔ **MOTIF TRANSMIS LE 23/09/2026 (D303)** : drapeau
  éteint, la fabrique sélectionne `UnavailablePaymentGateway`, et aucune réponse Chargily n'atteint l'adaptateur.
  ✅ **Prémisse vérifiée par la session avant d'écrire, comme Ko l'exigeait** (`docs/preuves/D303/releves/`,
  `premisse-f8-sortie.txt`) : `createPaymentGateway` rend `new UnavailablePaymentGateway()` quand `PAYMENTS_ENABLED`
  est faux, avant toute lecture de clé ; `new ChargilyGateway` n'existe qu'en ce site-là hors specs ; `readSession`
  est privée et n'est appelée que par `createCheckout` de l'adaptateur Chargily ; l'adaptateur de refus lève 503
  sans appel réseau ; `PAYMENTS_ENABLED` vaut `false` en l'absence de valeur (`env.ts`).
  ⇒ **COÛT** : code API (compte) ; `chargily.gateway.ts` et sa spec ; e2e exigée (argent) ; cadrage chemin de
  l'argent : oui ; migration : non ; dépendance : non ; ne mord qu'avec le drapeau levé.
- [ ] **[CLIENT]** ⛔ **audit SOLID 09/09 · A3 — acompte recalculé dans le navigateur, aperçu de prestation non
  exhaustif.** **OUVERT à `HEAD`** : dans `booking-request-panel.tsx`, `previewDeposit` recalcule l'acompte, et
  `lineTotal` traite `TIERED`, `PER_GUEST`, `PER_UNIT` puis **retombe sur `fixedPriceCents` pour tout autre type**.
  Relevé au source par l'audit. **Déjà connu du dépôt, sans ce blocage** : « Deux arithmétiques monétaires
  dupliquées côté navigateur » (`ZWADJ_CONTINUITE.md`, « Dette restante ») et 23.12 « Keep booking/pricing rules in
  shared/backend only » — **annotées**, pas dupliquées.
  ⇒ **BLOQUE L'AJOUT DE TOUT NOUVEAU TYPE DE TARIFICATION DE PRESTATION ; cadrage chemin de l'argent.** *Décision du
  relecteur (chat), déléguée par Ko le 23/09/2026* — **motif** : le serveur reste l'autorité.
  ⇒ **COÛT** : code client, et un paquet partagé si l'arithmétique y passe (l'audit le recommande, sans importer
  l'API dans le navigateur) — compte ; e2e exigée (montants affichés) ; cadrage chemin de l'argent : oui ;
  migration : non ; dépendance : non.
- [ ] **[API]** ⛔ **audit SOLID 09/09 · R2 — l'ordre des refus de `booking-charge` contredit son commentaire.**
  **OUVERT à `HEAD`** : `resolveCharge` promet en tête « doublon → indisponible → refus de ligne » ; les doublons
  sont bien vus d'abord, par une boucle globale, mais indisponibilité et validité de ligne se testent **dans la
  même boucle, choix par choix** — un refus de palier sur le premier choix masque l'indisponibilité du second.
  Reproduit par l'audit (sonde).
  ⇒ **BLOQUE : rien. Se traite avec le prochain lot qui touche `booking-charge`.** *Décision du relecteur (chat),
  déléguée par Ko le 23/09/2026* — ~~**motif : non transmis avec la décision.**~~ ⛔ **MOTIF TRANSMIS LE 23/09/2026
  (D303)** : toute requête invalide reste refusée (audit) ; seul change le code d'erreur rendu quand une requête cumule
  deux fautes, et aucun montant n'en dépend.
  ⇒ **COÛT** : code API (compte) ; `booking-charge.ts` et sa spec, mesurée sur un cas **doublement** fautif
  (leçon S11-a) ; e2e : celle du lot porteur ; cadrage chemin de l'argent : oui ; migration : non ; dépendance : non.

### À ordonner par Ko — audit SOLID du 09/09

- [ ] **[OUTIL]** **audit SOLID 09/09 · R1 — `neutralize-s11b.py` compte tout code de sortie non nul comme garde
  détectée.** **OUVERT à `HEAD`** : dans `main`, le pré-vol est vert sur un code 0 sans compter les tests
  collectés ; sous mutation, `lancer(m)[0]` garde le code et **jette la sortie**, et **tout code ≠ 0 compte
  « mordue »** — une erreur de chargement ou de collecte se lit comme une assertion qui mord.
  ⛔ **CONFRONTÉ À D286 — ET D286 NE LE FERME PAS** : D286 ferme la cause **inverse**, un faux « muette » par
  mutation jamais posée (`verifier-mutations.py`, ancre 1 → 0 **et** marqueur) ; **rien ne ferme le faux
  « mordue »**. Calibration de l'audit sur une copie isolée, sorties simulées ; l'audit ajoute que les sept cibles
  locales qu'il a rejouées ont mordu par de vraies assertions. ⚠ Même forme possible dans les autres harnais qui ne
  lisent que le code de sortie — **non relevé ici**.
  ⇒ ~~**À ordonner par Ko.**~~ ~~⛔ **(D304) ORDONNÉ PAR KO AU RANG 23, entre 23a et la certification**~~ ; **CADRÉ** :
  `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DE R1 » (méthode renforcée). ⇒ **BLOQUE** : la levée du drapeau (D303) ~~**et la
  prochaine certification qui compte des cibles du chemin de l'argent** (D304, décision 4)~~.
  ⛔ **(D307, 25/09/2026) R1 — BLOQUÉ PAR : reprise du chemin de l'argent, pause décidée par Ko.** Sorti du rang 23
  (arbitrage de Ko) ; décision du relecteur : **R1 est le PREMIER LOT À LA REPRISE**, et il **bloque toujours la levée du
  drapeau** ; **pendant la pause, les certifications sont PERMISES** — une morsure du chemin de l'argent non lue s'y écrit
  « code de sortie seul, non prouvée (R1) ». *Motif* : « la règle supposait que le chemin de l'argent continuait. En
  pause, elle bloquerait tout troisième lot de code, puisque la certification attendrait R1 et que R1 attendrait la
  reprise. » ⇒ Les trois modes proposés par D305 sont **tranchés** (§ 9 du cadrage, points 6 à 9) : supertest compté
  comme un contrôle en échec par une signature calibrée — ⚠ **premier geste de R1 : compter combien de cibles en
  dépendent** ; refus de juger un titre porteur d'un marqueur ; la liste des signatures d'abord ; `budgets` hors de R1.
  ⇒ **COÛT** : code de `neutralisation/` (compte) ; `neutralize-s11b.py`, et chaque
  harnais de même forme s'il est étendu ; calibration à deux bras (D286) ; e2e : non ; cadrage chemin de
  l'argent : ~~non (outillage, même s'il mesure ce chemin)~~ ⛔ *(D304 : **oui** — branche (4) de la règle, les harnais
  qui prouvent les gardes du chemin ; décision 3 du relecteur)* ; migration : non ; dépendance : non. ⛔ *(D304 : le
  coût se relève — **les 20 harnais, 158 cibles** à la dernière certification, chacune devant nommer son titre
  attendu, relevé d'un échec LU ; un module de lecture partagé ; cadrage, § 6 et § 8.)* ⛔ *(D313 : coût de la
  **liste** ; la portée est désormais une règle — à relever de nouveau après le classement des cibles.)*
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 26/09/2026 (D313) — R1 :** **portée** — « une RÈGLE, pas la
  liste des vingt harnais : un harnais en fait partie s'il a au moins une cible du chemin de l'argent, branches (1) à
  (6) » (*motif* : « la liste venait d'une phrase imprécise de D303 (“ceux qui mutent des fichiers du chemin de
  l'argent”), que `available-on-api` contredit ») ; **`available-on-api` en sort** ; ⇒ **BLOQUE AUSSI LA REPRISE DE
  R1 : le classement des 209 autres cibles** selon les branches (1) à (6) (entrée des reports de D311). ⚠ *Dérivé par
  la session* : par les classements existants, **douze** harnais à cette date (cadrage de R1, § 1, annotation D313).
  ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 24/09/2026 (D304) — R1 :** **portée** — ~~les 20 harnais relevés
  ci-dessous **et tout harnais neuf** qui mute un fichier du chemin de l'argent~~ ⛔ *(D313 : une RÈGLE,
  ci-dessus)* ; **morsures passées** ni infirmées ni
  prouvées, la première certification après la correction les rétablit sur échec lu ; la correction **bloque la
  prochaine certification qui compte des cibles du chemin de l'argent** — *motif* : par la règle b de D303, ces cibles
  ne se comptent pas sans elle ; **par morsure**, le harnais corrigé garde le nombre de tests collectés, le test en
  échec et la première ligne de son assertion — pas la sortie entière ; `neutralize-e3d1-s8.py` : annoté, la
  correction vient avec R1. ⛔ *(D307 : « bloque la prochaine certification » — **suspendu pendant la pause**, décision
  du relecteur, ci-dessus.)*
  ⛔ **DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO LE 24/09/2026 (D305) — les choix du § 9 du cadrage de R1 :**
  texte **fermé par défaut** et **lié à vitest 3.2.7** ; **module partagé** ; **(β)** pour le harnais de 23a ; **aucune
  exception « délai »** ; une **liste** de titres par cible, chacun exigé. Texte et motifs : méthode renforcée, bloc
  D305. ⇒ **Le cadrage de R1 est complet côté décisions** ; ⚠ **trois constats mesurés par 23a y sont PROPOSÉS comme
  modes, au relecteur** ⛔ *(D307 : **tranchés**, ci-dessus)* (§ 4 du cadrage, annotation D305) : `.expect(<statut>)` de supertest lève une `Error` (non-morsure
  sous la lecture fermée — combien des 158 cibles en dépendent : non relevé) ; le glyphe « × » dans des titres existants ;
  ce que désignent « les 8 signatures ». ⇒ **Coût relevé en plus** : `neutralize-rang23.py` (5 cibles, titres déjà
  déclarés en 7ᵉ champ) entre dans les harnais que R1 corrige.
  ⛔ **DÉCISION DU RELECTEUR (chat), DÉLÉGUÉE PAR KO LE 23/09/2026 (D303) — R1 SUR LE CHEMIN DE L'ARGENT :**
  1. **tant que le harnais concerné n'est pas corrigé, une garde n'est prouvée que par une neutralisation dont on a
     LU l'échec : tests collectés > 0 ET assertion en échec.** *Motif* : « un code de sortie non nul, seul, ne prouve
     rien » ;
  2. ⇒ **LA CORRECTION DE R1 DANS LES HARNAIS DU CHEMIN DE L'ARGENT BLOQUE LA LEVÉE DU DRAPEAU DES PAIEMENTS**
     (`PAYMENTS_ENABLED`) — aux côtés de F8. ~~Le reste de R1 (harnais hors du chemin de l'argent) reste **à ordonner
     par Ko**.~~ ⛔ *(D304 : plus de « reste » — la portée de R1 couvre les **vingt**, décision 4 ; Ko l'a ordonné au rang 23.)* ⛔ *(D313 : la portée est une
     **règle** — ci-dessus.)*
  ⚠ **RELEVÉ EN LECTURE SEULE, DEMANDÉ PAR KO — sans conclusion sur les certifications passées** (pièces :
  `docs/preuves/D303/releves/verdicts-harnais*`, `fichiers-mutes-par-harnais*`, `journaux-sortie-echec*`) :
  - **27 harnais** `neutralize-*.py` au dépôt. **5** jugent sur la sortie — code ≠ 0 **et** signature attendue sur
    une ligne d'échec (`404`, `argon2`, `budgets`, `horizon`, `maxprice`) ; **2** comptent les tests collectés puis
    jugent au code (`act-plafonds`, `horloge`) ; **20 jugent par le SEUL code de sortie** : `available-on-api`,
    `available-on`, `b7`, `booking-status`, `e3d1-s8`, `journey`, `r4`, `s9`, `s10a`, `s10b`, `s11a`, `s11b`,
    `solid-s1` à `solid-s7`.
  - **Parmi les 20, ceux qui mutent un fichier que D187, D302 ou le cadrage du rang 23 placent sur le chemin de
    l'argent** : `e3d1-s8` (`payments/`, migration d'unicité de l'intention), `s11b` (`booking-charge.ts`),
    `solid-s4` (`pricing-engine.ts`), `solid-s5a` (`payments/`), `solid-s5b` (`booking-locks.prisma.ts`),
    `solid-s3` (`booking-transitions.ts`, `quote-transitions.ts`), `s10b` et `booking-status`
    (`quote-store.prisma.ts`). ⚠ **Liste dérivée par la session, pas énumérée par la décision** — ~~à arrêter par le
    relecteur.~~ ⛔ *(D304 : **arrêtée** — portée de R1 = les vingt, décision 4. Pour la FORME DE REVUE, la carte de la
    règle, pièce datée, retrouve ces huit et **ajoute `r4`** — il mute deux migrations de statut du devis, branche
    (2) ; `s11a`, `solid-s1`, `s10a`, `solid-s6` y sont ~~**en doute, au relecteur**~~ : `docs/preuves/D304/carte-chemin-argent/tri.txt`.)*
    ⛔ *(D307, 25/09/2026 : **TRANCHÉS** — principe du relecteur, « un harnais se classe par ses cibles, jamais par les
    fichiers qu'il cite » : `solid-s6` **DEDANS** (décision du relecteur : il garde le terrain de F6) ; `s11a`,
    `solid-s1`, `s10a` **DEHORS** par leurs cibles (classés par la session, preuve : `docs/preuves/D307/carte/`). ⇒ Harnais
    du chemin de l'argent à `94f45e2` : `booking-status`, `e3d1-s8`, `r4`, `s10b`, `s11b`, `solid-s3`, `solid-s4`,
    `solid-s5a`, `solid-s5b`, `solid-s6`, et `rang23`. ~~La portée de R1 (les vingt + les neufs) ne change pas.~~)* ⛔ *(D313 : elle a changé — une **règle**,
    décision du relecteur, ci-dessus.)*
    ⛔ *(D311, 26/09/2026 — décision du relecteur (chat), déléguée par Ko : **S11a-7 et S11a-11 sont DEDANS** (branches
    (5) et (6) de la règle de portée) ⇒ **`s11a` entre dans la portée de R1 pour ces deux cibles**, et la prochaine
    certification les compte du côté du chemin de l'argent. ⚠ Constat : `available-on-api`, nommé dans les vingt, est hors
    du chemin par ses cibles — au relecteur, reports de D311.)* ⛔ *(D313 : **tranché** — il sort de la portée.)*
  - ⛔ **`neutralize-e3d1-s8.py` DIT LE CONTRAIRE DE CE QU'IL FAIT** : son en-tête promet « une cible ne compte que si
    le code de sortie est non nul ET que le titre attendu apparaît sur une ligne d'échec » ; sa boucle fait
    `codes = {m: lancer(m)[0] …}` — la sortie est jetée. C'est le harnais des cibles E1–E5 de D255.
    ⛔ *(D304 — **ANNOTÉ, décision 4 du relecteur : l'en-tête promet une lecture que la boucle ne fait pas ; la
    correction vient avec R1.** Confirmé à `2b9f8d5`. ⚠ Le fichier lui-même n'est **pas** touché par D304 — lot
    documentaire, qui n'écrit que dans les `.md` d'autorité et `docs/preuves/` ; toucher un harnais le ferait compter
    (D283). Sa signature `lancer(nom: str) -> int` rend un tuple : même lot.)*
  - **Les journaux de certification ne conservent pas, par cible, la sortie qui montre l'assertion en échec** :
    **85** journaux de campagne versés (`docs/preuves/*/campagnes/`, `*/passe/`), **1 219** lignes, **666** lignes
    « ✓ » ; **0** porte un marqueur d'échec Vitest (croix ou `FAIL` sur une ligne de spec, `AssertionError`,
    `expected … to`, `Tests N failed`) — calibration deux bras. Chaque cible y tient en une ligne
    « ✓ <cible> [mesure] ».
  ⛔ *(D325, 04/10/2026 : **R1 RESTE EN PAUSE** — Ko : « le paiement par carte via Chargily (E3), avec R1 qui le précède ». R1 est le premier lot à la reprise d'E3 ; la pause ne
  garde que ces deux-là.)*
- [ ] **[API]** **audit SOLID 09/09 · F3 — un jeton de réinitialisation se consomme deux fois ; même forme sur la
  vérification d'e-mail et le changement d'e-mail** (P1 de l'audit ; l'audit sécu le reprend en P1). **OUVERT à
  `HEAD`, les trois** : `AuthService.resetPassword`, `AuthService.verifyEmail` et `AccountService.confirmEmailChange`
  lisent le jeton (`findFirst`, `usedAt: null`) **avant** la transaction, puis le consomment par
  `update({ where: { id } })` **sans** `usedAt: null`. Reset reproduit par l'audit ; les deux autres relevés au
  source par l'audit et confirmés ici par symbole. ⚠ **Contredit l'entrée ✅ de `POST /auth/reset-password`**
  (section 5.1) — **annotée** après confrontation.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; `auth.service.ts`, `account.service.ts` et leurs
  mesures d'intégration (deux consommations concurrentes, PostgreSQL réel) ; e2e exigée (auth) ; cadrage chemin de
  l'argent : non ; migration : aucune nommée ; dépendance : non ; mord sous concurrence.
- [ ] **[API]** **audit SOLID 09/09 · F4 — l'approbation d'une suppression de compte peut agir sur une demande
  annulée ; le refus admin a la même forme** (P1 de l'audit). **OUVERT à `HEAD`** : `AccountDeletionService.approve`
  et `.reject` lisent la demande par `loadPending` **avant** d'écrire, puis écrivent `update({ where: { id } })`
  sans condition `PENDING` — alors que `cancel` est un check-and-set (`updateMany`, `status: "PENDING"`). Relevé
  au source par l'audit, sans sonde ; l'audit sécu le rappelle. Même famille que F1.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; `account-deletion.service.ts` et sa mesure
  d'intégration ; e2e exigée (auth) ; cadrage chemin de l'argent : non ; migration : non ; dépendance : non ; mord
  sous concurrence.
- [x] **[API]** **audit SOLID 09/09 · F5 — une annulation client contourne le motif exigé** (P2 de l'audit ; même
  famille que F1). **OUVERT à `HEAD`** : `BookingsService.cancelAsClient` décide par `decideBookingTransition` sur
  un statut lu **avant**, puis écrit par `transitionStatus(…, allowedFrom(CANCEL_AS_CLIENT), …)`, qui admet **les
  deux** statuts de départ — un `PENDING` devenu `ACCEPTED` entre-temps s'annule sans motif. Reproduit par l'audit.
  ⇒ ~~**À ordonner par Ko.**~~ ⛔ **ORDONNÉ PAR KO AU RANG 23 LE 23/09/2026 (D303)**, avec F1, F2 et F6 ; la forme de
  revue ratifiée s'y applique (décision du relecteur). Cadrage : `ZWADJ_CONTINUITE.md`, « ⛔ CADRAGE DU RANG 23 ».
  ⇒ **COÛT** : code API (compte) ; `bookings.service.ts`, et `booking-transitions.ts` si la
  condition y passe ; mesure d'intégration ; e2e exigée (concurrence) ; cadrage chemin de l'argent : ~~non posé par
  le relecteur~~ ⛔ *(D304 : **oui** — « F5 relève du (2) », note du relecteur sur la règle de portée, décision 3)* ;
  migration : non ; dépendance : non. ⛔ *(D304 : ordre arbitré par Ko — **23a**, avec F1.)*
  ⛔ **(D305, 25/09/2026) CODÉ AU SOUS-LOT 23a** : le contrôle d'avant transaction a disparu ; l'écriture porte la règle
  du motif (`writableFrom`, fonction pure de `booking-transitions.ts`) ; sur un compte à 0, la relecture ne choisit
  que le code — **400 `cancelReasonRequired`** (décision du relecteur). Rouge et vert sur PostgreSQL réel ; cibles
  R23-F5-a, -b, -c, échecs LUS. ~~**Reste ouvert** jusqu'à la session adverse, le relecteur et la certification.~~
  ⛔ *(D307, 25/09/2026 : session adverse **faite** (D306), relecteur **reçu** — comportement accepté. **Reste ouvert
  jusqu'à 23a-2** (C1 à C5, dont C2, C4, C5 portent sur F5) **et la certification** qui clôt le rang 23.)* ⛔ *(D308 :
  23a-2 **fait** — reste ouvert jusqu'à la **certification**.)* ⛔ *(D310 : la certification a eu lieu et a **ÉCHOUÉ** — reste ouvert.)* ✅ *(D314, 26/09/2026 : la seconde certification
  est **PASSÉE** — marque posée, D305 et D308 en font partie ; **close**.)*
- [ ] **[API]** **audit SOLID 09/09 · F7 — les notifications de réservation en arabe partent en français** (P2 de
  l'audit). **OUVERT à `HEAD`** : `booking-notification-input.ts` compare `locale === "AR"`, alors que l'énuméré
  `Locale` du schéma est `fr` / `ar` ; et `booking-notification-input.spec.ts` **attend** `["ar", "fr"]` — le test
  entérine le défaut. Reproduit par l'audit.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; le module et sa spec, corrigés ensemble ; e2e : non ;
  cadrage chemin de l'argent : non ; migration : non ; dépendance : non ; mord à chaque notification d'un compte `ar`.
  ⛔ *(D320 : **point du chemin de l'argent « F7 » nommé par Ko (D318)** — « B:3053 » dans la table de D315 (ligne de cette
  entrée à `ffd32e9`), classé **branche 6** (S11a-11) ; s'ouvre seul, sur son arbitrage, **sous la méthode renforcée** — le
  « cadrage chemin de l'argent : non » ci-dessus date d'avant D311, qui a fait entrer la notification dans le chemin. La
  pause tient. Renvoi : `AGENTS.md`, point E3.)*
  ⛔ *(D325, 04/10/2026 : **SORT DE LA PAUSE** — Ko, mot pour mot : « Le chemin de l'argent en pause, c'est seulement le paiement par carte via Chargily (E3), avec R1
  qui le précède. Tout le reste sort de la pause : F7, la gestion des devis, l'expiration des demandes, B:728, 23b, 23c, le PDF de l'acompte. » ⇒ cette entrée **n'est plus
  bloquée par la pause** ; elle **attend le rang** que Ko lui donnera ; la méthode se décide **par ce que le point touche** (décision du relecteur de D325 : méthode renforcée,
  bloc D325).)*
- [ ] **[API]** **audit SOLID 09/09 · A1 — des contrats de persistance exprimés en types Prisma.** **OUVERT à `HEAD`,
  aux contrats que l'audit NOMME** : `booking-locks.types.ts` (`BookingRow = Prisma.BookingGetPayload`, et
  `transition` qui prend un `Record<string, unknown>` que l'adaptateur coule en
  `Prisma.BookingUpdateManyMutationInput`) ; `BookingsService.transitionStatus` (même type Prisma) ;
  `venue-store.types.ts` (`Prisma`, et `RULE_SELECT` importé **à l'exécution** depuis `pricing-rules.service`) ;
  `quote-store.types.ts` (`QuoteRow = Prisma.QuoteGetPayload`, `lines: Prisma.InputJsonValue`).
  ⛔ **D258 — LE COMPTE D'IMPORTS NE JUSTIFIE RIEN** : « 19 fichiers de service sur 25 importent `PrismaService` »
  est le chiffre **de l'audit**, et la tâche ne le vise pas ; elle vise ces contrats. L'audit note lui-même que
  l'exception de `BookingRow` est documentée à dessein.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; les quatre contrats et leurs adaptateurs ; e2e exigée
  (réservations) ; cadrage chemin de l'argent : oui pour `booking-locks` et `transitionStatus` ; migration : non ;
  dépendance : non.
- [ ] **[API]** **audit SOLID 09/09 · A5 — le contrat d'événements reste concret : un contrat « publish-only ».**
  **OUVERT à `HEAD`** : `domain-events.ts` tire ses charges utiles des types de `booking-notifications.service` et de
  `visit-notifications.service` ; les services dépendent de la classe `DomainEvents` et construisent eux-mêmes les
  destinataires — F6 en est la conséquence pratique, selon l'audit.
  ⇒ **À ordonner par Ko** (lié à F6, bloquant d'E3d : la correction de F6 peut passer par lui). ⇒ **COÛT** : code
  API (compte) ; `domain-events.ts`, les services émetteurs, `notification-subscriptions.ts` ; e2e exigée ;
  cadrage chemin de l'argent : oui si F6 passe par lui ; migration : non ; dépendance : non.
- [ ] **[OUTIL]** **audit SOLID 09/09 · garde d'architecture sur les modules purs** (« a small dependency guard for
  designated pure modules and port contracts », section « Database and tooling observations »). **Non
  confrontable comme défaut** : c'est une recommandation. Aujourd'hui la pureté des modules du chemin de l'argent
  (D187 : `payment-intent.ts`, `pricing-engine`, `booking-charge.ts`) tient par leurs specs et par la relecture.
  ⇒ **À ordonner par Ko — APRÈS A1** (ordre donné par Ko). ⇒ **COÛT** : code — test ou règle de lint (compte) ;
  e2e : non ; migration : non ; dépendance : aucune si la garde est un test.

### À ordonner par Ko — audit sécurité du 09/09

- [ ] **[API]** **audit sécu 09/09 · journaux — jeton dans le chemin de verify-email, `Set-Cookie` sortant, adaptateur
  e-mail de dev en production** (P1 de l'audit). **OUVERT à `HEAD`** : `AppModule` ne masque que
  `req.headers.authorization` et `req.headers.cookie` ; `AuthController` expose `@Get("verify-email/:token")` — le
  jeton est dans l'URL journalisée ; le `Set-Cookie` des réponses n'est pas masqué ; `EmailModule` lie
  `DevLoggerEmailSender` **sans condition** (un seul `useClass`, aucun `NODE_ENV`). Sondes de l'audit (pino-http
  installé ; `NODE_ENV=production` pour l'adaptateur).
  ⛔ **CE QUI NE SE ROUVRE PAS — D294** : le jeton clair dans le journal de **DEV** est arbitré — ce journal est le
  seul endroit où il existe, le faire taire rendrait vérification et réinitialisation inachevables en dev. **La
  tâche porte sur l'adaptateur de dev lié sans condition EN PRODUCTION**, et sur la redaction des journaux HTTP.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; `app.module.ts`, `email.module.ts`, et un vrai
  fournisseur (8.1 « Integrate transactional email provider », annotée) ; e2e exigée (auth) ; cadrage chemin de
  l'argent : non ; migration : non ; dépendance : **oui** si un fournisseur réel entre ; **ne mord qu'en
  production** (en dev, D294).
- [ ] **[API]** **audit sécu 09/09 · invariants de production au démarrage** (P1 de l'audit). **OUVERT à `HEAD`** :
  `validateEnv` n'exige en production que la **présence** de `PROD_REQUIRED_EXPLICIT` (`CLIENT_URL`, `PRO_URL`,
  `AUTH_COOKIE_SECURE`, `GOOGLE_CLIENT_ID`, `PAYMENTS_ENABLED`) — `AUTH_COOKIE_SECURE=false` passe ;
  `CLIENT_URL`/`PRO_URL` en `http://` passent ; `CORS_ORIGINS` n'y figure pas et retombe sur
  `http://localhost:3000,http://localhost:5173` ; `DATABASE_URL` n'impose pas TLS ; `main.ts` porte une **note**
  « activer trust proxy », aucune configuration. Sondes de l'audit (Secure=false en production).
  ⚠ **`THROTTLE_*` hors schéma est une DÉCISION ÉCRITE (D128)**, pas un oubli : l'audit demande des valeurs
  **valides** — à arbitrer contre D128, pas à corriger d'office.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; `config/env.ts`, `main.ts`, et `auth.throttle.ts` si
  D128 bouge ; e2e exigée (auth : le cookie) ; cadrage chemin de l'argent : non ; migration : non ; dépendance :
  non ; **ne mord qu'en production**. Existant : PHASE 17 « Define env var schema per environment », annotée.
- [ ] **[INFRA]** **audit sécu 09/09 · dépendances** (P1 de l'audit). **REJOUÉ LE 23/09/2026** — pièces
  `docs/preuves/D302/dependances/`. ⚠ **La commande exacte de l'annexe ÉCHOUE avec le pnpm du dépôt** (10.34.4,
  épinglé) : `Unknown options: 'fetch-retries', 'fetch-timeout'` — code 1 **sans aucun avis**, l'auditeur avait
  pnpm 11.19.0. Rejouée **sans ces deux options** : **55 avis, 53 GHSA distincts — 2 critiques, 30 élevés,
  21 modérés, 2 faibles**, recomptés sur les avis ; ⚠ le compteur de l'outil (`metadata`) dit **31** élevés : écart
  de un entre l'outil et ses propres avis, écrit tel quel. Mêmes 17 paquets que l'annexe, mêmes comptes par paquet.
  **Versions RÉSOLUES aujourd'hui** (lockfile, inchangé depuis l'audit) : next 15.5.20 · multer 2.1.1 · sharp
  0.35.3 (API) et 0.34.5 (Next) · react-router 7.18.1 · hono 4.12.28 · fast-uri 3.1.3 · brace-expansion 1.1.15 et
  5.0.7 · postcss 8.4.31 et 8.5.16 (8.4.31 seule signalée) · @hono/node-server 1.19.11 · browserslist 4.28.5 ·
  js-yaml 4.3.0 · mysql2 3.15.3 · nanoid 3.3.15 · qs 6.15.3 · baseline-browser-mapping 2.10.42 · deepmerge-ts 7.1.5
  · valibot 1.2.0. **Aucun changement de dépendance dans ce lot.**
  ⚠ **Ajout (audit sécu, contrôle 22 — Ko ne le listait pas)** : dans `image-pipeline.ts`, `sniff` appelle
  `sharp(input).metadata()` **avant** de confronter le format à `ACCEPTED_IMAGE_FORMATS` ; l'audit en **déduit**
  qu'un refus après cette lecture ne prouve pas que le parseur signalé n'a pas touché les octets. Ouvert à `HEAD`.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : **dépendances** (manifestes et lockfile) ; code si la lecture de `sharp` est
  réordonnée ; les six portes et l'e2e (build, téléversement) ; cadrage chemin de l'argent : non ; migration :
  non. Existant : PHASE 13 « Dependency vulnerability scanning in CI », annotée.
- [ ] **[INFRA]** **audit sécu 09/09 · base** (P1 de l'audit, en partie). **OUVERT à `HEAD`** : aucune sauvegarde
  automatique ni restauration testée au dépôt (PHASE 19, annotée) ; `docker-compose.yml` publie `5432:5432` et crée
  la base par `POSTGRES_USER: zwadj`, superutilisateur de l'image selon l'audit (source S5) — pas de rôle de
  migration distinct du rôle applicatif.
  ✅ **LE MONTAGE PG18 DE CE P1 EST CLOS PAR D292** (`49f3ace`, 13/09/2026) : le volume nommé monte sur
  `/var/lib/postgresql` ; `db:down` est sans effet sur les données, mesuré (section D292). L'audit l'avait relevé
  par rapprochement de la documentation, sans Docker ; l'incident de D292 l'a démontré.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : infra ; `docker-compose.yml` — **il COMPTE** (D292 : il peut dégrader
  `test:int`) ; rôles SQL à cadrer (`migrate dev` interdit) ; un test de restauration ; e2e : non ; cadrage chemin
  de l'argent : non ; sauvegardes et rôles **ne mordent qu'en production** ; le port publié vaut pour le poste.
- [ ] **[SÉCU]** **audit sécu 09/09 · divers — cinq constats, chacun à ordonner par Ko :**
  1. **`.env.production` et `.env.staging` non ignorés** — `.gitignore` couvre `.env`, `.env.local`, `.env.*.local`.
     Ouvert. **COÛT** : 1 fichier, `.gitignore` — hors exemption D292, **il compte** ; ne mord qu'au premier tel
     fichier créé.
  2. **Limiteur en mémoire derrière un proxy** (P2 de l'audit) — stockage du processus (`app.module.ts` :
     « suffisant mono-instance »), confiance du proxy non configurée (`main.ts`, note). Ouvert. ⚠ **Ajout** :
     `@SkipThrottle` se trouve dans **cinq** fichiers de contrôleurs à `HEAD` (`health`, `media`, `referentials`,
     `availability`, `venues-public`) ; l'audit n'en nommait que deux (médias, health). **COÛT** : code API
     (compte) ; dépendance si le stockage devient partagé ; ne mord qu'en production. Existant : PHASE 13 « Global +
     per-endpoint rate limiting », annotée.
  3. **MFA admin** (contrôle 12, « absent ») — aucun TOTP ni WebAuthn. Ouvert. Existant : 23.6 « MFA/2FA for admin »,
     annotée. **COÛT** : code API et front, e2e exigée (auth), dépendance probable.
  4. **Énumération par `EMAIL_ALREADY_USED`** à l'inscription et au changement d'e-mail (contrôle 26, « partiel »)
     — **choix produit** (Lot 1 : 409 tranché par la contrainte). Existant : entrée ✅ de 5.1, annotée. **COÛT** :
     décision produit d'abord ; code API ensuite, e2e exigée (auth).
  5. **Pages CGU et confidentialité vides** (« Bientôt disponible ») et **version d'acceptation non transmise** —
     `register-form.tsx` exige la case, l'API ne la reçoit pas (« contrat Lot 1 »). Ouvert. → PHASE 14, annotée.
     **COÛT** : texte juridique (hors code) ; code client et API pour la version, **contrat d'API** (à demander
     avant, `CLAUDE.md`) ; migration si la version se stocke.

### Ajoutés — constats des audits que la liste de Ko ne nommait pas

- [ ] **[API]** **audit sécu 09/09 · conformité — l'anonymisation laisse les instantanés de contact des
  réservations.** **OUVERT à `HEAD`** : `AccountDeletionService.approve` anonymise l'utilisateur, archive les salles
  et consomme les jetons — **aucune écriture sur `bookings`** (0 mention de `booking` dans le service). L'audit :
  l'étiquette ANONYMIZED « ne suffit pas à rendre tout le jeu de données anonyme » ; une conservation peut être
  légitime si elle est justifiée et bornée. Existant : PHASE 14 « Reconcile soft-delete vs erasure », annotée.
  ⇒ **À ordonner par Ko** (décision de conservation d'abord). ⇒ **COÛT** : décision juridique ; code API (compte) ;
  migration possible ; e2e exigée (auth).
- [ ] **[API]** **audit sécu 09/09 · sessions — aucun plafond absolu de durée de session** (contrôle 9). **OUVERT à
  `HEAD`** : la rotation du refresh recalcule `expiresAt` à `REFRESH_TOKEN_TTL_DAYS` (30 par défaut) — « fenêtre
  GLISSANTE » écrit le code — et aucun plafond absolu n'existe (0 occurrence). Voisin de D4 (entrée de 5.1bis,
  annotée) : D4 assume la fenêtre d'un access token ; **ceci est autre chose**, la durée totale d'une session.
  ⇒ **À ordonner par Ko.** ⇒ **COÛT** : code API (compte) ; migration probable (date d'origine de la session) ;
  e2e exigée (auth).
- **Rattachés à des entrées existantes, sans entrée neuve** : **audit SOLID 09/09 · A2** (reste : `create`,
  `QuotesService`, `AuthService`) et **· A4** (`WalkinJourney`) → S12 à S14 et « F2 — décomposition » du 22/08,
  annotées.
- **Non confrontables au dépôt** (hébergement, exploitation) : WAF et DDoS (contrôle 6), chiffrement au repos (23),
  alerting (28). **Pas d'entrée** : l'audit les déclare lui-même « non vérifiables » depuis l'archive.
- **Non repris en entrée, et l'audit le dit lui-même** : RLS (contrôle 19 — « ne doit pas être ajoutée
  mécaniquement ») ; le `console.error` de rendu de `GuardedSection` (contrôle 25, « globalement présent »).
### Trouvaille de la session D302 — PAS un constat des audits (sortie de la sous-section ci-dessus par D303)

⛔ *(D303, 23/09/2026, consigne de Ko : cette entrée était rangée sous « Ajoutés — constats des audits » ; c'est une
trouvaille de la session D302, pas un constat d'audit. Elle quitte cette sous-section, à la même place du fichier.)*

- [x] ~~**[DOC]** **Le point 10 de la méthode renforcée d'E3 prescrit un contrôle de provenance de l'ère des
  archives** — « `diff` contre le zip livré », `git apply --check`. Depuis la bascule Claude Code (D266), le contrôle
  de provenance est l'énumération des fichiers attendus (`CLAUDE.md`). Croisé par ce lot en annotant ce point,
  **non corrigé**. ⇒ **À ordonner par Ko** — mais le cadrage d'E3 le lira. ⇒ **COÛT** : documentaire (ne compte
  pas) ; 1 fichier, `ZWADJ_CONTINUITE.md`.~~ ✅ **CLOSE LE 23/09/2026 (D303)** — décision du relecteur (chat),
  déléguée par Ko : le point 10 est réécrit (SHA de départ rapporté ; `git diff` depuis lui limité aux fichiers du
  cadrage ; aucun fichier non suivi hors `a-verser/`). `ZWADJ_CONTINUITE.md`, « ⛔ E3 — MÉTHODE RENFORCÉE », point 10.

## Reports du 22/09/2026 — lot documentaire hors rang (D301)

⛔ *(D302, 23/09/2026 : « hors rang » rejeté par Ko — aucun lot hors de l'ordre des rangs ; D301 est le **rang 21**,
rétroactivement. Titre daté, non réécrit.)*

⚠ **Lot DOCUMENTAIRE : ce qu'il a croisé se RAPPORTE ici.** Détail : section D301 de `ZWADJ_CONTINUITE.md`.
⇒ **Traitée par ce lot, ailleurs dans ce fichier** : l'entrée `[INFRA][P3]` du 10/09 sur le compte des `node`
(annotée : la clause de disqualification qui s'y adossait est retirée).

### ⛔ Ouverts, mesurés, NON corrigés

- **[INFRA]** ~~[P3]~~ ⛔ **L'ÉCHANTILLONNEUR NE NOMME RIEN PENDANT LA FENÊTRE — OUTILLER L'INVENTAIRE, POUR QUE « PROCESSUS
  ÉTRANGER » REDEVIENNE MESURABLE.** Ko a réduit le point 7 du critère à ce qui se mesure (D301) : un creux avec
  `chrome` > 0 disqualifie la fenêtre ; les autres processus étrangers ne sont pas mesurés pendant la fenêtre —
  **limite déclarée**. `neutralisation/echantillonneur-etat-machine.ps1` relève `node`, `chrome` et `nb_proc`,
  **sans nom ni ligne de commande** (section D300, constat n°4) ; la sonde nomme les processus au-dessus de son seuil,
  mais seulement aux relevés qui ENCADRENT une mesure. ⇒ **À faire** : un inventaire nommé à chaque échantillon,
  **calibré sur ses deux bras** (D286) — un étranger lancé exprès pendant une mesure doit sortir, une mesure seule
  ne doit rien sortir d'étranger. ⇒ Alors seulement la clause pourra se réécrire, et c'est à Ko de le décider.
  ⛔ **C'est du code de `neutralisation/` : le lot qui le fera COMPTE** (Ko). ~~⚠ **Priorité posée par la session**,
  alignée sur l'entrée voisine du 10/09 ; elle appartient à Ko.~~ ⚠ **Voisine, pas doublon** : l'entrée
  `[INFRA][P3]` du 10/09 veut **classer** les `node` (observateur ou worker) ; celle-ci veut **nommer** tout ce qui
  tourne. Un même relevé servirait les deux.
  ⛔ **FORME DE KO (D302, 23/09/2026) : ce report passe à la forme des entrées neuves — sa priorité est retirée.**
  ⇒ **BLOQUE : rien dans le critère courant — donc « à ordonner par Ko ».** Vérifié le 23/09/2026 : après D301,
  **aucune règle de certification ne dépend d'un inventaire EN VOL**. Une en dépend **DEVANT chaque mesure** — le
  point 2 du critère du rang 9 (« l'état machine ET son INVENTAIRE NOMMÉ relevés devant chaque mesure ») — et
  celui-là existe : la sonde l'imprime (`neutralisation/sonde-etat-machine.ps1`, section « INVENTAIRE > 150 Mo » ;
  pièce relevée `docs/preuves/D299/passe/rang19-p2-sonde-avant-e2e.txt`). Cet outillage ne débloquerait que la
  **réécriture** de la clause « processus étranger » du point 7, qui appartient à Ko.
  ⇒ **COÛT** : **code** (`neutralisation/`, il **compte**) ; 1 fichier, `neutralisation/echantillonneur-etat-machine.ps1`,
  avec son en-tête et sa calibration à deux bras (D286) ; pas d'e2e, pas de cadrage chemin de l'argent, pas de
  migration, pas de dépendance ; ne mord qu'en certification, sur le poste de Ko.

## Reports du 22/09/2026 — rang 20, l'ordre des rangs sort de la section D270 (D300)

⚠ **Lot DOCUMENTAIRE : ce qu'il a croisé se RAPPORTE ici.** Détail : section D300 de `ZWADJ_CONTINUITE.md`.
⇒ **Traitées par ce lot, ailleurs dans ce fichier** : l'entrée `[DOC][P2]` de D299 (fermée), l'entrée
`[DOC][P1]` du 11/09 sur la distance du pointeur (annotée, **reste ouverte**), l'entrée `[INFRA][P3]` du 10/09
sur le compte des `node` (annotée : la règle du point 7 s'y adosse).

### ⛔ Ouverts, mesurés, NON corrigés

- **[DOC][P3]** ⚠ **« ⇒ POURQUOI (b) ET PAS (a) » SE LIT SOUS LE RANG COURANT, SÉPARÉ DE SON RANG 17.** Ce
  paragraphe de l'ordre des rangs — écrit le 16/09 par D294 (`git blame` : `16ca01a`) — justifiait la forme
  (b) des budgets, **candidat du rang 17**. Les lignes des rangs 17 à 21 se sont insérées **au-dessus de lui**,
  une par lot (D295 → D300) : il suit aujourd'hui « RANG 21 : EN ATTENTE D'ARBITRAGE DE KO » ⛔ *(D302, 23/09/2026 :
  il suit désormais la ligne « RANG 23 : EN ATTENTE » et la décision due à Ko sur les étiquettes P0-P3 — le défaut
  s'aggrave d'un paragraphe, il ne change pas de nature ; non corrigé, ce lot n'y touche pas)* ⛔ *(D303, 23/09/2026 :
  il suit désormais « RANG 24 : EN ATTENTE D'ARBITRAGE DE KO », puis la même décision due à Ko — même défaut,
  toujours non corrigé)* ⛔ *(D315, 26/09/2026 : il suit désormais « RANG 25 : EN ATTENTE D'ARBITRAGE DE KO » — même défaut,
  non corrigé ; ce lot n'y touche pas)* ⛔ *(D316, 26/09/2026 : il suit désormais l'arbitrage du rang 25 et « RANG 26 : EN
  ATTENTE D'ARBITRAGE DE KO » — même défaut, non corrigé ; ce lot n'y touche pas)* ⛔ *(D317, 27/09/2026 : il suit
  désormais l'arbitrage du rang 26 et « RANG 27 : EN ATTENTE D'ARBITRAGE DE KO » — même défaut, non corrigé ; ce lot
  n'y touche pas)* ⛔ *(D319, 01/10/2026 : il suit désormais la clôture du rang 27 et « RANG 28 : EN ATTENTE
  D'ARBITRAGE DE KO » — même défaut, non corrigé ; ce lot n'y touche pas)* ⛔ *(D320, 01/10/2026 : il suit désormais
  l'arbitrage et la clôture du rang 28, les décisions dues à Ko de D320 et « RANG 29 : EN ATTENTE D'ARBITRAGE DE KO » —
  même défaut, non corrigé ; ce lot n'y touche pas)* ⛔ *(D321, 01/10/2026 : il suit désormais l'arbitrage du rang 29 et
  « RANG 30 : EN ATTENTE D'ARBITRAGE DE KO » — même défaut, non corrigé ; ce lot n'y touche pas)* ⛔ *(D322, 02/10/2026 : il suit désormais l'arbitrage du rang 30 et « RANG 31 : EN ATTENTE D'ARBITRAGE DE KO » — même défaut, non corrigé ; ce lot n'y touche pas)* ⛔ *(D323, 04/10/2026 : il suit désormais l'arbitrage du rang 31 et « RANG 32 : EN ATTENTE D'ARBITRAGE DE KO » — même défaut, non corrigé ; ce lot n'y touche pas)* et **se lit comme
  le motif du rang courant**. Même famille, juste en dessous : « ⚠ ET « SUIVANT » VOULAIT DIRE LE RANG 13 » et
  « CETTE LIGNE EST LA RÈGLE… », qui visent une ligne « rang suivant » écrite plus haut, et dont les
  insertions des rangs suivants les ont éloignées.
  ⇒ **Non corrigé par D300, et c'est délibéré** : le lot DÉPLACE l'ordre à l'octet — réordonner son intérieur
  serait un autre lot, et effacerait la preuve d'empreinte. ⇒ **Remède possible, NON arbitré** : garder les
  paragraphes de motif hors de la chaîne des rangs, pour qu'un rang ajouté ne s'intercale plus entre un motif
  et son rang. C'est une décision de **FORME** ; elle appartient à Ko.

## Reports du 21/09/2026 — rang 19, certification des rangs 17 et 18 (D299)

⚠ **UNE CERTIFICATION NE CORRIGE RIEN.** Ce qui est croisé se **rapporte** ici. Détail : section D299 de
`ZWADJ_CONTINUITE.md`.

### ⛔ Ouverts, mesurés, NON corrigés

- **[INFRA][P3]** ⚠ **LE TRI DIFFÉRENTIEL N'EST PAS DANS L'INSTRUMENT.** La règle de Ko (critère, point
  10) exige de trier au contexte toute alerte absente de la sortie scellée précédente ; `audit-secrets.py`
  ne compare rien. D299 le fait par une **procédure versée** (`docs/preuves/D299/outils/alertes-nouvelles.py`)
  parce qu'une certification ne peut pas porter de code. ⇒ **À intégrer à l'instrument au prochain lot de
  code qui en a l'usage** — avec la même contrainte : **ne recopier aucun contexte** hors de la sortie
  scellée, sans quoi le tri produit un écho.
- **[INFRA][P2]** ⛔ **L'ÉCHANTILLONNEUR PERD SES ÉCHANTILLONS EN SILENCE QUAND SON JOURNAL EST TENU.**
  Mesuré le 21/09/2026 (passe 1 du rang 19) : un `tail -f` sur `rang19-etat.csv` fait lever `Add-Content`
  (`echantillonneur-etat-machine.ps1`, l. 184) **à chaque cadence** — 62 fois — et l'instrument **continue
  sans écrire** : rien ne s'affiche sur la console de la passe, seul le trou le révèle à la clôture. Une
  certification a été perdue ainsi (section D299). ⚠ **Et son lecteur (`-Resume`) nomme « veille, gel, ou
  échantillonneur tué »** : la quatrième cause — **journal verrouillé** — n'y figure pas, ce qui enverrait
  chercher un défaut de machine. ⇒ **À corriger avec l'instrument** (code de `neutralisation/`, donc un lot
  qui compte) : écrire par un flux ouvert une fois avec partage en lecture, ou compter et **imprimer** les
  échecs d'écriture ; ajouter la cause au lecteur. **Contournement écrit** (`AGENTS.md`, notes du poste de
  Ko) : aucun lecteur sur ce journal pendant une fenêtre.
- **[INFRA][P3]** ⚠ **LE CONTRÔLE « 0 VALEUR RÉELLE » N'EST PAS DANS L'INSTRUMENT NON PLUS** — il fait foi
  (Ko), et il vit en procédure (`docs/preuves/D299/outils/aucune-valeur-reelle.py`), qu'il faut nommer à
  chaque fois avec le journal à contrôler. Même report, même lot.
- [x] ~~**[DOC][P2]** ⛔ **L'ORDRE DES RANGS VIT SOUS UN TITRE DE SESSION DATÉE — « ## Session du 31/08/2026 —
  D270 » —, ET TOUT OUTIL QUI CLASSE PAR TITRE `##` LE SAUTE.**~~ ⛔ **FERMÉE LE 22/09/2026 (D300) — ARBITRÉE PAR
  KO EN RANG 20 ET FAITE** : l'ordre a son titre, « ## ORDRE DES RANGS — QUEL lot vient ensuite », juste
  au-dessus des points d'entrée ; corps déplacé à l'octet (606 lignes, SHA-256 égal), renvoi daté à sa place
  d'origine, pointeurs courants mis à jour, passe D277 dans les deux sens (`docs/preuves/D300/`). ⇒ **Mesuré
  après coup, par un balayage qui ne connaît aucun titre** : la ligne « RANG 20 » de l'ordre, classée **DATÉE**
  avant le déplacement, est classée **COURANTE** après — le cas particulier de `verifier-marque.py` n'a plus
  d'objet. Barrée, pas effacée (D276). Texte d'origine :
  Mesuré à la passe D277 de la marque (22/09) :
  le vérificateur excluait les sections datées par leur titre, et a rendu **56** occurrences examinées au
  lieu de **92** — **le bloc le plus courant du fichier était hors champ**, et une interdiction courante
  (« (D298) Compteur à DEUX ») y restait non levée. Corrigé **dans la procédure** (sous-titre ramené par son
  texte : `docs/preuves/D299/passe-d277/verifier-marque.py`), **pas dans le fichier**.
  ⇒ **À ARBITRER PAR KO** : donner à l'ordre des rangs **son propre titre `##`** — un lot documentaire,
  mais qui déplace un bloc que chaque reprise lit en premier, et dont le nom est cité ailleurs
  (« section D270 ») : ⚠ une passe D277 dans les deux sens, sur ces renvois, en ferait partie.

## Reports du 21/09/2026 — rang 18, l'écho de l'audit de secrets (D298)

⚠ **Ce qui a été croisé en écrivant l'instrument se RAPPORTE ici.** Détail : section D298 de
`ZWADJ_CONTINUITE.md`.

### ⛔ Ouverts, mesurés, NON corrigés

- **[INFRA][P2]** ⛔ **L'AUDIT SANS ÉCHO N'ATTEINT PAS « ATTENDU 0 » — ET CE QUI RESTE CROÎT AUSSI, SANS
  ÊTRE DE L'ÉCHO.** Mesuré le 21/09/2026 par `neutralisation/audit-secrets.py` : **90** alertes avant les
  pièces de D298, toutes triées, **aucune fuite** — valeurs déjà présentes dans des fichiers suivis hors
  preuves. **Trois familles** : titres de tests recopiés dans les **rapports JSON** et les **journaux**
  `test:int` versés (59 pour D297 seul : 10 par rapport JSON d'`api`, 2 par rapport de `client`, 4 par
  rapport de `pro`, 1 par journal `test:int` — ex. « forgot-password : réponse CONSTANTE ») ; **outils
  qui nomment le motif qu'ils cherchent**, et leurs sorties (21 pour D294) ; pièces de D293 et de D291.
  ⚠ **Pourquoi c'est P2 et pas P3** : chaque lot qui verse un journal de portes ajoute au moins une
  alerte — **D298 lui-même : 90 → 92**, le même titre de test que D297 dans son journal `test:int`, et
  sa propre sortie de passe D277 qui recite la ligne du backlog décrivant le lien e2e. **Un « attendu 0 » jamais atteint apprend à ne
  plus lire le compte** (D275) — c'est l'argument même de Ko pour le rang 18, et il vaut ici aussi.
  ⇒ **NON CORRIGÉ, ET LA FORME N'EST PAS DÉCIDÉE** : les exclure par contenu serait une exclusion par
  le résultat, précisément ce que le rang 18 a refusé. ~~**À arbitrer par Ko.**~~
  ✅ **ARBITRÉ PAR KO LE 21/09/2026 (D299)** : « attendu 0 » visait la mauvaise quantité — **l'audit
  garantit l'absence de VALEURS, pas de mots** ; **pas de liste blanche** (audit tronqué) ; **toute alerte
  absente de la sortie scellée précédente se trie au contexte avant le commit** ; le contrôle « 0 valeur
  réelle sur N fichiers » **fait foi**. Écrit au critère (point 10) et au pointeur d'audit d'`AGENTS.md`.
  **Les 92 ne sont pas exclues** : elles restent imprimées, et seules les nouvelles se trient.

- **[INFRA][P3]** ⚠ **`mesure-budgets.py` ARRONDIT UN MINORANT AU PLUS PROCHE.** Ligne 417 :
  `{v - m_courant:.0f}` et `{v / m_courant:.1f}` impriment « ≥ 4962 » pour 4 961,67 et « ≥ 13.8× » pour
  13,785× — un « ≥ » arrondi vers le haut **rassure à tort**, fût-ce de 0,3 ms. Relevé par D298 en
  corrigeant la marge du rang 17 (point 2 de Ko). ⇒ Chiffre rectifié là où il engage une autorité (table
  du rang 17) ; `docs/preuves/D297/mesures/RECTIFICATION-D298.txt` posé **à côté** des pièces ;
  **instrument NON retouché** (précédent de D294, ratifié par Ko — D295). **Il se corrige au prochain lot
  qui en a l'usage**, avec la même règle pour tout « ≥ » : partie entière, jamais arrondi.
  ⚠ **(D299, 21/09/2026) LA RÈGLE EST ÉCRITE, L'INSTRUMENT NE L'EST PAS** : « un minorant s'arrondit vers
  le bas, un majorant vers le haut » vit dans `AGENTS.md`, bloc des instruments (Ko). **L'entrée reste
  ouverte** jusqu'au lot qui corrigera `mesure-budgets.py` avec sa pièce.

## Reports des 20 et 21/09/2026 — rang 17, lot de code des budgets (D297)

⚠ **Ce qui a été croisé en écrivant les budgets se RAPPORTE ici.** Détail : section D297 de
`ZWADJ_CONTINUITE.md`.

### Reports décidés, non oubliés

- **[MÉTHODE][P1]** ⛔ **TOUTE VALEUR DE `testTimeout` AUTRE QUE LA VALEUR EN VIGUEUR EXIGE LA SORTIE
  (i) — CONDITION DE KO, 20/09/2026 (D297).** La marge écrite au rang 17 est mesurée sur un
  **majorant** (test + hooks) : « un majorant suffit pour confirmer qu'une borne tient ; il ne suffit
  pas pour en choisir une nouvelle ». ⇒ Le jour où quelqu'un veut écrire autre chose que 5 000, il
  faut d'abord un instrument qui chronomètre la **seule fonction du test** — piste relevée par D296,
  **non vérifiée** : un runner réservé à la mesure (`runner.runTask`), la durée transportée par
  `task.meta`, que le reporter JSON recopie. ⚠ **La condition est aussi écrite dans le commentaire de
  chacune des quatre lignes**, là où la lira celui qui voudra la changer.

### ⛔ Ouverts, mesurés, NON corrigés

- **[MÉTHODE][P3]** ⚠ **LA RÈGLE DE N SE SATISFAIT D'UNE SEULE PASSE QUI NE DÉPLACE PAS LE MAXIMUM.**
  Mesuré le 21/09/2026 : **N = 2, 2, 1, 1** — deux suites ont convergé après **deux** passes comptées.
  C'est la règle arbitrée (x = 5 %, plafond 15) **appliquée à la lettre** ; mais le maximum est un
  **extremum**, et une passe calme ne dit rien de la suivante. ⚠ **Aucune décision n'en dépend
  aujourd'hui** : (b) écrit la valeur en vigueur, la marge est d'au moins douze fois. ⇒ **À revoir
  seulement si (a) ou (i) est un jour poursuivi** — c'est-à-dire si une valeur doit être CHOISIE.

- **[INFRA][P3]** ⚠ **`lancer-campagnes.py` NE REJOUE PAS `neutralize-budgets.py` QUAND SEUL
  L'INSTRUMENT CHANGE.** Relevé le 21/09/2026 dans sa source : le tri retient les chaînes littérales
  qui désignent un fichier existant, **avec les extensions `ts|tsx|css|json|sql|mjs`** — un `.py` n'y
  figure pas. Or la mécanique des témoins et le **lecteur de signature** du harnais vivent dans
  `neutralisation/mesure-budgets.py`. ⇒ Un lot qui ne toucherait que l'instrument **ne déclencherait
  pas** la campagne qui en dépend. ⚠ Non corrigé : `lancer-campagnes.py` est partagé par 27
  campagnes, et élargir son motif est un changement d'outillage à part entière.
  ⚠ **(D298, 21/09/2026) SECONDE CONSÉQUENCE, SOUS L'ANGLE INVERSE** : un lot dont l'objet est un
  **instrument** ne peut pas avoir de campagne `neutralize-<lot>.py` — elle ne viserait qu'un `.py`,
  serait « aveugle », et ferait sortir le tri en **1** à chaque passage. D298 a donc versé sa
  contre-épreuve comme **pièce** (`docs/preuves/D298/contre-epreuve/`, 5 sur 5) : **elle ne se rejoue
  qu'à la main**, et une modification future de `neutralisation/audit-secrets.py` ne la déclenchera pas.
  Toujours non corrigé.

## Reports du 20/09/2026 — rang 17, lecture adverse du cadrage (D296)

⚠ **UN LOT DOCUMENTAIRE NE CORRIGE RIEN.** Ce qui a été croisé en lisant se **rapporte** ici. ⛔ **Le
défaut BLOQUANT n'est pas dans cette section** : il est au point d'entrée du rang 17 de
`ZWADJ_CONTINUITE.md`, où une reprise le lira **avant** le cadrage. Détail : section D296.

### ⛔ Ouverts, mesurés, NON corrigés

- **[DOC][P2]** ⛔ **LA RÈGLE DU DÉTAIL PAR MOTIF (D295) A MORDU DANS LA SESSION MÊME QUI L'A
  VERSÉE — ET DANS LE SENS INVERSE DE CELUI QUI L'A FAIT NAÎTRE. REPORT DE KO, 20/09/2026, NON
  CORRIGÉ PAR CONSIGNE.** Le jeton dégénéré « y » — fragment laissé par un découpage sur un retour de
  ligne — a rendu **213 occurrences**, que le total « 11 jetons, 0 manquant » aurait noyées ; **c'est
  la ventilation qui l'a montré** (section D295, faute n°3). ⚠ **Ce n'était pas un motif MUET — le cas
  qui a fait naître la règle — mais un motif qui COMPTE TOUT et ne mesure rien.**
  ⛔ **LA PHRASE D'`AGENTS.md` EST DONC INCOMPLÈTE** : « ET ELLE N'A RIEN ATTRAPÉ LE JOUR OÙ ELLE A
  ÉTÉ ÉCRITE » (bloc « UN COMPTEUR QUI CROISE DEUX ENTRÉES », D295). Vraie de la passe anticipée —
  7 motifs, 0 à zéro —, fausse du relecteur du même lot. ⚠ La section D295 porte les deux
  affirmations **à 42 lignes d'écart** (relevé à `030da95`) sans les confronter.
  ⇒ **Consigne de Ko : elle se complète DANS LES DEUX SENS au prochain lot qui touche `AGENTS.md`** —
  un motif à zéro est une hypothèse à vérifier, **un motif au compte invraisemblablement haut
  aussi**. ⚠ **Pas dans D296, qui ne touche pas `AGENTS.md`** (passe D277 : 0 occurrence).
  ⚠ **Récidive mesurée le jour même du report** : le premier motif de « budget par test » de D296
  rendait **24** occurrences, **toutes** des appels de fonction — même classe (section D296, faute
  n°3).
  ✅ **CLOS LE 21/09/2026 (D298)** : le rang 18 touche `AGENTS.md` (point 1 de Ko), donc la consigne
  s'applique. La phrase « ET ELLE N'A RIEN ATTRAPÉ… » est **barrée avec son motif** (vraie de la passe
  anticipée, fausse du relecteur), et la règle se lit désormais **dans les deux sens** : un motif au
  compte invraisemblablement haut est lui aussi une hypothèse à vérifier.

- **[DOC][P3]** ⚠ **LE CAS ROUGE DE `client` — 273/287, 22 EXPIRATIONS, 4 636 Mo — PORTE DEUX DATES
  DANS LES AUTORITÉS.** Relevé le 20/09/2026 **en lisant, pas par balayage** : **09/09** au bloc du
  rang 13 de `ZWADJ_CONTINUITE.md` (« le cas ROUGE du 09/09 ») et dans l'entrée `[MÉTHODE][P1]` de ce
  fichier ; **10/09** au mode n°5 du cadrage du rang 17 et dans l'entrée `[MÉTHODE][P0]` de ce fichier
  (« Mesuré le 10/09 »). Le message de Ko du 20/09 dit « 09/09 ». ⚠ **Laquelle est juste n'est PAS
  établi** — d'autres sections parlent de « la nuit du 09 au 10/09 », ce qui rend les deux lectures
  plausibles : c'est une **inférence**. ⇒ À trancher **sur la pièce d'origine** si elle existe, jamais
  en alignant l'une sur l'autre. Non bloquant : aucune décision ne dépend du jour.

- **[INFRA][P3]** ⚠ **L'AUDIT DE SECRETS VERSÉ PAR D293 GRANDIT PAR L'ÉCHO DE SES PROPRES SORTIES.**
  Mesuré le 20/09/2026 : **33** alertes à l'audit de D294, **83** à celui de D296, **pour zéro fuite
  nouvelle** — le tri fichier par fichier rend **33 + 45 + 5** : les 13 mêmes fichiers ;
  `D294/outils/audit-secrets-d294.txt`, **sortie d'audit réauditée**, qui recite les contextes de ses
  alertes ; et un outil de D294 versé après son audit. ⛔ **La cause est de forme** : l'exclusion
  déclarée ne couvre que `audit-secrets*.txt` **du dossier de D293** ; toute sortie versée ailleurs —
  D294 hier, D296 aujourd'hui — est réauditée au versement suivant. ⚠ **Pourquoi ce n'est pas du
  bruit** : un « attendu 0 » qui n'est jamais atteint **apprend à ne plus lire le compte** (D275),
  et c'est là qu'une vraie fuite passerait. ⇒ **Non corrigé** : un instrument et ses sorties versées
  se corrigent ensemble ou pas du tout (précédent de D295) — ~~**au prochain lot qui a l'usage de
  l'audit**~~. Détail : section D296 de `ZWADJ_CONTINUITE.md`.
  ⛔ **(D297, 20-21/09/2026) PRÉDICTION VÉRIFIÉE, ÉCHÉANCE MANQUÉE.** Rejoué le 20/09 à 23:57 : **185**
  alertes, soit **+102**, entièrement la sortie versée par D296, réauditée — et aucune marque sur
  D297. **D297 a eu l'usage de l'audit et ne l'a PAS corrigé** : hors de l'ordre de Ko, et l'instrument
  est une pièce versée de D293. ⇒ **L'échéance devient l'arbitrage de Ko.** ⚠ Deux mesures seulement
  (33 → 83 → 185) : le compte a plus que doublé à chaque sortie versée — c'est une **inférence sur deux
  points**, pas une loi.
  ✅ **CLOS LE 21/09/2026 — RANG 18 (D298), ARBITRÉ PAR KO.** Instrument **nouveau**,
  `neutralisation/audit-secrets.py` ; l'outil de D293 **n'est pas retouché** et ne se rejoue plus
  (`AGENTS.md`, « AVANT LE COMMIT »). Il exclut les sorties des trois instruments prédécesseurs — **17
  fichiers épinglés par chemin et empreinte** — et ses **propres sorties scellées**, **par l'identité des
  octets, jamais par le nom**, et imprime chaque exclusion avec ce qu'elle aurait rendu. Calibration 5
  bras sur 5 (cas réel : les 24 jetons du journal e2e, vus), contre-épreuve 5 sur 5.
  ⇒ **Mesuré sur le même arbre** : l'outil de D293 rend **433** (244 + 189, prédit), le nouvel instrument
  **90** alertes et **472** d'écho imprimées, non comptées — 90 + 472 − 129 = 433.
  ⚠ **« Attendu 0 » N'EST PAS ATTEINT** : les alertes restantes ne sont pas de l'écho — entrée
  `[INFRA][P2]` des reports de D298. ⚠ **Et la décomposition de D297 était fausse** : sur 185, l'écho ne
  pesait que 154 (section D298).

## Reports du 16/09/2026 — rang 16, lot documentaire (D294)

⚠ **UN LOT DOCUMENTAIRE NE CORRIGE PAS DU CODE.** Ce qui a été croisé en écrivant les sept constats
se **rapporte** ici. Détail : section D294 de `ZWADJ_CONTINUITE.md`.

### ⛔ Ouverts, mesurés, NON corrigés

- **[INFRA][P3]** ⛔ **`.split("\n")` REND UN ÉLÉMENT VIDE FINAL — UN COMPTE DE « PARCOURU » BIAISÉ
  DE +1, DANS UN INSTRUMENT VERSÉ.** Relevé le 16/09/2026 : `docs/preuves/D293/outils/extraire-e2e.py`
  imprime « 911 lignes parcourues » là où `wc -l` **et** `splitlines()` rendent **910**, sur un
  fichier bien terminé par `\n`. **Biais systématique**, pour tout fichier que cet instrument lira.
  ⚠ **Le verdict de D293 ne bouge pas** : 3 lignes gardées, 0 jeton en sortie, et les 3 gardées
  disent bien 34 passés · 1 ignoré. ⚠ **Mais sous D290 le compte de parcouru n'existe QUE pour être
  confrontable** — confronté, il était faux.
  ⚠ **Portée VÉRIFIÉE, pas présumée** : **5** instruments versés portent l'idiome (`D291/controles`,
  `D291/passe-d277`, `D293/outils/audit-secrets.py`, `D293/outils/extraire-e2e.py`,
  `D293/versement-d288`), mais **un seul alimente un compte imprimé**. Les « 375 lignes » de
  `verser-et-confronter.py` passent par `splitlines()` ; le `split` d'`audit-secrets.py` ne sert qu'à
  **numéroter** les lignes. **Aucun autre chiffre d'autorité n'est touché.**
  ⛔ **NON corrigé, et c'est délibéré** : l'archive de D293 n'est **pas** retouchée — une preuve ne se
  retouche pas (D291), et corriger le script sans corriger sa sortie donnerait une archive qui **ne
  reproduit plus la sienne**. ⇒ Rectification posée **à côté** :
  `docs/preuves/D293/outils/RECTIFICATION-D294.txt` ; chiffre rectifié là où il engage une autorité
  (section D293). **L'instrument corrigé s'écrit à la prochaine certification**, avec
  l'élargissement de la liste blanche — ici, un script ferait **compter** le lot.
  ✅ **ÉCRIT À L'ÉTAPE 0 DE LA CERTIFICATION DU RANG 19 (D299)** : `docs/preuves/D299/outils/extraire-e2e.py`
  compte ses lignes par `splitlines()` **et** son attendu sur les octets de saut de ligne — 910 et 910 sur le
  journal du rang 15. L'archive de D293 reste **non retouchée**.

- **[INFRA][P3]** ⚠ **`python3` ET `python` NE SONT PAS LE MÊME INTERPRÉTEUR SUR CE POSTE — RELEVÉ,
  NON ÉTABLI COMME UN DÉFAUT.** Mesuré le 16/09/2026 : `python3` → **3.14.3**
  (`…/WindowsApps/python3`), `python` → **3.13.3** (`C:\Python313`). ⚠ `CLAUDE.md` et `AGENTS.md`
  invoquent les harnais par **`python3`** ; les scripts de lecture de ce lot ont tourné sous
  `python`. ⛔ **Aucune mesure ne montre que cela change quoi que ce soit** — c'est écrit comme un
  **terme non calibré**, pas comme une cause : dans un dépôt où un instrument rejoue sa calibration
  à chaque invocation, deux interpréteurs pour un même nom méritent d'être connus avant qu'une
  divergence soit attribuée au code. ⇒ **À vérifier le jour où un harnais se comporte différemment
  selon la commande employée**, pas avant.

- **[DOC][P3]** ⚠ **DIX SECTIONS DE REPORTS PORTENT LE TITRE « Ouverts, mesurés, NON corrigés », ET
  CERTAINES CONTIENNENT DES ENTRÉES CLOSES.** Relevé le 16/09/2026 sur les reports de D293 : deux
  entrées sur quatre y sont ✅ closes. **Convention inchangée** (arbitrage de Ko : « sans réécrire les
  conventions »), et chaque entrée porte son ✅/⛔ — mais **un titre se lit avant sa liste**, et c'est
  la même famille que le sous-titre du rang 8 corrigé par ce lot. ⇒ Une ligne d'avertissement a été
  posée sous le titre de la section D293 ; **les neuf autres ne sont pas touchées.**

## Reports du 14/09/2026 — rang 15, certification (D293)

⚠ **UNE CERTIFICATION NE CORRIGE RIEN.** Ce qui est croisé pendant l'étape 0 et la passe se **rapporte**.
Détail : section D293 de `ZWADJ_CONTINUITE.md`.

### ⛔ Ouverts, mesurés, NON corrigés

⚠ **(D294, 16/09/2026) DEUX DES QUATRE ENTRÉES CI-DESSOUS SONT CLOSES** (`chrome`, puis la RAM) : le
titre nomme ce que la section a RECUEILLI, pas l'état de chaque entrée — lire le ✅/⛔ de chacune.
**Convention inchangée** (dix sections portent ce titre), signalé parce qu'un titre se lit avant sa
liste.

- **[INFRA][P2]** ⛔ **LE JOURNAL e2e NE PEUT PAS ENTRER AU DÉPÔT : IL PORTE DES JETONS DE VÉRIFICATION
  D'E-MAIL.** Relevé le 16/09/2026 par l'audit de secrets, sur la passe du rang 15 : **24 occurrences**
  de `…/auth/verification-email?token=` avec une valeur de **43 caractères**, imprimées par le serveur
  de **développement** (pas de mailer en dev) pour les comptes créés par l'e2e.
  ⇒ **Ce que D293 en a fait** : le journal brut **n'est pas versé** (il reste dans
  `.neutralisation-journaux/`, ignoré par git) et la section cite un **EXTRAIT DÉRIVÉ** nommé comme tel,
  construit par **liste blanche** des lignes de verdict (`docs/preuves/D293/outils/extraire-e2e.py`).
  ⛔ **NON corrigé, et c'est une décision de Ko** : (1) laisser ainsi — toute certification future versera
  un extrait, jamais le journal ; (2) ou faire taire le lien de vérification côté serveur de dev, ce qui
  **touche du code** et retire un confort réel. ⚠ **Ne pas « caviarder » le journal** : une preuve ne se
  retouche pas (D291).
  ⚠ **Portée** : tout journal qui capture la sortie d'un serveur de dev est concerné, pas seulement
  l'e2e.
  ✅ **ARBITRÉ PAR KO LE 16/09/2026 (D294) — NI (1) NI (2) : L'EXTRAIT S'ÉLARGIT.** La règle est
  écrite au **point 9 du critère du rang 9**, parce qu'une certification future lit le critère, pas
  une section de session (D276 appliqué à ce qui justifie une règle).
  ⛔ **CE QUI A FAIT TOMBER (2), ET C'EST UNE MESURE DE LA REPRISE À FROID** : `EmailVerificationToken`
  ne stocke qu'un **`tokenHash`** — le jeton clair n'est **jamais** persisté — et
  `DevLoggerEmailSender` est le **seul** fournisseur lié au port `EMAIL_SENDER` (`@Global()`, un
  seul `useClass`). ⇒ **le journal de dev est le seul endroit où le jeton clair existe** : le faire
  taire rendrait la vérification d'e-mail **et** la réinitialisation de mot de passe
  **inachevables en dev**, par aucun chemin que le dépôt fournit. ⚠ **Cette entrée écrivait « retire
  un confort réel » : c'était faux, et sous-estimer un coût biaise l'arbitrage qu'il alimente.**
  **Motif de Ko** : « faire taire le seul chemin de dev pour protéger un journal qui ne quitte pas
  la machine paierait une capacité contre un risque qu'on peut borner autrement. »
  ⚠ **Mesuré aussi, et dans l'autre sens** : (2) ne casserait **pas** l'e2e — aucune spec de `e2e/`
  ne lit ce jeton, les seules occurrences de « token » y sont les **tokens CSS** de
  `b7-token-contract`. Les 24 jetons sont un **sous-produit** de la création de comptes, consommé
  par rien.
  ⛔ **CE QUI A FAIT TOMBER (1)** : l'extrait de D293 garde **3 lignes sur 910** — de quoi lire le
  verdict, **pas** de quoi confronter chaque « failed » à son contexte (D275). Les 4 lignes
  `[WebServer]` sur 742 de la passe du 16/09 ne sont dans **aucune** pièce versée.
  ⇒ **CE QUI EST DÛ, À LA PROCHAINE CERTIFICATION** : journal brut toujours hors dépôt ; liste
  **blanche** élargie jusqu'à porter de quoi **(a) recompter l'e2e** et **(b) confronter chaque
  « failed » à son contexte** ; **jetons exclus par CONSTRUCTION** — l'extrait ABANDONNE si sa
  sortie porte encore `token=`. ⚠ **Ce lot-ci ne relance pas l'e2e** (consigne de Ko) : il écrit la
  règle, pas l'instrument.
  ⛔ **(D299, 21/09/2026) L'INSTRUMENT EST ÉCRIT À L'ÉTAPE 0 DE LA CERTIFICATION DU RANG 19** —
  `docs/preuves/D299/outils/extraire-e2e.py`, sous `docs/preuves/` **sur ordre de Ko** (exempté : aucune porte
  ne le lit), **calibré sur le journal réel** (3 bras sur 3, dont un lien dans une fenêtre d'échec ⇒ refus).
  Son application à la passe : section D299.
  ⚠ **La règle « une preuve ne se caviarde pas » (D291) est RATIFIÉE et elle reste, quelle que soit
  l'option** (Ko, 16/09) : on n'élargit jamais en retouchant le journal, seulement en gardant
  davantage de lignes.
- **[MÉTHODE][P1]** ⛔ **LA CERTIFICATION DU RANG 15 N'A PAS ÉTÉ LANCÉE : PORTE DURE ROUGE SUR `chrome`
  (14 PUIS 15), ALORS QU'IL ÉTAIT ANNONCÉ FERMÉ.** Relevé le 14/09/2026 à 01:50 et 01:51 : 15 processus
  Google Chrome, **une fenêtre visible titrée « Claude Code - Google Chrome »**, des processus enfants
  créés pendant le second relevé (pièces : `docs/preuves/D293/ouverture/`). RAM +697 et +721 au-dessus de
  la barre, SECTEUR : **seul `chrome` bloque.**
  ⚠ **Hypothèse, NON vérifiée** : Ko suit la session dans ce navigateur. ⇒ **Si c'est le cas, suivre une
  certification depuis ce poste et tenir `chrome` = 0 sont incompatibles**, et la porte restera rouge à
  chaque reprise. ⇒ **À ARBITRER PAR KO** : suivre depuis un autre appareil, ou fermer le navigateur (y
  compris ses processus d'arrière-plan) et ne pas suivre. **La porte ne se relâche pas** : elle vient de
  mordre exactement sur ce qu'elle existe pour voir, et la RAM, seule, ne l'aurait pas vu.
  ⇒ **Reprise** : rang 15, **étape 1**, protocole de `657e9ba` inchangé (section D293).
  ✅ **`chrome` RÉGLÉ LE 16/09/2026** : Ko l'a fermé, `CHROME=0` aux deux relevés — la question du suivi
  depuis ce poste **ne se pose plus** (Ko suit depuis VS Code). **Cette ligne est close sur `chrome`.**
  ⚠ **(D294) LE TITRE DE CETTE ENTRÉE — « LA CERTIFICATION DU RANG 15 N'A PAS ÉTÉ LANCÉE » — EST
  PÉRIMÉ** : elle a été lancée et la marque est posée (D293, 16/09). Titre conservé, il date le
  constat d'origine ; l'état est le ✅ ci-dessus.
- **[MÉTHODE][P1]** ⛔ **ET LA PASSE A ÉTÉ REFUSÉE UNE SECONDE FOIS, SUR LA RAM (16/09/2026).**
  3 073,5 puis 3 077,5 Mo de RAM libre médiane, **−1 505,5 et −1 501,5** sous la barre, deux relevés à
  80 s d'écart, `chrome` 0, `node` 0, SECTEUR, calibration passante (pièces :
  `docs/preuves/D293/ouverture-16-09/`). ⚠ **La RAM libre est plus basse de 2 222 Mo qu'au relevé du
  14/09, qui passait la barre AVEC Chrome ouvert** : `vmmemWSL` +1 407, `Code` +751, `msedge` +661 au
  moins, total des processus +2 974. `zwadj-db` ne pèse que **54,86 Mio** — la VM de Docker n'est pas la
  base. ⛔ **Que le démarrage du conteneur par la session explique les +1,4 Go n'est PAS établi.**
  ⇒ **DEUX SORTIES, TOUTES DEUX ARBITRAGE DE KO** : (1) libérer de la mémoire, puis reprise à l'étape 1 ;
  (2) consommer la sortie écrite de D270 — redéfinir « repos » sur le plancher que cette machine peut
  produire, **avec sa raison**, et redéfinir **ce que le seuil garantit** (le critère l'exige). ⛔ **La
  session ne redéfinit pas la barre** : D288 a écrit, en ne consommant pas cette sortie, « aucun
  arbitrage demandé à Ko ».
  ✅ **CLOS LE 16/09/2026 — ET AUCUNE BARRE N'A ÉTÉ REDÉFINIE.** Ko a refusé la sortie de D270 (« redéfinir
  « repos » sur un plancher dégradé fabriquerait la permission au lieu de la condition »), a fermé Edge et
  allégé VS Code, et a fait jouer `wsl --shutdown`. RAM libre remontée à **4 686 puis 4 718 Mo** (+107,
  +139) ⇒ **porte dure verte, passe lancée, marque posée**. ⚠ **Mesuré au passage, et contraire à
  l'attente** : `wsl --shutdown` **n'a pas rendu la mémoire** (`vmmemWSL` 2 133 → 2 165) ; le
  franchissement vient des fermetures de Ko. Détail : section D293, « LE MOUVEMENT D'INVENTAIRE ».
  ⇒ **CE QUI RESTE, ET CE N'EST PAS RIEN** : deux fenêtres ont été perdues, et **la marge à l'ouverture
  était de +107 Mo**. Aucune règle n'en est tirée — à Ko.
- **[INFRA][P3]** ⚠ **LA COLONNE « décl » DE `lancer-campagnes.py` REND « — » SUR 11 CAMPAGNES SUR 26.**
  Relevé le 14/09/2026 sur les journaux attribués à D288 : l'expression `ROUGES` attend
  `neutralis..e\(s\)` — deux caractères — alors que « neutralisée », décodé en UTF-8, n'en porte qu'un.
  **Mesuré** : les 11 résumés sont retrouvés dès qu'un seul caractère remplace les deux (pièce :
  `docs/preuves/D293/versement-d288/verifier-decl.txt`).
  Campagnes concernées : `404`, `available-on-api`, `available-on`, `horizon`, `journey`, `maxprice`,
  `r4`, `solid-s4`, `solid-s5a`, `solid-s5b`, `solid-s7`.
  ⚠ **Sans effet sur les comptes ni sur le code de sortie** : mordues, muettes et non mesurées se
  comptent sur les lignes de verdict, et la colonne n'entre dans aucun total. **Mais une colonne qui
  affiche « — » sur une campagne à 12 gardes mordues se lit comme « aucun résumé »**, c'est-à-dire
  comme une campagne arrêtée en cours. ⇒ **NON corrigé** : le lanceur est un instrument, donc du code.
  ⛔ **TRANCHÉ LE 16/09/2026 (D293), SUR LECTURE DES 26 JOURNAUX VERSÉS — ET LE DOUTE ÉTAIT FONDÉ.**
  Ko a relevé que « décl = — » est **la signature exacte** d'une campagne qui **abandonne au pré-vol
  sans déclarer une seule cible** — diagnostiquée à **D283** (rang 9, fenêtre 1 : `r4` et `solid-s7`,
  suites déjà rouges avant mutation). ⚠ **C'est bien la même colonne, et c'est pourquoi ce n'est pas
  cosmétique** : deux états opposés — *résumé au vieux format* et *aucune cible jouée* — sortent
  identiques.
  ⇒ **Lecture** (`docs/preuves/D293/versement-d288/lecture-decl.txt`, calibrée sur un journal
  d'abandon synthétique et sur un journal réel) : les **11** journaux sans « décl » portent **tous**
  leur résumé, son nombre **égale** les mordues comptées (12·13·10·6·7·10·2·7·9·5·2), **0 abandon de
  pré-vol et 0 erreur de script sur les 26**. ⚠ `r4` et `solid-s7` — les deux de D283 — déclarent ici
  **2 et 2**, ce que D283 écrit comme leur rejeu au repos.
  ⇒ **DÉFAUT D'AFFICHAGE, P3, et la passe de D288 a bien joué ses 26 campagnes.** ⚠ Ce que la lecture
  ne dit pas : que la colonne soit sans conséquence **pour un lecteur** — c'est précisément parce
  qu'elle confond ces deux états qu'elle reste ouverte.

## Reports du 13/09/2026 — incident `zwadj-db`, postgres:18 et le montage (D292)

⚠ **UN INCIDENT, PAS UN LOT.** Le correctif (montage sur `/var/lib/postgresql`) est fait et mesuré ;
ce qui suit est **rapporté**. Cause, pièces et portes : section D292 de `ZWADJ_CONTINUITE.md`.

### ⛔ Ouverts, mesurés, NON corrigés

- **[DOC][P1]** ⛔ **LA BASE DE DEV `zwadj` EST REPARTIE DE ZÉRO LE 13/09/2026 — AUCUNE MESURE FUTURE
  SUR `zwadj` NE SE COMPARE PLUS À CELLES D'AVANT.** Recréée vide, puis les **27** migrations
  appliquées (`migrate deploy`, journal confronté aux fichiers : 0 dérive). Relevé après migration :
  **0** ligne dans `bookings`, `quotes`, `venues` et `users`.
  ⛔ **Ce que l'ancienne base portait et qui est perdu** : c'est sur elle que D282 a compté
  **0 violante sur 4 réservations et 0 sur 38 devis**, et qu'au rang 11 (D286) l'empreinte stockée a
  été relue pour clore le rang 8. **Ces relevés restent vrais à leur date** ; ils ne décrivent plus
  la base. ⚠ Les migrations sont dans git, **les données non** : rien ne les restitue.
  ⚠ **Aucun semis n'a été rejoué** (`db:seed`, `db:seed:demo`) : ce n'était pas demandé, et un semis
  ne rendrait pas les lignes perdues — il en fabriquerait d'autres. À Ko.
- **[INFRA][P3]** ⚠ **DEUX VOLUMES ANONYMES ORPHELINS, VIDES, LAISSÉS EN PLACE.** Relevés le 13/09/2026,
  montés en lecture seule :

  | volume | créé (UTC) | contenu |
  |---|---|---|
  | `c9d8107231a9…` | 2026-07-10 04:11:10 | répertoires `18` et `data`, **0 fichier** |
  | `9380cdd3bcc6…` | 2026-09-14 00:35:46 | répertoires `18` et `data`, **0 fichier** |

  Leur forme est celle d'un démarrage refusé sous l'ancien montage (sonde A de D292) : volume anonyme
  sur `/var/lib/postgresql`, répertoire `18` créé, `data` créé comme point de montage.
  ⛔ **NE PAS LANCER `docker volume prune`** (consigne de Ko) : il retire **tous** les volumes anonymes
  inutilisés de la machine, pas ces deux-là. ⇒ Si Ko décide de les retirer : `docker volume rm` par
  identifiant complet, **après** avoir revérifié qu'ils sont vides.
- **[DOC][P3]** ⚠ **LE SORT DU VOLUME ANONYME QUI PORTAIT LA BASE N'EST PAS ÉTABLI.** Détaché par
  `pnpm db:down` le 13/09/2026 (pièce : `docs/preuves/D291/portes/db-down.log`), il ne figure plus
  parmi les 4 volumes de la machine, et le volume nommé a été **recréé** à 00:35:46 UTC le 14/09, soit
  20:35:46 heure locale le 13/09, avant la session D292. Le journal d'événements de Docker ne remonte
  qu'à 00:46:18 UTC : **le geste qui les a supprimés n'a pas de pièce.** Ne pas l'écrire comme un fait.
  ⚠ **Ce qui ne doit pas s'en déduire** : depuis le correctif, `pnpm db:down` est **sans effet** sur
  les données — elles vivent dans le volume nommé (mesuré par table témoin). Ne pas éviter la
  commande ; seul `down -v` les supprime.
- **[DOC][P3]** ⚠ **COMMENT L'ANCIENNE BASE A PASSÉ LE CONTRÔLE D'INITIALISATION N'EST PAS ÉTABLI.**
  L'image locale (18.4, construite le 07/07/2026) refuse d'**initialiser** une base sous le montage
  `/data` (sonde A), et le contrôle existe en amont depuis le 15/10/2025 (commit `5ec8931` de
  `docker-library/postgres`, patch lu le 13/09/2026). La base de dev a pourtant
  existé et servi 18.4. **Inférence non vérifiée** : initialisée sous une autre configuration ou une
  autre image, puis reprise telle quelle. Sans effet sur le correctif.

## Reports des 12 et 13/09/2026 — rang 14, `PERF` et la durée (D291)

⚠ **AUCUN N'EST CORRIGÉ, ET C'EST LA RÈGLE.** Le rang 14 retire du dossier ce qu'il affirmait sans
mesure, verse les preuves de D290 et mesure la durée à régime constant ; le reste se **rapporte**.

### ⛔ Ouverts, mesurés, NON corrigés

- **[MÉTHODE][P1]** ⛔ **LA POSITION D'UNE PASSE EST UN TERME DE DURÉE — ÉTABLI LE 13/09/2026 (D291),
  ET AUCUNE RÈGLE N'EN EST TIRÉE.** Une passe enchaînée est plus rapide qu'une passe après 60 s de
  repos dans 6 cycles sur 6, de 0,12 à 1,29 s (0,7 à 7,2 %) ; le sens est établi, pas le mécanisme.
  ⇒ **Ce que ça implique, à arbitrer** : deux durées ne se comparent qu'à **position égale** — une
  certification qui enchaîne ses portes, un budget dérivé de passes mêlées, une comparaison
  « avant/après » sur des passes de rang différent portent ce terme sans le dire.
  ⛔ **NON corrigé** : fixer la position dans les relevés de durée serait une règle de méthode, et
  elle appartient à Ko.
- **[DOC][P2]** ⚠ **L'ÉCART DE ~20 % DE D290 N'EST PAS REPRODUIT, ET RESTE INEXPLIQUÉ.** Le relevé de
  D291 rend 12 durées de 16,37 à 17,95 s, observateur présent ou non ; la comparaison de D290 rendait
  20,0-20,3 s. **Différences non testées** : le dénombreur de workers qui tournait pendant la
  comparaison, l'heure (16:15 contre 02:46), `chrome` (14 contre 18), et ce que l'inventaire de 16:15
  ne porte pas. ⚠ À ne pas lire comme « réglé par la position » : elle pèse au plus 7,2 % ici.
- **[DOC][P1]** ⛔ **DES PREUVES D'AUTRES DÉCISIONS SONT ENCORE SUR DISQUE, HORS DÉPÔT — ET UNE
  PARTIE SERA ÉCRASÉE À LA PROCHAINE EXÉCUTION.** Inventaire de `.neutralisation-journaux/` le
  12/09/2026 à 23:46 (42 entrées) :

  | pièces | rattachement PROBABLE (nom, heure) | risque |
  |---|---|---|
  | `venue-list-03-09/` (03/09) | rang 6, D274 — la continuité cite le dossier, pas les fichiers | aucun écrasement connu |
  | `p1-typecheck.log` … `p5-testint.log`, `portes-r11.txt`, `etat-r11.csv` (11/09) | rang 11, D286 | `p1`…`p5` : noms génériques |
  | `porte-{test,build,testint,e2e}-rang12.log`, `etat-rang12.csv` (12/09, 00:43 → 01:34) | rang 12, D288 | noms propres au rang |
  | `neutralize-*.py.log` × 26 (12/09, 00:56 → 01:25) | rang 12, D288, passe `--tout` | ⛔ **réécrits à la prochaine exécution de chaque campagne** |

  ⛔ **NON VERSÉES PAR D291, ET C'EST DÉLIBÉRÉ** : aucune décision ne cite un journal par son
  chemin (zéro, relevé le 13/09) ; le rattachement ci-dessus est une **inférence** par nom et par
  heure, et l'écrire comme un fait serait l'erreur de statut que D291 corrige. Et deux de ces
  journaux (`porte-e2e-rang12.log`, 363 Ko ; `porte-testint-rang12.log`) demandent un audit de
  secrets plus large que ce lot.
  ⇒ **Ce que demande le lot qui les versera** : un rattachement **écrit et confronté** (contenu
  contre chiffres de la décision), un audit de secrets non tronqué — et, pour les 26 journaux de
  campagne, **avant la prochaine passe `--tout`**, sans quoi la pièce de la certification D288
  disparaît.
  ⛔ **ARBITRÉ PAR KO LE 14/09/2026 (clôture de D292) — POUR LES 26 JOURNAUX DE CAMPAGNE SEULEMENT :
  ÉTAPE 0 DU RANG 15, AVANT `--tout`.** Archivés dans `docs/preuves/D288/` ; versement de preuves,
  donc exempté du compteur. **Motif de l'urgence** : le rang 15 est une certification, et une
  certification lance `--tout`, qui les réécrit (`lancer-campagnes.py` ouvre chaque journal en `"w"`,
  relu le 14/09). ⚠ **Encore sur disque le 14/09/2026 à 01:00** : 26 fichiers, du 12/09 00:56:04 au
  12/09 01:25:31. ⚠ **Le rattachement à D288 reste à confronter** au total de gardes que D288 écrit,
  avant d'être écrit comme un fait. ⚠ **Les autres lignes du tableau ne sont pas couvertes** par cet
  arbitrage : elles restent ouvertes ici.
  ✅ **LES 26 JOURNAUX DE CAMPAGNE SONT VERSÉS LE 14/09/2026 (D293), AVANT TOUTE MESURE** :
  `docs/preuves/D288/campagnes/`, 26 copies identiques sur 26 (sha256). **Rattachement confronté au
  texte de D288 et CONCORDANT** — 182 · 0 · 13, répartition des non mesurées, noms, fenêtre et ordre
  de jeu — ⚠ **ce qui reste une inférence confrontée, pas une preuve d'origine** ; le total 195 n'est
  pas confrontable sur ces pièces. Détail : section D293 de `ZWADJ_CONTINUITE.md`.
  ⚠ **CE QUI RESTE OUVERT DANS CETTE ENTRÉE** : les lignes `venue-list-03-09/`, `p1`…`p5` /
  `portes-r11.txt` / `etat-r11.csv`, et `porte-*-rang12.log` / `etat-rang12.csv` — non versées.
- **[INFRA][P3]** ⚠ **L'EN-TÊTE DE `sonde-etat-machine.ps1` NOMME `PERF` « BRIDAGE RÉEL » ET ÉCRIT
  « > 100 % = turbo, donc NON bridé ».** Vrai dans ce sens, sous charge (D286). Mais le nom invite
  la lecture réciproque — « sous 100 ⇒ bridé » — qui est **fausse au repos** (D288 ouvre à 74,8).
  ⇒ **NON corrigé** : c'est un fichier d'instrument, donc du code, hors de ce lot.
- **[MÉTHODE][P2]** ⚠ **UNE RECHERCHE LITTÉRALE SUR DU MARKDOWN EST AVEUGLE AU GRAS.** Trouvé au tri
  de la passe D277 de D291 : « un lot de code **peut** s'ouvrir » ne sortait pas sur le motif
  « peut s'ouvrir » — une permission périmée de l'ordre des rangs restait invisible. Corrigé **dans
  l'outil de D291** (`*` et accent grave retirés du texte et du motif, `~~` gardés pour l'indice
  de barrage). ⚠ Cousin de D289 : le texte aplati rend visible ce qui enjambe une ligne, pas ce
  que coupe un marqueur. **Pas porté dans `AGENTS.md`** — premier constat ; à Ko d'en décider.

## Reports du 12/09/2026 — rang 13, cadrage (D289)

⚠ **AUCUN N'EST CORRIGÉ, ET C'EST LA RÈGLE.** Le rang 13 parle de la borne de workers ; tout
le reste se **rapporte**.

### ⛔ Ouverts, mesurés, NON corrigés

- **[DOC][P0]** ⛔ **LE FICHIER CHARGÉ D'OFFICE PAR TOUTE SESSION EST DEVENU LE POSTE PRINCIPAL,
  ET C'EST LE SEUL QUI NE PEUT PAS SE PLIER À LA LECTURE PAR SECTION.** ⚠ **Arbitrage de Ko,
  12/09/2026 : c'est un RANG À LUI SEUL — découper ce qui est chargé d'office ne se fait pas en
  marge d'un lot de code.** Reporté ici, non traité.

  Mesuré le 12/09 par une reprise à froid, sur le compteur de contexte de la session :

  | | mesure |
  |---|---|
  | démarrage de session, **avant la première lecture** | **91 659 jetons** |
  | lecture ciblée entière de `ZWADJ_CONTINUITE.md` (6 sections + 3 index) | **28 199 jetons** |
  | part du fichier de 495 905 o effectivement lue | **6,3 %** |
  | part de `ZWADJ_BACKLOG.md` (280 280 o) lue | **0,7 %** |

  ⇒ **Le chargement d'office coûte plus de TROIS FOIS la lecture ciblée complète du plus gros
  fichier du dépôt.** La discipline « lire par section » fonctionne et est mesurée ; elle ne
  s'applique simplement pas à `AGENTS.md`, importé en entier par `CLAUDE.md` à chaque session.
  ⛔ **HONNÊTETÉ DE LA MESURE — LE PREMIER CHIFFRE EST UN MAJORANT, PAS LE COÛT D'`AGENTS.md`
  SEUL.** Les 91 659 jetons couvrent l'invite système complète (dont `AGENTS.md` importé et
  `CLAUDE.md`), le message d'ouverture et le premier aller-retour d'outil. `AGENTS.md` en est
  la composante dominante — **103 327 o au relevé du 12/09** — mais **le décomposer demanderait
  une mesure que cette session n'a pas faite**. Le rapport de trois est donc un ordre de
  grandeur mesuré, pas une attribution.
  ⚠ **ET LE LOT D289 A FAIT GROSSIR CE FICHIER** : 103 327 → **107 627 o**, +4 300 o pour
  l'amendement de l'étape 0. **Le poste rapporté ici augmente donc du fait même de la session
  qui le rapporte** — ce n'est pas une raison de ne pas écrire la règle, c'en est une de traiter
  ce report.
  ⛔ **CE QUE CE REPORT NE DEMANDE PAS** : un élagage. Chaque bloc d'`AGENTS.md` porte un défaut
  payé, et « ce n'est qu'un vieux paragraphe » est l'argument qui a laissé passer les compteurs
  figés. ⇒ **Il demande une décision de FORME** — par exemple ce qui doit rester chargé d'office
  et ce qui se lit à la demande — et cette décision appartient à Ko.

- **[INFRA][P2]** ⚠ ~~**TROISIÈME RECONDUCTION DU MÊME ÉCART**~~ ⛔ **QUATRIÈME — ET LA QUATRIÈME
  N'ÉTAIT ÉCRITE NULLE PART ICI (relevé le 13/09/2026, D291)** : **L'OUTIL D'ÉDITION DES FICHIERS
  D'AUTORITÉ EST RESTÉ DANS LE SCRATCHPAD.** `ed.py` au rang 11, l'éditeur CRLF au rang 12, et
  `splice.py` au rang 13. Celui-ci porte trois gardes payées dans son propre lot : ancre comptée
  **avant** écriture (abandon si ≠ 1), normalisation CRLF du remplacement, et **refus d'écrire**
  si un LF nu subsiste après splice.
  ⛔ **LA QUATRIÈME (D290, 12/09/2026)** : `passes_secteur.ps1` — le harnais des cinq passes — et
  les scripts d'écriture documentaire du lot, relevés sur disque le 13/09 (`inserer_d290.py`,
  `inserer_etat_et_regle.py`, `passe_d277.py`, `cloture_rang13.py`, `ajout_scratchpad.py`). D290
  écrivait « cette occurrence s'y ajoute » : **`dfca28f` ne touchait que `ZWADJ_CONTINUITE.md`**, et
  cette entrée disait encore « TROISIÈME ». **Une affirmation fausse, pas un oubli.**
  ⇒ **CE QUE D291 EN A FAIT** : `passes_secteur.ps1` et ses cinq journaux sont versés comme
  **preuves** de D290 (`docs/preuves/D290/`) — archivés, **jamais promus en instrument** : il
  emporterait son défaut de mesure (`PERF` lu une fois, avant la passe, juste après la
  précédente). Les autres outils **ne sont pas** de ce lot (consigne de Ko).
  ⚠ **DEUX FAITS NEUFS POUR LE LOT QUI SOLDERA CETTE ENTRÉE** :
  1. **Copier `passe_d277.py` ne rendrait pas la passe de D290 rejouable** : il contient les deux
     ancres remplacées, pas la recherche qui les a trouvées — et cette recherche, écrite nulle
     part, a manqué une troisième occurrence (ordre des rangs, « Le compteur est à zéro »). D291
     verse la sienne, calibrée : `docs/preuves/D291/passe-d277/`.
  2. **Mesuré le 13/09/2026 : l'outil d'écriture de Claude Code PRÉSERVE le CRLF** sur les trois
     fichiers d'autorité de ce lot — 0 LF nu après une vingtaine d'écritures ; sur `AGENTS.md`,
     après la première, le CRLF est passé de 1 007 à 1 031, exactement les 24 lignes ajoutées.
     ⚠ Mesuré sur ce poste et sur cet outil : à confronter avant de conclure que les éditeurs CRLF
     du scratchpad sont sans objet.
  ⛔ **LE VERSER AU DÉPÔT DANS UN LOT DOCUMENTAIRE EN FERAIT UN LOT DE CODE** (D283) — c'est-à-
  dire un lot non certifié ajouté par une session qui n'en ouvre aucun. **C'est la raison pour
  laquelle l'écart se reconduit, et elle est structurelle, pas de la négligence.** ⇒ Il demande
  un lot d'infrastructure qui assume d'être du code, avec la calibration sur ses deux bras que
  D286 exige de tout instrument versionné.

## Reports du 10/09/2026 — rang 10, cadrage (D284)

⚠ **AUCUN N'EST CORRIGÉ, ET C'EST LA RÈGLE.** Ce lot est documentaire : il n'a touché aucun code.

### ⛔ Ouverts, mesurés, NON corrigés

- **[API][P2]** ⚠ **`DAY_MS` EST REDÉCLARÉ DANS CINQ FICHIERS, `HOUR_MS` DANS UN.** Relevé le
  10/09/2026 en marge du cadrage du rang 10 : `86_400_000` est écrit en dur dans
  `availability-time.ts:19`, `booking-window.ts:31`, `bookings.service.ts:120`,
  `visit-bookings.service.ts:49` et `visit-slots.service.ts:35`.
  ⚠ **CE N'EST PAS UNE FORMULE, ET C'EST POURQUOI C'EST UN P2 ET NON UN P0** : une conversion
  d'unité ne peut pas diverger silencieusement comme deux calculs concurrents du même montant —
  un jour fait 86 400 000 ms partout ou le test tombe. ⛔ **Mais `AGENTS.md` dit « les constantes
  de temps vivent dans `@zwadj/types` »**, et cinq déclarations locales sont cinq endroits où
  quelqu'un écrira un jour `86_400` ou `8_640_000` sans que rien ne le confronte.
  ⇒ **RAPPORTÉ, NON CORRIGÉ** : le rang 10 parle des deux **fenêtres métier**, pas des unités.
  Les toucher serait le refactoring opportuniste que ce dépôt punit — **un défaut croisé se
  rapporte, il ne se corrige pas dans un lot qui parle d'autre chose.**

### Reports décidés, non oubliés

- **[DOC][P3]** ⚠ **LE CADRAGE DU RANG 10 PORTE UNE PRÉDICTION, ET ELLE DOIT ÊTRE VÉRIFIÉE AVANT
  D'ÊTRE CRUE.** Il affirme que les deux cibles d'interversion sont **muettes sur l'arbre
  d'avant** — c'est la démonstration que le défaut existe, et elle **n'a pas été jouée** (lot
  documentaire, aucune porte lancée). ⛔ **Si elles mordaient déjà, le cadrage se serait trompé
  d'objet** et le lot de code devrait s'arrêter pour le dire. C'est la première mesure de la
  session de code, pas une formalité.

## Reports du 10/09/2026 — rang 9, CERTIFICATION (D283)

⚠ **AUCUN N'EST CORRIGÉ, ET C'EST LA RÈGLE.** ⛔ **Et ces trois-là ne dépendent PAS du
verdict de la certification** : ils partaient au backlog qu'elle se pose ou non.

### ⛔ Ouverts, mesurés, NON corrigés

- [x] ~~**[MÉTHODE][P0]** ⛔ **AUCUNE SUITE UNITAIRE NE DÉCLARE DE BUDGET DE TEST — LE VERDICT DES
  PORTES REPOSE SUR UN DÉFAUT QUE PERSONNE N'A ÉCRIT.**~~
  ✅ **ÉPUISÉE LE 21/09/2026 (D297), RANG 17 CLOS.** `testTimeout: 5_000` est écrit dans les quatre
  configurations unitaires, à la valeur **en vigueur** (aide, signature effective, encadrement — trois
  sources, aucune seule) ; la ligne est **lue** (n°8 : 4 sur 4, contre-épreuve 3 sur 4) ; marge
  ~~**≥ 4 618 ms**~~ **≥ 4 603 ms, passes froides comprises** (D298, sur ordre de Ko ; 4 618 est le
  chiffre hors froide) sur un majorant, au repos. ⛔ **Toute AUTRE valeur exige un instrument qui chronomètre
  la seule fonction du test** — report décidé, section D297 ci-dessous.
  ⚠ **LE TABLEAU ET LES PHRASES QUI SUIVENT DÉCRIVENT L'ÉTAT AVANT D297** — ne pas les lire comme
  l'état courant (une entrée close peut porter une phrase courante, D284).
  Relevé le 10/09/2026 sur les cinq
  configurations du dépôt :

  | config | budget |
  |---|---|
  | `apps/api/vitest.config.int.ts` | ✅ `testTimeout: 30_000`, `hookTimeout: 60_000` |
  | `apps/api/vitest.config.ts` | ⛔ aucun |
  | `apps/client/vitest.config.ts` | ⛔ aucun |
  | `packages/api-client/vitest.config.ts` | ⛔ aucun |
  | `apps/pro/vite.config.ts` (bloc `test`) | ⛔ aucun |

  **Seule la config d'INTÉGRATION écrit un budget.** ~~Les cinq suites unitaires héritent du
  défaut vitest~~ — **5 000 ms**, valeur relevée dans la sortie des échecs eux-mêmes, pas de
  mémoire.
  ⛔ **« CINQ » CORRIGÉ EN **QUATRE** LE 20/09/2026 (D295), ET LE MOTIF N'EST PAS L'ARITHMÉTIQUE.**
  Mesuré : quatre packages seulement portent un script `test` — `apps/api`, `apps/client`,
  `apps/pro`, `packages/api-client` ; `packages/i18n`, `types`, `ui` et `config` n'en ont aucun.
  La table ci-dessus compte **cinq configurations**, dont **une d'intégration** : cinq moins une
  fait quatre, et la phrase se contredisait **dans ses onze premiers mots**.
  ⛔ **CE QUI REND LA CORRECTION URGENTE, ET C'EST LA SEULE RAISON QUI COMPTE : CE CHIFFRE POINTE
  VERS `vitest.config.int.ts`.** Un lot qui part de « cinq » cherche une cinquième configuration
  unitaire où écrire un budget, et **la seule candidate du dépôt est celle d'intégration — qui en
  a déjà un, à 30 s.** Y écrire 5 000 ms le diviserait par six : **un CHANGEMENT DE COMPORTEMENT,
  que la forme (b) interdit explicitement.** Le chiffre faux désignait le seul fichier qu'il ne
  faut pas toucher, et il le désignait dans **la ligne d'attaque du lot**.
  ⚠ **ET CE QUI LE RANGE COMME UN MOTIF PLUTÔT QUE COMME UNE COQUILLE** : la phrase date du relevé
  du 10/09 et a **survécu à trois passes D277** (D290, D291, D294). Le 16/09, une remesure a écrit
  « **les quatre configurations unitaires** » **douze lignes plus bas, dans cette même entrée**,
  sans corriger « cinq » douze lignes plus haut. **Une affirmation juste posée à côté d'une
  affirmation fausse ne corrige pas la fausse** — et une passe partielle se lit exactement comme
  une passe faite (D280). ⇒ Trouvée par une **reprise à froid**, pas par une passe.
  ⛔ **CE QUE ÇA FALSIFIE, ET C'EST LA PHRASE QUI NOUS SERVAIT DE GARDE-FOU** : « les verdicts
  valent, les durées ne valent rien » (D282). **Mesuré le 10/09 : une dérive de durée EST
  DEVENUE un verdict.** Même arbre, même commande — `pnpm --filter @zwadj/client run test`
  rend **273/287 avec 22 signatures « Test timed out in 5000ms »** sous contention, et
  **287/287 en 21 s** au repos. La barre RAM était **satisfaite** dans le cas rouge (4 636 Mo,
  soit +57 au-dessus).
  ⇒ **La barre ne protège pas les verdicts en soi : elle les protège parce qu'elle tient les
  durées sous un budget QUE PERSONNE N'A ÉCRIT. Un budget non écrit n'est pas une garde.**
  ⚠ **ET LE REMÈDE N'EST PAS D'ÉCRIRE UN `testTimeout` PLUS GRAND** : augmenter le budget
  **masque** l'effondrement au lieu de le révéler. D270 le disait déjà de sa propre borne —
  « une assurance, pas un correctif ». Ce report demande une décision, pas un réglage.
  ⛔ **ORDRE ARBITRÉ PAR KO LE 12/09/2026 (D291)** : le **rang 14 — `PERF` et la durée — passe
  AVANT ce report.** Motif de Ko : un budget calculé sur des durées dont ~20 % restent
  inexpliqués serait choisi au jugé. ⚠ La désignation « rang 14 » que D290 lui donnait est
  barrée dans l'ordre des rangs ; aucun rang ne lui est attribué.
  ⚠ **RÉSULTAT DU RANG 14, À LIRE AVANT D'ÉCRIRE UN BUDGET (D291, 13/09/2026)** : la **position**
  d'une passe est un terme de durée — après repos plus lente qu'enchaînée, 6 cycles sur 6, de 0,7 à
  7,2 % ; et l'écart de ~20 % de D290 **n'est pas reproduit** : il reste inexpliqué.

  ⛔ **FORME ARBITRÉE PAR KO LE 16/09/2026 (D294) — C'EST (b), ET CE REPORT A ENFIN SA FORME.**
  ⚠ **LE MOTIF CI-DESSUS VAUT DE (a), PAS DE (b)** : troisième des trois phrases de cette famille
  annotées le 16/09 (les deux autres sont au point d'entrée du rang 14 et dans l'ordre des rangs).
  Lue seule, elle conditionne ce report à une explication des ~20 % qui n'est pas venue et ne
  viendra peut-être jamais — **c'est le second sens de D287**, celui qui n'a rien à contredire.
  - ⛔ **(a) — CHOISIR UNE VALEUR SUR DES DURÉES : NON FONDABLE AUJOURD'HUI, ET C'EST MESURÉ.** La
    quantité qu'un budget **LIE** est le **maximum PAR TEST** — le mode de défaillance est
    l'expiration, les 22 signatures du 10/09 sont par test. Or le dépôt n'en a que **deux points
    isolés, sur deux suites, à deux dates** : le test le plus lourd au repos tient dans environ
    **un treizième** des 5 000 ms (01/09, le rouge exigeant un facteur d'environ **55×**, donc de
    la contention), et l'API rend **2,1× de marge** à 8, 24 et 48 processus (02/09, après le
    départ d'argon2). Un troisième point est **caduc** : argon2 à 3,4 s de 5 s au repos, sorti de
    l'unitaire à D271. ⛔ **Et sa DISPERSION n'a jamais été mesurée** — les 12 passes de D291
    mesurent la durée **de suite entière** (16,37 à 17,95 s), pas le maximum par test. Le critère
    du rang 9 exige déjà, pour un simple nombre de passes, **la marge sur la contrainte liante ET
    sa dispersion** : un budget en demande au moins autant.
  - ✅ **(b) — ÉCRIRE LA VALEUR EN VIGUEUR : FONDABLE, ET ELLE NE DEMANDE PAS QUE LES ~20 %
    SOIENT EXPLIQUÉS.** Aujourd'hui **5 000 ms n'est écrit nulle part** dans les quatre
    configurations unitaires (remesuré le 16/09 : seule `vitest.config.int.ts` déclare un budget).
    Personne ne peut donc distinguer une **politique** d'un **héritage** — et c'est littéralement
    ce que dit ce report : « un budget non écrit n'est pas une garde ». Le lot mesure le maximum
    par test des quatre suites **au repos**, écrit le budget **à la valeur déjà en vigueur**, avec
    les marges mesurées à côté. **Rien ne change de comportement** ; ce qui change, c'est qu'une
    dérive devient visible et qu'un changement futur devient arbitrable.
    ⛔ **CONTRAINTE RETENUE PAR KO** : **N — le nombre de passes — se DÉRIVE de la dispersion du
    maximum PAR TEST, mesurée DANS LE MÊME LOT.** Il ne se choisit pas, et il ne s'hérite pas
    d'un autre relevé : la quantité n'a jamais été mesurée, donc sa dispersion se produit ici ou
    le lot n'a pas de base.
    ⚠ **COMPATIBLE AVEC L'INTERDIT DE CE REPORT** — « le remède n'est pas d'écrire un
    `testTimeout` plus grand » : (b) écrit **la même** valeur, pas une plus grande. ⚠ **Et tout
    multiplicateur au-dessus du maximum observé serait une ASSURANCE, pas une mesure** : il
    s'écrirait comme telle, d'avance. (b) n'en porte aucun.
  ⇒ ~~**CANDIDAT DÉSIGNÉ DU RANG 17, NON ARBITRÉ** : « je l'ouvrirai après ce lot » (Ko, 16/09).~~
  ⛔ **ARBITRÉ PAR KO LE 20/09/2026 (D295) — C'EST LE RANG 17, FORME (b), ET SON PREMIER LOT EST UN
  CADRAGE SEUL.** Barré plutôt qu'effacé (D276).
  ⛔ **CETTE ENTRÉE RESTE OUVERTE, ET CE N'EST PAS UN OUBLI** : le cadrage n'écrit **aucun**
  `testTimeout` — il écrit la quantité que le budget lie, la règle de dérivation de N **avant** les
  chiffres, le protocole de calibration et les modes de défaillance. **C'est le lot de CODE qui
  suivra qui épuisera cette entrée**, et c'est lui qui portera le compteur de lots non certifiés à
  UN. ⇒ Le cadrage : section « PROCHAIN LOT — rang 17 » de `ZWADJ_CONTINUITE.md`.
  ⛔ **(D296, 20/09/2026) LE LOT DE CODE EST ARBITRÉ AU RANG 17 PAR KO — ET BLOQUÉ LE MÊME JOUR, AVANT
  TOUTE LIGNE.** La source que le cadrage prescrit, la `duration` du **reporter JSON**, compte les
  `beforeEach`/`afterEach` ; `testTimeout` n'enveloppe que la fonction du test. Le bras de
  discrimination rend **1 208 à 1 218 ms** là où il exige moins de 100 — et `client` comme `pro`
  portent des hooks **globaux**, donc aucun de leurs tests n'y échappe. **Toute sortie réécrit une
  pièce du cadrage : elle appartient à Ko.** Cette entrée reste **ouverte**, le compteur à **zéro**.
  ⇒ État et sorties : point d'entrée du rang 17 et section D296 de `ZWADJ_CONTINUITE.md`.
  ⛔ **(D297, 21/09/2026) RENDUE FAUSSE PAR MESURE** : le plus lourd test d'`apps/api` tient, hooks
  compris, en ~~362,7 ms au repos — marge ≥ 4 637 ms~~ **370,7 ms passe froide comprise — marge ≥ 4 629 ms**
  (D298 : la marge écrite comprend les passes froides ; 362,7 / ≥ 4 637 est le chiffre hors froide).
  ⚠ **Ce lot rendra vraie ou fausse PAR MESURE** la ligne « `testTimeout` de `apps/api` serré à
  5 s » des « décisions encore ouvertes », barrée le 16/09 pour cause d'héritage pris pour un
  réglage (D294).

- **[MÉTHODE][P1]** ⛔ **EXIGER LE SECTEUR PROTÈGE LES MESURES, PAS LE DÉVELOPPEMENT QUOTIDIEN —
  RAPPORTÉ LE 12/09/2026 (D290), NON CORRIGÉ, ET C'EST DÉLIBÉRÉ.**
  Le point 6 du critère et la règle d'`AGENTS.md` interdisent désormais qu'une mesure qui entre
  dans une décision soit prise sur batterie. ⛔ **Mais si le régime batterie convertit bien une
  durée en verdict, il le fera encore quand une suite se lancera débranchée — et là, personne ne
  mesure.** Un développeur qui lance `pnpm test` dans un train verra des échecs que le code n'a
  pas produits, et cherchera dans le code.
  ⚠ **CE QUI EST MESURÉ** : − 41 % sur `test:int`, − 63 % sur les campagnes (D283) ; un budget
  hérité de **5 000 ms** non écrit dans les quatre suites unitaires. ⛔ *(D297 : écrit depuis le
  21/09/2026, à la même valeur — le budget n'est plus hérité, il est déclaré.)*
  ⛔ **CE QUI N'EST PAS MESURÉ, ET C'EST LE POINT** : **que ce soit la cause du cas rouge du
  09/09.** Le terme reste **NON IDENTIFIÉ** — trois termes écartés ne font pas une cause trouvée,
  et **273/287 avec 22 délais dépassés n'a à ce jour aucune explication établie**. ⚠ Écrit pour
  qu'aucune session future ne lise la clotûre du rang 13 comme « la question est réglée ».
  ⇒ **Remède possible, NON arbitré** : une garde qui refuse ou avertit quand une suite démarre
  hors secteur. Ce serait du **code**, donc un lot, donc un rang — et la session n'arbitre pas
  l'ordre des rangs.

- **[MÉTHODE][P0]** ⛔ **LA BORNE DE WORKERS DE D270 N'EXISTE QUE DANS `pro` — UN REMÈDE
  MESURÉ, CHIFFRÉ, ÉCRIT, ET APPLIQUÉ À UNE SUITE SUR QUATRE.**

  ⛔ **CETTE ENTRÉE A UN RANG DEPUIS LE 12/09/2026 (D289) : c'est le RANG 13**, arbitré par Ko.
  ~~Sans rang, désignée seulement.~~ ⇒ **Son cadrage est ÉCRIT** — section « PROCHAIN LOT —
  rang 13 » de `ZWADJ_CONTINUITE.md` : la grandeur y est **nommée** (mémoire disponible **par
  worker**, **pendant** la passe), le protocole de dérivation des bornes est fixé d'avance, et
  la démonstration est spécifiée. ~~⚠ **Le lot de CODE reste à faire**~~ ⛔ **LE LOT DE CODE A EU LIEU LE 12/09/2026 (D290),
  ET IL N'A POSÉ AUCUNE BORNE** ; cette entrée n'est donc **pas** close, et ce qui suit reste
  la mesure d'origine.
  ⇒ **TROIS TERMES SONT ÉLIMINÉS** : la RAM d'ouverture (D289), le **chemin d'invocation**
  racine-contre-filtré (**11 workers contre 11**, 1,6 % d'écart de durée sur un bruit de
  19 %, sérialisation dénombrée stricte), et le **nombre de workers** comme grandeur propre.
  ⛔ **ET LES DEUX CHIFFRES DE CETTE ENTRÉE SONT PÉRIMÉS** : le creux de 2 652 Mo appartient
  aux **54 min** des portes et campagnes — isolée, la suite creuse **1 329 Mo** — et
  « 12 à 14 workers » comptait des **processus**, les workers sont **11**.
  ~~⇒ **CE QUI RESTE DÛ N'EST PLUS UNE BORNE** : c'est l'expérience du **RÉGIME
  D'ALIMENTATION**, seul terme non éliminé, dont **Ko produit la condition**. Protocole et
  deux issues en section D290.~~
  ⛔ **BARRÉ LE 13/09/2026 (D291)** : l'expérience batterie a été **refusée par Ko** avant toute
  mesure (clôture de D290). La dispersion de durée **à régime constant** est l'objet du
  **rang 14** (D291).
  ⛔ **ET LE CADRAGE A TROUVÉ QUE LA RAM D'OUVERTURE NE DISCRIMINE PAS** : le cas rouge du 09/09
  (4 636 Mo) tombe **entre** les deux cas verts du 12/09 (4 624 et 4 643). La contention à
  reproduire n'est donc pas une simple baisse de RAM de départ — voir le cadrage.

  | config | borne |
  |---|---|
  | `apps/pro/vite.config.ts` | ✅ `maxWorkers: 4` (D270, mesuré le 30/08) |
  | `apps/client/vitest.config.ts` | ⛔ aucune — **c'est la suite qui a rendu les 22 délais dépassés** |
  | `apps/api/vitest.config.ts` | ⛔ aucune |
  | `packages/api-client/vitest.config.ts` | ⛔ aucune |

  ⛔ **C'EST LA CONFIGURATION DE D277 SUR UN REMÈDE DE CODE** — la décision est écrite au bon
  endroit, elle n'a pas traversé jusqu'aux trois autres — **et elle vient de convertir une
  durée en verdict pour la DEUXIÈME fois** (30/08 sur `pro`, 09/09 sur `client`).
  ⚠ **LA GRANDEUR QUI DÉCIDE N'A TOUJOURS PAS DE NOM, ET ELLE EST MAINTENANT CHIFFRÉE.** Le
  commentaire de `apps/pro/vite.config.ts` nomme le mécanisme : « chaque worker porte un
  environnement jsdom complet ; le défaut de vitest suit le nombre de cœurs (12 ici) **SANS
  REGARDER LA MÉMOIRE DISPONIBLE** ». Mesuré le 10/09 par échantillonnage périodique : la
  passe fait tomber la RAM libre de **5 400 à 2 652 Mo** avec **12 à 14 workers**, et **66
  échantillons sur 104 sont SOUS la barre** — dont **zéro** machine au repos. ⇒ La grandeur
  est la **mémoire disponible PAR WORKER**, et personne ne l'a nommée ni le 30/08 ni le 10/09.
  ⛔ **NE PAS PROPAGER `maxWorkers: 4` PAR RÉFLEXE** : D270 a mesuré qu'elle coûte **+31 %**
  sur `pro` et que la sérialisation coûterait 2,6×. Une borne se **mesure** par suite ; celle
  de `pro` n'est pas transposable sans sa mesure.

- [x] ~~**[MÉTHODE][P0]** ⛔ **LA SOURCE D'ALIMENTATION N'EST DANS AUCUN RELEVÉ DU DÉPÔT, ET SON
  ABSENCE A COÛTÉ DEUX FENÊTRES DE CERTIFICATION.** Les relevés d'état machine ont toujours
  porté quatre quantités — RAM libre · `node` · CPU · inventaire. **Aucune ne voit
  l'alimentation.**
  ⇒ **Mesuré la nuit du 09→10/09/2026** : bascule sur batterie à **20:44:41** (au milieu de la
  porte `test:int`, qui enjambe l'instant), puis `Critical Battery Trigger Met` à **02:22:11**
  et **huit heures de veille**. **Pendant tout ce temps les quatre quantités étaient
  NOMINALES.** La porte dure a été tenue et elle n'a rien vu.
  ⇒ **Effet chiffré sur le même arbre et la même suite** : `test:int` **475 s sur batterie
  contre 279 s sur secteur** (−41 %) ; `lancer-campagnes --tout` **5 454 s contre 2 011 s**
  (−63 %). Le « +57 % inexpliqué » du 09/09 avait cette cause.
  ⚠ **CE N'EST PAS « LA SOURCE », C'EST LA SOURCE ET LE MODE ACTIF** : un mode bridé peut
  survivre au rebranchement tant que la charge est basse. **Rebrancher n'est pas être au
  régime secteur**, et seul un instrument calibré le distingue (retenu le 10/09 :
  `% Processor Performance`, repos 83,5 % / charge connue 128,6 % ; `CurrentClockSpeed`
  écarté, il rend `MaxClockSpeed` et ne distingue rien).
  ⇒ **DÉJÀ FAIT, et ce n'est pas ce report** : le critère du rang 9 porte désormais la
  cinquième quantité et les relevés périodiques. **CE QUI RESTE DÛ ICI** : les porter dans
  `neutralisation/sonde-etat-machine.py` — l'instrument vit toujours dans le **scratchpad**
  (réserve n°2 de D275, jamais levée), donc **irreproductible et incontestable par la session
  suivante**. ⚠ La nuit du 09→10/09 est la démonstration de ce que cette réserve coûte :
  l'instrument qui a raté la cause était précisément un instrument hors dépôt.~~
  ⛔ **TRAITÉ LE 11/09/2026 — RANG 11 (D286).** L'instrument est au dépôt : `neutralisation/sonde-etat-machine.ps1`
  (+ `echantillonneur-etat-machine.ps1` pour l'INTERVALLE, que deux extrémités ne voient
  jamais). ⚠ **Écart au nom annoncé** : `.ps1` et non `.py` — les cinq quantités sont des
  compteurs Windows, et les lire depuis Python reviendrait à lancer powershell.
  ⚠ **ET LA CALIBRATION DE 2024 N'EST PLUS HÉRITÉE** : `-Calibrer` rejoue la séparation des
  régimes ici et maintenant. Motif mesuré le 11/09 : une charge de calibration **elle-même
  bridée** rendait 3,7 s de CPU sur 3 s là où 12 cœurs en offrent 36, et faisait conclure
  « l'instrument ne sépare pas les régimes ». Bridage retiré : **34,2 s sur 3 s**.
  ⛔ **CONTRADICTION RELEVÉE, ET TRANCHÉE PAR LA MESURE** : le message de Ko du 11/09 dit
  « les trois `[MÉTHODE][P0]` du 10/09 restent ouverts et ne sont pas de ce lot ». Celui-ci
  **en était**, et le rang 11 qu'il a lui-même arbitré le traite. Quand une phrase et l'état
  mesuré se contredisent, **c'est l'état qui fait foi** (D276) — l'entrée est donc fermée,
  et la contradiction écrite plutôt que tue. **Les deux AUTRES restent ouverts.**

- **[INFRA][P3]** ⚠ **LA SONDE COMPTE LES PROCESSUS `node` SANS DISTINGUER UN OBSERVATEUR
  D'UN WORKER DE TEST.** La condition écrite par D275 porte sur les **observateurs de
  fichiers** (`next dev`, `vite`, `tsc --watch`) qui recompilent pendant qu'une suite lit les
  mêmes fichiers — c'est la seule piste non écartée de l'intermittence de D274. Mais
  `NODE=15` relevé pendant `pnpm test:int` le 11/09/2026, ce sont **les workers des suites
  elles-mêmes**, et le chiffre ne dit pas lequel est lequel.
  ⇒ **Conséquence actuelle, et elle tient** : c'est le relevé d'**OUVERTURE**, machine au
  repos, qui porte la condition (`NODE=0`). Le relevé pendant la mesure ne peut pas la porter.
  ⇒ **Affinage possible** : relever la **ligne de commande** des processus `node`
  (`Get-CimInstance Win32_Process`) et compter séparément ceux qui portent `dev`, `vite`,
  `--watch`. ⚠ **À calibrer** sur un cas connu — une pile `dev` lancée exprès — sinon
  l'instrument classerait sans qu'on sache s'il classe juste.
  ⛔ **(D300, 22/09/2026) UNE RÈGLE DE CERTIFICATION S'ADOSSE DÉSORMAIS À CETTE DISTINCTION.** Ko a comblé le
  point 7 du critère : la barre porte sur l'état ambiant, relevé à `node` = 0 ; un creux pendant une mesure
  **« avec les seuls `node` de cette mesure »** est la charge certifiée ; un creux avec `chrome` ou un
  **processus étranger** disqualifie la fenêtre. ⇒ **Ce que l'instrument en voit, mesuré sur les huit creux
  de D299** (`docs/preuves/D300/etape0/`) : l'**échantillonneur** — pas seulement la sonde — ne relève que
  `node`, `chrome` et `nb_proc`, **sans nom ni ligne de commande**. La clause `chrome` est outillée ; « les
  seuls `node` de cette mesure » ne s'établit que **par encadrement** (0 avant, 0 après) ; un étranger qui ne
  s'appelle ni `chrome` ni `node` ne se voit qu'au compte `nb_proc`, que la mesure fait elle-même bouger
  (**+6 à +20** dans les huit creux, sous Playwright comme sous vitest). ⇒ **L'affinage ci-dessus vaudrait
  pour les deux instruments.** ⚠ **Le P3 date d'avant qu'une règle de certification en dépende** — sa
  réévaluation appartient à Ko ; c'est du code de `neutralisation/`, donc un lot qui compte.
  ⛔ **(D301, 22/09/2026) LA CLAUSE DE DISQUALIFICATION QUI S'Y ADOSSAIT EST RETIRÉE.** Ko a réduit le point 7 à ce
  qui se mesure : ~~un creux avec `chrome` ou un **processus étranger** disqualifie la fenêtre~~ ⇒ un creux avec
  `chrome` > 0 disqualifie ; les autres processus étrangers, `node` compris, **ne sont pas mesurés** pendant la
  fenêtre — limite déclarée. L'**inventaire** a son entrée propre (`[INFRA]` du 22/09/2026, D301). Celle-ci garde
  son objet : **classer** les `node` — ce qui rendrait « les seuls `node` de cette mesure » mesurable PENDANT la
  fenêtre, et plus seulement par encadrement.

- **[DOC][P1]** ⛔ **LE POINTEUR « RANG SUIVANT » EST À ~330 LIGNES DU DÉBUT DE L'ORDRE DES
  RANGS, ET IL S'ÉLOIGNE D'UN RANG PAR LOT.** Relevé le 11/09/2026 par une reprise à froid :
  la section D270 de `ZWADJ_CONTINUITE.md` — celle que l'en-tête désigne pour répondre à
  « QUEL lot vient ensuite » — ouvre l. 4412 et sa réponse vit l. **4838**. Entre les deux,
  douze rangs clos et leurs cadrages, dont le seul critère de certification du rang 7 fait
  ~90 lignes.
  ⇒ **Le coût est mesuré, pas supposé** : une reprise doit soit traverser les 330 lignes,
  soit **savoir d'avance** d'aller à la fin — c'est-à-dire disposer d'une information que le
  pointeur ne donne pas.
  ⚠ **CE N'EST PAS UN APPEL À RÉSUMER LA SECTION.** Chaque rang clos porte son MOTIF, et
  l'ordre lui-même écrit pourquoi : « un ordre sans motif ne se corrige pas, il se recopie »
  (quatrième écriture, 03/09). Élaguer les motifs rouvrirait la porte que quatre révisions
  d'ordre ont fermée. ⛔ **Ce report demande une décision de FORME, pas un élagage** — par
  exemple porter l'état courant en TÊTE de la section, les rangs clos restant dessous.
  ⚠ **Et il ne se traite pas en écrivant un numéro de rang quelque part** : c'est très
  exactement le compteur figé que D283 a retiré de l'en-tête pour cette raison.
  ⛔ **(D300, 22/09/2026) TRAITÉE À MOITIÉ PAR LE RANG 20 — L'ENTRÉE RESTE OUVERTE.** Ko a arbitré le
  **titre** (« ## ORDRE DES RANGS — QUEL lot vient ensuite »), pas la forme que cette entrée proposait.
  **Mesuré** (`docs/preuves/D300/deplacement/distances.py`, sur `0a8235d` puis sur l'arbre) : le pointeur
  « section D270 » tombait **333** lignes au-dessus de l'ordre et **840** au-dessus du rang courant — ce
  préambule-là **a disparu**. ⛔ **Mais la distance que CETTE entrée chiffre — dans l'ordre, de son début à
  la réponse — ne raccourcit pas** : **507** au commit d'avant, davantage après (le titre et son introduction
  s'y ajoutent ; valeur de clôture dans la même pièce). ⇒ **Ce qui a changé** : l'introduction de l'ordre dit
  désormais **où** est la réponse — « la DERNIÈRE ligne “⇒ RANG N” » —, soit l'information que « le pointeur
  ne donne pas », **sans écrire de numéro de rang**. **Ce qui reste** : la traversée elle-même ; une décision
  de forme au-delà du titre appartient à Ko.

- [x] ~~**[DOC][P3]** ⚠ **COQUILLE DANS UN FICHIER D'AUTORITÉ** : section D286 de
  `ZWADJ_CONTINUITE.md`, « l'écart est écrit ici plutôt que **tu** » — phrase tronquée
  (« plutôt que tu », pour « plutôt que passé sous silence » ou « que tu »). Relevée le
  11/09/2026, **non corrigée**, parce qu'elle vit dans une section de session close et que
  la corriger seule vaut moins qu'une passe groupée. Sans conséquence de lecture.~~
  ⛔ **FERMÉE LE 12/09/2026 (D289) — CE N'EST PAS UNE COQUILLE, ET LE SIGNALEMENT ÉTAIT UNE
  MÉSAUDITION.** `tu` est le **participe passé de « taire »**, accordé au masculin « l'écart » :
  « l'écart est écrit ici plutôt que **tu** » = *plutôt que passé sous silence*. La même
  tournure porte « tu**e** » ailleurs dans le backlog, accordée à « la **contradiction** ».
  **Les deux sont justes ; il n'y a rien à corriger.**
  ⚠ **ENTRÉE BARRÉE, PAS EFFACÉE** (D276) : effacée, elle se resignalerait de bonne foi au
  prochain balayage, par quelqu'un qui ignore qu'elle a déjà été jugée.
  ⛔ **ET CE QU'ELLE A COÛTÉ EN PASSANT, QUI VAUT PLUS QUE L'ENTRÉE** : en la vérifiant, une
  session a d'abord conclu — et **écrit dans `AGENTS.md`** — que la chaîne « n'avait jamais
  existé dans aucun commit », parce que `grep` et `git log -S` ne la trouvaient pas. **Elle
  existe** : la phrase **enjambe un retour à la ligne**, et ni l'un ni l'autre ne franchit un
  saut de ligne. ⇒ **Ces fichiers sont enveloppés à ~95 colonnes — toute expression de plus de
  quelques mots y est coupée au moins une fois.** Tout balayage d'un fichier d'autorité se fait
  donc sur le **texte aplati**, jamais sur ses lignes. Affirmation fausse retirée d'`AGENTS.md`
  et remplacée par cette mesure le 12/09.

- **[INFRA][P2]** ⚠ **L'OUTIL D'ÉDITION DES FICHIERS D'AUTORITÉ EST RESTÉ UN SCRIPT JETABLE
  DU SCRATCHPAD, ET C'EST LE CONTRAIRE DU PRINCIPE DU RANG 11.** `ed.py`, écrit le
  11/09/2026 pour D287, porte deux gardes payées **dans ce lot même** :
  1. `norm()` — normalise le remplacement en CRLF **avant** d'écrire. Motif : un bloc
     triple-quoté a injecté **61 LF nus** dans un fichier CRLF pur, et l'assertion ne l'a vu
     qu'APRÈS l'écriture ;
  2. le **genre dérivé** — `substitution` / `insertion` / `suppression` se déduit de
     `apres.count(avant)`, il ne se déclare plus. Motif : le genre a été déclaré **faux deux
     fois**, parce qu'une **insertion au MILIEU d'une ancre la DÉTRUIT** et devient une
     substitution au sens du compte. **Un genre déclaré peut mentir ; un genre dérivé non.**
  ⇒ **Ce qui est dû** : le versionner sous `neutralisation/` avec l'en-tête exigé par D286 —
  mode d'emploi, pourquoi il existe, instruments écartés, calibration rejouée à chaque
  invocation. ⚠ **Sa calibration a un cas limite tout prêt** : une insertion au milieu d'une
  ancre, dont le verdict attendu est `substitution` — c'est le cas qui l'a fait naître.
  ⚠ **MÊME CLASSE QUE LE COMPARATEUR DE DÉRIVE DE D286**, resté jetable lui aussi : deux
  instruments hors dépôt en deux lots, sur le lot qui a fait entrer les instruments au dépôt.
  ⛔ **TROISIÈME DE LA MÊME CLASSE, AJOUTÉ LE 12/09/2026 (D288)** : `edcrlf.py`, écrit pour
  les écritures documentaires du rang 12 et **resté dans le scratchpad**. Il porte une garde
  de plus, payée elle aussi dans son propre lot : **il assertit le compte d'occurrences AVANT
  d'écrire et refuse sans rien toucher** s'il ne trouve pas le compte attendu. ⚠ Il est
  calibré sur ses **deux bras** (compte juste ⇒ écrit et normalise le LF ; compte faux ⇒
  refuse, fichier inchangé) — mais **une calibration hors `git` n'est pas rejouable**, ce qui
  est le reproche exact de D286. ⇒ **Trois instruments, trois lots consécutifs.**
  ⛔ **ET CE QUE D288 A MESURÉ SUR LUI VAUT POUR SON EN-TÊTE, LE JOUR OÙ IL SERA VERSÉ** :
  un outil d'édition **ne protège pas d'une entrée déjà corrompue**. Le 12/09, bash a mangé
  cinq jetons entre accents graves d'un texte passé à `python3 -c` entre guillemets doubles ;
  l'outil a rapporté « 1 remplacement, 0 LF nu, marqueur présent » — **tout juste, et le
  fichier était faux**. ⇒ Son mode d'emploi doit dire que **la vérification qui compte est la
  relecture du fichier**, pas le succès de l'outil.
  ⛔ ~~**Il touche `neutralisation/`, donc c'est du code : il ne s'ouvre pas à deux lots non
  certifiés.**~~ **CONDITION LEVÉE LE 12/09/2026 (D288)** : la certification du rang 12 a
  ramené le compteur de lots de code non certifiés **à ZÉRO**. Il touche toujours
  `neutralisation/`, c'est toujours du code — **mais plus rien ne le bloque**, il lui manque
  seulement un rang arbitré par Ko.
  ⚠ **C'EST UNE PERMISSION PÉRIMÉE AU SENS DE D287, ET ELLE A ÉTÉ TROUVÉE PAR LA PASSE QUI
  CHERCHE CE QUE LE LOT REND PERMIS** — pas par une recherche de contradiction : cette phrase
  ne contredisait **aucun mot** du lot de certification, elle en dépendait.

- **[INFRA][P2]** ⚠ **TROIS HARNAIS N'ONT PAS DE GARDE `if __name__ == "__main__"`, ET LES
  IMPORTER JOUE LA CAMPAGNE.** Relevé le 11/09/2026 sur les 26 harnais :
  `neutralize-act-plafonds.py`, `neutralize-argon2.py`, `neutralize-horloge.py`.
  ⇒ **Conséquence exécutoire** : `neutralisation/verifier-mutations.py` **REFUSE** de les
  importer et les compte NON COUVERTS — il ne peut donc pas prouver que leurs mutations sont
  posées, et une de leurs cibles déclarée « muette » resterait indistinguable d'un
  remplacement fantôme.
  ⚠ **Ce n'est pas un défaut du vérificateur, c'est une limite nommée** : le refus vaut mieux
  que l'import, qui muterait des fichiers sources sur un arbre propre.
  ⇒ **Remède** : envelopper le corps de ces trois harnais dans une fonction `main()` sous
  garde. ⛔ **C'est un lot qui touche des campagnes, donc il peut dégrader une porte** — il ne
  s'ouvre pas dans la foulée d'un autre.

- **[INFRA][P2]** ⚠ **SIX CIBLES DE `neutralize-404.py` NE SONT PAS DES SUBSTITUTIONS DE
  TEXTE**, et le vérificateur de mutations n'a rien à y prouver : elles RENOMMENT, CRÉENT ou
  SUPPRIMENT un fichier (`genre` = `renommer` / `creer` / `supprimer`). Comptées NON
  COUVERTES au 11/09/2026.
  ⇒ **Ce qui serait dû** : une preuve d'une autre nature — le fichier cible existe-t-il avant,
  a-t-il disparu après. ⚠ **Elle n'est pas écrite, et l'écrire n'est pas gratuit** : c'est
  précisément la classe de cibles qui a fait naître la garde de ROUTAGE de D249 (« un nom de
  fichier spécial est une liste fermée »), donc leur preuve porte sur des noms de fichiers,
  pas sur du contenu.

- **[INFRA][P2]** ⚠ **LE COMPARATEUR DE DÉRIVE DE SOMME DE CONTRÔLE EST RESTÉ UN SCRIPT
  JETABLE — ET C'EST LE CONTRAIRE DU PRINCIPE DU RANG 11.** Écrit le 11/09/2026 pour l'étape 0
  (confronter les 27 migrations du dossier à `_prisma_migrations`), calibré sur les octets
  d'avant restauration, puis **jeté**. Le rang qui a fait entrer les instruments au dépôt en a
  donc laissé un dehors, et l'écart est écrit plutôt que tu.
  ⇒ **Ce qu'il ferait** : `neutralisation/sonde-derive-migrations.py` — pour chaque dossier de
  `prisma/migrations/`, comparer le sha256 des octets au `checksum` stocké ; rendre ≠ 0 sur
  toute dérive ou toute migration absente du journal. Calibration : les octets d'une migration
  volontairement modifiés doivent le faire ROUGIR.
  ⚠ **Motif de l'utilité, et il est mesuré** : `migrate deploy` et `migrate status` sortent
  **tous deux en 0** sur une base dérivée, sans un mot. Aucune porte du dépôt ne voit cette
  classe de défaut.

- **[INFRA][P1]** ⚠ **UN `.ps1` NON-ASCII SANS BOM NE S'EXÉCUTE PAS, ET LA TÂCHE REND
  « exit code 0 ».** Mesuré le 10/09 : la passe complète est morte sur `Missing closing '}'`
  — Windows PowerShell 5.1 lit un fichier sans BOM en **ANSI**, et le décodage casse la
  structure. ⛔ **C'est le pendant EN ENTRÉE du piège de console cp1252 (D268)**, que le dépôt
  n'avait jamais nommé : D268 a corrigé la SORTIE des scripts Python, personne n'avait regardé
  l'ENTRÉE des scripts PowerShell.
  ⚠ **ET LE SYMÉTRIQUE, MESURÉ LE 11/09/2026 : UN BOM *DOUBLÉ* CASSE AUTANT QU'UN BOM
  ABSENT.** Relire un `.ps1` en `utf-8` au lieu de `utf-8-sig` transforme le BOM existant en
  **contenu** ; en préfixer un second laisse un `U+FEFF` devant `param`, qui **cesse alors
  d'être le bloc de paramètres**. PowerShell rapporte l'erreur sur `param(`, **à 60 lignes
  de la cause**. ⇒ **Tout script qui réécrit un `.ps1` retire les BOM empilés avant d'en
  reposer UN**, et le vérifie en octets.
  ⇒ **Règle** : tout `.ps1` portant un octet non-ASCII s'écrit **avec BOM**, et **le parse se
  contrôle avant de lancer** (`[System.Management.Automation.Language.Parser]::ParseFile`).
  ⚠ Le contrôle a découvert au passage un second script **jamais exécuté depuis sa
  réécriture** : il aurait échoué de la même façon. **Un code 0 sur un script qui n'a pas
  parsé est le vert le plus creux de la série.**

### Reports décidés, non oubliés

- **[DOC][P2]** Le préambule du **registre des décisions** empile cinq avertissements contre
  les compteurs figés, puis en porte un : « 217 des 241 … 218 sur 242 », déclaré « non
  recompté depuis » le 28/08. Il est aujourd'hui en retard de **quatorze** décisions.
  ⚠ **Déclaré, donc ce n'est pas un défaut** — c'est la forme que le fichier exige. Rapporté
  parce que c'est exactement la forme dont il se méfie ailleurs, dans le paragraphe qui existe
  pour s'en méfier.

## Reports du 09/09/2026 — S11-b étapes 4→6 (D282)

⚠ **AUCUN N'EST CORRIGÉ, ET C'EST LA RÈGLE** : un défaut croisé se rapporte, il ne se
corrige pas dans un lot qui parle d'autre chose.

### ⛔ Ouverts, mesurés, NON corrigés

- **[INFRA][P1]** ⛔ **`migration-non-empty.int-spec.ts` SE PÉRIME À CHAQUE MIGRATION, ET
  CE N'EST PLUS UN ACCIDENT — C'EST SA CONCEPTION.** Ce harnais mesure « ce que fait **LA
  DERNIÈRE** migration sur une base non vide ». Conséquence mécanique : à chaque lot qui en
  ajoute une, sa sonde doit changer — **sixième changement en sept lots**, relevé dans ses
  propres commentaires (`sent_via`, effet du tri D166, `valid_until`, `CANCELLED`, l'index
  d'E3d-1, puis l'agrégat de D282).
  ⛔ **ET CE N'EST PAS QU'UNE CORVÉE : LA GARANTIE DU LOT PRÉCÉDENT DEVIENT INTESTABLE.**
  Mesuré le 09/09 : E3d-1 ayant cessé d'être la dernière, son nettoyage — départage sur
  `(created_at, id)`, doublons EXPIRÉS et non supprimés — n'a **plus jamais** de base non
  vide à doublons où se prouver, et son semis à trois `PENDING` est devenu **impossible**
  (l'index unique partiel s'applique désormais avant le semis). Trois assertions retirées
  par écrit. **Le même sort attend l'agrégat de D282 au prochain lot qui ajoutera une
  migration** — c'est écrit d'avance dans le fichier.
  ⇒ **REMÈDE, NON FAIT** : un harnais qui sème AVANT une migration **CHOISIE**, pas avant
  la dernière. C'est autre chose que B9/D123, et le fichier le disait déjà pour la sonde
  D166 : « à inscrire au backlog, pas à improviser ici ».

- **[DOC][P3]** ⚠ **UN TITRE AU FUTUR QUI SURVIT À SA RÉPONSE COÛTE TROIS LECTURES À CHAQUE
  REPRISE.** Relevé le 10/09/2026 par une reprise à froid, **rapporté sans être corrigé** sur
  consigne de Ko. `ZWADJ_CONTINUITE.md` porte le titre « **Prochaine mesure : SÉPARER les deux
  variables confondues** », dernière sous-section de « Session du 03/09/2026 — rang 6 ».
  ⇒ **LA MESURE A ÉTÉ JOUÉE**, et sa réponse vit sous un autre titre, dans une section
  physiquement plus haute donc plus récente : « D274 — ⛔ CE QUE L'EXPÉRIENCE DE SÉPARATION A
  RENDU, ET CE QU'ELLE N'A PAS RENDU » — elle n'a départagé ni la contention ni les observateurs
  de fichiers. **Rien n'est en suspens.**
  ⚠ **CE N'EST DONC PAS UN DÉFAUT D'ÉTAT, C'EST UN DÉFAUT DE FORME** — et il ne se voit que par
  la voie que `CLAUDE.md` prescrit : lire **par SECTION**, donc naviguer par la carte des titres.
  Un lecteur descendant croise la réponse avant la question et ne voit rien ; un lecteur qui
  relève les titres lit « Prochaine mesure » au futur et l'ouvre pour rien. **Coût mesuré sur la
  reprise du 10/09 : trois lectures** — la sous-section, sa section englobante, puis celle qui
  portait la réponse.
  ⇒ **REMÈDE, NON FAIT** : un titre de sous-section datée se met au PASSÉ une fois répondu, ou
  porte son renvoi (« → réponse : D274 »). ⚠ **Le corriger n'entrait pas dans le rang 10** : un
  défaut croisé se RAPPORTE, il ne se corrige pas dans un lot qui parle d'autre chose.

- ~~**[API][P0]** ⛔ **LES DEUX ÉCHÉANCES NE SONT ASSERTÉES QUE « NON NULLES » — INTERVERTIR
  LEURS CONSTANTES SERAIT INVISIBLE.**~~ ⇒ ⛔ **CORRIGÉ ET MESURÉ LE 11/09/2026 (D285)** — clôture
  en fin d'entrée. Le constat d'origine est conservé tel quel : il dit ce à quoi le lot répondait. Relevé le 09/09 sur l'ensemble des specs :
  `bookings.int-spec.ts:156` vérifie `expiresAt` **not null**, `:373` vérifie
  `paymentDueAt` **not null**. **Aucune assertion ne porte sur leur VALEUR.**
  ⇒ Échanger `PRO_RESPONSE_DAYS` (7 jours) et `PAYMENT_WINDOW_HOURS` (48 h) entre les deux
  sites d'appel produirait deux dates parfaitement non nulles, et **rien ne rougirait** —
  y compris la spec unitaire neuve de D282, qui mesure la FORMULE et ne peut rien dire de
  la constante que l'appelant lui passe.
  ⛔ **C'EST LE CHEMIN DE L'ARGENT** : `paymentDueAt` est ce sur quoi E3 décidera si un
  règlement arrive à temps. ⚠ **Aucune cible de neutralisation n'a été écrite pour ce cas
  dans D282, et c'est délibéré** : elle serait **muette par construction** avec les mesures
  existantes, et une cible muette fait sortir la campagne en échec sans rien apprendre.
  ⇒ **REMÈDE, NON FAIT** : exporter les deux constantes et faire assertir la DURÉE par la
  spec d'intégration — l'attendu venant de la constante partagée, jamais recopié.
  ⛔ **DEVENU LE RANG 10 LE 10/09/2026, ARBITRÉ PAR KO — CADRÉ, TOUJOURS PAS CORRIGÉ (D284).**
  Le cadrage vit dans `ZWADJ_CONTINUITE.md`, section « **PROCHAIN LOT — rang 10** » : six modes
  de défaillance écrits avant toute ligne de code, deux cibles de neutralisation nommées
  d'avance, un point d'arbitrage soulevé. ⚠ **Le remède reste NON FAIT** : cette entrée ne se
  barre qu'avec le code, en session neuve.
  ⇒ **TROIS FAITS QUE CETTE ENTRÉE N'AVAIT PAS, et qui changent le geste** :
  1. la garde à écrire **porterait une date de péremption** — `bookings.int-spec.ts:32` porte
     `EVENT_DATE = "2027-08-15"`, qui satisfait la condition « au-delà des deux fenêtres »
     **par accident du calendrier** et cesse de la satisfaire le **08/08/2027**. La fixture doit
     **dériver** sa date des constantes ; et `EVENT_DATE` **ne se corrige pas en place**, `:167`
     et `:511` en dérivant des instants ISO exacts qui mesurent le créneau franchissant minuit ;
  2. **l'égalité exacte n'est disponible que d'un côté** : `expiresAt` naît de l'horloge **Node**
     alors que le seul instant exposé (`createdAt`) naît de l'horloge **PostgreSQL** ⇒ assertion
     **bornée** ; `accepted_at` étant **persistée**, l'acceptation admet l'égalité **exacte** ;
  3. ~~la consigne « les constantes rejoignent `booking-deadline.ts` » contredit une phrase
     écrite de ce module : l'en-tête s'amende dans le même geste~~ ⛔ **BARRÉ LE 10/09/2026 —
     KO S'EST DÉJUGÉ**, le heurt signalé par le cadrage ayant montré que l'amendement ÉTAIT le
     défaut. ⇒ **Les deux constantes sont EXPORTÉES depuis `bookings.service.ts`** et la spec les
     importe de là ; `booking-deadline.ts` n'est pas au diff. Précédent mesuré : **9 fichiers** de
     `test/int/` importent depuis `../../src/`, dont `INDEX_UNE_ATTENTE` pour confronter
     l'autorité. ⇒ **Trois fichiers attendus au lieu de quatre.**
  ⚠ **Deux affirmations de cette entrée ont été confrontées à la source le 10/09 : `:156` et
  `:373` sont EXACTES au mot.** Relevé au passage et absent d'ici : `:157` assertit que
  `paymentDueAt` est **nulle à la création** — une vraie garde, que le lot ne touche pas.
  ⛔ **CLÔTURE, 11/09/2026 (D285) — LE REMÈDE EST FAIT, ET IL EST MESURÉ.** Les quatre constantes
  (`PRO_RESPONSE_DAYS`, `PAYMENT_WINDOW_HOURS`, `DAY_MS`, `HOUR_MS`) sont **exportées** de
  `bookings.service.ts` ; `bookings.int-spec.ts` les **importe** et assertit la DURÉE —
  encadrement par deux instants qu'elle mesure elle-même pour `expiresAt`, **égalité exacte**
  contre `accepted_at` persistée pour `paymentDueAt`. Fixture **dédiée**, date et marge
  **dérivées des constantes** ; `EVENT_DATE` laissée intacte.
  ⇒ **L'AVANT/APRÈS, ET C'EST LUI QUI FAIT LA CLÔTURE** : les cibles **12** et **13** de
  `neutralize-s11b.py`, jouées sur l'arbre d'AVANT, étaient **MUETTES toutes les deux** —
  mutations pourtant **prouvées POSÉES** par un instrument séparé, ce qui écarte le remplacement
  fantôme. Après le lot elles **mordent** : `neutralize-s11b --int` passe de **11/11 à 13/13**, et
  `test:int` de **434/36 à 436/36**.
  ⚠ **ÉCART AU CADRAGE, ASSUMÉ ET ÉCRIT** : le cadrage annonçait **deux** constantes exportées ; il
  en faut **quatre**, `DAY_MS`/`HOUR_MS` étant privées elles aussi et `@zwadj/types` n'en portant
  aucun équivalent. Motif complet en section **D285** de `ZWADJ_CONTINUITE.md`.
  ⚠ **CE LOT N'EST PAS CERTIFIÉ** : il compte pour UN dans les deux/trois.

- [x] ~~**[INFRA][P1]** ⚠ **MODIFIER UN FICHIER DE MIGRATION DÉJÀ APPLIQUÉ CRÉE UNE DÉRIVE DE
  SOMME DE CONTRÔLE, ET PRISMA N'EN DIT RIEN.** Mesuré le 09/09 : après ajout d'un
  commentaire à `20260909120000` (SQL inchangé), `_prisma_migrations` porte
  `4bf7e91e…b689` — le sha256 du fichier **avant** — tandis que le fichier vaut
  `8c34e7b0…b3db`. ⛔ **`migrate deploy` répond « No pending migrations to apply » et sort
  en 0**, `migrate status` répond « Database schema is up to date! ». Même famille que le
  piège déjà consigné : un code 0 qui ne dit pas ce qu'on croit.
  ⛔ **LES FAITS, EN ENTIER, POUR QUE LA SESSION QUI REPRENDRA N'AIT RIEN À REDÉRIVER** —
  c'est là qu'on improvise, sinon :

  | | valeur |
  |---|---|
  | migration | `20260909120000_booking_quote_total_coherent` |
  | base concernée | `zwadj` (dev). ⚠ `zwadj_test` est recréée à chaque `test:int` : elle n'a **pas** la dérive |
  | empreinte STOCKÉE | `4bf7e91e3b4d2a8d66d5a863e1bc123b892108ad109006592d234a8e2320b689` |
  | empreinte CALCULÉE | `8c34e7b0ea92689cc4ceb6ed10cf103042fda5962c10e1bb703dd1ef82dab3db` |
  | nature de l'écart | **commentaire ajouté**, SQL **identique** — vérifié commentaires retirés |

  ```
  # stockée
  docker exec -i zwadj-db psql -U zwadj -d zwadj -t -c \
    "SELECT checksum FROM _prisma_migrations WHERE migration_name = '20260909120000_booking_quote_total_coherent';"
  # calculée (la somme de Prisma EST le sha256 des octets du fichier — vérifié deux fois)
  python3 -c "import hashlib;print(hashlib.sha256(open('apps/api/prisma/migrations/20260909120000_booking_quote_total_coherent/migration.sql','rb').read()).hexdigest())"
  ```

  ⇒ **REMÈDE POSSIBLE, NON FAIT ET NON AUTORISÉ** : `UPDATE _prisma_migrations SET checksum
  = '<la calculée>' WHERE migration_name = '20260909120000_booking_quote_total_coherent'`.
  ⛔ **KO A INTERDIT D'Y TOUCHER LE 09/09/2026**, et le refus d'improviser est le bon geste :
  c'est une écriture à la main dans le journal qui décide de ce qui s'applique.
  ⚠ Ne rien faire reste un piège différé — Prisma 8 est proposé par l'outil, et rien ne dit
  qu'il restera aussi silencieux.
  ⚠ **LEÇON GÉNÉRALE, indépendante de l'arbitrage** : une migration **déjà appliquée** ne se
  modifie plus, **même pour un commentaire**. Ce qu'on veut y ajouter après coup vit dans le
  fichier de continuité, pas dans le fichier de migration.~~
  ⛔ **TRAITÉ LE 11/09/2026 — RANG 11 (D286).** ⛔ **NI PAR L'UN NI PAR L'AUTRE DES DEUX REMÈDES POSÉS CI-DESSUS.**
  Ko a tranché : on **rend au fichier de migration les octets qui ont été appliqués** —
  le commentaire ajouté après coup est retiré. Rien n'est écrit dans `_prisma_migrations`.
  ⇒ **Mesuré** : empreinte calculée redevenue `4bf7e91e…b689`, **égale à la stockée relue
  dans la base** ; 15 lignes de commentaire retirées, **0 ligne de SQL touchée** ; audit
  complet des **27** migrations — **0 dérive, 0 absente**.
  ⚠ **CE QUI RESTE VRAI ET NE SE BARRE PAS** : la leçon générale ci-dessus, et le constat
  que `migrate deploy` comme `migrate status` **sortent en 0 sans un mot** sur une base
  dérivée. C'est ce constat qui fait naître l'entrée « sonde de dérive » plus bas.
  ⇒ **Le rang 8 est CLOS** : certifié le 10/09, clos le 11/09.

- **[E3][P1]** ⚠ **CE QUE VAUT LE BOUTON « PAYER L'ACOMPTE » QUAND L'ÉCHÉANCE EST PASSÉE —
  ENTRÉE RENVOYÉE À D80, ET ADRESSÉE À E3.**
  ⛔ **CE N'EST PAS UNE LACUNE DE S11-b, ET LE RANGER AINSI SERAIT UNE ERREUR DE LECTURE**
  (corrigé par Ko, 09/09/2026). `bookings.service.ts:27-30` le porte **depuis D80**, mot pour
  mot : « ce lot s'arrête à ACCEPTED. Aucune route ne mène à CONFIRMED, aucun job n'expire
  quoi que ce soit. `expiresAt` et `paymentDueAt` sont posés pour le lot Paiement ; en
  attendant, une demande acceptée verrouille son créneau jusqu'à ce que le pro l'annule.
  **Dette assumée, pas un oubli.** »
  ⇒ **CE QUE D282 A CHANGÉ, ET RIEN DE PLUS** : le comportement d'une échéance passée était
  *implicite* — il tombait d'un `Math.min` écrit en ligne, sans spec. Il est désormais
  **spécifié et mesuré** (`booking-deadline.spec.ts`, cas limite 2 : échéance antérieure à
  son propre point de départ). La dette n'a pas bougé ; elle est simplement devenue
  **visible et gardée**.
  ⇒ **LA DÉCISION APPARTIENT À E3** — refus explicite, réouverture de fenêtre, ou acceptation
  tardive assumée — et c'est E3 qui aura les deux autres moitiés du problème : la route vers
  `CONFIRMED` et le job d'expiration. Le test qui fige le comportement actuel dira alors ce
  qu'il a remplacé.

- [x] ~~**[MÉTHODE][P0]** ⛔ **LA BARRE D273 A ÉTÉ REFUSÉE PUIS FRANCHIE DANS LA MÊME
  SESSION — EST-ELLE UNE PORTE DURE, OU L'ANNOTATION D'UN RELEVÉ ?**~~
  ⇒ ✅ **TRANCHÉ PAR KO LE 09/09/2026, ET APPLIQUÉ LE 10/09 (D283) : c'est (a) une PORTE DURE
  pour une CERTIFICATION, et (b) une ANNOTATION partout ailleurs** — sur les durées et
  l'intermittence, **jamais sur un verdict**.
  ⛔ **Motif de Ko, en une phrase** : *si « au repos » se franchit sur ordre, le mot ne
  certifie plus rien.*
  ⇒ **Ce que la distinction achète** : sous la barre, un **verdict déterministe** (code de
  sortie, `23514`, garde qui mord) reste valide et se lance ; ce qui tombe est le droit d'en
  tirer une **durée**, une **intermittence** ou une **certification**. D282 avait raison de
  lancer ; il ne pouvait pas certifier.
  ⚠ **ÉPROUVÉE TROIS FOIS LE 10/09, ET DANS LES DEUX SENS** : trois fenêtres de certification
  ont été **refusées sur le régime** (`chrome` revenu ; huit heures de veille sur batterie ;
  puis un relevé d'ouverture à 4 008 Mo, **571 sous la barre, refusé alors que Ko venait
  d'annoncer la fermeture du navigateur** — la porte dure vaut aussi contre Ko). La quatrième
  a tenu, et **la sortie de secours de D270 — redéfinir « repos » sur le plancher que la
  session peut produire — n'a PAS servi** : le plancher mesuré était de 6 585 Mo, soit 2 006
  au-dessus. **La barre a été tenue, pas déplacée.**
  ⛔ **MAIS ELLE NE SUFFIT PAS À DÉFINIR « REPOS », ET C'EST MESURÉ** : voir les trois
  `[MÉTHODE][P0]` du 10/09. Le plancher RAM est une **condition nécessaire**, pas une
  définition — il protège les verdicts **tant qu'un budget non écrit tient les durées** *(D297 : écrit
  depuis le 21/09/2026, même valeur)*, et il
  ne voit ni l'alimentation ni ce qui se passe **pendant** la mesure.
  ⚠ **Constat d'origine conservé ci-dessous pour la trace ; ne pas le lire comme l'état
  courant.** Relevé le 09/09/2026, et les deux
  faits sont écrits côte à côte dans la section D282 :
  `test:int` **refusé à 2 926 Mo** (arrêt franc, demande à Ko), puis **toutes les portes
  lancées à 2 607 Mo** — c'est-à-dire **plus bas encore** — sur ordre de Ko, verdicts retenus
  et durées explicitement écartées.
  ⚠ **Les deux gestes sont défendables, et leurs motifs sont écrits.** Ce n'est donc pas un
  incident : c'est un **trou dans la règle**. ⛔ **UNE BARRE QU'ON FRANCHIT SUR ORDRE, SANS
  QU'AUCUNE RÈGLE NE DISE QUAND, CESSE DE MESURER** — et c'est la faute que ce dépôt nomme
  partout ailleurs : un seuil renégocié au cas par cas finit par se baisser en catastrophe le
  jour où l'attente devient intenable (le raisonnement exact du critère de certification,
  D275).
  ⇒ **À TRANCHER, ET KO NE L'A PAS FAIT LE 09/09** : (a) **porte dure** — rien ne se lance
  sous la barre, et une session bloquée est une session bloquée ; ou (b) **annotation d'un
  relevé** — on lance, on écrit l'état devant la mesure, et on déclare ce que cette mesure ne
  vaut plus. ⚠ Si c'est (b), la barre doit dire **ce qu'elle disqualifie** (les durées, la
  certification) et **ce qu'elle laisse valide** (les verdicts déterministes), sans quoi elle
  redevient une barre franchie au jugé.
  ⚠ **Rappel de contexte, pour ne pas rejouer le débat à vide** : la barre 4 579 Mo vient du
  cadrage de D273, et D270 avait déjà posé la règle d'arbitrage — « relever le plancher que
  cette session PEUT produire », puis redéfinir « repos » sur lui **avec sa raison** si la
  barre héritée est impayable. Cette règle n'a jamais été jouée.

### Reports décidés, non oubliés

- [x] ~~**[DOC][P2]** `ZWADJ_CONTINUITE.md` — **deux pointeurs qui se contredisent dans le
  même en-tête** : l. 25 « Où lire le prochain lot : l'ordre des rangs, section D270, **et
  lui seul** » ; l. 114 (barrage de D280) « l'ordre des rangs (D270), **et la section
  PROCHAIN LOT** ».~~ ⇒ **FAIT LE 09/09/2026 (D283)**, mais **PAS comme cette entrée le
  demandait.**
  ⛔ **L'ARBITRAGE « C'EST LA L. 114 QUI DOIT CÉDER » ÉTAIT FAUX, ET IL EST BARRÉ AVEC SON
  MOTIF PLUTÔT QU'EFFACÉ** (corrigé par Ko, 09/09/2026, après relevé) : ~~la 114 cède~~.
  Les deux pointeurs ne se contredisent pas — **ils répondent à DEUX questions** : D270 dit
  **QUEL** lot vient ensuite, le point d'entrée dit **OÙ CE LOT EN EST**. Faire céder la
  l. 114 aurait retiré le seul pointeur vers le bloc que **D282 venait de rendre autoritaire
  sur l'état du rang**, et dont la règle de D282 exige le rafraîchissement à chaque clôture
  de session : c'est-à-dire rétabli la route que D282 a mesurée comme trompeuse.
  ⇒ **CE QUI TOMBE EST « ET LUI SEUL », À LA L. 25**, et les deux questions y sont désormais
  séparées. **Le remède n'était pas de choisir un vainqueur, c'était de séparer les
  questions** — c'est bien le défaut du rang 5 de D270, mais son remède n'est pas d'élire un
  pointeur.
  ⚠ **CE QUE « ET LUI SEUL » A COÛTÉ, MESURÉ LE MÊME JOUR** : une reprise à froid l'a suivi
  et l'ordre des rangs **ne portait aucun rang 9** — le prochain lot n'était écrit nulle
  part, dans aucun des trois fichiers d'autorité. **Un pointeur exclusif sur un endroit
  incomplet empêche le recoupement qu'il rend nécessaire.** Le rang 9 est désormais écrit.
  ⛔ **ET LA CLASSE S'EST REFERMÉE LE LENDEMAIN, CE QUI A FAIT ÉCRIRE UNE RÈGLE (D284,
  10/09/2026).** Rang 9 clos le matin, **l'ordre s'arrêtait à nouveau** : la reprise à froid du
  10/09 a dû refaire le même recoupement, le prochain lot ne vivant plus que dans une **incise**
  du rang précédent. ⇒ **Inscrire un rang corrige l'INSTANCE ; un rang inscrit se referme.**
  ⇒ **RÈGLE ÉCRITE DANS `AGENTS.md` LE 10/09/2026** : « **UN RANG CLOS LAISSE UN ÉTAT NOMMÉ,
  JAMAIS UNE ABSENCE** » — si le rang suivant n'est pas arbitré, l'ordre écrit qu'il est
  **attendu**. ⚠ Appliquée à elle-même dans le même commit : l'ordre porte « rang suivant : en
  attente d'arbitrage de Ko » sous le rang 10.

- **[DOC][P2]** `ZWADJ_BACKLOG.md:2111` — « **S11-b (chiffrage) reste entier, cadrage
  exigé** », écrit **au présent**, faux depuis le 08/09. La clause vit sous une entrée
  `~~S11~~` barrée, mais **le barré ne couvre que le titre**. ⚠ C'est la configuration
  exacte que D277 décrit : sur deux occurrences, l'une correctement encadrée (`:2657`,
  « CONSTAT D'ORIGINE, CONSERVÉ POUR LA TRACE ») et l'autre non.

- [x] ~~**[DOC][P2]** `AGENTS.md` — « deux lots non certifiés en attente sont tenables,
  **trois non** » ne dit pas si un lot **DOCUMENTAIRE** compte.~~ ⇒ **ÉCRIT DANS `AGENTS.md`,
  À CÔTÉ DE LA RÈGLE, LE 09/09/2026 (D283)**, daté, avec son motif et le renvoi à cet
  arbitrage. **Arbitrage inchangé : il ne compte pas** — il ne touche aucun code et ne peut
  dégrader aucune porte. Sur les sept lots non certifiés au 09/09 (D276 → D282), **deux**
  portent du code : D279 et D282.
  ⛔ **CE QUI EST BARRÉ ICI EST LE REPORT D'ÉCRITURE, ET C'EST KO QUI L'A ANNULÉ** :
  ~~à écrire la prochaine fois qu'on touche `AGENTS.md`, pas dans un lot ouvert pour ça~~.
  **Faux, et sur la règle la plus structurante du dépôt.** La règle vivait dans `AGENTS.md`
  et l'arbitrage qui la rend **CALCULABLE** dans ce fichier : configuration **D277** exacte.
  Lue seule, `AGENTS.md` comptait **sept** lots non certifiés, concluait « trois, donc non »
  et **interdisait tout** — y compris le lot de certification qui lève le blocage.
  ⇒ **RÈGLE QUI EN SORT** : un report d'écriture sur une règle de **blocage** est un report
  sur la décision d'ouvrir un lot. Il ne se différencie pas au prochain passage.
  ⚠ **Complété à l'écriture, dérivé du motif de Ko et non ajouté à côté** : « documentaire »
  veut dire **aucun fichier hors `.md` d'autorité au diff**. Un lot qui touche un harnais, un
  test, un script ou une migration **COMPTE** — il peut dégrader une porte.

## Report du 08/09/2026 — la base de développement

- [x] ~~**[INFRA][P1]** ⛔ **`zwadj` (BASE DE DEV) EST EN RETARD DE TROIS MIGRATIONS, DONT
      L'INDEX PARTIEL DU CHEMIN DE L'ARGENT.**~~
      ✅ **CLOSE LE 08/09/2026 (D280) — KO A APPLIQUÉ LES TROIS, ET LA PREUVE EST EN BASE,
      PAS DANS UN CODE DE SORTIE.** Vérifié par **définition d'objet** (D279) :
      `_prisma_migrations` rend **26 appliquées** contre 23 au matin ; `QuoteStatus`
      contient `CANCELLED` ; `quotes_sent_at_coherent` porte son exemption ; et
      `payments_one_pending_per_booking` est présent avec **`indisunique` ET
      `indpred IS NOT NULL`** — unique **et** partiel, c'est-à-dire la garantie elle-même
      et pas seulement un index qui en porte le nom.
      ⚠ **Le constat d'origine est conservé ci-dessous**, barré en tête : il a existé, il
      était juste, et une entrée supprimée se réécrit de bonne foi plus tard.
      Relevé le 08/09/2026 (D278) en comparant
      `_prisma_migrations` au contenu de `prisma/migrations/` : **23 appliquées, 26 au
      dépôt**. Manquent `20260821000000_quote_status_cancelled`,
      `20260821000100_quote_cancel_without_delivery` et surtout
      ⛔ `20260824120000_payment_one_pending_per_booking`.
      ⚠ **LA CERTIFICATION D275 N'EST PAS EN CAUSE, ET IL FAUT LE DIRE D'ABORD** :
      `test:int` travaille sur `zwadj_test`, recréée et remigrée à chaque exécution
      (`test/int/db-url.ts`). Les 434 tests ont couru sur le schéma de tête.
      ⛔ **CE QUI EST EN CAUSE** : `pnpm dev` tape sur `zwadj`, qui **n'a pas** l'unicité
      partielle des intentions de paiement. Exercer le chemin de l'argent à la main sur
      cette base n'est protégé par **rien**, pendant qu'une campagne verte affirme — à
      juste titre, ailleurs — que la garantie tient. **Deux bases, deux schémas, un seul
      mot pour les deux.**
      ⇒ **REMÈDE** : `pnpm --filter @zwadj/api run prisma:migrate` (= `migrate deploy`),
      puis ⛔ **VÉRIFIER EN BASE que `payments_one_pending_per_booking` existe** — jamais
      se fier au code de sortie : `migrate deploy` sort en **succès sans rien appliquer**
      quand le schema-engine manque.
      ⚠ **Non fait le 08/09 et c'est délibéré** : appliquer trois migrations à la base de
      travail de Ko est un geste d'ÉTAT, pas une lecture, et il n'avait pas été demandé.

## Reports du 30/08/2026 — suites, concurrence, outillage

### ⛔ Ouverts, mesurés, NON corrigés

- [ ] **[PRO][P1]** ⛔ **L'ATTENTE DE LA COQUILLE DEVRAIT ÊTRE UN UTILITAIRE PARTAGÉ,
      PAS UNE COPIE PAR FICHIER.** Cause structurelle : `AppProviders` monte
      `ProVenuesProvider`, qui appelle `listMine()` puis `setState()` de façon
      asynchrone. **Tout fichier de test pro qui monte `AppProviders` hérite donc du
      défaut**, qu'il teste la coquille ou non.
      Mesuré le 30/08 : **19 fichiers montent `AppProviders`** ; **5 seulement**
      mentionnent `listMine` (`App`, `pro-venues-context`, `services-section`,
      `slots-section`, `venue-list`), et chacun écrit SA propre attente. Les
      14 autres n'en ont aucune — ils ne rougissent pas aujourd'hui, mais rien ne les
      en protège : c'est l'ordonnancement qui décide.
      ⇒ Un utilitaire unique (`test-support/`, à côté de `client-doubles.ts`, qui
      centralise déjà les doubles pour la même raison) supprimerait la classe entière
      au lieu de la traiter fichier par fichier. Chaque copie est une occasion
      d'oublier l'attente, ou de l'écrire un peu différemment.
      ⚠ Non fait : hors périmètre du lot qui a corrigé deux fichiers, et un utilitaire
      de test partagé se conçoit une fois, pas dans l'urgence d'une porte rouge.

- [x] ~~**[INFRA][P0]** LA SUITE PRO EST INEXPLOITABLE EN PARALLÈLE DE FICHIERS~~
      ⛔ **ENTRÉE FAUSSE, RETIRÉE PAR D270.** Elle reposait sur quinze exécutions
      prises sur machine chargée, sans relevé d'état. Rejouée sous charge légère, la
      commande **exacte de la porte** rend **7 verts sur 8 en ~35 s**, et le
      contrefactuel pré-D269 rend **347/347 en 34-35 s** : le correctif d'attente
      n'aggrave rien. Conservée barrée plutôt que supprimée — l'entrée a existé,
      quelqu'un a pu la lire.
      ✅ **Borne appliquée quand même** (`maxWorkers: 4`, `apps/pro/vite.config.ts`)
      comme **assurance sous charge** : 46-52 délais dépassés en mode par défaut
      contre 4 avec la borne, machine chargée. Coût mesuré à charge égale : 35 s → 46 s
      (+31 %), contre 92 s pour la sérialisation. Vérifié : 347/347 deux fois, 38-40 s.

- [ ] **[INFRA][P3]** ⚠ **OBSERVATION NON EXPLIQUÉE — 15 % D'ÉCART ENTRE DEUX CHEMINS
      QUI POSENT LE MÊME RÉGLAGE.** `--maxWorkers=4` en ligne de commande rend **46 s** ;
      `maxWorkers: 4` écrit dans `apps/pro/vite.config.ts` rend **38-40 s**, à charge
      égale. ⚠ **La clé de config n'est PAS ignorée** — vérifié en posant
      `maxWorkers: 1` dans le même fichier : la durée passe à **88 s** (contre 35 s par
      défaut). Le réglage mord donc ; c'est l'écart entre les deux CHEMINS qui n'est pas
      élucidé. Piste non vérifiée : ligne de commande et fichier ne fixent peut-être pas
      le même pool.
      ⚠ **Consigné comme observation, PAS comme défaut** : aucune chasse ouverte, aucune
      conclusion tirée. Inscrit ici parce que le corps de D270 ne se relit pas.

- [ ] **[INFRA][P2]** ⚠ **AUCUNE CONFIGURATION VITEST PARTAGÉE N'EXISTE.** Relevé :
      `apps/api` (×2), `apps/client`, `packages/api-client` ont chacun la leur, et
      **`apps/pro` n'en a aucune** — ses réglages vivent dans `vite.config.ts`.
      `packages/config/` porte `eslint/` et `tsconfig/`, pas de `vitest/`.
      ⛔ **REQUALIFIÉ P1 → P2 par D270** : j'avais présenté cette absence comme
      BLOQUANTE pour borner les workers (« quatre fichiers à toucher »). C'était
      répondre à un problème général au lieu du problème posé — le paquet qui avait
      le défaut est le seul à corriger, et son bloc `test` existait déjà. **Un seul
      fichier a suffi.** L'absence de base partagée reste un vrai sujet, elle n'est
      simplement bloquante pour rien aujourd'hui.

- [ ] **[DOC][P2]** ⚠ **`AGENTS.md` PORTE ENCORE UNE DURÉE FIGÉE : « Compter ~40
      minutes » pour `lancer-campagnes.py`.** Même classe que les trois chiffres retirés
      par l'autocorrection de D270, mais **antérieure à D270** — donc pas corrigée dans ce
      lot, qui parlait d'autre chose. ⚠ Elle est dans la section même où D268 a écrit
      qu'aucun compteur ne s'y écrit, et pour la raison exacte qui s'applique ici : le
      nombre de campagnes bouge à chaque lot, et une durée sans état machine ne renseigne
      pas sur le code. **En OBSERVATION** : la corriger demande de décider ce qui remplace
      le repère (rien, ou « relever la durée avant de dimensionner », comme pour la fenêtre
      d'appel). ⚠ Voisines de même classe à trancher en même temps : « meurt en 8 s sur
      already used » dans la note e2e.

- [ ] **[API][P2]** ⚠ **MARGE DE `test:int` : À SURVEILLER, PAS À CORRIGER.** Relevé le
      01/09/2026 pendant la vérification du lot argon2 (D271), sous charge produite
      (9 processus ; état machine au démarrage : RAM libre 1 896 Mo, CPU 70 %) : la suite
      d'intégration complète rend 434/434 en 641 s, **et son test le plus lent consomme
      13 504 ms** — « D116 — la déconnexion ferme TOUT ce que la fenêtre de grâce… ».
      Budget : `testTimeout: 30_000`. **Facteur 2,2, pas davantage.**
      ⚠ Pourquoi c'est noté maintenant : **ce lot vient de DÉPLACER du travail dans cette
      suite**. La destination n'est pas infiniment élastique, et le raisonnement « le
      budget est large là-bas » cesse d'être vrai en silence à mesure qu'on l'y remplit.
      ⛔ **EN OBSERVATION, aucune action** : 2,2 sous une charge délibérément sévère n'est
      pas un défaut. Ce qu'il faut, c'est **relever ce chiffre à chaque lot qui ajoute du
      travail à `test:int`**, avec son état machine — pas décider aujourd'hui d'un seuil
      qu'on ne saurait pas défendre. ⚠ Et surtout **ne pas relever le budget** si le
      facteur se dégrade : ce serait la piste `testTimeout` barrée plus haut, rouverte
      sous un autre nom.

- [ ] **[TESTS][P1]** ⚠ **QUARANTE-DEUX FICHIERS NON TRIÉS HORS `apps/pro` — L'INSTRUMENT
      EXISTE, IL EST CALIBRÉ, IL N'A PAS ÉTÉ APPLIQUÉ.** C'est ce qui sépare une dette d'un
      travail pas fait : il ne reste pas à inventer une méthode, il reste à la jouer.
      Fichiers de test portant une date en dur (relevé du 02/09/2026) : **`apps/api` 31
      (1 gelé) · `apps/client` 10 (1 gelé) · `packages/api-client` 1 (0 gelé)**.
      `apps/pro` est trié : 16 fichiers, 1 gelé, et c'était le seul sensible.
      ⇒ **Instrument : `neutralisation/sonde-horloge.py`**, calibré sur trois cas — un
      positif SYNTHÉTIQUE (le fichier corrigé privé de son gel, qui doit ressortir
      sensible), un négatif sans date, et un négatif AVEC une date en dur. Il abandonne si
      un seul cas manque son verdict.
      ⛔ **COMMENT ON LA LANCE — rien ne l'invoque à votre place.** Elle n'est PAS une
      campagne : ni `lancer-campagnes.py` (qui ne découvre que `neutralize-*.py`), ni
      aucune porte ne la joue. **Depuis la RACINE du dépôt**, jamais depuis
      `neutralisation/` :

      ```
      python3 neutralisation/sonde-horloge.py                      # calibration seule
      python3 neutralisation/sonde-horloge.py src/lib/calendar.spec.ts   # + des cibles
      ```

      Les chemins passés en argument sont **relatifs au paquet** (`apps/pro`), pas à la
      racine. Sans argument elle ne fait que sa calibration — utile pour vérifier qu'elle
      mesure encore avant de lui faire confiance.
      ⚠ **Un instrument calibré que personne ne sait invoquer est un script mort en trois
      semaines.** C'est pourquoi la commande est ici et pas seulement dans son en-tête.
      ⛔ **NE PAS LE TRANSPOSER SANS LE RECALIBRER** : il porte `PAQUET_NOM = "pro"` et
      trois cas propres à ce paquet. Changer de paquet sans désigner trois nouveaux cas
      dont la réponse est connue AVANT de mesurer donne une sonde qui rend un verdict sans
      l'avoir jamais prouvé — exactement ce que faisaient ses deux prédécesseurs écartés.
      ⚠ **`test:int` est compris dans les 31 d'`apps/api`.** La sonde ne sait pas encore les
      jouer (elle appelle `vitest run` sans `-c vitest.config.int.ts`) : adaptation à faire,
      pas obstacle.
      ⚠ **P1 et non P0, honnêtement** : aucun de ces 42 fichiers ne tient la porte
      aujourd'hui. Ce qui justifie de ne pas attendre, c'est la table d'échéances ci-dessous
      — neuf fichiers tombent le même jour de 2027.

- [ ] **[TESTS][P1]** ⚠ **DIX-NEUF FICHIERS À ÉCHÉANCE CONNUE — CE SONT DES DATES DE
      PÉREMPTION, PAS DES DÉFAUTS.** Relevé le 02/09/2026. Toutes leurs dates en dur sont
      **futures** et aucun ne fige l'horloge : ils passent aujourd'hui et tomberont le jour
      dit, sans qu'une ligne ait bougé — exactement comme `walkin-journey.test.tsx` le
      01/09. **C'est la seule information du relevé qui soit sûre SANS instrument** : elle
      ne demande aucun jugement sur ce qui compare une date à « maintenant ».
      ⚠ **Extraction VALIDÉE** (`fromisoformat`) : un premier extracteur rendait
      `2026-13-01` et `2027-02-31`, c'est-à-dire qu'il attrapait des chaînes qui ne sont pas
      des dates. **12 chaînes écartées à ce titre**, et le compte est passé de 20 à 19.

      ⛔ **CETTE TABLE DIT QUAND UNE FIXTURE CESSE D'ÊTRE FUTURE, PAS QU'ELLE CASSERA.**
      Démontré par la sonde du lot horloge (D272) : `request-scope.test.tsx` expire le
      **12/09/2026** et ressort **INSENSIBLE** — sa date `eventDate` n'est comparée à rien.
      À l'inverse, `walkin-journey.test.tsx` n'a jamais figuré dans cette table (ses dates
      étaient déjà passées) et c'est pourtant lui qui tenait la porte rouge.
      ⚠ **Sans cette phrase, dix-neuf échéances se lisent comme dix-neuf défauts** — et on
      corrigerait dix-huit fichiers qui n'ont rien. Le tri revient à la sonde, jamais à la
      lecture de cette table.

      | Première échéance | Fichier |
      |---|---|
      | **2026-09-12** ⛔ | `apps/pro/src/venues/request-scope.test.tsx` — **voir la note sous la table** |
      | 2026-12-31 | `apps/pro/src/venues/block-time.spec.ts` |
      | 2027-01-01 | `apps/api/src/payments/payment-store.prisma.spec.ts` |
      | 2027-01-01 | `apps/api/src/payments/payments.service.spec.ts` |
      | 2027-01-01 | `apps/api/src/venues/quotes.service.spec.ts` |
      | 2027-01-01 | `apps/pro/src/venues/visits-section.test.tsx` |
      | 2027-02-01 | `apps/api/src/venues/quote-store.prisma.spec.ts` |
      | 2027-02-01 | `apps/client/src/lib/calendar.spec.ts` |
      | 2027-02-01 | `apps/pro/src/venues/pro-calendar.spec.ts` |
      | 2027-08-01 | `apps/client/src/components/venue/booking-request-panel.test.tsx` |
      | 2027-08-14 | `apps/api/test/int/bookings.int-spec.ts` |
      | 2027-08-15 | `apps/api/src/common/notifications/notification-dispatch.spec.ts` |
      | 2027-08-15 | `apps/api/src/venues/bookings.schemas.spec.ts` |
      | 2027-08-15 | `apps/api/src/venues/visit-bookings.schemas.spec.ts` |
      | 2027-08-15 | `apps/api/src/venues/visit-notifications.service.spec.ts` |
      | 2027-08-15 | `apps/api/test/int/services.int-spec.ts` |
      | 2027-08-15 | `apps/api/test/int/visit-availabilities.int-spec.ts` |
      | 2027-08-15 | `apps/api/test/int/visit-bookings.int-spec.ts` |
      | 2027-09-18 | `apps/api/test/int/quotes.int-spec.ts` |

      ⛔ **`request-scope.test.tsx` EXPIRE LE SAMEDI 12 SEPTEMBRE 2026** — soit dix jours
      après ce relevé, **pendant le lot sharp**. Sa date `eventDate: "2026-09-12"` cessera
      d'être future ce jour-là.
      ⚠ **La sonde le classe INSENSIBLE** : cette date n'est comparée à rien, il ne devrait
      donc pas tomber. Mais « ne devrait pas » n'est pas « ne peut pas », et le verdict
      porte sur les deux dates que la sonde dérive, pas sur toutes. **Si la suite pro rougit
      autour du 12/09 sur ce fichier, la cause est écrite ici** — inutile de rouvrir
      l'enquête depuis le début, comme il a fallu le faire le 01/09.
      ⇒ C'est le seul intérêt d'écrire une échéance : ne pas la redécouvrir.

      ⛔ **`request-scope.test.tsx` EXPIRE LE 12/09/2026 — DANS DIX JOURS**, et il est dans
      `apps/pro`. Il entre donc dans le lot horloge en cours, au critère posé par Ko : ce
      qui compte est ce que l'instrument désigne comme sensible, pas ce qui rougit déjà.
      ⚠ **Neuf fichiers partagent l'échéance 2027-08-15** : le jour venu, ce n'est pas un
      test qui tombe, c'est une grappe — et une grappe se lit comme une panne, pas comme
      une péremption. Raison de plus pour ne pas attendre.
      ⚠ **Une échéance future n'est pas une preuve de sensibilité** : ces dates peuvent
      n'être que de la métadonnée (`createdAt`) que rien ne compare à maintenant. Cette
      table dit QUAND une fixture cesse d'être future, pas qu'elle cassera. Le tri revient
      à l'instrument du lot horloge.

- [x] ~~**[PRO][P0]** `walkin-journey.test.tsx` rougit depuis le passage au 01/09/2026,
      et c'est l'horloge~~ — ✅ **FAIT le 02/09/2026 (D272).** Horloge gelée, et **toutes**
      les fixtures dérivées de l'ancre : il ne reste qu'**une seule date écrite** dans le
      fichier. Preuve **BILATÉRALE** (`neutralize-horloge.py`, 2 cibles, 2 mordues) —
      classique : le gel retiré ⇒ ROUGE ; **inversée** : l'ancre déplacée de dix ans ⇒ le
      fichier doit rester **VERT**, seule façon de mesurer une INSENSIBILITÉ.
      ⚠ **Le balayage demandé ci-dessous a eu lieu** : sur les 28 fichiers de test d'
      `apps/pro`, la sonde n'en désigne qu'**UN**, celui-ci.
      ⚠ **Constat d'origine conservé ci-dessous :**
      ⛔ **`walkin-journey.test.tsx` ROUGIT DEPUIS LE PASSAGE AU
      01/09/2026, ET C'EST L'HORLOGE.** Découvert le 01/09 en relançant les portes du lot
      argon2 : **24 échecs sur 41**, tous en `expect(element).toBeEnabled()`, sur un arbre
      où **aucune ligne n'a bougé**. La même commande rendait 347/347 la veille.
      ⛔ **CAUSE PROUVÉE, pas supposée** : le fichier fixe une fenêtre de disponibilité
      `from: "2026-08-01", to: "2026-08-31"` et des dates `2026-08-15/16/22`, **sans figer
      l'horloge**. Depuis minuit, ces dates sont PASSÉES : le calendrier les refuse, le
      bouton reste désactivé. **Mesure de reproduction** : `vi.setSystemTime` au
      `2026-08-10` ⇒ **41/41 vert** ; horloge réelle ⇒ 24 rouges. Horloge restaurée après
      mesure, rien laissé dans l'arbre.
      ⚠ **C'est la leçon déjà écrite du dépôt** (D213, D227) : « figer l'horloge, jamais
      choisir une date dans le futur — elle cesse de l'être, et la suite rougit sans qu'une
      ligne de code ait bougé ». Elle était consignée ; ce fichier ne l'applique pas.
      ⛔ **CE DÉFAUT EST DÉTERMINISTE, PAS INTERMITTENT** — contrairement à argon2 et sharp,
      il ne dépend d'aucune charge : il rougit à chaque exécution, et il ne se réparera pas
      tout seul. **Il devient la cause DOMINANTE de la porte `test` rouge**, devant les deux
      autres. ⇒ **À traiter AVANT la certification de D269 et D270**, sans quoi la porte ne
      redeviendra verte à aucune charge.
      ⚠ **Le correctif n'est pas « décaler les dates »** : ce serait reconduire le défaut
      d'un mois. C'est **figer l'horloge** et dériver les dates de fixture de cette horloge
      figée. ⚠ **Balayer les autres fichiers pour la même faute** avant de conclure : rien
      ne dit que celui-ci soit le seul.
      ⚠ **PISTE, PAS CONCLUSION — elle explique peut-être une part de ce qu'on a appelé
      « suite pro intermittente » pendant trois sessions.** D270 a relevé deux rouges
      isolés qu'il n'a PAS pu nommer, leur sortie n'ayant jamais touché un fichier. Une
      faute d'horloge produit exactement cette signature : un rouge qui apparaît sans
      qu'une ligne ait bougé, et qu'on attribue à la charge faute de mieux.
      ⛔ **CE N'EST PAS UNE RÉFUTATION DE D270.** La contention est MESURÉE par ailleurs,
      et solidement : 0 vert sur 3 sans borne contre 2 sur 5 avec, et des grappes de six à
      seize échecs sous charge. Les deux causes coexistent. ⚠ Cette piste ne se vérifiera
      qu'en datant précisément les rouges non nommés — et leurs journaux sont perdus,
      **donc elle restera peut-être une piste pour toujours**. L'écrire comme telle vaut
      mieux que la laisser se durcir en explication commode.

- [x] ~~**[API][P0]** sharp — `image-pipeline.spec.ts` tient la porte autant qu'argon2~~
      — ⛔ **REQUALIFIÉ SANS OBJET LE 02/09/2026, SUR MESURE.** Après le départ des cinq
      tests argon2 vers `test:int` (D271), la suite unitaire API **ne rougit plus à
      aucune charge produite**. État machine relevé avant chaque exécution :

      | Charge | RAM libre | Résultat | Délais | Test le plus lent |
      |---|---|---|---|---|
      | 8 procs (×3) | 3 507–3 567 Mo | 640/640 | 0 | 738 ms |
      | 24 procs (×2) | 2 599–2 901 Mo | 640/640 | 0 | 1 589 ms |
      | 48 procs (×2) | 1 750–1 832 Mo | 640/640 | 0 | 2 346 ms |

      À **8 processus** — la charge exacte qui produisait 3 à 8 échecs le 01/09 — l'API est
      verte trois fois sur trois. Le test sharp le plus lourd garde **2,1× de marge** même
      à 48 processus, contre un budget de 5 000 ms.
      ⛔ **CONDITION DE VALIDITÉ DE CE CONSTAT, ET ELLE EST STRICTE : sharp ne tombe plus
      PARCE QUE les cinq tests argon2 ont quitté la suite unitaire API.** Ce n'est pas
      sharp qui s'est amélioré, c'est la pression qui a baissé. **Si du travail coûteux
      revient dans `apps/api` en unitaire — un KDF, un traitement d'image, un chiffrement —
      la marge se referme et sharp retombe.** ⚠ Sans cette phrase, la prochaine lecture
      sera « sharp est réglé », et il ne l'est pas : il est **déchargé**.
      ⇒ **Rien à faire aujourd'hui.** Rouvrir cette entrée si la suite unitaire API
      s'alourdit, ou si une mesure sous charge redonne un rouge sur ce fichier.

- [x] ~~**[API][P0]** ⛔ **CONSTAT D'ORIGINE, CONSERVÉ POUR LA TRACE — il était exact
      le 01/09 et il a cessé de l'être le 02/09.** Ce qui suit décrit la mesure telle
      qu'elle a été prise, avec argon2 encore dans la suite unitaire. Ne pas le lire comme
      l'état courant : voir la requalification ci-dessus.~~
      ⛔ **`image-pipeline.spec.ts` TENAIT LA PORTE AUTANT
      QU'ARGON2.** Ouvert le 01/09/2026 sur MESURE, pas sur soupçon : campagne de 8
      exécutions de la suite API sous charge vérifiée (9 processus), état machine relevé
      avant chacune, sortie de chacune dans un fichier. `src/media/image-pipeline.spec.ts`
      dépasse le budget de **5 000 ms** dans **5 des 6 exécutions rouges — parfois SEUL**
      (« au-delà du plafond : la grande redescend à 1920 de large » 6 020 ms ; « PNG
      accepté en entrée, sortie webp quand même » 5 134 ms).
      ⛔ **CONSÉQUENCE EXÉCUTOIRE** : le lot argon2 **ne rendra pas la porte verte**. Tant
      que celui-ci n'est pas fait, la porte reste non fiable sous charge, donc D269 et D270
      restent non certifiés, donc **S11-b — chemin de l'argent — ne s'ouvre pas**.
      ⚠ **Même décision de cadrage qu'argon2, à confirmer** : ne relever aucun délai, ne
      toucher à aucun paramètre de coût ; ce qui paie le traitement d'image réel part vers
      `test:int` (budget 30 s, `fileParallelism: false`), l'unitaire garde ce qui n'en a
      pas besoin — **et au moins un test qui exerce le vrai pipeline**, par le même motif
      que MD7 côté argon2 : une régression de configuration doit se voir tout de suite,
      pas à la porte lourde.
      ⚠ **La borne `maxWorkers: 4` a été mesurée et écartée** : 2 verts sur 5 contre 0 sur
      3 sans elle. Elle déplace le taux, elle ne tranche pas. Relevé complet dans la
      section D270 de `ZWADJ_CONTINUITE.md`.
      ⛔ **CE LOT PORTE AUSSI LE RÉSIDUEL LAISSÉ PAR ARGON2, ET C'EST DÉLIBÉRÉ.** Le lot
      argon2 a fait passer l'exposition de la suite unitaire de CINQ tests payant le KDF
      réel à UN seul (le préfixe `$argon2id$`, gardé exprès — une régression de
      configuration du hachage doit se voir tout de suite, pas à la porte lourde). Ce test
      reste théoriquement capable de dépasser le budget sous une charge extrême.
      ⚠ **Il ne se traite pas fichier par fichier** : à ce niveau de charge, la porte
      entière rendait déjà des grappes de six à seize échecs — un état où elle ne mesure
      plus rien, et où un test qui rougit ne se distingue plus des autres. **Ce lot doit
      prendre la contention de la porte unitaire DANS SON ENSEMBLE**, pas ajouter un
      troisième déplacement de fichier.

- [x] ~~**[API][P0]** argon2 — le vrai hachage quitte l'unitaire pour `test:int`~~
      — ✅ **FAIT le 01/09/2026 (D271).** Cinq tests exposés au KDF réel deviennent un ;
      aucun délai relevé, aucun paramètre de coût touché, comme Ko l'avait tranché.
      ⚠ **N'a PAS rendu la porte verte, et ne l'a jamais prétendu.**
      ⚠ **Consigne d'origine conservée ci-dessous, elle dit ce à quoi le lot répondait :**
      Décision de Ko : **ne relever aucun délai, ne toucher à aucun paramètre de coût**.
      Les tests qui paient le KDF réel partent vers `test:int`, où le budget est large ;
      l'unitaire garde ce qui n'a pas besoin du hachage réel.
      ⚠ **Surface d'AUTHENTIFICATION** ⇒ analyse écrite des modes de défaillance avant
      toute ligne de code, même exigence que pour un lot du chemin de l'argent.
      ⛔ **Doit passer AVANT S11-b**, mais **NE SUFFIRA PAS** : corrigé le 01/09/2026 sur
      mesure — cette ligne disait « c'est CE test qui tient la porte rouge ». Sharp la tient
      aussi (entrée ci-dessus).
      ⛔ **L'ORDRE DES LOTS QUI VIVAIT ICI EST RETIRÉ LE 03/09/2026.** Il prescrivait
      « argon2, puis sharp, puis certification de D269 et D270 ensemble, puis S11-b » —
      **périmé trois fois** : argon2 fait (D271), sharp requalifié SANS OBJET sur mesure,
      et la certification porte désormais sur cinq lots, pas deux.
      ⇒ **L'ordre vit dans UN seul endroit** : la section D270 de `ZWADJ_CONTINUITE.md`.
      En trois exemplaires, deux finissent par dire autre chose — c'est exactement ce qui
      venait d'arriver.

- [ ] **[E2E][P2]** ⚠ **UNE E2E INTERROMPUE LAISSE SES SERVEURS VIVANTS.** Vécu quatre
      fois le 30/08 : les processus tiennent 3100/3101 **et** la mémoire (4,5 → 2,25 Go
      libres). La tentative suivante échoue en 8 s sur
      `localhost:3101 is already used`, ou son worker Next s'effondre — un message qui
      ne parle ni de tests ni de la vraie panne.
      ⇒ Purger les processus node et vérifier 3100/3101 avant toute e2e. Automatisable
      dans le script `test:e2e` ; non fait ici.

- [x] ~~**[QUALITÉ][P2]** AUCUNE CAMPAGNE DE NEUTRALISATION NE GARDE LES FICHIERS DE
      TEST PRO~~ — ⛔ **ENTRÉE RETIRÉE PAR D270, ELLE N'AURAIT PAS DÛ ÊTRE OUVERTE.**
      Vrai au sens strict (le tri ne désigne rien pour ces deux fichiers, et c'est le
      **comportement correct**), faux au sens qui compte : **la garde de ce défaut
      existe** — c'est l'`afterEach` de `apps/pro/src/test-setup.ts`, qui lève sur les
      avertissements console non exemptés. C'est elle qui a RÉVÉLÉ le défaut, et elle
      remordra si quelqu'un réintroduit une assertion synchrone. **Aucune campagne de
      neutralisation à créer sur ces fichiers.**
      ⚠ Seule chose à retenir du relevé : deux chemins de `neutralize-s9.py`
      (`src/venue-families.test.ts`, `src/venues/venue-client-narrowing.test.ts`) sont
      écrits **relativement à un paquet** et ne résolvent pas depuis la racine, donc
      restent invisibles au tri. Sans effet aujourd'hui ; forme fragile.
