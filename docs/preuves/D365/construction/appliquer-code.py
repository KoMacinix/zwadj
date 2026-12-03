"""D365 — APPLIQUE le code de la règle du jour, APRÈS le commit des rouges (D334). Chaque substitution COMPTE ses occurrences avant (attendu 1) et vérifie son marqueur après ; un compte inattendu arrête TOUT avant la
moindre écriture. Lit et écrit en OCTETS ; les fins de ligne du fichier sont conservées. Usage, depuis la RACINE. PIÈCE (D291)."""
import sys

sys.stdout.reconfigure(encoding="utf-8")
C: dict[str, list[tuple[str, str]]] = {}

C["apps/api/src/venues/availability-time.ts"] = [
    (
        """/** Instant réel de minuit à Alger. C'est le seul point du dépôt où une date
 *  civile devient un instant. */
export function civilDayStartMs(date: CivilDate): number {
  return civilUtcMs(date) - OFFSET_MS;
}
""",
        """/** Instant réel de minuit à Alger. C'est le seul point du dépôt où une date
 *  civile devient un instant. */
export function civilDayStartMs(date: CivilDate): number {
  return civilUtcMs(date) - OFFSET_MS;
}

/** Cet instant est-il un minuit PILE à Alger ? Arithmétique pure sur le décalage
 *  fixe (D48) : le fuseau du serveur n'intervient jamais — `getHours()` le
 *  laisserait décider en silence (D365, R-3). */
export function isCivilMidnight(ms: number): boolean {
  return (ms + OFFSET_MS) % DAY_MS === 0;
}
""",
    ),
]

C["apps/api/src/venues/availability-engine.ts"] = [
    (
        """// ── Ce qui rend une case indisponible, par ordre de gravité ─────────────────
//   BLOCKED   : le pro a fermé la plage (congés, travaux) ;""",
        """// ── Ce qui rend une case indisponible, par ordre de gravité ─────────────────
//   BLOCKED   : le pro a fermé la plage (congés, travaux) — voir `blockCloses` :
//               une JOURNÉE entière ferme ce qui COMMENCE ce jour-là (D365) ;""",
    ),
    (
        """import type { PricingRuleLike, CalendarDay } from "./pricing-engine";
import { resolveSlotPrice } from "./pricing-engine";
""",
        """import { isCivilMidnight } from "./availability-time";
import type { PricingRuleLike, CalendarDay } from "./pricing-engine";
import { resolveSlotPrice } from "./pricing-engine";
""",
    ),
    (
        """function worst(a: SlotAvailabilityStatus, b: SlotAvailabilityStatus): SlotAvailabilityStatus {""",
        """/** Un blocage de JOURNÉES ENTIÈRES, reconnu PAR SA FORME (D365, R-3) : il
 *  commence à 00:00 et finit à 00:00, heure d'Alger — d'un jour SUIVANT, ce que
 *  le CHECK `availability_blocks_range_valid` garantit. C'est exactement ce
 *  qu'envoient « Bloquer cette date » et « Journées entières ». */
function isWholeDayBlock(block: Interval): boolean {
  return isCivilMidnight(block.startMs) && isCivilMidnight(block.endMs);
}

/** LA règle d'un blocage, UNE seule copie pour ses trois juges (D365) : le
 *  moteur, la pose d'un blocage et l'acceptation d'une demande.
 *
 *  · journées entières : il ferme ce qui COMMENCE l'un de ces jours — la soirée
 *    du 12 (20:00 → 02:00) appartient au 12, comme une nuit d'hôtel au jour
 *    d'arrivée ; bloquer le 13 ne la ferme pas ;
 *  · à des heures : il ferme ce qu'il RECOUVRE (une fermeture à partir de
 *    minuit, des travaux, se dit ainsi). */
export function blockCloses(block: Interval, window: Interval): boolean {
  if (isWholeDayBlock(block)) return window.startMs >= block.startMs && window.startMs < block.endMs;
  return intervalsOverlap(window, block);
}

function worst(a: SlotAvailabilityStatus, b: SlotAvailabilityStatus): SlotAvailabilityStatus {""",
    ),
    (
        """    if (blocks.some((block) => intervalsOverlap(window, block))) {""",
        """    if (blocks.some((block) => blockCloses(block, window))) {""",
    ),
]

