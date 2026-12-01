#!/usr/bin/env python3
"""D363 — APPLIQUE le code du lot (le blocage d'une date depuis le Calendrier) à l'arbre : deux fichiers NEUFS (copiés d'un dossier de sources, en CRLF) et les éditions des fichiers EXISTANTS. Chaque remplacement COMPTE ses
occurrences AVANT d'écrire (attendu exact) et le marqueur est RELU APRÈS (D289 : le fichier, jamais le compte rendu de l'outil). Un compte inattendu ARRÊTE tout avant la moindre écriture.
Les fichiers existants sont en CRLF : ils sont lus en octets, normalisés en LF pour l'édition, réécrits en CRLF.
Usage, depuis la RACINE : python3 appliquer-code.py <dossier des fichiers neufs>   — PIÈCE (D291), jamais promue en instrument. Patron : `docs/preuves/D362/construction/appliquer-code.py`."""
import os
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine du monorepo")
NEUFS = sys.argv[1]


def lire(chemin: str) -> str:
    return open(chemin, "rb").read().decode("utf-8").replace("\r\n", "\n")


def ecrire(chemin: str, texte: str) -> None:
    open(chemin, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))


edits: dict[str, str] = {}


def sub(chemin: str, texte: str, avant: str, apres: str, libelle: str, attendu: int = 1) -> str:
    n = texte.count(avant)
    print(f"  {chemin} — {libelle} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : « {libelle} » dans {chemin}")
    return texte.replace(avant, apres)


# ── block-time.ts ─────────────────────────────────────────────────────────────────────────────────────────────────────
P = "apps/pro/src/venues/block-time.ts"
t = lire(P)
t = sub(P, t, "/** Ajoute des jours à une date civile", 'import { formatWallClock } from "@zwadj/types";\n\n/** Ajoute des jours à une date civile', "import du formateur d'heure partagé (D57)")
t = t.rstrip("\n") + '''

// ── Rang 65 (D363) — une DATE vue par ses blocages ───────────────────────────────────────────────────────────────────
// Le Calendrier liste, pour le jour choisi, les périodes que le SERVEUR a rendues. Ce qui suit n'est PAS une règle de disponibilité (le statut « Bloqué » d'un jour vient du serveur, D78) : c'est le FILTRE d'affichage de cette liste,
// sur les chaînes civiles à largeur fixe (`YYYY-MM-DDTHH:mm`, comparables telles quelles) et en intervalles SEMI-OUVERTS comme partout (se toucher ne recouvre pas).

interface BlockRange {
  startsAt: string;
  endsAt: string;
}

/** Où finit la date : la fin de la journée civile, ou — si un créneau actif finit plus tard (une soirée de 20:00 à 02:00 finit à 1560 minutes) — la fin de ce créneau, jusqu'à 48 h. Le blocage de la journée SUIVANTE
 *  recouvre alors la fin de cette soirée : il TOUCHE la date. `lastEndMinutes` : la plus tardive des fins de créneau, en minutes depuis minuit de la date (0 sans créneau). */
export function dayEnvelopeEnd(date: string, lastEndMinutes: number): string {
  const minutes = Math.max(1440, Math.trunc(lastEndMinutes));
  return civilDateTime(addDaysCivil(date, Math.floor(minutes / 1440)), formatWallClock(minutes));
}

/** Les blocages qui recouvrent l'ENVELOPPE de la date (de minuit à `dayEnvelopeEnd`), dans l'ordre reçu. */
export function blocksTouchingDay<T extends BlockRange>(blocks: readonly T[], date: string, lastEndMinutes: number): T[] {
  const start = civilDateTime(date, "00:00");
  const end = dayEnvelopeEnd(date, lastEndMinutes);
  return blocks.filter((block) => block.startsAt < end && block.endsAt > start);
}

/** Ce blocage couvre-t-il la journée civile ENTIÈRE (de minuit à minuit, bornes comprises) ? */
export function coversWholeDay(block: BlockRange, date: string): boolean {
  return block.startsAt <= civilDateTime(date, "00:00") && block.endsAt >= civilDateTime(addDaysCivil(date, 1), "00:00");
}

/** Cette période DÉPASSE-t-elle la journée civile ? La lever libère alors plus que ce jour : la confirmation le dit. */
export function exceedsDay(block: BlockRange, date: string): boolean {
  return block.startsAt < civilDateTime(date, "00:00") || block.endsAt > civilDateTime(addDaysCivil(date, 1), "00:00");
}
'''
edits[P] = t

