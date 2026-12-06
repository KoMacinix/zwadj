# D369 — PIÈCE (procédure archivée, jamais promue en instrument, D291) : le relevé des VALEURS DE PIN dans les pièces, pour le tri de l'audit « b ».
# Pourquoi : la règle des portes du lot (`docs/preuves/D369/regle-portes.md`, ligne « Audit « a » … ») exige qu'aucun PIN ni mot de passe temporaire
# ne soit dans une pièce, « mesuré, pas supposé » ; l'audit de secrets n'a AUCUN motif pour un PIN (quatre chiffres) et l'outil des temporaires
# (`chercher-temporaires.py`) cherche douze caractères. Un PIN ne se reconnaît pas à sa seule forme : ce relevé cherche les FORMES QUI L'IMPRIMENT.
#   F1 une clé « pin » suivie de quatre chiffres (« "pin":"…" », « pin: '…' ») ;
#   F2 une assertion vitest qui imprime quatre chiffres entre guillemets (« expected '…' », « to be '…' », « received '…' ») ;
#   F3 une saisie Playwright de quatre chiffres (« fill("…") », « type("…") », « pressSequentially("…") ») ;
#   F4 le mot « PIN » suivi, à moins de 40 caractères, de quatre chiffres entre guillemets ;
#   F5 un « Expected: » / « Received: » sur quatre chiffres SEULS (une date ISO n'en est pas un) ; F6 le texte de l'écran du secret suivi de quatre chiffres.
#   SERVEUR — la forme des PIN TIRÉS PAR L'API DE TEST : « [int-…] … expected '<4 chiffres>' to be null » (mesure `[int-emission]` de `neutralize-r58.py`).
# Écarté par construction, et dit : une durée (« 1989ms »), un port, une année, un en-tête HTTP, un morceau d'identifiant ou de haché ne sont pas
# entre guillemets SEULS (F2, F4) ni derrière une clé « pin » (F1). Une occurrence trouvée par deux formes n'est comptée qu'UNE fois.
# Chaque valeur trouvée est confrontée aux SOURCES PUBLIQUES du dépôt, lues ici et jamais recopiées : les constantes nommées (« NOM = "…" ») des doubles
# et des tests d'intégration du PIN, les littéraux de quatre chiffres des tests unitaires du PIN et des harnais. Une valeur absente de ces sources
# reste « valeur #N » et se lit à son contexte. Il n'imprime AUCUN chiffre. Ses propres valeurs d'essai sont ASSEMBLÉES à l'exécution : l'outil ne
# porte aucun littéral de quatre chiffres et ne se trouve pas lui-même. Calibré à deux bras par forme, en mémoire, avant toute lecture.
# ⚠ Premier jeu (non versé, outil de session) : il se trouvait lui-même (ses valeurs d'essai écrites en clair) et F5 prenait l'année d'une date ISO
# pour quatre chiffres ; corrigé avant la sortie versée, rejoué en entier (D298).
# Usage (depuis la racine) : python -I -X utf8 docs/preuves/D369/outils/pin-dans-pieces.py
import collections
import glob
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

V = "48" + "21"
W = "00" + "02"
Q = r"""['"]"""
FORMES = {
    "F1": re.compile(r"""(?i)\b(?:new)?pin(?:code)?["']?\s*[:=]\s*["']?([0-9]{4})(?![0-9])"""),
    "F2": re.compile(r"""(?:expected|to be|to equal|toBe\(|toEqual\(|received)\s*""" + Q + r"""([0-9]{4})""" + Q),
    "F3": re.compile(r"""(?:fill|type|pressSequentially)\(\s*""" + Q + r"""([0-9]{4})""" + Q),
    "F4": re.compile(r"""(?i)\bPIN\b[^\n]{0,40}?""" + Q + r"""([0-9]{4})""" + Q),
    "F5": re.compile(r"""(?i)\b(?:expected|received)(?: string| value| pattern)?:\s*(?:"([0-9]{4})"|'([0-9]{4})'|([0-9]{4})(?=\s|$))"""),
    "F6": re.compile(r"""staff-secret-value[^\n]{0,80}?(?<![0-9])([0-9]{4})(?![0-9])"""),
}
SERVEUR = re.compile(r"""\[int-[a-z-]+\][^\n]*?expected '([0-9]{4})' to be null""")
CAL = {
    "F1": ('{"pin":"' + V + '"}', "pinRotationEntry(1234)"),
    "F2": ("expected '" + V + "' to be null", "durée 1989ms"),
    "F3": ('locator.fill("' + V + '")', "fill(champ)"),
    "F4": ("le PIN « x » vaut '" + V + "'", "le PIN est montré en 1989ms"),
    "F5": ('Expected string: "' + V + '"', 'Expected: "2026-12-05T21:38:02.284Z"'),
    "F6": ('<span class="staff-secret-value">' + V + "</span>", '<span class="staff-secret-value"></span> 12ms'),
}


def valeur(m: re.Match) -> str:
    return next(g for g in m.groups() if g)


