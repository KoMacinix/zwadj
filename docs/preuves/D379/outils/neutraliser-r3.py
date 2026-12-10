#!/usr/bin/env python3
"""D379 — R-3 : LA GARDE MORD TOUJOURS. On neutralise l'ÉCRAN DU SECRET (`apps/pro/src/staff/staff-secret-screen.tsx`) pour qu'à « Je l'ai noté » il LAISSE le PIN quelque part, une fois par périmètre que la spec corrigée regarde,
et on LIT l'échec de l'E-1 : le premier message doit être l'appel `expect(received).toEqual(expected)` avec l'attendu `[]` et le reçu nommant l'endroit (D323 : un délai n'est pas une morsure ; D304 : « × » + titre ne prouve rien).
  ADR  le PIN laissé dans l'ADRESSE (la requête `?pin=…`, par l'historique)            → reçu : "adresse (chemin ou requête)"
  TXT  le PIN laissé dans le TEXTE rendu (un nœud texte ajouté au corps)               → reçu : "texte rendu"
  CHP  le PIN laissé dans un CHAMP (un `<input type=hidden value=…>` ajouté au corps)  → reçu : "valeur d'un champ" ET "valeur d'un attribut" (l'attribut `value` de ce champ)
  ATT  le PIN laissé dans un ATTRIBUT (`data-pin` sur la racine de l'application)       → reçu : "valeur d'un attribut"
Mesure DE MESURE, pas un changement : sauvegarde sur DISQUE avant la mutation, restauration au démarrage suivant si interrompu (D286), restauration PROUVÉE (empreinte identique, `git diff` vide sur le fichier).
Chaque mutation se prouve POSÉE : ancre 1 → 0 ET marqueur n → n + 1 (D286). Bras de calibration : l'E-1 NON mutée passe (sa ligne « ok » est lue). Usage, depuis la racine : python3 docs/preuves/D379/outils/neutraliser-r3.py <journal>
Codes de sortie : 0 tout a mordu, 1 une garde muette, 2 pré-vol, calibration ou restauration manquée."""
import hashlib, io, os, re, shutil, subprocess, sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO"); sys.exit(2)

FICHIER = "apps/pro/src/staff/staff-secret-screen.tsx"
SAUVEGARDE = ".neutralisation-journaux/d379-staff-secret-screen.sauvegarde"
ANCRE = "onClick={onAcknowledge}"
MUTATIONS = {
    "ADR": ('onClick={() => { window.history.replaceState(null, "", "/?pin=" + secret); onAcknowledge(); }}', ["adresse (chemin ou requête)"], 'window.history.replaceState'),
    "TXT": ('onClick={() => { document.body.append(secret); onAcknowledge(); }}', ["texte rendu"], 'document.body.append(secret)'),
    "CHP": ('onClick={() => { document.body.insertAdjacentHTML("beforeend", \'<input type="hidden" value="\' + secret + \'">\'); onAcknowledge(); }}', ["valeur d'un champ", "valeur d'un attribut"], 'insertAdjacentHTML'),
    "ATT": ('onClick={() => { document.getElementById("root")?.setAttribute("data-pin", secret); onAcknowledge(); }}', ["valeur d'un attribut"], 'setAttribute("data-pin"'),
}
ANSI = re.compile(r"\x1b\[[0-9;]*m")

def lire() -> bytes:
    return open(FICHIER, "rb").read()

