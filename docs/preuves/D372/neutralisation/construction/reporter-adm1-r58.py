# D372 — REPORT, dans `neutralisation/neutralize-adm1.py` et `neutralisation/neutralize-r58.py`, de ce que le rang 74 a périmé (déclaré : extension 3 de la table d'ouverture). MÊME DÉFAUT ; le titre de
# test suit le test quand le lot l'a renommé. Vu par `neutralisation/verifier-mutations.py` (1 mutation NON POSÉE sur 72 pour adm1 : F-10 ; 1 sur 106 pour r58 : V-3) et par la confrontation des titres
# attendus aux tests (2 absents sur 18 pour adm1, 0 sur 3 pour r58) :
#   · adm1 F-10 : la ligne `ALREADY_ADMIN` délivre maintenant un code d'inscription (R-5) ; la mutation est la même (`if (false)` : un compte déjà ADMIN part vers l'`updateMany` conditionné à CLIENT) ;
#     le titre unitaire « un compte déjà ADMIN : ALREADY_ADMIN, aucune écriture » est devenu « … SANS facteur : ALREADY_ADMIN, le rôle n'est pas réécrit … » (le test, renommé par le lot) ;
#   · adm1 F-6 : le titre unitaire « UNE ligne de journal dans la MÊME transaction… » est devenu « la ligne de promotion dans la MÊME transaction… » (la promotion écrit maintenant AUSSI la ligne de l'émission) ;
#   · r58 V-3 : `PROD_REQUIRED_EXPLICIT` ne finit plus par le secret du PIN (R-1 ajoute la clé MFA après lui) ; la mutation est la même (le secret retiré de la liste, `PAYMENTS_ENABLED` en double).
# Usage, depuis la RACINE : python3 docs/preuves/D372/neutralisation/construction/reporter-adm1-r58.py
import io
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
if not os.path.isfile("pnpm-workspace.yaml"):
    sys.exit("✗ À LANCER DEPUIS LA RACINE DU MONOREPO.")

REPORTS = {
    "neutralisation/neutralize-adm1.py": [
        (
            '''      "    if (verdict.action === \\"ALREADY_ADMIN\\") return { outcome: \\"ALREADY_ADMIN\\", userId: compte.id };", "    if (false) return { outcome: \\"ALREADY_ADMIN\\", userId: compte.id };",
      {"premier-admin": "un compte déjà ADMIN : ALREADY_ADMIN, aucune écriture", "int-premier-admin": "un compte déjà ADMIN : ALREADY_ADMIN"})''',
            '''      "    if (verdict.action === \\"ALREADY_ADMIN\\") return { outcome: \\"ALREADY_ADMIN\\", userId: compte.id, enrollmentCode: await delivrerCodeDInscription(tx, compte.id, options) };", "    if (false) return { outcome: \\"ALREADY_ADMIN\\", userId: compte.id, enrollmentCode: await delivrerCodeDInscription(tx, compte.id, options) };",  # ⛔ rang 74 (D372) : ancre reportée, même défaut
      {"premier-admin": "un compte déjà ADMIN SANS facteur : ALREADY_ADMIN, le rôle n'est pas réécrit", "int-premier-admin": "un compte déjà ADMIN : ALREADY_ADMIN"})  # ⛔ rang 74 (D372) : le titre a changé avec le test''',
        ),
        (
            '''      {"premier-admin": "UNE ligne de journal dans la MÊME transaction, après l'écriture, sans e-mail", "int-premier-admin": "le rôle devient ADMIN ; une connexion NEUVE ouvre les routes ADMIN"})''',
            '''      {"premier-admin": "la ligne de promotion dans la MÊME transaction, après l'écriture, sans e-mail", "int-premier-admin": "le rôle devient ADMIN ; une connexion NEUVE ouvre les routes ADMIN"})  # ⛔ rang 74 (D372) : le titre a changé avec le test''',
        ),
    ],
    "neutralisation/neutralize-r58.py": [
        (
            """      r'''  "STAFF_PIN_HMAC_SECRET"
] as const;''', r'''  "PAYMENTS_ENABLED"
] as const;''', ["env"])""",
            """      r'''  "STAFF_PIN_HMAC_SECRET",''', r'''  "PAYMENTS_ENABLED",''', ["env"])  # ⛔ rang 74 (D372) : la liste ne finit plus par le secret (la clé MFA suit) ; ancre reportée, même défaut""",
        ),
    ],
}

for fichier, paires in REPORTS.items():
    brut = io.open(fichier, "rb").read()
    crlf, lf = brut.count(b"\r\n"), brut.count(b"\n")
    assert crlf == lf and crlf > 0, f"{fichier} : fins de ligne non uniformes CRLF ({crlf} / {lf})"
    texte = brut.decode("utf-8").replace("\r\n", "\n")
    for i, (avant, apres) in enumerate(paires, 1):
        n = texte.count(avant)
        assert n == 1, f"{fichier} report {i} : ancre ×{n} (attendu 1)"
        assert texte.count(apres) == 0, f"{fichier} report {i} : remplacement déjà présent"
        texte = texte.replace(avant, apres)
        assert texte.count(apres) == 1 and texte.count(avant) == 0, f"{fichier} report {i} : relecture"
        print(f"  ✓ {fichier} report {i} : ancre 1 → 0, remplacement 0 → 1")
    sortie = texte.replace("\n", "\r\n").encode("utf-8")
    io.open(fichier, "wb").write(sortie)
    relu = io.open(fichier, "rb").read()
    assert relu == sortie and relu.count(b"\r\n") == relu.count(b"\n"), f"{fichier} : relecture des octets"
    print(f"  ✓ {fichier} : {len(paires)} report(s) écrits, CRLF {relu.count(chr(13).encode() + chr(10).encode())} / LF {relu.count(b'\n')}")
