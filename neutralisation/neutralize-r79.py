#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 79 (D377) : MFA-5, le code de la MFA avant l'approbation irréversible d'une suppression de compte (le corps d'`approve` gagne `mfaCode`, vérifié par le MÊME vérificateur que la connexion
AVANT la transaction ; la ligne `mfa.stepup` DANS la transaction ; la boîte d'approbation et son champ ; la seconde constante levée).

Ce que le lot ajoute, et que chaque cible neutralise (`docs/preuves/D377/modes-de-defaillance.md`, colonne « cible ») :
  · la décision de l'étape (module PUR) : drapeau fermé, code absent, code faux, verdict (ST-1 à ST-5) ;
  · le service d'approbation : la vérification AVANT la transaction, l'admin du jeton, la ligne `mfa.stepup` DANS la transaction (SV-1 à SV-6) ;
  · la route et le câblage : le schéma du corps, le transport du code, le drapeau et le vérificateur de la connexion (CT-1, CT-2, LS-1, LS-2) ; UNE formule du 401 (MI-1, MI-2) ;
  · l'environnement : la seconde constante levée, la production qui l'exige encore (EN-1, EN-2) ; le contrat et le client d'API (AC-1, AC-2, CL-1, CL-2) ;
  · l'application Pro : le classement d'un échec (SE-1 à SE-4), la boîte (DI-1 à DI-12), la page (PA-1 à PA-6), les textes (TX-1, TX-2) ;
  · l'e2e (`--e2e`) : le chemin LEVÉ de l'approbation dans un vrai navigateur, sur PostgreSQL réel (Z-1 à Z-4).
Usage, depuis la RACINE du monorepo (depuis `C:\\…` MAJUSCULE sur Windows : vitest lancé depuis `c:` minuscule charge React deux fois, D360) :
    python3 neutralisation/neutralize-r79.py                  # les cibles unitaires (aucune base) — les cibles d'intégration et d'e2e sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r79.py --int            # + l'intégration sur PostgreSQL réel (Docker Desktop ET zwadj-db lancés ; la base zwadj_test est recréée)
    python3 neutralisation/neutralize-r79.py --int --e2e      # + l'e2e (ports 3100/3101/5273 libres)
    R79_DECOUVERTE=1 python3 neutralisation/neutralize-r79.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non restitué.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … » est une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Playwright (D323) : une assertion web-first qui expire EST un échec d'assertion si l'échec lu montre `expect(`.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R79_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON sur la plage CLOSE du lot (`ae25ba0` → le commit de l'e2e) — chaque fichier de la plage est un fichier de la TABLE d'ouverture
(`docs/preuves/D377/table-ouverture.md`), ou une pièce de `docs/preuves/D377/` : aucune migration, aucune ligne d'`apps/client`, aucun contrat au-delà de `mfaCode`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) la FENÊTRE « rétrogradé pendant l'action » (S5-10) : une MESURE de l'intégration, pas une garde ; (2) le vol unique de la PAGE est doublé par celui de la boîte (une
mutation de l'un seul est équivalente : aucune cible n'est posée sur le seul vol unique de la page) ; (3) la remise à zéro de l'état de la boîte à la réouverture est doublée (à la fermeture et à l'ouverture) : même remarque ;
(4) la mise en page (CSS), le focus d'un champ qui paraît et un lecteur d'écran ne sont mesurés par aucun test ; (5) le coût d'une lecture de l'interface par un humain : les textes français ne sont relus par personne.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r78.py` (lui-même copié de `neutralize-r77.py`, de `neutralize-r76.py`, de `neutralize-r43.py`) — seuls
changent le jeu de cibles, la table des mesures, le contrôle de périmètre et la mention de la plage.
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

SAUVEGARDE = ".neutralisation-r79"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r79")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R79_DECOUVERTE") == "1"
# `R79_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R79_FILTRE", "").split(",") if p]
# `R79_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R79_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