for k, (pos, neg) in CAL.items():
    assert [valeur(m) for m in FORMES[k].finditer(pos)] == [V], f"calibration positive {k}"
    assert not FORMES[k].search(neg), f"calibration négative {k}"
assert SERVEUR.search("   [int-emission] code 1 · AssertionError: expected '" + V + "' to be null")
assert not SERVEUR.search("   [pin] code 1 · AssertionError: expected '" + V + "' to be '" + W + "'")
print("calibration : 6 formes × (positif 1, négatif 0 — dont une date ISO pour F5) · forme SERVEUR (positif 1, négatif 0) · ✓")

sources: dict[str, set] = collections.defaultdict(set)
for f in ("apps/pro/src/test-support/staff-doubles.ts", "apps/api/test/int/staff-pin.int-spec.ts"):
    for m in re.finditer(r"""\b([A-Z_]*PIN[A-Z_]*)\s*=\s*["']([0-9]{4})["']""", open(f, encoding="utf-8").read()):
        sources[m.group(2)].add(f"constante {m.group(1)} ({f})")
litt = ["apps/api/src/staff/staff-pin.spec.ts", "apps/pro/src/staff/staff-pin-screen.test.tsx", "apps/pro/src/staff/staff-pin-input.test.ts"]
litt += sorted(glob.glob("neutralisation/neutralize-*.py"))
for f in litt:
    t = open(f, encoding="utf-8").read()
    for m in re.finditer(r"""(?<![0-9A-Za-z])["']([0-9]{4})["'](?![0-9A-Za-z])|\(([0-9]{4})\)""", t):
        v = m.group(1) or m.group(2)
        sources[v].add(f"littéral de {f.replace(chr(92), '/')}")
print(f"sources publiques lues : {len(litt) + 2} fichiers · valeurs de quatre chiffres qu'elles portent : {len(sources)}")


def pieces(racine: str):
    for r, _, ns in os.walk(racine):
        for n in sorted(ns):
            if "audit-secrets-" in n:
                continue
            p = os.path.join(r, n).replace("\\", "/")
            try:
                yield p, open(p, encoding="utf-8", errors="replace").read()
            except OSError:
                continue


TAG = re.compile(r"^\s*\[([a-z0-9-]+)\]")
numeros: dict[str, int] = {}
occ: dict[tuple, set] = {}
vals: dict[tuple, str] = {}
serveur = []
nd369 = 0
for p, t in pieces("docs/preuves/D369"):
    nd369 += 1
    for k, l in enumerate(t.splitlines()):
        for m in SERVEUR.finditer(l):
            serveur.append((p, k + 1, l.lstrip().startswith("assert ") and p.endswith(".py")))
        for nom, rx in FORMES.items():
            for m in rx.finditer(l):
                g = next(i for i in range(1, (m.lastindex or 1) + 1) if m.group(i))
                cle = (p, k + 1, m.start(g))
                occ.setdefault(cle, set()).add(nom)
                vals[cle] = m.group(g)
print()
hors_cal = [s for s in serveur if not s[2]]
print(f"== D369 : {nd369} pièces parcourues (sorties d'audit exclues)")
print(f"== forme SERVEUR : {len(serveur)} occurrence(s) · hors des lignes « assert » de calibration d'un outil : {len(hors_cal)} (attendu 0 après le masquage)")
for p, ligne, cal in serveur:
    print(f"   {p.replace('docs/preuves/D369/', '')}:{ligne} · {'calibration d’un outil (ligne assert)' if cal else 'JOURNAL — un PIN de serveur'}")
print(f"== formes F1 à F6, une occurrence par position : {len(occ)}")
sans_source = 0
for cle in sorted(occ):
    p, ligne, _ = cle
    v = vals[cle]
    texte = open(p, encoding="utf-8", errors="replace").read().splitlines()[ligne - 1]
    tg = TAG.match(texte)
    src = sorted(sources.get(v, ()))
    if not src:
        sans_source += 1
        n = numeros.setdefault(v, len(numeros) + 1)
    print(f"   {p.replace('docs/preuves/D369/', '')}:{ligne} · formes {sorted(occ[cle])} · mesure {('[' + tg.group(1) + ']') if tg else '(aucune)'} · "
          + (("= " + " ; ".join(src[:2]) + (f" (+{len(src) - 2})" if len(src) > 2 else "")) if src else f"valeur #{numeros[v]} — SANS SOURCE PUBLIQUE, à lire au contexte"))
print(f"== occurrences sans source publique : {sans_source}")

print()
autres = collections.Counter()
nautres = 0
for p, t in pieces("docs/preuves"):
    if p.startswith("docs/preuves/D369/"):
        continue
    nautres += 1
    c = len(SERVEUR.findall(t))
    if c:
        autres[p] = c
lots = sorted({p.split("/")[2] for p in autres})
print(f"== PRÉCÉDENT : pièces des autres lots parcourues : {nautres} · porteuses de la forme SERVEUR : {len(autres)} · occurrences : {sum(autres.values())} · lots : {lots}")
for p, c in sorted(autres.items()):
    print(f"   {c:3d}  {p}")
