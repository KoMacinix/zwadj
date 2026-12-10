# -*- coding: utf-8 -*-
"""D380 - compte, dans la sortie TEXTE de passes vitest, les avertissements « not wrapped in act »
PAR FICHIER, PAR TEST et PAR COMPOSANT, et lit le VERDICT de chaque passe. Rend ce qu'il a PARCOURU (D290).

POURQUOI : « rouge / vert » seul ne dit pas d'ou vient le rouge (D209-1). Le fichier et le test viennent
de l'en-tete « stderr | <fichier> > <test> » qui PRECEDE les lignes (D275 : on confronte au contexte).
ECARTE : `grep -c "not wrapped in act"` - il compte la sortie passante ET le message de verdict, et ne
sait pas dire de quel fichier vient chaque ligne. Copie de `docs/preuves/D378/outils/compter-act.py`
(non retouche : un instrument et sa piece se corrigent ensemble, D295) avec : une calibration sur les
journaux de D379, un verdict de passe, un mode serie.
CALIBRATION (`--calibrer`, rejouee a chaque serie) : DEUX bras. Positif : `docs/preuves/D379/portes/test.txt`
(rouge connu : 1 avertissement DeletionSection dans account-settings-page.test.tsx, 1 test en echec, message
de la garde). Negatif : `docs/preuves/D379/portes/test-rejeu.txt` (vert connu : 0 dans ce fichier). Abandonne
si un seul bras manque son verdict.
Usage : python compter-act.py --calibrer
        python compter-act.py <journal> [--fichier <suffixe>]
        python compter-act.py --serie <dossier> --fichier <suffixe>      (un journal par passe : *.txt hors _*)
"""
import glob, os, re, sys
sys.stdout.reconfigure(encoding="utf-8")
ANSI = re.compile(r"\x1b\[[0-9;]*m")
ENTETE = re.compile(r"^(stderr|stdout) \| (\S+?)(?: > (.*))?$")
ACT = re.compile(r"^An update to (\w+) inside a test was not wrapped in act")
GARDE = re.compile(r"avertissement\(s\) de console dans un fichier NON exempt")
TESTS_ECHEC = re.compile(r"^\s*Tests\s+(\d+) failed")

def compter(texte):
    lignes = ANSI.sub("", texte).splitlines()
    ctx = None; res = {}; blocs = 0
    for l in lignes:
        m = ENTETE.match(l)
        if m:
            ctx = (m.group(2), (m.group(3) or "")[:120]); blocs += 1 if m.group(1) == "stderr" else 0
            continue
        a = ACT.match(l)
        if a and ctx:
            k = (ctx[0], ctx[1], a.group(1)); res[k] = res.get(k, 0) + 1
    return res, len(lignes), blocs

def verdict(texte):
    s = ANSI.sub("", texte).splitlines()
    echec = sum(int(m.group(1)) for l in s for m in [TESTS_ECHEC.match(l)] if m)
    return {"tests_en_echec": echec, "garde_console": sum(1 for l in s if GARDE.search(l)),
            "assertion_error": sum(1 for l in s if "AssertionError" in l)}

def filtre(res, suf):
    return {k: v for k, v in res.items() if suf is None or k[0].endswith(suf)}

def calibrer():
    suf = "account-settings-page.test.tsx"
    rouge = open("docs/preuves/D379/portes/test.txt", encoding="utf-8", errors="replace").read()
    r, n, b = compter(rouge); v = verdict(rouge); t = sum(filtre(r, suf).values())
    comp = sorted({k[2] for k in filtre(r, suf)})
    print(f"bras positif (D379 test.txt) : {n} lignes parcourues, {b} blocs stderr ; {suf} : {t} avertissement(s) {comp}, verdict {v} (attendu : 1 DeletionSection, 1 test en echec, 1 garde console)")
    assert t == 1 and comp == ["DeletionSection"] and v["tests_en_echec"] == 1 and v["garde_console"] >= 1, "CALIBRATION : bras positif manque"
    vert = open("docs/preuves/D379/portes/test-rejeu.txt", encoding="utf-8", errors="replace").read()
    r0, n0, b0 = compter(vert); v0 = verdict(vert); t0 = sum(filtre(r0, suf).values())
    print(f"bras negatif (D379 test-rejeu.txt) : {n0} lignes parcourues, {b0} blocs stderr ; {suf} : {t0} avertissement(s), verdict {v0} (attendu : 0, 0 test en echec, 0 garde)")
    assert t0 == 0 and v0["tests_en_echec"] == 0 and v0["garde_console"] == 0, "CALIBRATION : bras negatif manque"
    print("calibration : les DEUX bras tiennent")

def serie(dossier, suf):
    fichiers = sorted(f for f in glob.glob(os.path.join(dossier, "*.txt")) if not os.path.basename(f).startswith("_"))
    rouges = 0; total_act = 0; compos = {}; parcourus = 0
    for f in fichiers:
        txt = open(f, encoding="utf-8", errors="replace").read(); parcourus += 1
        res, n, b = compter(txt); v = verdict(txt); sel = filtre(res, suf)
        a = sum(sel.values()); total_act += a
        rouge = v["tests_en_echec"] > 0 or v["garde_console"] > 0
        rouges += rouge
        for k, c in sel.items(): compos[k[2]] = compos.get(k[2], 0) + c
        if rouge or a:
            print(f"{os.path.basename(f)} | ROUGE={rouge} | act dans le fichier={a} | {v} | " + "; ".join(f"{c} x {k[2]} > {k[1][:70]}" for k, c in sel.items()))
    print(f"PARCOURU : {parcourus} journaux (attendu : le nombre de passes de la serie) ; rouges : {rouges} ; avertissements act dans {suf} : {total_act} ; par composant : {compos}")

def main(argv):
    if "--calibrer" in argv: return calibrer()
    suf = argv[argv.index("--fichier") + 1] if "--fichier" in argv else None
    if "--serie" in argv: return serie(argv[argv.index("--serie") + 1], suf)
    txt = open(argv[1], encoding="utf-8", errors="replace").read()
    res, n, b = compter(txt); sel = filtre(res, suf)
    print(f"PARCOURU : {n} lignes, {b} blocs stderr ; filtre {suf!r} ; verdict {verdict(txt)}")
    for (f, t, c), v in sorted(sel.items()): print(f"  {v} x {c} - {f.split('/')[-1]} > {t}")
    print(f"TOTAL act = {sum(sel.values())}")

if __name__ == "__main__": sys.exit(main(sys.argv) or 0)
