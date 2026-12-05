#!/usr/bin/env python3
"""D368 — REPORTE l'ancre de la cible S-15 de `neutralisation/neutralize-r63.py` : le rang 70 tient la carte du Manager au rôle du dernier membre identifié (`accessRole`, LA-5) au lieu de la phase « active » ; le défaut visé est le
MÊME (« un EMPLOYÉ voit la carte du responsable »), le titre attendu aussi. Remplacement ASSERTÉ, fin de ligne conservée. Usage, depuis la RACINE : python -I -X utf8 reporter-ancre-r63.py   — PIÈCE (D291)."""
import sys

sys.stdout.reconfigure(encoding="utf-8")
P = "neutralisation/neutralize-r63.py"
t = open(P, "rb").read().decode("utf-8")
crlf = "\r\n" in t
t = t.replace("\r\n", "\n")
PAIRES = [
    ("ancre de S-15", "'if (layer.phase === \"active\" && layer.member?.role === \"MANAGER\") return', 'if (layer.phase === \"active\" && layer.member !== null) return'",
     "'if (layer.accessRole === \"MANAGER\") return', 'if (layer.accessRole !== null) return'", 1),
    ("note", "  · la PAGE Compte (`account-settings-page.tsx`) : l'ancre de la section e-mail (P-*) ;", "  · la PAGE Compte (`account-settings-page.tsx`) : l'ancre de la section e-mail (P-*) ;\n  ⚠ ANCRE DE S-15 REPORTÉE AU RANG 70 (D368) : la carte du Manager se tient à `accessRole` (elle reste montée sous un verrou) ; même défaut visé, même titre ;", 1),
]
for nom, avant, apres, attendu in PAIRES:
    n = t.count(avant)
    print(f"  {nom} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : {nom}")
    t = t.replace(avant, apres)
if crlf:
    t = t.replace("\n", "\r\n")
open(P, "wb").write(t.encode("utf-8"))
b = open(P, "rb").read()
print(f"{P} : {b.count(b'\r\n')} CRLF, {b.count(b'\n') - b.count(b'\r\n')} LF nus")
