#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 71 (D369) : L36-3c, la fin de session côté serveur — (A) la déconnexion du compte de la salle ferme la session du membre (ME-15), (B) la rotation du secret ferme toutes les sessions
avec la valeur NEUVE `PIN_SECRET_ROTATED` (une migration) ; et deux trous du verrou dans le Pro — (C) la boîte « Changer mon mot de passe » du menu, (D) le mot de passe temporaire d'un membre.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) — les modes de défaillance de `docs/preuves/D369/modes-de-defaillance.md` :
  · (A) l'ordre et les cookies (module pur `account-logout.ts`), l'instruction du magasin (session VIVANTE, ligne de journal, acteur lu en base), le contrôleur (haché, cookie du membre effacé s'il est présenté) (A-*) ;
  · (B) la fin des sessions vivantes par la valeur neuve, dans la transaction, comptée à l'identique par le `--dry-run`, la ligne de journal, l'enveloppe, la migration, le type partagé (B-*) ;
  · (C) la boîte du menu fermée au verrou (C-*) ; (D) le temporaire effacé au verrou, la marque du portillon, la phrase au même responsable (D-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r71-fin-de-session.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r71.py                  # les cibles unitaires — celles d'intégration et du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r71.py --int --e2e      # + PostgreSQL réel (`test:int`) et le navigateur réel (la pile e2e sur 3100/3101/5273/5274)
    R71_DECOUVERTE=1 python3 neutralisation/neutralize-r71.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R71_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 71, R-3 et table d'ouverture § D) n'est pas une mutation : une COMPARAISON — dans la plage CLOSE du lot (départ → le commit du code, forme de S-373 : jamais l'arbre
d'aujourd'hui), aucune ligne d'`apps/client`, de `packages/ui`, de `packages/api-client`, et UNE seule migration : celle du lot.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) qu'aucune IMAGE de la boîte du menu ou du temporaire ne soit peinte entre le rendu verrouillé et l'effet qui ferme (MD-C5, MD-D10 : la condition AU RENDU
est une défense en profondeur ; retirer seule cette condition laisse jsdom vert — mutation ÉQUIVALENTE dans jsdom, sans cible) ; (2) une requête TIERCE sans `SameSite` (raisonnement) ; (3) une réponse perdue sur le
réseau ; (4) un lecteur d'écran réel et le regard sur l'écran (gestes de Ko).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r70.py` ; changent le jeu de cibles, la table des mesures et le contrôle de
périmètre.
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

SAUVEGARDE = ".neutralisation-r71"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r71")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R71_DECOUVERTE") == "1"
# `R71_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R71_FILTRE", "").split(",") if p]
# `R71_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R71_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires de l'API : (A) l'ordre et les cookies (module pur), l'instruction du magasin ; (B) le module de rotation ; les gardes de SOURCE du personnel.
    "logout-pur": _vitest("@zwadj/api", "src/auth/account-logout.spec.ts"),
    "magasin": _vitest("@zwadj/api", "src/staff/staff-account-logout.spec.ts"),
    "rotation": _vitest("@zwadj/api", "src/staff/staff-pin-rotation.spec.ts"),
    "sources": _vitest("@zwadj/api", "src/staff/staff-source-guards.spec.ts"),
    # ── intégration (`--int`, PostgreSQL réel) : (A) la déconnexion ; (B) la rotation, le schéma, la migration sur base non vide.
    "int-logout": _vitest_int("test/int/staff-account-logout.int-spec.ts"),
    "int-rotation": _vitest_int("test/int/staff-pin-rotation.int-spec.ts"),
    "int-schema": _vitest_int("test/int/staff-schema.int-spec.ts"),
    "int-migration": _vitest_int("test/int/migration-non-empty.int-spec.ts"),
    # ── unitaires du Pro : (C) et (D) à l'écran ; la marque du portillon ; la carte des membres (V-1).
    "verrou": _pro("src/staff/staff-lock-secrets.test.tsx"),
    "unnoted": _pro("src/staff/staff-layer-unnoted.test.ts"),
    "membres": _pro("src/staff/staff-members-section.test.tsx"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r71": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r71-fin-de-session.e2e.ts", "--reporter=list"],
}
MESURES_INT = {"int-logout", "int-rotation", "int-schema", "int-migration"}
MESURES_E2E = {"e2e-r71"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 71, D369) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R71_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

