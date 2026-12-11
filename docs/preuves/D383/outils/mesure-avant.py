#!/usr/bin/env python
"""D383 — INSTRUMENT DE LA MESURE D'AVANT (PIÈCE, D291 : jamais promu en instrument du dépôt).

Depuis la racine du monorepo :
    python docs/preuves/D383/outils/mesure-avant.py --sortie <dossier>

Ce qu'il fait, SANS rien modifier dans le dépôt et SANS exécuter aucune campagne :
  M0  `fc6` : ses mesures citent-elles `account-settings-view.test.tsx` ? sa garde écarte-t-elle les tests ?
  M1  pour les 92 campagnes : leurs fichiers de MESURE (test/spec résolus par l'outil de 3a627e5) et ce que ces
      fichiers citent (un niveau), avec « / » (règle R-2) puis avec noms nus (variante, pour mesurer le coût) ;
  M2  l'outil de 3a627e5 (`--plage A..B --liste`, lancé pour de vrai) sur les cinq plages des rangs 79 à 83,
      contre les 15 attendus corrigés ;
  M3  la règle R-2 appliquée EN LECTURE sur les mêmes plages : attendues retrouvées, campagnes en plus et le
      fichier commun qui les explique ; le plus gros « fichier commun » ; arrêt si plus de 15 en plus.
Chaque compte imprime ce qu'il a parcouru (D290). Les attendus ne sont pas de mémoire : ils viennent de
`docs/preuves/D382/mesure-apres/plages.txt` (16) moins `fc6` (décision 1 c du relecteur) ; l'instrument relit
cette pièce et abandonne si elle ne les porte pas.
"""
import importlib.util
import io
import os
import re
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE")
    sys.exit(2)

DEPART = "3a627e5c6f92315367921f0a53993f294c93d924"
SORTIE = None
if "--sortie" in sys.argv:
    SORTIE = sys.argv[sys.argv.index("--sortie") + 1]
    os.makedirs(SORTIE, exist_ok=True)

PLAGES = [
    (79, "ae25ba0", "ae8db98"),
    (80, "ae8db98", "7bab89d"),
    (81, "7bab89d", "257e5f0"),
    (82, "257e5f0", "0f011bf"),
    (83, "0f011bf", "117a692"),
]
ATTENDUS = {79: ["adm1", "adm2", "pub1", "r33", "r58", "r72", "r74", "r76", "r77", "r78", "r79"],
            80: ["r32"], 81: ["r62"], 82: ["r32"], 83: ["r45"]}
MESURE = re.compile(r"(\.test\.tsx?|\.spec\.tsx?|\.int-spec\.ts|\.e2e\.ts)$")

out = []


def p(*a):
    s = " ".join(str(x) for x in a)
    print(s)
    out.append(s)


def git(*args):
    return subprocess.run(["git", "-c", "core.quotepath=false", *args], capture_output=True, text=True, encoding="utf-8")


# ── l'outil de 3a627e5 : celui du dépôt, vérifié identique à l'objet du commit ────────────────────────────
src = git("show", f"{DEPART}:neutralisation/lancer-campagnes.py").stdout
if io.open("neutralisation/lancer-campagnes.py", encoding="utf-8", newline="").read().replace("\r\n", "\n") != src.replace("\r\n", "\n"):
    p("✗ l'outil du dépôt n'est pas celui de 3a627e5 (le code a déjà changé) : cette mesure d'avant ne se rejoue plus")
    sys.exit(2)
spec = importlib.util.spec_from_file_location("outil_3a627e5", "neutralisation/lancer-campagnes.py")
outil = importlib.util.module_from_spec(spec)
spec.loader.exec_module(outil)

CAMP = outil.campagnes()
nom = lambda c: os.path.basename(c)[len("neutralize-"):-3]
p(f"D383 — mesure d'avant — outil de {DEPART[:7]} — {len(CAMP)} campagnes lues (attendu : 92)")
if len(CAMP) != 92:
    p("✗ le nombre de campagnes n'est pas 92 : abandon")
    sys.exit(2)

lus = {c: outil.fichiers_lus_hors_soi(c) for c in CAMP}
suff = outil.suffixes()


def contenu(f):
    return io.open(f, encoding="utf-8", errors="replace", newline="").read()


def cites(f, noms_nus):
    """Fichiers suivis que cite le fichier f (un niveau) : chaîne à extension ; avec « / » (R-2), plus les noms nus si noms_nus."""
    res = {}
    for c in outil.CHEMIN.findall(contenu(f)):
        c = outil.norm(c)
        if c.startswith("./"):
            c = c[2:]
        if "/" not in c and not noms_nus:
            continue
        cibles = set()
        if os.path.isfile(c):
            cibles.add(c)
        cibles |= set(suff.get(c, ()))
        for t in cibles:
            if t != f:
                res.setdefault(t, c)
    return res


