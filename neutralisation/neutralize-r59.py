#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 59 (D357), LOT « DEUX FINITIONS DU PIN AVANT LES ÉCRANS » (CHEMIN D'IDENTITÉ, méthode RENFORCÉE) : le haché du PIN LIÉ AU MEMBRE (R-1) et la rotation du secret par EFFACEMENT (R-2).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · le HACHEUR (L-*) : l'entrée du HMAC lie le membre (le PIN seul, la concaténation ambiguë, l'étiquette de version, la vérification, le factice, le hachage) ;
  · le SERVICE (S-*) : l'identifiant du membre passé au hacheur sur CHAQUE chemin (activation, connexion, changement de mot de passe, K-23 — avec l'identifiant LU EN BASE —, refus factice) ;
  · le MAGASIN (M-*) : l'identifiant tiré d'avance par la base (UUIDv7) et ÉCRIT par l'INSERT du Manager ;
  · la ROTATION (T-*) : les cinq colonnes effacées, le filtre, la ligne de journal d'acteur SCRIPT (une, dans la transaction, seulement si quelqu'un a été touché), `--dry-run`, la confirmation par le nom de la base ;
  · l'ENVELOPPE du script (E-*), jouée pour de vrai contre la base de TEST ; les gardes de SOURCE (G-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r59.py            # les cibles qui n'exigent PAS de base (unitaires) — les cibles d'intégration sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r59.py --int      # + les cibles d'intégration : PostgreSQL réel, base recréée par `setup-global` à chaque mesure
    R59_DECOUVERTE=1 python3 neutralisation/neutralize-r59.py [--int]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
    R59_DECOUVERTE=1 R59_CLASSE=unit|int python3 …                      # ne joue QUE les mesures de cette classe
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL (R-9 de D349) : première ligne de la sortie et de CHAQUE journal de mesure ; un harnais modifié en cours de campagne ⇒ la campagne est rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D323) : la ligne « Tests » compte au moins un test en échec ; le titre attendu y est marqué en échec ET la PREMIÈRE
ligne de son bloc « FAIL … > titre » — en-têtes regroupés sautés — est une `AssertionError`. ⚠ Ce lot est de méthode RENFORCÉE (chemin d'identité) : ses verdicts s'écrivent en assertions NATIVES (`toBe`,
`toEqual`), jamais par `.expect(<statut>)` de supertest ni par une requête de Testing Library, qui lèvent une `Error` (S-192 refusée, D352).
⛔ VITEST 3.2.7 : la lecture est calibrée sur SA sortie ; toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : ancre 1 → 0 ET marqueur n → n + 1 pour une SUBSTITUTION ; ancre 1 → 1 ET marqueur n → n + 1 pour une INSERTION. ⚠ Le remplacement d'une substitution ne doit jamais
être une SOUS-CHAÎNE de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT, avec sa mesure, à la place de la cible retirée.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT, ILS NE S'ÉCRIVENT PAS DE MÉMOIRE : `R59_DECOUVERTE=1` liste, par cible, ce qui rougit ; le dictionnaire TITRES est écrit à partir de ce relevé par `remplir-titres.py`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI navigateur — aucun écran ne consomme le PIN (L36-4) ; (2) le COÛT d'un HMAC de plus par connexion et d'un `argon2` ; (3) l'exécution du script sur une base
qui n'est pas celle des tests (celle de Ko : jamais) ; (4) la rotation en PRODUCTION (aucun déploiement n'existe) ; (5) une session déjà ouverte, que le script ne touche pas (aucune notion de « session ouverte par PIN »).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Moteur, lecteur et calibration : LUS dans `neutralize-r58.py` (D356, lui-même fabriqué depuis `neutralize-r57.py`, `neutralize-r56.py`
puis `neutralize-r44.py`) par `docs/preuves/D357/neutralisation/construire-r59.py` — aucune ligne du moteur n'est retapée ; seuls l'en-tête, les mesures, les cibles et les constantes changent.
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

EMPREINTE_HARNAIS = hashlib.sha256(open(__file__, "rb").read()).hexdigest()
print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")


def _entete_journal() -> str:
    return f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})\n"


