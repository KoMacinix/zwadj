import importlib.util
import io
import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
spec = importlib.util.spec_from_file_location("h", "neutralisation/neutralize-r61.py")
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
mauvais = 0
for c in h.CIBLES:
    src = io.open(c["fichier"], encoding="utf-8", newline="").read()
    avant, apres = h._adapter(c["avant"], src), h._adapter(c["apres"], src)
    a0, m0 = src.count(avant), src.count(apres)
    if a0 != 1:
        print(f"✗ {c['libelle'][:6]} ancre ×{a0}")
        mauvais += 1
        continue
    mute = src.replace(avant, apres)
    a1, m1 = mute.count(avant), mute.count(apres)
    ancre_attendue = 1 if c["genre"] == "insertion" else 0
    if (a1, m1) != (ancre_attendue, m0 + 1):
        print(f"✗ {c['libelle'][:6]} MUTATION NON POSÉE : ancre {a0}→{a1}, marqueur {m0}→{m1} (attendu 1→{ancre_attendue} et {m0}→{m0 + 1}, genre {c['genre']})")
        mauvais += 1
print(f"{len(h.CIBLES)} cibles examinées · {mauvais} non conforme(s)")
