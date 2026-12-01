"""D362 — corrige cinq cibles de `r64-cibles.py` que la découverte et le contrôle de pose ont refusées (V-4 : rouge lu en erreur de requête ; R-1, F-18, S-1, S-2 : remplacement sous-chaîne de l'ancre, D325).
Chaque substitution compte son ancre (attendu 1). Usage : python corriger-cibles.py <r64-cibles.py>  — PIÈCE (D291)."""
import sys

sys.stdout.reconfigure(encoding="utf-8")
f = sys.argv[1]
t = open(f, "rb").read().decode("utf-8")


def sub(a: str, b: str, libelle: str) -> None:
    global t
    n = t.count(a)
    print(f"{libelle} : ancre {n} (attendu 1)")
    if n != 1:
        raise SystemExit("✗ ARRÊT : rien n'est écrit")
    t = t.replace(a, b)


# V-4 : la page montée SOUS le refus, à la place de l'en-tête qu'elle porte elle-même (deux en-têtes rendaient le rouge illisible : « Found multiple elements »).
sub(r"""cible("V-4. ⛔ S-341 — le refus s'affiche ET la page est montée dessous", VUE,""",
    r"""cible("V-4. ⛔ S-341 — la page fermée est montée avec le refus (à la place de l'en-tête, qu'elle porte elle-même)", VUE,""", "V-4 libellé")
sub(r"""      '<h1>{t("staff.ui.denied.title")}</h1>', '<h1>{t("staff.ui.denied.title")}</h1>\n          {children}',
      {"ecrans": A_DECOUVRIR}, "insertion")""",
    r"""      "<ProHeader />", "{children}",
      {"ecrans": A_DECOUVRIR})""", "V-4 mutation")
# R-1 : le remplacement n'est plus une sous-chaîne de l'ancre.
sub(r"""</StaffScreen>', "<AccountSettingsPage />",""", r"""</StaffScreen>', '<AccountSettingsPage key="sans-garde" />',""", "R-1")
sub(r"""'state.kind === "refused" ? t("staff.ui.denied.short") : t("venue.ui.aside.countError")', 't("venue.ui.aside.countError")',""",
    r"""'state.kind === "refused" ? t("staff.ui.denied.short") : t("venue.ui.aside.countError")', 'state.kind === "refused" ? t("venue.ui.aside.countError") : t("venue.ui.aside.countError")',""", "F-18")
sub(r"""'{ to: REQUESTS_PATH, access: "nav.requests",', "{ to: REQUESTS_PATH,",""", r"""'{ to: REQUESTS_PATH, access: "nav.requests",', "{ to: REQUESTS_PATH, /* acces retire */",""", "S-1")
sub(r"""'{ to: CALENDAR_PATH, access: "nav.calendar",', "{ to: CALENDAR_PATH,",""", r"""'{ to: CALENDAR_PATH, access: "nav.calendar",', "{ to: CALENDAR_PATH, /* acces retire */",""", "S-2")
open(f, "wb").write(t.encode("utf-8"))
print("écrit")
