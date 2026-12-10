# -*- coding: utf-8 -*-
"""D380 - R-5, seconde moitie : retirer la synchronisation ajoutee, le temps d'une serie, puis RESTAURER par empreinte.
Usage : python mutation-synchronisation.py appliquer [a|b]   |   python mutation-synchronisation.py restaurer
VARIANTE a (defaut) : l'appel `await pageStabilisee();` est retire (l'aide reste asynchrone, sans rien attendre).
VARIANTE b : seule l'attente « le texte de chargement a disparu » est retiree de `pageStabilisee` (le titre reste attendu) : elle isole l'attente de la fin de `DeletionSection`.
POURQUOI : une garde qui ne mord pas n'est pas une garde. Sans la synchronisation, la serie P d'avant (4 rouges sur 100)
doit reapparaitre, lue en erreur de la garde console avec le nom du composant.
FORME DE LA PREUVE (D286) : ancre 1 -> 0 ET marqueur absent apres ; l'octet d'origine est sauvegarde hors du depot, restaure
par empreinte (D318 : mesure, pas changement ; aucun fichier de production touche).
CALIBRATION : `appliquer` echoue si l'ancre n'est pas exactement 1 fois ; `restaurer` echoue si l'empreinte revenue differe.
"""
import hashlib, os, sys
sys.stdout.reconfigure(encoding="utf-8")
F = "apps/pro/src/account/account-settings-page.test.tsx"
SAUVE = os.environ.get("D380_SAUVEGARDE", "")  # chemin hors depot
ANCRE = "  await pageStabilisee();\r\n  return { auth, ...rendu };\r\n"
APRES = "  return { auth, ...rendu };\r\n"
ANCRE_B = "  await waitFor(() => expect(screen.queryByText(messages.fr.common.loading)).toBeNull());\r\n"
VAR = sys.argv[2] if len(sys.argv) > 2 else "a"
brut = open(F, "rb").read().decode("utf-8")
if sys.argv[1] == "appliquer":
    assert SAUVE, "D380_SAUVEGARDE manquant"
    a, apres = (ANCRE, APRES) if VAR == "a" else (ANCRE_B, "")
    assert brut.count(a) == 1, f"ANCRE : {brut.count(a)} occurrence(s) (attendu 1)"
    open(SAUVE, "wb").write(brut.encode("utf-8"))
    nouveau = brut.replace(a, apres)
    assert nouveau.count(a) == 0
    open(F, "wb").write(nouveau.encode("utf-8"))
    print("mutation posee : ancre 1 -> 0 ; empreinte d'origine", hashlib.sha256(brut.encode("utf-8")).hexdigest()[:16])
else:
    orig = open(SAUVE, "rb").read()
    open(F, "wb").write(orig)
    h = hashlib.sha256(open(F, "rb").read()).hexdigest()
    assert h == hashlib.sha256(orig).hexdigest(), "RESTAURATION NON PROUVEE"
    print("restauration prouvee", h[:16])
