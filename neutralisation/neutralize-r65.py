#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 65 (D363) : bloquer une date depuis le Calendrier (« Bloquer cette date », « Débloquer », pour le Manager ET l'employé ; les mêmes routes, la même règle, les mêmes refus que « Ma salle »).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · les helpers PURS d'une date (`block-time.ts`) : l'enveloppe jusqu'à la fin du dernier créneau (minuit franchi), les périodes qui touchent la date, celle qui la couvre en entier, celle qui la dépasse (P-*) ;
  · le crochet COMMUN (`availability-blocks.ts`) que « Ma salle » et le Calendrier emploient tous deux : la charge utile, la liste affichée, les rappels, la lecture des refus, la garde de forme d'une liste du réseau (A-*) ;
  · le PANNEAU du jour (`calendar-day-blocks.tsx`) : le geste offert après la lecture seulement, absent d'un jour déjà bloqué en entier, masqué par la table des capacités, la confirmation d'une période plus large, le filtre des périodes du jour (C-*) ;
  · le CALENDRIER (`venue-calendar.tsx`, `calendar-page.tsx`) : le paramètre `blocking` (le parcours « Nouvelle réservation » sans geste), le rechargement qui garde le jour choisi, la clé par jour, la phrase d'invite (V-*) ;
  · le volet de « Ma salle » (`blocks-section.tsx`), que l'extraction ne doit pas avoir changé (S-*) ; les catalogues (K-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r65-blocage-calendrier.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r65.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r65.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R65_DECOUVERTE=1 python3 neutralisation/neutralize-r65.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT. Retirées d'avance, avec leur motif : « la dépendance `[venues, venueId, from, to]` du crochet perd `to` ou `from` » — dans l'usage du lot le panneau est REMONTÉ à chaque date (clé par
