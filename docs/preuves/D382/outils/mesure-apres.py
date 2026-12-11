#!/usr/bin/env python
"""D382 — instrument de la MESURE D'APRÈS (R-3 (1) et (2) du rang 84). PIÈCE, jamais un instrument promu (D291).

Ce qu'il fait : lance `neutralisation/lancer-campagnes.py --plage <plage> --liste` (l'outil CORRIGÉ, tel qu'il est
dans l'arbre) sur chacune des cinq plages closes des rangs 79 à 83, lit les campagnes désignées, les confronte aux
désignations faites à la main (les MÊMES données que `mesure-avant.py`, importées de lui : une seule liste), et dit
pour chaque campagne de plus ses fichiers en commun. Il lance aussi `--liste` à HEAD (R-3 (2)).
Ce qu'il ne fait PAS : il ne joue aucune campagne (`--liste` n'exécute rien, R-4) et ne modifie aucun fichier.

Instruments concurrents écartés : importer les fonctions de l'outil (il figerait des noms de fonctions ; ce qu'une
session lit est la sortie de la ligne de commande — c'est ce qu'on mesure, et c'est ce que mesure la calibration).

Calibration (abandon au premier bras manqué) : l'analyse de la sortie est essayée sur deux textes connus avant tout
lancement (un texte à deux campagnes, un texte à zéro).

Usage, depuis la racine : python docs/preuves/D382/outils/mesure-apres.py --sortie docs/preuves/D382/mesure-apres
"""
import importlib.util
import io
import os
import re
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE (pnpm-workspace.yaml introuvable).")
    sys.exit(2)

spec = importlib.util.spec_from_file_location("mesure_avant", "docs/preuves/D382/outils/mesure-avant.py")
avant = importlib.util.module_from_spec(spec)
spec.loader.exec_module(avant)

LIGNE = re.compile(r"^\s*·\s+neutralize-([\w-]+)\.py\s+\((\d+) fichier\(s\) en commun\)\s*$")
ENTETE = re.compile(r"plage lue : \S+ \((\d+) fichier\(s\)\) ; arbre : (\d+) fichier")
EXAMINES = re.compile(r"(\d+) fichier\(s\) examiné\(s\) → (\d+) campagne\(s\) concernée\(s\) sur (\d+)")
AVEUGLE = re.compile(r"⛔\s+(\S+) : AUCUN fichier détecté")


def analyser(sortie):
    """(désignées avec leurs fichiers en commun, examinés, retenues, total, aveugles)."""
    lignes = sortie.splitlines()
    des, cur = {}, None
    for l in lignes:
        m = LIGNE.match(l)
        if m:
            cur = m.group(1)
            des[cur] = []
        elif cur and re.match(r"^\s{6}\S", l):
            des[cur].append(l.strip())
        else:
            cur = None
    m = EXAMINES.search(sortie)
    ex = tuple(int(x) for x in m.groups()) if m else (None, None, None)
    return des, ex[0], ex[1], ex[2], AVEUGLE.findall(sortie)


def calibrer():
    t = ("plage lue : X..Y (3 fichier(s)) ; arbre : 0 fichier(s) modifié(s) ou non suivi(s) depuis HEAD\n"
         "3 fichier(s) examiné(s) → 2 campagne(s) concernée(s) sur 92.\n"
         "  · neutralize-a.py  (2 fichier(s) en commun)\n      x/y.ts\n      z.ts\n"
         "  · neutralize-b.py  (1 fichier(s) en commun)\n      w.ts\n")
    des, ex, ret, tot, av = analyser(t)
    assert list(des) == ["a", "b"] and ex == 3 and ret == 2 and tot == 92 and des["a"] == ["x/y.ts", "z.ts"], "calibration : bras à deux campagnes"
    des, ex, ret, tot, av = analyser("0 fichier(s) examiné(s) → 0 campagne(s) concernée(s) sur 92.\n")
    assert des == {} and ex == 0 and ret == 0, "calibration : bras à zéro"
    des, ex, ret, tot, av = analyser("⛔ neutralisation\\neutralize-r75.py : AUCUN fichier détecté hors de son propre script\n")
    assert av == ["neutralisation\\neutralize-r75.py"], "calibration : bras aveugle"
    print("✓ calibration : 3 bras tenus (deux campagnes / zéro / aveugle)")