def mesures(c):
    return sorted(f for f in lus[c] if MESURE.search(f))


second = {False: {}, True: {}}
for c in CAMP:
    for nus in (False, True):
        d = {}
        for m in mesures(c):
            for t, chaine in cites(m, nus).items():
                d.setdefault(t, []).append(m)
        second[nus][c] = d

# ── M0 ───────────────────────────────────────────────────────────────────────────────────────────────────
p("\n== M0 — `fc6` (R-1, première phrase : ARRÊT si la lecture du relecteur est fausse)")
CIBLE = "account-settings-view.test.tsx"
fc6 = [c for c in CAMP if nom(c) == "fc6"][0]
p(f"campagne : {fc6} ; fichiers qu'elle désigne (hors elle-même) : {len(lus[fc6])}")
for f in sorted(lus[fc6]):
    est_m = "MESURE" if MESURE.search(f) else "      "
    lit = CIBLE in contenu(f)
    p(f"   {est_m} {f}   cite « {CIBLE} » : {'OUI' if lit else 'non'}")
src_fc6 = contenu("neutralisation/neutralize-fc6.py")
p(f"le script de la campagne cite « {CIBLE} » : {'OUI' if CIBLE in src_fc6 else 'non'} ; « account-settings-view » : {src_fc6.count('account-settings-view')} fois")
garde = "apps/client/src/lib/intl-locale-guard.test.ts"
g = contenu(garde)
m = re.search(r"HORS_GARDE[^\n]*\n(?:[^\n]*\n){0,12}", g)
p(f"la garde ({garde}) : « HORS_GARDE » présent : {'OUI' if 'HORS_GARDE' in g else 'non'} ; occurrences du mot « test » dans ses lignes d'exclusion :")
for l in g.splitlines():
    if "HORS_GARDE" in l or re.search(r"\.test\b|\.test\.|/test", l) and ("exclu" in l.lower() or "hors" in l.lower()):
        p("      | " + l.strip()[:160])
