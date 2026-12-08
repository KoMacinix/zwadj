# D360 — pièce « D374 pilote des autres portes (piece, jamais instrument) » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 1 occurrence(s) remplacée(s) sur 21 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 2074 octets, sha256 679d8da2faa1624e275feb9d71ace0b2b8b3d3c488e85b37203ab20392318e1a.
⛔ PIÈCE MASQUÉE — D374 pilote des autres portes (piece, jamais instrument). La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 1285 octets, sha256 296416e2236e50e7c7fab238b3a19aa450be186c27209c6cc05bd2ab5d356df3. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# Les autres portes sur le commit final : typecheck, lint, build, test:int, test:e2e (deux passes). Hors depot.
OUT="$1"; mkdir -p "$OUT"
cd /c/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj || exit 2
etat() { powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'; }
echo "HEAD $(git rev-parse HEAD) | arbre [$(git status --porcelain | tr '\n' ';')] | $(etat)" >> "$OUT/_index.txt"
porte() { nom="$1"; shift; echo "=== $nom départ $(etat)" >> "$OUT/_index.txt"; t0=$(date +%s); "$@" > "$OUT/$nom.txt" 2>&1; c=$?; t1=$(date +%s); echo "    $nom : code $c durée $((t1-t0)) s fin $(etat)" >> "$OUT/_index.txt"; }
porte typecheck pnpm typecheck
porte lint pnpm lint
porte build pnpm build
porte test-int pnpm test:int
porte test-e2e pnpm test:e2e
porte test-e2e-passe-2 pnpm test:e2e
echo "arbre après [$(git status --porcelain | tr '\n' ';')] | $(etat)" >> "$OUT/_index.txt"
touch "$OUT/FIN"
