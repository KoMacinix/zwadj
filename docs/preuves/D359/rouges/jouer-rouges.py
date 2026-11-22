#!/usr/bin/env python3
"""Joue les fichiers de test du lot D359 (L36-4a) contre l'état d'AVANT l'arbre (aucun fichier de production du lot n'existe encore) et verse, pour chaque famille : la commande, l'empreinte sha256 de CHAQUE fichier
de test joué (octets de l'arbre de travail au moment du jeu), le code de sortie, et la sortie BRUTE (sans codes ANSI). Usage : python3 jouer-rouges.py <dossier de sortie> <étiquette> [famille ...] — familles : pro, sonde (la sonde de défaut de R-4 : sa copie sous apps/pro/src/ est posée le temps du jeu puis RETIRÉE)
Aucune interprétation ici : la LECTURE (assertion ou erreur ? combien de fichiers tombés à la collecte ?) se fait par `lire-rouges.py`, sur la sortie brute (D275, D304).
Adapté de `docs/preuves/D357/rouges/jouer-rouges.py` (pièce : jamais promue en instrument, D291) : seules les LISTES de fichiers, la famille (l'app Pro) et l'étiquette du lot changent.
Le dossier de sortie est HORS dépôt à la première passe (D270 : rien ne s'écrit dans l'arbre pendant une vérification) ; la copie versée se fait ensuite, octet pour octet."""
import hashlib
import os
import re
import shutil
import subprocess
import sys
import time

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

sortie, etiquette = sys.argv[1], sys.argv[2]
familles = sys.argv[3:] or ["pro"]
os.makedirs(sortie, exist_ok=True)
PNPM = shutil.which("pnpm") or "pnpm"
ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")

PRO = [
    "apps/pro/src/staff/staff-layer-state.test.ts",
    "apps/pro/src/staff/staff-errors.test.ts",
    "apps/pro/src/staff/staff-refusal.test.ts",
    "apps/pro/src/staff/staff-default-client.test.ts",
    "apps/pro/src/staff/staff-layer-context.test.tsx",
    "apps/pro/src/staff/staff-gate.test.tsx",
    "apps/pro/src/staff/staff-entry-screen.test.tsx",
    "apps/pro/src/staff/staff-secret-screen.test.tsx",
    "apps/pro/src/staff/staff-password-form.test.tsx",
    "apps/pro/src/staff/staff-session-menu.test.tsx",
    "apps/pro/src/staff/staff-draft-owner.test.tsx",
    "apps/pro/src/staff/staff-venues-gate.test.tsx",
    "apps/pro/src/staff/staff-catalog.test.ts",
    "apps/pro/src/staff/staff-source-guard.test.ts",
]
# Les aides jouées avec les tests : leur empreinte est rapportée, elles ne sont pas passées à vitest.
AIDES = [
    "apps/pro/src/test-support/staff-doubles.ts",
    "apps/pro/src/test-support/staff-harness.tsx",
    "apps/pro/src/test-setup.ts",
]
SONDE_SOURCE = "docs/preuves/D359/rouges/sonde-r4.test.tsx"
SONDE_COPIE = "apps/pro/src/zz-sonde-r4.test.tsx"
PLAN = {
    "pro": (PRO, ["--filter", "@zwadj/pro", "exec", "vitest", "run"], lambda f: f.replace("apps/pro/", ""), AIDES),
    "sonde": ([SONDE_COPIE], ["--filter", "@zwadj/pro", "exec", "vitest", "run"], lambda f: f.replace("apps/pro/", ""), []),
}
env = dict(os.environ, FORCE_COLOR="0", NO_COLOR="1")
for nom in familles:
    fichiers, base, rel, aides = PLAN[nom]
    if nom == "sonde":
        shutil.copyfile(SONDE_SOURCE, SONDE_COPIE)
    manquants = [f for f in fichiers + aides if not os.path.isfile(f)]
    if manquants:
        print(f"✗ fichiers de test introuvables : {manquants}")
        sys.exit(2)
    empreintes = {f: hashlib.sha256(open(f, "rb").read()).hexdigest() for f in fichiers + aides}
    cmd = [PNPM, *base, *[rel(f) for f in fichiers]]
    debut = time.time()
    r = subprocess.run(cmd, capture_output=True, env=env, encoding="utf-8", errors="replace")
    duree = time.time() - debut
    if nom == "sonde":
        os.remove(SONDE_COPIE)
    brut = ANSI.sub("", r.stdout + ("\n--- stderr ---\n" + r.stderr if r.stderr.strip() else ""))
    chemin = os.path.join(sortie, f"{etiquette}-{nom}.txt")
    entete = [
        f"# D359 — {etiquette} — famille « {nom} »",
        f"# commande : {' '.join(cmd)}",
        f"# code de sortie : {r.returncode} ; durée : {duree:.0f} s",
        "# empreintes sha256 des fichiers de test joués et de leurs aides (octets de l'arbre de travail au moment du jeu)",
    ]
    entete += [f"#   {h}  {f}" for f, h in sorted(empreintes.items())]
    entete.append("# ---- sortie brute, sans codes ANSI ----")
    open(chemin, "w", encoding="utf-8", newline="").write("\n".join(entete) + "\n" + brut.replace("\r\n", "\n"))
    resume = [l for l in brut.split("\n") if re.match(r"\s*(Test Files|Tests)\s", l)]
    print(f"{nom}: code {r.returncode} en {duree:.0f} s → {chemin}")
    for l in resume:
        print("   ", l.strip())
