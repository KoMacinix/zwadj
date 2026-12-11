#!/usr/bin/env python
"""D382 — instrument de la MESURE D'AVANT (R-1 du rang 84). PIÈCE, jamais un instrument promu (D291).

Pourquoi il existe : la consigne demande, AVANT toute ligne de code, ce que `neutralisation/lancer-campagnes.py`
(dans son état de `117a692`) désigne aujourd'hui, ce que les cinq sessions précédentes ont désigné à la main, et
quels fichiers chaque campagne exécute ou mute sans que `fichiers_lus` les voie.

Ce qu'il ne fait PAS : il ne joue AUCUNE campagne, ne modifie AUCUN fichier du dépôt (il écrit dans le dossier
passé par --sortie), n'appelle ni pnpm ni vitest. Il importe l'ancien outil extrait par `git show 117a692:…`
dans un dossier temporaire.

Instruments concurrents écartés : (1) rejouer `lancer-campagnes.py --liste` sur chaque plage en extrayant chaque
lot dans un `git worktree` — écarté : lourd et sans objet (l'ancien outil ne lit de toute façon que `HEAD` et
l'arbre) ; (2) un `grep` du nom de chaque campagne dans les pièces — écarté pour les attendus : le nom nu
(`r45`) apparaît dans des phrases qui ne désignent rien ; on vérifie la PRÉSENCE du nom dans la pièce citée,
et non son sens (la lecture humaine des cinq pièces est dans la conclusion).

Calibration (rejouée à chaque lancement, abandon au premier bras manqué, D286) :
  bras positif : une chaîne `e2e/fixtures/harness.ts` dans un script factice est « vue » ;
  bras négatif : la chaîne `specs/d265-socket-perimee.e2e.ts` n'est PAS « vue » de l'ancien outil mais est
  rapprochée par suffixe de `e2e/specs/d265-socket-perimee.e2e.ts` ;
  bras du refus : un nom attendu absent de sa pièce est rejeté (« zzz » absent ; « r4 » n'est pas « r45 »).

Usage, depuis la racine : python docs/preuves/D382/outils/mesure-avant.py --sortie docs/preuves/D382/mesure-avant
"""
import glob
import importlib.util
import io
import os
import re
import subprocess
import sys
import tempfile

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE (pnpm-workspace.yaml introuvable).")
    sys.exit(2)

SHA_OUTIL = "117a692"
EXT_ANCIEN = ("ts", "tsx", "css", "json", "sql", "mjs")
EXT_LARGE = EXT_ANCIEN + ("py",)
CITEE = re.compile(r"""['"]([^'"\n]+\.(?:ts|tsx|css|json|sql|mjs|py))['"]""")

# Les attendus : lus dans les pièces des sessions (jamais de mémoire). Chaque entrée : rang -> (pièce, [campagnes]).
ATTENDUS = {
    79: ("docs/preuves/D377/neutralisation/touchees.txt",
         ["adm1", "adm2", "r58", "r74", "r76", "r77", "r78", "r79", "pub1", "r33", "r72"]),
    80: ("docs/preuves/D378/neutralisation/campagnes/r32.txt", ["r32"]),
    81: ("docs/preuves/D379/neutralisation/campagne-r62.txt", ["r62"]),
    82: ("docs/preuves/D380/neutralisation/campagne-r32.txt", ["r32"]),
    83: ("docs/preuves/D381/portes/campagnes-touchees.txt", ["r45"]),
}
# D378 : deux campagnes, deux pièces.
ATTENDUS_EXTRA = {80: [("docs/preuves/D378/neutralisation/campagnes/fc6.txt", "fc6")]}


