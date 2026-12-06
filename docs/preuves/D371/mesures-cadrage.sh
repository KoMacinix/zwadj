#!/usr/bin/env bash
# D371 — mesures du cadrage de la MFA des comptes ADMIN (rang 73). Lecture seule : aucun fichier n'est écrit hors de la sortie standard ;
# ni l'API ni la base ne sont lancées. Depuis la RACINE du dépôt. Chaque mesure imprime son numéro, sa commande et son résultat, et le NOMBRE
# d'éléments examinés (D290) ; un zéro est accompagné d'une calibration sur un cas dont la réponse est connue (rang 6, D275).
# Seule l'étape « M30 » sort du dépôt : elle interroge le registre public npm (lecture) pour les quatre noms de paquets cités par le cadrage.
set -u
cd "$(git rev-parse --show-toplevel)"
m() { printf '\n== %s — %s\n' "$1" "$2"; }

m M00 "SHA de départ, arbre (lignes non commitées), poste"
git rev-parse HEAD
git status --porcelain | wc -l
node -v
pnpm -v

# ───────────── Le chemin de connexion, pas à pas ─────────────
m M01 "routes de apps/api/src/auth/auth.controller.ts : décorateurs de méthode HTTP (nombre, puis liste)"
grep -cE '^\s*@(Get|Post|Patch|Delete|Put)\(' apps/api/src/auth/auth.controller.ts
grep -nE '^\s*@(Get|Post)\(' apps/api/src/auth/auth.controller.ts

m M02 "sites d'émission d'un access token (jwt.signAsync) dans auth.service.ts : nombre puis lignes (attendu 3 : issueSession, refresh, graceResult)"
grep -c 'jwt.signAsync' apps/api/src/auth/auth.service.ts
grep -n 'jwt.signAsync' apps/api/src/auth/auth.service.ts

m M03 "sites d'appel de issueSession : nombre puis lignes (login, Google création, Google liaison)"
grep -c 'this.issueSession(' apps/api/src/auth/auth.service.ts
grep -n 'this.issueSession(' apps/api/src/auth/auth.service.ts

m M04 "le rôle de l'access token est lu dans la ligne FRAÎCHE de l'utilisateur (« role: user.role ») : lignes"
grep -n 'role: user.role' apps/api/src/auth/auth.service.ts

m M05 "ce que le jeton porte : le type de la charge utile et du contexte authentifié"
cat apps/api/src/auth/auth.types.ts

m M06 "ce que le refresh_tokens porte : colonnes du modèle (lignes du modèle RefreshToken)"
awk '/^model RefreshToken/,/^}/' apps/api/prisma/schema.prisma | grep -E '^\s+[a-zA-Z]+\s+[A-Za-z]+' | grep -v '^\s*///' | grep -v '//' | wc -l
awk '/^model RefreshToken/,/^}/' apps/api/prisma/schema.prisma | grep -E '^\s+(id|userId|tokenHash|expiresAt|revokedAt|rotatedAt|persistent|createdAt)\s'

m M07 "durées : JWT_ACCESS_TTL (défaut), REFRESH_TOKEN_TTL_DAYS (défaut), fenêtre de grâce, TTL du cookie"
grep -nE 'JWT_ACCESS_TTL|REFRESH_TOKEN_TTL_DAYS' apps/api/src/config/env.ts | cut -c1-200
grep -n 'REFRESH_ROTATION_GRACE_MS' apps/api/src/auth/auth.constants.ts

m M08 "limites de débit par IP des routes /auth : lignes login, refresh, reset (levier THROTTLE_* de test, D128)"
grep -nE '^\s+(login|refresh|reset|logout|google):' apps/api/src/auth/auth.throttle.ts | cut -c1-160