refs = [nom(c) for c in CAMP if any(CIBLE in contenu(f) for f in mesures(c))]
p(f"campagnes dont une MESURE cite « {CIBLE} » : {refs if refs else 'aucune'} (campagnes parcourues : {len(CAMP)})")
fc6_lit = CIBLE in src_fc6 or any(CIBLE in contenu(f) for f in lus[fc6])
p(f"M0 : une mesure de fc6 lit ou exécute le fichier ? {'OUI → ARRÊT, la lecture du relecteur est FAUSSE' if fc6_lit else 'NON → la lecture du relecteur est confirmée sur ce point (fc6 n est pas un manque par cette voie)'}")
if fc6_lit:
    if SORTIE:
        io.open(os.path.join(SORTIE, "fc6.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
    sys.exit(3)
fc6_txt = "\n".join(out)
out_m0 = list(out)

# ── M1 ───────────────────────────────────────────────────────────────────────────────────────────────────
out.clear()
p("\n== M1 — pour chaque campagne : ses fichiers de MESURE et ce que ces fichiers citent (un niveau)")
p(f"définition de « mesure » : un fichier que l'outil de {DEPART[:7]} retient déjà pour la campagne ET dont le nom finit par .test.ts(x) .spec.ts(x) .int-spec.ts .e2e.ts")
tot_m = tot_s = tot_n = 0
for c in CAMP:
    ms = mesures(c)
    tot_m += len(ms)
    tot_s += len(second[False][c])
    tot_n += len(second[True][c])
    p(f"{nom(c):14s} mesures {len(ms):2d} · cités au 2e niveau avec « / » : {len(second[False][c]):3d} · avec noms nus : {len(second[True][c]):3d}")
    for m in ms:
        p(f"      mesure : {m}")
p(f"TOTAL sur {len(CAMP)} campagnes : {tot_m} fichiers de mesure · {tot_s} cités (« / ») · {tot_n} cités (noms nus compris)")
campagnes_sans_mesure = [nom(c) for c in CAMP if not mesures(c)]
p(f"campagnes SANS aucune mesure vue (jamais désignées par le second niveau) : {len(campagnes_sans_mesure)} : {campagnes_sans_mesure}")
txt_m1 = "\n".join(out)

# ── M2 ───────────────────────────────────────────────────────────────────────────────────────────────────
out.clear()
p("\n== M2 — l'outil de 3a627e5 sur les cinq plages (`--plage A..B --liste`, lancé pour de vrai), attendus corrigés")
tot_att = tot_ret = 0
for rang, a, b in PLAGES:
    for ref in (a, b):
        if git("rev-parse", "--verify", "--quiet", f"{ref}^{{commit}}").returncode != 0:
            p(f"✗ {ref} n'est pas un commit"); sys.exit(2)
    r = subprocess.run([sys.executable, "neutralisation/lancer-campagnes.py", "--plage", f"{a}..{b}", "--liste"],
                       capture_output=True, text=True, encoding="utf-8")
    des = sorted(set(re.findall(r"·\s+neutralize-([\w-]+)\.py\s+\(\d+ fichier", r.stdout)))
    att = sorted(ATTENDUS[rang])
    ret = [x for x in att if x in des]
    non = [x for x in att if x not in des]
    plus = [x for x in des if x not in att]
    tot_att += len(att); tot_ret += len(ret)
    p(f"Rang {rang} — plage {a}..{b} — sortie {r.returncode} — {len(des)} désignée(s) : {des}")
    p(f"   attendues {len(att)} : {att} ; retrouvées {len(ret)} ; NON retrouvées {non} ; en plus {plus}")
p(f"TOTAL : attendues {tot_att} (attendu 15) · retrouvées {tot_ret} (attendu 14, il manque r72)")
txt_m2 = "\n".join(out)

# ── M3 ───────────────────────────────────────────────────────────────────────────────────────────────────
out.clear()
p("\n== M3 — la règle R-2 appliquée EN LECTURE (rien n'est modifié) sur les cinq plages")
res3 = {}
for nus, etiquette in ((False, "R-2 : second niveau, chaînes avec « / »"), (True, "variante : noms nus compris")):
    p(f"\n-- {etiquette}")
    t_att = t_ret = t_plus = 0
    for rang, a, b in PLAGES:
        pl = outil.fichiers_plage(f"{a}..{b}")
        des = {}
        for c in CAMP:
            communs = set(lus[c]) & pl
            via = {t: ms for t, ms in second[nus][c].items() if t in pl}
            if communs or via or (outil.norm(c) in pl):
                des[nom(c)] = (sorted(communs), via)
        att = sorted(ATTENDUS[rang])
        non = [x for x in att if x not in des]
        plus = sorted(x for x in des if x not in att)
        t_att += len(att); t_ret += len(att) - len(non); t_plus += len(plus)
        p(f"Rang {rang} ({len(pl)} fichiers dans la plage) : {len(des)} désignée(s) ; attendues non retrouvées {non} ; EN PLUS {plus}")
        for x in plus:
            communs, via = des[x]
            for t, ms in sorted(via.items()):
                p(f"      en plus : {x} ← {t}  (cité par la mesure {ms[0]})")
            for t in communs:
                p(f"      en plus : {x} ← {t}  (déjà vu par l'outil de {DEPART[:7]})")
        for x in att:
            if x in des and x == "r72":
                for t, ms in sorted(des[x][1].items()):
                    p(f"      r72 retrouvée par le second niveau : {t}  (cité par {ms[0]})")
    p(f"TOTAL des cinq plages : attendues {t_att} (15) · retrouvées {t_ret} · campagnes EN PLUS {t_plus} (arrêt si > 15)")
    res3[nus] = (t_ret, t_plus)

# le plus gros « fichier commun » : un fichier cité au 2e niveau par le plus de campagnes
p("\n-- les fichiers cités au second niveau par le plus de campagnes (le risque de LA-3), règle R-2")
cnt = {}
for c in CAMP:
    for t in second[False][c]:
        cnt.setdefault(t, set()).add(nom(c))
top = sorted(cnt.items(), key=lambda kv: -len(kv[1]))[:15]
p(f"fichiers distincts cités au 2e niveau : {len(cnt)} ; les 15 plus partagés :")
for t, s in top:
    p(f"   {len(s):3d} campagne(s) ← {t}")
txt_m3 = "\n".join(out)

if SORTIE:
    def w(n, t):
        io.open(os.path.join(SORTIE, n), "w", encoding="utf-8", newline="\n").write(t.strip("\n") + "\n")
    w("fc6.txt", "\n".join(out_m0))
    w("mesures-par-campagne.txt", txt_m1)
    w("plages.txt", txt_m2)
    w("cout.txt", txt_m3)
print("\nFIN — arrêt si campagnes en plus (règle R-2) > 15 :", "OUI, ARRÊT" if res3[False][1] > 15 else "non")
sys.exit(4 if res3[False][1] > 15 else 0)