LOGOUT_PUR = "apps/api/src/auth/account-logout.ts"
CONTROLEUR = "apps/api/src/auth/auth.controller.ts"
MAGASIN = "apps/api/src/staff/staff-store.prisma.ts"
ROTATION = "apps/api/src/staff/staff-pin-rotation.ts"
SCRIPT = "apps/api/prisma/rotate-staff-pins.ts"
TYPES = "packages/types/src/staff.ts"
MIGRATION = "apps/api/prisma/migrations/20261205100000_staff_session_pin_secret_rotated/migration.sql"
ENTETE = "apps/pro/src/shell/pro-header.tsx"
ETAT = "apps/pro/src/staff/staff-layer-state.ts"
FOURNISSEUR = "apps/pro/src/staff/staff-layer-context.tsx"
CARTE = "apps/pro/src/staff/staff-members-section.tsx"

FERMETURE_DU_MEMBRE = "endStaffSession: jetonDuMembre === undefined ? null : () => this.staffSessions.endSessionOnAccountLogout({ tokenHash: this.tokens.hash(jetonDuMembre) }),"
EFFACEMENT_DU_COOKIE = "if (cookies?.[STAFF_SESSION_COOKIE] !== undefined) res.clearCookie(STAFF_SESSION_COOKIE,"
ORDRE = """  if (steps.endStaffSession !== null) {
    try {
      await steps.endStaffSession();
    } catch (erreur) {
      premiere = { erreur };
    }
  }
  try {
    await steps.revokeRefresh();
  } catch (erreur) {
    premiere ??= { erreur };
  }"""
ORDRE_INVERSE = """  try {
    await steps.revokeRefresh();
  } catch (erreur) {
    premiere = { erreur };
  }
  if (steps.endStaffSession !== null) {
    try {
      await steps.endStaffSession();
    } catch (erreur) {
      premiere ??= { erreur };
    }
  }"""
FIN_DES_SESSIONS = """    UPDATE pro_staff_sessions AS rs SET ended_at = now(), end_reason = ${ROTATION_END_REASON}::"StaffSessionEndReason"
      FROM pro_staff_members AS rm
     WHERE rm.id = rs.member_id
       AND rm.status = 'ACTIVE'
       AND rs.ended_at IS NULL
       AND rs.expires_at > now()
       AND rs.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)`;"""
COMPTE_DES_SESSIONS = """      FROM pro_staff_sessions AS rs JOIN pro_staff_members AS rm ON rm.id = rs.member_id
     WHERE rm.status = 'ACTIVE'
       AND rs.ended_at IS NULL
       AND rs.expires_at > now()
       AND rs.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)`;"""
ANNONCE_DU_TEMPORAIRE = "    temporaryShown(issued === null ? null : issued.name);"

# ── A — (A) la déconnexion du compte ferme la session du membre présentée (ME-15) : l'ordre et les cookies, le contrôleur, l'instruction du magasin.
cible("A-1. ⛔ MD-A3 — la déconnexion du compte ne ferme PLUS la session du membre (ME-15 rouverte)", CONTROLEUR,
      FERMETURE_DU_MEMBRE, "endStaffSession: null,", {"int-logout": 'MD-A3, MD-A8 — la session VIVANTE du Manager'})
cible("A-2. ⛔ MD-A13 — le magasin reçoit le jeton EN CLAIR (aucune session ne se trouve : rien n'est fermé)", CONTROLEUR,
      "tokenHash: this.tokens.hash(jetonDuMembre)", "tokenHash: jetonDuMembre", {"int-logout": 'MD-A3, MD-A13, MD-A15 — LE CHEMIN DE ME-15'})