SAUVEGARDE = ".neutralisation-r59"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r59")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R59_DECOUVERTE") == "1"
# `R59_FILTRE="L-,S-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R59_FILTRE", "").split(",") if p]
CLASSE = os.environ.get("R59_CLASSE", "")  # « unit » | « int » — POUR LA DÉCOUVERTE SEULEMENT


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    return ["pnpm", "--filter", "@zwadj/api", "exec", "vitest", "run", "-c", "vitest.config.int.ts", fichier]


MESURES = {
    # ── unitaires : API (`@zwadj/api`).
    "hacheur": _vitest("@zwadj/api", "src/staff/staff-pin-hasher.spec.ts"),
    "rotation": _vitest("@zwadj/api", "src/staff/staff-pin-rotation.spec.ts"),
    "service": _vitest("@zwadj/api", "src/staff/staff-session.service.spec.ts"),
    "magasin": _vitest("@zwadj/api", "src/staff/staff-store.prisma.spec.ts"),
    "sources": _vitest("@zwadj/api", "src/staff/staff-source-guards.spec.ts"),
    # ── mesures d'INTÉGRATION (PostgreSQL réel, `--int`) : la base est recréée par `setup-global` à chaque lancement ; les migrations sont REJOUÉES depuis les fichiers.
    "int-binding": _vitest_int("test/int/staff-pin-binding.int-spec.ts"),
    "int-rotation": _vitest_int("test/int/staff-pin-rotation.int-spec.ts"),
    "int-emission": _vitest_int("test/int/staff-pin-issue.int-spec.ts"),
}
MESURES_INT = {m for m in MESURES if m.startswith("int-")}
AVEC_INT = "--int" in sys.argv

HACHEUR = "apps/api/src/staff/staff-pin-hasher.ts"
SERVICE = "apps/api/src/staff/staff-session.service.ts"
MAGASIN = "apps/api/src/staff/staff-store.prisma.ts"
ROTATION = "apps/api/src/staff/staff-pin-rotation.ts"
SCRIPT = "apps/api/prisma/rotate-staff-pins.ts"

CIBLES: list[dict] = []
A_DECOUVRIR = "?"


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures, genre: str = "substitution") -> None:
    """`mesures` : une LISTE de noms de mesure (les titres viennent de TITRES, relevés par la découverte) ou {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


def _normaliser_mesures() -> None:
    """Une liste de noms de mesure devient {nom → titre} d'après TITRES (« identifiant|mesure »). Une mesure sans titre relevé porte « ? » : la campagne refuse de juger (hors découverte)."""
    for c in CIBLES:
        if isinstance(c["mesures"], dict):
            continue
        ident = c["libelle"].split(".")[0]
        gardees = [m for m in c["mesures"] if f"{ident}|{m}" in TITRES or not TITRES_RELEVES]
        c["mesures"] = {m: TITRES.get(f"{ident}|{m}", A_DECOUVRIR) for m in gardees}
    vides = [c["libelle"].split(".")[0] for c in CIBLES if not c["mesures"]]
    if vides and not DECOUVERTE:
        print(f"✗ {len(vides)} cible(s) sans AUCUNE mesure qui mord au relevé : {', '.join(vides)} — la retirer par écrit (mutation équivalente) ou réparer la mesure ; aucun verdict n'est rendu.")
        sys.exit(2)


# ── L — R-1 : le HACHÉ du PIN est LIÉ AU MEMBRE (le hacheur `staff-pin-hasher.ts`).
cible("L-1. ⛔ R-1 — le HMAC ne porte plus que sur le PIN SEUL (le défaut du rang 58, S-271) : deux membres de même PIN ont le même haché, et un haché se TRANSPLANTE d'un membre à un autre", HACHEUR,
      r'''    return createHmac("sha256", this.secret).update(JSON.stringify([STAFF_PIN_HMAC_LABEL, memberId, pin])).digest();''',
      r'''    return createHmac("sha256", this.secret).update(pin).digest();''', ["hacheur", "int-binding", "sources"])
cible("L-2. ⛔ R-1 — l'entrée du HMAC est une CONCATÉNATION (`identifiant + PIN`) au lieu d'un tableau sérialisé : deux couples distincts peuvent donner le même texte (« ab » + « c », « a » + « bc »)", HACHEUR,
      r'''update(JSON.stringify([STAFF_PIN_HMAC_LABEL, memberId, pin]))''', r'''update(memberId + pin)''', ["hacheur"])
