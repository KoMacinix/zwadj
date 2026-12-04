FENETRE = "apps/api/src/venues/booking-window.ts"
POSE = "apps/api/src/venues/availability-blocks.service.ts"
ACCEPT = "apps/api/src/venues/booking-locks.prisma.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 68, D366) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R68_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

GARDE_MODE = "if (bookingMode !== BookingMode.SINGLE_SLOT || booking.slotTemplate === null) return stored;"
JOUR = "civilOfUtcDate(booking.eventDate)"
APPEL_ACCEPT = "const window = judgedWindow({ eventDate: fresh.eventDate, startsAt: input.startsAt, endsAt: input.endsAt, slotTemplate: fresh.slotTemplate }, fresh.venue.bookingMode);"
CHARGEMENT_ACCEPT = "blockedFrom: { lt: new Date(window.endMs) },\n          blockedUntil: { gt: new Date(window.startMs) }"
STOCKE = "{ startsAt: { lt: blockedUntil }, endsAt: { gt: blockedFrom } }"
PAR_JOUR = "{ eventDate: judgedEventDates(block) }"
PREFILTRE = "OR: [" + STOCKE + ", " + PAR_JOUR + "]"
APPEL_POSE = "blockCloses(block, judgedWindow(booking, bookingMode))"

# ── F — la fenêtre jugée.
cible("F-1. ⛔ la fenêtre jugée est toujours la journée stockée (le défaut d'avant)", FENETRE,
      GARDE_MODE, "if (bookingMode !== null) return stored;", {"regle": "ses HEURES au jour de l'événement", "int-heure": "la nuit qui suit (lendemain 00:00 → 02:00)"})
cible("F-2. ⛔ le mode de la salle est ignoré : les heures du créneau jugent aussi une salle à plusieurs réservations", FENETRE,
      GARDE_MODE, "if (booking.slotTemplate === null) return stored;", {"regle": "à plusieurs réservations par jour : les bornes STOCKÉES", "int-heure": "la salle passée de « une » à « plusieurs » réservations par jour"})
cible("F-3. ⛔ une réservation sans créneau n'est plus reconnue : elle devient la journée de son jour", FENETRE,
      GARDE_MODE, "if (bookingMode !== BookingMode.SINGLE_SLOT || booking.slotTemplate === undefined) return stored;", {"regle": "une réservation SANS créneau garde ses bornes, dans les deux modes", "int-heure": "une réservation SANS créneau garde ses bornes : à l'acceptation"})
cible("F-4. ⛔ le jour de l'événement est lu dans le fuseau du SERVEUR", FENETRE,
      JOUR, "{ year: booking.eventDate.getFullYear(), month: booking.eventDate.getMonth() + 1, day: booking.eventDate.getDate() }", {"regle": "bord de mois et d'année"})
cible("F-5. ⛔ le jour est lu sur les bornes stockées (D 00:00 d'Alger = D-1 en UTC)", FENETRE,
      JOUR, "civilOfUtcDate(booking.startsAt)", {"regle": "bord de mois et d'année", "int-heure": "la nuit qui suit (lendemain 00:00 → 02:00)"})

# ── E — les jours d'événement du pré-filtre de la pose.
cible("E-1. ⛔ le pré-filtre ne remonte plus les 48 h d'un créneau", FENETRE,
      "block.startMs - SLOT_END_MAX_MINUTES * MINUTE_MS", "block.startMs - 0", {"regle": "la nuit qui suit D (00:00 → 02:00 le lendemain) atteint le jour D", "int-heure": "fermer le lendemain de 00:00 à 02:00 est REFUSÉ"})
cible("E-2. ⛔ le pré-filtre s'arrête avant le blocage", FENETRE,
      "lte: new Date(civilUtcMs(civilTodayAt(block.endMs)))", "lte: new Date(civilUtcMs(civilTodayAt(block.startMs - 10 * 86_400_000)))", {"regle": "pour toute fenêtre jugée qui recouvre un blocage", "int-heure": "fermer le lendemain de 00:00 à 02:00 est REFUSÉ"})

# ── A — l'acceptation d'une demande.
cible("A-1. ⛔ « Accepter » juge de nouveau la journée stockée", ACCEPT,
      APPEL_ACCEPT, "const window = { startMs: input.startsAt.getTime(), endMs: input.endsAt.getTime() };", {"regle": "l'acceptation et la pose APPELLENT", "int-heure": "le matin du jour (08:00 → 09:00)"})
cible("A-2. ⛔ le chargement des blocages suit encore la journée stockée : le blocage de la nuit n'est jamais lu", ACCEPT,
      CHARGEMENT_ACCEPT, "blockedFrom: { lt: input.endsAt },\n          blockedUntil: { gt: input.startsAt }", {"int-heure": "la nuit qui suit (lendemain 00:00 → 02:00)"})
cible("A-3. ⛔ le mode de la salle n'est plus lu : toute salle est « à plusieurs réservations »", ACCEPT,
      "fresh.venue.bookingMode", "\"MULTI_SLOT\"", {"int-heure": "deux créneaux (le montage de la consigne)"})
cible("A-4. ⛔ le créneau demandé n'est plus passé : la journée stockée revient", ACCEPT,
      "slotTemplate: fresh.slotTemplate }", "slotTemplate: null }", {"int-heure": "le créneau DÉSACTIVÉ après la demande"})

# ── P — la pose d'un blocage.
cible("P-1. ⛔ la pose juge de nouveau les bornes stockées", POSE,
      APPEL_POSE, "blockCloses(block, { startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() })", {"regle": "l'acceptation et la pose APPELLENT", "int-heure": "fermer le matin de D (08:00 → 09:00) PASSE"})
cible("P-2. ⛔ le pré-filtre de la pose ne charge que le recouvrement des bornes stockées", POSE,
      PREFILTRE, "OR: [" + STOCKE + "]", {"int-heure": "fermer le lendemain de 00:00 à 02:00 est REFUSÉ"})
cible("P-3. ⛔ le pré-filtre de la pose perd le recouvrement des bornes stockées", POSE,
      PREFILTRE, "OR: [" + PAR_JOUR + "]", {"int-heure": "une réservation sur place de PLUSIEURS JOURS"})
cible("P-4. ⛔ la pose juge toute salle comme « à plusieurs réservations »", POSE,
      "judgedWindow(booking, bookingMode)", "judgedWindow(booking, \"MULTI_SLOT\")", {"int-heure": "fermer le matin de D (08:00 → 09:00) PASSE"})
cible("P-5. ⛔ la pose ne juge qu'UNE candidate", POSE,
      "candidates.some((booking)", "candidates.slice(0, 1).some((booking)", {"int-heure": "le « Matin » de D+1 accepté ne gêne pas la nuit"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r68-accepter-heure-ecran.e2e.ts`.
cible("X-1. ⛔ (navigateur) « Accepter » juge de nouveau la journée stockée", ACCEPT,
      APPEL_ACCEPT, "const window = { startMs: input.startsAt.getTime(), endMs: input.endsAt.getTime() };", {"e2e-r68": "⛔ E-1 — le lendemain fermé", "e2e-r68#2": "⛔ E-2 — le matin du jour fermé"})
cible("X-2. ⛔ (navigateur) la fenêtre jugée est toujours la journée stockée", FENETRE,
      GARDE_MODE, "if (bookingMode !== null) return stored;", {"e2e-r68": "⛔ E-1 — le lendemain fermé", "e2e-r68#2": "⛔ E-2 — le matin du jour fermé"})
