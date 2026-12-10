#!/usr/bin/env python3
"""D379 — LA COÏNCIDENCE JOUÉE, pas seulement comptée : on FORCE le PIN neuf que le serveur rend dans l'E-1 (« 5273 », le port ; « 0600 », un `unicode-range`), et on joue l'E-1 de l'ANCIENNE spec (`7bab89d`) puis celle de la spec
CORRIGÉE. Attendu : l'ancienne ROUGIT (par l'appel `expect`, attendu et reçu lus), la corrigée PASSE ; et, sans forçage, les deux passent (bras de calibration).
Mesure DE MESURE : `apps/api/src/staff/staff-pin.ts` (code de production) est muté le temps de la mesure — le TROISIÈME tirage d'un processus d'API prend la valeur de `D379_PIN_FORCE` (tirage 1 = le PIN de l'activation, 2 = celui de l'employé,
3 = le PIN neuf du déblocage par le mot de passe de l'E-1 : les tirages 1 et 2 restent aléatoires, la spec exige que le PIN neuf diffère de l'ancien). Sauvegarde sur DISQUE, restauration prouvée, mutation prouvée POSÉE (ancre 1 → 0, marqueur 0 → 1).
Usage depuis la racine : python3 docs/preuves/D379/outils/forcer-pin.py <journal>"""
import hashlib, io, os, re, shutil, subprocess, sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO"); sys.exit(2)

PROD = "apps/api/src/staff/staff-pin.ts"
SAUV = ".neutralisation-journaux/d379-staff-pin.sauvegarde"
ANCRE_A = "  const max = 10 ** length;\n"
NOUV_A = (ANCRE_A + '  const g = globalThis as { __d379?: number }; g.__d379 = (g.__d379 ?? 0) + 1; const d379 = g.__d379;\n'
          '  if (process.env.D379_LOG) require("node:fs").appendFileSync(process.env.D379_LOG, `${d379}\\n`);\n')
ANCRE_B = "    const n = nextInt(max);\n"
NOUV_B = '    const n = process.env.D379_PIN_FORCE && d379 === Number(process.env.D379_PIN_RANG) ? Number(process.env.D379_PIN_FORCE) : nextInt(max);\n'
MARQ = "__d379"
SPEC = "e2e/specs/r62-pin-verrouillage.e2e.ts"
ANCIENNE = "e2e/specs/zz-d379-ancienne-r62.e2e.ts"
ANSI = re.compile(r"\x1b\[[0-9;]*m")
journal = []
def dire(s=""):
    print(s); journal.append(s)
def masquer(t):
    return re.sub(r"(Users[\\/]+)[^\\/\s\"']+", r"\1<utilisateur>", t)
def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()

if os.path.isfile(SAUV):
    shutil.copyfile(SAUV, PROD); os.remove(SAUV); print("⚠ sauvegarde d'une mutation interrompue RESTAURÉE")
os.makedirs(".neutralisation-journaux", exist_ok=True)
if subprocess.run(["git", "diff", "--quiet", "--", PROD]).returncode != 0:
    dire("✗ PRÉ-VOL : le fichier de production n'est pas propre"); sys.exit(2)
depart = sha(PROD)
ancienne = subprocess.run(["git", "show", "7bab89d:" + SPEC], capture_output=True).stdout
io.open(ANCIENNE, "wb").write(ancienne)
dire(f"D379 · le PIN forcé · ancienne spec = {SPEC} à 7bab89d (sha256 {hashlib.sha256(ancienne).hexdigest()[:16]}…) · spec corrigée sha256 {sha(SPEC)[:16]}… · {PROD} au départ {depart[:16]}…")

def jouer(fichier, force, rang=None):
    env = dict(os.environ)
    env["D379_LOG"] = os.path.abspath(".neutralisation-journaux/d379-tirages.log")
    if os.path.isfile(env["D379_LOG"]): os.remove(env["D379_LOG"])
    if force: env["D379_PIN_FORCE"] = force; env["D379_PIN_RANG"] = str(rang)
    else: env.pop("D379_PIN_FORCE", None)
    r = subprocess.run(["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", fichier.replace("e2e/", ""), "-g", "E-1", "--reporter=list"], capture_output=True, text=True, encoding="utf-8", env=env, shell=(os.name == "nt"))
    s = ANSI.sub("", (r.stdout or "") + (r.stderr or ""))
    ok = re.search(r"^\s+ok \d+ \[chromium\].*E-1 —", s, re.M) is not None
    bloc = ""
    i = s.find("1) [chromium]")
    if i >= 0:
        bloc = "\n".join(masquer(l.rstrip()) for l in s[i:].splitlines()[:26] if not l.strip().startswith(("attachment", "Slow test")))
    tirages = io.open(env['D379_LOG'], encoding='utf-8').read().split() if os.path.isfile(env['D379_LOG']) else []
    if MUTEE: dire(f"   appels de generatePin lus : {len(tirages)} ({' '.join(tirages)}) · forcé au rang {rang if force else '—'}")
    jouer.derniers = len(tirages)
    return r.returncode, ok, bloc

