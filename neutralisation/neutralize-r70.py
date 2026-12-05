#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 70 (D368) : L36-4e, la gestion des membres par le Manager (K-19 à K-22) ; `apps/pro` et les catalogues FR et AR.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · LA RÈGLE DU SECRET (R-2), point par point : le portillon, l'historique, le stockage, l'attribut, l'acquittement, le démontage, la fonction de séparation (S-1 à S-9) ;
  · sous le verrou (S-298, LA-5, LA-6) : la carte reste montée, aucune lecture, les boîtes se ferment (V-1 à V-4) ;
  · la liste : états, dates au fuseau d'Alger, MA ligne sans gestes, réponses mal formées, panne, un employé (L-1 à L-10) ;
  · la création (C-1 à C-6), les gestes derrière leur boîte et la relecture (G-1 à G-5), l'échec près de la ligne (F-1 à F-4), la table d'accès (A-1, A-2) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r70-gestion-membres.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r70.py                  # les cibles unitaires (aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r70.py --e2e            # + le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R70_DECOUVERTE=1 python3 neutralisation/neutralize-r70.py --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R70_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 70) n'est pas une mutation : une COMPARAISON — dans la plage CLOSE du lot (départ → le commit du code, forme de S-373 : jamais l'arbre d'aujourd'hui), aucune ligne d'`apps/api`, d'`apps/client`,
