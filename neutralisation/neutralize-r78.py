#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 78 (D376) : MFA-4, les écrans de la MFA d'un administrateur (le code, l'inscription, les dix codes de secours), rendus par la page de connexion, et le drapeau qui devient utilisable.

Ce que le lot ajoute, et que chaque cible neutralise (`docs/preuves/D376/modes-de-defaillance.md`, colonne « cible ») :
  · l'environnement de l'API : la première constante levée, la SECONDE (`ADMIN_MFA_STEPUP_AVAILABLE`) qui garde la production fermée jusqu'à MFA-5, son refus qui nomme MFA-5 et D-7 (V-1 à V-6) ;
  · les modules purs de l'étape : la règle de saisie d'un code (chiffres arabo-indiens, schéma partagé), le classement d'une erreur (refus / limite de débit / panne) (I-1 à I-5, X-1 à X-5) ;
  · les quatre écrans : le code de connexion, le code d'inscription, la clé et le premier code (jamais dans un attribut), les dix codes de secours (S-1 à S-13, C-1 à C-4, E-1 à E-7, B-1 à B-5) ;
  · le flux (R-8 : la session n'est PAS adoptée à `confirm`, elle l'est à « Je les ai notés » ou au démontage, une fois ; vol unique ; trois textes pour trois échecs ; `lang=fr` `dir=ltr`) (F-1 à F-15) ;
  · le contexte (SEUL lui adopte ; `confirm` n'adopte pas ; `login()` inchangé) et la page de connexion (elle ne fait que router) (K-1 à K-9, L-1 à L-3) ;
  · les gardes de SOURCE (un seul fichier lit les codes de secours et la clé, aucun crochet à l'écran des codes, aucun stockage, français seul) et les textes (G-1 à G-7, T-1 à T-5) ;
  · l'e2e (`--e2e`) : l'API qui tourne drapeau levé, R-8 et `StrictMode` dans un vrai navigateur (Z-1 à Z-5).
Usage, depuis la RACINE du monorepo (depuis `C:\\…` MAJUSCULE sur Windows : vitest lancé depuis `c:` minuscule charge React deux fois, D360) :
    python3 neutralisation/neutralize-r78.py                  # les cibles unitaires (aucune base) — les cibles e2e sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r78.py --e2e            # + l'e2e (Docker Desktop ET zwadj-db lancés, ports 3100/3101/5273 libres)
    R78_DECOUVERTE=1 python3 neutralisation/neutralize-r78.py --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » est une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Playwright (D323) : une assertion web-first qui expire EST un échec d'assertion si le bloc lu montre `expect(`.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R78_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON sur la plage CLOSE du lot (`52a9c7f` → le commit de l'e2e, S-373) — chaque fichier de la plage est un fichier de la TABLE d'ouverture
(`docs/preuves/D376/table-ouverture.md`), ou une pièce de `docs/preuves/D376/` : aucune migration, aucune ligne d'`apps/client`, aucun contrat neuf.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) le FOCUS d'un écran à son ouverture (aucun test ne le mesure : limite écrite) ; (2) les limites de débit de l'e2e (MF-26 : `THROTTLE_MFA_*` à 10 000) — leur
retrait ne se voit que sur la suite entière, par un 429 dans son journal, jamais sur la seule spec du lot ; (3) la mise en page (CSS) et le comportement d'un lecteur d'écran ou d'une application d'authentification réels (gestes de Ko) ;
(4) le coût d'une lecture de l'interface par un humain : les textes français ne sont relus par personne.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r78.py` (lui-même copié de `neutralize-r76.py`, de `neutralize-r74.py`, de `neutralize-r72.py`, de
`neutralize-r43.py`) — seuls changent le jeu de cibles, la table des mesures, le contrôle de périmètre et la mention de la plage.
"""

import hashlib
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

# ⛔ LA PREMIÈRE LIGNE DE LA SORTIE : l'empreinte du fichier qui joue la passe.
EMPREINTE_HARNAIS = hashlib.sha256(open(__file__, "rb").read()).hexdigest()
print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")

SAUVEGARDE = ".neutralisation-r78"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r78")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R78_DECOUVERTE") == "1"
# `R78_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R78_FILTRE", "").split(",") if p]
# `R78_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R78_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


MESURES = {
    # ── unitaires : l'environnement de l'API (la seconde constante), l'étape MFA de l'application Pro (les modules purs, les écrans, le flux, la page de connexion, le contexte, les textes, la garde de SOURCE).
    "env": _vitest("@zwadj/api", "src/config/env.spec.ts"),
    "input": _vitest("@zwadj/pro", "src/admin/mfa/mfa-input.test.ts"),
    "errors": _vitest("@zwadj/pro", "src/admin/mfa/mfa-errors.test.ts"),
    "verify": _vitest("@zwadj/pro", "src/admin/mfa/mfa-verify-screen.test.tsx"),
    "enroll": _vitest("@zwadj/pro", "src/admin/mfa/mfa-enroll-screens.test.tsx"),
    "codes": _vitest("@zwadj/pro", "src/admin/mfa/mfa-backup-codes-screen.test.tsx"),
    "flow": _vitest("@zwadj/pro", "src/admin/mfa/mfa-flow.test.tsx"),
    "login-page": _vitest("@zwadj/pro", "src/auth/login-page-mfa.test.tsx"),
    "context": _vitest("@zwadj/pro", "src/auth/auth-context-mfa.test.tsx"),
    "source": _vitest("@zwadj/pro", "src/admin/mfa/mfa-source-guard.test.ts"),
    "texts": _vitest("@zwadj/pro", "src/admin/admin-texts.test.ts"),
    # ── l'e2e (`--e2e`) : la spec du lot, dans un vrai navigateur, serveurs de DÉVELOPPEMENT (`StrictMode`), PostgreSQL réel (la base e2e jetable).
    "e2e-r78": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r78-mfa-admin.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = set()
MESURES_E2E = {"e2e-r78"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

ENV = "apps/api/src/config/env.ts"
CONFIG_E2E = "e2e/playwright.config.ts"
D = "apps/pro/src/admin/mfa/"
INPUT = D + "mfa-input.ts"
ERRORS = D + "mfa-errors.ts"
VERIFY = D + "mfa-verify-screen.tsx"
ECODE = D + "mfa-enroll-code-screen.tsx"
ESECRET = D + "mfa-enroll-secret-screen.tsx"
CODES = D + "mfa-backup-codes-screen.tsx"
FLOW = D + "mfa-flow.tsx"
CONTEXTE = "apps/pro/src/auth/auth-context.tsx"
LOGINPAGE = "apps/pro/src/auth/login-page.tsx"
TEXTES = "apps/pro/src/admin/admin-texts.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"
# Les titres RELEVÉS (R78_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.
TITRES_RELEVES: dict[str, str] = {
    "V-1:env": "⛔ Rang 78 (D376, R-1, MF-19) — ",
    "V-2:env": "⛔ Rang 78 (D376, R-1, MF-19) — ",
    "V-3:env": "⛔ Rang 78 (D376, R-1, MF-19) — ",
    "V-4:env": "⛔ Rang 78 (D376, MF-20) — MFA-4 a r",
    "V-5:env": "⛔ Rang 78 (D376, R-1, MF-19) — ",
    "V-6:env": "⛔ Rang 78 (D376, R-1, MF-19) — ",
    "I-1:input": "les dix chiffres arabo-indiens et les dix étendus donnent ",
    "I-2:input": "les dix chiffres arabo-indiens et les dix étendus donnent ",
    "I-3:input": "une saisie vide ou faite d'espaces : « required » (la clé ",
    "I-4:input": "une saisie valide rend la valeur CONVERTIE, jamais rognée ",
    "I-5:input": "une saisie plus longue que ce que les schémas admettent : ",
    "X-1:errors": "MF-11 — un 429 est « rate-limited » (le code que le client",
    "X-2:errors": "MF-10 — un 401 MFA_INVALID est « refused » : jamais une pa",
    "X-3:errors": "un 400 (le serveur a rejeté la FORME de la saisie) est « r",
    "X-4:errors": "MF-12 — le réseau coupé, un 5xx et une erreur que rien ne ",
    "X-5:errors": "un 401 d'un AUTRE code n'est pas un refus de code : c'est ",
    "S-1:verify": "MF-17 — le champ : `autoComplete=one-time-code`, `dir=ltr`",
    "S-2:verify": "MF-17 — le champ : `autoComplete=one-time-code`, `dir=ltr`",
    "S-3:verify": "MF-17 — le champ : `autoComplete=one-time-code`, `dir=ltr`",
    "S-4:verify": "le formulaire est `noValidate` (D32 : jamais la validation",
    "S-5:verify": "MF-8 — pendant l'envoi : le bouton est désactivé et dit « ",
    "S-6:verify": "une saisie vide : RIEN n'est envoyé, et le champ dit « req",
    "S-7:verify": "MF-16 — un code collé en chiffres arabo-indiens part en ch",
    "S-8:flow": "MF-10 — un 401 MFA_INVALID : « code refusé » (le texte qui",
    "S-9:verify": "MF-10 et MF-13 — le texte d'erreur reçu est affiché tel qu",
    "S-10:verify": "« Revenir à la connexion » est offert et appelle `onBack` ",
    "S-11:verify": "MF-8 — pendant l'envoi : le bouton est désactivé et dit « ",
    "S-12:verify": "MF-17 — le champ : `autoComplete=one-time-code`, `dir=ltr`",
    "S-13:verify": "une saisie vide : RIEN n'est envoyé, et le champ dit « req",
    "C-1:enroll": "une saisie vide n'envoie rien et dit « required » ; une sa",
    "C-3:enroll": "le refus reçu est affiché tel quel ; pendant l'envoi le bo",
    "C-4:enroll": "le champ : `dir=ltr`, `required`, texte, AUCUN `maxLength`",
    "E-1:enroll": "MF-6 — AUCUN attribut ne porte la clé ni le lien : pas de ",
    "E-2:enroll": "MF-6 — AUCUN attribut ne porte la clé ni le lien : pas de ",
    "E-3:enroll": "la clé groupée par quatre et le lien sont affichés en TEXT",
    "E-4:enroll": "le premier code : `autoComplete=one-time-code`, `dir=ltr`,",
    "E-6:enroll": "le refus reçu est affiché ; pendant l'envoi le bouton est ",
    "E-7:enroll": "le refus reçu est affiché ; pendant l'envoi le bouton est ",
    "B-1:codes": "MF-5 — les dix codes sont à l'écran, UN par élément de lis",
    "B-2:codes": "MF-13 (S-467) — l'écran dit qu'on attendra le code SUIVANT",
    "B-3:codes": "MF-13 (S-467) — l'écran dit qu'on attendra le code SUIVANT",
    "B-4:codes": "aucun des dix codes n'est dans un ATTRIBUT du document ren",
    "B-5:codes": "le clic appelle `onAcknowledge` UNE fois",
    "F-1:login-page": "R-8 de bout en bout — l'inscription : après `confirm` la p",
    "F-1:flow": "R-8 (MF-2) — après `confirm` : les DIX codes sont à l'écra",
    "F-2:flow": "MF-3 (S-335) — QUITTER l'écran pendant que les codes sont ",
    "F-3:login-page": "R-8 de bout en bout — l'inscription : après `confirm` la p",
    "F-3:flow": "R-8 — « Je les ai notés » ADOPTE la session et prévient l'",
    "F-4:flow": "MF-3 — démonter AVANT `confirm` (l'écran du code, de la cl",
    "F-5:flow": "MF-8 — un double envoi PENDANT l'attente n'appelle `verify",
    "F-6:flow": "MF-11 — un 429 se lit « trop de tentatives », JAMAIS « cod",
    "F-7:flow": "MF-10 — un 401 MFA_INVALID : « code refusé » (le texte qui",
    "F-8:flow": "un code accepté : `verifyMfa` reçoit le jeton de défi ET l",
    "F-9:flow": "un code accepté : `verifyMfa` reçoit le jeton de défi ET l",
    "F-10:login-page": "S-483 (MF-18) — sur la page ARABE, l'étape reste en FRANÇA",
    "F-10:flow": "l'étape est en FRANÇAIS SEUL, de gauche à droite : le cont",
    "F-11:flow": "l'étape est en FRANÇAIS SEUL, de gauche à droite : le cont",
    "F-12:flow": "le code d'inscription ouvre `enrollStart` (avec le jeton d",
    "F-13:flow": "R-8 — « Je les ai notés » ADOPTE la session et prévient l'",
    "F-14:flow": "le code d'inscription ouvre `enrollStart` (avec le jeton d",
    "F-15:flow": "R-8 (MF-2) — après `confirm` : les DIX codes sont à l'écra",
    "K-1:context": "R-8 — enrollConfirm N'ADOPTE PAS la session : les dix code",
    "K-2:context": "S-482 — la réponse de enrollConfirm rendue à l'appelant ne",
    "K-3:context": "verifyMfa ADOPTE la session (comme le login) : connecté, e",
    "K-4:context": "beginLogin rend la réponse BRUTE : sur un DÉFI, rien n'est",
    "K-5:context": "beginLogin sur une SESSION l'adopte comme `login` : connec",
    "K-6:context": "S-484 — un client qui ne porte pas les trois appels MFA (u",
    "K-7:context": "un DÉFI : le fournisseur reste anonyme, sans utilisateur, ",
    "K-8:context": "S-484 — un client qui ne porte pas les trois appels MFA (u",
    "K-9:context": "beginLogin sur une SESSION l'adopte comme `login` : connec",
    "L-1:login-page": "MF-14 — « Revenir à la connexion » rend le FORMULAIRE, mot",
    "L-2:login-page": "MF-1 — un défi VERIFY : l'étape du code est rendue, la pag",
    "L-3:login-page": "MF-14 — « Revenir à la connexion » rend le FORMULAIRE, mot",
    "G-1:source": "aucune source de l'administration n'écrit dans un stockage",
    "G-2:source": "`backupCodes` n'est nommé, dans l'administration, que par ",
    "G-3:source": "ni état, ni référence, ni effet, ni contexte, ni routage, ",
    "G-4:source": "aucune source de l'étape n'importe i18next ni ne lit un ca",
    "G-5:source": "aucun libellé français en dur dans un `.tsx` de l'étape (h",
    "G-6:source": "le jeton de défi n'est nommé ni par le contexte ni par un ",
    "G-7:source": "la page de connexion ne lit PAS `admin-texts` : ce module ",
    "T-1:texts": "MF-13 (S-467) — le refus d'un code dit d'attendre le code ",
    "T-2:texts": "MF-13 (S-467) — le refus d'un code dit d'attendre le code ",
    "T-3:texts": "D217 — un refus, une limite de débit et une panne ont TROI",
    "T-4:texts": "aucun texte ne propose « copier » ni « imprimer » les code",
    "T-5:texts": "D217 — un refus, une limite de débit et une panne ont TROI",
    # C-2 et E-5 : les deux tests ajoutés après la découverte (commit `9e4bd4a`) ; titres relevés par `R78_DECOUVERTE=1 R78_FILTRE="C-2.,E-5."`.
    "C-2:enroll": "MF-8 — pendant l'envoi, un second envoi n'appelle RIEN (le rejeu d'un code d'ins",
    "E-5:enroll": "MF-8 — pendant l'envoi, un second envoi du premier code n'appelle RIEN",
    # les cinq cibles e2e : titres relevés dans les journaux de la découverte (`.neutralisation-journaux/r78/Z-n-e2e-r78.log`), un test dont le bloc d'erreur montre `expect(` (D323).
    "Z-1:e2e-r78": "E-1 : l'inscription par l'écran",
    "Z-2:e2e-r78": "E-1 : l'inscription par l'écran",
    "Z-3:e2e-r78": "E-1 : l'inscription par l'écran",
    "Z-4:e2e-r78": "E-2 : la connexion avec un code",
    "Z-5:e2e-r78": "E-3 : un code faux",
}


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R78_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 78, D376) — `docs/preuves/D376/modes-de-defaillance.md`, colonne « cible » ; les titres se RELÈVENT par `R78_DECOUVERTE=1` ═══
# ── V — l'environnement de l'API : la production reste fermée par la SECONDE constante (MF-19, MF-20, R-1).
cible("V-1. ⛔ la seconde constante redevient `false` : la production refuserait de démarrer alors que MFA-5 existe (MF-19, réorientée au rang 79 : MFA-5 la lève)", ENV,
      'export const ADMIN_MFA_STEPUP_AVAILABLE = true;', 'export const ADMIN_MFA_STEPUP_AVAILABLE = false;', {"env": T("V-1:env")})
cible("V-2. ⛔ le refus de la production ne dépend plus de la seconde constante (MF-19)", ENV,
      'parsed.data.NODE_ENV === "production" && !(options.mfaStepupAvailable ?? ADMIN_MFA_STEPUP_AVAILABLE)', 'parsed.data.NODE_ENV === "production" && false', {"env": T("V-2:env")})
cible("V-3. ⛔ une option absente retombe sur « fermé » au lieu de la constante (MF-19, réorientée au rang 79 : la constante vaut `true`, « admis » en serait la même valeur — mutation équivalente retirée)", ENV,
      'options.mfaStepupAvailable ?? ADMIN_MFA_STEPUP_AVAILABLE)) {', 'options.mfaStepupAvailable ?? false)) {', {"env": T("V-3:env")})
cible("V-4. ⛔ la première constante redevient `false` : le drapeau n'est plus admissible (MF-20)", ENV,
      'export const ADMIN_MFA_ENFORCEMENT_AVAILABLE = true;', 'export const ADMIN_MFA_ENFORCEMENT_AVAILABLE = false;', {"env": T("V-4:env")})
cible("V-5. ⛔ le refus de la production ne nomme plus MFA-5", ENV,
      'La production ne démarre pas : MFA-5 (le code', 'La production ne démarre pas : MFA-9 (le code', {"env": T("V-5:env")})
cible("V-6. ⛔ le refus de la production ne nomme plus D-7", ENV,
      'La MFA bloque tout déploiement (D-7).', 'La MFA bloque tout déploiement (D-9).', {"env": T("V-6:env")})

# ── I — la règle de saisie d'un code (MF-16).
cible("I-1. ⛔ les chiffres arabo-indiens ne sont plus convertis (MF-16)", INPUT,
      'return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);', 'return chiffre;', {"input": T("I-1:input")})
cible("I-2. ⛔ les chiffres arabo-indiens ÉTENDUS sont convertis avec le décalage des autres (MF-16)", INPUT,
      'code >= 0x06f0 ? code - 0x06f0 : code - 0x0660', 'code >= 0x06f1 ? code - 0x06f0 : code - 0x0660', {"input": T("I-2:input")})
cible("I-3. ⛔ une saisie vide ne se dit plus « required » (MF-16)", INPUT,
      'return { ok: false, problem: valeur.trim().length === 0 ? "required" : "invalid" };', 'return { ok: false, problem: "invalid" };', {"input": T("I-3:input")})
cible("I-4. ⛔ la valeur rendue n'est plus la saisie CONVERTIE (MF-16)", INPUT,
      'return { ok: true, value: valeur };', 'return { ok: true, value: saisie };', {"input": T("I-4:input")})
cible("I-5. ⛔ la borne du schéma PARTAGÉ n'est plus appliquée (D55 : une saisie trop longue passe)", INPUT,
      'if (SCHEMAS[champ].safeParse(valeur).success)', 'if (valeur.trim().length > 0)', {"input": T("I-5:input")})

# ── X — le classement d'une erreur : un refus, une limite de débit et une panne ne se lisent jamais l'un comme l'autre (MF-10 à MF-12, D217).
cible("X-1. ⛔ un 429 se lit « panne » (MF-11)", ERRORS,
      'if (erreur.status === 429) return "rate-limited";', 'if (erreur.status === 429) return "unavailable";', {"errors": T("X-1:errors")})
cible("X-2. ⛔ un 401 MFA_INVALID se lit « panne » (MF-10)", ERRORS,
      'if (erreur.status === 401 && erreur.code === AuthErrorCode.MFA_INVALID) return "refused";', 'if (erreur.status === 401 && erreur.code === AuthErrorCode.MFA_INVALID) return "unavailable";', {"errors": T("X-2:errors")})
cible("X-3. ⛔ un 400 se lit « panne » (la forme rejetée se ressaisit)", ERRORS,
      'if (erreur.status === 400) return "refused";', 'if (erreur.status === 400) return "unavailable";', {"errors": T("X-3:errors")})
cible("X-4. ⛔ une erreur qu'on ne reconnaît pas se lit « refus » (MF-12)", ERRORS,
      '  return "unavailable";', '  return "refused";', {"errors": T("X-4:errors")})
cible("X-5. ⛔ tout 401 se lit « refus de code » (un autre code d'erreur n'est pas un refus de code)", ERRORS,
      'erreur.status === 401 && erreur.code === AuthErrorCode.MFA_INVALID', 'erreur.status === 401 && erreur.code !== undefined', {"errors": T("X-5:errors")})

# ── S — l'écran du code de connexion (MF-8, MF-10, MF-16, MF-17).
cible("S-1. ⛔ le champ du code perd `autoComplete=one-time-code` (MF-17)", VERIFY,
      '            autoComplete="one-time-code"', '            autoComplete="off"', {"verify": T("S-1:verify")})
cible("S-2. ⛔ le champ du code n'est plus de gauche à droite (MF-17)", VERIFY,
      '            dir="ltr"', '            dir="auto"', {"verify": T("S-2:verify")})
cible("S-3. ⛔ le champ du code reçoit un `maxLength` : un collage long serait rogné AVANT la règle (D325)", VERIFY,
      'name="mfa-code"', 'name="mfa-code" maxLength={6}', {"verify": T("S-3:verify")}, "insertion")
cible("S-4. ⛔ le formulaire n'est plus `noValidate` (D32)", VERIFY,
      '<form className="form" onSubmit={envoyer} noValidate>', '<form className="form" onSubmit={envoyer}>', {"verify": T("S-4:verify")})
cible("S-5. ⛔ un envoi pendant l'attente n'est plus écarté (MF-8)", VERIFY,
      'if (submitting) return;', 'if (false) return;', {"verify": T("S-5:verify")})
cible("S-6. ⛔ une saisie vide est envoyée (MF-16)", VERIFY,
      'if (!verdict.ok) {', 'if (false) {', {"verify": T("S-6:verify")})
cible("S-7. ⛔ l'écran envoie la saisie BRUTE, pas la saisie convertie (MF-16)", VERIFY,
      'onSubmit(verdict.value);', 'onSubmit(saisie);', {"verify": T("S-7:verify")})
cible("S-8. ⛔ un refus de l'appelant ne vide plus le champ (MF-10)", VERIFY,
      'setSaisie("");', 'setSaisie(saisie);', {"flow": T("S-8:flow")})
cible("S-9. ⛔ le texte d'erreur de l'appelant n'est plus affiché (MF-10, MF-13)", VERIFY,
      '<FormError message={erreurChamp === undefined ? error : null} />', '<FormError message={null} />', {"verify": T("S-9:verify")})
cible("S-10. ⛔ « Revenir à la connexion » ne fait plus rien (MF-14)", VERIFY,
      'onClick={onBack}', 'onClick={() => undefined}', {"verify": T("S-10:verify")})
cible("S-11. ⛔ le bouton ne dit plus « Vérification… » pendant l'envoi (MF-8)", VERIFY,
      '{submitting ? T.verify.submitting : T.verify.submit}', '{T.verify.submit}', {"verify": T("S-11:verify")})
cible("S-12. ⛔ le champ du code n'est plus `required` (D32)", VERIFY,
      'required={required}', 'required={false}', {"verify": T("S-12:verify")})
cible("S-13. ⛔ le champ en erreur n'est plus `aria-invalid` (accessibilité)", VERIFY,
      'aria-invalid={invalid || undefined}', 'aria-invalid={undefined}', {"verify": T("S-13:verify")})

# ── C — l'écran du code d'inscription.
cible("C-1. ⛔ le code d'inscription part BRUT, pas converti (MF-16)", ECODE,
      'onSubmit(verdict.value);', 'onSubmit(saisie);', {"enroll": T("C-1:enroll")})
cible("C-2. ⛔ un envoi du code d'inscription pendant l'attente n'est plus écarté (MF-8)", ECODE,
      'if (submitting) return;', 'if (false) return;', {"enroll": T("C-2:enroll")})
cible("C-3. ⛔ le refus du code d'inscription n'est plus affiché (MF-10)", ECODE,
      '<FormError message={erreurChamp === undefined ? error : null} />', '<FormError message={null} />', {"enroll": T("C-3:enroll")})
cible("C-4. ⛔ le champ du code d'inscription n'est plus `required` (D32)", ECODE,
      'required={required}', 'required={false}', {"enroll": T("C-4:enroll")})

# ── E — l'écran de la clé et du premier code (MF-6).
cible("E-1. ⛔ la CLÉ passe dans un attribut du document (MF-6 : un second lieu du secret)", ESECRET,
      'data-mfa-key=""', 'data-mfa-key={secret}', {"enroll": T("E-1:enroll")})
cible("E-2. ⛔ le LIEN passe dans un attribut du document (MF-6)", ESECRET,
      'data-mfa-link=""', 'data-mfa-link="" title={otpauthUrl}', {"enroll": T("E-2:enroll")}, "insertion")
cible("E-3. ⛔ la clé n'est plus de gauche à droite (D325)", ESECRET,
      '<p className="mfa-secret-value" dir="ltr" data-mfa-key="">', '<p className="mfa-secret-value" dir="auto" data-mfa-key="">', {"enroll": T("E-3:enroll")})
cible("E-4. ⛔ le premier code part BRUT, pas converti (MF-16)", ESECRET,
      'onSubmit(verdict.value);', 'onSubmit(saisie);', {"enroll": T("E-4:enroll")})
cible("E-5. ⛔ un envoi du premier code pendant l'attente n'est plus écarté (MF-8)", ESECRET,
      'if (submitting) return;', 'if (false) return;', {"enroll": T("E-5:enroll")})
cible("E-6. ⛔ le refus du premier code n'est plus affiché (MF-10)", ESECRET,
      '<FormError message={erreurChamp === undefined ? error : null} />', '<FormError message={null} />', {"enroll": T("E-6:enroll")})
cible("E-7. ⛔ le bouton de confirmation ne dit plus « Confirmation… » pendant l'envoi (MF-8)", ESECRET,
      '{submitting ? T.enroll.confirmSubmitting : T.enroll.confirmSubmit}', '{T.enroll.confirmSubmit}', {"enroll": T("E-7:enroll")})

# ── B — l'écran des dix codes de secours (MF-5, MF-13).
cible("B-1. ⛔ un code de secours n'est plus de gauche à droite (D325)", CODES,
      '<li key={code} dir="ltr">', '<li key={code}>', {"codes": T("B-1:codes")})
cible("B-2. ⛔ l'écran des codes ne dit plus qu'on attendra le code SUIVANT (MF-13, S-467)", CODES,
      '<p>{T.codes.nextCodeNote}</p>', '{null}', {"codes": T("B-2:codes")})
cible("B-3. ⛔ l'écran des codes ne dit plus qu'ils ne seront plus affichés (MF-5)", CODES,
      '<p>{T.codes.notice}</p>', '{null}', {"codes": T("B-3:codes")})
cible("B-4. ⛔ chaque code passe dans un attribut du document (MF-5)", CODES,
      '<li key={code} dir="ltr"', '<li key={code} dir="ltr" title={code}', {"codes": T("B-4:codes")}, "insertion")
cible("B-5. ⛔ « Je les ai notés » ne fait plus rien (R-8)", CODES,
      'onClick={onAcknowledge}', 'onClick={() => undefined}', {"codes": T("B-5:codes")})

# ── F — le flux (R-8, MF-2 à MF-8, MF-10 à MF-12, MF-14, MF-18).
cible("F-1. ⛔ `confirm` ADOPTE la session aussitôt : la page de connexion partirait et démonterait les dix codes (R-8, MF-2)", FLOW,
      '      awaiting.current = confirmed.user;', '      adoptSession(confirmed.user);', {"flow": T("F-1:flow"), "login-page": T("F-1:login-page")})
cible("F-2. ⛔ quitter l'écran des codes n'adopte plus la session : les codes sont perdus ET la session aussi (MF-3, S-335)", FLOW,
      '      adoptRef.current(user);', '      void user;', {"flow": T("F-2:flow")})
cible("F-3. ⛔ « Je les ai notés » n'adopte plus la session (R-8)", FLOW,
      '    adoptSession(user);', '    void user;', {"flow": T("F-3:flow"), "login-page": T("F-3:login-page")})
cible("F-4. ⛔ la référence d'adoption est posée au MONTAGE : `StrictMode` adopterait avant la réponse (MF-4)", FLOW,
      'const awaiting = useRef<AuthUserDTO | null>(null);', 'const awaiting = useRef<AuthUserDTO | null>({ id: "d376" } as AuthUserDTO);', {"flow": T("F-4:flow")})
cible("F-5. ⛔ l'envoi n'est plus à vol unique (MF-8)", FLOW,
      'if (inFlight.current) return;', 'if (false) return;', {"flow": T("F-5:flow")})
cible("F-6. ⛔ un refus, une limite de débit et une panne se lisent tous « refus » (MF-11, MF-12, D217)", FLOW,
      'setFailure(kind === "refused" ? refusedText : kind === "rate-limited" ? T.rateLimited : T.unavailable);', 'setFailure(refusedText);', {"flow": T("F-6:flow")})
cible("F-7. ⛔ un refus ne vide plus le champ (MF-10)", FLOW,
      'if (kind === "refused") setResetCount((n) => n + 1);', 'if (false) setResetCount((n) => n + 1);', {"flow": T("F-7:flow")})
cible("F-8. ⛔ `verifyMfa` ne reçoit plus le jeton de défi (MF-7)", FLOW,
      'verifyMfa({ challengeToken: challenge.challengeToken, code })', 'verifyMfa({ challengeToken: "", code })', {"flow": T("F-8:flow")})
cible("F-9. ⛔ l'appelant n'est plus prévenu d'une vérification réussie", FLOW,
      '      onAuthenticated(user);', '      void user;', {"flow": T("F-9:flow")})
cible("F-10. ⛔ le conteneur n'est plus en français de gauche à droite (S-483, MF-18)", FLOW,
      'className="mfa-step" lang="fr" dir="ltr"', 'className="mfa-step" lang="ar" dir="rtl"', {"flow": T("F-10:flow"), "login-page": T("F-10:login-page")})
cible("F-11. ⛔ le conteneur perd son nom de région (S-483)", FLOW,
      'aria-label={T.regionLabel}', 'aria-label=""', {"flow": T("F-11:flow")})
cible("F-12. ⛔ la clé et le lien sont intervertis à l'affichage (MF-6)", FLOW,
      'secret: started.secret, otpauthUrl: started.otpauthUrl', 'secret: started.otpauthUrl, otpauthUrl: started.secret', {"flow": T("F-12:flow")})
cible("F-13. ⛔ « Je les ai notés » laisse les dix codes à l'écran (MF-5)", FLOW,
      '    setStep({ kind: "done" });', '    void 0;', {"flow": T("F-13:flow")})
cible("F-14. ⛔ `enrollStart` ne reçoit plus le code d'inscription saisi", FLOW,
      'enrollStart({ challengeToken: challenge.challengeToken, enrollmentCode })', 'enrollStart({ challengeToken: challenge.challengeToken, enrollmentCode: "" })', {"flow": T("F-14:flow")})
cible("F-15. ⛔ `enrollConfirm` ne reçoit plus le premier code saisi", FLOW,
      'enrollConfirm({ challengeToken: challenge.challengeToken, code })', 'enrollConfirm({ challengeToken: challenge.challengeToken, code: "" })', {"flow": T("F-15:flow")})

# ── K — le contexte : SEUL lui adopte une session ; `confirm` n'adopte pas ; `login()` est inchangé (S-482, S-484, S-485, R-5, R-8).
cible("K-1. ⛔ le contexte ADOPTE la session à `enrollConfirm` (R-8)", CONTEXTE,
      'const confirmed = await mfa.enrollConfirm(input);', 'const confirmed = await mfa.enrollConfirm(input);\n      adoptSession(confirmed.user);', {"context": T("K-1:context")}, "insertion")
cible("K-2. ⛔ le contexte rend à l'appelant la réponse ENTIÈRE de `confirm`, jeton d'accès compris (S-482)", CONTEXTE,
      'return { user: confirmed.user, backupCodes: confirmed.backupCodes };', 'return confirmed;', {"context": T("K-2:context")})
cible("K-3. ⛔ `verifyMfa` du contexte n'adopte plus la session", CONTEXTE,
      'adoptSession(session.user);', 'void session;', {"context": T("K-3:context")})
cible("K-4. ⛔ `beginLogin` ADOPTE un défi : un administrateur sans second facteur serait « connecté » (MF-1)", CONTEXTE,
      'if (isMfaChallenge(outcome)) return outcome;', 'if (isMfaChallenge(outcome)) { adoptSession(outcome as never); return outcome; }', {"context": T("K-4:context")})
cible("K-5. ⛔ `beginLogin` n'adopte plus une SESSION", CONTEXTE,
      'adoptSession(outcome.user);', 'void outcome;', {"context": T("K-5:context")})
cible("K-6. ⛔ un client sans les appels MFA ne lève plus l'erreur nommée (S-484)", CONTEXTE,
      'if (typeof mfa.verifyMfa !== "function") throw new Error(MFA_CLIENT_MISSING);', 'if (false) throw new Error(MFA_CLIENT_MISSING);', {"context": T("K-6:context")})
cible("K-7. ⛔ `login()` d'un PRO adopte un défi au lieu de lever (R-5)", CONTEXTE,
      'const session = requireSession(await api.login(input));', 'const session = (await api.login(input)) as never;', {"context": T("K-7:context")})
cible("K-8. ⛔ l'erreur nommée « mfa-client-missing » change de nom (S-484)", CONTEXTE,
      'const MFA_CLIENT_MISSING = "mfa-client-missing";', 'const MFA_CLIENT_MISSING = "autre";', {"context": T("K-8:context")})
cible("K-9. ⛔ `adoptSession` n'adopte plus l'utilisateur (S-485)", CONTEXTE,
      '    setUser(next);\n    setStatus("authenticated");', '    setUser(next);\n    void 0;', {"context": T("K-9:context")})

# ── L — la page de connexion : elle ne fait que ROUTER (S-481).
cible("L-1. ⛔ le mot de passe est gardé quand l'étape MFA s'ouvre (le formulaire revient avec lui)", LOGINPAGE,
      'setPassword("");', 'setPassword(password);', {"login-page": T("L-1:login-page")})
cible("L-2. ⛔ un défi n'ouvre plus l'étape MFA (la page l'ignore)", LOGINPAGE,
      'if (isMfaChallenge(outcome)) {', 'if (false) {', {"login-page": T("L-2:login-page")})
cible("L-3. ⛔ « Revenir à la connexion » n'oublie plus le défi (MF-14)", LOGINPAGE,
      'onBack={() => setChallenge(null)}', 'onBack={() => undefined}', {"login-page": T("L-3:login-page")})
# L-4 RETIRÉE, PAR ÉCRIT (mutation ÉQUIVALENTE, mesurée à la découverte : VERT) : la destination d'un administrateur est aussi celle que `RedirectIfSession` impose à toute session ouverte sous la page de connexion ;
# `destination()` ne décide donc de rien de visible tant que ce garde existe — la mutation « le navigate explicite va ailleurs » ne change aucun comportement observable (D325 : une mutation équivalente se retire avec sa preuve).

# ── G — les gardes de SOURCE (R-2, MF-5 à MF-7, MF-17, D-2).
cible("G-1. ⛔ le flux écrit dans un stockage (MF-5, MF-6, MF-7)", FLOW,
      'import "../admin.css";', 'import "../admin.css";\nlocalStorage.setItem("d376", "x");', {"source": T("G-1:source")}, "insertion")
cible("G-2. ⛔ un SECOND fichier lit les codes de secours (R-2)", VERIFY,
      'const T = ADMIN_TEXTS.mfa;', 'const T = ADMIN_TEXTS.mfa;\nconst d376 = (r: { backupCodes: string[] }) => r.backupCodes;', {"source": T("G-2:source")}, "insertion")
cible("G-3. ⛔ l'écran des codes a un crochet d'état (ME-1, patron de D359)", CODES,
      'import { ADMIN_TEXTS } from "../admin-texts";', 'import { useState } from "react";\nimport { ADMIN_TEXTS } from "../admin-texts";', {"source": T("G-3:source")}, "insertion")
cible("G-4. ⛔ le flux importe i18next : l'étape cesse d'être en français seul (D-2, S-421)", FLOW,
      'import { ADMIN_TEXTS } from "../admin-texts";', 'import { useTranslation } from "react-i18next";\nimport { ADMIN_TEXTS } from "../admin-texts";', {"source": T("G-4:source")}, "insertion")
cible("G-5. ⛔ un libellé français en dur dans un écran (D-2)", VERIFY,
      '<h1>{T.verify.title}</h1>', '<h1>Vérification en deux étapes</h1>', {"source": T("G-5:source")})
cible("G-6. ⛔ le contexte nomme le jeton de défi (R-2, MF-7)", CONTEXTE,
      'const MFA_CLIENT_MISSING = "mfa-client-missing";', 'const MFA_CLIENT_MISSING = "mfa-client-missing";\nconst D376_JETON = "challengeToken";', {"source": T("G-6:source")}, "insertion")
cible("G-7. ⛔ la page de connexion lit `admin-texts` : l'exemption cesse d'être bornée aux écrans de l'administration (S-421)", LOGINPAGE,
      'import { MfaFlow } from "../admin/mfa/mfa-flow";', 'import { ADMIN_TEXTS } from "../admin/admin-texts";\nimport { MfaFlow } from "../admin/mfa/mfa-flow";', {"source": T("G-7:source")}, "insertion")

# ── T — les textes (MF-13, D217, MF-15).
cible("T-1. ⛔ le refus d'un code ne parle plus du code SUIVANT ni des 30 secondes (MF-13, S-467)", TEXTES,
      'attendez le code suivant (30 secondes au plus), puis réessayez.', 'attendez, puis réessayez.', {"texts": T("T-1:texts")})
cible("T-2. ⛔ l'écran des codes ne parle plus du code SUIVANT ni des 30 secondes (MF-13)", TEXTES,
      'attendez le code suivant de votre application (30 secondes au plus).', 'patientez.', {"texts": T("T-2:texts")})
cible("T-3. ⛔ la limite de débit et la panne ont le MÊME texte (D217)", TEXTES,
      'rateLimited: "Trop de tentatives. Patientez quelques minutes avant de réessayer.",', 'rateLimited: "La vérification est momentanément indisponible. Réessayez dans un instant.",', {"texts": T("T-3:texts")})
cible("T-4. ⛔ le bouton des codes propose de « copier » (patron de D359 : un seul geste)", TEXTES,
      'acknowledge: "Je les ai notés"', 'acknowledge: "Copier les codes"', {"texts": T("T-4:texts")})
cible("T-5. ⛔ la panne et le refus ont le MÊME texte (D217)", TEXTES,
      'unavailable: "La vérification est momentanément indisponible. Réessayez dans un instant.",', 'unavailable: "Code refusé. Si vous venez d\'utiliser ce code, attendez le code suivant (30 secondes au plus), puis réessayez.",', {"texts": T("T-5:texts")})

# ── Z — l'e2e (`--e2e`) : le chemin LEVÉ, dans un vrai navigateur, serveurs de développement (`StrictMode`).
cible("Z-1. ⛔ l'API de l'e2e tourne drapeau FERMÉ : plus aucun défi (R-3)", CONFIG_E2E,
      'ADMIN_MFA_ENFORCED: "true",', 'ADMIN_MFA_ENFORCED: "false",', {"e2e-r78": T("Z-1:e2e-r78")})
cible("Z-2. ⛔ (navigateur) `confirm` adopte la session aussitôt : la page de connexion part avant que les dix codes soient notés (R-8)", FLOW,
      '      awaiting.current = confirmed.user;', '      adoptSession(confirmed.user);', {"e2e-r78": T("Z-2:e2e-r78")})
cible("Z-3. ⛔ (navigateur, `StrictMode`) la référence d'adoption est posée au montage (MF-4)", FLOW,
      'const awaiting = useRef<AuthUserDTO | null>(null);', 'const awaiting = useRef<AuthUserDTO | null>({ id: "d376" } as AuthUserDTO);', {"e2e-r78": T("Z-3:e2e-r78")})
cible("Z-4. ⛔ (navigateur) `verifyMfa` ne reçoit plus le jeton de défi", FLOW,
      'verifyMfa({ challengeToken: challenge.challengeToken, code })', 'verifyMfa({ challengeToken: "", code })', {"e2e-r78": T("Z-4:e2e-r78")})
cible("Z-5. ⛔ (navigateur) le refus d'un code n'est plus affiché", VERIFY,
      '<FormError message={erreurChamp === undefined ? error : null} />', '<FormError message={null} />', {"e2e-r78": T("Z-5:e2e-r78")})


def _est_int(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_INT for m in c["mesures"])


def _est_e2e(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_E2E for m in c["mesures"])


def _jouees() -> list[dict]:
    """Les cibles jouées. Sans `--int`, les cibles d'INTÉGRATION (PostgreSQL réel) ne sont pas jouées : elles sont COMPTÉES comme telles, jamais comme mordues.
    ⚠ Une cible qui a une mesure d'intégration ET une mesure unitaire n'est jouée qu'avec `--int` : ses deux mesures se jugent ensemble."""
    return [{**c, "mesures": dict(c["mesures"])} for c in CIBLES if (AVEC_INT or not _est_int(c)) and (AVEC_E2E or not _est_e2e(c))]


def _mesure_de(cle: str) -> str:
    return cle.split("#")[0]


def _binaire(nom: str) -> str:
    """Résout l'exécutable AVANT `subprocess.run` (Windows : `pnpm.cmd`)."""
    return shutil.which(nom) or nom


def lancer(mesure: str) -> tuple[int, str]:
    cmd = MESURES[_mesure_de(mesure)]
    r = subprocess.run([_binaire(cmd[0]), *cmd[1:]], capture_output=True, text=True, encoding="utf-8", errors="replace", env={**os.environ, "NO_COLOR": "1", "FORCE_COLOR": "0"})
    return r.returncode, ANSI.sub("", (r.stdout or "") + "\n" + (r.stderr or ""))


def lire_vitest(sortie: str, titre: str | None) -> tuple[str, str]:
    """Rend (verdict, détail). Verdicts : VERT, ROUGE, MORD, SANS-TITRE, PAS-ASSERTION, NON-DÉMARRÉE, VERSION.
    Copie du lecteur de `neutralize-r43.py` (calibré par D316 et D325) — mêmes verdicts, mêmes bras de calibration ci-dessous."""
    if f"RUN  {VITEST_ATTENDU}" not in sortie:
        m = re.search(r"RUN\s+(v\S+)", sortie)
        return "VERSION", f"vitest {m.group(1) if m else 'introuvable'}, {VITEST_ATTENDU} attendu"
    ligne = re.search(r"^\s*Tests\s+(.*)$", sortie, re.M)
    if not ligne:
        return "NON-DÉMARRÉE", "aucune ligne « Tests »"
    echecs = int(m.group(1)) if (m := re.search(r"(\d+) failed", ligne.group(1))) else 0
    passes = int(m.group(1)) if (m := re.search(r"(\d+) passed", ligne.group(1))) else 0
    if passes + echecs == 0:
        return "NON-DÉMARRÉE", f"exécutés 0 ({ligne.group(0).strip()})"
    if titre is None or echecs == 0:
        return ("VERT" if echecs == 0 else "ROUGE"), f"passés {passes} · en échec {echecs}"
    if not any("×" in l and titre in l for l in sortie.splitlines()):
        return "SANS-TITRE", f"en échec {echecs}, aucun « × » ne porte « {titre} »"
    lignes = sortie.splitlines()
    premiere = "—"
    for i, l in enumerate(lignes):
        if l.strip().startswith("FAIL ") and titre in l:
            premiere = next((x.strip() for x in lignes[i + 1:] if x.strip() and not x.strip().startswith("FAIL ")), "—")
            break
    if premiere.startswith("AssertionError"):
        return "MORD", f"passés {passes} · en échec {echecs} · {premiere[:140]}"
    # ⛔ (D352, S-192 REFUSÉE) : une erreur de REQUÊTE de Testing Library (`TestingLibraryElementError`, « Unable to find an element… ») n'est PLUS une morsure — comme un plantage (`TypeError`, délai dépassé,
    # plafond de console) elle tombe ici en PAS-ASSERTION, et la cible est MUETTE : la garde doit recevoir une assertion NATIVE dans son test (`apps/pro/src/test-support/native-presence.ts`).
    return "PAS-ASSERTION", f"première ligne du bloc : {premiere[:140]}"


def echecs_de(sortie: str) -> list[tuple[str, str]]:
    """Mode DÉCOUVERTE : (titre, première ligne de son bloc) pour chaque test en échec. Les en-têtes REGROUPÉS partagent le message qui les suit."""
    lignes = sortie.splitlines()
    rendus: list[tuple[str, str]] = []
    i = 0
    while i < len(lignes):
        if lignes[i].strip().startswith("FAIL ") and ">" in lignes[i]:
            titres = []
            while i < len(lignes) and (lignes[i].strip().startswith("FAIL ") or not lignes[i].strip()):
                if lignes[i].strip():
                    titres.append(lignes[i].strip())
                i += 1
            message = lignes[i].strip() if i < len(lignes) else "—"
            rendus += [(t, message) for t in titres]
        else:
            i += 1
    return rendus


def lire_playwright(sortie: str, titre: str | None) -> tuple[str, str]:
    """Copie du lecteur de `neutralize-r49.py` (calibré D323, D347) : une assertion web-first de Playwright qui expire EST un échec d'assertion si le bloc d'erreur porte l'appel `expect(` (décision du relecteur de D323)."""
    echecs = [l for l in sortie.splitlines() if re.match(r"^\s+x\s+\d+ \[chromium\]", l)]
    oks = [l for l in sortie.splitlines() if re.match(r"^\s+ok\s+\d+ \[chromium\]", l)]
    if not echecs and not oks:
        return "NON-DÉMARRÉE", "aucune ligne de test [chromium] (serveurs ? base ?)"
    if titre is None or not echecs:
        return ("VERT" if not echecs else "ROUGE"), f"ok {len(oks)} · x {len(echecs)}"
    if not any(titre in l for l in echecs):
        return "SANS-TITRE", f"x {len(echecs)}, aucun ne porte « {titre} »"
    # Un `beforeAll` en échec marque le test « x … (0ms) » : son CORPS n'a jamais tourné — mesure NON DÉMARRÉE, le harnais refuse de juger (D298, D312).
    if any(titre in l and l.rstrip().endswith("(0ms)") for l in echecs):
        return "NON-DÉMARRÉE", "le test visé a échoué en 0 ms : son corps n'a pas tourné (crochet en échec)"
    bloc = re.search(rf"\d+\) \[chromium\] .*{re.escape(titre)}.*?\n(.*?)attachment #1", sortie, re.S)
    texte = bloc.group(1) if bloc else ""
    if "expect(" not in texte:
        return "PAS-ASSERTION", "le bloc d'erreur ne porte pas « expect( »"
    premiere = next((l.strip() for l in texte.splitlines() if l.strip().startswith("Error:")), "—")
    return "MORD", f"ok {len(oks)} · x {len(echecs)} · {premiere[:140]}"


def lire(mesure: str, sortie: str, titre: str | None) -> tuple[str, str]:
    return lire_playwright(sortie, titre) if MODE[mesure] == "e2e" else lire_vitest(sortie, titre)


CALIBRATION_E2E = [
    ("playwright, assertion", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (1.0s)\n\n  1) [chromium] › specs\\a.e2e.ts:1:1 › titre \n\n    Error: message\n\n    Timed out 7000ms waiting for expect(locator).toHaveCount(expected)\n\n    attachment #1: screenshot\n", "titre", "MORD"),
    ("playwright, plantage sans expect(", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (1.0s)\n\n  1) [chromium] › specs\\a.e2e.ts:1:1 › titre \n\n    TypeError: x is not a function\n\n    attachment #1: screenshot\n", "titre", "PAS-ASSERTION"),
    ("playwright, rien d'exécuté", "Error: Timed out waiting 180000ms from config.webServer.\n", "titre", "NON-DÉMARRÉE"),
    ("playwright, crochet en échec (0 ms)", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (0ms)\n", "titre", "NON-DÉMARRÉE"),
]


# ── CALIBRATION DU LECTEUR, à chaque lancement (D286) — les bras de `neutralize-r43.py`, formes réelles versées sous `docs/preuves/D316/` et `docs/preuves/D304/`.
_V = " RUN  v3.2.7 C:/x\n"
CALIBRATION = [
    ("en-têtes REGROUPÉS puis AssertionError", _V
     + "   × d > 93 jour(s) : t 8ms\n   × d > 182 jour(s) : t 1ms\n"
       " FAIL  a.test.ts > d > 93 jour(s) : t\n FAIL  a.test.ts > d > 182 jour(s) : t\n"
       "AssertionError: expected false to be true // Object.is equality\n      Tests  7 failed | 9 passed (16)\n",
     "182 jour(s) : t", "MORD"),
    ("plantage (TypeError)", _V
     + "   × d > t 219ms\n FAIL  a.test.ts > d > t\nTypeError: .toMatch() expects to receive a string, but got undefined\n"
       "      Tests  1 failed | 18 passed (19)\n", "t", "PAS-ASSERTION"),
    ("erreur de REQUÊTE Testing Library : PAS une morsure (S-192 refusée, D352)", _V
     + "   × d > t 1105ms\n FAIL  a.test.ts > d > t\nTestingLibraryElementError: Unable to find an element with the text: x\n"
       "      Tests  1 failed | 13 passed (14)\n", "t", "PAS-ASSERTION"),
    ("plantage à l'intérieur du rendu (TypeError), même si le DOM est vide ensuite", _V
     + "   × d > t 40ms\n FAIL  a.test.ts > d > t\nTypeError: Cannot read properties of undefined (reading 'x')\n"
       "      Tests  1 failed | 13 passed (14)\n", "t", "PAS-ASSERTION"),
    ("rien d'exécuté sous filtre", _V + "      Tests  25 skipped (25)\n", "t", "NON-DÉMARRÉE"),
    ("autre version", " RUN  v3.2.6 C:/x\n      Tests  1 failed (1)\n", "t", "VERSION"),
    ("crochet en échec (bloc de FICHIER, 1 skipped)", _V
     + " Test Files  1 failed (1)\n      Tests  1 skipped (1)\n FAIL  cas/crochet.cas.ts [ cas/crochet.cas.ts ]\n"
       "Error: crochet en panne\n", "t", "NON-DÉMARRÉE"),
    ("le titre attendu n'échoue pas (un autre, si)", _V
     + "   × d > une autre garde 3ms\n FAIL  a.test.ts > d > une autre garde\nAssertionError: expected 1 to be 2\n"
       "      Tests  1 failed | 4 passed (5)\n", "garde visée par la cible", "SANS-TITRE"),
    ("délai dépassé (jamais une morsure)", _V
     + "   × d > t 5001ms\n FAIL  a.test.ts > d > t\nError: Test timed out in 5000ms.\n      Tests  1 failed | 7 passed (8)\n", "t", "PAS-ASSERTION"),
    ("plafond de console (Error de test-setup, pas une assertion)", _V
     + "   × d > t 30ms\n FAIL  a.test.ts > d > t\nError: 3 avertissement(s) de console dans un fichier NON exempté.\n      Tests  1 failed | 3 passed (4)\n", "t", "PAS-ASSERTION"),
]


def calibrer() -> bool:
    manques = 0
    for nom, texte, titre, attendu in CALIBRATION:
        verdict, _ = lire_vitest(texte, titre)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    for nom, texte, titre, attendu in CALIBRATION_E2E:
        verdict, _ = lire_playwright(texte, titre)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    decouverte = echecs_de(_V + " FAIL  a.test.ts > d > un\n FAIL  a.test.ts > d > deux\nAssertionError: m1\n\n FAIL  a.test.ts > d > trois\nTypeError: m2\n")
    attendu_decouverte = [("FAIL  a.test.ts > d > un", "AssertionError: m1"), ("FAIL  a.test.ts > d > deux", "AssertionError: m1"),
                          ("FAIL  a.test.ts > d > trois", "TypeError: m2")]
    ok = decouverte == attendu_decouverte
    manques += not ok
    print(f"  calibration {'✓' if ok else '✗'} découverte : {len(decouverte)} échec(s) lu(s) (attendu 3)")
    print(f"  calibration : {len(CALIBRATION) + len(CALIBRATION_E2E) + 1} bras · {manques} manqué(s) (attendu 0)")
    return manques == 0


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 78, R-5 : aucune ligne d'`apps/client`, aucune migration, aucun contrat neuf) — pas une mutation : une COMPARAISON sur la plage CLOSE (S-373).
SHA_DEPART = "52a9c7fba182f0782a0fb210df97cd14ab86c51f"
SHA_FIN = "9e4bd4a"
TABLE = (
    "apps/api/src/config/env.ts", "apps/api/src/config/env.spec.ts",
    "apps/pro/src/auth/auth-context.tsx", "apps/pro/src/auth/login-page.tsx", "apps/pro/src/lib/auth-client.ts", "apps/pro/src/admin/admin-texts.ts", "apps/pro/src/admin/admin.css",
    "apps/pro/src/admin/mfa/mfa-flow.tsx", "apps/pro/src/admin/mfa/mfa-verify-screen.tsx", "apps/pro/src/admin/mfa/mfa-enroll-code-screen.tsx", "apps/pro/src/admin/mfa/mfa-enroll-secret-screen.tsx",
    "apps/pro/src/admin/mfa/mfa-backup-codes-screen.tsx", "apps/pro/src/admin/mfa/mfa-input.ts", "apps/pro/src/admin/mfa/mfa-errors.ts",
    "apps/pro/src/admin/mfa/mfa-input.test.ts", "apps/pro/src/admin/mfa/mfa-errors.test.ts", "apps/pro/src/admin/mfa/mfa-verify-screen.test.tsx", "apps/pro/src/admin/mfa/mfa-enroll-screens.test.tsx",
    "apps/pro/src/admin/mfa/mfa-backup-codes-screen.test.tsx", "apps/pro/src/admin/mfa/mfa-flow.test.tsx", "apps/pro/src/admin/mfa/mfa-source-guard.test.ts", "apps/pro/src/auth/login-page-mfa.test.tsx",
    "apps/pro/src/auth/auth-context-mfa.test.tsx", "apps/pro/src/admin/admin-texts.test.ts",
    "e2e/fixtures/mfa-admin.ts", "e2e/fixtures/harness.ts", "e2e/playwright.config.ts", "e2e/specs/r78-mfa-admin.e2e.ts", "e2e/specs/r37-ma-salle.e2e.ts", "e2e/specs/r50-salle-publiee.e2e.ts",
    "e2e/specs/r52-administration.e2e.ts", "e2e/specs/r72-admin-retrograde.e2e.ts",
    "neutralisation/neutralize-r78.py",
)
PIECES = "docs/preuves/D376/"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return not (c in TABLE or c.startswith(PIECES))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 78 (`git diff`) à la table d'ouverture. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma", "apps/api/src/app.module.ts", "apps/client/src/lib/auth/auth-context.tsx", "packages/types/src/auth.ts",
                "packages/api-client/src/auth-client.ts", "docs/preuves/D374/a.md", "apps/pro/src/admin/mfa/mfa-flow.tsx.bak", "apps/pro/src/admin/venue-queue-page.tsx"]
    negatifs = list(TABLE[:3]) + ["apps/pro/src/admin/mfa/mfa-flow.test.tsx", "e2e/specs/r78-mfa-admin.e2e.ts", "docs/preuves/D376/rouges/avant-pro.txt"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle de périmètre ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle de périmètre ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle de périmètre ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    ok = not interdits
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 78 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} hors de la table (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {f}")
    return ok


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


def empreintes() -> dict[str, str]:
    return {f: hashlib.sha256(open(f, "rb").read()).hexdigest() for f in sorted({c["fichier"] for c in CIBLES})}


def _adapter(texte: str, source: str) -> str:
    """Les ancres multi-lignes sont écrites en `\\n` : un fichier en CRLF les porte en `\\r\\n` (D325 : « un motif multi-lignes doit porter `\\r\\n` »)."""
    return texte.replace("\n", "\r\n") if "\r\n" in source else texte


def verifier_arbre(moment: str, depart: dict[str, str] | None = None) -> bool:
    """Chaque ancre est là, UNE fois ; à l'arrivée, chaque fichier ciblé a l'EMPREINTE du départ (restauration prouvée à l'octet)."""
    ecarts = []
    for c in CIBLES:
        src = io.open(c["fichier"], encoding="utf-8", newline="").read()
        n = src.count(_adapter(c["avant"], src))
        if n != 1:
            ecarts.append(f"{c['libelle'][:5]} : ancre ×{n}")
    if depart is not None:
        maintenant = empreintes()
        ecarts += [f"{f} : empreinte changée" for f in depart if depart[f] != maintenant[f]]
        print(f"  empreintes : {len(depart)} fichier(s) ciblé(s) comparé(s) au départ · {sum(depart[f] != maintenant[f] for f in depart)} différent(s) (attendu 0)")
    if ecarts:
        print(f"✗ ARBRE NON CONFORME {moment} : " + " ; ".join(ecarts))
        return False
    return True


def _entete_journal() -> str:
    """⛔ R-9 : la PREMIÈRE ligne de chaque journal est l'empreinte du harnais."""
    return f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})\n"


def main() -> int:
    restaurer_si_interrompu()
    if not calibrer():
        print("✗ ABANDON : le lecteur manque un bras de sa calibration — rien n'est mesuré.")
        return 2
    if not verifier_arbre("AU DÉPART"):
        return 2
    print("contrôle de périmètre (chaque fichier de la plage close du rang 78 est dans la table d’ouverture, ou une pièce de docs/preuves/D376/) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R78_FILTRE n'est admis qu'avec R78_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R78_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R78_SEULEMENT) — jamais après une modification du harnais.")
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if (_est_int(c) and not AVEC_INT) or (_est_e2e(c) and not AVEC_E2E))
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --e2e) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

    # ── PRÉ-VOL : chaque mesure, SANS mutation, doit être verte et avoir DÉMARRÉ.
    for mesure in mesures_utilisees:
        code, sortie = lancer(mesure)
        io.open(os.path.join(JOURNAUX, f"prevol-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        verdict, detail = lire(mesure, sortie, None)
        if code != 0 or verdict != "VERT":
            print(f"✗ PRÉ-VOL {mesure} : code {code}, {verdict} — {detail}")
            print(sortie[-3000:])
            return 2
        print(f"  pré-vol {mesure} : code 0 · {detail}")

    mordu, muettes, erreurs = 0, [], []
    for cible_ in actives:
        chemin = cible_["fichier"]
        source = io.open(chemin, encoding="utf-8", newline="").read()
        avant, apres = _adapter(cible_["avant"], source), _adapter(cible_["apres"], source)
        ancre_avant, marque_avant = source.count(avant), source.count(apres)
        if ancre_avant != 1:
            print(f"✗ {cible_['libelle']}\n   ERREUR DE SCRIPT : {ancre_avant} occurrence(s), 1 attendue dans {chemin}")
            erreurs.append(cible_["libelle"])
            break
        mute = source.replace(avant, apres)
        ancre_apres, marque_apres = mute.count(avant), mute.count(apres)
        ancre_attendue = 1 if cible_["genre"] == "insertion" else 0
        if (ancre_apres, marque_apres) != (ancre_attendue, marque_avant + 1):
            print(f"✗ {cible_['libelle']}\n   MUTATION NON POSÉE : ancre {ancre_avant}→{ancre_apres}, "
                  f"marqueur {marque_avant}→{marque_apres} (attendu 1→{ancre_attendue} et {marque_avant}→{marque_avant + 1}, genre {cible_['genre']})")
            erreurs.append(cible_["libelle"])
            break
        annuler = [{"chemin": chemin, "contenu": source}]
        _ecrire_manifeste(annuler)
        io.open(chemin, "w", encoding="utf-8", newline="").write(mute)
        sorties: dict[str, tuple[int, str]] = {}
        try:
            for mesure in {_mesure_de(m) for m in cible_["mesures"]}:
                sorties[mesure] = lancer(mesure)
        finally:
            _defaire(annuler)
            shutil.rmtree(SAUVEGARDE, ignore_errors=True)
        ident = cible_["libelle"].split(".")[0]
        posee = f"ancre 1→{ancre_attendue} · marqueur {marque_avant}→{marque_avant + 1} · genre {cible_['genre']}"
        # La sortie ENTIÈRE se journalise, après l'empreinte du harnais (R-9) : un rouge qu'on ne peut plus relire se relance sans être lu (D270).
        for mesure, (code, sortie) in sorties.items():
            io.open(os.path.join(JOURNAUX, f"{ident}-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        if DECOUVERTE:
            print(f"■ {cible_['libelle']}\n   {posee}")
            for mesure, (code, sortie) in sorties.items():
                verdict, detail = lire(mesure, sortie, None)
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")
                for titre, message in echecs_de(sortie):
                    print(f"      {titre[:200]}\n         ↳ {message[:150]}")
            continue
        verdicts = []
        for cle, titre in cible_["mesures"].items():
            code, sortie = sorties[_mesure_de(cle)]
            verdict, detail = lire(_mesure_de(cle), sortie, titre)
            verdicts.append((cle, code, verdict, detail))
        if any(v in ("NON-DÉMARRÉE", "VERSION") for _, _, v, _ in verdicts):
            for mesure, code, verdict, detail in verdicts:
                print(f"✗ {cible_['libelle']}\n   [{mesure}] MESURE NON DÉMARRÉE ({verdict}) : {detail}")
            erreurs.append(cible_["libelle"])
            break
        if all(v == "MORD" and code != 0 for _, code, v, _ in verdicts):
            mordu += 1
            print(f"✓ {cible_['libelle']}\n   {posee}")
            for mesure, code, verdict, detail in verdicts:
                print(f"   [{mesure}] code {code} · {detail}")
        else:
            muettes.append(cible_["libelle"])
            print(f"✗ {cible_['libelle']}\n   {posee}")
            for mesure, code, verdict, detail in verdicts:
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")

    conforme = verifier_arbre("À L'ARRIVÉE", depart)
    if DECOUVERTE:
        print(f"\nDÉCOUVERTE : {len(actives)} cible(s) jouée(s) sur {len(CIBLES)}, aucun verdict écrit.")
    else:
        print(f"\n{mordu} garde(s) mordue(s) sur {len(actives)} cible(s) jouée(s) · toutes lues en AssertionError (S-192 refusée) · {len(muettes)} muette(s) · {len(erreurs)} non mesurée(s) · {non_jouees} non jouée(s) (sans --e2e) "
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if AVEC_INT else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