# ── blocks-section.tsx ────────────────────────────────────────────────────────────────────────────────────────────────
P = "apps/pro/src/venues/blocks-section.tsx"
t = lire(P)
debut = t.index('import { useEffect, useId, useRef, useState } from "react";')
fin_marqueur = '  return (\n    <section className="panel" aria-labelledby={`${formId}-title`}>'
fin = t.index(fin_marqueur)
assert t.count(fin_marqueur) == 1 and t.count('import { useEffect, useId, useRef, useState } from "react";') == 1
milieu = '''import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@zwadj/ui";
import type { AvailabilityBlockDTO } from "@zwadj/types";
import { defaultWindow } from "./block-time";
import { describeBlock, emptyDraft, useAvailabilityBlocks, type BlockDraft } from "./availability-blocks";
import { TimeSelect } from "./time-select";

// ⛔ Rang 65 (D363, R-2) : le chargement, la création, la levée, la lecture des erreurs et la relecture d'une période vivent dans `availability-blocks.ts`, que le panneau du jour du Calendrier emploie AUSSI — une seule
// copie de la règle. Ce volet n'a gardé que son FORMULAIRE ; son comportement est inchangé (ses tests, rejoués avant et après, ne sont pas modifiés).
export function BlocksSection({ venueId }: { venueId: string }) {
  const { t } = useTranslation();
  const formId = useId();

  // Fenêtre figée au montage : la recalculer à chaque rendu ferait repartir le
  // chargement en boucle dès qu'une minute passe.
  const [window] = useState(() => defaultWindow(Date.now()));
  const { blocks, error, busy, create, lift } = useAvailabilityBlocks(venueId, window);
  const [draft, setDraft] = useState<BlockDraft>(() => emptyDraft(window.from));
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<AvailabilityBlockDTO | null>(null);

  function submit() {
    void create(draft, () => {
      setOpen(false);
      setDraft(emptyDraft(window.from));
    });
  }

  function remove(block: AvailabilityBlockDTO) {
    void lift(block, undefined, () => setConfirming(null));
  }

'''
t = t[:debut] + milieu + t[fin:]
t = sub(P, t, "{describe(block)}", "{describeBlock(t, block)}", "la relecture d'une période passe par le code commun")
edits[P] = t

# ── venue-calendar.tsx ────────────────────────────────────────────────────────────────────────────────────────────────
P = "apps/pro/src/venues/venue-calendar.tsx"
t = lire(P)
t = sub(P, t, '''// C'est une vue de LECTURE : le pro voit d'un coup d'oeil ce qui est pris, ce
// qui est demandé, ce qu'il a bloqué, et à quel prix chaque créneau se vend ce
// jour-là. Il n'écrit RIEN. Les blocages se posent dans le volet dédié de
// l'écran d'édition (B4d), les prix dans le volet créneaux (B4b/B4c) — deux
// endroits pour écrire la même chose finiraient par diverger.
''', '''// C'est d'abord une vue de LECTURE : le pro voit d'un coup d'oeil ce qui est pris, ce
// qui est demandé, ce qu'il a bloqué, et à quel prix chaque créneau se vend ce
// jour-là. ⛔ Rang 65 (D363) : sur l'écran « Calendrier » SEULEMENT (`blocking`), un jour
// choisi offre « Bloquer cette date » et la levée des périodes qui le touchent
// (`calendar-day-blocks.tsx`) — par le MÊME crochet (`availability-blocks.ts`) que le volet
// « Périodes bloquées » de « Ma salle » : les mêmes routes, la même charge utile, les mêmes
// refus, pas une seconde règle. Il n'écrit toujours rien d'autre : les prix se posent dans
// le volet créneaux (B4b/B4c), et le statut d'un jour vient toujours du SERVEUR (D78),
// relu après chaque blocage.
''', "l'en-tête dit ce que l'écran est devenu")
t = sub(P, t, 'import { useEffect, useMemo, useRef, useState } from "react";', 'import { useCallback, useEffect, useMemo, useRef, useState } from "react";', "import de useCallback")
t = sub(P, t, 'import { failureKey } from "../staff/staff-errors";\n', 'import { failureKey } from "../staff/staff-errors";\nimport { BlockingHint, CalendarDayBlocks } from "./calendar-day-blocks";\n', "import du panneau du jour")
t = sub(P, t, '  compact = false,\n  show = "all"\n}: {', '  compact = false,\n  show = "all",\n  blocking = false\n}: {', "le paramètre blocking (absent par défaut)")
t = sub(P, t, '''  show?: "all" | "month" | "slots";
}) {
  const { t, i18n } = useTranslation();''', '''  show?: "all" | "month" | "slots";
  /**
   * ⛔ Rang 65 (D363, S-349) — le geste « Bloquer cette date » / « Débloquer » n'existe QUE sur l'écran « Calendrier » : ce composant sert aussi de sélecteur de date au parcours « Nouvelle réservation »,
   * où un blocage serait un accident. Absent par défaut ; `calendar-page.tsx` seul le passe.
   */
  blocking?: boolean;
}) {
  const { t, i18n } = useTranslation();''', "la documentation du paramètre blocking")