m M09 "verrouillage PAR COMPTE sur le login du compte commun : mentions de « lockout » / « verrouill » dans apps/api/src/auth (hors spec). Calibration : le mot « argon2 » doit être trouvé"
grep -rniE 'lockout|verrouill' apps/api/src/auth --include=*.ts | grep -v '\.spec\.ts' | cut -c1-200
echo "calibration (attendu > 0) : $(grep -rniE 'argon2' apps/api/src/auth --include=*.ts | grep -v '\.spec\.ts' | wc -l)"

m M10 "la connexion Google refuse tout compte non CLIENT (GOOGLE_ACCOUNT_NOT_CLIENT) : ligne"
grep -n 'GOOGLE_ACCOUNT_NOT_CLIENT\|user.role !== "CLIENT"' apps/api/src/auth/auth.service.ts

m M11 "l'e-mail non vérifié refuse PRO et ADMIN au login (D1) : lignes"
grep -n 'user.role !== "CLIENT" && !user.emailVerifiedAt' apps/api/src/auth/auth.service.ts

m M12 "cookies du compte commun : nom, chemin, SameSite du refresh (auth.constants.ts, auth.controller.ts)"
grep -nE 'REFRESH_COOKIE_NAME|REFRESH_COOKIE_PATH' apps/api/src/auth/auth.constants.ts
grep -n 'sameSite' apps/api/src/auth/auth.controller.ts

# ───────────── Où un second facteur s'insérerait ─────────────
m M20 "RolesGuard (D370) : la lecture du compte sur une route ADMIN — colonnes lues par l'adaptateur et verdict pur (lignes utiles)"
cat apps/api/src/auth/admin-account.prisma.ts
grep -nE 'select|status|role' apps/api/src/auth/admin-access.ts | cut -c1-170

m M21 "routes ADMIN : décorateurs HTTP des deux contrôleurs sous @Roles(ADMIN) (attendu 8)"
{ grep -hE '^\s*@(Get|Post|Patch|Delete|Put)\(' apps/api/src/account/account-admin.controller.ts apps/api/src/venues/venues-admin.controller.ts; } | wc -l
grep -nE '^\s*@(Get|Post|Patch|Delete|Put)\(' apps/api/src/account/account-admin.controller.ts apps/api/src/venues/venues-admin.controller.ts

m M22 "fichiers de production qui nomment UserRole.ADMIN ou le rôle ADMIN dans une liste @Roles (liste fermée de la garde de source D370)"
grep -rln 'UserRole.ADMIN' apps/api/src --include=*.ts | grep -v '\.spec\.ts' | grep -v generated