def empreinte(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()

def restaurer_si_interrompu() -> None:
    if os.path.isfile(SAUVEGARDE):
        shutil.copyfile(SAUVEGARDE, FICHIER); os.remove(SAUVEGARDE)
        print("⚠ une sauvegarde d'une mutation interrompue a été RESTAURÉE")

def e1() -> tuple[int, str]:
    r = subprocess.run(["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r62-pin-verrouillage.e2e.ts", "-g", "E-1", "--reporter=list"], capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    return r.returncode, ANSI.sub("", (r.stdout or "") + (r.stderr or ""))

def masquer(t: str) -> str:
    return re.sub(r"(Users[\\/]+)[^\\/\s\"']+", r"\1<utilisateur>", t)

def lit(texte_bloc: str, attendus: list[str]) -> tuple[bool, bool, list[str], str]:
    """(appel expect…toEqual lu, attendu [] lu, endroits reçus, ligne de la spec) — sur le format RÉEL de Playwright 1.50 : « - Array [] » (attendu) puis « + Array [ « endroit », ] » (reçu)."""
    appel = re.search(r"Error: expect\(received\)\.toEqual\(expected\)", texte_bloc) is not None
    attendu_vide = re.search(r"^\s*\|?\s*- Array \[\]\s*$", texte_bloc, re.M) is not None
    recu = re.findall(r'^\s*\|?\s*\+\s{3}"([^"]+)",\s*$', texte_bloc, re.M)
    ligne = re.search(r"^\s*>\s*(\d+) \|", texte_bloc, re.M)
    return appel, attendu_vide, recu, (ligne.group(1) if ligne else "?")

# ── CALIBRATION DU LECTEUR (deux bras, en mémoire) : le format réel d'une morsure est lu ; un DÉLAI et un plantage ne le sont pas.
_REEL = "Error: expect(received).toEqual(expected) // deep equality\n\n- Expected  - 1\n+ Received  + 3\n\n- Array []\n+ Array [\n+   \"texte rendu\",\n+ ]\n\n  170 |  x\n> 172 |     expect(...)"
_DELAI = "Test timeout of 30000ms exceeded.\n\nError: expect(locator).toBeVisible()\n\nLocator: locator('header')\nExpected: visible\nReceived: <element(s) not found>"
_PLANTAGE = "TypeError: Cannot read properties of undefined (reading 'x')\n> 172 |     expect(...)"
_ok = lit(_REEL, ["texte rendu"]) == (True, True, ["texte rendu"], "172")
_non1 = lit(_DELAI, [])[0:2] != (True, True)
_non2 = lit(_PLANTAGE, [])[0:2] != (True, True)
if not (_ok and _non1 and _non2):
    print(f"✗ CALIBRATION DU LECTEUR MANQUÉE : réel {_ok} · délai {_non1} · plantage {_non2}"); sys.exit(2)
print("✓ calibration du lecteur : le format réel d'une morsure est lu (appel, attendu [], reçu, ligne) ; un délai et un plantage ne le sont pas")

def premier_echec(sortie: str) -> list[str]:
    i = sortie.find("1) [chromium]")
    if i < 0:
        return []
    bloc = sortie[i:].splitlines()
    out = []
    for l in bloc:
        if l.strip().startswith("attachment #") or l.strip().startswith("Slow test file"):
            break
        out.append(masquer(l.rstrip()))
    return out[:40]

restaurer_si_interrompu()
os.makedirs(".neutralisation-journaux", exist_ok=True)
depart = empreinte(lire())
sortie_journal = []
def dire(s: str = "") -> None:
    print(s); sortie_journal.append(s)

dire(f"D379 · R-3 · {FICHIER} · empreinte au départ {depart[:16]}…")
if subprocess.run(["git", "diff", "--quiet", "--", FICHIER]).returncode != 0:
    dire("✗ PRÉ-VOL : le fichier muté n'est pas propre au départ"); sys.exit(2)
code, s = e1()
vert = (code == 0 and re.search(r"^\s+ok \d+ \[chromium\].*E-1 —", s, re.M) is not None)
dire(f"{'✓' if vert else '✗'} CALIBRATION (bras vert) : l'E-1 NON mutée passe — code {code}, ligne « ok … [chromium] … E-1 » {'lue' if vert else 'ABSENTE'} (le projet de préchauffage ajoute un « passed » : « 1 passed » ne se lit pas)")
if not vert:
    dire(s[-1500:]); sys.exit(2)

muettes = 0
for nom, (remplacement, attendus, marqueur) in MUTATIONS.items():
    texte = lire().decode("utf-8")
    avant_ancre, avant_marq = texte.count(ANCRE), texte.count(marqueur)
    if avant_ancre != 1:
        dire(f"✗ {nom} : ancre {avant_ancre} occurrence(s) (attendu 1) — ERREUR DE SCRIPT"); restaurer_si_interrompu(); sys.exit(2)
    shutil.copyfile(FICHIER, SAUVEGARDE)
    try:
        nouveau = texte.replace(ANCRE, remplacement)
        io.open(FICHIER, "w", encoding="utf-8", newline="").write(nouveau)
        apres_ancre, apres_marq = nouveau.count(ANCRE), nouveau.count(marqueur)
        pose = (apres_ancre == 0 and apres_marq == avant_marq + 1)
        dire(f"\n== {nom} · mutation posée : ancre {avant_ancre} → {apres_ancre} (attendu 0) · marqueur « {marqueur} » {avant_marq} → {apres_marq} (attendu {avant_marq + 1}) : {'OUI' if pose else 'NON'}")
        if not pose:
            muettes += 1; continue
        code, s = e1()
        bloc = premier_echec(s)
        texte_bloc = "\n".join(bloc)
        # la première ligne du bloc d'échec (en-têtes sautés) doit être l'appel expect(...).toEqual(...) ; l'attendu [] ET le reçu nomment l'endroit
        appel, attendu_vide, recu, ligne = lit(texte_bloc, attendus)
        trouves = sorted(recu) == sorted(attendus)
        mord = (code != 0 and re.search(r"\b1 failed\b", s) is not None and appel and attendu_vide and trouves)
        dire(f"   code {code} · « 1 failed » {'lu' if re.search(r'1 failed', s) else 'ABSENT'} · appel expect…toEqual lu : {appel} · attendu [] lu : {attendu_vide} · reçu lu : {recu} (attendu : {attendus}) · ligne de la spec (marqueur « > ») : {ligne}")
        dire("   ── le bloc d'échec (premières lignes) ──")
        for l in bloc[:24]:
            dire("   | " + l)
        dire(f"   → {'MORD' if mord else 'MUETTE'}")
        if not mord:
            muettes += 1
    finally:
        shutil.copyfile(SAUVEGARDE, FICHIER); os.remove(SAUVEGARDE)

fin = empreinte(lire())
propre = subprocess.run(["git", "diff", "--quiet", "--", FICHIER]).returncode == 0
dire(f"\n== RESTAURATION : empreinte {fin[:16]}… = départ {depart[:16]}… : {fin == depart} · `git diff` du fichier vide : {propre}")
dire(f"== BILAN : {len(MUTATIONS) - muettes} mordues sur {len(MUTATIONS)} · {muettes} muette(s) (attendu 0)")
io.open(sys.argv[1], "w", encoding="utf-8", newline="\n").write("\n".join(sortie_journal) + "\n")
sys.exit(0 if (muettes == 0 and fin == depart and propre) else (2 if not (fin == depart and propre) else 1))
