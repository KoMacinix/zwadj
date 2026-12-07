"""D372 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D371 ») et un motif absent (« D9876543 »). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de
docs/preuves/D370/outils/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 74 en attente": r"RANG 74 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · la MFA n'est pas codée": r"(?:la MFA|MFA)[^.;]{0,60}(?:CADRÉE, pas codée|cadrée, pas codée|n'est pas codée|rien n'est codé)",
    "invalide · S-414 à S-428 à ratifier": r"S-414 à S-428[^.;]{0,20}(?:sont )?à ratifier",
    "invalide · compteur courant CINQUANTE ET UN": r"compteur POUR MÉMOIRE \*{0,2}CINQUANTE ET UN\*{0,2}(?!\s*→)",
    "invalide · MFA-1 candidat non arbitré": r"candidat[^.;]{0,80}MFA-1[^.;]{0,200}pas arbitré",
    "invalide · S-418 proposée, non adoptée": r"(?:Proposé|proposé)[^.;]{0,20}non adopté[^.;]{0,20}\(S-418\)|S-418[^.;]{0,80}non adopté",
    "invalide · Q1 à Q5 sans réponse": r"(?:questions? à Ko|réponses de Ko)[^.;]{0,40}Q1 à Q5|Q1 à Q5[^.;]{0,60}(?:à Ko|sans réponse|en attente)",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 75": r"RANG 75|rang 75|rang \*\*75",
    "permis · MFA-2 (le lot suivant de la MFA)": r"MFA-2",
    "permis · un déploiement lié à la MFA": r"(?:AUCUN DÉPLOIEMENT|aucun déploiement|bloque(?:nt)? (?:toujours )?tout déploiement)[^.;]{0,100}MFA|MFA[^.;]{0,80}(?:BLOQUE|bloque)[^.;]{0,30}(?:tout )?déploiement",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D371"), ("calibration · absent (attendu 0)", r"D9876543")]:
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
