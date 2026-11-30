#!/usr/bin/env python3
"""D360 — applique les modifications de PRODUCTION du lot L36-4b (RÉÉCRIT le 29/11/2026 après la perte du dossier temporaire). Échafaudage hors dépôt : chaque remplacement ASSERTE son nombre d'occurrences AVANT d'écrire et
relit son marqueur APRÈS (D289). Les fichiers existants sont en CRLF dans l'arbre de travail : lus, normalisés en LF, modifiés, réécrits en CRLF. Les deux fichiers neufs sont écrits en CRLF."""
import os
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

RACINE = os.getcwd()
SCRATCH = os.path.dirname(os.path.abspath(__file__))
assert os.path.isfile(os.path.join(RACINE, "pnpm-workspace.yaml")), "à lancer depuis la racine du dépôt"


def lire(chemin):
    brut = open(os.path.join(RACINE, chemin), encoding="utf-8", newline="").read()
    return brut.replace("\r\n", "\n"), "\r\n" in brut


def ecrire(chemin, texte, crlf=True):
    open(os.path.join(RACINE, chemin), "w", encoding="utf-8", newline="").write(texte.replace("\n", "\r\n") if crlf else texte)


def remplacer(chemin, ancre, nouveau, attendu=1):
    texte, crlf = lire(chemin)
    n = texte.count(ancre)
    assert n == attendu, f"{chemin} : {n} occurrence(s) de l'ancre (attendu {attendu}) : {ancre[:80]!r}"
    texte = texte.replace(ancre, nouveau)
    assert nouveau in texte, f"{chemin} : marqueur absent après remplacement"
    ecrire(chemin, texte, crlf)
    print(f"✓ {chemin} : 1 remplacement ({n} occurrence(s) de l'ancre)")


def copier_neuf(source, chemin):
    texte = open(os.path.join(SCRATCH, source), encoding="utf-8", newline="").read().replace("\r\n", "\n")
    assert not os.path.exists(os.path.join(RACINE, chemin)), f"{chemin} existe déjà"
    ecrire(chemin, texte, True)
    print(f"✓ {chemin} : fichier neuf ({len(texte)} caractères)")


# ── 1. fichiers NEUFS
copier_neuf("staff-pin-input.ts", "apps/pro/src/staff/staff-pin-input.ts")
copier_neuf("staff-pin-screen.tsx", "apps/pro/src/staff/staff-pin-screen.tsx")