cible("A-3. ⛔ MD-A3 — le cookie du membre n'est PAS effacé par la réponse", CONTROLEUR,
      EFFACEMENT_DU_COOKIE, 'if (cookies?.[STAFF_SESSION_COOKIE] === "jamais") res.clearCookie(STAFF_SESSION_COOKIE,', {"int-logout": 'MD-A2 — un cookie de membre MAL FORMÉ'})
cible("A-4. ⛔ S-396, MD-A1 — le cookie du membre est effacé même quand il n'est PAS présenté (un en-tête de plus pour un compte CLIENT)", CONTROLEUR,
      EFFACEMENT_DU_COOKIE, "if (cookies !== null) res.clearCookie(STAFF_SESSION_COOKIE,", {"int-logout": 'MD-A1 — un compte CLIENT'})
cible("A-5. ⛔ MD-A5 — l'ORDRE est inversé : le jeton de rafraîchissement d'abord, la session du membre ensuite", LOGOUT_PUR,
      ORDRE, ORDRE_INVERSE, {"logout-pur": 'MD-A5 — une session de membre présentée'})
cible("A-6. ⛔ MD-A4 — un échec de la session du membre ARRÊTE tout : le jeton n'est pas révoqué, les cookies ne s'effacent pas", LOGOUT_PUR,
      "      premiere = { erreur };\n    }\n  }", "      throw erreur;\n    }\n  }", {"logout-pur": 'MD-A4 — la fermeture de la session du membre échoue'})
cible("A-7. ⛔ S-394 — les cookies ne s'effacent PLUS après un échec (l'erreur part avant l'effacement)", LOGOUT_PUR,
      "  steps.clearCookies();\n  if (premiere !== null) throw premiere.erreur;", "  if (premiere !== null) throw premiere.erreur;\n  steps.clearCookies();", {"logout-pur": 'MD-A6 — la révocation du jeton échoue', "int-logout": 'MD-A4 — la base REFUSE la fin de la session'})
cible("A-8. ⛔ S-394 — un échec est TU : la déconnexion répond « ok » alors qu'une fermeture a échoué", LOGOUT_PUR,
      "  if (premiere !== null) throw premiere.erreur;", "  if (premiere !== null) void premiere.erreur;", {"logout-pur": 'les DEUX échouent', "int-logout": 'MD-A7 — le JOURNAL refuse la ligne'})
cible("A-9. ⛔ MD-A10 — une session DÉJÀ terminée est réécrite (sa date, une seconde ligne)", MAGASIN,
      "           AND sortie.ended_at IS NULL\n", "           AND sortie.ended_at IS NOT DISTINCT FROM sortie.ended_at\n", {"magasin": 'MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`', "int-logout": 'MD-A10, MD-A17 — « Quitter ce poste »'})
cible("A-10. ⛔ MD-A9 — une session INACTIVE (morte) est réécrite `LOGOUT`", MAGASIN,
      "           AND sortie.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)\n", "           AND sortie.last_activity_at IS NOT NULL\n", {"magasin": 'MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`', "int-logout": 'MD-A9 — INACTIVE au-delà de la limite'})
cible("A-11. ⛔ MD-A9 — une session au PLAFOND (morte) est réécrite `LOGOUT`", MAGASIN,
      "           AND sortie.expires_at > now()\n", "           AND sortie.expires_at IS NOT NULL\n", {"magasin": 'MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`', "int-logout": 'MD-A9 — au PLAFOND'})
cible("A-12. ⛔ MD-A7 — une fin SANS trace : la ligne `staff.logout` n'est plus écrite", MAGASIN,
      "      if (fermee === undefined) return { ended: false };", "      if (fermee !== null) return { ended: true };", {"magasin": 'MD-A7, MD-A8 — une session terminée', "int-logout": 'MD-A3, MD-A8 — la session VIVANTE du Manager'})