m M23 "le script du premier admin : ce qu'il lit, ce qu'il écrit (clause WHERE de l'écriture) ; et le patron d'un script d'exploitation avec confirmation du nom de la base"
grep -nE 'role: UserRole\.(CLIENT|ADMIN)|updateMany|passwordHash|password_hash' apps/api/src/admin/first-admin.ts | cut -c1-180
grep -n 'confirmer' apps/api/prisma/rotate-staff-pins.ts | head -5 | cut -c1-160
ls apps/api/prisma/*.ts

m M24 "le journal d'audit : actions écrites pour l'ADMIN (définies dans packages/types/src/venue-moderation.ts, écrites par apps/api/src/common/admin-audit.ts) — noms des actions"
grep -cE ': "(venue|account_deletion|user)\.[a-z_]+"' packages/types/src/venue-moderation.ts
grep -nE ': "(venue|account_deletion|user)\.[a-z_]+"' packages/types/src/venue-moderation.ts | cut -c1-140

# ───────────── Les écrans et le client d'API ─────────────
m M30 "écrans : connexion du Pro (fichier, destination par rôle) et routes /admin dans App.tsx"
grep -n 'ADMIN_PATH' apps/pro/src/auth/login-page.tsx
grep -nE 'path="/?admin|ADMIN_PATH|RequireAdminSession|LoginPage' apps/pro/src/App.tsx | cut -c1-170

m M31 "le client d'API : méthodes d'auth qui touchent la réponse du login (LoginResponse), consommateurs hors tests (fichiers)"
grep -rln 'LoginResponse' apps packages --include=*.ts --include=*.tsx | grep -v node_modules | grep -v '/dist/' | grep -v '\.test\.' | grep -v '\.spec\.'
echo "--- appelants de api.login( hors tests :"
grep -rln '\.login(' apps/pro/src apps/client/src packages/api-client/src --include=*.ts --include=*.tsx | grep -v '\.test\.' | grep -v '\.spec\.'

m M32 "textes de l'administration : fichier, et exemption D-2 (français seul, hors packages/i18n) — première ligne du fichier"
sed -n 1,3p apps/pro/src/admin/admin-texts.ts | cut -c1-200

# ───────────── E-mail et dépendances ─────────────
m M40 "fournisseurs du port EMAIL_SENDER : liaisons « provide: EMAIL_SENDER » (nombre) et classe liée"
grep -rn 'provide: EMAIL_SENDER' apps/api/src --include=*.ts | grep -v '\.spec\.ts' | cut -c1-200

m M41 "dépendances d'envoi d'e-mail réelles dans les package.json suivis (nodemailer, sendgrid, mailgun, postmark, resend, ses) : fichiers examinés puis occurrences. Calibration : google-auth-library doit être trouvé"
git ls-files '*package.json' | wc -l
git ls-files '*package.json' | xargs grep -liE 'nodemailer|sendgrid|mailgun|postmark|"resend"|aws-sdk/client-ses|@aws-sdk/client-sesv2' | wc -l
echo "calibration (attendu >= 1) : $(git ls-files '*package.json' | xargs grep -l 'google-auth-library' | wc -l)"

m M42 "SPF/DKIM/DMARC : entrées du backlog, ouvertes « - [ ] » ou cochées « - [x] » (nombre d'entrées examinées)"
grep -nE '^- \[( |x)\].*(SPF|DKIM|DMARC)' ZWADJ_BACKLOG.md | cut -c1-150

m M43 "dépendances MFA déjà présentes (otplib, otpauth, speakeasy, simplewebauthn, qrcode, argon2) : fichiers package.json examinés ; occurrences MFA ; calibration sur argon2 (attendu >= 1)"
git ls-files '*package.json' | wc -l
git ls-files '*package.json' | xargs grep -liE 'otplib|otpauth|speakeasy|simplewebauthn|qrcode' | wc -l
echo "calibration argon2 (attendu >= 1) : $(git ls-files '*package.json' | xargs grep -l '\"argon2\"' | wc -l)"

m M44 "code MFA déjà présent dans le dépôt (totp, webauthn, passkey, mfa_) hors docs, node_modules, generated, dist : fichiers examinés puis occurrences. Calibration : « refresh_token » doit être trouvé"
git ls-files 'apps/*' 'packages/*' ':!:*/generated/*' ':!:*/dist/*' ':!:*.md' | wc -l
git ls-files 'apps/*' 'packages/*' ':!:*/generated/*' ':!:*/dist/*' ':!:*.md' | xargs grep -liE 'totp|webauthn|passkey|mfa_|multi-?factor' 2>/dev/null | wc -l
echo "calibration (attendu >= 1) : $(git ls-files 'apps/*' 'packages/*' ':!:*/generated/*' ':!:*/dist/*' ':!:*.md' | xargs grep -li 'refresh_token' 2>/dev/null | wc -l)"

m M45 "variables d'environnement qui montrent le patron d'un secret obligatoire partout ET en production : STAFF_PIN_HMAC_SECRET (schéma, liste PROD_REQUIRED_EXPLICIT, .env.example)"
grep -n 'STAFF_PIN_HMAC_SECRET' apps/api/src/config/env.ts | cut -c1-140
grep -c 'STAFF_PIN_HMAC_SECRET' apps/api/.env.example
grep -n 'STAFF_PIN_HMAC_SECRET' apps/api/.env.example | sed 's/=.*/=<valeur non imprimée>/'

