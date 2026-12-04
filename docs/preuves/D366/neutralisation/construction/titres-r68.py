# D366 — pose dans r68-cibles.py les titres RELEVÉS à la découverte ; chaque dictionnaire « ? » est remplacé, dans l'ordre des cibles, avec compte asserté.
import re, sys
S = sys.argv[1]
T = {
 "F-1": {"regle": "ses HEURES au jour de l'événement", "int-heure": "la nuit qui suit (lendemain 00:00 → 02:00)"},
 "F-2": {"regle": "à plusieurs réservations par jour : les bornes STOCKÉES", "int-heure": "la salle passée de « une » à « plusieurs » réservations par jour"},
 "F-3": {"regle": "une réservation SANS créneau garde ses bornes, dans les deux modes", "int-heure": "une réservation SANS créneau garde ses bornes : à l'acceptation"},
 "F-4": {"regle": "bord de mois et d'année"},
 "F-5": {"regle": "bord de mois et d'année", "int-heure": "la nuit qui suit (lendemain 00:00 → 02:00)"},
 "E-1": {"regle": "la nuit qui suit D (00:00 → 02:00 le lendemain) atteint le jour D", "int-heure": "fermer le lendemain de 00:00 à 02:00 est REFUSÉ"},
 "E-2": {"regle": "pour toute fenêtre jugée qui recouvre un blocage", "int-heure": "fermer le lendemain de 00:00 à 02:00 est REFUSÉ"},
 "A-1": {"regle": "l'acceptation et la pose APPELLENT", "int-heure": "le matin du jour (08:00 → 09:00)"},
 "A-2": {"int-heure": "la nuit qui suit (lendemain 00:00 → 02:00)"},
 "A-3": {"int-heure": "deux créneaux (le montage de la consigne)"},
 "A-4": {"int-heure": "le créneau DÉSACTIVÉ après la demande"},
 "P-1": {"regle": "l'acceptation et la pose APPELLENT", "int-heure": "fermer le matin de D (08:00 → 09:00) PASSE"},
 "P-2": {"int-heure": "fermer le lendemain de 00:00 à 02:00 est REFUSÉ"},
 "P-3": {"int-heure": "une réservation sur place de PLUSIEURS JOURS"},
 "P-4": {"int-heure": "fermer le matin de D (08:00 → 09:00) PASSE"},
 "P-5": {"int-heure": "le « Matin » de D+1 accepté ne gêne pas la nuit"},
 "X-1": {"e2e-r68": "⛔ E-1 — le lendemain fermé", "e2e-r68#2": "⛔ E-2 — le matin du jour fermé"},
 "X-2": {"e2e-r68": "⛔ E-1 — le lendemain fermé", "e2e-r68#2": "⛔ E-2 — le matin du jour fermé"},
}
p = S + "/drafts/r68-cibles.py"
t = open(p, encoding="utf-8").read()
blocs = re.split(r'(?m)^(?=cible\(")', t)
vus = []
for i, b in enumerate(blocs):
    m = re.match(r'cible\("([A-Z]-\d)\.', b)
    if not m: continue
    nom = m.group(1); vus.append(nom)
    d = re.findall(r'\{"[a-z0-9#-]+": "\?"(?:, "[a-z0-9#-]+": "\?")*\}', b)
    assert len(d) == 1, (nom, d)
    cles = re.findall(r'"([a-z0-9#-]+)": "\?"', d[0])
    assert cles == list(T[nom]), (nom, cles, list(T[nom]))
    neuf = "{" + ", ".join(f'"{k}": {v!r}' if '"' in v else f'"{k}": "{v}"' for k, v in T[nom].items()) + "}"
    blocs[i] = b.replace(d[0], neuf)
assert sorted(vus) == sorted(T), (vus,)
t = "".join(blocs)
reste = t.count('"?"')
t = t.replace('A_DECOUVRIR = "?"\n\n', "")
open(p, "w", encoding="utf-8", newline="").write(t)
print(f"{len(vus)} cibles titrées (attendu {len(T)}) · « ? » restants {t.count(chr(34)+'?'+chr(34))} (attendu 0) · avant nettoyage {reste}")