C["apps/api/src/venues/availability-blocks.service.ts"] = [
    (
        """// la transaction, sous verrou `SELECT … FOR UPDATE` de la ligne `venues` — le
// même verrou que prendra l'acceptation d'une réservation (Flux B ultérieur).""",
        """// la transaction, sous verrou `SELECT … FOR UPDATE` de la ligne `venues` — le
// même verrou que prendra l'acceptation d'une réservation (Flux B ultérieur).
// Ce qu'un blocage ferme est jugé par `blockCloses` (moteur), comme à
// l'affichage et à l'acceptation (D365).""",
    ),
    (
        """import { PrismaService } from "../prisma/prisma.service";
import {
  civilDateTimeToMs,""",
        """import { PrismaService } from "../prisma/prisma.service";
import { blockCloses } from "./availability-engine";
import {
  civilDateTimeToMs,""",
    ),
    (
        """      const clash = await tx.booking.findFirst({
        where: {
          venueId,
          status: { in: [...HARD_BOOKING_STATUSES] },
          startsAt: { lt: blockedUntil },
          endsAt: { gt: blockedFrom }
        },
        select: { id: true }
      });
      if (clash) {""",
        """      // D365 — le RECOUVREMENT n'est qu'un pré-filtre (une réservation qui
      // commence dans le blocage le recouvre forcément) ; la règle juge TOUS les
      // candidats : sur une journée entière, la soirée de la veille recouvre sans
      // compter, et n'en prendre qu'un pourrait cacher celui qui compte.
      const candidates = await tx.booking.findMany({
        where: {
          venueId,
          status: { in: [...HARD_BOOKING_STATUSES] },
          startsAt: { lt: blockedUntil },
          endsAt: { gt: blockedFrom }
        },
        select: { startsAt: true, endsAt: true }
      });
      const block = { startMs: blockedFrom.getTime(), endMs: blockedUntil.getTime() };
      if (candidates.some((booking) => blockCloses(block, { startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() }))) {""",
    ),
]

C["apps/api/src/venues/booking-locks.prisma.ts"] = [
    (
        """// F1) — un refus ou une annulation commité pendant l'acceptation n'est plus
// écrasé. L'ordre des refus, lui, n'a pas bougé : statut, blocage, `EXCLUDE`.""",
        """// F1) — un refus ou une annulation commité pendant l'acceptation n'est plus
// écrasé. L'ordre des refus, lui, n'a pas bougé : statut, blocage, `EXCLUDE`.
//
// ⛔ ET DEPUIS LE RANG 67 (D365) : ce qu'un blocage ferme n'est plus « ce qu'il
// recouvre » mais ce que dit `blockCloses` (moteur) — une journée entière ne
// vise que ce qui COMMENCE ce jour-là. Même verrou, même ordre des refus.""",
    ),
    (
        """import { PrismaService } from "../prisma/prisma.service";
import {
  BOOKING_SELECT,""",
        """import { PrismaService } from "../prisma/prisma.service";
import { blockCloses } from "./availability-engine";
import {
  BOOKING_SELECT,""",
    ),
    (
        """      const block = await tx.availabilityBlock.findFirst({
        where: {
          venueId: input.venueId,
          blockedFrom: { lt: input.endsAt },
          blockedUntil: { gt: input.startsAt }
        },
        select: { id: true }
      });
      if (block) return { outcome: "BLOCKED_PERIOD" };""",
        """      //
      // D365 — le recouvrement pré-filtre, la règle juge TOUS les candidats : la
      // journée du lendemain recouvre une soirée qui franchit minuit sans la
      // fermer, et un blocage à des heures, à côté d'elle, la ferme.
      const candidates = await tx.availabilityBlock.findMany({
        where: {
          venueId: input.venueId,
          blockedFrom: { lt: input.endsAt },
          blockedUntil: { gt: input.startsAt }
        },
        select: { blockedFrom: true, blockedUntil: true }
      });
      const window = { startMs: input.startsAt.getTime(), endMs: input.endsAt.getTime() };
      const block = candidates.find((row) => blockCloses({ startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() }, window));
      if (block) return { outcome: "BLOCKED_PERIOD" };""",
    ),
]

