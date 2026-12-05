#!/usr/bin/env python3
"""D368 — REPORTE les ancres de `neutralisation/neutralize-r69.py` vers le helper extrait par le rang 70 (`lib/row-failures.tsx`, R-4) : les gardes sont les MÊMES, leur texte a changé de place. Chaque remplacement ASSERTE son
compte ; la fin de ligne est conservée. Précédent : D366 pour les ancres de la pose de `r67`. Usage, depuis la RACINE : python -I -X utf8 reporter-ancres-r69.py   — PIÈCE (D291)."""
import sys

sys.stdout.reconfigure(encoding="utf-8")
P = "neutralisation/neutralize-r69.py"
octets = open(P, "rb").read().decode("utf-8")
crlf = "\r\n" in octets
t = octets.replace("\r\n", "\n")
PAIRES = [
    ("note de tête", "POURQUOI IL EXISTE : CLAUDE.md,", "⚠ ANCRES REPORTÉES AU RANG 70 (D368, R-4) : le patron « échec près de la ligne » a été EXTRAIT dans `apps/pro/src/lib/row-failures.tsx` ; M-1 à M-8, X-1 et X-2 visent ses appels et son composant. Les gardes et les titres sont les mêmes.\n\nPOURQUOI IL EXISTE : CLAUDE.md,", 1),
    ("fichier du patron", 'DEMANDES = "apps/pro/src/venues/booking-requests-section.tsx"\n', 'DEMANDES = "apps/pro/src/venues/booking-requests-section.tsx"\nPATRON = "apps/pro/src/lib/row-failures.tsx"\n', 1),
    ("GARDER", 'GARDER = "else setFailures((all) => new Map(all).set(id, cause));"', 'GARDER = "else record(id, cause);"', 1),
    ("EFFACER_AU_GESTE", 'EFFACER_AU_GESTE = "setFailures((all) => withoutFailure(all, id));"', 'EFFACER_AU_GESTE = "forget(id);"', 1),
    ("OUBLIER_LES_PARTIES", 'OUBLIER_LES_PARTIES = "setFailures((all) => onlyShown(all, shown));"', 'OUBLIER_LES_PARTIES = "keepOnly(shown);"', 1),
    ("TRADUIT", 'TRADUIT = "{toMessage(failures.get(row.id))}"', 'TRADUIT = "message={toMessage(failures.get(row.id))}"', 1),
    ("M-2", 'OUBLIER_LES_PARTIES, "setFailures(new Map());", {"pro": "R-2', 'OUBLIER_LES_PARTIES, "keepOnly(new Set());", {"pro": "R-2', 1),
    ("M-3", 'EFFACER_AU_GESTE, "setFailures((all) => all);", {"pro": "R-7', 'EFFACER_AU_GESTE, "void id;", {"pro": "R-7', 1),
    ("M-4", 'EFFACER_AU_GESTE, "setFailures(new Map());", {"pro": "R-9', 'EFFACER_AU_GESTE, "keepOnly(new Set());", {"pro": "R-9', 1),
    ("M-5", 'OUBLIER_LES_PARTIES, "setFailures((all) => all);", {"pro": "R-11', 'OUBLIER_LES_PARTIES, "void shown;", {"pro": "R-11', 1),
    ("M-7", 'cible("M-7. ⛔ le message n\'est plus annoncé (plus de role=alert)", DEMANDES,', 'cible("M-7. ⛔ le message n\'est plus annoncé (plus de role=alert)", PATRON,', 1),
    ("M-8", 'TRADUIT, \'{i18n.getFixedT("fr")("booking.errors.blockedPeriod")}\',', 'TRADUIT, \'message={i18n.getFixedT("fr")("booking.errors.blockedPeriod")}\',', 1),
    ("X-1", 'OUBLIER_LES_PARTIES, "setFailures(new Map());", {"e2e-r69"', 'OUBLIER_LES_PARTIES, "keepOnly(new Set());", {"e2e-r69"', 1),
    ("X-2", 'EFFACER_AU_GESTE, "setFailures((all) => all);", {"e2e-r69"', 'EFFACER_AU_GESTE, "void id;", {"e2e-r69"', 1),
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
