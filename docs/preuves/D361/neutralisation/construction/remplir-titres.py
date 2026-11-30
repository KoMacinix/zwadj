#!/usr/bin/env python3
"""D361 — remplace, dans `r63-cibles.py`, chaque `A_DECOUVRIR` par le TITRE RELEVÉ par la découverte (`R63_DECOUVERTE=1`, sortie `decouverte-unit.txt`) : une sous-chaîne du titre du test qui rougit, recopiée de la sortie,
jamais écrite de mémoire. Chaque cible reçoit son dictionnaire de mesures ; le script vérifie que chaque titre APPARAÎT dans la sortie de découverte (sous la cible), et qu'il ne reste aucun `A_DECOUVRIR` pour une cible unitaire.
Usage : python3 remplir-titres.py <r63-cibles.py> <decouverte-unit.txt>   — PIÈCE (D291)."""
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

T1 = "⛔ la section dit ce que la couche change ET que cela ne se défait pas AVANT tout geste"
T2 = "« Mettre en place l'équipe » ouvre le formulaire : des libellés DISTINCTS"
T3 = "⛔ envoyer le formulaire n'appelle PAS K-14 : la boîte de confirmation s'ouvre, REDIT"
T4 = "⛔ « Annuler » dans la boîte : aucun appel, la couche reste éteinte"
T5 = "⛔ refusés À L'ÉCRAN, sans boîte ni appel"
T7 = "⛔ le PIN du Manager est montré UNE fois, un seul bouton"
T8 = "⛔ ME-1 — tant que le PIN est à l'écran, RIEN de ce que le fournisseur expose"
T9 = "⛔ S-335 — la section disparaît pendant que le PIN est affiché"
T10 = "⛔ ME-10 — un second envoi PENDANT que K-14 est en vol"
T409 = "la couche allumée ailleurs pendant la saisie"
TAUTRE = "un autre refus (403, 400, 429, panne) n'entraîne AUCUNE relecture"
TMAIL = "⛔ la carte renvoie vers la section e-mail : ni formulaire"
TABSENT = "⛔ un compte dont la vérification n'est pas dite VRAIE (champ absent)"
TPAGE = "dans la page Compte, l'ancre vise bien la section e-mail"
TEMPLOYE = "⛔ un EMPLOYÉ ne voit RIEN de la section"
CREND = "`activate` rend { membre, PIN } à l'appelant et ne change AUCUN état"
C409 = "⛔ un 409 « déjà activée » : l'erreur est RELANCÉE à l'appelant ET K-17 est relu"
CLECT = "⛔ une lecture de K-17 qui arrive pendant que le PIN de l'activation est à l'écran"
CAUTRE = "un autre refus (403 e-mail non vérifié, panne) est relancé SANS relecture"
GMAIL = "⛔ la porte n'est offerte qu'à un e-mail DIT vérifié"
GTELLE = "⛔ le fournisseur rend la réponse de K-14 telle quelle à l'appelant"
GPIN = "⛔ ni le fournisseur, ni la logique pure, ni la garde ne lisent `.pin`"

TITRES = {
    "S-1": {"equipe": T1},
    "S-2": {"equipe": T3},
    "S-3": {"equipe": T3},
    "S-4": {"equipe": T4},
    "S-5": {"equipe": TABSENT, "sources": GMAIL},
    "S-6": {"equipe": TMAIL},
    "S-7": {"equipe": TMAIL},
    "S-8": {"equipe": T1},
    "S-9": {"equipe": T5},
    "S-10": {"equipe": T5},
    "S-11": {"equipe": T10},
    "S-12": {"equipe": T7},
    "S-13": {"equipe": T9},
    "S-14": {"equipe": "409 déjà activée : son message", "equipe#2": "429 limite de débit : son message"},
    "S-15": {"equipe": TEMPLOYE},
    "S-16": {"equipe": TEMPLOYE},
    "S-17": {"equipe": T8},
    "P-1": {"equipe": TPAGE},
    "F-1": {"contexte": CREND, "sources": GTELLE},
    "F-2": {"sources": GPIN, "sources#2": GTELLE},
    "F-3": {"contexte": C409, "equipe": T409},
    "F-4": {"contexte": CAUTRE, "equipe": TAUTRE},
    "F-5": {"contexte": CLECT},
    "C-1": {"catalogue": "chaque clé écrite dans une source existe en FRANÇAIS et en ARABE"},
    "C-2": {"catalogue": "aucun texte arabe identique au français"},
    "C-3": {"catalogue": "les paramètres `{…}` sont les mêmes des deux côtés"},
    "C-4": {"equipe": T2},
}

chemin, decouverte = sys.argv[1], sys.argv[2]
SOURCES = "\n".join(open(f, encoding="utf-8").read() for f in (
    "apps/pro/src/staff/staff-team-section.test.tsx",
    "apps/pro/src/staff/staff-layer-context.test.tsx",
    "apps/pro/src/staff/staff-source-guard.test.ts",
    "apps/pro/src/staff/staff-catalog.test.ts",
))
texte = open(chemin, encoding="utf-8").read()
sortie = open(decouverte, encoding="utf-8").read()
# la sortie de découverte, découpée par cible (« ■ S-1. … » jusqu'au « ■ » suivant)
blocs = {m.group(1): m.group(2) for m in re.finditer(r"^■ ([A-Z]-\d+)\. .*?\n(.*?)(?=^■ |\Z)", sortie, re.M | re.S)}
print(f"blocs de découverte lus : {len(blocs)} (attendu 27)")
lignes = texte.split("\n")
courant = None
remplies = 0
for i, ligne in enumerate(lignes):
    m = re.match(r'cible\("([A-Z]-\d+)\.', ligne)
    if m:
        courant = m.group(1)
    if "A_DECOUVRIR" in ligne and courant in TITRES:
        nouveau = "{" + ", ".join(f'"{k}": "{v}"' for k, v in TITRES[courant].items()) + "}"
        lignes[i], n = re.subn(r"\{[^{}]*A_DECOUVRIR[^{}]*\}", lambda _m: nouveau, ligne)
        if n != 1:
            raise SystemExit(f"✗ ARRÊT : {courant}, {n} dictionnaire(s) remplacé(s)")
        for k, v in TITRES[courant].items():
            # la découverte TRONQUE ses lignes à 200 caractères (chemin et describe compris) : le titre ENTIER se vérifie contre les SOURCES des tests, son DÉBUT contre le bloc de découverte de sa cible
            # un titre d'`it.each` n'est pas écrit tel quel dans la source (« %s ») : il doit alors être ENTIER dans la découverte (titre court, non tronqué)
            if v not in SOURCES and v not in blocs.get(courant, ""):
                raise SystemExit(f"✗ ARRÊT : le titre « {v} » n'est ni dans un fichier de test ni dans la découverte de {courant}")
            if v[:30] not in blocs.get(courant, ""):
                raise SystemExit(f"✗ ARRÊT : le début du titre « {v[:30]} » n'apparaît pas dans la découverte de {courant}")
        remplies += 1
reste = sum(1 for l in lignes if "A_DECOUVRIR" in l and not l.startswith("A_DECOUVRIR"))
print(f"cibles remplies : {remplies} (attendu {len(TITRES)}) · A_DECOUVRIR restants dans une cible : {reste} (attendu 0 — les cibles du navigateur portent déjà leur titre)")
if remplies != len(TITRES) or reste:
    raise SystemExit("✗ ARRÊT")
open(chemin, "w", encoding="utf-8", newline="").write("\n".join(lignes))
