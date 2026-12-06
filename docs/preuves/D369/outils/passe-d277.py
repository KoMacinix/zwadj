"""D369 — passe D277 dans les DEUX sens (ce que le lot rend FAUX, ce qu'il rend PERMIS), sur le texte APLATI des quatre fichiers d'autorité (D294). Pour chaque motif : le nombre d'occurrences par fichier et la ligne de départ de
chacune. Calibré sur un motif présent (« D368 ») et un motif absent (« D9876543 »). Imprime ce qu'il a parcouru (D290). Lecture seule. Usage, depuis la RACINE : python -I -X utf8 passe-d277.py   — PIÈCE (D291). Adapté de
docs/preuves/D368/outils/passe-d277.py : les MOTIFS, la calibration."""
import bisect
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
FICHIERS = ["AGENTS.md", "CLAUDE.md", "ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md"]
MOTIFS = {
    # ── ce que ce lot rend FAUX
    "invalide · rang 71 en attente": r"RANG 71 : EN ATTENTE DE CADRAGE DU RELECTEUR",
    "invalide · S-382 à S-392 à ratifier": r"S-382 à S-392(?:\*\*)?,? (?:sont )?à ratifier|ratification de S-382 à S-392",
    "invalide · ME-15 ouverte, non corrigée": r"ME-15[^.;]{0,120}(?:non corrigée|reste ouverte|est RÉELLE|est réelle|bloque(?:nt)? (?:toujours )?tout déploiement)|ME-15 \(L36-3c\)",
    "invalide · /auth/logout ne ferme pas la session du membre": r"/auth/logout` ne ferme pas la session|/auth/logout du compte de la salle ne ferme pas|`/auth/logout` du compte de la salle \*\*ne ferme pas\*\*",
    "invalide · une session survit à la rotation": r"une session déjà ouverte survit à la rotation|[Ll]e script ne révoque AUCUNE session|ne met pas fin aux sessions ouvertes|LA ROTATION DU SECRET NE MET PAS FIN",
    "invalide · la boîte du menu reste au-dessus du verrou": r"boîte « Changer mon mot de passe » du (?:MENU|menu) reste",
    "invalide · le temporaire revient au même responsable (S-386)": r"un temporaire pas encore noté reviennent|le temporaire qu'il n'a pas noté, reviennent",
    "invalide · compteur courant QUARANTE-NEUF": r"compteur POUR MÉMOIRE QUARANTE-NEUF\b|POUR MÉMOIRE \*\*QUARANTE-NEUF\*\*",
    "invalide · L36-3c candidat du rang 71": r"candidat[^.;]{0,40}(?:du rang \*{0,2}71|L36-3c)",
    "à revoir · sans migration (rotation)": r"[« ]sans migration[ »][^.;]{0,80}(?:rotation|end_reason)|end_reason` n'a aucune valeur « rotation »",
    # ajouté au rejeu « avant » (tri de l'audit « b ») : trois PIN de la base jetable trouvés dans une pièce, la même forme dans 8 lots poussés
    "à revoir · aucun PIN dans une pièce": r"(?:[Aa]ucun|0|jamais un) PIN[^.;]{0,80}(?:pièce|versé)",
    # ── ce que ce lot rend PERMIS (sens 2)
    "permis · rang 72": r"RANG 72|rang 72|rang \*\*72",
    "permis · L36-3c avant la production du personnel": r"L36-3c avant toute mise en production|avant toute mise en production du personnel",
    "permis · déploiement bloqué par ME-15": r"ME-15[^.;]{0,60}bloque",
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
for nom, motif in [("calibration · présent (attendu > 0)", r"D368"), ("calibration · absent (attendu 0)", r"D9876543")]:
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