cible("L-3. ⛔ R-1 — l'ÉTIQUETTE de version disparaît de l'entrée : le haché n'est plus séparé de tout autre usage du même secret ni de la version suivante du format", HACHEUR,
      r'''[STAFF_PIN_HMAC_LABEL, memberId, pin]''', r'''[memberId, pin]''', ["hacheur"])
cible("L-4. ⛔ R-1 — la VÉRIFICATION calcule sur un identifiant VIDE : le haché d'un membre se vérifie avec l'identifiant de n'importe quel autre", HACHEUR,
      r'''    const calcule = this.digest(memberId, pin);''', r'''    const calcule = this.digest("", pin);''', ["hacheur"])
cible("L-5. ⛔ R-3 — le chemin FACTICE calcule sur un identifiant VIDE : son calcul n'est plus celui d'une vérification sur les valeurs reçues", HACHEUR,
      r'''    timingSafeEqual(this.digest(memberId, pin), FACTICE);''', r'''    timingSafeEqual(this.digest("", pin), FACTICE);''', ["hacheur"])
cible("L-6. ⛔ R-1 — le HACHAGE calcule sur un identifiant VIDE : tous les membres ont le même haché pour un même PIN", HACHEUR,
      r'''    return this.digest(memberId, pin).toString("hex");''', r'''    return this.digest("", pin).toString("hex");''', ["hacheur", "int-binding"])

# ── S — R-1 : le SERVICE passe l'identifiant du MEMBRE au hacheur, sur chaque chemin.
cible("S-1. ⛔ R-1 — à l'ACTIVATION, le PIN du Manager est haché avec un identifiant VIDE (et non celui qui sera écrit)", SERVICE,
      r'''      pinHash: this.pins.hash(memberId, pin),''', r'''      pinHash: this.pins.hash("", pin),''', ["service", "int-binding"])
cible("S-2. ⛔ R-1 — l'identifiant tiré d'avance n'est PAS transmis au magasin (l'INSERT en écrirait un autre que celui du haché)", SERVICE,
      r'''      accountNameKey: normalizeStaffAccountName(input.accountName),
      memberId,''', r'''      accountNameKey: normalizeStaffAccountName(input.accountName),
      memberId: "",''', ["service"])
cible("S-3. ⛔ R-1 — à la CONNEXION (K-15), le PIN candidat est haché avec l'identifiant de la SALLE au lieu de celui du membre", SERVICE,
      r'''      newPinHash: this.pins.hash(member.id, pin),''', r'''      newPinHash: this.pins.hash(layer.proProfileId, pin),''', ["service", "int-emission"])
cible("S-4. ⛔ R-1 — au CHANGEMENT de mot de passe (K-18), le PIN candidat est haché avec l'identifiant de la SALLE au lieu de celui du membre", SERVICE,
      r'''      newPinHash: this.pins.hash(staff.memberId, pin)''', r'''      newPinHash: this.pins.hash(staff.proProfileId, pin)''', ["service", "int-emission"])
cible("S-5. ⛔ R-1 — K-23 vérifie avec l'identifiant du CORPS de la requête (la chaîne reçue, en majuscules) au lieu de celui LU EN BASE : le bon PIN est refusé", SERVICE,
      r'''    if (!this.pins.verify(member.id, input.pin, reservation.pinHash)) {''', r'''    if (!this.pins.verify(input.memberId, input.pin, reservation.pinHash)) {''', ["service", "int-binding"])
cible("S-6. ⛔ R-3 — le refus FACTICE de K-23 calcule sur un identifiant VIDE au lieu de l'identifiant reçu", SERVICE,
      r'''    this.pins.verifyAgainstDummy(memberId, pin);''', r'''    this.pins.verifyAgainstDummy("", pin);''', ["service"])

# ── M — R-1 : le MAGASIN tire l'identifiant d'avance et l'ÉCRIT.
cible("M-1. ⛔ R-1 — `allocateMemberId` ne rend plus l'identifiant tiré par la base", MAGASIN,
      r'''    return lignes[0]!.id;
  }

  // ⛔ K-14''', r'''    return "";
  }

  // ⛔ K-14''', ["magasin"])
