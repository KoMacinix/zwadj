#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 75 (D373) : le cache des recherches de l'audit de secrets et son bras de calibration.

Ce que le lot ajoute à `neutralisation/audit-secrets.py` : un cache en mémoire (`suivis_hors_preuves`, valeur → fichiers suivis hors
preuves, pour UNE exécution), un compteur des recherches réellement lancées (`RECHERCHES_LANCEES`), et le bras de calibration
« contextes » : la même valeur deux fois ⇒ deux lignes, UNE recherche, et ≥ 1 fichier lu dans la ligne imprimée. Chaque cible
ci-dessous retire une de ces garanties ; le bras doit manquer son verdict et l'outil ABANDONNER.

Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r75.py
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, calibration
du lecteur manquée ou arbre non conforme.

⛔ CHEMIN DE L'ARGENT — CE HARNAIS N'EN MUTE RIEN : il mute un instrument d'audit de `neutralisation/`.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D312) : la mesure est `audit-secrets.py --calibration-seule` ;
MORD = code 2 ET la ligne « ✗ contextes » porte la CAUSE attendue de la cible ET c'est le SEUL bras « ✗ » ET la ligne d'ABANDON nomme
(contextes). Un autre bras qui manque, un code 0 ou 1, une trace Python : pas une morsure.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : ancre 1 → 0 ET marqueur n → n + 1 (substitutions ; aucun remplacement n'est une sous-chaîne
de son ancre, D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant par le manifeste.

RETIRÉE PAR ÉCRIT (D325), avec sa preuve (`docs/preuves/D373/neutralisation/campagne-r75.txt`) : « le cache n'est pas vidé à
l'ENTRÉE du bras » — mutation ÉQUIVALENTE sous `--calibration-seule` (rien n'a cherché la valeur avant le bras), donc muette par
construction. Idem du vidage APRÈS le bras : l'audit qui suit réutiliserait une réponse juste sur le même arbre.
"""

import io
import json
import os
import re
import shutil
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO (pnpm-workspace.yaml introuvable).")
    print(f"  dossier courant : {os.getcwd()}")
    print(f"  → python3 neutralisation/{os.path.basename(__file__)}")
    sys.exit(2)

SAUVEGARDE = ".neutralisation-r75"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r75")  # ignoré par git ; ce qu'une décision cite se COPIE (D291)
OUTIL = "neutralisation/audit-secrets.py"
MESURE = [sys.executable, OUTIL, "--calibration-seule"]

CIBLES = [
    {"libelle": "R75-1. Le CACHE est retiré : chaque occurrence relance sa recherche",
     "avant": "    if valeur not in _RECHERCHES:\n", "apres": "    if True:  # R75-1 cache retire\n",
     "cause": "recherches lancées 2 (attendu 1)"},
    {"libelle": "R75-2. La recherche est COURT-CIRCUITÉE : aucune recherche, aucun fichier",
     "avant": '    """Les fichiers suivis hors `docs/preuves/` qui portent la valeur — cherchés UNE fois par valeur (D373)."""\n',
     "apres": "    return []  # R75-2 recherche court-circuitee\n",
     "cause": "fichiers suivis hors preuves 0 (attendu ≥ 1)"},
    {"libelle": "R75-3. Le COMPTEUR se tait : la recherche a lieu, l'instrument ne la compte plus",
     "avant": "        RECHERCHES_LANCEES[0] += 1\n", "apres": "        RECHERCHES_LANCEES[0] += 0  # R75-3 compteur muet\n",
     "cause": "recherches lancées 0 (attendu 1)"},
]


def lancer() -> tuple[int, str]:
    r = subprocess.run(MESURE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.returncode, ((r.stdout or "") + "\n" + (r.stderr or "")).replace("\r\n", "\n")


def lire(code: int, sortie: str, cause: str | None) -> tuple[str, str]:
    """Verdicts : VERT (pré-vol), MORD, AUTRE-CAUSE, AUTRE-BRAS, PAS-ABANDON, PLANTAGE."""
    if "Traceback" in sortie:
        return "PLANTAGE", "une trace Python : l'outil a levé, il n'a pas jugé"
    manques = [l.strip() for l in sortie.splitlines() if l.startswith("   ✗ ")]
    ctx = next((l for l in sortie.splitlines() if l.startswith("   ") and " contextes " in l[:25]), None)
    if cause is None:
        ok = code == 0 and not manques and ctx is not None and ctx.startswith("   ✓ ")
        return ("VERT" if ok else "ROUGE"), f"code {code} · bras manqués {len(manques)} · contextes {'présent' if ctx else 'ABSENT'}"
    if code != 2 or "ABANDON : un bras de la calibration manque son verdict (contextes)" not in sortie:
        return "PAS-ABANDON", f"code {code} (attendu 2), ligne d'ABANDON nommant (contextes) absente"
    if len(manques) != 1 or not manques[0].startswith("✗ contextes"):
        return "AUTRE-BRAS", f"bras manqués : {[m[:20] for m in manques]}"
    if cause not in manques[0]:
        return "AUTRE-CAUSE", f"« ✗ contextes » ne porte pas « {cause} »"
    return "MORD", f"code 2 · « … {cause} » · ABANDON (contextes)"


# ── CALIBRATION DU LECTEUR, à chaque lancement (D286) : formes RELEVÉES sur la sortie réelle de l'outil (galop d'essai du 07/12/2026).
_OK = "   ✓ motifs          11 sur 11\n"
_CTX_OK = "   ✓ contextes       … recherches lancées 1 (attendu 1) · fichiers suivis hors preuves 76 (attendu ≥ 1)\n"
_CTX_KO = "   ✗ contextes       … recherches lancées 2 (attendu 1) · fichiers suivis hors preuves 76 (attendu ≥ 1)\n"
_AB = "ABANDON : un bras de la calibration manque son verdict (contextes) — rien n'est audité\n"
CALIBRATION = [
    ("pré-vol sain", 0, _OK + _CTX_OK, None, "VERT"),
    ("pré-vol sans le bras contextes", 0, _OK, None, "ROUGE"),
    ("morsure par la cause attendue", 2, _OK + _CTX_KO + _AB, "recherches lancées 2 (attendu 1)", "MORD"),
    ("bon bras, mauvaise cause", 2, _OK + _CTX_KO + _AB, "recherches lancées 0 (attendu 1)", "AUTRE-CAUSE"),
    ("un autre bras manque aussi", 2, "   ✗ motifs          10 sur 11\n" + _CTX_KO + "ABANDON : … (motifs, contextes)\n",
     "recherches lancées 2 (attendu 1)", "PAS-ABANDON"),
    ("code 0 malgré la ligne", 0, _OK + _CTX_KO, "recherches lancées 2 (attendu 1)", "PAS-ABANDON"),
    ("trace Python", 1, "Traceback (most recent call last):\nNameError\n", "recherches lancées 2 (attendu 1)", "PLANTAGE"),
]


def calibrer() -> bool:
    manques = 0
    for nom, code, texte, cause, attendu in CALIBRATION:
        verdict, _ = lire(code, texte, cause)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    print(f"  calibration : {len(CALIBRATION)} bras · {manques} manqué(s) (attendu 0)")
    return manques == 0


def _ecrire_manifeste(actions: list) -> None:
    os.makedirs(SAUVEGARDE, exist_ok=True)
    io.open(MANIFESTE, "w", encoding="utf-8", newline="").write(json.dumps(actions, ensure_ascii=False))


def _defaire(actions: list) -> None:
    for action in reversed(actions):
        io.open(action["chemin"], "w", encoding="utf-8", newline="").write(action["contenu"])


def restaurer_si_interrompu() -> None:
    if os.path.isfile(MANIFESTE):
        actions = json.load(io.open(MANIFESTE, encoding="utf-8"))
        _defaire(actions)
        print(f"↺ arbre restauré après une exécution interrompue ({len(actions)} fichier(s)).")
    shutil.rmtree(SAUVEGARDE, ignore_errors=True)


def verifier_arbre(moment: str) -> bool:
    src = io.open(OUTIL, encoding="utf-8", newline="").read()
    ecarts = [f"{c['libelle'][:5]} : ancre ×{src.count(c['avant'])}, marqueur ×{src.count(c['apres'])}"
              for c in CIBLES if src.count(c["avant"]) != 1 or src.count(c["apres"]) != 0]
    if ecarts:
        print(f"✗ ARBRE NON CONFORME {moment} : " + " ; ".join(ecarts))
        return False
    return True


def main() -> int:
    restaurer_si_interrompu()
    if not calibrer():
        print("✗ ABANDON : le lecteur manque un bras de sa calibration — rien n'est mesuré.")
        return 2
    if not verifier_arbre("AU DÉPART"):
        return 2
    os.makedirs(JOURNAUX, exist_ok=True)
    print(f"cibles : {len(CIBLES)} déclarées · {len(CIBLES)} jouées · 0 hors exécution")

    code, sortie = lancer()
    io.open(os.path.join(JOURNAUX, "prevol.log"), "w", encoding="utf-8").write(sortie)
    verdict, detail = lire(code, sortie, None)
    if verdict != "VERT":
        print(f"✗ PRÉ-VOL : {verdict} — {detail}")
        print(sortie[-2000:])
        return 2
    print(f"  pré-vol : {detail}")

    mordu, muettes, erreurs = 0, [], []
    for cible in CIBLES:
        source = io.open(OUTIL, encoding="utf-8", newline="").read()
        ancre_avant, marque_avant = source.count(cible["avant"]), source.count(cible["apres"])
        if ancre_avant != 1:
            print(f"✗ {cible['libelle']}\n   ERREUR DE SCRIPT : {ancre_avant} occurrence(s), 1 attendue dans {OUTIL}")
            erreurs.append(cible["libelle"])
            break
        mute = source.replace(cible["avant"], cible["apres"])
        if (mute.count(cible["avant"]), mute.count(cible["apres"])) != (0, marque_avant + 1):
            print(f"✗ {cible['libelle']}\n   MUTATION NON POSÉE")
            erreurs.append(cible["libelle"])
            break
        annuler = [{"chemin": OUTIL, "contenu": source}]
        _ecrire_manifeste(annuler)
        io.open(OUTIL, "w", encoding="utf-8", newline="").write(mute)
        try:
            code, sortie = lancer()
        finally:
            _defaire(annuler)
            shutil.rmtree(SAUVEGARDE, ignore_errors=True)
        ident = cible["libelle"].split(".")[0]
        io.open(os.path.join(JOURNAUX, f"{ident}.log"), "w", encoding="utf-8").write(sortie)
        verdict, detail = lire(code, sortie, cible["cause"])
        posee = f"ancre 1→0 · marqueur {marque_avant}→{marque_avant + 1}"
        if verdict == "MORD":
            mordu += 1
            print(f"✓ {cible['libelle']}\n   {posee} · {detail}")
        else:
            muettes.append(cible["libelle"])
            print(f"✗ {cible['libelle']}\n   {posee} · {verdict} — {detail}")

    conforme = verifier_arbre("À L'ARRIVÉE")
    print(f"\n{mordu} garde(s) mordue(s) sur {len(CIBLES)} cible(s) jouée(s) · 0 non mesurée(s) (attendu : {len(CIBLES)} sur {len(CIBLES)})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