def lancer(*args):
    r = subprocess.run([sys.executable, "neutralisation/lancer-campagnes.py", *args], capture_output=True, text=True, encoding="utf-8")
    return r.returncode, (r.stdout or "") + (r.stderr or "")


def main(argv):
    sortie = argv[argv.index("--sortie") + 1] if "--sortie" in argv else None
    if not sortie:
        print("usage : --sortie <dossier>")
        return 2
    os.makedirs(sortie, exist_ok=True)
    calibrer()
    log = []
    for ligne in avant.git("log", "--first-parent", "--reverse", "--format=%H%x09%s").splitlines():
        h, _, s = ligne.partition("\t")
        m = re.match(r"^[a-z]+\(rang-(\d+)\):", s)
        if m:
            log.append((int(m.group(1)), h, s))
    out = ["D382 — mesure d'après — l'outil CORRIGÉ sur les cinq plages closes (R-3 (1))",
           f"outil : neutralisation/lancer-campagnes.py de l'arbre (sha256 {__import__('hashlib').sha256(io.open('neutralisation/lancer-campagnes.py','rb').read()).hexdigest()}) ; commande : --plage <parent>..<dernier> --liste (n'exécute AUCUNE campagne)", ""]
    manque_total = en_plus_total = attendu_total = 0
    for rang in (79, 80, 81, 82, 83):
        cs = [h for r, h, _ in log if r == rang]
        parent = avant.git("rev-parse", cs[0] + "^").strip()
        dernier = cs[-1]
        plage = f"{parent}..{dernier}"
        code, sortie_outil = lancer("--plage", plage, "--liste")
        des, ex, ret, tot, aveugles = analyser(sortie_outil)
        noms = avant.ATTENDUS[rang][1] if rang != 80 else ["fc6", "r32"]
        manque = [n for n in noms if n not in des]
        en_plus = sorted(set(des) - set(noms))
        manque_total += len(manque)
        en_plus_total += len(en_plus)
        attendu_total += len(noms)
        assert ex is not None, f"rang {rang} : l'outil n'a pas imprimé son compteur de fichiers examinés"
        e = ENTETE.search(sortie_outil)
        assert e, f"rang {rang} : l'outil n'a pas imprimé la plage lue"
        diff_att = len([l for l in avant.git("diff", "--name-only", "--no-renames", parent, dernier).splitlines() if l.strip()])
        assert int(e.group(1)) == diff_att, f"rang {rang} : la plage lue compte {e.group(1)} fichier(s), git diff en compte {diff_att}"
        out += [f"== Rang {rang} — plage `{parent[:7]}..{dernier[:7]}` — sortie de l'outil : {code} ; plage lue {e.group(1)} fichier(s) (= git diff : {diff_att}) ; arbre {e.group(2)} fichier(s) non commités (hors plage, variable) ; fichiers examinés {ex} ; campagnes retenues {ret} sur {tot} (attendu : retenues = désignées imprimées : {len(des)})",
                f"   ATTENDU (à la main) : {', '.join(noms)} ({len(noms)})",
                f"   DÉSIGNÉES par l'outil : {', '.join(sorted(des))} ({len(des)})",
                f"   attendues NON retrouvées : {', '.join(manque) or 'aucune'} ({len(manque)} sur {len(noms)})  ← le défaut, s'il est non nul",
                f"   désignées EN PLUS : {', '.join(en_plus) or 'aucune'} ({len(en_plus)}) — chacune avec ses fichiers en commun :"]
        assert ret == len(des), f"rang {rang} : retenues ({ret}) ≠ désignées lues ({len(des)})"
        for n in en_plus:
            out.append(f"     · {n} : {', '.join(des[n]) or '(détail non imprimé)'}")
        out.append("")
    out.append(f"TOTAL sur les 5 plages : attendues {attendu_total} · non retrouvées {manque_total} (attendu : 0) · désignées en plus {en_plus_total}")
    # R-3 (2) : « AUCUN fichier détecté » à HEAD
    code, s = lancer("--liste")
    des, ex, ret, tot, aveugles = analyser(s)
    out += ["", f"== R-3 (2) — `--liste` à HEAD : sortie {code} ; lignes « AUCUN fichier détecté » : {len(aveugles)} ({', '.join(aveugles) or 'aucune'}) ; "
            "attendu : aucune ligne pour r75 NI pour r45 ; fichiers examinés : " + str(ex)]
    io.open(os.path.join(sortie, "plages.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
    print("\n".join(out[-3:]))
    print("sortie :", sortie)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
