"""D360 — passe D277 dans les DEUX sens, sur le texte APLATI des quatre fichiers d'autorité (D294 : une expression enveloppée sur deux lignes ne se voit pas ligne à ligne). Pour chaque motif : le nombre d'occurrences par fichier
et la ligne de départ de chacune (pour la traiter). Calibré sur un motif connu présent (« D359 ») et un motif absent (« D360 »). Imprime ce qu'il a parcouru (D290). Lecture seule."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · le poste reconnu rend l'écran du mot de passe": r"rend l'écran du mot de passe jusqu'à L36-4b",
    "invalide · aucun écran ne saisit le PIN": r"(?:ne rend ni ne saisit le PIN|la SAISIE du PIN reste du lot L36-4b)",
    "invalide · rang 62 en attente": r"RANG 62 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-310 à S-320 à ratifier": r"S-310 à S-320(?:\*\*)?,? (?:sont )?à ratifier",
    "invalide · L36-4b à faire": r"L36-4b — LE PIN ET LE VERROUILLAGE",
    "invalide · rien tant que L36-4b n'existe pas": r"rien tant que L36-4b n'existe pas",
    "invalide · nom d'utilisateur : décision de Ko due": r"LES PIÈCES VERSÉES PORTENT LE NOM D'UTILISATEUR",
    "invalide · la détection de l'inactivité est du lot b": r"(?:détection de l'inactivité est du lot b|l'inactivité \(L36-4b\))",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · L36-4c après a et b": r"(?:après a et b|a et b n'ouvrent aucune porte|après les lots a et b)",
    "permis · candidat L36-4c": r"L36-4c",
}
textes = {f: open(f, encoding="utf-8").read() for f in FICHIERS}
plats = {f: re.sub(r"\s+", " ", t) for f, t in textes.items()}
print(f"parcouru : {len(FICHIERS)} fichiers, {sum(len(p) for p in plats.values())} caractères aplatis")
for nom, motif in [("calibration · présent (attendu > 0)", r"D359"), ("calibration · absent (attendu 0)", r"D360")]:
    print(f"  {nom} : {[len(re.findall(motif, plats[f])) for f in FICHIERS]}")
for nom, motif in MOTIFS.items():
    comptes = [len(re.findall(motif, plats[f])) for f in FICHIERS]
    print(f"\n■ {nom} — « {motif} » : {comptes} (AGENTS, CLAUDE, CONTINUITE, BACKLOG)")
    for f in FICHIERS:
        # la ligne de départ : on cherche le premier mot du motif sur les lignes, en aplatissant chaque ligne avec sa suivante
        lignes = textes[f].split("\n")
        for i in range(len(lignes)):
            fenetre = re.sub(r"\s+", " ", " ".join(lignes[i:i + 2]))
            premier = re.sub(r"\s+", " ", lignes[i])
            if re.search(motif, fenetre) and not (i > 0 and re.search(motif, re.sub(r"\s+", " ", " ".join(lignes[i - 1:i + 1]))) and not re.search(motif, premier)):
                if re.search(motif, premier) or not re.search(motif, re.sub(r"\s+", " ", lignes[i + 1] if i + 1 < len(lignes) else "")):
                    print(f"     {f}:{i + 1} : {premier.strip()[:150]}")