MESURES = {
    # ── unitaires : la décision de l'étape, le service, l'environnement, le client d'API, le classement, la boîte, la page, les textes.
    "session": _vitest("@zwadj/api", "src/mfa/mfa-session.spec.ts"),
    "service": _vitest("@zwadj/api", "src/account/account-deletion.service.spec.ts"),
    "env": _vitest("@zwadj/api", "src/config/env.spec.ts"),
    "client": _vitest("@zwadj/api-client", "src/admin-client.test.ts"),
    "classe": _vitest("@zwadj/pro", "src/admin/stepup-errors.test.ts"),
    "boite": _vitest("@zwadj/pro", "src/admin/approve-deletion-dialog.test.tsx"),
    "page": _vitest("@zwadj/pro", "src/admin/deletion-requests-page.test.tsx"),
    "textes": _vitest("@zwadj/pro", "src/admin/admin-texts.test.ts"),
    # ── l'intégration (`--int`) : PostgreSQL réel, la base zwadj_test recréée par le setup de test:int.
    "int": ["pnpm", "--filter", "@zwadj/api", "exec", "vitest", "run", "-c", "vitest.config.int.ts", "test/int/admin-mfa-stepup.int-spec.ts"],
    # ── l'e2e (`--e2e`) : la spec du lot, dans un vrai navigateur, serveurs de DÉVELOPPEMENT (`StrictMode`), PostgreSQL réel (la base e2e jetable).
    "e2e-r79": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r79-mfa-approbation.e2e.ts", "--reporter=list"],
}
MESURES_INT = {"int"}
MESURES_E2E = {"e2e-r79"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

ENV = "apps/api/src/config/env.ts"
MS = "apps/api/src/mfa/mfa-session.ts"
SVC = "apps/api/src/account/account-deletion.service.ts"
CTRL = "apps/api/src/account/account-admin.controller.ts"
LOGSVC = "apps/api/src/auth/admin-mfa-login.service.ts"
INV = "apps/api/src/auth/mfa-invalid.ts"
ACC = "packages/types/src/account.ts"
CLI = "packages/api-client/src/admin-client.ts"
SEERR = "apps/pro/src/admin/stepup-errors.ts"
DIALOG = "apps/pro/src/admin/approve-deletion-dialog.tsx"
PAGE = "apps/pro/src/admin/deletion-requests-page.tsx"
TEXTES = "apps/pro/src/admin/admin-texts.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"
# Les titres RELEVÉS (R79_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.
TITRES_RELEVES: dict[str, str] = {
    "ST-1:session": 'drapeau FERMÉ : aucun code demandé, aucun code LU, aucun vér',
    "ST-1:int": 'sans code : 200, le compte est anonymisé, AUCUNE ligne `mfa.',
    "ST-2:session": '⛔ drapeau LEVÉ, code ABSENT : refusé, AUCUN vérificateur app',
    "ST-2:int": '⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la d',
    "ST-3:session": '⛔ drapeau LEVÉ, code ABSENT : refusé, AUCUN vérificateur app',
    "ST-4:session": "⛔ drapeau levé, code présent et FAUX : refusé, rien n'est di",
    "ST-4:int": "401 MFA_INVALID ; rien d'écrit dans l'approbation ; le compt",
    "ST-5:session": 'drapeau levé, code présent et JUSTE : accepté, `verified: tr',
    "ST-5:int": 'le bras de contrôle : un code JUSTE (le pas suivant) approuv',
    "SV-1:service": "⛔ un code REFUSÉ : 401 `MFA_INVALID`, `$transaction` n'est J",
    "SV-1:int": '⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la d',
    "SV-2:service": "le vérificateur est appelé avec l'ADMIN qui agit (jamais le",
    "SV-2:int": 'le bras de contrôle : un code JUSTE (le pas suivant) approuv',
    "SV-3:service": "⛔ un code REFUSÉ : 401 `MFA_INVALID`, `$transaction` n'est J",
    "SV-3:int": '⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la d',
    "SV-4:service": 'approve : UNE ligne `account_deletion.approve`, dans la tran',
    "SV-4:int": 'sans code : 200, le compte est anonymisé, AUCUNE ligne `mfa.',
    "SV-5:service": "⛔ un code VÉRIFIÉ : la ligne `mfa.stepup` s'écrit DANS la tr",
    "SV-5:int": 'le bras de contrôle : un code JUSTE (le pas suivant) approuv',
    "SV-6:int": "le code est vérifié avant, l'effacement du facteur et l'anon",
    "CT-1:int": 'le bras de contrôle : un code JUSTE (le pas suivant) approuv',
    "CT-2:int": 'le bras de contrôle : un code JUSTE (le pas suivant) approuv',
    "LS-1:int": '⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la d',
    "LS-2:int": "401 MFA_INVALID ; rien d'écrit dans l'approbation ; le compt",
    "MI-1:service": "⛔ un code REFUSÉ : 401 `MFA_INVALID`, `$transaction` n'est J",
    "MI-1:int": '⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la d',
    "MI-2:service": "⛔ un code REFUSÉ : 401 `MFA_INVALID`, `$transaction` n'est J",
    "MI-2:int": '⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la d',
    "EN-1:env": '⛔ Rang 79 (D377, R-5, U5-6) — MFA-5 existe : les DEUX consta',
    "EN-2:env": '⛔ Rang 78 (D376, R-1, MF-19) — LES DEUX BRAS : la production',
    "AC-1:service": 'une clé inconnue, un code de mauvais type, vide ou trop long',
    "AC-1:int": "le corps d'`approve` : une clé inconnue est refusée (400) ;",
    "AC-2:service": 'une clé inconnue, un code de mauvais type, vide ou trop long',
    "CL-1:client": "SANS code, le corps est CELUI D'AUJOURD'HUI ; avec un code,",
    "CL-2:client": '`approveDeletion` et `rejectDeletion` POSTENT `/admin/deleti',
    "SE-1:classe": 'un 429 : une limite de débit, jamais un refus de code',
    "SE-1:page": 'une limite de DÉBIT (429) : SON texte dans la boîte, qui res',
    "SE-2:classe": '⛔ un 401 ordinaire (session expirée), un 403, un 400 `DELETI',
    "SE-3:classe": 'un 401 `MFA_INVALID` : un refus de CODE',
    "SE-3:page": '⛔ DRAPEAU LEVÉ : le premier envoi part SANS code ; le 401 `M',
    "SE-4:classe": '⛔ un 401 ordinaire (session expirée), un 403, un 400 `DELETI',
    "SE-4:page": "MD-ADM-15 — l'utilisateur a ANNULÉ sa demande entre-temps (4",
    "DI-1:boite": "deux clics rapprochés AVANT que le parent n'ait passé `submi",
    "DI-2:boite": "après l'envoi le champ est vide ; le code n'est ni dans un a",
    "DI-2:page": 'avec le BON code : le second envoi porte le code ; à la répo',
    "DI-3:boite": 'un code à six chiffres part TEL QUEL ; les chiffres arabo-in',
    "DI-4:boite": '`codeRequested` faux : AUCUN champ, AUCUNE phrase de code ;',
    "DI-4:page": 'DRAPEAU FERMÉ (aucune exigence du serveur) : jamais de champ',
    "DI-5:boite": '`codeRequested` faux : AUCUN champ, AUCUNE phrase de code ;',
    "DI-5:page": 'CONFIRMER : un seul appel ; tant que la réponse est RETENUE',
    "DI-6:boite": 'le champ : `type=text`, `name`, `autoComplete=one-time-code`',
    "DI-7:boite": 'le champ : `type=text`, `name`, `autoComplete=one-time-code`',
    "DI-8:boite": 'le champ : `type=text`, `name`, `autoComplete=one-time-code`',
    "DI-9:boite": "un code REFUSÉ : le texte de l'étape du code (avec les 30 se",
    "DI-9:page": '⛔ un code FAUX : « code refusé » (les 30 secondes) DANS la b',
    "DI-10:boite": 'vide (ou des espaces) : « Saisissez le code », AUCUN envoi',
    "DI-11:boite": "un code REFUSÉ : le texte de l'étape du code (avec les 30 se",
    "DI-12:page": 'avec le BON code : le second envoi porte le code ; à la répo',
    "PA-1:page": '⛔ DRAPEAU LEVÉ : le premier envoi part SANS code ; le 401 `M',
    "PA-2:page": '⛔ DRAPEAU LEVÉ : le premier envoi part SANS code ; le 401 `M',
    "PA-3:page": 'avec le BON code : le second envoi porte le code ; à la répo',
    "PA-4:page": "⛔ une demande qui n'est PLUS en attente (400 DELETION_REQUES",
    "PA-5:page": 'CONFIRMER : un seul appel ; tant que la réponse est RETENUE',
    "PA-6:page": 'une limite de DÉBIT (429) : SON texte dans la boîte, qui res',
    "TX-1:textes": "la phrase d'explication dit qu'un CODE est demandé, et qu'un",
    "TX-2:textes": "la boîte porte le libellé du champ, la phrase qui l'explique",
    "Z-1:e2e-r79": "MFA-5 — le code avant l'approbation d'une suppress",
    "Z-2:e2e-r79": "MFA-5 — le code avant l'approbation d'une suppress",
    "Z-3:e2e-r79": "MFA-5 — le code avant l'approbation d'une suppress",
    "Z-4:e2e-r79": "MFA-5 — le code avant l'approbation d'une suppress",
}


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R79_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 79, D377) — `docs/preuves/D377/modes-de-defaillance.md`, colonne « cible » ; les titres se RELÈVENT par `R79_DECOUVERTE=1` ═══
# ── ST — la décision de l'étape (module PUR) : drapeau fermé, code absent, code faux, verdict (U5-1, U5-2, S5-1, S5-2, S5-11).
cible("ST-1. ⛔ drapeau FERMÉ : l'étape dit `verified: true` — une ligne `mfa.stepup` serait écrite pour un code jamais vérifié (S5-11, U5-1)", MS,
      'if (!enforced) return { ok: true, verified: false };', 'if (!enforced) return { ok: true, verified: true };', {"session": T("ST-1:session"), "int": T("ST-1:int")})
