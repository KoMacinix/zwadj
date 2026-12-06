"""D371 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D370 ») et un motif absent (« D9876543 »). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 docs/preuves/D371/outils/passe-d277.py   — PIÈCE (D291). Adapté de
docs/preuves/D370/outils/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 73 en attente": r"RANG 73 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · candidat du rang 73 (le cadrage de la MFA, pas arbitré)": r"candidat[^.;]{0,80}(?:CADRAGE de la MFA|cadrage de la MFA)[^.;]{0,120}(?:pas arbitré|PAS arbitré)|rang 73[^.;]{0,80}(?:la CADRERA|la cadrera)",
    "invalide · S-404 à S-413 à ratifier": r"S-404 à S-413[^.;]{0,20}(?:sont )?à ratifier|ratification de S-404 à S-413",
    "invalide · la question de D370 ouverte (la fenêtre de MD-5)": r"(?:question|réponse)[^.;]{0,80}(?:MD-5|fenêtre « rétrogradé pendant une action »)[^.;]{0,160}(?:fermer ou non|faut-il|à Ko|ouverte)|fermer ou non la relecture DANS la transaction",
    "invalide · le cadrage de la MFA reste à faire": r"(?:le rang 73|rang 73)[^.;]{0,40}\(le cadrage de la MFA\)|(?:SON CADRAGE EST LE RANG 73|cadrage[^.;]{0,30}rang 73[^.;]{0,30}proposé)",
    "invalide · la MFA n'a aucun cadrage": r"MFA[^.;]{0,80}(?:non cadrée|pas cadrée|aucun cadrage|sans cadrage|reste à cadrer|à cadrer)",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 74": r"RANG 74|rang 74|rang \*\*74",
    "permis · un lot de code de la MFA": r"(?:lot|lots) (?:de code )?(?:de la )?MFA|MFA-[1-6]|premier lot du découpage",
    "permis · la MFA peut être codée": r"MFA[^.;]{0,60}(?:peut s'ouvrir|peut être codée|ne peut pas être codée|avant son cadrage|après son cadrage)",
    "permis · AUCUN DÉPLOIEMENT tant que la MFA": r"(?:AUCUN DÉPLOIEMENT|aucun déploiement)[^.;]{0,100}MFA",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D370"), ("calibration · absent (attendu 0)", r"D9876543")]:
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