# ── 2. la logique pure du portillon
E = "apps/pro/src/staff/staff-layer-state.ts"
remplacer(E, "export type StaffPhase =", '''/**
 * S-297 (cadrage D358) — la PÉRIODE de l'interrogation de K-17 : trente secondes, UN seul endroit (le fournisseur la lit ici ; la garde de source de `staff-source-guard.test.ts` interdit de l'écrire ailleurs). ⚠ Ce n'est PAS une durée
 * d'inactivité : le navigateur n'en mesure aucune (le serveur la juge), il DEMANDE l'état — `STAFF_LIMITS` ne lui en donne aucune, et il n'en lit aucune.
 */
export const STAFF_POLL_INTERVAL_MS = 30_000;

export type StaffPhase =''')
remplacer(E, '''/** Lot a (S-310) : « pin » rend le même écran que « password » ; le lot b y branche le choix du membre. */
export function entryKindOf(state: StaffLayerState): "password" | "pin" {
  return state.knownMembers.length === 0 ? "password" : "pin";
}''', '''/** Rang 62 (D360) : « pin » — des membres reconnus sur ce poste — rend le CHOIX DU MEMBRE et son PIN ; « password » (aucun membre reconnu) rend le formulaire du mot de passe. */
export function entryKindOf(state: StaffLayerState): "password" | "pin" {
  return state.knownMembers.length === 0 ? "password" : "pin";
}

/** S-297, S-323 — l'interrogation de K-17 ne tourne QUE tant qu'un membre est identifié (actif, ou changement obligatoire). Couche éteinte, sans compte, au chargement, en panne, à l'entrée : aucune minuterie, aucun appel de plus (R-1, ME-7). */
export function shouldPollStaff(state: StaffLayerState): boolean {
  return state.phase === "active" || state.phase === "must-change";
}

/** Verrouillé : l'application a été montrée et l'on est revenu à l'entrée (S-298). Une entrée à froid n'est pas un verrou. */
export function isLockedState(state: StaffLayerState): boolean {
  return state.phase === "entry" && state.shown;
}''')
remplacer(E, '''export function staffLayerReducer(state: StaffLayerState, event: StaffLayerEvent): StaffLayerState {''', '''function sameMember(a: StaffMemberDTO | null, b: StaffMemberDTO | null): boolean {
  if (a === b) return true;
  return a !== null && b !== null && a.id === b.id && a.accountName === b.accountName && a.role === b.role && a.mustChangePassword === b.mustChangePassword;
}

function sameKnownMembers(a: StaffKnownMemberDTO[], b: StaffKnownMemberDTO[]): boolean {
  return a.length === b.length && a.every((m, i) => m.id === b[i]?.id && m.accountName === b[i]?.accountName && m.role === b[i]?.role);
}

/** Deux états qui disent la MÊME chose : l'interrogation toutes les 30 s ne doit pas re-rendre la coquille quand rien n'a changé (LB-15). */
function sameState(a: StaffLayerState, b: StaffLayerState): boolean {
  return (
    a.ownerId === b.ownerId &&
    a.phase === b.phase &&
    sameMember(a.member, b.member) &&
    sameKnownMembers(a.knownMembers, b.knownMembers) &&
    a.lastMemberId === b.lastMemberId &&
    a.epoch === b.epoch &&
    a.shown === b.shown &&
    a.sticky === b.sticky
  );
}

/** Une LECTURE qui n'apporte rien rend le MÊME état (rang 62, LB-15) : React ne re-rend rien. Toute autre transition est celle de `reduceStaffLayer`, inchangée. */
export function staffLayerReducer(state: StaffLayerState, event: StaffLayerEvent): StaffLayerState {
  const next = reduceStaffLayer(state, event);
  return event.type === "read" && sameState(state, next) ? state : next;
}

function reduceStaffLayer(state: StaffLayerState, event: StaffLayerEvent): StaffLayerState {''')
remplacer(E, '''      // Une autre fenêtre a identifié QUELQU'UN D'AUTRE sur ce poste (ME-4) : l'écran ne l'adopte pas, il faut s'identifier.
      if (state.shown && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers, sticky: true };''', '''      // Une autre fenêtre a identifié QUELQU'UN D'AUTRE sur ce poste (ME-4) : l'écran ne l'adopte pas, il faut s'identifier — ET le brouillon du premier est EFFACÉ (l'époque avance : le propriétaire change), parce que le serveur
      // attribuait déjà à l'autre ce que cet onglet faisait (LB-14, rang 62). La fenêtre entre le retour de focus et la réponse reste ouverte : elle est écrite au cadrage, pas fermée.
      if (state.shown && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers, sticky: true, epoch: state.epoch + 1 };''')

# ── 3. le fournisseur
C = "apps/pro/src/staff/staff-layer-context.tsx"
remplacer(C, '''import type { StaffKnownMemberDTO, StaffLoginDTO, StaffLoginInput, StaffMemberDTO, StaffPasswordChangeDTO, StaffPasswordChangeInput, StaffSessionStateDTO } from "@zwadj/types";''',
          '''import type { StaffKnownMemberDTO, StaffLoginDTO, StaffLoginInput, StaffMemberDTO, StaffPasswordChangeDTO, StaffPasswordChangeInput, StaffPinLoginInput, StaffSessionStateDTO } from "@zwadj/types";''')
remplacer(C, '''import { createOperationClock, draftOwnerOf, entryKindOf, initialStaffState, isGateOpen, keepsChildrenMounted, staffLayerReducer, type StaffPhase } from "./staff-layer-state";''', '''import {
  STAFF_POLL_INTERVAL_MS,
  createOperationClock,
  draftOwnerOf,
  entryKindOf,
  initialStaffState,
  isGateOpen,
  isLockedState,
  keepsChildrenMounted,
  shouldPollStaff,
  staffLayerReducer,
  type StaffPhase
} from "./staff-layer-state";''')
remplacer(C, '''//   · il ne lit pas K-17 en boucle : une lecture au démarrage et après chaque opération qui change l'état ; la détection de l'inactivité est du lot b (S-297) ;''', '''//   · il ne lit K-17 en boucle QUE tant qu'un membre est identifié (S-297, S-323) : toutes les `STAFF_POLL_INTERVAL_MS` onglet visible, et au retour de visibilité et de focus ; couche éteinte, sans compte, au chargement, à l'entrée : AUCUNE
//     minuterie. Cette lecture est SILENCIEUSE : sa panne est jetée (S-322), elle ne met personne dehors — un appel de l'application qui échoue le dira lui-même, par le 401 ;''')
remplacer(C, '''  entryKind: "password" | "pin";''', '''  entryKind: "password" | "pin";
  /** Verrouillé : l'application a été montrée et l'on est revenu à l'entrée (S-298) — l'écran du PIN est alors une boîte modale. */
  locked: boolean;
  /** Le membre qui était connecté avant le verrou, s'il est encore reconnu sur ce poste. */
  lastMember: StaffKnownMemberDTO | null;''')