cible("ST-2. ⛔ un code ABSENT est ACCEPTÉ drapeau levé : la session volée sans téléphone approuve (R-2, S5-1, MD-8)", MS,
      '    ports.payDummyCost("");\n    return { ok: false };\n  }\n  const verdict', '    return { ok: true, verified: false };\n  }\n  const verdict', {"session": T("ST-2:session"), "int": T("ST-2:int")})
cible("ST-3. ⛔ un code absent ne paie plus le calcul factice (MD-11, U5-2)", MS,
      'ports.payDummyCost("");', 'void 0;', {"session": T("ST-3:session")})
cible("ST-4. ⛔ le verdict du vérificateur est ignoré : un code FAUX est accepté (S5-2)", MS,
      '  if (!verdict.ok) return { ok: false };\n  return { ok: true, verified: true };', '  void verdict;\n  return { ok: true, verified: true };', {"session": T("ST-4:session"), "int": T("ST-4:int")})
cible("ST-5. ⛔ un code vérifié ne dit plus `verified: true` : la ligne `mfa.stepup` ne s'écrirait jamais (S5-13)", MS,
      '  if (!verdict.ok) return { ok: false };\n  return { ok: true, verified: true };\n}', '  if (!verdict.ok) return { ok: false };\n  return { ok: true, verified: false };\n}', {"session": T("ST-5:session"), "int": T("ST-5:int")})