C["apps/api/src/venues/availability-blocks.controller.ts"] = [
    (
        """      "AVAILABILITY_BLOCK_CONFLICT : la plage recouvre une réservation ACCEPTED/CONFIRMED. Une demande PENDING, " +
      "elle, ne s'y oppose pas — elle ne verrouille rien.\"""",
        """      "AVAILABILITY_BLOCK_CONFLICT : le blocage ferme une réservation ACCEPTED/CONFIRMED — journées entières " +
      "(00:00 → 00:00, heure d'Alger) : une réservation qui COMMENCE l'un de ces jours ; à des heures : une réservation " +
      "recouverte. Une demande PENDING, elle, ne s'y oppose pas — elle ne verrouille rien.\"""",
    ),
]

C["apps/pro/src/venues/block-time.ts"] = [
    (
        """/** Où finit la date : la fin de la journée civile, ou — si un créneau actif finit plus tard (une soirée de 20:00 à 02:00 finit à 1560 minutes) — la fin de ce créneau, jusqu'à 48 h. Le blocage de la journée SUIVANTE
 *  recouvre alors la fin de cette soirée : il TOUCHE la date. `lastEndMinutes` : la plus tardive des fins de créneau, en minutes depuis minuit de la date (0 sans créneau). */""",
        """/** Où finit la date : la fin de la journée civile, ou — si un créneau actif finit plus tard (une soirée de 20:00 à 02:00 finit à 1560 minutes) — la fin de ce créneau, jusqu'à 48 h. Un blocage À DES HEURES de cette nuit-là
 *  TOUCHE alors la date ; la journée entière SUIVANTE, non (D365 : elle ne ferme que ce qui commence ce jour-là). `lastEndMinutes` : la plus tardive des fins de créneau, en minutes depuis minuit de la date (0 sans créneau). */""",
    ),
    (
        """/** Les blocages qui recouvrent l'ENVELOPPE de la date (de minuit à `dayEnvelopeEnd`), dans l'ordre reçu. */
export function blocksTouchingDay<T extends BlockRange>(blocks: readonly T[], date: string, lastEndMinutes: number): T[] {
  const start = civilDateTime(date, "00:00");
  const end = dayEnvelopeEnd(date, lastEndMinutes);
  return blocks.filter((block) => block.startsAt < end && block.endsAt > start);
}""",
        """/** Les blocages qui TOUCHENT la date, dans l'ordre reçu : ceux qui recouvrent son ENVELOPPE (de minuit à `dayEnvelopeEnd`) — et, pour une période de JOURNÉES ENTIÈRES, seulement si la date est l'une de ses journées
 *  (D365 : la journée du lendemain ne ferme pas la soirée, la lister sous la date offrirait de lever le LENDEMAIN). La forme est celle que `isWholeDays` relit déjà. */
export function blocksTouchingDay<T extends BlockRange>(blocks: readonly T[], date: string, lastEndMinutes: number): T[] {
  const start = civilDateTime(date, "00:00");
  const end = dayEnvelopeEnd(date, lastEndMinutes);
  return blocks
    .filter((block) => block.startsAt < end && block.endsAt > start)
    .filter((block) => !isWholeDays(block.startsAt, block.endsAt) || block.startsAt <= start);
}""",
    ),
]


def appliquer() -> None:
    prevus = {}
    for chemin, liste in C.items():
        if not liste:
            continue
        brut = open(chemin, "rb").read()
        crlf = brut.count(b"\r\n")
        nus = brut.count(b"\n") - crlf
        texte = brut.decode("utf-8").replace("\r\n", "\n")
        for avant, apres in liste:
            n = texte.count(avant)
            print(f"{chemin} : « {avant.strip().splitlines()[0][:70]}… » {n} occurrence(s) (attendu 1)")
            if n != 1:
                raise SystemExit("✗ ARRÊT, rien n'est écrit")
            texte = texte.replace(avant, apres)
            if texte.count(apres) != 1:
                raise SystemExit("✗ ARRÊT : marqueur absent après")
        prevus[chemin] = texte.replace("\n", "\r\n") if crlf and not nus else texte
        print(f"  fins de ligne avant : CRLF {crlf}, LF nus {nus}")
    for chemin, texte in prevus.items():
        open(chemin, "wb").write(texte.encode("utf-8"))
        b = open(chemin, "rb").read()
        print(f"écrit {chemin} : CRLF {b.count(bytes([13,10]))}, LF nus {b.count(bytes([10])) - b.count(bytes([13,10]))}")


appliquer()
