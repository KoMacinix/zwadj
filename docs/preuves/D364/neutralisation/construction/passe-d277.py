"""D364 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294 : une expression enveloppée sur deux lignes ne se voit pas ligne à
ligne). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de chacune (pour la traiter). Calibré sur un motif connu présent (« D363 ») et un motif absent (« D365 »).
Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de docs/preuves/D363/neutralisation/construction/passe-d277.py : les MOTIFS, la
calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 66 en attente": r"RANG 66 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-346 à S-356 à ratifier": r"S-346 à S-356(?:\*\*)?,? (?:sont )?à ratifier|ratification de S-346 à S-356",
    "invalide · L36-4e candidat du rang 66": r"candidat du rang 66",
    "invalide · la question de minuit à Ko": r"(?:question|Question)[^.]{0,80}minuit|minuit[^.]{0,160}(?:question à Ko|question que la session pose|question due à Ko)|(?:question à Ko|question que la session pose)[^.]{0,80}minuit",
    "invalide · quarante-quatre (compteur courant)": r"compteur POUR MÉMOIRE QUARANTE-QUATRE",
    "invalide · la case prend le créneau le plus grave": r"créneau le plus grave|couleur du plus grave|du créneau LE PLUS GRAVE",
    "à revoir · S-347 (la journée entière)": r"S-347",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 67": r"RANG 67|rang 67",
    "permis · L36-4e": r"L36-4e",
    "permis · la règle du jour": r"règle du jour|commencent ce jour|COMMENCENT le 13",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D363"), ("calibration · absent (attendu 0)", r"D365")]:
    print(f"  {nom} : {[len(re.findall(motif, plats[f][0])) for f in FICHIERS]}")
for nom, motif in MOTIFS.items():
    comptes = [len(re.findall(motif, plats[f][0])) for f in FICHIERS]
    print(f"\n■ {nom} — « {motif} » : {comptes} (AGENTS, CLAUDE, CONTINUITE, BACKLOG)")
    for f in FICHIERS:
        plat, debuts = plats[f]
        lignes = textes[f].split("\n")
        vues = []
        for m in re.finditer(motif, plat):
            i = bisect.bisect_right(debuts, m.start()) - 1
            while i > 0 and not lignes[i].strip():
                i -= 1
            vues.append(i)
        for i in vues:
            print(f"     {f}:{i + 1} : {lignes[i].strip()[:150]}")
