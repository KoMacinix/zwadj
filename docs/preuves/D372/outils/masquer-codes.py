"""D372 — MASQUE, dans une copie d'un fichier BRUT, ce que la consigne interdit de verser (§ 3, R-1) : les codes de secours et d'inscription, les clés de 32 octets en base64, les codes TOTP écrits
près d'un mot qui les nomme — les MÊMES motifs que `outils/chercher-codes.py` (importés de lui, jamais recopiés). Le gabarit « XXXXX-XXXXX » d'un titre de test reste tel quel.
Écrit à la place : « ‹code masqué› », « ‹clé masquée› », et pour un TOTP le mot qui le nomme suivi de « ‹totp masqué› ». La sortie porte en PREMIÈRE ligne l'empreinte sha256 du brut et le compte
des remplacements ; elle passe ENSUITE par `outils/verser.py` (jetons, nom d'utilisateur). Le brut reste hors dépôt.
Usage, depuis la RACINE : python3 docs/preuves/D372/outils/masquer-codes.py <brut> <sortie> [<brut> <sortie> …]"""
import hashlib
import importlib.util
import io
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
assert os.path.isfile("pnpm-workspace.yaml"), "à lancer depuis la racine du monorepo"
args = sys.argv[1:]
assert args and len(args) % 2 == 0, "usage : <brut> <sortie> (par paires)"
_argv = sys.argv
sys.argv = [_argv[0]]  # l'import rejoue la calibration du chercheur, sans fichier à lire
spec = importlib.util.spec_from_file_location("chercher", "docs/preuves/D372/outils/chercher-codes.py")
chercher = importlib.util.module_from_spec(spec)
try:
    spec.loader.exec_module(chercher)
except SystemExit as e:
    if e.code not in (0, None):
        raise
sys.argv = _argv

REMPLACE = {"secours": "‹code masqué›", "inscription": "‹code masqué›", "cle-base64": "‹clé masquée›"}

for i in range(0, len(args), 2):
    brut, sortie = args[i], args[i + 1]
    octets = io.open(brut, "rb").read()
    t = octets.decode("utf-8", errors="replace")
    n = 0
    for k, r in chercher.MOTIFS.items():
        def sub(m, k=k):
            global n
            if chercher.gabarit(m):
                return m.group(0)
            n += 1
            if k in ("totp-nomme", "totp-cite"):
                return re.sub(r"[0-9]+$", "‹totp masqué›", m.group(0))
            return REMPLACE[k]
        t = r.sub(sub, t)
    reste = sum(chercher.compter(t).values())
    assert reste == 0, f"{brut} : {reste} occurrence(s) restante(s) après masquage"
    tete = f"# D372 — copie MASQUÉE (codes, clés) de son brut, sha256 {hashlib.sha256(octets).hexdigest()} ; {n} remplacement(s)\n"
    os.makedirs(os.path.dirname(sortie) or ".", exist_ok=True)
    io.open(sortie, "w", encoding="utf-8", newline="").write(tete + t)
    print(f"  {n} remplacement(s), 0 restant (attendu 0) · {brut} → {sortie}")