de `packages/types`, `packages/ui`, `packages/api-client`, ni de migration (`packages/i18n`, les catalogues, est du lot).
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) un lecteur d'écran réel ; (3) le regard sur l'écran, dont l'arabe à 360 px (gestes de Ko) ; (4) le serveur des membres
(mesuré par `neutralize-r56.py`).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r69.py` par `docs/preuves/D368/neutralisation/construction/assembler-r70.py` ;
changent le jeu de cibles, la table des mesures et le contrôle d'invariance.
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

SAUVEGARDE = ".neutralisation-r70"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r70")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R70_DECOUVERTE") == "1"
# `R70_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R70_FILTRE", "").split(",") if p]
# `R70_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R70_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires : la section des membres, sa logique pure, ses gardes de source, les gardes générales du personnel, la table d'accès.
    "membres": _pro("src/staff/staff-members-section.test.tsx"),
    "pur": _pro("src/staff/staff-members.test.ts"),
    "source": _pro("src/staff/staff-members-source-guard.test.ts"),
    "gardes": _pro("src/staff/staff-source-guard.test.ts"),
    "acces": _pro("src/staff/staff-access-source-guard.test.ts"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r70": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r70-gestion-membres.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = set()
MESURES_E2E = {"e2e-r70"}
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

# ═══ LES CIBLES (rang 70, D368) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R70_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

SECTION = "apps/pro/src/staff/staff-members-section.tsx"
PUR = "apps/pro/src/staff/staff-members.ts"
EQUIPE = "apps/pro/src/staff/staff-team-section.tsx"
FOURNISSEUR = "apps/pro/src/staff/staff-layer-context.tsx"
ACCES = "apps/pro/src/staff/staff-access.ts"
PATRON = "apps/pro/src/lib/row-failures.tsx"

POSER_CREATION = "        closeForm();\n        setIssued({ name: split.member.accountName, secret: split.secret });\n"
ETAT_SECRET = "const [issued, setIssued] = useState<{ name: string; secret: IssuedSecret } | null>(null);"
TRI_DU_GESTE = "      if (isCapabilityRefusal(error)) setCapability(classifyStaffError(error));\n      else record(id, error);\n"
AIGUILLAGE = 'if (layer.accessRole === "MANAGER") return <TeamActive />;'
FERMETURE = "    setPasswordOpen(false);\n  }, [open]);"
ENVOI_CREATION = 'validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : role });'

# ── S — la règle du secret (R-2) : chacun de ses points.
cible("S-1. ⛔ le fournisseur LIT le temporaire au passage (il entre dans le portillon)", FOURNISSEUR,
      "      createMember: (input) => staff.createMember(input),", "      createMember: (input) => staff.createMember(input).then((r) => { void r.temporaryPassword; return r; }),", {"source": 'UN SEUL fichier de production lit `.temporaryPassword`', "source#2": 'ni le fournisseur, ni la logique pure'})
cible("S-2. ⛔ le temporaire est écrit dans l'historique", SECTION,
      POSER_CREATION, "        closeForm();\n        window.history.replaceState({ t: split.secret.password }, \"\");\n        setIssued({ name: split.member.accountName, secret: split.secret });\n", {"membres": "C-5 ⛔ R-2 : tant qu'il est affiché"})
cible("S-3. ⛔ le temporaire est écrit dans le stockage du navigateur", SECTION,
      POSER_CREATION, "        closeForm();\n        window.localStorage.setItem(\"zwadj.dernier\", split.secret.password);\n        setIssued({ name: split.member.accountName, secret: split.secret });\n", {"membres": "C-3 ⛔ après « Je l'ai noté »", "gardes": "staff/staff-members-section.tsx n'écrit dans aucun stockage"})
cible("S-4. ⛔ le temporaire est posé en attribut", SECTION,
      '<div className="staff-temporary">', '<div className="staff-temporary" data-secret={issued.secret.password}>', {"membres": "C-5 ⛔ R-2 : tant qu'il est affiché", "source": 'la section ne journalise rien'})
cible("S-5. ⛔ « Je l'ai noté » ne fait plus disparaître le temporaire", SECTION,
      "onAcknowledge={() => setIssued(null)}", "onAcknowledge={() => undefined}", {"membres": "C-3 ⛔ après « Je l'ai noté »"})
cible("S-6. ⛔ le temporaire survit au démontage et revient (gardé hors du composant)", SECTION,
      ETAT_SECRET, "const [issued, setIssuedState] = useState<any>(() => (window as any)['temporaire-' + ownId] ?? null);\n  const setIssued = (v: any) => { (window as any)['temporaire-' + ownId] = v; setIssuedState(v); };", {"membres": 'C-4 ⛔ la page quittée'})
cible("S-7. ⛔ la séparation rend le membre BRUT : le secret glissé dedans en sort", PUR,
      "  return { member, secret: { password, expiresAt } };", "  return { member: r.member as StaffMemberListItemDTO, secret: { password, expiresAt } };", {"pur": 'même si le serveur glissait le secret DANS le membre'})
cible("S-8. ⛔ un temporaire VIDE est accepté (un écran du secret vide)", PUR,
      '|| password === "" || typeof expiresAt !== "string"', '|| password === null || typeof expiresAt !== "string"', {"pur": 'un mot de passe vide : refusée'})
cible("S-9. ⛔ la réinitialisation ne montre plus son temporaire", SECTION,
      "        else setIssued({ name: split.member.accountName, secret: split.secret });", "        else void split;", {"membres": 'I-2 ⛔ confirmer'})

# ── V — sous le verrou (S-298, LA-5, LA-6).
cible("V-1. ⛔ la carte du responsable se démonte sous le verrou (le temporaire et la saisie perdus)", EQUIPE,
      AIGUILLAGE, 'if (layer.phase === "active" && layer.accessRole === "MANAGER") return <TeamActive />;', {"membres": 'V-1 ⛔ le MÊME responsable'})
cible("V-2. ⛔ la liste est lue SOUS le verrou", SECTION,
      "    if (open) void load();\n  }, [open, load]);", "    if (open || !open) void load();\n  }, [open, load]);", {"membres": 'V-1 ⛔ le MÊME responsable'})
cible("V-3. ⛔ la boîte de confirmation reste ouverte sous le verrou", SECTION,
      "    setPending(null);\n    setPasswordOpen(false);\n  }, [open]);", "    setPending((p) => p);\n    setPasswordOpen(false);\n  }, [open]);", {"membres": 'V-3 ⛔ la boîte de confirmation'})
cible("V-4. ⛔ « Changer mon mot de passe » reste ouvert sous le verrou", SECTION,
      FERMETURE, "    setPasswordOpen((p) => p);\n  }, [open]);", {"membres": 'V-4 « Changer mon mot de passe »'})

# ── L — la liste (K-19) et ce qu'une ligne offre.
cible("L-1. ⛔ un état se lit comme un autre", PUR,
      'TEMPORARY_EXPIRED: "staff.ui.members.stateTemporaryExpired",', 'TEMPORARY_EXPIRED: "staff.ui.members.stateMustChange",', {"membres": 'L-1 ⛔ les QUATRE états'})
cible("L-2. ⛔ la dernière connexion est lue à Londres", SECTION,
      "{ date: formatInstantDate(member.lastLoginAt, i18n.language) }", "{ date: formatInstantDate(member.lastLoginAt.slice(0, 10) + \"T12:00:00.000Z\", i18n.language) }", {"membres": 'L-2 ⛔ la dernière connexion'})
cible("L-3. ⛔ l'échéance du temporaire est lue à Londres", SECTION,
      "formatInstantDate(issued.secret.expiresAt, i18n.language)", "formatInstantDate(issued.secret.expiresAt.slice(0, 10) + \"T12:00:00.000Z\", i18n.language)", {"membres": 'C-2 ⛔ créer'})
cible("L-4. ⛔ MA ligne offre « Réinitialiser » et « Désactiver »", PUR,
      '  if (member.id === ownId) return "own";', '  if (member.id === ownId) return "manage";', {"membres": 'L-3 ⛔ sur MA ligne', "pur": 'MA ligne : le changement de mot de passe'})
cible("L-5. ⛔ une ligne désactivée offre encore des gestes", PUR,
      'return member.state === StaffAccountState.DISABLED ? "none" : "manage";', 'return "manage";', {"membres": 'L-3 ⛔ sur MA ligne', "pur": 'un autre membre : les gestes'})
cible("L-6. ⛔ sans identifiant de soi, les gestes sont offerts", PUR,
      'if (ownId === null) return "none";', 'if (ownId === null) return "manage";', {"pur": 'sans identifiant de soi'})
cible("L-7. ⛔ une ligne mal formée est acceptée", PUR,
      "  return lus.some((m) => m === null) ? null : (lus as StaffMemberListItemDTO[]);", "  return lus as StaffMemberListItemDTO[];", {"pur": 'une ligne nulle parmi des bonnes'})
cible("L-8. ⛔ une réponse mal formée devient une liste vide, présentée comme un fait", SECTION,
      "      if (read === null) {\n        setListProblem(OUTAGE);\n", "      if (read === null) {\n        setMembers([]);\n", {"membres": 'L-8 ⛔ une liste MAL FORMÉE'})
cible("L-9. ⛔ « Réessayer » ne s'offre qu'au refus de droits", SECTION,
      '{listProblem.kind === "rights" ? null : (', '{listProblem.kind !== "rights" ? null : (', {"membres": 'L-6 ⛔ une PANNE de lecture', "membres#2": 'L-7 ⛔ un 403 de CAPACITÉ à la lecture'})
cible("L-10. ⛔ un EMPLOYÉ voit la section du responsable", EQUIPE,
      AIGUILLAGE, "if (layer.accessRole !== null) return <TeamActive />;", {"membres": 'L-4 un EMPLOYÉ ne voit rien'})

# ── C — la création (K-20).
cible("C-1. ⛔ un rôle est présélectionné", SECTION,
      'const [role, setRole] = useState<string>("");', "const [role, setRole] = useState<string>(StaffRole.EMPLOYEE);", {"membres": "C-1 le formulaire n'apparaît"})
cible("C-2. ⛔ le rôle n'est plus requis au navigateur", SECTION,
      "onChange={() => setRole(choice)} required />", "onChange={() => setRole(choice)} />", {"membres": "C-1 le formulaire n'apparaît"})
cible("C-3. ⛔ le rôle saisi n'est pas celui envoyé", SECTION,
      ENVOI_CREATION, 'validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : StaffRole.MANAGER });', {"membres": 'C-2 ⛔ créer'})
cible("C-4. ⛔ la création n'est plus à vol unique", SECTION,
      "if (createInFlight.current) return;", "if (createInFlight.current && event === null) return;", {"membres": 'C-7 ⛔ un second envoi'})
cible("C-5. ⛔ la liste n'est pas relue après une création", SECTION,
      "      createInFlight.current = false;\n      setCreating(false);\n      void load();", "      createInFlight.current = false;\n      setCreating(false);\n      void 0;", {"membres": 'C-6 ⛔ nom déjà pris'})
cible("C-6. ⛔ un refus de capacité à la création s'écrit dans le formulaire", SECTION,
      "      if (isCapabilityRefusal(error)) setCapability(classifyStaffError(error));\n      else setFormError(say(classifyStaffError(error)));", "      setFormError(say(classifyStaffError(error)));", {"membres": 'C-9 ⛔ un 403 de capacité à la création'})

# ── G — les gestes (K-21, K-22) : la boîte, le vol, la relecture.
cible("G-1. ⛔ « Réinitialiser » part sans confirmation", SECTION,
      'onClick={() => setPending({ kind: "reset", member })}', 'onClick={() => void run({ kind: "reset", member })}', {"membres": 'I-1 ⛔ « Réinitialiser » ouvre'})
cible("G-2. ⛔ « Désactiver » part sans confirmation", SECTION,
      'onClick={() => setPending({ kind: "disable", member })}', 'onClick={() => void run({ kind: "disable", member })}', {"membres": 'D-1 ⛔ la boîte dit'})
cible("G-3. ⛔ la désactivation ne se présente plus comme une destruction", SECTION,
      'destructive={pending?.kind === "disable"}', "destructive={false}", {"membres": 'D-1 ⛔ la boîte dit'})
cible("G-4. ⛔ les gestes d'une ligne restent allumés pendant le vol", SECTION,
      "const inFlight = busy.has(member.id);", 'const inFlight = busy.has("");', {"membres": "F-6 ⛔ pendant qu'un geste"})
cible("G-5. ⛔ la liste n'est plus relue après un geste", SECTION,
      "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void load();", "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void 0;", {"membres": 'I-3 ⛔ un membre désactivé AILLEURS'})

# ── F — l'échec près de la ligne (R-4).
cible("F-1. ⛔ le geste suivant n'efface plus le message de la ligne", SECTION,
      "    forget(id);\n", "    void id;\n", {"membres": 'F-1 ⛔ il survit à la relecture'})
cible("F-2. ⛔ le message n'est plus écrit près de la ligne", SECTION,
      "{failures.has(member.id) ? <RowFailure message={say(classifyStaffError(failures.get(member.id)))} /> : null}", "{null}", {"membres": 'F-2 ⛔ un geste sur une AUTRE ligne'})
cible("F-3. ⛔ le message n'est plus annoncé (plus de role=alert)", PATRON,
      '<p className="field-error" role="alert" style={{ margin: 0 }}>', '<p className="field-error" style={{ margin: 0 }}>', {"membres": 'F-3 ⛔ 429'})
cible("F-4. ⛔ un refus de capacité part sous la ligne", SECTION,
      TRI_DU_GESTE, "      record(id, error ?? null);\n", {"membres": 'F-4 ⛔ un 403 de CAPACITÉ reste'})

# ── A — la table d'accès (R-3 : les écritures neuves ont leur ligne, à la capacité du serveur).
cible("A-1. ⛔ une écriture des membres n'a plus de ligne", ACCES,
      '"staff.disableMember": ecrit("personnel"),', '"staff.disableMembre": ecrit("personnel"),', {"acces": "TOUTE écriture d'un client"})
cible("A-2. ⛔ une ligne diverge du serveur", ACCES,
      '"staff.createMember": ecrit("personnel"),', '"staff.createMember": ecrit("salle"),', {"acces": "chaque ligne d'ACTION"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r70-gestion-membres.e2e.ts`.
cible("X-1. ⛔ (navigateur) MA ligne offre les deux gestes", PUR,
      '  if (member.id === ownId) return "own";', '  if (member.id === ownId) return "manage";', {"e2e-r70": 'E-1 — scénario e'})
cible("X-2. ⛔ (navigateur) « Je l'ai noté » ne fait plus disparaître le temporaire", SECTION,
      "onAcknowledge={() => setIssued(null)}", "onAcknowledge={() => undefined}", {"e2e-r70": 'E-1 — scénario e'})
cible("X-3. ⛔ (navigateur) la liste n'est plus relue après un geste", SECTION,
      "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void load();", "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void 0;", {"e2e-r70": 'E-1 — scénario e'})
cible("X-4. ⛔ (navigateur) le rôle saisi n'est pas celui envoyé : l'employé devient responsable", SECTION,
      ENVOI_CREATION, 'validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : StaffRole.MANAGER });', {"e2e-r70": 'E-1 — scénario e', "e2e-r70#2": 'E-2 — scénario d'})
cible("X-5. ⛔ (navigateur) un échec de geste n'est plus écrit près de la ligne", SECTION,
      TRI_DU_GESTE, "      setCapability(classifyStaffError(error));\n", {"e2e-r70": 'E-1 — scénario e'})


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


# ── LE CONTRÔLE D'INVARIANCE DE R-1 (consigne du rang 70 : « AUCUNE ligne d'apps/api ni de packages/types, api-client, ui ; aucune migration ») — pas une mutation : une COMPARAISON sur la plage CLOSE du lot (S-373).
SHA_DEPART = "a95519c38164654cfe69f8c39410650d4bea6af0"
SHA_FIN = "608c08f4b340421ad6268de4ca378bff2493083c"
PERIMETRE_INTERDIT = ("apps/api/", "apps/client/", "packages/types/", "packages/ui/", "packages/api-client/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 70 (`git diff`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/src/a.ts", "apps/client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "packages/api-client/src/a.ts", "apps/api/prisma/migrations/x/migration.sql"]
    negatifs = ["apps/pro/src/staff/a.tsx", "packages/i18n/messages/fr.json", "e2e/specs/a.ts", "docs/preuves/D368/a.md", "neutralisation/a.py"]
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
    ok = not interdits
    print(f"  contrôle R-1 {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 70 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle R-1 (aucune ligne d'`apps/api`, d'`apps/client`, de `packages/types`, `ui`, `api-client` ni de migration ; plage close du rang 70) :")
    if not controle_r2():
        print("✗ ABANDON : R-1 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R70_FILTRE n'est admis qu'avec R70_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R70_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R70_SEULEMENT) — jamais après une modification du harnais.")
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