t = sub(P, t, '  const [loading, setLoading] = useState(true);\n', '''  const [loading, setLoading] = useState(true);
  /** ⛔ Rang 65 (D363, S-350) — un blocage posé ou levé fait RELIRE la disponibilité (le statut « Bloqué » vient du serveur, jamais d'un calcul ici) SANS perdre le jour choisi : l'effet ci-dessous remet la
   *  sélection à zéro à chaque exécution, sauf quand l'exécution est ce rechargement voulu. */
  const [reloadTick, setReloadTick] = useState(0);
  const lastReloadRef = useRef(0);
  const reload = useCallback(() => setReloadTick((n) => n + 1), []);
''', "le compteur de rechargement")
t = sub(P, t, '''    setLoading(true);
    if (!piloted) setOwnSelected(null);
''', '''    setLoading(true);
    const isReload = lastReloadRef.current !== reloadTick;
    lastReloadRef.current = reloadTick;
    if (!piloted && !isReload) setOwnSelected(null);
''', "le rechargement garde la sélection")
t = sub(P, t, "  }, [venueId, venues, cursor, t, piloted]);", "  }, [venueId, venues, cursor, t, piloted, reloadTick]);", "dépendance de l'effet")
t = sub(P, t, '  const montreCreneaux = show !== "month";\n', '  const montreCreneaux = show !== "month";\n  /** La fin du dernier créneau actif (minutes, minuit franchi compris) : l\'enveloppe d\'une date pour les périodes qui la touchent. */\n  const lastEndMinutes = Math.max(0, ...(data?.slots ?? []).map((s) => s.endMinutes));\n', "la fin du dernier créneau")
t = sub(P, t, '{compact ? null : <p className="field-hint">{t("venue.ui.calendar.readOnly")}</p>}', '{compact ? null : blocking ? <BlockingHint /> : <p className="field-hint">{t("venue.ui.calendar.readOnly")}</p>}', "la phrase au-dessus de la grille")
t = sub(P, t, '''        </section>
      )}
    </>
  );
}''', '''        </section>
      )}

      {blocking && selectedDay && montreCreneaux && (
        <CalendarDayBlocks
          key={`${venueId}:${selectedDay.date}`}
          venueId={venueId}
          date={selectedDay.date}
          lastEndMinutes={lastEndMinutes}
          onChanged={reload}
        />
      )}
    </>
  );
}''', "le panneau du jour choisi")
edits[P] = t

# ── calendar-page.tsx ─────────────────────────────────────────────────────────────────────────────────────────────────
P = "apps/pro/src/venues/calendar-page.tsx"
t = lire(P)
t = sub(P, t, "              <VenueCalendar venueId={venue.id} />", "              {/* Rang 65 (D363) — le seul écran qui offre « Bloquer cette date » : le parcours « Nouvelle réservation » monte le même calendrier SANS ce paramètre. */}\n              <VenueCalendar venueId={venue.id} blocking />", "le Calendrier active le geste")
edits[P] = t

