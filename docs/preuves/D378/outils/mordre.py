# -*- coding: utf-8 -*-
"""D378 - la correction MORD-ELLE ? Un TEMOIN DETERMINISTE, trouve par balayage, remplace l'intermittence.
Principe : le double de serveur du test resout apres N tours de microtaches (`for (i<N) await null`) au lieu d'un seul.
Pour certains N, la mise a jour d'un chargement tombe ENTRE la derniere ligne du test et la suite du test : c'est exactement la
course de D377, rendue deterministe. Pour chaque N de 0 a 12 et chaque VARIANTE du fichier, on joue le fichier et on lit :
  O  fichier D'ORIGINE (ae8db98)                  -> attendu : au moins un N en echec, par AssertionError « avertissement(s) de console »
  C  fichier CORRIGE (attente des trois textes)    -> attendu : AUCUN N en echec
  D  corrige, attente SANS le texte de la suppression -> mesure rapportee telle quelle (dit si l'attente doit couvrir les TROIS)
Chaque mutation compte ses occurrences AVANT, relit son marqueur APRES, restaure, et prouve la restauration par empreinte (D286).
Usage : python mordre.py <original.tsx> (le fichier corrige est celui de l'arbre)
"""
import hashlib, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")
F = "apps/client/src/components/account/account-settings-view.test.tsx"
ANSI = re.compile(r"\x1b\[[0-9;]*m")
corrige = open(F, "rb").read(); H0 = hashlib.sha256(corrige).hexdigest()
original = open(sys.argv[1], "rb").read()
def un(t, avant, apres):
    assert t.count(avant) == 1, f"ancre {avant[:60]!r} : {t.count(avant)} occurrence(s)"
    r = t.replace(avant, apres); assert r.count(avant) == 0 and r.count(apres) >= 1; return r
def lent(t, n):
    b = lambda v: f"async () => {{ for (let i = 0; i < {n}; i++) await null; return {v}; }}"
    t = un(t, "authedRequest: vi.fn().mockResolvedValue(user),", f"authedRequest: vi.fn().mockImplementation({b('user')}),")
    return un(t, "getDeletionRequest: vi.fn().mockResolvedValue(null),", f"getDeletionRequest: vi.fn().mockImplementation({b('null')}),")
def jouer(contenu):
    open(F, "wb").write(contenu.encode("utf-8"))
    p = subprocess.run([shutil.which("pnpm"), "--filter", "@zwadj/client", "exec", "vitest", "run", "src/components/account/account-settings-view.test.tsx"],
                       capture_output=True, text=True, encoding="utf-8")
    return p.returncode, ANSI.sub("", p.stdout + p.stderr)
variantes = {"O": original.decode("utf-8"), "C": corrige.decode("utf-8")}
variantes["D"] = un(variantes["C"], "  messages.fr.common.loading\r\n", "  messages.fr.account.ui.bookings.loading\r\n")
echecs = {k: [] for k in variantes}; lectures = {k: [] for k in variantes}
try:
    for k, base in variantes.items():
        for n in range(0, 13):
            code, s = jouer(lent(base, n))
            act = len(re.findall(r"^An update to", s, re.M))
            m = re.search(r"FAIL .*\n(\w*Error): ([^\n]{0,70})", s)
            if code != 0:
                echecs[k].append(n); lectures[k].append(f"N={n} : {m.group(1) + ': ' + m.group(2) if m else 'AUCUNE ERREUR LUE'} · {act} avertissement(s)")
                open(f"docs/preuves/D378/neutralisation/{k}-N{n}.txt", "w", encoding="utf-8").write(s)
            print(k, n, code, act, flush=True)
finally:
    open(F, "wb").write(corrige)
assert hashlib.sha256(open(F, "rb").read()).hexdigest() == H0, "RESTAURATION NON PROUVEE"
print("restauration prouvee : empreinte identique", H0[:12])
for k in variantes: print(k, "echecs a N =", echecs[k], "|", "; ".join(lectures[k]) or "aucun")
ok = bool(echecs["O"]) and all("AssertionError: " in x and "avertissement(s) de console" in x for x in lectures["O"]) and not echecs["C"]
print("VERDICT :", "la correction mord (O rouge par AssertionError, C vert pour tous les N)" if ok else "NON CONFORME - lire les sorties")
sys.exit(0 if ok else 1)