cible("M-2. ⛔ R-1 — l'INSERT du Manager écrit l'identifiant de la SALLE à la place de l'identifiant tiré d'avance : le haché du PIN lie un identifiant qui n'est PAS celui du membre", MAGASIN,
      r'''VALUES (${input.memberId}::uuid, ${profil.id}::uuid, ${input.accountName},''', r'''VALUES (${profil.id}::uuid, ${profil.id}::uuid, ${input.accountName},''', ["magasin", "int-binding"])
cible("M-3. ⛔ invariant « IDs en UUIDv7 » — l'identifiant tiré d'avance est un UUID ALÉATOIRE (v4), plus un UUIDv7", MAGASIN,
      r'''SELECT uuidv7()::text AS id''', r'''SELECT gen_random_uuid()::text AS id''', ["magasin"])

# ── T — R-2 : la ROTATION par effacement (module pur `staff-pin-rotation.ts`).
cible("T-1. ⛔ R-2 — le haché du PIN n'est PAS effacé (la colonne n'est plus remise à zéro)", ROTATION,
      r'''  pinHash: null,''', r'''  pinHash: undefined,''', ["rotation", "int-rotation"])
cible("T-2. ⛔ R-2 — le COMPTEUR d'essais est remis à UN au lieu de zéro (un membre garde un essai consommé)", ROTATION,
      r'''  pinFailedCount: 0,''', r'''  pinFailedCount: 1,''', ["rotation", "int-rotation"])
cible("T-3. ⛔ R-2 — le VERROU du PIN n'est PAS levé (un PIN verrouillé le reste après la rotation)", ROTATION,
      r'''  pinLockedAt: null
}''', r'''  pinLockedAt: undefined
}''', ["rotation", "int-rotation"])
cible("T-4. ⛔ R-2 — l'ÉCHÉANCE du PIN n'est PAS effacée (la base refuse un haché nul avec une échéance : l'opération échoue)", ROTATION,
      r'''  pinExpiresAt: null,''', r'''  pinExpiresAt: undefined,''', ["rotation", "int-rotation"])
cible("T-5. ⛔ R-2 — le filtre ne retient plus les membres dont SEUL le compteur est au-dessus de zéro (un état de PIN laissé en place)", ROTATION,
      r'''{ pinFailedCount: { gt: 0 } }''', r'''{ pinFailedCount: { gt: 3 } }''', ["rotation"])
cible("T-6. ⛔ R-2 — la rotation n'écrit AUCUNE ligne de journal (une action sans trace, MD-ADM-6)", ROTATION,
      r'''    await tx.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });''', r'''    void pinRotationEntry(count, sessionsEnded);''', ["rotation", "int-rotation"])
cible("T-7. ⛔ R-2 — « rien à effacer » n'est plus reconnu : une ligne de journal est écrite pour une action qui n'a touché personne (et la construction de la ligne LÈVE)", ROTATION,
      r'''    if (count === 0 && sessionsEnded === 0) return { outcome: "NOTHING" };''', r'''    if (count === -1 && sessionsEnded === -1) return { outcome: "NOTHING" };''', ["rotation", "int-rotation"])
cible("T-8. ⛔ R-2 — la ligne de journal est d'acteur `ADMIN` au lieu de `SCRIPT`", ROTATION,
      r'''    actorRole: "SCRIPT",''', r'''    actorRole: "ADMIN",''', ["rotation", "int-rotation"])
cible("T-9. ⛔ R-2 — `--dry-run` n'est plus reconnu : il ÉCRIT (l'effacement et la ligne partent)", ROTATION,
      r'''    if (options.dryRun === true) {''', r'''    if (options.dryRun === false) {''', ["rotation", "int-rotation"])
cible("T-10. ⛔ MD-ADM-6 — la ligne de journal est écrite HORS de la transaction (par la base elle-même, pas par la transaction) : un commit qui échoue la laisse derrière lui", ROTATION,
      r'''    await tx.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });''', r'''    await db.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });''', ["rotation", "int-rotation"])
cible("T-11. ⛔ MD-ADM-6 — l'EFFACEMENT est écrit HORS de la transaction : un journal ou un commit qui échoue le laisse derrière lui", ROTATION,
      r'''    const { count } = await tx.proStaffMember.updateMany(''', r'''    const { count } = await db.proStaffMember.updateMany(''', ["rotation", "int-rotation"])