# ── SV — le service d'approbation : la vérification AVANT la transaction, le refus qui n'écrit rien, la ligne `mfa.stepup` DANS la transaction (R-2, U5-3, S5-1, S5-13).
cible("SV-1. ⛔ le refus du code est ignoré : l'approbation continue (R-2, S5-1)", SVC,
      '    if (!stepUp.ok) throw mfaInvalidException();', '    void stepUp;', {"service": T("SV-1:service"), "int": T("SV-1:int")})
cible("SV-2. ⛔ le code est vérifié pour la DEMANDE et non pour l'ADMIN qui agit (S5-4)", SVC,
      'await this.mfa.stepUp(adminId, mfaCode);', 'await this.mfa.stepUp(requestId, mfaCode);', {"service": T("SV-2:service"), "int": T("SV-2:int")})
cible("SV-3. ⛔ le code n'est plus vérifié : un code non vide est accepté (R-2)", SVC,
      'const stepUp = await this.mfa.stepUp(adminId, mfaCode);', 'const stepUp = { ok: true as const, verified: Boolean(mfaCode) };', {"service": T("SV-3:service"), "int": T("SV-3:int")})
cible("SV-4. ⛔ la ligne `mfa.stepup` s'écrit AUSSI quand rien n'a été vérifié (drapeau fermé, S5-11)", SVC,
      'if (stepUp.verified) await tx.auditLog.create({ data: mfaStepUpEntry(adminId, pending.id) });', 'if (stepUp.verified || !stepUp.verified) await tx.auditLog.create({ data: mfaStepUpEntry(adminId, pending.id) });', {"service": T("SV-4:service"), "int": T("SV-4:int")})
