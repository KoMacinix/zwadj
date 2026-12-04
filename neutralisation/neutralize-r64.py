#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 64 (D362), lot L36-4d : ce qu'un employé voit à l'écran (la table « entrée ou action → capacité » de l'app Pro, lue par `peut()` ; les entrées et les gestes masqués ; l'écran
fermé ; le rôle retenu sous le verrou ; le refus de capacité lu comme un refus ; la garde de source contre le serveur).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la TABLE (`staff-access.ts`) : les entrées, les capacités des actions, les lignes retirées, la couche éteinte, l'identifiant inconnu, le mode (T-*) ;
  · le RÔLE retenu (`staff-layer-state.ts`, `staff-layer-context.tsx`) (L-*) ; le geste masqué et l'écran fermé (`staff-access-view.tsx`) (V-*) ; les routes (`App.tsx`) (R-*) ;
  · la navigation, le menu, le panneau, la portée de salle (N-*) ; les gestes d'écriture (G-*) ; chaque endroit du refus (R-4) (F-*) ; la garde de source (S-*) ; les catalogues (C-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r64-employe-capacites.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r64.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r64.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R64_DECOUVERTE=1 python3 neutralisation/neutralize-r64.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-6 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT : « `sameState` ignore `lastRole` » n'a PAS de cible — le rôle retenu ne change jamais sans que le membre comparé change aussi (le rôle est un champ du membre,
comparé par `sameMember`) : aucun test ne pourrait la voir.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R64_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-6 (consigne du rang 64) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, dans la plage CLOSE `1f55363..28dc35d` du rang 64 (D366, R-6).
(Le cadre copié l'appelle « R-2 », du nom qu'il portait au rang 62 : c'est la même règle, numérotée R-6 par la consigne du rang 64.)
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la justesse de l'arabe (`docs/preuves/D362/arabe-a-relire.md`) ; (3) une table du SERVEUR changée en
vrai : les gestes sont mesurés en remplaçant `peut` dans le test ; (4) la couche éteinte à l'échelle des fichiers existants et de la suite e2e : leur garde est de rester verts (portes).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r63.py` (lui-même copié de `neutralize-r62.py`) par
`docs/preuves/D362/neutralisation/construction/assembler-r64.py` ; changent le jeu de cibles, la table des mesures et le SHA du contrôle d'invariance.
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

SAUVEGARDE = ".neutralisation-r64"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r64")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R64_DECOUVERTE") == "1"
# `R64_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R64_FILTRE", "").split(",") if p]
# `R64_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R64_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).
    "table": _pro("src/staff/staff-access.test.ts"),
    "garde": _pro("src/staff/staff-access-source-guard.test.ts"),
    "ecrans": _pro("src/staff/staff-capabilities-screens.test.tsx"),
    "gestes": _pro("src/staff/staff-capabilities-actions.test.tsx"),
    "refus": _pro("src/staff/staff-capability-refusal.test.tsx"),
    "etat": _pro("src/staff/staff-layer-state.test.ts"),
    "catalogue": _pro("src/staff/staff-catalog.test.ts"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r64": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r64-employe-capacites.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = set()
MESURES_E2E = {"e2e-r64"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

TABLE = "apps/pro/src/staff/staff-access.ts"
VUE = "apps/pro/src/staff/staff-access-view.tsx"
ETAT = "apps/pro/src/staff/staff-layer-state.ts"
CONTEXTE = "apps/pro/src/staff/staff-layer-context.tsx"
ERREURS = "apps/pro/src/staff/staff-errors.ts"
APP = "apps/pro/src/App.tsx"
NAVIGATION = "apps/pro/src/shell/pro-nav.tsx"
ENTETE = "apps/pro/src/shell/pro-header.tsx"
PORTEE = "apps/pro/src/shell/venue-scope.tsx"
SALLES = "apps/pro/src/shell/pro-venues-context.tsx"
PANNEAU = "apps/pro/src/dashboard/dashboard-aside.tsx"
PARCOURS = "apps/pro/src/dashboard/walkin-journey.tsx"
LISTE = "apps/pro/src/venues/venue-list-page.tsx"
ASSISTANT = "apps/pro/src/venues/edit-venue-page.tsx"
CRENEAUX = "apps/pro/src/venues/slots-section.tsx"
DEMANDES = "apps/pro/src/venues/booking-requests-section.tsx"
VISITES = "apps/pro/src/venues/visits-section.tsx"
PHOTOS = "apps/pro/src/venues/photos-section.tsx"
CALENDRIER = "apps/pro/src/venues/venue-calendar.tsx"
PUBLICATION = "apps/pro/src/venues/publication-review.tsx"
COMPTE = "apps/pro/src/account/account-settings-page.tsx"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 64, D362) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R64_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── T — la TABLE des accès (`staff-access.ts`).
cible("T-1. ⛔ Q2 (a) — « Ma salle » se lit au lieu de s'écrire (l'employé la voit)", TABLE,
      '"nav.venues": { capability: "salle", mode: "write"', '"nav.venues": { capability: "salle", mode: "read"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("T-2. ⛔ R-2 — le tableau de bord change de capacité (devis → salle)", TABLE,
      '"nav.dashboard": { capability: "devis"', '"nav.dashboard": { capability: "salle"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "garde": "chaque ligne d'ENTRÉE nomme la route qui la justifie, et sa capacité est CELLE de la ligne"})
cible("T-3. ⛔ Q2 (a) — « Paramètres » passe à une capacité que l'employé a (compte → agenda)", TABLE,
      '"menu.settings": { capability: "compte"', '"menu.settings": { capability: "agenda"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("T-4. ⛔ Q2 (a) — « Ajouter une salle » se lit au lieu de s'écrire", TABLE,
      '"menu.addVenue": { capability: "salle", mode: "write"', '"menu.addVenue": { capability: "salle", mode: "read"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("T-5. ⛔ R-2 — une action DIVERGE du serveur : « Accepter » se juge par l'agenda", TABLE,
      '"bookings.accept": ecrit("demandes"),', '"bookings.accept": ecrit("agenda"),',
      {"garde": "chaque ligne d'ACTION : une méthode de client qui existe, qui ÉCRIT, et la capacité de sa route est CELLE de la ligne"})
cible("T-6. ⛔ R-2 — une ligne RETIRÉE : « annuler un devis » n'a plus de ligne", TABLE,
      '  "quotes.cancel": ecrit("devis"),\n', '  // ligne retirée\n',
      {"garde": "⛔ TOUTE écriture d'un client de l'app Pro a SA ligne, ou une exemption que le serveur confirme — une ligne retirée rougit ici"})
cible("T-7. ⛔ R-2 — un tarif jugé par la capacité de la salle", TABLE,
      '"venue.deletePricingRule": ecrit("prix"),', '"venue.deletePricingRule": ecrit("salle"),',
      {"garde": "chaque ligne d'ACTION : une méthode de client qui existe, qui ÉCRIT, et la capacité de sa route est CELLE de la ligne"})
cible("T-8. ⛔ R-2 — le changement d'e-mail du compte n'a plus de ligne", TABLE,
      '  "account.changeEmail": ecrit("compte"),\n', '  // ligne retirée\n',
      {"garde": "⛔ TOUTE écriture d'un client de l'app Pro a SA ligne, ou une exemption que le serveur confirme — une ligne retirée rougit ici"})
cible("T-9. ⛔ R-2 — l'entrée « Calendrier » diverge de la route qu'elle ouvre", TABLE,
      '"nav.calendar": { capability: "agenda"', '"nav.calendar": { capability: "devis"',
      {"garde": "chaque ligne d'ENTRÉE nomme la route qui la justifie, et sa capacité est CELLE de la ligne"})
cible("T-10. ⛔ R-3 — couche éteinte, le compte commun ne voit plus rien", TABLE,
      "if (role === null) return true;", "if (role === null) return false;",
      {"table": "⛔ la couche ÉTEINTE (aucun rôle) : tout, comme aujourd'hui", "ecrans": "la navigation, le panneau et le menu d'hier (trois entrées)"})
cible("T-11. ⛔ un identifiant inconnu est ACCEPTÉ (fermé par défaut perdu)", TABLE,
      "if (!Object.prototype.hasOwnProperty.call(PRO_ACCESS, id)) return false;", "if (!Object.prototype.hasOwnProperty.call(PRO_ACCESS, id)) return true;",
      {"table": "⛔ un identifiant inconnu est refusé à un rôle (fermé par défaut), même à un Manager"})
cible("T-12. ⛔ le MODE de la ligne est ignoré (tout se juge en lecture)", TABLE,
      "return peut(role, regle.capability, regle.mode);", 'return peut(role, regle.capability, "read");',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "la navigation : quatre entrées, sans « Ma salle »"})

# ── L — le rôle retenu (`staff-layer-state.ts`, `staff-layer-context.tsx`).
cible("L-1. ⛔ S-342 — l'adoption ne retient pas le rôle du membre", ETAT,
      "lastRole: member.role, epoch:", "lastRole: state.lastRole, epoch:",
      {"etat": "aucun avant une identification ; celui du membre adopté ensuite", "ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("L-2. ⛔ S-342 — la couche éteinte garde le rôle d'avant", ETAT,
      "lastMemberId: null, lastRole: null, shown: true", "lastMemberId: null, lastRole: state.lastRole, shown: true",
      {"etat": "la couche éteinte et le changement de compte l'effacent"})
cible("L-3. ⛔ S-342 — sous le verrou le rôle se lit dans le membre (qui n'y est plus)", CONTEXTE,
      "accessRole: state.lastRole,", "accessRole: state.member?.role ?? null,",
      {"ecrans": "sous le voile, la navigation d'un employé reste sans « Ma salle »"})

# ── V — le geste masqué et l'écran fermé (`staff-access-view.tsx`).
cible("V-1. ⛔ R-3 — un geste refusé est rendu quand même", VUE,
      "return can(access) ? <>{children}</> : null;", "return can(access) || access.length > 0 ? <>{children}</> : null;",
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("V-2. ⛔ S-341 — l'écran fermé monte sa page (la garde ne regarde que le tableau de bord)", VUE,
      "if (can(entry)) return <>{children}</>;", 'if (can("nav.dashboard")) return <>{children}</>;',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles"})
cible("V-3. ⛔ S-341 — le retour au tableau de bord est offert même quand il est fermé (une boucle)", VUE,
      '{can("nav.dashboard") ? (', '{can("nav.dashboard") || entry.length > 0 ? (',
      {"gestes": "la table refuse d'écrire les devis : le tableau de bord est un écran fermé, sans boucle vers lui-même > un refus, et AUCUN lien « retour au tableau de bord »"})
cible("V-4. ⛔ S-341 — la page fermée est montée avec le refus (à la place de l'en-tête, qu'elle porte elle-même)", VUE,
      "<ProHeader />", "{children}",
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles"})

# ── R — les routes (`App.tsx`).
cible("R-1. ⛔ la page Compte sort de la garde d'écran", APP,
      '<StaffScreen entry="menu.settings">\n              <AccountSettingsPage />\n            </StaffScreen>', '<AccountSettingsPage key="sans-garde" />',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /compte", "garde": "chaque route PRO de `App.tsx` (sous `RequireProSession`) passe par `StaffScreen`, avec une entrée de la table"})
cible("R-2. ⛔ « Ma salle » (la liste) s'ouvre avec l'entrée du tableau de bord", APP,
      '<StaffScreen entry="nav.venues">\n              <VenueListPage />', '<StaffScreen entry="nav.dashboard">\n              <VenueListPage />',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles"})
cible("R-3. ⛔ « Nouvelle salle » s'ouvre avec l'entrée des demandes", APP,
      '<StaffScreen entry="menu.addVenue">', '<StaffScreen entry="nav.requests">',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles/nouvelle"})
cible("R-4. ⛔ l'assistant d'une salle s'ouvre avec l'entrée du calendrier", APP,
      '<StaffScreen entry="nav.venues">\n              <EditVenuePage />', '<StaffScreen entry="nav.calendar">\n              <EditVenuePage />',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles/v1"})
cible("R-5. ⛔ le tableau de bord exige le compte : l'employé n'a plus d'écran d'accueil", APP,
      '<StaffScreen entry="nav.dashboard">\n              <DashboardPage />', '<StaffScreen entry="menu.settings">\n              <DashboardPage />',
      {"ecrans": "le panneau du tableau de bord : sans « Ma salle »"})

# ── N — la navigation, le menu, le panneau, la portée de salle.
cible("N-1. ⛔ Q2 (a) — la navigation ne filtre plus", NAVIGATION,
      "{entries.filter((entry) => can(entry.access)).map((entry) => (", "{entries.map((entry) => (",
      {"ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("N-2. ⛔ Q2 (a) — le panneau ne filtre plus", PANNEAU,
      "{entries.filter((entry) => can(entry.access)).map((entry) => (", "{entries.map((entry) => (",
      {"ecrans": "le panneau du tableau de bord : sans « Ma salle »"})
cible("N-3. ⛔ Q2 (a) — le menu offre « Ajouter une salle » à tous", ENTETE,
      '...(can("menu.addVenue") ? [', '...(can("nav.dashboard") ? [',
      {"ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("N-4. ⛔ Q2 (a) — le menu offre « Paramètres » à tous", ENTETE,
      '...(can("menu.settings") ? [', '...(can("nav.requests") ? [',
      {"ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("N-5. ⛔ Q2 (a) — sans salle, « Créer ma salle » est offert à tous", PORTEE,
      '<StaffOnly access="menu.addVenue">', '<StaffOnly access="nav.dashboard">',
      {"ecrans": "sans aucune salle, le tableau de bord le dit SANS proposer d'en créer une"})
cible("N-6. ⛔ l'entrée « Ma salle » de la navigation se juge comme les demandes", NAVIGATION,
      '{ to: VENUES_PATH, access: "nav.venues",', '{ to: VENUES_PATH, access: "nav.requests",',
      {"ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("N-7. ⛔ l'entrée « Ma salle » du panneau se juge comme les demandes", PANNEAU,
      '{ to: VENUES_PATH, access: "nav.venues",', '{ to: VENUES_PATH, access: "nav.requests",',
      {"ecrans": "le panneau du tableau de bord : sans « Ma salle »"})

# ── G — les gestes d'écriture.
cible("G-1. ⛔ « Continuer » (la recherche de la fiche) ne suit plus la ligne des clients", PARCOURS,
      '<StaffOnly access="clients.lookup">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "le contact du parcours — la table refuse d'ÉCRIRE les clients > « Continuer » (la recherche de la fiche)"})
cible("G-2. ⛔ « Bloquer la date » ne suit plus la ligne des demandes", PARCOURS,
      '<StaffOnly access="bookings.accept">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "les issues du devis — « Bloquer la date » écrit AUSSI les demandes > la table refuse d'écrire les demandes : « Bloquer la date » disparaît, « Enregistrer sans bloquer » reste"})
cible("G-3. ⛔ « Accepter » ne suit plus la table", DEMANDES,
      '<StaffOnly access="bookings.accept">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("G-4. ⛔ « Refuser » ne suit plus la table", DEMANDES,
      '<StaffOnly access="bookings.decline">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("G-5. ⛔ « Annuler la réservation » ne suit plus la table", DEMANDES,
      '<StaffOnly access="bookings.cancel">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Annuler » sur une date verrouillée"})
cible("G-6. ⛔ « Annuler le rendez-vous » ne suit plus la table", VISITES,
      '<StaffOnly access="venue.cancelVisitBooking">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("G-7. ⛔ les blocages de dates ne suivent plus la ligne de l'agenda", ASSISTANT,
      '<StaffOnly access="venue.createAvailabilityBlock">', '<StaffOnly access="nav.venues">',
      {"gestes": "l'assistant d'une salle (Manager) — la table refuse d'écrire l'agenda > les tarifs d'un créneau (prix) et les blocages de dates (agenda), à l'étape 4"})
cible("G-8. ⛔ les prestations ne suivent plus leur ligne", ASSISTANT,
      '<StaffOnly access="services.create">', '<StaffOnly access="nav.venues">',
      {"gestes": "l'assistant d'une salle (Manager) — la table refuse d'écrire les prestations > les prestations, à l'étape 5"})
cible("G-9. ⛔ les tarifs d'un créneau ne suivent plus la ligne des prix", CRENEAUX,
      '<StaffOnly access="venue.createPricingRule">', '<StaffOnly access="venue.createSlotTemplate">',
      {"gestes": "l'assistant d'une salle (Manager) — la table refuse d'écrire les prix > les tarifs d'un créneau (prix) et les blocages de dates (agenda), à l'étape 4"})
cible("G-10. ⛔ le lien « Calendrier » de l'assistant ne suit plus la ligne de l'agenda", ASSISTANT,
      '<StaffOnly access="nav.calendar">', '<StaffOnly access="nav.venues">',
      {"gestes": "le lien « Calendrier » — la table refuse de LIRE l'agenda > ni dans la navigation ni au pied de l'assistant"})

# ── F — le REFUS qui se lit comme un refus (R-4).
cible("F-1. ⛔ R-4 — la règle unique rend toujours le message de panne", ERREURS,
      "return isCapabilityRefusal(error) ? STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED : fallback;", "return isCapabilityRefusal(error) ? fallback : fallback;",
      {"refus": "« Ma salle » — refus > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-2. ⛔ R-4 — aucune erreur n'est reconnue comme un refus", ERREURS,
      'return classifyStaffError(error).kind === "rights";', 'return classifyStaffError(error).kind === "rate-limit";',
      {"refus": "« Ma salle » — refus > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-3. ⛔ R-4 — une PANNE se lit comme un refus", ERREURS,
      "return isCapabilityRefusal(error) ? STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED : fallback;", "return STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED || fallback;",
      {"refus": "« Ma salle » — panne > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-4. ⛔ la disponibilité refusée dit « la mise à jour a échoué »", LISTE,
      'setActionError(t(failureKey(err, "venue.ui.status.updateError")));', 'setActionError(t(err ? "venue.ui.status.updateError" : "venue.ui.status.updateError"));',
      {"refus": "« Ma salle » — refus > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-5. ⛔ la suppression refusée depuis la liste se lit comme un échec", LISTE,
      't(failureKey(err, "venue.ui.delete.error")) : apiErrorMessage(err));', 't("venue.ui.delete.error") : apiErrorMessage(err));',
      {"refus": "« Ma salle » — refus > supprimer depuis la liste"})
cible("F-6. ⛔ la liste refusée se lit comme un chargement en échec", LISTE,
      '{t(state.refused ? "staff.errors.capabilityDenied" : "venue.ui.list.loadError")}', '{t("venue.ui.list.loadError")}',
      {"refus": "« Ma salle » — refus > la liste elle-même refusée à la lecture (la page)"})
cible("F-7. ⛔ le fournisseur des salles ne retient pas le refus", SALLES,
      'const echec: ProVenuesState = isCapabilityRefusal(error) ? { kind: "error", refused: true } : { kind: "error" };', 'const echec: ProVenuesState = { kind: "error" };',
      {"refus": "« Ma salle » — refus > la liste elle-même refusée à la lecture (la page)"})
cible("F-8. ⛔ la portée de salle propose « Réessayer » sur un refus", PORTEE,
      "if (state.refused) {", "if (state.refused && count > 99) {",
      {"refus": "« Ma salle » — refus > la liste refusée à la lecture (un écran global) : pas de « Réessayer » pour un refus"})
cible("F-9. ⛔ la carte d'une salle lit un refus comme une lecture en panne", PUBLICATION,
      '{t(state.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}', '{t("publicationReview.loadError")}',
      {"refus": "« Ma salle » — refus > le refus de publication illisible sur la carte"})
cible("F-10. ⛔ l'étape « Publication » lit un refus comme une panne", PUBLICATION,
      '{t(review.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}', '{t("publicationReview.loadError")}',
      {"refus": "l'assistant d'une salle — refus > le refus de publication à l'étape « Publication »"})
cible("F-11. ⛔ la lecture du refus de publication ne retient pas le refus", PUBLICATION,
      'if (!cancelled) setState(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "error" });', 'if (!cancelled) setState(cause ? { kind: "error" } : { kind: "error" });',
      {"refus": "« Ma salle » — refus > le refus de publication illisible sur la carte"})
cible("F-12. ⛔ la suppression refusée depuis l'assistant se lit comme un échec", ASSISTANT,
      'setFormError(t(failureKey(err, "venue.ui.delete.error")));', 'setFormError(t(err ? "venue.ui.delete.error" : "venue.ui.delete.error"));',
      {"refus": "l'assistant d'une salle — refus > supprimer la salle"})
cible("F-13. ⛔ la lecture refusée d'une salle se lit comme une panne", ASSISTANT,
      '{t(state.kind === "error" && state.refused ? "staff.errors.capabilityDenied" : "venue.ui.form.loadError")}', '{t("venue.ui.form.loadError")}',
      {"refus": "l'assistant d'une salle — refus > la lecture de la salle"})
cible("F-14. ⛔ l'ordre des photos refusé se lit comme une désynchronisation", PHOTOS,
      'setSectionError(t(failureKey(error, "venue.ui.photos.orderError")));', 'setSectionError(t(error ? "venue.ui.photos.orderError" : "venue.ui.photos.orderError"));',
      {"refus": "l'assistant d'une salle — refus > l'ordre des photos"})
cible("F-15. ⛔ le rafraîchissement refusé de la galerie se lit comme une panne", PHOTOS,
      'setSectionError(t(failureKey(error, "venue.ui.photos.refreshError")));', 'setSectionError(t(error ? "venue.ui.photos.refreshError" : "venue.ui.photos.refreshError"));',
      {"refus": "l'assistant d'une salle — refus > le rafraîchissement de la galerie après une suppression"})
cible("F-16. ⛔ le compteur des visites refusé se lit « indisponible »", PANNEAU,
      'setVisits({ kind: isCapabilityRefusal(cause) ? "refused" : "error" });', 'setVisits({ kind: cause ? "error" : "error" });',
      {"refus": "le tableau de bord — refus > les deux compteurs du panneau"})
cible("F-17. ⛔ le compteur des demandes refusé se lit « indisponible »", PANNEAU,
      'setPending({ kind: isCapabilityRefusal(cause) ? "refused" : "error" });', 'setPending({ kind: cause ? "error" : "error" });',
      {"refus": "le tableau de bord — refus > les deux compteurs du panneau"})
cible("F-18. ⛔ le compteur refusé s'affiche avec la phrase de la panne", PANNEAU,
      'state.kind === "refused" ? t("staff.ui.denied.short") : t("venue.ui.aside.countError")', 'state.kind === "refused" ? t("venue.ui.aside.countError") : t("venue.ui.aside.countError")',
      {"refus": "le tableau de bord — refus > les deux compteurs du panneau"})
cible("F-19. ⛔ la transformation refusée se lit « résumé indisponible »", PANNEAU,
      'setConversionFailure(failureKey(cause, "venue.ui.aside.quotesUnavailable"));', 'setConversionFailure(cause ? "venue.ui.aside.quotesUnavailable" : "venue.ui.aside.quotesUnavailable");',
      {"refus": "le tableau de bord — refus > la transformation des devis"})
cible("F-20. ⛔ le calendrier refusé se lit « n'a pas pu être chargé »", CALENDRIER,
      'if (!cancelled) setError(t(failureKey(cause, "venue.ui.calendar.error")));', 'if (!cancelled) setError(t(cause ? "venue.ui.calendar.error" : "venue.ui.calendar.error"));',
      {"refus": "le calendrier — refus > la lecture des disponibilités"})
cible("F-21. ⛔ le catalogue refusé se lit comme un catalogue illisible", PARCOURS,
      '{t(catalogue.refused ? "staff.errors.capabilityDenied" : "venue.ui.walkin.servicesError")}', '{t("venue.ui.walkin.servicesError")}',
      {"refus": "le catalogue du parcours sur place — refus > les prestations refusées"})
cible("F-22. ⛔ la page Compte lit un refus comme un échec de lecture", COMPTE,
      'setLoadFailure(failureKey(cause, "account.ui.deletion.loadFailed"));', 'setLoadFailure(cause ? "account.ui.deletion.loadFailed" : "account.ui.deletion.loadFailed");',
      {"refus": "la page Compte — refus > la lecture de la demande de suppression"})
cible("F-23. ⛔ le refus d'« Accepter » s'efface quand la liste se relit", DEMANDES,
      "if (isCapabilityRefusal(cause)) setError(toMessageRef.current(cause));", "if (isCapabilityRefusal(cause)) setError(null);",
      {"refus": "une demande refusée RESTE lisible après la relecture de la liste > le refus de capacité d'« Accepter » ne s'efface pas quand la liste se relit"})

# ── S — la garde de source (aucune entrée sans capacité).
cible("S-1. ⛔ une entrée de la navigation perd son `access`", NAVIGATION,
      '{ to: REQUESTS_PATH, access: "nav.requests",', "{ to: REQUESTS_PATH, /* acces retire */",
      {"garde": "chaque entrée de la navigation et du panneau porte son `access`"})
cible("S-2. ⛔ une entrée du panneau perd son `access`", PANNEAU,
      '{ to: CALENDAR_PATH, access: "nav.calendar",', "{ to: CALENDAR_PATH, /* acces retire */",
      {"garde": "chaque entrée de la navigation et du panneau porte son `access`"})

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-7 — une clé du refus manque en ARABE", CATALOGUE_AR,
      '"short": "غير مسموح"', '"courtRetire": "غير مسموح"',
      {"catalogue": "chaque clé écrite dans une source existe en FRANÇAIS et en ARABE"})
cible("C-2. ⛔ R-7 — un texte du refus est recopié en français dans le catalogue arabe", CATALOGUE_AR,
      '"title": "شاشة غير متاحة",', '"title": "Écran non disponible",',
      {"catalogue": "aucun texte vide ; aucun texte arabe identique au français (une copie non traduite)"})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ Q2 (a) — dans le navigateur, la navigation ne filtre plus", NAVIGATION,
      "{entries.filter((entry) => can(entry.access)).map((entry) => (", "{entries.map((entry) => (",
      {"e2e-r64": "D-1 — l'EMPLOYÉ"})
cible("X-2. ⛔ S-341 — dans le navigateur, l'écran fermé monte sa page", VUE,
      "if (can(entry)) return <>{children}</>;", 'if (can("nav.dashboard")) return <>{children}</>;',
      {"e2e-r64": "D-1 — l'EMPLOYÉ"})
cible("X-3. ⛔ Q2 (a) — dans le navigateur, le menu offre « Paramètres » à un employé", ENTETE,
      '...(can("menu.settings") ? [', '...(can("nav.requests") ? [',
      {"e2e-r64": "D-1 — l'EMPLOYÉ"})
cible("X-4. ⛔ R-3 — dans le navigateur, le Manager ne voit plus tout (le rôle retenu est celui d'un employé)", CONTEXTE,
      "accessRole: state.lastRole,", 'accessRole: state.lastRole === null ? null : "EMPLOYEE",',
      {"e2e-r64": "D-2 — le MANAGER"})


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
SHA_DEPART = "1f55363141a641daa9ee4bda08974c008d2492e1"
# ⛔ D366 (rang 68, R-6) : le contrôle porte sur la plage CLOSE du rang 64, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier ce que le rang 64 s'interdisait. Les mutations, elles, se jouent contre le code courant.
SHA_FIN = "28dc35dc0671e4de187dfdd981b52636907d3f03"
PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 64, `1f55363..28dc35d` (`git diff --name-only`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire : un chemin d'`apps/api`
    ou une migration est reconnu interdit, un fichier de `apps/pro` ne l'est pas. Le contrôle imprime ce qu'il a COMPARÉ (le nombre de fichiers examinés) à côté du verdict (D290)."""
    positifs = ["apps/api/src/a.ts", "packages/api-client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql"]
    negatifs = ["apps/pro/src/staff/a.ts", "apps/client/src/a.ts", "e2e/specs/a.ts", "packages/i18n/messages/fr.json"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle R-2 ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle R-2 ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle R-2 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    print(f"  contrôle R-2 {'✓' if not interdits else '✗'} {len(fichiers)} fichier(s) du rang 64 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle R-2 (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, dans la plage `1f55363..28dc35d` du rang 64) :")
    if not controle_r2():
        print("✗ ABANDON : R-2 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R64_FILTRE n'est admis qu'avec R64_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R64_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R64_SEULEMENT) — jamais après une modification du harnais.")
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
