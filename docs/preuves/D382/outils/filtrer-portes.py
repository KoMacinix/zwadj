#!/usr/bin/env python
"""D382 — PIÈCE (D291), jamais un instrument promu : prépare les journaux BRUTS des six portes (hors dépôt) avant leur versement masqué.
Retire les codes ANSI, retire les lignes `[WebServer]` des journaux e2e (elles portent les jetons jetables de la base d'e2e ; leur nombre est écrit en tête de
la pièce, D290), ajoute l'en-tête (SHA, date, nombre de lignes parcourues). Le masquage des jetons et du nom d'utilisateur est fait ENSUITE par
`docs/preuves/D370/outils/verser.py` (copie, jamais retouchée). Aucune porte n'est rejouée, aucun fichier du dépôt n'est modifié.
Usage : python docs/preuves/D382/outils/filtrer-portes.py <dossier des bruts> <dossier de sortie> <SHA complet>
(le code est celui qu'on a exécuté à la passe du 11/12/2026 ; recopié ici depuis la session)"""
import io, os, re, sys
R, F, SHA = sys.argv[1:4]
ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
portes = {"typecheck": "pnpm typecheck", "lint": "pnpm lint", "test": "pnpm test", "build": "pnpm build", "test-int": "pnpm test:int",
          "test-e2e": "pnpm test:e2e (passe 1)", "test-e2e-2": "pnpm test:e2e (passe 2)"}
for k, lib in portes.items():
    t = ANSI.sub("", io.open(os.path.join(R, k + ".txt"), encoding="utf-8", errors="replace").read())
    lignes = t.splitlines()
    garde = [l for l in lignes if "[WebServer]" not in l]
    ent = f"D382 — porte `{lib}` sur {SHA}, 11/12/2026, secteur, arbre propre (git status --short vide) — lignes [WebServer] retirées : {len(lignes) - len(garde)} (sur {len(lignes)} lignes parcourues)\n" + "─" * 64 + "\n"
    io.open(os.path.join(F, k + ".txt"), "w", encoding="utf-8", newline="\n").write(ent + "\n".join(garde) + "\n")
    print(k, len(lignes), "lignes,", len(lignes) - len(garde), "[WebServer] retirées")
for k in ("etat-machine-pendant", "_index", "designation"):
    io.open(os.path.join(F, k + ".txt"), "w", encoding="utf-8", newline="\n").write(ANSI.sub("", io.open(os.path.join(R, k + ".txt"), encoding="utf-8", errors="replace").read()))