cible("SV-5. ⛔ la ligne `mfa.stepup` n'est plus écrite (MD-8)", SVC,
      'if (stepUp.verified) await tx.auditLog.create({ data: mfaStepUpEntry(adminId, pending.id) });', 'if (stepUp.verified) void mfaStepUpEntry(adminId, pending.id);', {"service": T("SV-5:service"), "int": T("SV-5:int")})
cible("SV-6. ⛔ la ligne `mfa.stepup` est écrite HORS de la transaction d'approbation (S5-13 : elle survivrait à un refus)", SVC,
      'if (stepUp.verified) await tx.auditLog.create(', 'if (stepUp.verified) await this.prisma.auditLog.create(', {"int": T("SV-6:int")})

# ── CT — la route : le schéma du corps, le transport du code (U5-4, S5-1).
cible("CT-1. ⛔ le corps d'`approve` redevient le schéma du REJET : `mfaCode` est refusé en 400 (U5-4)", CTRL,
      '@Body(new ZodValidationPipe(deletionApproveSchema)) body: DeletionApproveInput', '@Body(new ZodValidationPipe(deletionDecisionSchema)) body: DeletionApproveInput', {"int": T("CT-1:int")})
cible("CT-2. ⛔ la route ne transmet plus le code au service : tout code est « absent » (S5-1)", CTRL,
      'body.decisionNote, body.mfaCode);', 'body.decisionNote, undefined);', {"int": T("CT-2:int")})

# ── LS — le câblage : le MÊME drapeau et le MÊME vérificateur que la connexion (S5-1, S5-2, S5-11).
cible("LS-1. ⛔ l'étape ne lit plus le drapeau : elle se croit toujours fermée (S5-1)", LOGSVC,
      'return decideStepUp(this.enforced, {', 'return decideStepUp(false, {', {"int": T("LS-1:int")})
cible("LS-2. ⛔ le vérificateur de la connexion est remplacé par un vérificateur qui accepte tout (S5-2)", LOGSVC,
      'verifyCode: (id, saisie) => verifyCodeWithClaim(this.store, this.keys, id, saisie, payDummyCost), payDummyCost }, userId, code);', 'verifyCode: async () => ({ ok: true, claim: { v: 0, at: 0 } }), payDummyCost }, userId, code);', {"int": T("LS-2:int")})

# ── MI — UNE formule du 401 (S5-14).
cible("MI-1. ⛔ le texte du 401 de l'approbation diverge de celui de la connexion (S5-14, une formule)", INV,
      '    message: "auth.errors.mfaInvalid"\n  });', '    message: "auth.errors.mfaInvalide"\n  });', {"service": T("MI-1:service"), "int": T("MI-1:int")})
cible("MI-2. ⛔ le code du 401 de l'approbation devient `UNAUTHENTICATED` : le client rafraîchirait et REJOUERAIT le code (LA-4)", INV,
      'code: AuthErrorCode.MFA_INVALID,', 'code: AuthErrorCode.UNAUTHENTICATED,', {"service": T("MI-2:service"), "int": T("MI-2:int")})

# ── EN — l'environnement : la seconde constante, levée, et la production qui l'exige encore (U5-6, R-5).
cible("EN-1. ⛔ la seconde constante redevient `false` : la production ne démarre plus (U5-6, R-5)", ENV,
      'export const ADMIN_MFA_STEPUP_AVAILABLE = true;', 'export const ADMIN_MFA_STEPUP_AVAILABLE = false;', {"env": T("EN-1:env")})
cible("EN-2. ⛔ la production ne dépend plus de la seconde constante : elle démarre quand elle est fermée (U5-6)", ENV,
      'parsed.data.NODE_ENV === "production" && !(options.mfaStepupAvailable ?? ADMIN_MFA_STEPUP_AVAILABLE)', 'parsed.data.NODE_ENV === "production" && false', {"env": T("EN-2:env")})

# ── AC — le contrat (U5-4).
cible("AC-1. ⛔ le schéma d'`approve` laisse passer les clés inconnues (`.passthrough()` : le `.strict()` retiré serait ÉQUIVALENT, `extend` le conserve — mesuré) (U5-4)", ACC,
      'mfaVerifySchema.shape.code.optional() }).strict();', 'mfaVerifySchema.shape.code.optional() }).passthrough();', {"service": T("AC-1:service"), "int": T("AC-1:int")})