cible("T-12. ⛔ « refus sans confirmation » — le nom retapé n'est plus comparé à celui de la base : n'importe quel nom confirme", ROTATION,
      r'''  if (args.confirm !== databaseName) return''', r'''  if (args.confirm === "") return''', ["rotation", "int-rotation"])
cible("T-13. ⛔ « refus sans confirmation » — `--dry-run` EXIGE la confirmation (il n'écrit rien : il n'en a pas besoin)", ROTATION,
      r'''  if (args.dryRun) return { ok: true };''', r'''  if (args.dryRun && false) return { ok: true };''', ["rotation"])
cible("T-14. ⛔ « refus sans confirmation » — une adresse sans nom de base rend la chaîne VIDE au lieu de `null` : la confirmation d'une base illisible serait comparée à du vide", ROTATION,
      r'''    return nom === "" ? null : decodeURIComponent(nom);''', r'''    return nom;''', ["rotation"])

# ── E — R-2 : l'ENVELOPPE du script (arguments, confirmation, mode d'essai), jouée pour de vrai contre la base de TEST.
cible("E-1. ⛔ « refus sans confirmation » — l'enveloppe ne demande plus la confirmation (le verdict est toujours « ok ») : sans `--confirmer`, le script ÉCRIT", SCRIPT,
      r'''  const verdict = judgeRotationConfirmation(args, databaseNameOf(url));''', r'''  const verdict = { ok: true } as const;''', ["int-rotation"])
cible("E-2. ⛔ `--dry-run` — l'enveloppe ne le transmet plus à la rotation : l'essai ÉCRIT", SCRIPT,
      r'''{ dryRun: args.dryRun }''', r'''{ dryRun: false }''', ["int-rotation"])

# ── G — les gardes de SOURCE (un défaut introduit dans le code doit les faire rougir).
cible("G-1. ⛔ C-3, S-399 — le module de rotation se met à NOMMER les APPAREILS (il les toucherait ; RÉORIENTÉE au rang 71, D369 : il nomme désormais les sessions À BON DROIT, il les termine)", ROTATION,
      r'''export const PIN_ROTATE_ACTION = "staff.pin_rotate";''', r'''export const PIN_ROTATE_ACTION = "staff.pin_rotate";
export const APPAREILS_TOUCHES = "pro_staff_devices";''', ["sources"], "insertion")
cible("G-2. ⛔ MP-33 — un TROISIÈME site d'écriture de l'audit apparaît dans le module du personnel (le hacheur)", HACHEUR,
      r'''const FACTICE = Buffer.alloc(32);''', r'''const FACTICE = Buffer.alloc(32);
const troisiemeSite = auditLog.create({});''', ["sources"], "insertion")
cible("G-3. ⛔ MP-11 — un HMAC est calculé HORS du hacheur (le service)", SERVICE,
      r'''export class StaffSessionService {''', r'''const hmacAilleurs = createHmac("sha256", "x");
export class StaffSessionService {''', ["sources"], "insertion")


