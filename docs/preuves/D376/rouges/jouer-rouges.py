#!/usr/bin/env python3
"""D376 — joue les fichiers de test du lot (rang 78 : MFA-4, les écrans de la MFA d'un administrateur) contre l'état de l'arbre et verse, pour chaque famille : la ou les commandes, l'empreinte sha256 de chaque fichier
de test joué et de ses aides (octets de l'arbre de travail au moment du jeu), le code de sortie, et la sortie BRUTE (sans codes ANSI). Usage, depuis la RACINE : python3 jouer-rouges.py <dossier de sortie> <étiquette> [familles].
Familles : api (`env.spec.ts`, la seconde constante), pro (les dix fichiers de test de l'application Pro : huit neufs ou modifiés plus l'existant du contexte). Ni « int » ni « e2e » : l'e2e est jouée APRÈS le code (R-3).
Aucune interprétation ici : la LECTURE se fait par `lire-rouges.py`, sur la sortie brute (D275, D304). La sortie brute reste HORS dépôt ; ce qui est versé est sa copie MASQUÉE.
⛔ Note de D360 : vitest lancé depuis un chemin en `c:` MINUSCULE charge React deux fois — ce script REFUSE de jouer si le dossier courant ne commence pas par `C:` majuscule.
Copie de `docs/preuves/D375/rouges/jouer-rouges.py` (pièce : jamais promue en instrument, D291) : seules les LISTES de fichiers (le plan) et cette mention changent."""
import hashlib
import os
import re
import shutil
import subprocess
import sys
import time

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine du monorepo")
if os.name == "nt" and not os.getcwd().startswith("C:"):
    raise SystemExit(f"✗ REFUS : le dossier courant commence par « {os.getcwd()[:2]} », pas par « C: » majuscule (note de D360 : React chargé deux fois, rouges sans objet)")

sortie, etiquette = sys.argv[1], sys.argv[2]
familles = sys.argv[3:] or ["pro"]
os.makedirs(sortie, exist_ok=True)
PNPM = shutil.which("pnpm") or "pnpm"
ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")


def rel_api(f):
    return f.replace("apps/api/", "")


def rel_pro(f):
    return f.replace("apps/pro/", "")


def rel_e2e(f):
    return f.replace("e2e/", "")


API = ["--filter", "@zwadj/api", "exec", "vitest", "run"]
INT = ["--filter", "@zwadj/api", "run", "test:int"]
PRO = ["--filter", "@zwadj/pro", "exec", "vitest", "run"]
E2E = ["--filter", "@zwadj/e2e", "exec", "playwright", "test", "--project=chromium", "--reporter=line"]
AIDES_API = ["apps/api/vitest.config.ts"]
AIDES_PRO = ["apps/pro/vite.config.ts", "apps/pro/src/test-setup.ts", "apps/pro/src/test-support/native-presence.ts", "apps/pro/src/test-support/client-doubles.ts", "apps/pro/src/test-support/admin-doubles.ts"]
PLAN = {
    "api": [(["apps/api/src/config/env.spec.ts"], API, rel_api, AIDES_API)],
    "pro": [
        (
            [
                "apps/pro/src/admin/mfa/mfa-input.test.ts",
                "apps/pro/src/admin/mfa/mfa-errors.test.ts",
                "apps/pro/src/admin/mfa/mfa-verify-screen.test.tsx",
                "apps/pro/src/admin/mfa/mfa-enroll-screens.test.tsx",
                "apps/pro/src/admin/mfa/mfa-backup-codes-screen.test.tsx",
                "apps/pro/src/admin/mfa/mfa-flow.test.tsx",
                "apps/pro/src/admin/mfa/mfa-source-guard.test.ts",
                "apps/pro/src/auth/login-page-mfa.test.tsx",
                "apps/pro/src/auth/auth-context-mfa.test.tsx",
                "apps/pro/src/admin/admin-texts.test.ts",
            ],
            PRO,
            rel_pro,
            AIDES_PRO,
        )
    ],
}
env = dict(os.environ, FORCE_COLOR="0", NO_COLOR="1")
for nom in familles:
    chemin = os.path.join(sortie, f"{etiquette}-{nom}.txt")
    blocs = [f"# D376 — {etiquette} — famille « {nom} » — {len(PLAN[nom])} commande(s)"]
    for fichiers, base, rel, aides in PLAN[nom]:
        manquants = [f for f in fichiers + aides if not os.path.isfile(f)]
        if manquants:
            print(f"✗ fichiers de test introuvables : {manquants}")
            sys.exit(2)
        empreintes = {f: hashlib.sha256(open(f, "rb").read()).hexdigest() for f in fichiers + aides}
        cmd = [PNPM, *base, *[rel(f) for f in fichiers]]
        debut = time.time()
        r = subprocess.run(cmd, capture_output=True, env=env, encoding="utf-8", errors="replace")
        duree = time.time() - debut
        brut = ANSI.sub("", r.stdout + ("\n--- stderr ---\n" + r.stderr if r.stderr.strip() else ""))
        blocs.append(f"# commande : {' '.join(['pnpm', *cmd[1:]])}")
        blocs.append(f"# code de sortie : {r.returncode} ; durée : {duree:.0f} s")
        blocs.append("# empreintes sha256 des fichiers de test joués et de leurs aides (octets de l'arbre de travail au moment du jeu)")
        blocs += [f"#   {h}  {f}" for f, h in sorted(empreintes.items())]
        blocs.append("# ---- sortie brute, sans codes ANSI ----")
        blocs.append(brut.replace("\r\n", "\n"))
        resume = [l for l in brut.split("\n") if re.match(r"\s*(Test Files|Tests|\d+ (passed|failed|skipped|flaky))\b", l)]
        print(f"{nom}: code {r.returncode} en {duree:.0f} s")
        for l in resume:
            print("   ", l.strip())
    open(chemin, "w", encoding="utf-8", newline="").write("\n".join(blocs))
    print(f"→ {chemin}")