# ───────────── Ce que le changement coûte aux tests ─────────────
m M50 "tests d'intégration et specs e2e qui élèvent un compte à ADMIN ou s'en servent (fichiers examinés, puis fichiers). Calibration : « UserRole.ADMIN » ou « 'ADMIN' » dans le harnais e2e"
find apps/api/test/int e2e -type f -name '*.ts' | wc -l
grep -rlE "role = 'ADMIN'|role: \"ADMIN\"|UserRole.ADMIN|\"ADMIN\"" apps/api/test/int e2e --include=*.ts
echo "calibration (attendu >= 1) : $(grep -c "role = 'ADMIN'" e2e/fixtures/harness.ts)"

m M50b "parmi eux, ceux qui NOMMENT ADMIN et se connectent par l'API (loginAs, accessTokenOf, auth/login, loginContext) : BORNE HAUTE — nommer ADMIN n'est pas se connecter EN TANT QU'ADMIN (certains testent un refus)"
grep -rlE "ADMIN" apps/api/test/int e2e --include=*.ts | xargs grep -lE "loginAs|accessTokenOf|auth/login|loginContext" | wc -l
echo "dont des specs e2e : $(grep -rlE 'ADMIN' e2e --include=*.ts | xargs grep -lE 'loginAs|accessTokenOf|auth/login|loginContext' | wc -l)"

m M51 "tests unitaires de apps/api/src/auth qui fabriquent un compte ADMIN (fichiers)"
grep -rlE '"ADMIN"|UserRole.ADMIN' apps/api/src/auth --include=*.spec.ts

m M52 "les comptes de test e2e : l'e2e se connecte-t-elle à l'API par POST /auth/login (fichiers du harnais) ?"
grep -nE 'auth/login' e2e/fixtures/harness.ts | cut -c1-150

# ───────────── Le temps ─────────────
m M60 "le temps du compte commun : Date.now()/new Date() dans auth.service.ts (nombre de lignes) — à comparer avec le module du personnel (le temps est celui de la base, D341)"
grep -cE 'Date\.now\(\)|new Date\(' apps/api/src/auth/auth.service.ts
grep -rcE 'Date\.now\(\)|new Date\(' apps/api/src/staff --include=*.ts | grep -v spec | awk -F: '{s+=$2} END {print "staff (hors spec), occurrences :", s}'

m M61 "le serveur d'API ferme une connexion inactive : sans objet ici — non mesuré (aucune route MFA n'existe)"
echo "non mesuré, écrit pour ne pas se lire comme mesuré"

# ───────────── Les bibliothèques NOMMÉES (registre public npm, lecture) ─────────────
m M70 "registre npm, lecture : version, licence, dernière modification, taille décompressée (octets), dépendances directes"
for p in otpauth otplib @simplewebauthn/server qrcode; do
  printf '%s : ' "$p"
  npm view "$p" version license time.modified dist.unpackedSize --json 2>/dev/null | tr -d '\n '
  printf ' | dépendances : '
  npm view "$p" dependencies --json 2>/dev/null | tr -d '\n ' | cut -c1-300
  printf '\n'
done

m M71 "faisabilité d'un TOTP SANS dépendance : node:crypto expose HMAC-SHA1 et AES-256-GCM (versions de Node ci-dessus)"
node -e "const c=require('node:crypto');console.log('hmac-sha1', c.createHmac('sha1','k').update('x').digest('hex').length===40);console.log('aes-256-gcm', c.getCiphers().includes('aes-256-gcm'));console.log('randomInt', typeof c.randomInt==='function');console.log('timingSafeEqual', typeof c.timingSafeEqual==='function')"

m M72 "TOTP de référence : RFC 6238, annexe B (vecteurs publiés), rejoué par un instrument jetable, deux bras"
node docs/preuves/D371/mesure-rfc6238.cjs

echo
echo "FIN DES MESURES — $(date -u +%Y-%m-%dT%H:%MZ)"
