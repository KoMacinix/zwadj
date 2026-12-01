import importlib.util, io, sys
sys.stdout.reconfigure(encoding="utf-8")
spec = importlib.util.spec_from_file_location("h", "neutralisation/neutralize-r64.py")
h = importlib.util.module_from_spec(spec); spec.loader.exec_module(h)
mauvais = 0
for c in h.CIBLES:
    s = io.open(c["fichier"], encoding="utf-8", newline="").read()
    a, b = h._adapter(c["avant"], s), h._adapter(c["apres"], s)
    n, m = s.count(a), s.count(b)
    mu = s.replace(a, b)
    att = 1 if c["genre"] == "insertion" else 0
    ok = n == 1 and (mu.count(a), mu.count(b)) == (att, m + 1)
    if not ok:
        mauvais += 1
        print("✗", c["libelle"][:70], "ancre", n, "→", mu.count(a), "marqueur", m, "→", mu.count(b))
print(f"parcouru {len(h.CIBLES)} cibles · non conformes à la règle du harnais : {mauvais} (attendu 0)")