# ── les deux catalogues ───────────────────────────────────────────────────────────────────────────────────────────────
P = "packages/i18n/messages/fr.json"
t = lire(P)
t = sub(P, t, '        "readOnly": "Vue de lecture. Les blocages se posent depuis la fiche de la salle, les prix depuis les créneaux.",\n', '''        "readOnly": "Vue de lecture. Les prix se règlent depuis les créneaux.",
        "blockHint": "Choisissez un jour pour voir ses créneaux, le bloquer ou le débloquer.",
        "blockDay": "Bloquer cette date",
        "unblockDay": "Débloquer",
        "noBlock": "Aucune période bloquée ce jour.",
        "confirmWider": "Ce blocage couvre {range}. Toute cette période redeviendra réservable immédiatement.",
''', "les textes du Calendrier (français)")
edits[P] = t
P = "packages/i18n/messages/ar.json"
t = lire(P)
i = t.index('        "readOnly": "')
j = t.index("\n", i)
assert t.count('        "readOnly": "') == 1
t = t[:i] + '''        "readOnly": "عرض للقراءة فقط. تُضاف الأسعار من الفترات.",
        "blockHint": "اختر يوماً لعرض فتراته أو حجبه أو رفع الحجب عنه.",
        "blockDay": "حجب هذا التاريخ",
        "unblockDay": "رفع الحجب",
        "noBlock": "لا توجد فترات محجوبة في هذا اليوم.",
        "confirmWider": "يشمل هذا الحجب {range}. ستعود هذه الفترة كلها قابلة للحجز فوراً.",''' + t[j:]
print(f"  {P} — les textes du Calendrier (arabe) : remplacement de la ligne readOnly")
edits[P] = t

# ── l'écriture : seulement si TOUT ce qui précède a compté juste ─────────────────────────────────────────────────────────
for chemin, texte in edits.items():
    ecrire(chemin, texte)
for nom, cible in (("availability-blocks.ts", "apps/pro/src/venues/availability-blocks.ts"), ("calendar-day-blocks.tsx", "apps/pro/src/venues/calendar-day-blocks.tsx")):
    ecrire(cible, open(os.path.join(NEUFS, nom), "rb").read().decode("utf-8").replace("\r\n", "\n"))

# ── la RELECTURE des fichiers écrits : les jetons attendus, les fins de ligne en octets ───────────────────────────────────
attendus = {
    "apps/pro/src/venues/block-time.ts": ["export function blocksTouchingDay", "export function coversWholeDay", "export function exceedsDay", "export function dayEnvelopeEnd", 'from "@zwadj/types"'],
    "apps/pro/src/venues/blocks-section.tsx": ["useAvailabilityBlocks(venueId, window)", "describeBlock(t, block)"],
    "apps/pro/src/venues/venue-calendar.tsx": ["blocking = false", "<CalendarDayBlocks", "reloadTick", "<BlockingHint />"],
    "apps/pro/src/venues/calendar-page.tsx": ["venueId={venue.id} blocking"],
    "apps/pro/src/venues/availability-blocks.ts": ["export function useAvailabilityBlocks", "export function describeBlock", "export const emptyDraft"],
    "apps/pro/src/venues/calendar-day-blocks.tsx": ["export function CalendarDayBlocks", "export function BlockingHint"],
    "packages/i18n/messages/fr.json": ['"blockDay": "Bloquer cette date"', '"unblockDay": "Débloquer"'],
    "packages/i18n/messages/ar.json": ['"blockDay": "حجب هذا التاريخ"', '"confirmWider"'],
}
ok = True
for chemin, jetons in attendus.items():
    brut = open(chemin, "rb").read()
    texte = brut.decode("utf-8")
    manquants = [j for j in jetons if j not in texte]
    crlf, lf_nus = brut.count(b"\r\n"), brut.count(b"\n") - brut.count(b"\r\n")
    print(f"  relu {chemin} : jetons manquants {manquants} (attendu []) · CRLF {crlf} · LF nus {lf_nus} (attendu 0)")
    ok = ok and not manquants and lf_nus == 0
if not ok:
    raise SystemExit("✗ la relecture contredit l'écriture")
print("✓ code appliqué")
