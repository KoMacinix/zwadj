# D360 — pièce « construction/jouer-touchees.sh » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 1 occurrence(s) remplacée(s) sur 34 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 3061 octets, sha256 c49e54cd85a86a569961b545e915d229e9e72d7796138cd16c5e791761920929.
⛔ PIÈCE MASQUÉE — construction/jouer-touchees.sh. La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 2298 octets, sha256 11359c4f63774e34f951cc0285ebdc2ea506997348203e1fe7884616c0be4a5b. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# D360 — joue, EN SÉRIE, les campagnes que le lot touche (désignées par lancer-touchees.py) : r29 et r38 par le lanceur ; adm2, r33, r39, r58, r61 à part, en mode complet. Échafaudage : les journaux vont HORS dépôt.
# Avant et après chaque campagne : l'état machine et l'attestation de l'arbre (git status --porcelain vide, aucun diff depuis le dernier commit). Un poste sur BATTERIE arrête tout (R-9).
OUT="$1"
cd "C:/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj" || exit 2
mkdir -p "$OUT"
etat() {
  powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'
}
arbre() { echo "HEAD $(git rev-parse --short HEAD) · porcelain [$(git status --porcelain | wc -l) ligne(s)]"; }
jouer() {
  local nom="$1"; shift
  local e; e="$(etat)"
  echo "=== $nom — départ — $e — $(arbre)" >> "$OUT/_index.txt"
  case "$e" in *BATTERIE*) echo "ARRÊT : batterie (R-9)" >> "$OUT/_index.txt"; exit 3;; esac
  local t0=$(date +%s)
  "$@" > "$OUT/$nom.log" 2>&1
  local code=$?
  echo "    $nom : code $code · $(( $(date +%s) - t0 )) s · fin — $(etat) — $(arbre)" >> "$OUT/_index.txt"
  grep -E "garde\(s\) mordue|campagne\(s\) concernée|code [0-9] ·|ERREUR|ABANDON" "$OUT/$nom.log" | tail -12 | sed 's/^/      /' >> "$OUT/_index.txt"
}
jouer lanceur python3 -X utf8 docs/preuves/D355/neutralisation/lancer-touchees.py 56f9f2ef8438e06c24e808aeb10e36a147626f70 "$OUT/lanceur" --sauf neutralize-adm2.py,neutralize-r33.py,neutralize-r39.py,neutralize-r58.py,neutralize-r61.py,neutralize-r62.py
jouer r61-e2e python3 -X utf8 neutralisation/neutralize-r61.py --e2e
jouer adm2-int-e2e python3 -X utf8 neutralisation/neutralize-adm2.py --int --e2e
jouer r33-int python3 -X utf8 neutralisation/neutralize-r33.py --int
jouer r39-int python3 -X utf8 neutralisation/neutralize-r39.py --int
jouer r58-int python3 -X utf8 neutralisation/neutralize-r58.py --int
echo "FIN $(etat)" >> "$OUT/_index.txt"