cible("AC-2. ⛔ la borne du code est RECOPIÉE (64) au lieu d'être celle du schéma de la connexion (D55, D147)", ACC,
      'mfaCode: mfaVerifySchema.shape.code.optional()', 'mfaCode: z.string().trim().min(1).max(64).optional()', {"service": T("AC-2:service")})

# ── CL — le client d'API (U5-5).
cible("CL-1. ⛔ le client n'envoie plus le code (U5-5)", CLI,
      '...(mfaCode === undefined ? {} : { mfaCode })', '...{}', {"client": T("CL-1:client")})
cible("CL-2. ⛔ le REJET porte un code (U5-5, S5-15)", CLI,
      'body: decisionNote === undefined ? {} : { decisionNote }', 'body: { ...(decisionNote === undefined ? {} : { decisionNote }), mfaCode: "000000" }', {"client": T("CL-2:client")})

# ── SE — le classement d'un échec de l'approbation : un refus de CODE, une limite de débit, ou rien à voir avec le code (E5-1, E5-7, E5-8).
cible("SE-1. ⛔ un 429 se lit « refus de code » (E5-7)", SEERR,
      'if (erreur.status === 429) return "rate-limited";', 'if (erreur.status === 429) return "refused";', {"classe": T("SE-1:classe"), "page": T("SE-1:page")})
cible("SE-2. ⛔ tout 401 se lit « refus de code » : une session expirée serait lue comme un code refusé (E5-1)", SEERR,
      'if (erreur.status === 401 && erreur.code === AuthErrorCode.MFA_INVALID) return "refused";', 'if (erreur.status === 401) return "refused";', {"classe": T("SE-2:classe")})
cible("SE-3. ⛔ le 401 `MFA_INVALID` ne se lit plus « refus de code » (E5-1)", SEERR,
      'AuthErrorCode.MFA_INVALID) return "refused";', 'AuthErrorCode.MFA_INVALID) return null;', {"classe": T("SE-3:classe"), "page": T("SE-3:page")})
cible("SE-4. ⛔ tout 400 se lit « refus de code » : la demande qui n'est plus en attente garderait la boîte ouverte (E5-8)", SEERR,
      'if (erreur.status === 429) return "rate-limited";', 'if (erreur.status === 400) return "refused";\n    if (erreur.status === 429) return "rate-limited";', {"classe": T("SE-4:classe"), "page": T("SE-4:page")}, genre="insertion")

# ── DI — la boîte d'approbation (E5-2, E5-4 à E5-7).
cible("DI-1. ⛔ l'envoi n'est plus à vol unique dans la boîte (E5-5)", DIALOG,
      'if (submitting || envoye.current) return;', 'if (submitting) return;', {"boite": T("DI-1:boite")})
cible("DI-2. ⛔ le champ n'est plus vidé à l'envoi (E5-6)", DIALOG,
      '    setSaisie("");\n    onConfirm(verdict.value);', '    void setSaisie;\n    onConfirm(verdict.value);', {"boite": T("DI-2:boite"), "page": T("DI-2:page")})
cible("DI-3. ⛔ la boîte envoie la saisie BRUTE, pas la saisie convertie (chiffres arabo-indiens, E5-6)", DIALOG,
      'onConfirm(verdict.value);', 'onConfirm(saisie);', {"boite": T("DI-3:boite")})
cible("DI-4. ⛔ le champ est montré d'emblée : drapeau fermé, il paraîtrait quand même (E5-4)", DIALOG,
      '{codeRequested ? (\n          <div className="admin-dialog-code">', '{true ? (\n          <div className="admin-dialog-code">', {"boite": T("DI-4:boite"), "page": T("DI-4:page")})
cible("DI-5. ⛔ le premier envoi n'est plus SANS code : il exige un code que personne n'a saisi (E5-4)", DIALOG,
      'if (!codeRequested) {', 'if (false) {', {"boite": T("DI-5:boite"), "page": T("DI-5:page")})
cible("DI-6. ⛔ le champ n'est plus de gauche à droite (D325)", DIALOG,
      'required={required}\n                  dir="ltr"', 'required={required}\n                  dir="auto"', {"boite": T("DI-6:boite")})
