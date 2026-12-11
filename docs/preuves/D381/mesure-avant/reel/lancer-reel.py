#!/usr/bin/env python3
"""D381 — lance l'ÉPREUVE sur le vrai harnais (pièce versée, jamais promue en instrument — D291).

Usage, depuis la RACINE : python docs/preuves/D381/mesure-avant/reel/lancer-reel.py <dossier-brut-hors-depot>
Pour chaque exécution (mutation, arme) : pose la mutation éventuelle sur `e2e/fixtures/harness.ts` (sauvegarde sur DISQUE avant, restaurée dans un `finally` ET au démarrage suivant si le processus a été tué),
lance Playwright (`repro.config.ts` de ce dossier : l'API seule), restaure, PROUVE la restauration (empreinte identique ET `git diff --quiet`), imprime la ligne `D381 réel …`.
Le brut reste HORS dépôt ; la sortie versée n'a ni lignes [WebServer], ni nom d'utilisateur, ni jeton.
Mutation : celle de la cible R45-2 de neutralize-r45.py — `connection: "close"` → `connection: "keep-alive"` (l'ancre doit être présente UNE fois ; le marqueur, 0 avant et 1 après).
"""
import hashlib, io, os, re, shutil, subprocess, sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("A LANCER DEPUIS LA RACINE DU MONOREPO"); sys.exit(2)
if len(sys.argv) != 2:
    print("usage: lancer-reel.py <dossier-brut-hors-depot>"); sys.exit(2)

BRUT_DIR = os.path.abspath(sys.argv[1])
if BRUT_DIR.startswith(os.path.abspath(".")):
    print("REFUS : le dossier du brut doit être HORS du dépôt"); sys.exit(2)
os.makedirs(BRUT_DIR, exist_ok=True)
DOSSIER = "docs/preuves/D381/mesure-avant/reel"
HARNAIS = "e2e/fixtures/harness.ts"
SAUVEGARDE = os.path.join(BRUT_DIR, "harness.ts.sauvegarde")
ANCRE = 'const SANS_REUTILISATION = { connection: "close" } as const;'
MARQUE = 'const SANS_REUTILISATION = { connection: "keep-alive" } as const;'
ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
USER = "ben" + "la"
EXECUTIONS = [("keep-alive", "apicall"), ("keep-alive", "apicall"), ("keep-alive", "successif"), ("keep-alive", "successif"),
              ("keep-alive", "simultane"), ("keep-alive", "simultane"), ("aucune", "simultane")]


def sha(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()
def etat():
    r = subprocess.run(["powershell.exe", "-NoProfile", "-Command",
        '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count'],
        capture_output=True, text=True)
    return r.stdout.strip()

# Survivre à un signal : si une sauvegarde traîne, on restaure AVANT toute chose.
if os.path.isfile(SAUVEGARDE):
    shutil.copyfile(SAUVEGARDE, HARNAIS); os.remove(SAUVEGARDE); print("↺ harnais restauré après une exécution interrompue")
if subprocess.run(["git", "diff", "--quiet", "--", HARNAIS]).returncode != 0:
    print("ARRÊT : e2e/fixtures/harness.ts n'est pas conforme à HEAD au départ"); sys.exit(2)
empreinte0 = sha(HARNAIS)
if open(HARNAIS, encoding="utf-8", newline="").read().count(ANCRE) != 1:
    print("ARRÊT : ancre absente ou multiple"); sys.exit(2)

en_tete = [f"D381 — épreuve sur le vrai harnais — {etat()}", "SHA: " + subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip(),
           "arbre (git status --short): [" + subprocess.run(["git", "status", "--short"], capture_output=True, text=True).stdout.replace("\n", ";") + "]",
           f"empreinte du harnais au départ (sha256): {empreinte0}", "────────────────────────────────────────────────────────────────"]
sortie = []
for i, (mutation, arme) in enumerate(EXECUTIONS, 1):
    src = io.open(HARNAIS, encoding="utf-8", newline="").read()
    shutil.copyfile(HARNAIS, SAUVEGARDE)
    try:
        if mutation == "keep-alive":
            mute = src.replace(ANCRE, MARQUE)
            assert mute.count(ANCRE) == 0 and mute.count(MARQUE) == src.count(MARQUE) + 1, "MUTATION NON POSÉE"
            io.open(HARNAIS, "w", encoding="utf-8", newline="").write(mute)
        env = dict(os.environ, D381_ARME=arme, D381_API="http://localhost:3101", D381_SORTIE_TEST=os.path.join(BRUT_DIR, f"test-results-{i}"))
        cmd = [shutil.which("pnpm") or "pnpm", "exec", "playwright", "test", "--config", f"../{DOSSIER}/repro.config.ts"]
        r = subprocess.run(cmd, cwd="e2e", env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        brut = ANSI.sub("", (r.stdout or "") + "\n" + (r.stderr or "")).replace("\r\n", "\n")
        io.open(os.path.join(BRUT_DIR, f"reel-{i}-brut.txt"), "w", encoding="utf-8").write(brut)
    finally:
        shutil.copyfile(SAUVEGARDE, HARNAIS); os.remove(SAUVEGARDE)
    ok = sha(HARNAIS) == empreinte0 and subprocess.run(["git", "diff", "--quiet", "--", HARNAIS]).returncode == 0
    lignes = [l for l in brut.split("\n") if l.startswith("D381 réel")]
    retirees = sum(1 for l in brut.split("\n") if l.startswith("[WebServer]"))
    sortie.append(f"## Exécution {i} — mutation « {mutation} » — arme « {arme} » — code {r.returncode} — harnais restauré (empreinte ET git diff) : {'OUI' if ok else 'NON'} — lignes [WebServer] retirées : {retirees}")
    sortie += lignes if lignes else ["(aucune ligne « D381 réel » : " + " | ".join(l.strip() for l in brut.split("\n") if "Error" in l)[:300] + ")"]
    print(sortie[-2] if lignes else sortie[-1])
    if not ok:
        print("ARRÊT : harnais NON restauré"); sys.exit(2)
fin = [f"état machine APRÈS : {etat()}"]
texte = "\n".join(en_tete + sortie + fin) + "\n"
texte = texte.replace(USER, "‹utilisateur›")
assert not re.search(r"token=[A-Za-z0-9_-]{16,}", texte)
io.open(os.path.join(DOSSIER, "reel-sortie.txt"), "w", encoding="utf-8", newline="").write(texte)
io.open(os.path.join(DOSSIER, "reel-empreintes.txt"), "w", encoding="utf-8", newline="").write(
    "".join(f"{sha(os.path.join(DOSSIER, f))}  {DOSSIER}/{f}\n" for f in ["reel.repro.ts", "repro.config.ts", "lancer-reel.py"]) + f"{sha(HARNAIS)}  {HARNAIS}\n")
print("sortie versée :", os.path.join(DOSSIER, "reel-sortie.txt"))
