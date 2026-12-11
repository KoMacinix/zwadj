#!/usr/bin/env python
"""D383 — PIÈCE (D291), jamais un instrument promu : la mesure d'APRÈS (R-3 (1)). Lance l'outil CORRIGÉ de l'arbre
(`--plage A..B --liste`, rien n'est exécuté, rien n'est modifié) sur les cinq plages des rangs 79 à 83 et compare aux 15
attendus (les 16 de D382 moins `fc6`, décision 1 c du relecteur). Chaque campagne EN PLUS est listée avec le fichier
commun qui l'explique (« cité par <mesure> » quand c'est le second niveau). Plafond de la consigne : 15 en plus.
Usage : python docs/preuves/D383/outils/mesure-apres.py --sortie <fichier>"""
import hashlib, io, os, re, subprocess, sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE"); sys.exit(2)
PLAGES = [(79, "ae25ba0", "ae8db98"), (80, "ae8db98", "7bab89d"), (81, "7bab89d", "257e5f0"), (82, "257e5f0", "0f011bf"), (83, "0f011bf", "117a692")]
ATT = {79: ["adm1", "adm2", "pub1", "r33", "r58", "r72", "r74", "r76", "r77", "r78", "r79"], 80: ["r32"], 81: ["r62"], 82: ["r32"], 83: ["r45"]}
OUTIL = "neutralisation/lancer-campagnes.py"
out = [f"D383 — mesure d'après — outil de l'arbre (sha256 {hashlib.sha256(io.open(OUTIL,'rb').read()).hexdigest()}) ; `--plage <parent>..<dernier> --liste` (n'exécute AUCUNE campagne)", ""]
t_att = t_ret = t_plus = 0
for rang, a, b in PLAGES:
    r = subprocess.run([sys.executable, OUTIL, "--plage", f"{a}..{b}", "--liste"], capture_output=True, text=True, encoding="utf-8")
    s = r.stdout
    des = []
    blocs = {}
    cur = None
    for l in s.splitlines():
        m = re.match(r"\s+·\s+neutralize-([\w-]+)\.py\s+\((\d+) fichier", l)
        if m:
            cur = m.group(1); des.append(cur); blocs[cur] = []
        elif cur and l.startswith("      "):
            blocs[cur].append(l.strip())
    ex = re.search(r"plage lue : (\S+) \((\d+) fichier", s)
    exam = re.search(r"(\d+) fichier\(s\) examiné\(s\)", s)
    att = sorted(ATT[rang]); ret = [x for x in att if x in des]; non = [x for x in att if x not in des]; plus = sorted(x for x in des if x not in att)
    t_att += len(att); t_ret += len(ret); t_plus += len(plus)
    out.append(f"== Rang {rang} — plage `{a}..{b}` — sortie {r.returncode} ; plage lue {ex.group(2) if ex else '?'} fichier(s) ; fichiers examinés {exam.group(1) if exam else '?'} (arbre non commité du moment inclus) ; {len(des)} campagne(s) désignée(s)")
    out.append(f"   ATTENDU (désignations humaines corrigées) : {', '.join(att)} ({len(att)})")
    out.append(f"   DÉSIGNÉES : {', '.join(des)}")
    out.append(f"   attendues NON retrouvées : {non if non else 'aucune'} ({len(non)} sur {len(att)})")
    out.append(f"   désignées EN PLUS : {plus if plus else 'aucune'} ({len(plus)}) — chacune avec son fichier commun :")
    for x in plus:
        for l in blocs[x]: out.append(f"      {x} ← {l}")
    if "r72" in des:
        out.append("   r72 (retrouvée par le second niveau) :")
        for l in blocs["r72"]: out.append(f"      r72 ← {l}")
    out.append("")
out.append(f"TOTAL sur les 5 plages : attendues {t_att} (attendu 15) · retrouvées {t_ret} (attendu 15) · non retrouvées {t_att - t_ret} (attendu 0) · désignées en plus {t_plus} (plafond 15)")
r = subprocess.run([sys.executable, OUTIL, "--liste"], capture_output=True, text=True, encoding="utf-8")
out.append(f"`--liste` à HEAD : sortie {r.returncode} ; lignes « AUCUN fichier détecté » : {r.stdout.count('AUCUN fichier')} ; fichiers examinés {re.search(r'(\d+) fichier.s. examin', r.stdout).group(1)}")
sortie = sys.argv[sys.argv.index("--sortie") + 1]
io.open(sortie, "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
print("\n".join(out[-3:]))
sys.exit(0 if t_ret == t_att == 15 and t_plus <= 15 else 1)