cible("A-13. ⛔ MD-A8 — la ligne porte le MAUVAIS acteur (le membre à la place du compte de la salle)", MAGASIN,
      '{ userId: fermee.userId, role: "PRO" }', '{ userId: fermee.memberId, role: "PRO" }', {"magasin": 'MD-A7, MD-A8 — une session terminée', "int-logout": 'MD-A3, MD-A8 — la session VIVANTE du Manager'})
cible("A-14. ⛔ MD-A12 — D11 : TOUTES les sessions du membre se ferment (celle d'un autre poste comprise)", MAGASIN,
      "         WHERE sortie.token_hash = ${input.tokenHash}\n", "         WHERE sortie.member_id = (SELECT p.member_id FROM pro_staff_sessions p WHERE p.token_hash = ${input.tokenHash})\n", {"int-logout": 'MD-A12 — D11'})
cible("A-15. ⛔ S-395 — un membre NON actif : sa session est réécrite `LOGOUT`", MAGASIN,
      "           AND membre.status = 'ACTIVE'\n", "           AND membre.status IS NOT NULL\n", {"magasin": 'MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`'})

# ── B — (B) la rotation ferme toutes les sessions vivantes, avec la valeur NEUVE (une migration).
cible("B-1. ⛔ MD-B1 — la rotation ne ferme AUCUNE session", ROTATION,
      "    const sessionsEnded = await terminerLesSessionsVivantes(tx);", "    const sessionsEnded = 0;", {"rotation": 'MD-B1, MD-B2, MD-B11 — UNE instruction termine', "int-rotation": 'MD-B1 à MD-B4, MD-B12 (rang 71)'})
cible("B-2. ⛔ MD-B2 — la rotation écrit une raison EXISTANTE (`LOGOUT`) : le journal ment", ROTATION,
      'end_reason = ${ROTATION_END_REASON}::"StaffSessionEndReason"', "end_reason = 'LOGOUT'", {"rotation": 'MD-B1, MD-B2, MD-B11 — UNE instruction termine', "sources": 'rang 59, R-2 — le module de rotation ne NOMME aucun appareil', "int-rotation": 'MD-B1 à MD-B4, MD-B12 (rang 71)'})
cible("B-3. ⛔ MD-B4 — la rotation ferme aussi les sessions MORTES d'inactivité (la condition d'inactivité tombe de la fin)", ROTATION,
      FIN_DES_SESSIONS, FIN_DES_SESSIONS.replace("\n       AND rs.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)`;", "`;"), {"rotation": 'MD-B1, MD-B2, MD-B11 — UNE instruction termine', "int-rotation": 'MD-B1 à MD-B4, MD-B12 (rang 71)'})
cible("B-4. ⛔ MD-B6 — le `--dry-run` compte AUTRE CHOSE que ce que la rotation ferme (la condition d'inactivité tombe du comptage)", ROTATION,
      COMPTE_DES_SESSIONS, COMPTE_DES_SESSIONS.replace("\n       AND rs.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)`;", "`;"), {"rotation": 'MD-B6 — le comptage du `--dry-run` porte les MÊMES', "int-rotation": 'le résultat dit combien de membres seraient effacés'})
cible("B-5. ⛔ MD-B8 — « rien à faire » ignore les sessions : des sessions vivantes sans état de PIN ne sont pas fermées par une rotation qui les voit", ROTATION,
      '    if (count === 0 && sessionsEnded === 0) return { outcome: "NOTHING" };', '    if (count === 0) return { outcome: "NOTHING" };', {"rotation": 'MD-B8 — des sessions vivantes mais AUCUN état de PIN', "int-rotation": 'MD-B8 (rang 71)'})
cible("B-6. ⛔ MD-B5 — la fin des sessions est écrite HORS de la transaction : un journal ou un commit qui échoue la laisse derrière lui", ROTATION,
      "    const sessionsEnded = await terminerLesSessionsVivantes(tx);", "    const sessionsEnded = await terminerLesSessionsVivantes(db);", {"rotation": 'MD-B5 — une fin de session REFUSÉE', "int-rotation": 'un journal qui REFUSE la ligne'})