remplacer(C, '''  /** Le membre est adopté : appelé à l'acquittement de l'écran du secret, ou tout de suite sans secret. */''', '''  /** K-23 (rang 62). Rend le MEMBRE — jamais un PIN — et l'ADOPTE : la connexion par PIN n'a aucun secret à garder à l'écran. Une réponse sans membre est une erreur, jamais une ouverture. */
  pinLogin(input: StaffPinLoginInput): Promise<StaffMemberDTO>;
  /** Le membre est adopté : appelé à l'acquittement de l'écran du secret, ou tout de suite sans secret. */''')
remplacer(C, '''export function StaffLayerProvider({ children, client }: { children: React.ReactNode; client?: StaffClient }) {''', '''/** Un membre rendu par le serveur est lu avant d'être cru (D120, D133) : une réponse de K-23 sans membre n'ouvre RIEN. */
function isMember(valeur: unknown): valeur is StaffMemberDTO {
  const m = valeur as Partial<StaffMemberDTO> | null | undefined;
  return typeof m === "object" && m !== null && typeof m.id === "string" && typeof m.accountName === "string" && (m.role === "MANAGER" || m.role === "EMPLOYEE") && typeof m.mustChangePassword === "boolean";
}

export function StaffLayerProvider({ children, client }: { children: React.ReactNode; client?: StaffClient }) {''')
remplacer(C, '''  const read = useCallback(async () => {
    const ticket = clock.begin();''', '''  const read = useCallback(async (options: { quiet?: boolean } = {}) => {
    const quiet = options.quiet === true;
    const ticket = clock.begin();''')
remplacer(C, '''      if (!isSessionState(dto)) {
        dispatch({ type: "read-failed" });
        return;
      }
      dispatch({ type: "read", dto, hold: pendingRef.current });
    } catch {
      if (!clock.isCurrent(ticket)) return;
      dispatch({ type: "read-failed" });
    } finally {''', '''      if (!isSessionState(dto)) {
        // une lecture SILENCIEUSE (l'interrogation périodique) ne dit rien d'une réponse mal formée : elle ne met personne dehors (S-322)
        if (!quiet) dispatch({ type: "read-failed" });
        return;
      }
      dispatch({ type: "read", dto, hold: pendingRef.current });
    } catch {
      if (!clock.isCurrent(ticket)) return;
      if (!quiet) dispatch({ type: "read-failed" });
    } finally {''')
remplacer(C, '''  // L'interrupteur de 401 `STAFF_SESSION_REQUIRED` (S-296) :''', '''  // L'interrogation de K-17 (S-297, S-323) : UNE minuterie, armée seulement tant qu'un membre est identifié, désarmée dès que l'écran se couvre. Elle ne part pas onglet masqué, ni pendant qu'une lecture est déjà en vol (le retour de
  // visibilité ET le retour de focus arrivent ensemble : une seule lecture). Elle ne mesure aucune durée : elle DEMANDE l'état, et le serveur juge l'inactivité (K-17 applique les dix minutes sans rien prolonger).
  const polling = shouldPollStaff(state);
  useEffect(() => {
    if (!polling) return;
    const lire = () => {
      if (document.visibilityState === "hidden") return;
      if (readsInFlight.current > 0) return;
      void read({ quiet: true });
    };
    const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", lire);
    window.addEventListener("focus", lire);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", lire);
      window.removeEventListener("focus", lire);
    };
  }, [polling, read]);

  // L'interrupteur de 401 `STAFF_SESSION_REQUIRED` (S-296) :''')
remplacer(C, '''  const lock = useCallback(async () => {''', '''  const pinLogin = useCallback(
    async (input: StaffPinLoginInput): Promise<StaffMemberDTO> => {
      const answer: unknown = await staff.pinLogin(input);
      const member = (answer as { member?: unknown } | null | undefined)?.member;
      if (!isMember(member)) throw new Error("Réponse inattendue de la connexion par PIN.");
      adopt(member);
      return member;
    },
    [staff, adopt]
  );

  const lock = useCallback(async () => {''')
