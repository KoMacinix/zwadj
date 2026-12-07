"""Assemble neutralisation/neutralize-r74.py : préambule, lecteur, calibration et boucle COPIÉS de neutralize-r72.py ; cibles, mesures et périmètre neufs (cibles.py, doc.txt, perim.txt)."""
import io
import re
import sys

S = sys.argv[1]
src = io.open("neutralisation/neutralize-r72.py", encoding="utf-8", newline="").read()
nl = "\r\n" if "\r\n" in src else "\n"
src = src.replace("\r\n", "\n")
cibles = io.open(S + "/cibles.py", encoding="utf-8").read()
ancien = '{"int-reset": T("R-1:int-reset")}, "insertion")'
assert cibles.count(ancien) == 1
cibles = cibles.replace(ancien, '{"int-reset": T("R-1:int-reset")})')
doc = io.open(S + "/doc.txt", encoding="utf-8").read().rstrip("\n")
perim = io.open(S + "/perim.txt", encoding="utf-8").read()

i_vit = src.index("def _vitest(paquet")
i_est = src.index("def _est_int(c: dict)")
pre, post = src[:i_vit], src[i_est:]
d0 = pre.index('"""')
d1 = pre.index('"""', d0 + 3) + 3
pre = pre[:d0] + doc + pre[d1:]
for a, b in ((".neutralisation-r72", ".neutralisation-r74"), ('"r72")', '"r74")'), ("R72_", "R74_")):
    assert a in pre, a
    pre = pre.replace(a, b)

a = post.index("# ── LE CONTRÔLE DE PÉRIMÈTRE")
b = post.index("def _ecrire_manifeste")
post = post[:a] + perim + post[b:]
post = post.replace("R72_", "R74_").replace("rang 72", "rang 74")
n_avant = len(re.findall(r'print\("contrôle de périmètre \(.*?\) :"\)', post))
assert n_avant == 1, n_avant
post = re.sub(r'print\("contrôle de périmètre \(.*?\) :"\)',
              lambda _m: 'print("contrôle de périmètre (aucune route, aucun contrôleur ni module, aucune ligne d\'`apps/client`, `apps/pro`, `packages/` ; dans `apps/api/src`, la MFA et les fichiers déclarés seuls ; plage close du rang 74) :")',
              post)
out = pre + cibles + "\n\n" + post
restes = [l for l in out.splitlines() if re.search(r"[rR]72|D370", l)]
print("lignes qui nomment encore r72/D370 :", len(restes))
for l in restes:
    print("   ", l[:160])
io.open("neutralisation/neutralize-r74.py", "w", encoding="utf-8", newline="").write(out.replace("\n", nl))
print("écrit :", out.count('\ncible("'), "cibles ; fins de ligne", "CRLF" if nl == "\r\n" else "LF")
