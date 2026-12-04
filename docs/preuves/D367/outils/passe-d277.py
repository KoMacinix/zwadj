"""D367 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D366 ») et un motif absent (« D9876543 »). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de
docs/preuves/D366/outils/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 69 en attente": r"RANG 69 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-369 à S-374 à ratifier": r"S-369 à S-374(?:\*\*)?,? (?:sont )?à ratifier|ratification de S-369 à S-374",
    "invalide · le message d'un refus s'efface": r"s'efface aussitôt|S'EFFACE AUSSITÔT|EFFACE LE MESSAGE D'ÉCHEC|efface le message d'un refus|que l'écran efface",
    "à revoir · LD-13": r"LD-13",
    "invalide · quarante-sept (compteur courant)": r"compteur POUR MÉMOIRE QUARANTE-SEPT|POUR MÉMOIRE \*\*QUARANTE-SEPT\*\*",
    "invalide · L36-4e candidat du rang 69": r"candidat du rang \*{0,2}69",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 70": r"RANG 70|rang 70|rang \*\*70",
    "permis · L36-4e au rang 70": r"L36-4e[^.]{0,80}rang \*{0,2}70",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D366"), ("calibration · absent (attendu 0)", r"D9876543")]:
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
