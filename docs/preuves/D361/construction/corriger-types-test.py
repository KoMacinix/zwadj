#!/usr/bin/env python3
"""D361 — CORRECTION DÉCLARÉE d'un test APRÈS son rouge (règle des portes, § 1) : `apps/pro/src/staff/staff-team-section.test.tsx` passait au banc d'essai des utilisateurs de test (`PRO_USER`, de type `AuthenticatedProUser`)
là où il attend un `AuthUserDTO` complet — `tsc` refuse (TS2739, TS2345, quatre sites), vitest non (il ne type pas). La correction est un TRANSTYPAGE (`as never`, le patron de `staff-layer-context.test.tsx:49`) et un
paramètre rendu facultatif (le banc pose `PRO_USER` lui-même) : AUCUNE assertion, AUCUNE valeur ne change. Chaque site compte son ancre (attendu 1) ; empreintes avant / après imprimées.
Usage, depuis la RACINE : python3 corriger-types-test.py   — PIÈCE (D291)."""
import hashlib
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")
P = "apps/pro/src/staff/staff-team-section.test.tsx"
b = open(P, "rb").read()
print(f"avant : sha256 {hashlib.sha256(b).hexdigest()}")
s = b.decode("utf-8")
SITES = [
    ('function monte(staff: StaffServerDouble, user: Parameters<typeof renderStaffApp>[0]["user"] = PRO_USER) {',
     'function monte(staff: StaffServerDouble, user?: Parameters<typeof renderStaffApp>[0]["user"]) {'),
    ("    monte(staff, { ...PRO_USER, emailVerified: false });", "    monte(staff, { ...PRO_USER, emailVerified: false } as never);"),
    ("    monte(staff, sansChamp as typeof PRO_USER);", "    monte(staff, sansChamp as never);"),
    ('    renderStaffApp({ staff, user: { ...PRO_USER, emailVerified: false }, app: <AccountSettingsPage client={compte} />, route: "/compte" });',
     '    renderStaffApp({ staff, user: { ...PRO_USER, emailVerified: false } as never, app: <AccountSettingsPage client={compte} />, route: "/compte" });'),
]
for avant, apres in SITES:
    n = s.count(avant)
    print(f"  ancre {n} (attendu 1) : {avant[:90]}")
    if n != 1:
        raise SystemExit("✗ ARRÊT")
    s = s.replace(avant, apres)
for _, apres in SITES:
    print(f"  marqueur {s.count(apres)} (attendu 1) : {apres[:90]}")
open(P, "wb").write(s.encode("utf-8"))
print(f"après : sha256 {hashlib.sha256(s.encode('utf-8')).hexdigest()}")