jour, V-6) et « Ma salle » garde une fenêtre figée : aucun test ne peut voir ce changement.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R65_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 65) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, ni `apps/pro/src/staff/staff-access.ts`
(la table des accès : les deux lignes du geste existent déjà), depuis `28dc35d`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la justesse de l'arabe (`docs/preuves/D363/arabe-a-relire.md`) ; (3) une table du SERVEUR changée en vrai : le geste est
mesuré en remplaçant `peut` dans le test ; (4) l'effet de minuit (une soirée qui finit à 02:00 et le blocage de la journée suivante) : c'est le comportement de l'API, que la spec RELÈVE sans l'imposer ; (5) le COÛT de la lecture
des blocages à chaque jour choisi.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r64.py` (lui-même copié de `neutralize-r63.py`) par
`docs/preuves/D363/neutralisation/construction/assembler-r65.py` ; changent le jeu de cibles, la table des mesures, le SHA du contrôle d'invariance et son périmètre.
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

SAUVEGARDE = ".neutralisation-r65"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r65")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R65_DECOUVERTE") == "1"
# `R65_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R65_FILTRE", "").split(",") if p]
# `R65_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R65_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).
    "pur": _pro("src/venues/block-day.spec.ts"),
    "panneau": _pro("src/venues/calendar-day-blocks.test.tsx"),
    "section": _pro("src/venues/blocks-section.test.tsx"),
    "a3": _pro("src/venues/a3-unexpected-responses.test.tsx"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r65": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r65-blocage-calendrier.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = set()
MESURES_E2E = {"e2e-r65"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

PURS = "apps/pro/src/venues/block-time.ts"
HOOK = "apps/pro/src/venues/availability-blocks.ts"
PANNEAU = "apps/pro/src/venues/calendar-day-blocks.tsx"
CALENDRIER = "apps/pro/src/venues/venue-calendar.tsx"
PAGE = "apps/pro/src/venues/calendar-page.tsx"
SECTION = "apps/pro/src/venues/blocks-section.tsx"
CATALOGUE_FR = "packages/i18n/messages/fr.json"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 65, D363) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R65_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── P — les helpers PURS d'une date (`block-time.ts`).
cible("P-1. ⛔ l'enveloppe d'une date descend sous la journée civile (plancher 1440 → 0)", PURS,
      "Math.max(1440, Math.trunc(lastEndMinutes))", "Math.max(0, Math.trunc(lastEndMinutes))", {"pur": "sans créneau, ou avec des créneaux qui finissent avant minui"})
cible("P-2. ⛔ l'enveloppe ignore la fin du dernier créneau (toujours la journée civile)", PURS,
      "const minutes = Math.max(1440, Math.trunc(lastEndMinutes));", "const minutes = 1440;", {"pur": "une soirée qui finit à 02:00 : le lendemain à 02:00"})
cible("P-3. ⛔ l'enveloppe n'avance que d'un jour (un créneau de 48 h)", PURS,
      "addDaysCivil(date, Math.floor(minutes / 1440))", "addDaysCivil(date, 1)", {"pur": "le plafond d'un créneau (48 h) : le surlendemain à minuit —"})
cible("P-4. ⛔ l'heure de fin de l'enveloppe n'est plus celle du créneau", PURS,
      "civilDateTime(addDaysCivil(date, Math.floor(minutes / 1440)), formatWallClock(minutes))", 'civilDateTime(addDaysCivil(date, Math.floor(minutes / 1440)), "00:00")', {"pur": "une soirée qui finit à 02:00 : le lendemain à 02:00"})
cible("P-5. ⛔ une période qui FINIT à minuit pile la veille touche la date (borne ouverte perdue)", PURS,
      "block.startsAt < end && block.endsAt > start", "block.startsAt < end && block.endsAt >= start", {"pur": "une période qui finit à minuit pile LA VEILLE, ou qui commen"})
cible("P-6. ⛔ une période qui COMMENCE à la fin de l'enveloppe touche la date (borne ouverte perdue)", PURS,
      "block.startsAt < end && block.endsAt > start", "block.startsAt <= end && block.endsAt > start", {"pur": "une période qui finit à minuit pile LA VEILLE, ou qui commen"})
# ⚠ D365 (rang 67) : l'enchaînement est passé sur plusieurs lignes — l'ancre suit (l'ancienne commençait par `blocks.filter`).
cible("P-7. ⛔ toute période touche toute date (le filtre ne filtre plus)", PURS,
      ".filter((block) => block.startsAt < end && block.endsAt > start)", ".filter(() => end > start)", {"pur": "une période qui finit à minuit pile LA VEILLE, ou qui commen"})
cible("P-8. ⛔ une journée exacte ne la couvre plus (borne de début stricte)", PURS,
      'block.startsAt <= civilDateTime(date, "00:00")', 'block.startsAt < civilDateTime(date, "00:00")', {"pur": "exactement la journée"})
cible("P-9. ⛔ une journée exacte ne la couvre plus (borne de fin stricte)", PURS,
      'block.endsAt >= civilDateTime(addDaysCivil(date, 1), "00:00")', 'block.endsAt > civilDateTime(addDaysCivil(date, 1), "00:00")', {"pur": "exactement la journée"})
cible("P-10. ⛔ une journée exacte DÉPASSE la journée (borne de début)", PURS,
      'block.startsAt < civilDateTime(date, "00:00") ||', 'block.startsAt <= civilDateTime(date, "00:00") ||', {"pur": "exactement la journée"})
cible("P-11. ⛔ une journée exacte DÉPASSE la journée (borne de fin)", PURS,
      '|| block.endsAt > civilDateTime(addDaysCivil(date, 1), "00:00");', '|| block.endsAt >= civilDateTime(addDaysCivil(date, 1), "00:00");', {"pur": "exactement la journée"})

# ── A — le crochet COMMUN (`availability-blocks.ts`), que « Ma salle » et le Calendrier emploient tous deux.
cible("A-1. ⛔ le motif vide part en chaîne vide au lieu de `null`", HOOK,
      'reason: draft.reason.trim() === "" ? null : draft.reason.trim()', 'reason: draft.reason.trim() + ""', {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-2. ⛔ une création réussie ne rappelle plus l'appelant", HOOK,
      "onCreated?.();", "void 0;", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-3. ⛔ la période créée n'entre pas dans la liste affichée", HOOK,
      "setBlocks((current) => [...(current ?? []), created].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));", "void created;", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-4. ⛔ la période levée reste dans la liste affichée", HOOK,
      "setBlocks((current) => (current ?? []).filter((b) => b.id !== block.id));", "void block;", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("A-5. ⛔ une levée réussie ne rappelle plus l'appelant", HOOK,
      "onLifted?.();", "void 0;", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("A-6. ⛔ une levée refusée ne referme plus la boîte (le rappel de fin manque dans le refus)", HOOK,
      "      setError(toMessage(cause));\n      onSettled?.();", "      setError(toMessage(cause));\n      void 0;", {"panneau": "un 403 de capacité à la LEVÉE : le r"})
cible("A-7. ⛔ un refus de création n'affiche rien", HOOK,
      "      setError(toMessage(cause));\n    } finally {", "      void cause;\n    } finally {", {"panneau": "un jour RÉSERVÉ : 409 « cette périod"})
cible("A-8. ⛔ une lecture en échec n'affiche rien", HOOK,
      "        setError(toMessageRef.current(cause));\n        setBlocks([]);", "        void cause;\n        setBlocks([]);", {"panneau": "la LECTURE des blocages du jour en é"})
cible("A-9. ⛔ la garde de forme d'une liste du réseau disparaît (D120)", HOOK,
      "setBlocks(Array.isArray(rows) ? rows : [])", "setBlocks(rows)", {"panneau": "le panneau ne tombe pas : « aucune période bloquée ce jour »"})
cible("A-10. ⛔ le brouillon par défaut n'est plus « journées entières »", HOOK,
      '  allDay: true,\n  reason: ""', '  allDay: false,\n  reason: ""', {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-11. ⛔ une période de journées entières ne se relit plus « du 3 au 10 »", HOOK,
      "if (isWholeDays(block.startsAt, block.endsAt)) {", "if (block.startsAt.length < 0) {", {"section": "un blocage de journées entières se relit « du 3 au 10 », pas", "panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("A-12. ⛔ une journée seule se relit « du X au X »", HOOK,
      "return first === last ? first : t(", "return t(", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})

# ── C — le PANNEAU du jour (`calendar-day-blocks.tsx`).
cible("C-1. ⛔ « Bloquer cette date » est offert sur un jour déjà bloqué en entier", PANNEAU,
      "const covered = touching.some((block) => coversWholeDay(block, date));", "const covered = touching.some((block) => coversWholeDay(block, date) && block.id === \"\");", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("C-2. ⛔ le geste est offert AVANT la fin de la lecture", PANNEAU,
      "{blocks !== null && !covered && (", "{!covered && (", {"panneau": "⛔ changer de jour : le panneau du nouveau jour lit SA liste"})
cible("C-3. ⛔ « Bloquer cette date » ne suit plus la ligne de l'agenda (écrire)", PANNEAU,
      '<StaffOnly access="venue.createAvailabilityBlock">', '<StaffOnly access="nav.dashboard">', {"panneau": "la table refuse d'écrire l'a"})
cible("C-4. ⛔ « Débloquer » ne suit plus la ligne de l'agenda (écrire)", PANNEAU,
      '<StaffOnly access="venue.deleteAvailabilityBlock">', '<StaffOnly access="nav.dashboard">', {"panneau": "la table refuse d'écrire l'a"})
cible("C-5. ⛔ la confirmation d'une période plus large garde le texte d'une journée seule", PANNEAU,
      "exceedsDay(confirming, date)", "(confirming.id === \"\")", {"panneau": "⛔ la levée d'une période qui DÉPASSE le jour le DIT dans la"})
cible("C-6. ⛔ la confirmation d'une journée seule dit « période plus large »", PANNEAU,
      "exceedsDay(confirming, date)", "(confirming.id !== \"\")", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("C-7. ⛔ le panneau liste TOUS les blocages reçus, pas ceux qui touchent la date", PANNEAU,
      "blocksTouchingDay(blocks, date, lastEndMinutes)", "blocks.slice()", {"panneau": "une période d'un AUTRE jour n'est pas listée : « aucune péri"})
cible("C-8. ⛔ « Bloquer cette date » ne relit plus la disponibilité", PANNEAU,
      "void create(emptyDraft(date), onChanged)", "void create(emptyDraft(date))", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("C-9. ⛔ « Débloquer » ne relit plus la disponibilité", PANNEAU,
      "void lift(confirming, onChanged, () => setConfirming(null))", "void lift(confirming, undefined, () => setConfirming(null))", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("C-10. ⛔ la boîte de levée ne se referme plus après un refus", PANNEAU,
      "void lift(confirming, onChanged, () => setConfirming(null))", "void lift(confirming, onChanged)", {"panneau": "un 403 de capacité à la LEVÉE : le r"})
cible("C-11. ⛔ la phrase d'invite est la même quand la table refuse d'écrire l'agenda", PANNEAU,
      't(can("venue.createAvailabilityBlock") ? "venue.ui.calendar.blockHint"', 't(true ? "venue.ui.calendar.blockHint"', {"panneau": "la table refuse d'écrire l'a"})
cible("C-12. ⛔ l'attente de la lecture ne se dit pas", PANNEAU,
      '{blocks === null && <p className="field-hint">{t("venue.ui.blocks.loading")}</p>}', "{blocks === null && null}", {"panneau": "⛔ changer de jour : le panneau du nouveau jour lit SA liste"})
cible("C-13. ⛔ le panneau n'est plus une région nommée « Périodes bloquées »", PANNEAU,
      "aria-labelledby={titleId}", "data-titre={titleId}", {"panneau": "sur un jour libre : « Bloquer cette date », sous « Périodes"})
cible("C-14. ⛔ « aucune période bloquée ce jour » ne se dit pas", PANNEAU,
      "{blocks !== null && touching.length === 0 && ", "{blocks !== null && touching.length === 99 && ", {"panneau": "sur un jour libre : « Bloquer cette date », sous « Périodes"})

# ── V — le CALENDRIER (`venue-calendar.tsx`) et sa page.
cible("V-1. ⛔ S-349 — le geste est actif par défaut (le parcours « Nouvelle réservation » l'aurait)", CALENDRIER,
      "blocking = false", "blocking = true", {"panneau": "au choix de la date d'un devis : ni « Bloquer cette date »,"})
cible("V-2. ⛔ S-350 — un rechargement remet le jour choisi à zéro", CALENDRIER,
      "if (!piloted && !isReload) setOwnSelected(null);", "if (!piloted) setOwnSelected(null);", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("V-3. ⛔ S-350 — le rechargement n'est plus une dépendance de la lecture", CALENDRIER,
      "  }, [venueId, venues, cursor, t, piloted, reloadTick]);", "  }, [venueId, venues, cursor, t, piloted]);", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("V-4. ⛔ le panneau ne sait plus faire relire la disponibilité", CALENDRIER,
      "onChanged={reload}", "onChanged={() => undefined}", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
# ⚠ D365 (rang 67) : la journée entière suivante n'est plus listée (la règle de Ko) ; ce que la fin du dernier créneau garde de visible, c'est le blocage À DES HEURES de la nuit — la mesure suit le test réécrit.
cible("V-5. ⛔ le panneau ignore la fin du dernier créneau (minuit franchi)", CALENDRIER,
      "lastEndMinutes={lastEndMinutes}", "lastEndMinutes={0}", {"panneau": "⛔ minuit franchi : un blocage À DES HEURES de la nuit"})
cible("V-6. ⛔ le panneau garde l'état d'un jour à l'autre (plus de clé par jour)", CALENDRIER,
      "key={`${venueId}:${selectedDay.date}`}", 'key="jour"', {"panneau": "⛔ changer de jour : le panneau du nouveau jour lit SA liste"})
cible("V-7. ⛔ la phrase d'invite ne se dit jamais", CALENDRIER,
      "blocking ? <BlockingHint /> :", "false ? <BlockingHint /> :", {"panneau": "la vraie table : l'indice «"})
cible("V-8. ⛔ S-349 — le panneau est monté sans le paramètre `blocking`", CALENDRIER,
      "{blocking && selectedDay && montreCreneaux && (", "{selectedDay && montreCreneaux && (", {"panneau": "au choix de la date d'un devis : ni « Bloquer cette date »,"})
cible("V-9. ⛔ la page « Calendrier » n'active plus le geste", PAGE,
      "venueId={venue.id} blocking />", "venueId={venue.id} />", {"panneau": "sur un jour libre : « Bloquer cette date », sous « Périodes"})

# ── S — le volet de « Ma salle » (`blocks-section.tsx`), que le crochet commun ne doit pas avoir changé.
cible("S-1. ⛔ le formulaire de « Ma salle » ne se referme plus après un blocage", SECTION,
      "      setOpen(false);\n      setDraft(emptyDraft(window.from));", "      void 0;\n      setDraft(emptyDraft(window.from));", {"panneau": "« Journées entières, du 15 au 15 » dans le volet de « Ma sal"})
cible("S-2. ⛔ la boîte de levée de « Ma salle » ne se referme plus", SECTION,
      "void lift(block, undefined, () => setConfirming(null));", "void lift(block);", {"panneau": "« Ma salle », sur le crochet commun, lève toujours une pério"})

# ── K — les catalogues.
cible("K-1. ⛔ « Bloquer cette date » n'est plus le mot de Ko", CATALOGUE_FR,
      '"blockDay": "Bloquer cette date"', '"blockDay": "Bloquer"', {"panneau": "« Bloquer cette date » et « Débloquer » sont les mots écrits"})
cible("K-2. ⛔ la phrase de lecture redit « les blocages se posent depuis la fiche » (FR)", CATALOGUE_FR,
      '"readOnly": "Vue de lecture. Les prix se règlent depuis les créneaux."', '"readOnly": "Vue de lecture. Les blocages se posent depuis la fiche de la salle."', {"panneau": "⛔ la phrase de lecture ne dit plus que « les blocages se pos"})
cible("K-3. ⛔ la phrase de lecture redit « فترات الحجب من صفحة القاعة » (AR)", CATALOGUE_AR,
      '"readOnly": "عرض للقراءة فقط. تُضاف الأسعار من الفترات."', '"readOnly": "عرض للقراءة فقط. تُضاف فترات الحجب من صفحة القاعة، والأسعار من الفترات."', {"panneau": "⛔ la phrase de lecture ne dit plus que « les blocages se pos"})
cible("K-4. ⛔ la clé arabe de l'invite disparaît (clé renommée)", CATALOGUE_AR,
      '"blockHint": "اختر', '"blockHintX": "اختر', {"panneau": "« Bloquer cette date » et « Débloquer » sont les mots écrits"})
cible("K-5. ⛔ le gabarit de la confirmation d'une période plus large perd son `{range}`", CATALOGUE_FR,
      "Ce blocage couvre {range}.", "Ce blocage couvre {plage}.", {"panneau": "⛔ la levée d'une période qui DÉPASSE le jour le DIT dans la"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r65-blocage-calendrier.e2e.ts`.
cible("X-1. ⛔ (navigateur) la page « Calendrier » n'active plus le geste", PAGE,
      "venueId={venue.id} blocking />", "venueId={venue.id} />", {"e2e-r65": "D-1 — l'EMPLOYÉ bloque"})
cible("X-2. ⛔ (navigateur) le blocage ne fait plus relire la disponibilité : le jour ne se lit plus « Bloqué »", CALENDRIER,
      "onChanged={reload}", "onChanged={() => undefined}", {"e2e-r65": "D-1 — l'EMPLOYÉ bloque"})
cible("X-3. ⛔ (navigateur) la levée ne fait plus relire la disponibilité : le jour reste « Bloqué »", PANNEAU,
      "void lift(confirming, onChanged, () => setConfirming(null))", "void lift(confirming, undefined, () => setConfirming(null))", {"e2e-r65": "D-4 — la couche ÉTEINTE"})
cible("X-4. ⛔ (navigateur) « Bloquer cette date » reste offert sur un jour déjà bloqué", PANNEAU,
      "const covered = touching.some((block) => coversWholeDay(block, date));", "const covered = false;", {"e2e-r65": "D-4 — la couche ÉTEINTE"})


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


# ── LE CONTRÔLE D'INVARIANCE DE R-2 (« AUCUNE ligne d'apps/api, aucune migration, aucun contrat d'API neuf ») — pas une mutation : une COMPARAISON à l'état de départ du lot.
SHA_DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"
# ⛔ D365 (rang 67) : le contrôle porte sur la plage CLOSE du rang 65, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier `apps/api`. Les mutations, elles, se jouent contre le code courant.
SHA_FIN = "7cb68e6b1ee1a6801b7ef345de7cf6cbd9c62d70"
PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/", "apps/pro/src/staff/staff-access.ts")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 65, `28dc35d..7cb68e6` (`git diff --name-only`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire : un chemin d'`apps/api`
    ou une migration est reconnu interdit, un fichier de `apps/pro` ne l'est pas. Le contrôle imprime ce qu'il a COMPARÉ (le nombre de fichiers examinés) à côté du verdict (D290)."""
    positifs = ["apps/api/src/a.ts", "packages/api-client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql", "apps/pro/src/staff/staff-access.ts"]
    negatifs = ["apps/pro/src/staff/a.ts", "apps/pro/src/staff/staff-access-view.tsx", "apps/client/src/a.ts", "e2e/specs/a.ts", "packages/i18n/messages/fr.json"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle R-1 ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle R-1 ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle R-1 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    print(f"  contrôle R-1 {'✓' if not interdits else '✗'} {len(fichiers)} fichier(s) du rang 65 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {f}")
    return not interdits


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
    print("contrôle R-1 (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, ni la table des accès, dans la plage `28dc35d..7cb68e6` du rang 65) :")
    if not controle_r2():
        print("✗ ABANDON : R-1 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R65_FILTRE n'est admis qu'avec R65_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R65_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R65_SEULEMENT) — jamais après une modification du harnais.")
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if (_est_int(c) and not AVEC_INT) or (_est_e2e(c) and not AVEC_E2E))
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --int) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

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
        print(f"\n{mordu} garde(s) mordue(s) sur {len(actives)} cible(s) jouée(s) · toutes lues en AssertionError (S-192 refusée) · {len(muettes)} muette(s) · {len(erreurs)} non mesurée(s) · {non_jouees} non jouée(s) (sans --int ni --e2e) "
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if AVEC_INT else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
