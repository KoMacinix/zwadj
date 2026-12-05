"""D368 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D367 ») et un motif absent (« D9876543 »). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de
docs/preuves/D367/outils/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 70 en attente": r"RANG 70 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-375 à S-381 à ratifier": r"S-375 à S-381(?:\*\*)?,? (?:sont )?à ratifier|ratification de S-375 à S-381",
    "invalide · aucun écran ne crée un employé": r"[Aa]ucun écran ne (?:le )?(?:permet|crée|permettra)|un employé créé par l'API|sans lui la salle ne peut pas créer",
    "invalide · le lot e est attendu": r"ATTENDENT LE LOT e|aucun écran avant le lot e|avant L36-4e",
    "invalide · les écrans n'existent pas": r"écrans \(L36-4\)[^.;]{0,90}n'existent pas|gestion des membres[^.;]{0,60}n'existe pas",
    "invalide · trente-neuf actions": r"trente-neuf actions",
    "invalide · quarante-huit (compteur courant)": r"compteur POUR MÉMOIRE QUARANTE-HUIT|POUR MÉMOIRE \*\*QUARANTE-HUIT\*\*",
    "invalide · L36-4e candidat du rang 70": r"candidat du rang \*{0,2}70",
    "à revoir · la question 1c": r"faut-il, pour ce seul cas, un message",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 71": r"RANG 71|rang 71|rang \*\*71",
    "permis · L36-3c": r"L36-3c[^.]{0,80}rang \*{0,2}71",
    "permis · B-8 et B-9": r"B-8 (?:et|,) B-9",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D367"), ("calibration · absent (attendu 0)", r"D9876543")]:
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