cible("B-7. ⛔ MD-B10 — la ligne de journal ne dit plus combien de sessions ont été fermées", ROTATION,
      "    before: { membersWithPinState: cleared, liveSessions: sessionsEnded },", "    before: { membersWithPinState: cleared, liveSessions: 0 },", {"rotation": "la ligne de journal est d'acteur `SCRIPT`", "int-rotation": 'MD-B8 (rang 71)'})
cible("B-8. ⛔ MD-B6 — le `--dry-run` FERME les sessions (il écrit)", ROTATION,
      "      const sessionsEnded = await compterLesSessionsVivantes(tx);", "      const sessionsEnded = await terminerLesSessionsVivantes(tx);", {"rotation": '`--dry-run` : il COMPTE (les membres ET les sessions vivantes', "int-rotation": 'le résultat dit combien de membres seraient effacés'})
cible("B-9. ⛔ MD-B15 — le type PARTAGÉ diverge de la base (la valeur renommée)", TYPES,
      '  PIN_SECRET_ROTATED: "PIN_SECRET_ROTATED"', '  PIN_SECRET_ROTATED: "SECRET_ROTATED"', {"rotation": 'MD-B1, MD-B2, MD-B11 — UNE instruction termine', "int-schema": 'trois tables, trois énumérations'})
cible("B-10. ⛔ MD-B13, MD-B14 — la MIGRATION ajoute une autre valeur", MIGRATION,
      "ADD VALUE IF NOT EXISTS 'PIN_SECRET_ROTATED';", "ADD VALUE IF NOT EXISTS 'SECRET_ROTATED';", {"int-schema": 'trois tables, trois énumérations', "int-migration": 'MD-B14 — la migration passe sur la base NON'})
cible("B-11. ⛔ MD-B16 — l'enveloppe ne dit plus combien de sessions elle a fermées", SCRIPT,
      "et ${r.sessionsEnded} session(s) ouverte(s) du personnel ont été fermées", "et des session(s) ouverte(s) du personnel ont été fermées", {"int-rotation": 'avec le nom de la base, retapé'})
cible("B-12. ⛔ S-399, MD-B12 — le module de rotation se met à NOMMER les appareils", ROTATION,
      "export const ROTATION_END_REASON = StaffSessionEndReason.PIN_SECRET_ROTATED;", "export const ROTATION_END_REASON = StaffSessionEndReason.PIN_SECRET_ROTATED;\nexport const APPAREILS_TOUCHES = \"pro_staff_devices\";", {"sources": 'rang 59, R-2 — le module de rotation ne NOMME aucun appareil'}, "insertion")

# ── C — (C) la boîte « Changer mon mot de passe » du MENU se ferme au verrou.
cible("C-1. ⛔ MD-C1 à MD-C4 — la boîte du menu ne se ferme PLUS au verrou (ni au rendu, ni par l'état)", ENTETE,
      '  const sessionActive = staff.phase === "active";', "  const sessionActive = true;", {"verrou": "C-1 ⛔ MD-C1 — l'INACTIVITÉ"})
cible("C-2. ⛔ MD-C1 — la boîte n'est fermée qu'AU RENDU : son état reste ouvert, elle REVIENT au même membre", ENTETE,
      "    if (!sessionActive) setPasswordOpen(false);", "    if (!sessionActive) void setPasswordOpen;", {"verrou": "C-1 ⛔ MD-C1 — l'INACTIVITÉ"})

# ── D — (D) le temporaire ne survit pas au verrou ; la marque du portillon ; la phrase au même responsable.
cible("D-1. ⛔ MD-D1, MD-D4 — le temporaire n'est plus EFFACÉ au verrou : il revient au même responsable", CARTE,
      "    setIssued(null);\n    setPending(null);", "    void setIssued;\n    setPending(null);", {"verrou": "D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ"})
