"""D365 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294 : une expression enveloppée sur deux lignes ne se voit pas ligne à
ligne). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de chacune (pour la traiter). Calibré sur un motif connu présent (« D364 ») et un motif absent (« D366 »).
Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de docs/preuves/D364/neutralisation/construction/passe-d277.py : les MOTIFS, la
calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 67 en attente": r"RANG 67 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-357 à S-361 à ratifier": r"S-357 à S-361(?:\*\*)?,? (?:sont )?à ratifier|ratification de S-357 à S-361",
    "invalide · la règle du jour pas codée": r"(?:règle[^.]{0,160}PAS CODÉE|PAS CODÉE[^.]{0,160}règle|MESURÉE et PAS CODÉE|MESURÉE, PAS CODÉE|pas codée)",
    "invalide · la soirée de la veille se ferme": r"(?:ferme AUSSI la soirée de la veille|ferme toujours la soirée|la soirée de la veille se ferme|REFUSE le blocage de la journée suivante|refuse (?:toujours )?le blocage du (?:lendemain|13))",
    "invalide · quarante-cinq (compteur courant)": r"compteur POUR MÉMOIRE QUARANTE-CINQ|POUR MÉMOIRE \*\*QUARANTE-CINQ\*\*",
    "invalide · la règle du jour candidate du rang 67": r"candidat[e]? du rang 67|CANDIDAT DU RANG 67|candidate du rang \*\*67\*\*",
    "à revoir · S-347 (la journée entière)": r"S-347",
    "à revoir · un blocage est une plage de temps": r"Bloquer cette date » ferme la JOURNÉE|ferme la journée entière",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D364"), ("calibration · absent (attendu 0)", r"D366")]:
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