ok_global = True
MUTEE = False
try:
    texte = io.open(PROD, encoding="utf-8", newline="").read()
    if texte.count(ANCRE_A) != 1 or texte.count(ANCRE_B) != 1: dire("✗ ancre absente ou multiple"); sys.exit(2)
    shutil.copyfile(PROD, SAUV)
    # bras de calibration, NON muté : les deux passent
    for nom, f in (("ancienne", ANCIENNE), ("corrigée", SPEC)):
        code, ok, bloc = jouer(f, None)
        dire(f"\n== SANS forçage · {nom} : code {code} · ligne « ok … E-1 » {'lue' if ok else 'ABSENTE'} → {'passe (attendu)' if (code == 0 and ok) else 'ROUGE (inattendu)'}")
        if not (code == 0 and ok): ok_global = False
    nouveau = texte.replace(ANCRE_A, NOUV_A).replace(ANCRE_B, NOUV_B)
    io.open(PROD, "w", encoding="utf-8", newline="").write(nouveau)
    MUTEE = True
    pose = nouveau.count(ANCRE_B) == 0 and nouveau.count(MARQ) == texte.count(MARQ) + NOUV_A.count(MARQ) + NOUV_B.count(MARQ) and nouveau.count(ANCRE_A) == 1
    dire(f"\n== mutation posée : ancre B 1 → {nouveau.count(ANCRE_B)} (attendu 0) · marqueur « {MARQ} » {texte.count(MARQ)} → {nouveau.count(MARQ)} (attendu {texte.count(MARQ) + NOUV_A.count(MARQ) + NOUV_B.count(MARQ)}) : {'OUI' if pose else 'NON'}")
    if not pose: ok_global = False
    # le rang du PIN neuf : le DERNIER appel de generatePin du parcours de l'E-1 (aucune émission après le déblocage par le mot de passe) — LU, jamais supposé
    jouer(SPEC, None)
    rang = jouer.derniers
    dire(f"\n== rang du PIN neuf = le dernier des {rang} appels de generatePin lus sur un E-1 non forcé")
    for force in ("5273", "0600"):
        for nom, f, attendu_rouge in (("ANCIENNE", ANCIENNE, True), ("CORRIGÉE", SPEC, False)):
            code, ok, bloc = jouer(f, force, rang)
            rouge = code != 0 and "Error: expect(received).not.toContain(expected)" in bloc
            conforme = (rouge if attendu_rouge else (code == 0 and ok))
            verdict = "ROUGE par l'appel expect(received).not.toContain(expected)" if rouge else ("passe" if (code == 0 and ok) else "ROUGE autrement")
            dire(f"\n== PIN neuf FORCÉ = « {force} » · spec {nom} : code {code} · {verdict} → {'conforme à l attendu' if conforme else 'NON CONFORME'}")
            if bloc and nom == "ANCIENNE":
                for l in bloc.splitlines()[:16]: dire("   | " + l)
            if not conforme: ok_global = False
finally:
    if os.path.isfile(SAUV):
        shutil.copyfile(SAUV, PROD); os.remove(SAUV)
    if os.path.isfile(ANCIENNE): os.remove(ANCIENNE)
fin = sha(PROD)
propre = subprocess.run(["git", "diff", "--quiet", "--", PROD]).returncode == 0
dire(f"\n== RESTAURATION : {PROD} {fin[:16]}… = départ {depart[:16]}… : {fin == depart} · `git diff` vide : {propre} · spec temporaire retirée : {not os.path.exists(ANCIENNE)}")
dire(f"== BILAN : {'TOUT CONFORME' if ok_global and fin == depart and propre else 'ÉCART'}")
io.open(sys.argv[1], "w", encoding="utf-8", newline="\n").write("\n".join(journal) + "\n")
sys.exit(0 if (ok_global and fin == depart and propre) else 1)