cible("D-2. ⛔ MD-D2, MD-D4 — la carte ne dit plus au portillon qu'un temporaire est à l'écran : aucune phrase au retour", CARTE,
      ANNONCE_DU_TEMPORAIRE, "    temporaryShown(null);", {"verrou": 'D-2 ⛔ MD-D2 — « Verrouiller »'})
cible("D-3. ⛔ MD-D6 — un temporaire NOTÉ n'est pas retiré de l'écran pour le portillon : une phrase sans objet au retour", CARTE,
      ANNONCE_DU_TEMPORAIRE, "    if (issued !== null) temporaryShown(issued.name);", {"verrou": 'D-5 ⛔ MD-D6 — le temporaire NOTÉ'})
cible("D-4. ⛔ MD-D7 — quitter la page laisse la marque « à l'écran » : un verrou pendant l'absence pose une phrase sans objet", CARTE,
      "  useEffect(() => () => temporaryShown(null), [temporaryShown]);", "  useEffect(() => undefined, [temporaryShown]);", {"verrou": 'D-6 MD-D7 — quitter la page'})
cible("D-5. ⛔ MD-D8 — la phrase ne part plus au geste suivant confirmé", CARTE,
      "    setCapability(null);\n    dismissUnnoted();", "    setCapability(null);\n    void dismissUnnoted;", {"verrou": 'D-7 ⛔ MD-D8 — la phrase part au geste suivant'})
cible("D-6. ⛔ MD-D4 — la carte n'affiche plus la phrase", CARTE,
      "{open && layer.unnotedTemporary !== null ? (", '{open && layer.unnotedTemporary === "jamais" ? (', {"verrou": "D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ"})
cible("D-7. ⛔ MD-D1 à MD-D3 — le portillon ne pose plus la marque quand l'application se couvre", ETAT,
      '  if (state.temporaryOnScreen !== null && state.phase !== "active" && state.lastMemberId !== null) {', '  if (state.temporaryOnScreen !== null && state.phase === "jamais" && state.lastMemberId !== null) {', {"unnoted": 'U-1 ⛔ MD-D2 — « Verrouiller »', "verrou": 'D-3 ⛔ MD-D3 — le REFUS de session (401)'})
cible("D-8. ⛔ MD-D5 — un AUTRE membre identifié n'efface plus la marque", ETAT,
      "  if (state.unnotedTemporary !== null && state.member !== null && state.member.id !== state.unnotedTemporary.managerId) return { ...state, unnotedTemporary: null };",
      "  if (state.unnotedTemporary !== null && state.member !== null && state.member.id !== state.unnotedTemporary.managerId) return state;", {"unnoted": 'U-8 ⛔ MD-D5 — un AUTRE membre prend le poste', "verrou": 'D-4 ⛔ MD-D5 — un AUTRE responsable déverrouille'})
cible("D-9. ⛔ MD-D8 — « la phrase a servi » n'efface plus la marque", ETAT,
      "      return state.unnotedTemporary === null ? state : { ...state, unnotedTemporary: null };", "      return state;", {"unnoted": 'U-9 ⛔ MD-D8 — la phrase a servi', "verrou": 'D-7 ⛔ MD-D8 — la phrase part au geste suivant'})
cible("D-10. — la couche ÉTEINTE n'efface plus la marque", ETAT,
      '  if (state.phase === "off" && (state.temporaryOnScreen !== null || state.unnotedTemporary !== null)) return { ...state, temporaryOnScreen: null, unnotedTemporary: null };',
      '  if (state.phase === "jamais") return state;', {"unnoted": 'U-10 — un AUTRE compte, ou la couche ÉTEINTE'})
cible("D-11. ⛔ MD-D4 — le fournisseur n'expose plus la marque", FOURNISSEUR,
      "      unnotedTemporary: state.unnotedTemporary?.memberName ?? null,", "      unnotedTemporary: null,", {"verrou": "D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ"})
