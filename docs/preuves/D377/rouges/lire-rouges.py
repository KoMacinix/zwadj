#!/usr/bin/env python3
"""D377 — (copie de `docs/preuves/D376/rouges/lire-rouges.py`, AUCUN changement de logique, seule cette mention ; avant : copie de `docs/preuves/D374/rouges/lire-rouges.py`, AUCUN changement de logique, seule cette mention ; avant : copie de `docs/preuves/D372/rouges/lire-rouges.py`, AUCUN changement de logique, seule cette mention ; avant : copie de `docs/preuves/D370/rouges/lire-rouges.py`, AUCUN changement de logique, seule cette mention ; son histoire, avant : copie de `docs/preuves/D369/rouges/lire-rouges.py` ; AUCUN changement de logique, seule cette phrase ; changent : cette phrase, et UNE classe de plus pour Playwright — une assertion `expect(…)` NON web-first qui échoue avec son attendu et son reçu (`Error: expect(received)…`, ou, quand l'assertion porte un message, `Error: <message>` puis une ligne `expect(received)…` ; `Expected:`, `Received:`, ou leur forme en DIFF `- Expected` / `+ Received` d'un `toEqual` ou d'un `expect.poll`), une morsure au sens de D323 comme le web-first expiré —, avec ses TROIS bras de calibration ; son histoire, avant : copie de `docs/preuves/D367/rouges/lire-rouges.py`, seule cette phrase change ; son histoire : copie de `docs/preuves/D366/rouges/lire-rouges.py`, seule cette phrase change ; son histoire : copie de `docs/preuves/D365/rouges/lire-rouges.py` ; copie de `docs/preuves/D364/rouges/lire-rouges.py` ; changent : cette phrase, et les arguments — plusieurs sorties vitest puis UNE sortie Playwright après `--` ; et, après la première passe, la forme `Expected pattern:` / `Received string:` d'une assertion web-first, avec deux bras de plus) LIT les sorties des rouges (versées par `jouer-rouges.py`, masquées) et classe chaque échec par la PREMIÈRE ligne de son bloc (D304, D316, D323) : `AssertionError` (vitest), web-first expiré avec son attendu et son
reçu (Playwright — une morsure, D323), erreur de fichier (`Error: ENOENT`), collecte ratée (bloc d'échec de FICHIER), autre. Il imprime ce qu'il a PARCOURU à côté de ses comptes (D290) et se CALIBRE à chaque lancement sur
dix bras fabriqués en mémoire (un à trois de chaque classe, plus un texte sans échec), abandonnant si un seul manque son verdict.
Usage : python3 lire-rouges.py <sortie vitest>... -- <sortie playwright>   — PIÈCE (D291), jamais promue en instrument."""
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")


def lire_vitest(texte: str) -> list[tuple[str, str]]:
    """[(titre ou fichier, classe)] pour chaque bloc « FAIL … » : la première ligne qui n'est pas un en-tête FAIL décide."""
    lignes = texte.split("\n")
    sortie: list[tuple[str, str]] = []
    i = 0
    while i < len(lignes):
        if lignes[i].startswith(" FAIL "):
            entetes = []
            while i < len(lignes) and lignes[i].startswith(" FAIL "):
                entetes.append(lignes[i][6:].strip())
                i += 1
            premiere = next((l for l in lignes[i:i + 5] if l.strip()), "")
            if premiere.startswith("AssertionError"):
                classe = "AssertionError"
            elif "Failed to resolve import" in premiere or any("[ " in e for e in entetes):
                classe = "collecte (fichier tombé)"
            elif premiere.startswith("Error: ENOENT"):
                classe = "erreur de fichier (ENOENT)"
            else:
                classe = f"autre : {premiere[:60]}"
            for e in entetes:
                sortie.append((e, classe))
            continue
        i += 1
    return sortie


def lire_playwright(texte: str) -> list[tuple[str, str]]:
    sortie: list[tuple[str, str]] = []
    blocs = re.split(r"\n  \d+\) ", texte)
    for bloc in blocs[1:]:
        titre = bloc.split("\n", 1)[0].strip()
        corps = bloc[:2500]
        if re.search(r"Error: Timed out \d+ms waiting for expect\(", corps) and re.search(r"Expected(?: pattern| string| substring)?:", corps) and re.search(r"Received(?: string| array)?:", corps):
            classe = "web-first expiré (attendu et reçu lus : morsure, D323)"
        elif re.search(r"(?m)^\s*(?:Error: )?expect\(received\)\.", corps) and (
            (re.search(r"Expected:", corps) and re.search(r"Received:", corps)) or (re.search(r"(?m)^\s*- Expected\b", corps) and re.search(r"(?m)^\s*\+ Received\b", corps))
        ):
            classe = "assertion expect( (attendu et reçu lus : morsure, D323)"
        elif "Test timeout of" in corps:
            classe = "délai du TEST (jamais une morsure)"
        else:
            premiere = next((l.strip() for l in corps.split("\n")[1:] if l.strip()), "")
            classe = f"autre : {premiere[:60]}"
        sortie.append((titre, classe))
    return sortie


