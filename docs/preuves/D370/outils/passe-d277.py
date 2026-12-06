"""D370 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D369 ») et un motif absent (« D9876543 »). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de
docs/preuves/D369/outils/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 72 en attente": r"RANG 72 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · e3-c repoussé / non faite": r"e3-c[^.;]{0,120}(?:REPOUSSÉ|repoussé|PAS faite|pas faite|NE SONT (?:TOUJOURS )?PAS faites|non faite)|(?:relecture|relire)[^.;]{0,60}(?:rôle|role)[^.;]{0,60}en base[^.;]{0,100}(?:REPOUSSÉ|repoussé|PAS faite|pas faite|NE SONT (?:TOUJOURS )?PAS faites|non faite)",
    "invalide · un admin rétrogradé garde ses droits": r"(?:ADMIN|administrateur) rétrogradé[^.;]{0,60}garde ses droits|garde ses droits jusqu'à l'expiration",
    "invalide · la MFA ET la relecture bloquent le déploiement": r"(?:la MFA|MFA)[^.;]{0,40}et la relecture du rôle[^.;]{0,120}(?:BLOQUE|bloque)",
    "invalide · S-393 à S-403 à ratifier": r"S-393 à S-403[^.;]{0,20}(?:sont )?à ratifier|ratification de S-393 à S-403",
    "invalide · compteur courant CINQUANTE": r"compteur POUR MÉMOIRE CINQUANTE|POUR MÉMOIRE \*\*CINQUANTE\*\*(?! ET UN)",
    "invalide · la MFA et la relecture candidat du rang 72": r"candidat[^.;]{0,60}(?:la MFA et la relecture|MFA)[^.;]{0,60}(?:rang \*{0,2}72|ADMIN)",
    "invalide · la question de D369 ouverte (PIN au changement obligatoire)": r"question[^.;]{0,80}(?:changement OBLIGATOIRE|PIN que K-18)[^.;]{0,160}(?:faut-il|ouverte|à Ko)|faut-il le garder affiché",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 73": r"RANG 73|rang 73|rang \*\*73",
    "permis · un déploiement bloqué par e3-c seul": r"(?:AUCUN DÉPLOIEMENT|aucun déploiement)[^.;]{0,100}(?:relecture|e3-c)",
    "permis · cadrage de la MFA": r"cadrage[^.;]{0,40}MFA|MFA[^.;]{0,40}cadr",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D369"), ("calibration · absent (attendu 0)", r"D9876543")]:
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