remplacer(C, '''      entryKind: entryKindOf(state),
      epoch: state.epoch,''', '''      entryKind: entryKindOf(state),
      locked: isLockedState(state),
      lastMember: state.knownMembers.find((m) => m.id === state.lastMemberId) ?? null,
      epoch: state.epoch,''')
remplacer(C, '''      changePassword,
      adopt,
      lock,
      leave,
      retry
    }),
    [state, login, changePassword, adopt, lock, leave, retry]''', '''      changePassword,
      pinLogin,
      adopt,
      lock,
      leave,
      retry
    }),
    [state, login, changePassword, pinLogin, adopt, lock, leave, retry]''')

# ── 4. l'écran d'identification devient l'aiguillage
S = "apps/pro/src/staff/staff-entry-screen.tsx"
remplacer(S, '''// ⚠ S-310 : tant que le lot b n'est pas livré, un poste reconnu (l'état « pin ») voit CET écran — la connexion par mot de passe marche toujours.''', '''// ⚠ Rang 62 (D360, L36-4b) : `StaffEntryScreen` est maintenant l'AIGUILLAGE. Un poste RECONNU (des membres déjà vus, l'état « pin ») voit le choix du membre et son PIN (`StaffPinScreen`) ; la connexion par mot de passe — le
// déblocage d'un PIN verrouillé, un membre neuf sur ce poste — est à UN clic, et le retour au choix du membre aussi. Le mode est décidé UNE fois, au montage : jamais d'un écran à l'autre sous les doigts de quelqu'un, et surtout
// jamais pendant que l'écran du secret est affiché (le démonter perdrait le PIN rendu une seule fois).''')
remplacer(S, '''import { StaffSecretScreen } from "./staff-secret-screen";
import { StaffShell } from "./staff-shell";

export function StaffEntryScreen() {''', '''import { StaffPinScreen } from "./staff-pin-screen";
import { StaffSecretScreen } from "./staff-secret-screen";
import { StaffShell } from "./staff-shell";

export function StaffEntryScreen() {
  const layer = useStaffLayer();
  const [mode, setMode] = useState<"pin" | "password">(() => (layer.entryKind === "pin" ? "pin" : "password"));
  if (mode === "pin" && layer.entryKind === "pin") return <StaffPinScreen onUsePassword={() => setMode("password")} />;
  return <StaffPasswordEntry onBackToPin={layer.entryKind === "pin" ? () => setMode("pin") : undefined} />;
}

function StaffPasswordEntry({ onBackToPin }: { onBackToPin?: () => void }) {''')
remplacer(S, '''        <>
          <button type="button" className="link-accent" onClick={() => void layer.leave()}>
            {t("staff.ui.entry.leave")}
          </button>
          <LangToggle />
        </>''', '''        <>
          {onBackToPin !== undefined ? (
            <button type="button" className="link-accent" onClick={onBackToPin}>
              {t("staff.ui.entry.backToPin")}
            </button>
          ) : null}
          <button type="button" className="link-accent" onClick={() => void layer.leave()}>
            {t("staff.ui.entry.leave")}
          </button>
          <LangToggle />
        </>''')

# ── 5. la garde : le focus rendu
G = "apps/pro/src/staff/staff-gate.tsx"
remplacer(G, '''import "./staff.css";
import { useTranslation } from "react-i18next";''', '''import "./staff.css";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";''')
remplacer(G, '''  const { phase, keepMounted, epoch } = useStaffLayer();

  // La couche est éteinte (ou il n'y a pas de PRO) : l'application d'hier, sans une ligne de plus.
  if (phase === "off" || phase === "idle") return <>{children}</>;

  const open = phase === "active";''', '''  const { phase, keepMounted, epoch } = useStaffLayer();
  const open = phase === "active";

  // ME-17 (rang 62) : le focus RETOURNE à l'élément d'où l'on venait quand l'application se rouvre (le même membre qui déverrouille). Tant qu'elle est ouverte, on retient le dernier élément qui a pris le focus DANS elle ; à la réouverture
  // on le rend s'il est encore dans le document (un autre membre remonte l'application : l'ancien nœud n'y est plus, rien n'est rendu). Ces crochets sont posés avant tout `return` : l'ordre des crochets ne dépend jamais de la phase.
  const conteneur = useRef<HTMLDivElement>(null);
  const dernierFocus = useRef<HTMLElement | null>(null);
  const etaitOuverte = useRef(false);
  useEffect(() => {
    if (!open) return;
    const retient = (event: FocusEvent) => {
      const cible = event.target;
      if (cible instanceof HTMLElement && conteneur.current?.contains(cible)) dernierFocus.current = cible;
    };
    document.addEventListener("focusin", retient);
    return () => document.removeEventListener("focusin", retient);
  }, [open]);
  useEffect(() => {
    if (open && !etaitOuverte.current) {
      const element = dernierFocus.current;
      if (element !== null && element.isConnected) element.focus();
    }
    etaitOuverte.current = open;
  }, [open]);

  // La couche est éteinte (ou il n'y a pas de PRO) : l'application d'hier, sans une ligne de plus.
  if (phase === "off" || phase === "idle") return <>{children}</>;
''')
remplacer(G, '''        <div key={epoch} className="staff-app" style''', '''        <div key={epoch} ref={conteneur} className="staff-app" style''')

