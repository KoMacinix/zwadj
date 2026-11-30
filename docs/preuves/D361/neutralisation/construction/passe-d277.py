"""D361 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294 : une expression enveloppée sur deux lignes ne se voit pas ligne à
ligne). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de chacune (pour la traiter). Calibré sur un motif connu présent (« D360 ») et un motif absent (« D361 », avant l'écriture). Imprime
ce qu'il a parcouru (D290). Lecture seule. Adapté de docs/preuves/D360/neutralisation/construction/passe-d277.py (pièce, D291) : seuls les MOTIFS et la calibration changent."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · aucun écran n'allume la couche": r"(?:[Aa]ucun écran n'allume la couche|[Aa]ucun écran ne permet d'allumer la couche|la couche ne s'allume par aucun écran)",
    "invalide · rang 63 en attente": r"RANG 63 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-321 à S-332 à ratifier": r"S-321 à S-332(?:\*\*)?,? (?:sont )?à ratifier",
    "invalide · L36-4c à faire": r"L36-4c — L'ACTIVATION PAR LE PROPRIÉTAIRE",
    "invalide · ME-15 lue, non jouée": r"Constat de lecture \(non joué\)",
    "invalide · scénarios différés au lot c": r"différés? (?:à|au) (?:la clôture du )?lot c",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · L36-4d (les capacités) après c": r"L36-4d",
    "permis · candidat L36-4c (condition remplie)": r"condition d'ordre[^.]{0,80}(?:est \*\*remplie\*\*|est REMPLIE)",
}
textes = {f: open(f, encoding="utf-8").read() for f in FICHIERS}
plats = {f: re.sub(r"\s+", " ", t) for f, t in textes.items()}
print(f"parcouru : {len(FICHIERS)} fichiers, {sum(len(p) for p in plats.values())} caractères aplatis")
for nom, motif in [("calibration · présent (attendu > 0)", r"D360"), ("calibration · absent (attendu 0 avant l'écriture)", r"D361")]:
    print(f"  {nom} : {[len(re.findall(motif, plats[f])) for f in FICHIERS]}")
for nom, motif in MOTIFS.items():
    comptes = [len(re.findall(motif, plats[f])) for f in FICHIERS]
    print(f"\n■ {nom} — « {motif} » : {comptes} (AGENTS, CLAUDE, CONTINUITE, BACKLOG)")
    for f in FICHIERS:
        lignes = textes[f].split("\n")
        for i in range(len(lignes)):
            fenetre = re.sub(r"\s+", " ", " ".join(lignes[i:i + 2]))
            premier = re.sub(r"\s+", " ", lignes[i])
            if re.search(motif, fenetre) and not (i > 0 and re.search(motif, re.sub(r"\s+", " ", " ".join(lignes[i - 1:i + 1]))) and not re.search(motif, premier)):
                if re.search(motif, premier) or not re.search(motif, re.sub(r"\s+", " ", lignes[i + 1] if i + 1 < len(lignes) else "")):
                    print(f"     {f}:{i + 1} : {premier.strip()[:150]}")
