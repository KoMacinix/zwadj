#!/usr/bin/env bash
# D358 — mesures du cadrage de L36-4. Lecture seule : aucun fichier n'est écrit hors de la sortie standard.
# Depuis la RACINE du dépôt. Chaque mesure imprime son numéro, sa commande et son résultat (et le NOMBRE d'éléments examinés, D290).
set -u
cd "$(git rev-parse --show-toplevel)"
m() { printf '\n== %s — %s\n' "$1" "$2"; }

m M00 "SHA de départ et arbre (lignes non commitées)"
git rev-parse HEAD
git status --porcelain | wc -l

m M01 "mentions de staff dans apps/pro/src, hors tests : fichiers examinés, puis fichiers qui mentionnent"
find apps/pro/src -type f \( -name '*.ts' -o -name '*.tsx' \) ! -name '*.test.*' | wc -l
grep -rli 'staff' apps/pro/src --include=*.ts --include=*.tsx | grep -v '\.test\.' | wc -l

m M02 "mentions de staff dans apps/client/src, hors tests : fichiers examinés, puis mentionnant"
find apps/client/src -type f \( -name '*.ts' -o -name '*.tsx' \) ! -name '*.test.*' | wc -l
grep -rli 'staff' apps/client/src --include=*.ts --include=*.tsx | grep -v '\.test\.' | wc -l

m M03 "client d'API du personnel : lignes d'export dans le paquet, puis fichiers de apps/pro qui le consomment"
grep -c 'createStaffClient\|StaffClient' packages/api-client/src/index.ts
grep -rl 'createStaffClient\|StaffClient' apps/pro/src | wc -l

m M04 "routes de l'API du personnel : nombre puis liste"
grep -hE '^\s*@(Get|Post)\(' apps/api/src/staff/staff-session.controller.ts apps/api/src/staff/staff-members.controller.ts | wc -l
grep -hE '^\s*@(Get|Post)\(' apps/api/src/staff/staff-session.controller.ts apps/api/src/staff/staff-members.controller.ts

m M05 "routes exemptées du garde du personnel (liste fermée)"
grep -rn '@StaffExempt()' apps/api/src --include=*.ts | grep -v spec | grep -v 'staff-decorators.ts'

m M06 "écrivains de staff_layer_enabled_at dans l'adaptateur ; puis écrivains qui le remettent à NULL (attendu 0)"
grep -n 'staff_layer_enabled_at' apps/api/src/staff/staff-store.prisma.ts | cut -c1-170
grep -rn 'staff_layer_enabled_at *= *NULL\|staffLayerEnabledAt *: *null' apps/api/src --include=*.ts | grep -v spec | grep -v generated | wc -l

m M07 "cles i18n du bloc staff : fr, ar, parité, et clés d'écran (hors errors et validation)"
node docs/preuves/D358/mesure-i18n.cjs

m M08 "le rejeu du client HTTP : sur quel code seulement ? puis occurrences de STAFF_SESSION_REQUIRED dans ce fichier"
grep -n 'UNAUTHENTICATED' packages/api-client/src/auth-client.ts | cut -c1-170
grep -c 'STAFF_SESSION_REQUIRED' packages/api-client/src/auth-client.ts

m M09 "STAFF_SESSION_REQUIRED lu par un fichier de apps/pro/src (attendu 0 avant L36-4)"
grep -rl 'STAFF_SESSION_REQUIRED' apps/pro/src | wc -l

m M10 "lignes mentionnant staff dans packages/types/src/auth.ts (la réponse de /auth/me expose-t-elle la couche ?)"
grep -c -i 'staff' packages/types/src/auth.ts

m M11 "App.tsx : nombre de <Route>, de gardes RequireProSession, de gardes RequireAdminSession"
grep -c '<Route' apps/pro/src/App.tsx
grep -c '<RequireProSession>' apps/pro/src/App.tsx
grep -c '<RequireAdminSession>' apps/pro/src/App.tsx

m M12 "la déconnexion : l'en-tête et le contexte d'authentification"
grep -n 'logout' apps/pro/src/shell/pro-header.tsx | cut -c1-150
grep -n 'logout' apps/pro/src/auth/auth-context.tsx | cut -c1-150

m M13 "/auth/logout touche-t-il la couche du personnel ? lignes staff de auth.service.ts, puis de auth.controller.ts"
grep -c -i 'staff' apps/api/src/auth/auth.service.ts
grep -n -i 'staff' apps/api/src/auth/auth.controller.ts | cut -c1-140

m M14 "stockage navigateur de l'app Pro, hors tests"
grep -rn 'localStorage\.\(set\|get\)Item\|sessionStorage\|indexedDB' apps/pro/src --include=*.ts --include=*.tsx | grep -v '\.test\.' | cut -c1-150

m M15 "brouillon du parcours sur place : effacer, ses appelants, et les mentions d'un propriétaire (user, membre) dans le fournisseur et sa forme"
grep -n 'effacer' apps/pro/src/dashboard/walkin-draft-context.tsx | cut -c1-140
grep -rn 'effacer()' apps/pro/src --include=*.tsx | grep -v '\.test\.' | cut -c1-140
grep -c 'userId\|memberId\|ownerId\|user?.id' apps/pro/src/dashboard/walkin-draft-context.tsx apps/pro/src/dashboard/walkin-draft.ts

m M16 "table des capacités rendue par le code : capacité, MANAGER, EMPLOYEE"
node docs/preuves/D358/mesure-capacites.cjs

m M17 "contrôleurs Pro qui déclarent une capacité : valeur et nombre"
grep -rh 'RequiresStaffCapability("' apps/api/src --include=*.controller.ts | sed 's/.*RequiresStaffCapability(\("[a-z]*"\)).*/\1/' | sort | uniq -c

m M18 "navigation de l'app Pro"
grep -n 'path\|to:\|labelKey\|key:' apps/pro/src/shell/pro-nav.tsx | cut -c1-140 | head -20

m M19 "éléments du menu de compte"
grep -n 'key: "' apps/pro/src/shell/pro-header.tsx | cut -c1-150

m M20 "sections de la page Compte (titres h2)"
grep -n '<h2>' apps/pro/src/account/account-settings-page.tsx | cut -c1-150

m M21 "emailVerified lu par l'app Pro, hors tests"
grep -rln 'emailVerified' apps/pro/src --include=*.tsx --include=*.ts | grep -v '\.test\.'

m M22 "ce que K-17 rend (StaffSessionStateDTO)"
sed -n '/export interface StaffSessionStateDTO/,/^}/p' packages/types/src/staff.ts

m M23 "fichiers de design, de maquette ou .fig hors node_modules et hors docs/preuves et docs/history"
find . -path ./node_modules -prune -o -type f \( -iname '*maquette*' -o -iname '*design*' -o -iname '*.fig' \) -print 2>/dev/null | grep -v node_modules | grep -v 'docs/preuves\|docs/history' | wc -l

m M24 "tailles de référence (lignes) d'écrans Pro existants"
wc -l apps/pro/src/auth/login-page.tsx apps/pro/src/admin/venue-queue-page.tsx apps/pro/src/admin/deletion-requests-page.tsx apps/pro/src/admin/venue-review-page.tsx apps/pro/src/admin/admin-shell.tsx apps/pro/src/account/account-settings-page.tsx apps/pro/src/auth/require-admin.tsx

m M25 "lot de référence ADM-2 (D350) : commits qui le portent (premiers)"
git log --oneline -i --grep='D350' | head -3