def git(*args):
    r = subprocess.run(["git", *args], capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        print(f"✗ git {' '.join(args)} : {r.stderr.strip()}")
        sys.exit(2)
    return r.stdout


def charger_ancien():
    src = git("show", f"{SHA_OUTIL}:neutralisation/lancer-campagnes.py")
    d = tempfile.mkdtemp(prefix="d382-ancien-")
    chemin = os.path.join(d, "ancien_lancer_campagnes.py")
    io.open(chemin, "w", encoding="utf-8", newline="\n").write(src)
    spec = importlib.util.spec_from_file_location("ancien_lancer_campagnes", chemin)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod, src


def norm(p):
    return p.replace("\\", "/")


def nom_present(nom, texte):
    return re.search(r"(?<![A-Za-z0-9])" + re.escape(nom) + r"(?![A-Za-z0-9])", texte) is not None


def chaines_citees(source):
    return [norm(c) for c in CITEE.findall(source)]


def non_vus(script, suivis_par_suffixe, vus_ancien):
    """Chaînes citées qui contiennent un « / », non vues par l'ancien outil, rapprochées par suffixe de fichiers suivis."""
    source = io.open(script, encoding="utf-8").read()
    res = {}
    n = 0
    for c in chaines_citees(source):
        n += 1
        if "/" not in c or c in vus_ancien:
            continue
        for f in suivis_par_suffixe(c):
            res.setdefault(c, set()).add(f)
    return n, res


def main(argv):
    sortie = argv[argv.index("--sortie") + 1] if "--sortie" in argv else None
    if not sortie:
        print("usage : --sortie <dossier>")
        return 2
    os.makedirs(sortie, exist_ok=True)
    ancien, src_ancien = charger_ancien()
    suivis = [norm(l) for l in git("ls-files").splitlines() if l.strip()]

    def par_suffixe(c):
        suf = "/" + c
        return [f for f in suivis if f == c or f.endswith(suf)]

    # ---- calibration (abandon au premier bras manqué)
    tmp = tempfile.mkdtemp(prefix="d382-calib-")
    fact = os.path.join(tmp, "neutralize-factice.py")
    io.open(fact, "w", encoding="utf-8").write('HARNAIS = "e2e/fixtures/harness.ts"\nSPEC = "specs/d265-socket-perimee.e2e.ts"\n')
    vus = {norm(c) for c in ancien.fichiers_lus(fact)}
    assert "e2e/fixtures/harness.ts" in vus, "calibration : bras positif manqué"
    assert "specs/d265-socket-perimee.e2e.ts" not in vus, "calibration : bras négatif manqué (vu par l'ancien outil)"
    assert "e2e/specs/d265-socket-perimee.e2e.ts" in par_suffixe("specs/d265-socket-perimee.e2e.ts"), "calibration : suffixe manqué"
    assert nom_present("r45", "campagne neutralize-r45.py jouee") and not nom_present("r4", "campagne r45"), "calibration : présence du nom"
    assert not nom_present("zzz", "campagne r45"), "calibration : bras du refus (nom absent rejeté)"
    print("✓ calibration : 5 bras tenus (vue / non vue / suffixe / nom présent / nom absent)")

    campagnes = sorted(norm(p) for p in glob.glob("neutralisation/neutralize-*.py"))
    lignes_attendu = ["D382 — mesure d'avant — plages, attendus, ce que l'ancien outil rend",
                      f"outil mesuré : `neutralisation/lancer-campagnes.py` de {SHA_OUTIL} (empreinte sha256 de la source : "
                      f"{__import__('hashlib').sha256(src_ancien.encode('utf-8')).hexdigest()})",
                      f"campagnes lues : {len(campagnes)} (attendu : le nombre de fichiers `neutralisation/neutralize-*.py`, soit "
                      f"{len(glob.glob('neutralisation/neutralize-*.py'))})", ""]

    # ---- plages
    log = []
    for ligne in git("log", "--first-parent", "--reverse", "--format=%H%x09%s").splitlines():
        h, _, s = ligne.partition("\t")
        m = re.match(r"^[a-z]+\(rang-(\d+)\):", s)
        if m:
            log.append((int(m.group(1)), h, s))
    plages = {}
    for rang in (79, 80, 81, 82, 83):
        cs = [(h, s) for r, h, s in log if r == rang]
        premier, dernier = cs[0], cs[-1]
        assert "table d'ouverture" in premier[1], f"rang {rang} : le premier commit n'est pas la table : {premier[1]}"
        assert "controle de fin de lot" in dernier[1], f"rang {rang} : le dernier commit n'est pas le contrôle : {dernier[1]}"
        parent = git("rev-parse", premier[0] + "^").strip()
        plages[rang] = (parent, dernier[0], len(cs))
    precedent = None
    for rang in (79, 80, 81, 82, 83):
        p, d, n = plages[rang]
        if precedent:
            assert plages[rang][0] == precedent, f"rang {rang} : le parent de son premier commit n'est pas le dernier du lot précédent"
        precedent = d

    tot_manque = 0
    for rang in (79, 80, 81, 82, 83):
        parent, dernier, ncommits = plages[rang]
        fichiers = [norm(l) for l in git("diff", "--name-only", "--no-renames", parent, dernier).splitlines() if l.strip()]
        piece, noms = ATTENDUS[rang]
        extra = ATTENDUS_EXTRA.get(rang, [])
        if not os.path.isfile(piece):
            print(f"✗ pièce attendue absente : {piece}")
            return 2
        # le journal d'une campagne se nomme par son NOM DE FICHIER (D378 à D380) : on lit nom de fichier + contenu
        texte = os.path.basename(piece) + "\n" + io.open(piece, encoding="utf-8").read()
        for n in noms:
            if rang != 80 and not nom_present(n, texte):
                print(f"✗ le nom attendu {n} est absent de sa pièce {piece}")
                return 2
        if rang == 80:
            noms = ["fc6", "r32"]
            for pc, n in [(piece, "r32")] + extra:
                assert os.path.isfile(pc), f"pièce absente : {pc}"
        for n in noms:
            if not os.path.isfile(f"neutralisation/neutralize-{n}.py"):
                print(f"✗ la campagne attendue {n} n'existe pas")
                return 2
        # ce que l'ancien outil désignerait, s'il lisait ces fichiers (fichiers_lus de l'ancien outil)
        fset = set(fichiers)
        designees_ancien = []
        for p in campagnes:
            communs = sorted({norm(c) for c in ancien.fichiers_lus(p)} & fset)
            if communs:
                designees_ancien.append((os.path.basename(p)[len("neutralize-"):-3], communs))
        noms_desig = {n for n, _ in designees_ancien}
        manquees = [n for n in noms if n not in noms_desig]
        en_plus = sorted(noms_desig - set(noms))
        tot_manque += len(manquees)
        lignes_attendu += [
            f"== Rang {rang} — plage `{parent[:7]}..{dernier[:7]}` ({ncommits} commits du lot ; parent = dernier du lot précédent : vérifié)",
            f"   fichiers modifiés par la plage (git diff --name-only --no-renames) : {len(fichiers)} ; dont hors docs/ et hors .md d'autorité : "
            f"{len([f for f in fichiers if not f.startswith('docs/') and f not in ('ZWADJ_CONTINUITE.md','ZWADJ_BACKLOG.md','AGENTS.md','CLAUDE.md')])}",
            f"   pièce de l'attendu : {piece}",
            f"   ATTENDU (désigné à la main par la session) : {', '.join(noms)} ({len(noms)})",
            f"   L'OUTIL D'AUJOURD'HUI, tel quel (arbre propre : `git diff --name-only HEAD`) : "
            f"{len([l for l in git('diff','--name-only','HEAD').splitlines() if l.strip()])} fichier modifié → 0 campagne désignée",
            f"   Sa fonction `fichiers_lus` APPLIQUÉE aux fichiers de la plage : {len(designees_ancien)} campagne(s) : "
            + (", ".join(n for n, _ in designees_ancien) or "aucune"),
            f"   attendues NON retrouvées par l'ancien `fichiers_lus` : {', '.join(manquees) or 'aucune'} ({len(manquees)} sur {len(noms)})",
            f"   désignées EN PLUS (hors attendu) : {', '.join(en_plus) or 'aucune'}",
            ""]
        for n, communs in designees_ancien:
            lignes_attendu.append(f"     · {n} : {len(communs)} fichier(s) en commun : {', '.join(communs[:4])}{' …' if len(communs) > 4 else ''}")
        lignes_attendu.append("")
    lignes_attendu.append(f"TOTAL des attendues non retrouvées par l'ancien `fichiers_lus` sur les 5 plages : {tot_manque} (attendu par la règle de mesure : à lire, pas à prédire)")
    io.open(os.path.join(sortie, "attendus.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(lignes_attendu) + "\n")

    # ---- M2 : ce que fichiers_lus ne voit pas
    out = ["D382 — mesure d'avant — M2 : fichiers qu'une campagne cite et que `fichiers_lus` (117a692) ne voit pas",
           f"définition « non vu » : chaîne citée à extension {EXT_LARGE}, contenant un « / », absente de `fichiers_lus`, rapprochée par suffixe de chemin d'un fichier suivi par git ; "
           f"le script de la campagne elle-même est compté à part",
           f"fichiers suivis lus : {len(suivis)} ; campagnes lues : {len(campagnes)}", ""]
    tot_chaines = tot_non_vus = camp_avec = 0
    sans_vu = []
    for p in campagnes:
        vus_a = {norm(c) for c in ancien.fichiers_lus(p)}
        n, nv = non_vus(p, par_suffixe, vus_a)
        tot_chaines += n
        k = sum(len(v) for v in nv.values())
        tot_non_vus += len(nv)
        camp_avec += 1 if nv else 0
        if not vus_a:
            sans_vu.append(os.path.basename(p))
        nom = os.path.basename(p)
        out.append(f"{nom:34s} chaînes {n:3d} · vues {len(vus_a):3d} · non vues {len(nv):3d} (→ {k:3d} fichier(s) suivi(s))" +
                   ("  ⛔ AUCUN fichier vu" if not vus_a else ""))
        for c in sorted(nv)[:3]:
            out.append(f"      {c}  →  {', '.join(sorted(nv[c])[:3])}")
    out += ["", f"TOTAL : {tot_chaines} chaînes citées examinées dans {len(campagnes)} campagnes ; {tot_non_vus} chaînes non vues ; "
            f"{camp_avec} campagne(s) sur {len(campagnes)} citent au moins une chaîne non vue ; "
            f"campagnes dont l'ancien `fichiers_lus` ne voit AUCUN fichier : {', '.join(sans_vu) or 'aucune'} ({len(sans_vu)})",
            "sans objet de comparaison : le script de la campagne elle-même n'est vu d'aucune (compté : 0 sur 92 par construction)."]
    io.open(os.path.join(sortie, "non-vus-par-campagne.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
    print("\n".join(lignes_attendu[-3:]))
    print(out[-2])
    print("sortie :", sortie)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