cible("DI-7. ⛔ le champ reçoit un `maxLength` : un collage long serait rogné AVANT la règle (D325)", DIALOG,
      'dir="ltr"\n                />', 'dir="ltr"\n                  maxLength={6}\n                />', {"boite": T("DI-7:boite")})
cible("DI-8. ⛔ le champ perd `autoComplete=one-time-code`", DIALOG,
      'autoComplete="one-time-code"', 'autoComplete="off"', {"boite": T("DI-8:boite")})
cible("DI-9. ⛔ un refus de code et une limite de débit se lisent l'un pour l'autre (D217, E5-7)", DIALOG,
      '{failure === "refused" ? M.verify.refused : M.rateLimited}', '{failure === "refused" ? M.rateLimited : M.verify.refused}', {"boite": T("DI-9:boite"), "page": T("DI-9:page")})
cible("DI-10. ⛔ la règle de saisie du module de MFA-4 est contournée : une saisie vide part (E5-6)", DIALOG,
      'const verdict = checkMfaCode("code", saisie);', 'const verdict = { ok: true as const, value: saisie } as ReturnType<typeof checkMfaCode>;', {"boite": T("DI-10:boite")})
cible("DI-11. ⛔ l'échec n'est plus annoncé (`role=alert`)", DIALOG,
      '<p className="alert alert-error" role="alert">', '<p className="alert alert-error">', {"boite": T("DI-11:boite")})
cible("DI-12. ⛔ le vol unique n'est jamais relâché : le code suivant, après un refus, ne part plus (E5-2)", DIALOG,
      'if (!submitting) envoye.current = false;', 'void envoye;', {"page": T("DI-12:page")})

# ── PA — la page : la boîte reste ouverte sur un refus de code, « fait » à la réponse, le code transmis (R-4, E5-1 à E5-3, E5-8).
cible("PA-1. ⛔ un refus de code FERME la boîte (R-4, E5-2)", PAGE,
      'setStepUp({ requested: true, failure: code === undefined ? null : "refused" });', 'closeApproveDialog();', {"page": T("PA-1:page")})
cible("PA-2. ⛔ le premier envoi, sans code, affiche « code refusé » alors qu'aucun code n'a été refusé (E5-4)", PAGE,
      'failure: code === undefined ? null : "refused" }', 'failure: "refused" }', {"page": T("PA-2:page")})
cible("PA-3. ⛔ la page n'envoie plus le code saisi (R-4)", PAGE,
      'await admin.approveDeletion(row.id, undefined, code);', 'await admin.approveDeletion(row.id, undefined, undefined);', {"page": T("PA-3:page")})
cible("PA-4. ⛔ tout autre échec se lit « refus de code » : la boîte reste ouverte sur une demande qui n'est plus en attente ou une panne (E5-8, D350)", PAGE,
      '      } else {\n        closeApproveDialog();\n        await fail(err);\n      }', '      } else {\n        setStepUp({ requested: true, failure: "refused" });\n      }', {"page": T("PA-4:page")})
cible("PA-5. ⛔ « approuvée » s'affiche AVANT la réponse (D350, E5-3)", PAGE,
      '      await admin.approveDeletion(row.id, undefined, code);\n      closeApproveDialog();', '      removeLocally(row.id);\n      await admin.approveDeletion(row.id, undefined, code);\n      closeApproveDialog();', {"page": T("PA-5:page")}, genre="insertion")
cible("PA-6. ⛔ une limite de débit se lit « code refusé » (D217, E5-7)", PAGE,
      'setStepUp((s) => ({ requested: s.requested, failure: "rate-limited" }));', 'setStepUp((s) => ({ requested: s.requested, failure: "refused" }));', {"page": T("PA-6:page")})

# ── TX — les textes (D217).
cible("TX-1. ⛔ la phrase du champ ne dit plus qu'un code de SECOURS convient", TEXTES,
      ", ou l'un de vos codes de secours.\",\n        label:", ", ou l'un de vos codes d'urgence.\",\n        label:", {"textes": T("TX-1:textes")})
cible("TX-2. ⛔ le libellé du champ est vide", TEXTES,
      'label: "Code de vérification"', 'label: ""', {"textes": T("TX-2:textes")})

