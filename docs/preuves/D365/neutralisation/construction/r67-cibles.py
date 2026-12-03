TEMPS = "apps/api/src/venues/availability-time.ts"
MOTEUR = "apps/api/src/venues/availability-engine.ts"
POSE = "apps/api/src/venues/availability-blocks.service.ts"
ACCEPT = "apps/api/src/venues/booking-locks.prisma.ts"
PURS = "apps/pro/src/venues/block-time.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 67, D365) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R67_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

FORME = "return isCivilMidnight(block.startMs) && isCivilMidnight(block.endMs);"
BORNES = "window.startMs >= block.startMs && window.startMs < block.endMs"
APPEL_POSE = "blockCloses(block, { startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() })"
APPEL_ACCEPT = "const block = candidates.find((row) => blockCloses({ startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() }, window));"
MOTEUR_APPEL = "blocks.some((block) => blockCloses(block, window))"
FILTRE_PRO = ".filter((block) => !isWholeDays(block.startsAt, block.endsAt) || block.startsAt <= start);"

# ── F — la forme d'une journée entière.
cible("F-1. ⛔ minuit lu en UTC, plus à Alger", TEMPS,
      "return (ms + OFFSET_MS) % DAY_MS === 0;", "return ms % DAY_MS === 0;", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:", "int-regle": "⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponib"})
cible("F-2. ⛔ le fuseau du SERVEUR décide de minuit", TEMPS,
      "return (ms + OFFSET_MS) % DAY_MS === 0;", "return new Date(ms).getHours() === 0 && new Date(ms).getMinutes() === 0;", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:"})
cible("F-3. ⛔ seul le DÉBUT doit être à minuit", MOTEUR,
      FORME, "return isCivilMidnight(block.startMs);", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain"})
cible("F-4. ⛔ seule la FIN doit être à minuit", MOTEUR,
      FORME, "return isCivilMidnight(block.endMs);", {"regle": "la forme exige DEUX minuits d'ALGER : minuit UTC, 00:00 → 23"})
cible("F-5. ⛔ un seul des deux bouts à minuit suffit", MOTEUR,
      FORME, "return isCivilMidnight(block.startMs) || isCivilMidnight(block.endMs);", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain"})
cible("F-6. ⛔ toute heure pile passe pour minuit", TEMPS,
      "return (ms + OFFSET_MS) % DAY_MS === 0;", "return (ms + OFFSET_MS) % 3_600_000 === 0;", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain"})

# ── R — la règle du début et la branche « à des heures ».
cible("R-1. ⛔ la journée entière reprend le recouvrement (la règle d'avant)", MOTEUR,
      "if (isWholeDayBlock(block)) return " + BORNES + ";", "if (isWholeDayBlock(block)) return intervalsOverlap(window, block);", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:", "int-regle": "⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponib"})
cible("R-2. ⛔ ce qui commence à 00:00 pile le jour bloqué n'est plus fermé", MOTEUR,
      BORNES, "window.startMs > block.startMs && window.startMs < block.endMs", {"regle": "un créneau qui commence à 00:00 ou à 00:30 : fermé par SA jo", "int-regle": "la même : la journée D ne se bloque pas ; et une réservation"})
cible("R-3. ⛔ la fin du blocage est incluse : ce qui commence à minuit le lendemain est fermé", MOTEUR,
      BORNES, "window.startMs >= block.startMs && window.startMs <= block.endMs", {"regle": "un créneau qui commence à 00:00 ou à 00:30 : fermé par SA jo"})
cible("R-4. ⛔ la fin du blocage est ignorée : tout ce qui commence après est fermé", MOTEUR,
      BORNES, "window.startMs >= block.startMs && true", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:"})
cible("R-5. ⛔ un blocage à des heures perd le recouvrement", MOTEUR,
      "return intervalsOverlap(window, block);", "return " + BORNES + ";", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain", "int-regle": "l'acceptation d'une soirée de D est refusée si UN blocage la"})
cible("R-6. ⛔ la journée entière juge la FIN de la plage au lieu de son début", MOTEUR,
      BORNES, "window.endMs > block.startMs && window.endMs <= block.endMs", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:"})

# ── M — le moteur.
cible("M-1. ⛔ le moteur n'appelle plus le helper (recouvrement direct)", MOTEUR,
      MOTEUR_APPEL, "blocks.some((block) => intervalsOverlap(window, block))", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:", "int-regle": "⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponib"})

# ── P — la pose d'un blocage.
cible("P-1. ⛔ la pose refuse sur n'importe quel candidat recouvert (la règle d'avant)", POSE,
      "candidates.some((booking) => " + APPEL_POSE + ")", "candidates.length > 0", {"int-regle": "⛔ M3 — la soirée de D acceptée, bloquer la journée D+1 passe", "regle": "⛔ le moteur, la pose et l'acceptation APPELLENT `blockCloses"})
cible("P-2. ⛔ la pose ne juge qu'UN candidat", POSE,
      "candidates.some(", "candidates.slice(0, 1).some(", {"int-regle": "la pose d'une journée D+1 est refusée si UNE réservation y c"})
cible("P-3. ⛔ la pose ne refuse plus jamais", POSE,
      "if (candidates.some(", "if (false && candidates.some(", {"int-regle": "M3 bis — la soirée de D acceptée, bloquer la journée D reste"})
cible("P-4. ⛔ la pose juge la réservation comme si elle était le blocage (arguments inversés)", POSE,
      APPEL_POSE, "blockCloses({ startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() }, block)", {"int-regle": "⛔ M3 — la soirée de D acceptée, bloquer la journée D+1 passe"})

# ── A — l'acceptation d'une demande.
cible("A-1. ⛔ l'acceptation refuse sur le premier blocage recouvrant (la règle d'avant)", ACCEPT,
      APPEL_ACCEPT, "const block = candidates[0];", {"int-regle": "⛔ M2 — sous un blocage de la journée D+1, accepter une soiré", "regle": "⛔ le moteur, la pose et l'acceptation APPELLENT `blockCloses"})
cible("A-2. ⛔ l'acceptation ne juge qu'UN blocage", ACCEPT,
      "candidates.find(", "candidates.slice(0, 1).find(", {"int-regle": "l'acceptation d'une soirée de D est refusée si UN blocage la"})
cible("A-3. ⛔ l'acceptation juge le blocage comme si c'était la réservation (arguments inversés)", ACCEPT,
      "blockCloses({ startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() }, window)",
      "blockCloses(window, { startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() })", {"int-regle": "⛔ M2 — sous un blocage de la journée D+1, accepter une soiré"})
cible("A-4. ⛔ l'acceptation ne refuse plus aucun blocage", ACCEPT,
      'if (block) return { outcome: "BLOCKED_PERIOD" };', 'if (block && false) return { outcome: "BLOCKED_PERIOD" };', {"int-regle": "M2 bis — sous un blocage de la journée D, accepter une soiré"})

# ── Q — le panneau du jour du Pro.
cible("Q-1. ⛔ le panneau liste de nouveau la journée du lendemain", PURS,
      FILTRE_PRO, ".filter((block) => block !== undefined);", {"pur": "⛔ une soirée qui FINIT À 02:00 : la JOURNÉE suivante ne touc", "panneau": "⛔ minuit franchi : la JOURNÉE SUIVANTE n'est plus listée sur"})
cible("Q-2. ⛔ le panneau applique la règle des journées aux blocages à des heures", PURS,
      "!isWholeDays(block.startsAt, block.endsAt) || block.startsAt <= start", "(block.startsAt <= start)", {"pur": "une journée entière de la date, une plage horaire de la date", "panneau": "une plage HORAIRE du jour : « Bloquer cette date » ET « Débl"})
cible("Q-3. ⛔ le panneau n'admet que la journée qui COMMENCE le jour (une période qui le contient disparaît)", PURS,
      "block.startsAt <= start);", "block.startsAt === start);", {"pur": "une journée entière de la date, une plage horaire de la date"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r67-regle-du-jour.e2e.ts`.
cible("X-1. ⛔ (navigateur) le moteur reprend le recouvrement", MOTEUR,
      MOTEUR_APPEL, "blocks.some((block) => intervalsOverlap(window, block))", {"e2e-r67": "⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque", "e2e-r67#2": "⛔ E-2 — le 13 bloqué depuis le Calendrier"})
cible("X-2. ⛔ (navigateur) la pose refuse sur n'importe quel candidat recouvert", POSE,
      "candidates.some((booking) => " + APPEL_POSE + ")", "candidates.length > 0", {"e2e-r67": "⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque"})
cible("X-3. ⛔ (navigateur) l'acceptation refuse sur le premier blocage recouvrant", ACCEPT,
      APPEL_ACCEPT, "const block = candidates[0];", {"e2e-r67": "⛔ E-2 — le 13 bloqué depuis le Calendrier"})
cible("X-4. ⛔ (navigateur) le panneau liste de nouveau la journée du lendemain", PURS,
      FILTRE_PRO, ".filter((block) => block !== undefined);", {"e2e-r67": "⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque"})
