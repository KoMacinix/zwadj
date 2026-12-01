"""D362 — met à jour les TROIS ancres de harnais existants que le code du rang 64 a périmées (relevé : `verifier-mutations.py --tout`, 1630 posées, 3 non posées). Chaque substitution dans le harnais COMPTE ses
occurrences AVANT (attendu exact), pose un commentaire daté au-dessus de la cible, et relit son marqueur APRÈS. Aucune autre ligne ne change. Usage, depuis la RACINE : python3 -I -X utf8 maj-ancres.py
PIÈCE (D291)."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

NOTE = "# (rang 64, D362, 30/11/2026) ancre réécrite : {} — la mutation et le titre attendu sont ceux d'avant.\r\n"
CHANGEMENTS = [
    (
        "neutralisation/neutralize-adm2.py",
        'cible("R-3. ',
        "la lecture du refus de publication distingue un refus de capacité (R-4) avant la panne",
        [
            ("""'if (!cancelled) setState({ kind: "error" });', 'if (!cancelled) setState({ kind: "idle" });',""",
             """'if (!cancelled) setState(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "error" });', 'if (!cancelled) setState(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "idle" });',"""),
        ],
    ),
    (
        "neutralisation/neutralize-r37.py",
        'cible("P-4. ',
        "l'état d'échec du fournisseur des salles est nommé `echec` (il retient le refus de capacité)",
        [
            ("""'silent && prev.ownerId === ownerId && prev.state.kind === "ready" ? prev : { state: { kind: "error" }', 'false && prev.ownerId === ownerId && prev.state.kind === "ready" ? prev : { state: { kind: "error" }',""",
             """'silent && prev.ownerId === ownerId && prev.state.kind === "ready" ? prev : { state: echec', 'false && prev.ownerId === ownerId && prev.state.kind === "ready" ? prev : { state: echec',"""),
        ],
    ),
    (
        "neutralisation/neutralize-r54.py",
        'cible("L-4. ',
        "la phrase de la carte dit le refus de capacité ou la panne",
        [
            ("""'        <p className="field-hint" style={{ margin: 0 }}>\\n          {t("publicationReview.loadError")}\\n        </p>',""",
             """'        <p className="field-hint" style={{ margin: 0 }}>\\n          {t(state.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}\\n        </p>',"""),
        ],
    ),
]

for chemin, debut_cible, motif, paires in CHANGEMENTS:
    brut = open(chemin, "rb").read().decode("utf-8")
    for avant, apres in paires:
        n = brut.count(avant)
        print(f"{chemin} : ancre {n} occurrence(s) (attendu 1) · marqueur avant {brut.count(apres)} (attendu 0)")
        if n != 1 or brut.count(apres):
            raise SystemExit("✗ ARRÊT : rien n'est écrit")
        brut = brut.replace(avant, apres)
        if brut.count(apres) != 1 or brut.count(avant):
            raise SystemExit("✗ ARRÊT : marqueur non relu")
    n = brut.count("\r\n" + debut_cible)
    print(f"{chemin} : début de cible « {debut_cible} » {n} occurrence(s) (attendu 1)")
    if n != 1:
        raise SystemExit("✗ ARRÊT : rien n'est écrit pour ce harnais")
    brut = brut.replace("\r\n" + debut_cible, "\r\n" + NOTE.format(motif) + debut_cible)
    open(chemin, "wb").write(brut.encode("utf-8"))
    b = open(chemin, "rb").read()
    print(f"{chemin} : écrit — {len(b)} octets · LF nus {b.count(b'\n') - b.count(b'\r\n')} (attendu 0)")
