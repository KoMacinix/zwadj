# -*- coding: utf-8 -*-
"""D378 - R-3 : un avertissement `act` PROVOQUE dans CE fichier fait rougir la garde console (fichier corrige, attente presente).
Le double d'authedRequest attend une « porte » ; dans le test « un premier chiffre refuse », apres la derniere assertion, on
ouvre la porte puis on laisse passer 30 tours de microtaches HORS de l'attente de RTL : les deux sections (reservations,
rendez-vous) mettent a jour leur etat pendant que l'environnement `act` est actif -> « not wrapped in act ».
  G0  temoin : le double passe par la meme « porte » mais ne la retient JAMAIS (rien ne tombe apres le test)        -> attendu : code 0, 0 avertissement
  G1  la porte est ouverte                               -> attendu : code != 0, AssertionError « avertissement(s) de console », avertissements nommant BookingsSection et VisitBookingsSection
Occurrences comptees AVANT, marqueur relu APRES, restauration prouvee par empreinte (D286)."""
import hashlib, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")
F = "apps/client/src/components/account/account-settings-view.test.tsx"
ANSI = re.compile(r"\x1b\[[0-9;]*m")
src = open(F, "rb").read(); H0 = hashlib.sha256(src).hexdigest(); t = src.decode()
def un(t, a, b):
    assert t.count(a) == 1, f"{a[:60]!r}: {t.count(a)}"; r = t.replace(a, b); assert r.count(b) >= 1 and r.count(a) == (1 if a in b else 0); return r
t = un(t, "authedRequest: vi.fn().mockResolvedValue(user),", "authedRequest: vi.fn().mockImplementation(() => (globalThis as any).__porte),")
t = un(t, "  const auth = makeAuth(user);\r\n", "  const auth = makeAuth(user);\r\n  (globalThis as any).__porte = (globalThis as any).__tenir ? new Promise((r) => { (globalThis as any).__liberer = () => r(user); }) : Promise.resolve(user);\r\n")
debut = "  it(\"⚠ un premier chiffre refusé reste SEUL avec son message — un fixe ne se tape pas\", async () => {\r\n"
t_temoin = t
t = un(t, debut, debut + "    (globalThis as any).__tenir = true;\r\n")
fin = "    expect(screen.getByRole(\"alert\")).toHaveTextContent(FR_PHONE.leadingDigit[DEFAULT_PHONE_COUNTRY]);\r\n"
def variante(ouvrir):
    if not ouvrir: return t_temoin  # G0 : la porte n'est jamais retenue, le double resout aussitot, rien n'est mis a jour apres le test
    ajout = fin + ("    (globalThis as any).__tenir = false;\r\n    (globalThis as any).__liberer();\r\n    for (let i = 0; i < 30; i++) await Promise.resolve();\r\n" if ouvrir else "    (globalThis as any).__tenir = false;\r\n    (globalThis as any).__liberer();\r\n")
    return un(t, fin, ajout)
def jouer(c):
    open(F, "wb").write(c.encode())
    p = subprocess.run([shutil.which("pnpm"), "--filter", "@zwadj/client", "exec", "vitest", "run", "src/components/account/account-settings-view.test.tsx"], capture_output=True, text=True, encoding="utf-8")
    return p.returncode, ANSI.sub("", p.stdout + p.stderr)
try:
    r0 = jouer(variante(False)); r1 = jouer(variante(True))
finally:
    open(F, "wb").write(src)
assert hashlib.sha256(open(F, "rb").read()).hexdigest() == H0, "RESTAURATION NON PROUVEE"
print("restauration prouvee", H0[:12])
for nom, (code, s) in (("G0", r0), ("G1", r1)):
    open(f"docs/preuves/D378/neutralisation/{nom}.txt", "w", encoding="utf-8").write(s)
    comp = sorted(set(re.findall(r"^An update to (\w+)", s, re.M)))
    err = re.search(r"FAIL .*\n(\w*Error): ([^\n]{0,70})", s)
    print(nom, "code", code, "· composants", comp, "·", (err.group(1) + ": " + err.group(2)) if err else "aucune erreur")
ok = r0[0] == 0 and r1[0] != 0 and "AssertionError: " in r1[1] and "avertissement(s) de console" in r1[1] and {"BookingsSection", "VisitBookingsSection"} <= set(re.findall(r"^An update to (\w+)", r1[1], re.M))
print("VERDICT :", "la garde console mord sur ce fichier" if ok else "NON CONFORME"); sys.exit(0 if ok else 1)