def calibrer() -> None:
    bras = {
        "assertion": (lire_vitest, " FAIL  a.test.ts > b > c\nAssertionError: expected 1 to be 2\n", "AssertionError"),
        "collecte": (lire_vitest, " FAIL  a.test.ts [ a.test.ts ]\nError: Failed to resolve import \"./x\"\n", "collecte (fichier tombé)"),
        "enoent": (lire_vitest, " FAIL  a.test.ts > b\nError: ENOENT: no such file\n", "erreur de fichier (ENOENT)"),
        "web-first": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Error: Timed out 30000ms waiting for expect(locator).toHaveCount(expected)\n    Expected: 5\n    Received: 4\n", "web-first expiré (attendu et reçu lus : morsure, D323)"),
        "web-first motif": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Error: Timed out 7000ms waiting for expect(locator).toHaveClass(expected)\n    Expected pattern: /is-requested/\n    Received string:  \"cal-chip is-blocked\"\n", "web-first expiré (attendu et reçu lus : morsure, D323)"),
        "web-first sans reçu": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Error: Timed out 7000ms waiting for expect(locator).toHaveClass(expected)\n    Expected pattern: /is-requested/\n", "autre : Error: Timed out 7000ms waiting for expect(locator).toHaveCl"),
        "expect non web-first": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Error: expect(received).toBe(expected) // Object.is equality\n\n    Expected: true\n    Received: false\n", "assertion expect( (attendu et reçu lus : morsure, D323)"),
        "expect avec message": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Error: la réponse efface le cookie\n\n    expect(received).toBe(expected) // Object.is equality\n\n    Expected: true\n    Received: false\n", "assertion expect( (attendu et reçu lus : morsure, D323)"),
        "expect en diff": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Error: expect(received).toEqual(expected) // deep equality\n\n    - Expected  - 1\n    + Received  + 3\n\n    - Array []\n    + Array [\n    +   \"texte\",\n    + ]\n", "assertion expect( (attendu et reçu lus : morsure, D323)"),
        "délai": (lire_playwright, "x\n  1) [chromium] › a.ts:1:1 › t\n\n    Test timeout of 30000ms exceeded.\n", "délai du TEST (jamais une morsure)"),
    }
    manques = 0
    for nom, (fonction, texte, attendu) in bras.items():
        rendu = fonction(texte)
        ok = len(rendu) == 1 and rendu[0][1] == attendu
        manques += not ok
        print(f"  {'✓' if ok else '✗'} bras « {nom} » : {rendu}")
    vide = lire_vitest("✓ tout passe\n") + lire_playwright("1 passed\n")
    print(f"  {'✓' if vide == [] else '✗'} bras « sans échec » : {vide} (attendu [])")
    manques += vide != []
    if manques:
        raise SystemExit("✗ ABANDON : la calibration manque son verdict")


print("calibration du lecteur (dix bras, en mémoire) :")
calibrer()
if "--" not in sys.argv:
    raise SystemExit("✗ usage : lire-rouges.py <vitest>... -- <playwright>")
coupe = sys.argv.index("--")
for chemin, fonction in [(c, lire_vitest) for c in sys.argv[1:coupe]] + [(c, lire_playwright) for c in sys.argv[coupe + 1:]]:
    texte = open(chemin, encoding="utf-8").read()
    rendu = fonction(texte)
    print(f"\n{chemin} — {len(texte.splitlines())} lignes parcourues, {len(rendu)} échec(s) lu(s)")
    resumes = [l.strip() for l in texte.split("\n") if re.match(r"\s*(Test Files|Tests|\d+ (passed|failed|skipped|flaky))\b", l)]
    for l in resumes:
        print(f"  résumé de l'outil : {l}")
    compte: dict[str, int] = {}
    for titre, classe in rendu:
        compte[classe] = compte.get(classe, 0) + 1
        print(f"  [{classe}] {titre[:170]}")
    print(f"  ventilation : {compte}")