# ── TITRES : le titre (ou un fragment) du test qui doit rougir, par « identifiant|mesure ». ÉCRIT À PARTIR DU RELEVÉ de la découverte (jamais de mémoire) ; une mesure absente d'ici n'a pas mordu au relevé.
# <<TITRES>>
TITRES: dict[str, str] = {
    "L-1|sources": "rang 58 — le PIN et son secret : les gardes de SOURCE > ⛔ rang 59, R-1 — l'entrée du HMAC LIE le membre : le P",
    "L-1|int-binding": "⛔ R-1 — le MÊME PIN, deux membres : deux hachés différents en base > deux Managers de deux salles, le même PIN",
    "L-1|hacheur": "hash — HMAC-SHA-256 du PIN, avec le secret ET l'identifiant du membre > ⛔ la valeur est celle de la NORME : le",
    "L-2|hacheur": "hash — HMAC-SHA-256 du PIN, avec le secret ET l'identifiant du membre > ⛔ la valeur est celle de la NORME : le",
    "L-3|hacheur": "hash — HMAC-SHA-256 du PIN, avec le secret ET l'identifiant du membre > ⛔ la valeur est celle de la NORME : le",
    "L-4|hacheur": "verify — compare le PIN présenté au hachage stocké, pour CE membre > le bon PIN du bon membre contre son hacha",
    "L-5|hacheur": "même COÛT : un calcul de HMAC par chemin, mesuré par espion > ⛔ le calcul du factice porte sur l'identifiant E",
    "L-6|int-binding": "⛔ R-1 — le MÊME PIN, deux membres : deux hachés différents en base > deux Managers de deux salles, le même PIN",
    "L-6|hacheur": "hash — HMAC-SHA-256 du PIN, avec le secret ET l'identifiant du membre > ⛔ la valeur est celle de la NORME : le",
    "S-1|service": "activate — K-14 : le propriétaire crée le Manager > crée le Manager : hachage du mot de passe, clé normalisée ",
    "S-1|int-binding": "⛔ R-1 — le MÊME PIN, deux membres : deux hachés différents en base > deux Managers de deux salles, le même PIN",
    "S-2|service": "activate — K-14 : le propriétaire crée le Manager > crée le Manager : hachage du mot de passe, clé normalisée ",
    "S-3|service": "rang 58 — K-15 et K-18 rendent le PIN UNE fois, quand le magasin l'a installé > ⛔ la connexion : le PIN candid",
    "S-3|int-emission": "⛔ K-15 — la connexion par mot de passe rend un PIN NEUF si le membre n'en a pas de valable, UNE fois > la PREM",
    "S-4|service": "changePassword — K-18 : le compteur est PARTAGÉ avec la connexion (S-102) > un mot de passe actuel juste : rés",
    "S-4|int-emission": "⛔ K-18 — le changement de mot de passe suit la MÊME règle d'émission > PIN valable : `pin: null`, colonnes inc",
    "S-5|service": "pinLogin — la connexion par PIN (K-23) > ⛔ un PIN juste : UN calcul de HMAC (la vraie vérification, contre le ",
    "S-5|int-binding": "⛔ R-1 — K-23 vérifie avec l'identifiant LU EN BASE (garde posée : verte avant ce lot) > l'identifiant du corps",
    "S-6|service": "pinLogin — la connexion par PIN (K-23) > ⛔ rang 59, R-1 — le refus FACTICE paie le calcul sur l'identifiant ET",
    "M-1|magasin": "allocateMemberId — rang 59 (R-1) : un identifiant frais, tiré par la base (UUIDv7), sans rien écrire > ⛔ UNE l",
    "M-2|int-binding": "⛔ R-1 — le MÊME PIN, deux membres : deux hachés différents en base > deux Managers de deux salles, le même PIN",
    "M-2|magasin": "activate — K-14 : une transaction, le drapeau d'abord (L1), puis Manager, appareil, session, audit > ⛔ rang 59",
    "M-3|magasin": "allocateMemberId — rang 59 (R-1) : un identifiant frais, tiré par la base (UUIDv7), sans rien écrire > ⛔ UNE l",
    "T-1|int-rotation": "⛔ R-2 — l'ENVELOPPE du script, jouée pour de vrai contre la base de TEST (jamais celle de développement) > ave",
    "T-1|rotation": "l'effacement — les cinq colonnes de R-2, rien d'autre > ⛔ les données écrites sont EXACTEMENT les cinq colonne",
    "T-2|int-rotation": "⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge > les cinq colonnes de TOUS les membre",
    "T-2|rotation": "l'effacement — les cinq colonnes de R-2, rien d'autre > ⛔ les données écrites sont EXACTEMENT les cinq colonne",
    "T-3|int-rotation": "⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge > les cinq colonnes de TOUS les membre",
    "T-3|rotation": "l'effacement — les cinq colonnes de R-2, rien d'autre > ⛔ les données écrites sont EXACTEMENT les cinq colonne",
    "T-4|int-rotation": "⛔ R-2 — l'ENVELOPPE du script, jouée pour de vrai contre la base de TEST (jamais celle de développement) > ave",
    "T-4|rotation": "l'effacement — les cinq colonnes de R-2, rien d'autre > ⛔ les données écrites sont EXACTEMENT les cinq colonne",
    "T-5|rotation": "l'effacement — les cinq colonnes de R-2, rien d'autre > ⛔ le filtre cible les membres qui ont un ÉTAT de PIN :",
    "T-6|int-rotation": "⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge > les cinq colonnes de TOUS les membre",
    "T-6|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ des PIN à effacer : l'ordre es",
    "T-8|int-rotation": "⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge > les cinq colonnes de TOUS les membre",
    "T-8|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ la ligne de journal est d'acte",
    "T-9|int-rotation": "⛔ R-2 — `--dry-run` : il COMPTE, il n'écrit RIEN > le résultat dit combien de membres seraient effacés (compté",
    "T-9|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ `--dry-run` : il COMPTE (les membres ET les sessions vivantes)",  # ⛔ rang 71 (D369) : le titre a changé avec le test
    "T-10|int-rotation": "⛔ R-2 — l'action et sa trace sont UNE transaction (échec FORCÉ, MD-ADM-6) > un COMMIT qui échoue (déclencheur ",
    "T-10|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ des PIN à effacer : l'ordre es",
    "T-11|int-rotation": "⛔ R-2 — l'action et sa trace sont UNE transaction (échec FORCÉ, MD-ADM-6) > un journal qui REFUSE la ligne : l",
    "T-11|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ des PIN à effacer : l'ordre es",
    "T-12|int-rotation": "⛔ R-2 — l'ENVELOPPE du script, jouée pour de vrai contre la base de TEST (jamais celle de développement) > san",
    "T-12|rotation": "judgeRotationConfirmation — « refus sans confirmation » : le nom de la base visée, retapé (C-2, S-285) > ⛔ san",
    "T-13|rotation": "judgeRotationConfirmation — « refus sans confirmation » : le nom de la base visée, retapé (C-2, S-285) > `--dr",
    "T-14|rotation": "databaseNameOf — le nom de la base, lu dans l'adresse de connexion (jamais l'identifiant ni le mot de passe) >",
    "E-1|int-rotation": "⛔ R-2 — l'ENVELOPPE du script, jouée pour de vrai contre la base de TEST (jamais celle de développement) > san",
    "E-2|int-rotation": "⛔ R-2 — l'ENVELOPPE du script, jouée pour de vrai contre la base de TEST (jamais celle de développement) > san",
    "G-1|sources": "rang 58 — le PIN et son secret : les gardes de SOURCE > ⛔ rang 59, R-2 — le module de rotation ne NOMME aucun appareil",  # ⛔ rang 71 (D369) : la garde réorientée, son titre relevé
    "G-2|sources": "les sources du personnel > ⛔ MP-33 — l'audit n'a que DEUX sites d'écriture dans le module, NOMMÉS : `auditLog.",
    "G-3|sources": "rang 58 — le PIN et son secret : les gardes de SOURCE > ⛔ MP-11 — `createHmac` n'est appelé que dans le hacheu",
    "T-7|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ aucun membre n'a d'état de PIN",
    "T-7|int-rotation": "⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge > une SECONDE rotation n'a rien à effa",
}
TITRES_RELEVES = True
# <</TITRES>>