# ── Z — l'e2e (`--e2e`) : le chemin LEVÉ de l'approbation, dans un vrai navigateur, sur PostgreSQL réel.
cible("Z-1. ⛔ (navigateur) la page n'envoie plus le code saisi", PAGE,
      'await admin.approveDeletion(row.id, undefined, code);', 'await admin.approveDeletion(row.id, undefined, undefined);', {"e2e-r79": T("Z-1:e2e-r79")})
cible("Z-2. ⛔ (navigateur) un refus de code ferme la boîte", PAGE,
      'setStepUp({ requested: true, failure: code === undefined ? null : "refused" });', 'closeApproveDialog();', {"e2e-r79": T("Z-2:e2e-r79")})
cible("Z-3. ⛔ (navigateur, API réelle) la route ne transmet plus le code au service", CTRL,
      'body.decisionNote, body.mfaCode);', 'body.decisionNote, undefined);', {"e2e-r79": T("Z-3:e2e-r79")})
cible("Z-4. ⛔ (navigateur, API réelle) l'étape ne lit plus le drapeau : un code absent est accepté", LOGSVC,
      'return decideStepUp(this.enforced, {', 'return decideStepUp(false, {', {"e2e-r79": T("Z-4:e2e-r79")})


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


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 79, R-7 : aucune migration, aucune ligne d'`apps/client`, aucun contrat au-delà de `mfaCode`) — pas une mutation : une COMPARAISON sur la plage CLOSE.
SHA_DEPART = "ae25ba04ecf34bb447487518021943c24afd655d"
SHA_FIN = "e8427c8"
TABLE = (
    "apps/api/src/config/env.ts", "apps/api/src/config/env.spec.ts", "apps/api/src/mfa/mfa-session.ts", "apps/api/src/mfa/mfa-session.spec.ts",
    "apps/api/src/auth/admin-mfa-login.service.ts", "apps/api/src/auth/auth.module.ts", "apps/api/src/auth/auth.service.ts", "apps/api/src/auth/mfa-invalid.ts",
    "apps/api/src/account/account-admin.controller.ts", "apps/api/src/account/account-deletion.service.ts", "apps/api/src/account/account-deletion.service.spec.ts",
    "apps/api/test/int/admin-mfa-stepup.int-spec.ts",
    "packages/types/src/account.ts", "packages/api-client/src/admin-client.ts", "packages/api-client/src/admin-client.test.ts", "packages/api-client/src/auth-client.test.ts",
    "apps/pro/src/admin/deletion-requests-page.tsx", "apps/pro/src/admin/approve-deletion-dialog.tsx", "apps/pro/src/admin/stepup-errors.ts", "apps/pro/src/admin/admin-texts.ts", "apps/pro/src/admin/admin.css",
    "apps/pro/src/admin/approve-deletion-dialog.test.tsx", "apps/pro/src/admin/stepup-errors.test.ts", "apps/pro/src/admin/deletion-requests-page.test.tsx", "apps/pro/src/admin/admin-texts.test.ts",
    "apps/pro/src/test-support/admin-doubles.ts",
    "e2e/fixtures/mfa-admin.ts", "e2e/specs/r79-mfa-approbation.e2e.ts", "e2e/specs/r50-salle-publiee.e2e.ts", "e2e/specs/r52-administration.e2e.ts",
    "neutralisation/neutralize-r79.py",
)
PIECES = "docs/preuves/D377/"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return not (c in TABLE or c.startswith(PIECES))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 79 (`git diff`) à la table d'ouverture. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma", "apps/api/src/app.module.ts", "apps/client/src/lib/auth/auth-context.tsx", "packages/types/src/auth.ts",
                "packages/api-client/src/auth-client.ts", "docs/preuves/D375/a.md", "apps/pro/src/admin/approve-deletion-dialog.tsx.bak", "apps/pro/src/admin/venue-queue-page.tsx"]
    negatifs = list(TABLE[:3]) + ["apps/pro/src/admin/approve-deletion-dialog.test.tsx", "e2e/specs/r79-mfa-approbation.e2e.ts", "docs/preuves/D377/rouges/avant-pro.txt"]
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
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 79 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} hors de la table (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle de périmètre (chaque fichier de la plage close du rang 79 est dans la table d’ouverture, ou une pièce de docs/preuves/D377/) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R79_FILTRE n'est admis qu'avec R79_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R79_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R79_SEULEMENT) — jamais après une modification du harnais.")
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
