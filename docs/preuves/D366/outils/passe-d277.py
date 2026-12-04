"""D366 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D365 ») et un motif absent (« D9876 » : la même passe se rejoue après les écritures ; « D999 » a été essayé et trouvé DEUX fois dans le journal). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE :
python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de docs/preuves/D365/neutralisation/construction/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 68 en attente": r"RANG 68 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-362 à S-368 à ratifier": r"S-362 à S-368(?:\*\*)?,? (?:sont )?à ratifier|ratification de S-362 à S-368",
    "invalide · l'écran et « Accepter » jugent différemment": r"juge différemment à l'écran|JUGE DIFFÉREMMENT À L'ÉCRAN|jugent différemment",
    "invalide · les commentaires du client d'API sont périmés": r"commentaires de `packages/api-client` (?:décrivent encore|décrivent) l'ancienne règle|COMMENTAIRES DE `packages/api-client` DÉCRIVENT",
    "invalide · les contrôles de périmètre arrêtent les campagnes": r"portent encore la forme ancienne|ARRÊTENT LEUR CAMPAGNE|arrêtent ces campagnes avant toute mesure",
    "à revoir · le pré-filtre par recouvrement (D365)": r"[Ll]a requête par recouvrement n'est qu'un (?:PRÉ-FILTRE|pré-filtre)|requête par recouvrement",
    "invalide · quarante-six (compteur courant)": r"compteur POUR MÉMOIRE QUARANTE-SIX|POUR MÉMOIRE \*\*QUARANTE-SIX\*\*",
    "à revoir · LD-13 (le message d'échec effacé)": r"LD-13",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 68": r"RANG 68|rang 68",
    "permis · L36-4e": r"L36-4e",
}
textes = {f: open(f, encoding="utf-8").read() for f in FICHIERS}


def aplatir(texte: str):
    """Le texte aplati et, pour chaque ligne d'origine, sa position de départ dans l'aplati."""
    morceaux, debuts, position = [], [], 0
    for ligne in texte.split("\n"):
        propre = re.sub(r"\s+", " ", ligne).strip()
        debuts.append(position)
        if propre:
            morceaux.append(propre)
            position += len(propre) + 1
    return " ".join(morceaux), debuts


plats = {f: aplatir(t) for f, t in textes.items()}
print(f"parcouru : {len(FICHIERS)} fichiers, {sum(len(p[0]) for p in plats.values())} caractères aplatis")
for nom, motif in [("calibration · présent (attendu > 0)", r"D365"), ("calibration · absent (attendu 0)", r"D9876")]:
    print(f"  {nom} : {[len(re.findall(motif, plats[f][0])) for f in FICHIERS]}")
for nom, motif in MOTIFS.items():
    comptes = [len(re.findall(motif, plats[f][0])) for f in FICHIERS]
    print(f"\n■ {nom} — « {motif} » : {comptes} (AGENTS, CLAUDE, CONTINUITE, BACKLOG)")
    for f in FICHIERS:
        plat, debuts = plats[f]
        lignes = textes[f].split("\n")
        for m in re.finditer(motif, plat):
            i = bisect.bisect_right(debuts, m.start()) - 1
            while i > 0 and not lignes[i].strip():
                i -= 1
            colonne = m.start() - debuts[i]
            extrait = re.sub(r"\s+", " ", lignes[i]).strip()[max(0, colonne - 90): colonne + 110]
            print(f"     {f}:{i + 1} : …{extrait}…")