def _est_int(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_INT for m in c["mesures"])


def _jouees() -> list[dict]:
    """Les cibles jouées. Une clé de mesure peut porter un suffixe `#n` : plusieurs titres d'un MÊME fichier de test pour une même cible (le dictionnaire ne peut pas répéter une clé).
    Sans `--int`, les cibles d'INTÉGRATION (PostgreSQL réel) ne sont pas jouées : elles sont COMPTÉES comme telles, jamais comme mordues.
    ⚠ Une cible qui a une mesure d'intégration ET une mesure unitaire n'est jouée qu'avec `--int` : ses deux mesures se jugent ensemble."""
    return [{**c, "mesures": dict(c["mesures"])} for c in CIBLES if AVEC_INT or not _est_int(c)]


def _mesure_de(cle: str) -> str:
    return cle.split("#")[0]


def _binaire(nom: str) -> str:
    """Résout l'exécutable AVANT `subprocess.run` (Windows : `pnpm.cmd`)."""
    return shutil.which(nom) or nom


def lancer(mesure: str) -> tuple[int, str]:
    cmd = MESURES[_mesure_de(mesure)]
    r = subprocess.run([_binaire(cmd[0]), *cmd[1:]], capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.returncode, ANSI.sub("", (r.stdout or "") + "\n" + (r.stderr or ""))


def lire_vitest(sortie: str, titre: str | None) -> tuple[str, str]:
    """Rend (verdict, détail). Verdicts : VERT, ROUGE, MORD, SANS-TITRE, PAS-ASSERTION, NON-DÉMARRÉE, VERSION.
    Copie du lecteur de `neutralize-r39.py` (lui-même copié de `neutralize-r33.py`, calibré par D316 et D325) — mêmes verdicts, mêmes bras de calibration ci-dessous."""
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
    if not premiere.startswith("AssertionError"):
        return "PAS-ASSERTION", f"première ligne du bloc : {premiere[:140]}"
    return "MORD", f"passés {passes} · en échec {echecs} · {premiere[:140]}"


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


# ── CALIBRATION DU LECTEUR, à chaque lancement (D286) — les bras de `neutralize-r39.py`, formes réelles versées sous `docs/preuves/D316/` et `docs/preuves/D304/`.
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
    ("erreur de REQUÊTE Testing Library (pas une assertion)", _V
     + "   × d > t 1105ms\n FAIL  a.test.ts > d > t\nTestingLibraryElementError: Unable to find an element with the text: x\n"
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
    decouverte = echecs_de(_V + " FAIL  a.test.ts > d > un\n FAIL  a.test.ts > d > deux\nAssertionError: m1\n\n FAIL  a.test.ts > d > trois\nTypeError: m2\n")
    attendu_decouverte = [("FAIL  a.test.ts > d > un", "AssertionError: m1"), ("FAIL  a.test.ts > d > deux", "AssertionError: m1"),
                          ("FAIL  a.test.ts > d > trois", "TypeError: m2")]
    ok = decouverte == attendu_decouverte
    manques += not ok
    print(f"  calibration {'✓' if ok else '✗'} découverte : {len(decouverte)} échec(s) lu(s) (attendu 3)")
    print(f"  calibration : {len(CALIBRATION) + 1} bras · {manques} manqué(s) (attendu 0)")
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


def main() -> int:
    print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")
    _normaliser_mesures()
    restaurer_si_interrompu()
    if not calibrer():
        print("✗ ABANDON : le lecteur manque un bras de sa calibration — rien n'est mesuré.")
        return 2
    if not verifier_arbre("AU DÉPART"):
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R59_FILTRE n'est admis qu'avec R59_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R59_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE)]
    if CLASSE:
        if not DECOUVERTE:
            print("✗ R59_CLASSE n'est admis qu'avec R59_DECOUVERTE=1 : une campagne restreinte n'est pas une campagne verte.")
            return 2
        actives = [{**c, "mesures": {m: t for m, t in c["mesures"].items() if (_mesure_de(m) in MESURES_INT) == (CLASSE == "int")}} for c in actives]
        actives = [c for c in actives if c["mesures"]]
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if _est_int(c) and not AVEC_INT)
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --int) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

    # ── PRÉ-VOL : chaque mesure, SANS mutation, doit être verte et avoir DÉMARRÉ.
    for mesure in mesures_utilisees:
        code, sortie = lancer(mesure)
        io.open(os.path.join(JOURNAUX, f"prevol-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        verdict, detail = lire_vitest(sortie, None)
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
        # La sortie ENTIÈRE se journalise : un rouge qu'on ne peut plus relire se relance sans être lu (D270).
        for mesure, (code, sortie) in sorties.items():
            io.open(os.path.join(JOURNAUX, f"{ident}-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        if DECOUVERTE:
            print(f"■ {cible_['libelle']}\n   {posee}")
            for mesure, (code, sortie) in sorties.items():
                verdict, detail = lire_vitest(sortie, None)
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")
                for titre, message in echecs_de(sortie):
                    print(f"      {titre[:200]}\n         ↳ {message[:150]}")
            continue
        verdicts = []
        for cle, titre in cible_["mesures"].items():
            code, sortie = sorties[_mesure_de(cle)]
            verdict, detail = lire_vitest(sortie, titre)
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
        print(f"\n{mordu} garde(s) mordue(s) sur {len(actives)} cible(s) jouée(s) · {len(muettes)} muette(s) · {len(erreurs)} non mesurée(s) · {non_jouees} non jouée(s) (sans --int) "
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if AVEC_INT else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