# ── 6. la feuille de style
K = "apps/pro/src/staff/staff.css"
texte, crlf = lire(K)
assert ".staff-members" not in texte
texte = texte.rstrip("\n") + '''

/* Rang 62 (D360, L36-4b) — le choix du membre et le champ du PIN. Aucune couleur en dur (D26) : tokens partagés ; propriétés LOGIQUES (RTL, D19) ; rien ne déborde à 360 px, ni un nom de 40 caractères, arabe ou latin (ME-8). */
.staff-members {
  display: grid;
  gap: 8px;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
}

.staff-member {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  inline-size: 100%;
  min-block-size: 48px;
  padding-block: 10px;
  padding-inline: 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--bg);
  color: var(--ink);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.staff-member:hover,
.staff-member:focus-visible {
  border-color: var(--ink-2);
}

.staff-member-name {
  min-inline-size: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.staff-member-role {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--ink-2);
}

/* Le champ du PIN : des points, jamais les chiffres (`type="password"`), centrés, dans l'ordre latin même en page arabe (`dir="ltr"` posé sur l'élément). */
.staff-pin-input {
  inline-size: 100%;
  text-align: center;
  letter-spacing: 0.4em;
  font-size: 1.5rem;
}

.staff-pin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-block-start: 12px;
}
'''
ecrire(K, texte, crlf)
assert ".staff-pin-actions" in lire(K)[0]
print("✓ staff.css : bloc ajouté")

# ── 7. les catalogues (insertion TEXTUELLE : aucun reformatage du JSON)
remplacer("packages/i18n/messages/fr.json", '''        "help": "Mot de passe oublié ou expiré ? Demandez à votre responsable d'en créer un nouveau.",
        "leave": "Quitter ce poste"
      },''', '''        "help": "Mot de passe oublié ou expiré ? Demandez à votre responsable d'en créer un nouveau.",
        "leave": "Quitter ce poste",
        "backToPin": "Revenir au choix du membre"
      },
      "pin": {
        "title": "Choisissez votre profil",
        "lockedTitle": "Écran verrouillé",
        "lockedBy": "Session de {name}",
        "roleManager": "Responsable",
        "roleEmployee": "Employé",
        "forMember": "PIN de {name}",
        "label": "Votre PIN",
        "refused": "Ce PIN n'est pas accepté.",
        "help": "Trois essais au plus : au-delà, ce PIN est verrouillé. Connectez-vous alors avec votre mot de passe.",
        "chooseOther": "Choisir un autre membre",
        "usePassword": "Me connecter avec mon mot de passe",
        "checking": "Vérification…"
      },''')
remplacer("packages/i18n/messages/ar.json", '''        "help": "نسيت كلمة المرور أو انتهت صلاحيتها؟ اطلب من مسؤولك إنشاء كلمة مرور جديدة.",
        "leave": "مغادرة هذا الجهاز"
      },''', '''        "help": "نسيت كلمة المرور أو انتهت صلاحيتها؟ اطلب من مسؤولك إنشاء كلمة مرور جديدة.",
        "leave": "مغادرة هذا الجهاز",
        "backToPin": "العودة إلى اختيار العضو"
      },
      "pin": {
        "title": "اختر ملفك",
        "lockedTitle": "الشاشة مقفلة",
        "lockedBy": "جلسة {name}",
        "roleManager": "مسؤول",
        "roleEmployee": "موظف",
        "forMember": "رمز PIN لـ {name}",
        "label": "رمز PIN الخاص بك",
        "refused": "لم يُقبل رمز PIN هذا.",
        "help": "ثلاث محاولات على الأكثر: بعدها يُقفل رمز PIN. سجّل الدخول عندئذٍ بكلمة المرور.",
        "chooseOther": "اختيار عضو آخر",
        "usePassword": "الدخول بكلمة المرور",
        "checking": "جارٍ التحقق…"
      },''')
print("terminé")
