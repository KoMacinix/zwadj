"""D363 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294 : une expression enveloppée sur deux lignes ne se voit pas ligne à
ligne). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de chacune (pour la traiter). Calibré sur un motif connu présent (« D361 ») et un motif absent (« D362 », avant l'écriture).
Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de docs/preuves/D362/neutralisation/construction/passe-d277.py : les MOTIFS, la
calibration et le repérage des lignes (une occurrence est rattachée à la ligne où elle COMMENCE, par sa position dans le texte aplati)."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 65 en attente": r"RANG 65 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-339 à S-345 à ratifier": r"S-339 à S-345(?:\*\*)?,? (?:sont )?à ratifier",
    "invalide · l'employé ne bloque plus de date": r"ne bloque (?:plus de|une) date|ne peut (?:donc )?pas bloquer une date|ne peut plus bloquer une date|ne bloque plus une date",
    "invalide · les blocages ne se posent que dans Ma salle": r"blocages ne (?:se posent|vivent) (?:que|plus que) dans",
    "invalide · la question de ce rang (D362)": r"la question de ce rang",
    "invalide · quarante-trois (compteur courant)": r"compteur POUR MÉMOIRE QUARANTE-TROIS",
    "invalide · le Calendrier n'écrit rien": r"(?:Calendrier|calendrier)[^.]{0,80}(?:aucune écriture|n'écrit RIEN|vue de LECTURE|vue de lecture)",
    "invalide · le blocage de dates à ordonner (backlog)": r"(?:déplacer|déplacement d)[^.]{0,40}blocages? de dates",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · L36-4e": r"L36-4e",
    "permis · rang 66": r"RANG 66",
    "permis · le scénario d, au lot e": r"scénario d",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D362"), ("calibration · absent (attendu 0 avant l'écriture)", r"D364")]:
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