cible("D-12. ⛔ MD-D2 — le fournisseur ne transmet plus « un temporaire est à l'écran »", FOURNISSEUR,
      '  const temporaryShown = useCallback((memberName: string | null) => dispatch({ type: "temporary-shown", memberName }), []);',
      "  const temporaryShown = useCallback((memberName: string | null) => void memberName, []);", {"verrou": 'D-2 ⛔ MD-D2 — « Verrouiller »'})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r71-fin-de-session.e2e.ts`.
cible("X-1. ⛔ (navigateur) ME-15 rouverte : la déconnexion du compte ne ferme plus la session du membre", CONTROLEUR,
      FERMETURE_DU_MEMBRE, "endStaffSession: null,", {"e2e-r71": 'E-1 — (A) ME-15'})
cible("X-2. ⛔ (navigateur) la boîte du menu reste au-dessus de l'écran de verrouillage", ENTETE,
      '  const sessionActive = staff.phase === "active";', "  const sessionActive = true;", {"e2e-r71": 'E-2 — (C) la boîte'})
cible("X-3. ⛔ (navigateur) la carte ne dit plus « non noté » au même responsable", CARTE,
      ANNONCE_DU_TEMPORAIRE, "    temporaryShown(null);", {"e2e-r71": "E-3 — (D) « Verrouiller » avant d'avoir noté"})
cible("X-4. ⛔ (navigateur) le temporaire n'est plus effacé au verrou par l'inactivité : il revient au même responsable", CARTE,
      "    setIssued(null);\n    setPending(null);", "    void setIssued;\n    setPending(null);", {"e2e-r71": "E-4 — (D) l'INACTIVITÉ couvre l'écran"})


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


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 71, R-3 ; table d'ouverture, § D : « aucune ligne d'apps/client, de packages/ui, de packages/api-client ; UNE migration, celle du lot ») — pas une mutation : une
# COMPARAISON sur la plage CLOSE du lot (S-373).
SHA_DEPART = "84bc3bc8579cac119c4b4b6374eeefd85d3d5e9c"
SHA_FIN = "3aa4790cfbdcd7b6b44f49fc72b0c45cd021bd33"
PERIMETRE_INTERDIT = ("apps/client/", "packages/ui/", "packages/api-client/")
MIGRATION_DU_LOT = "apps/api/prisma/migrations/20261205100000_staff_session_pin_secret_rotated/migration.sql"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or ("/migrations/" in c and c != MIGRATION_DU_LOT)


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 71 (`git diff`) : aucun chemin du périmètre interdit, et la migration du lot PRÉSENTE (une, la sienne). Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a
    COMPARÉ (D290)."""
    positifs = ["apps/client/src/a.ts", "packages/ui/src/a.tsx", "packages/api-client/src/a.ts", "apps/api/prisma/migrations/20261206000000_autre/migration.sql"]
    negatifs = ["apps/api/src/auth/a.ts", "apps/pro/src/staff/a.tsx", "packages/types/src/staff.ts", "packages/i18n/messages/fr.json", MIGRATION_DU_LOT, "e2e/specs/a.ts", "docs/preuves/D369/a.md", "neutralisation/a.py"]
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
    migration_presente = MIGRATION_DU_LOT in fichiers
    ok = not interdits and migration_presente
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 71 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · migration du lot présente : {migration_presente} (attendu True) · calibration 2 bras ✓")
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
    print("contrôle de périmètre (aucune ligne d'`apps/client`, de `packages/ui`, `packages/api-client` ; UNE migration, celle du lot ; plage close du rang 71) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (un fichier interdit, ou la migration du lot absente) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R71_FILTRE n'est admis qu'avec R71_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R71_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R71_SEULEMENT) — jamais après une modification du harnais.")
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if (_est_int(c) and not AVEC_INT) or (_est_e2e(c) and not AVEC_E2E))
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --int ni --e2e) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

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
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if (AVEC_INT and AVEC_E2E) else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
