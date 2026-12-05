#!/usr/bin/env python3
"""D369 — LA DÉRIVE DU SCHÉMA (règle des portes, § 3, 3) : `prisma migrate diff` de la base MIGRÉE vers `schema.prisma`, sur une base JETABLE créée VIDE (`template0`) — JAMAIS la base de développement de Ko comme modèle
(c'est l'écart avec la sonde de D334/D339, qui prenait `zwadj` pour modèle). Prédiction écrite avant : aucune ligne du diff ne concerne `StaffSessionEndReason`.
Étapes : la liste des bases du serveur relevée ; `CREATE DATABASE zwadj_d369_derive TEMPLATE template0` ; `prisma migrate deploy` sur elle ; `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` ;
`DROP DATABASE` (dans un `finally`) ; la liste des bases relevée de nouveau (attendu : identique). Aucun `.env` n'est lu : `DOTENV_CONFIG_PATH` pointe un fichier VIDE, `DATABASE_URL` est passée explicitement (les identifiants du
conteneur local, publics dans `docker-compose.yml`).
Usage, depuis la RACINE : python3 sonde-derive.py <fichier vide> <sortie brute>   — PIÈCE (D291), jamais promue en instrument."""
import os
import shutil
import subprocess
import sys
import time

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine du monorepo")

VIDE, SORTIE = sys.argv[1], sys.argv[2]
if os.path.getsize(VIDE) != 0:
    raise SystemExit("✗ le fichier passé pour DOTENV_CONFIG_PATH n'est pas vide")
BASE = "zwadj_d369_derive"
URL = f"postgresql://zwadj:zwadj@localhost:5432/{BASE}"
NPX = shutil.which("npx") or "npx"


def psql(requete: str) -> str:
    r = subprocess.run(["docker", "exec", "zwadj-db", "psql", "-U", "zwadj", "-d", "postgres", "-At", "-c", requete], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise SystemExit(f"✗ psql : {r.stderr.strip()[:300]}")
    return r.stdout.strip()


def bases() -> list[str]:
    return sorted(psql("SELECT datname FROM pg_database ORDER BY datname").splitlines())


env = dict(os.environ, DOTENV_CONFIG_PATH=os.path.abspath(VIDE), DATABASE_URL=URL)
journal = [f"# D369 — la dérive du schéma, sur une base jetable créée VIDE — {time.strftime('%Y-%m-%d %H:%M:%S')}"]
avant = bases()
journal.append(f"# bases du serveur AVANT : {len(avant)} — {', '.join(avant)}")
if BASE in avant:
    raise SystemExit(f"✗ {BASE} existe déjà : un jeu précédent ne l'a pas supprimée")
psql(f"CREATE DATABASE {BASE} TEMPLATE template0")
try:
    for titre, cmd in (
        ("migrate deploy", [NPX, "prisma", "migrate", "deploy"]),
        ("migrate diff", [NPX, "prisma", "migrate", "diff", "--from-config-datasource", "--to-schema", "prisma/schema.prisma", "--script"]),
    ):
        r = subprocess.run(cmd, cwd="apps/api", env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        journal.append(f"# ---- {titre} : code {r.returncode} ----")
        journal.append(r.stdout.rstrip())
        if r.stderr.strip():
            journal.append("# -- stderr --")
            journal.append(r.stderr.rstrip())
        if titre == "migrate deploy":
            n = subprocess.run(["docker", "exec", "zwadj-db", "psql", "-U", "zwadj", "-d", BASE, "-At", "-c", "SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL"], capture_output=True, text=True).stdout.strip()
            journal.append(f"# migrations appliquées sur la base jetable : {n}")
            valeurs = subprocess.run(["docker", "exec", "zwadj-db", "psql", "-U", "zwadj", "-d", BASE, "-At", "-c", "SELECT string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder) FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'StaffSessionEndReason'"], capture_output=True, text=True).stdout.strip()
            journal.append(f"# StaffSessionEndReason dans la base migrée : {valeurs}")
        if titre == "migrate diff":
            lignes = r.stdout.splitlines()
            touchees = [l for l in lignes if "StaffSessionEndReason" in l or "PIN_SECRET_ROTATED" in l]
            journal.append(f"# lignes du diff parcourues : {len(lignes)} · lignes qui nomment StaffSessionEndReason ou PIN_SECRET_ROTATED : {len(touchees)} (prédit 0)")
            journal += [f"#   {l}" for l in touchees]
finally:
    psql(f"DROP DATABASE IF EXISTS {BASE}")
    apres = bases()
    journal.append(f"# bases du serveur APRÈS : {len(apres)} — identiques à AVANT : {apres == avant}")
open(SORTIE, "w", encoding="utf-8", newline="").write("\n".join(journal) + "\n")
print("\n".join(l for l in journal if l.startswith("#")))
