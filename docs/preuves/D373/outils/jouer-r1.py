#!/usr/bin/env python3
"""D373 — PILOTE de R-1 (identité des sorties) et R-3 (durée). Une PIÈCE, jamais un instrument.

    python3 jouer-r1.py manifeste <arbre>                       # empreintes de docs/preuves/ et .gitattributes
    python3 jouer-r1.py jouer <arbre> <nom> <outil> <sortie> <cas-reel>

`jouer` : refuse sur BATTERIE (rien n'est lancé, code 3) ; relève l'état machine ; lance
`<python courant> <outil> --sortie <sortie> --cas-reel <cas-reel>` avec l'arbre pour dossier courant ;
mesure le MUR (time.perf_counter) ; imprime le code de sortie, la durée, la taille et l'empreinte de la sortie.
La sortie à l'écran de l'outil est jetée (elle est dans <sortie>, scellée).
"""
import hashlib
import os
import subprocess
import sys
import time

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8")


def etat() -> str:
    ps = ('$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; '
          '"{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4}" -f (Get-Date -Format "HH:mm:ss"), '
          '$(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), '
          '@(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count')
    r = subprocess.run(["powershell.exe", "-NoProfile", "-Command", ps], capture_output=True, text=True)
    return r.stdout.strip()


def manifeste(arbre: str) -> None:
    lignes = []
    cibles = [".gitattributes"]
    for base, dossiers, noms in os.walk(os.path.join(arbre, "docs", "preuves")):
        dossiers.sort()
        for n in sorted(noms):
            cibles.append(os.path.relpath(os.path.join(base, n), arbre).replace(os.sep, "/"))
    for c in sorted(cibles):
        h = hashlib.sha256(open(os.path.join(arbre, c), "rb").read()).hexdigest()
        lignes.append(f"{h}  {c}")
    total = hashlib.sha256("\n".join(lignes).encode()).hexdigest()
    print(f"fichiers : {len(lignes)} · empreinte de la liste : {total}")
    for l in lignes:
        if "/D373/" in l:
            print("  " + l)


def jouer(arbre, nom, outil, sortie, cas_reel) -> int:
    avant = etat()
    print(f"[{nom}] état avant : {avant}")
    if "BATTERIE" in avant:
        print(f"[{nom}] REFUS : poste sur batterie — rien n'est lancé")
        return 3
    print(f"[{nom}] outil : {outil} sha256 {hashlib.sha256(open(outil, 'rb').read()).hexdigest()}")
    print(f"[{nom}] python : {sys.executable} {sys.version.split()[0]}")
    t0 = time.perf_counter()
    r = subprocess.run([sys.executable, outil, "--sortie", sortie, "--cas-reel", cas_reel], cwd=arbre,
                       stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    mur = time.perf_counter() - t0
    octets = open(sortie, "rb").read()
    print(f"[{nom}] code {r.returncode} · mur {mur:.1f} s · sortie {len(octets)} o · sha256 {hashlib.sha256(octets).hexdigest()}")
    if r.stderr.strip():
        print(f"[{nom}] stderr : {r.stderr.strip()[:500]}")
    print(f"[{nom}] état après : {etat()}")
    return 0


if __name__ == "__main__":
    if sys.argv[1] == "manifeste":
        manifeste(sys.argv[2])
    else:
        sys.exit(jouer(*sys.argv[2:7]))
