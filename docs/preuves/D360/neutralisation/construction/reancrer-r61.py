"""D360 — révise les TROIS ancres de `neutralisation/neutralize-r61.py` que le lot b a périmées (P-1, P-2, G-6), sans changer ce qu'elles neutralisent. Chaque remplacement ASSERTE son compte, AVANT et APRÈS.
P-1 : une réponse mal formée de K-17 devient « couche éteinte » — la ligne porte maintenant `if (!quiet)` (S-322) ; la mutation garde le même effet sur une lecture non silencieuse.
P-2 : une panne de K-17 devient « couche éteinte » — même révision, dans le `catch`.
G-6 : l'époque n'est plus la clé du conteneur — le conteneur porte maintenant `ref={conteneur}` (le focus rendu, ME-17)."""
import sys

sys.stdout.reconfigure(encoding="utf-8")
p = "neutralisation/neutralize-r61.py"
brut = open(p, encoding="utf-8", newline="").read()
crlf = "\r\n" in brut
s = brut.replace("\r\n", "\n")
REVISIONS = [
    (r"""      'if (!isSessionState(dto)) {\n        dispatch({ type: "read-failed" });', 'if (!isSessionState(dto)) {\n        dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });',""",
     r"""      '        if (!quiet) dispatch({ type: "read-failed" });\n        return;', '        if (!quiet) dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });\n        return;',"""),
    (r"""      '      if (!clock.isCurrent(ticket)) return;\n      dispatch({ type: "read-failed" });\n    } finally {', '      if (!clock.isCurrent(ticket)) return;\n      dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });\n    } finally {',""",
     r"""      '      if (!clock.isCurrent(ticket)) return;\n      if (!quiet) dispatch({ type: "read-failed" });\n    } finally {', '      if (!clock.isCurrent(ticket)) return;\n      if (!quiet) dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });\n    } finally {',"""),
    ("""      '<div key={epoch} className="staff-app"', '<div className="staff-app"',""",
     """      '<div key={epoch} ref={conteneur} className="staff-app"', '<div ref={conteneur} className="staff-app"',"""),
]
for avant, apres in REVISIONS:
    n = s.count(avant)
    assert n == 1, f"{n} occurrence(s) de : {avant[:70]}"
    s = s.replace(avant, apres)
    assert s.count(apres) == 1 and s.count(avant) == 0
    print(f"✓ révisée : {avant.strip()[:60]}…")
open(p, "w", encoding="utf-8", newline="").write(s.replace("\n", "\r\n") if crlf else s)
print(f"{len(REVISIONS)} ancres révisées (attendu 3)")
