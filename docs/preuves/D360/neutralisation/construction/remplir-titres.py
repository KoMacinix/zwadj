"""D360 — remplit les titres attendus de `r62-cibles.py` depuis la sortie de `R62_DECOUVERTE=1` (le premier test en `AssertionError`, par cible et par mesure ; 80 caractères au plus, un PRÉFIXE du titre réel).
Les exceptions sont écrites ici, avec leur motif ; les cibles du navigateur (X-*) gardent « ? » jusqu'à leur découverte `--e2e`. Usage : python3 remplir-titres.py <découverte> <cibles> [<découverte e2e>]"""
import json
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")


def titres_de(chemin):
    lignes = open(chemin, encoding="utf-8", errors="replace").read().splitlines()
    out, cible, mesure = {}, None, None
    for i, l in enumerate(lignes):
        if l.startswith("■ "):
            cible = l[2:].split(".")[0]
        m = re.match(r"\s+\[([\w-]+)\] code (\d+) · (\S+)", l)
        if m and cible:
            mesure = m.group(1)
        m2 = re.match(r"\s{6}(FAIL .+)$", l)
        if m2 and cible and mesure and i + 1 < len(lignes) and "AssertionError" in lignes[i + 1].split("↳", 1)[-1][:20]:
            titre = m2.group(1).split(" > ")[-1].strip()
            out.setdefault((cible, mesure), titre[:80])
        # Playwright : « [chromium] › specs\x.e2e.ts:N:N › titre »
    return out


titres = titres_de(sys.argv[1])
if len(sys.argv) > 3:
    titres.update(titres_de(sys.argv[3]))
EXCEPTIONS = {
    # F-2 : sous la mutation, le test du fournisseur rougit par un TypeError (le membre `undefined` entre dans le réducteur) — pas une morsure ; la mesure « pin » mord, elle, en AssertionError.
    ("F-2", "contexte"): None,
    # F-8 : le test S-322 a été DURCI après la découverte (il exige que la lecture périodique ait eu lieu) ; son titre ne change pas.
    ("F-8", "verrou"): "⛔ S-322 : une lecture SILENCIEUSE qui échoue (réseau, réponse mal formée) ne met",
    # W-2 : le test rougissait par une requête de Testing Library ; il passe par une présence native depuis la correction.
    ("W-2", "pin"): "« Me connecter avec mon mot de passe » est TOUJOURS visible",
}
chemin = sys.argv[2]
lignes = open(chemin, encoding="utf-8", newline="").read().split("\n")
cible, faits, restants = None, 0, []
for i, l in enumerate(lignes):
    m = re.match(r'cible\("([A-Z]-\d+)\.', l)
    if m:
        cible = m.group(1)
    if "A_DECOUVRIR" not in l or cible is None:
        continue
    def remplace(mm):
        global faits
        mesure = mm.group(1)
        cle = (cible, mesure)
        if cle in EXCEPTIONS:
            if EXCEPTIONS[cle] is None:
                return ""
            faits += 1
            return f'"{mesure}": {json.dumps(EXCEPTIONS[cle], ensure_ascii=False)}'
        if cle in titres:
            faits += 1
            return f'"{mesure}": {json.dumps(titres[cle], ensure_ascii=False)}'
        restants.append(cle)
        return mm.group(0)
    l2 = re.sub(r'"([\w-]+)": A_DECOUVRIR', remplace, l)
    l2 = re.sub(r"\{\s*,\s*", "{", l2)
    l2 = re.sub(r",\s*,", ",", l2)
    l2 = re.sub(r",\s*\}", "}", l2)
    lignes[i] = l2
open(chemin, "w", encoding="utf-8", newline="").write("\n".join(lignes))
print(f"titres écrits : {faits} ; restants à découvrir : {len(restants)} {restants}")
