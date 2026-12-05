# D369 — REPORT, dans `neutralisation/neutralize-r59.py`, de ce que le rang 71 a périmé (déclaré : extension 6 de la table d'ouverture) — module d'édition pour `appliquer.py remplacer` : une ancre, une fois ; le
# remplacement relu une fois ; la fin de ligne du harnais relevée en octets. MÊME DÉFAUT, MÊME TITRE de test quand il n'a pas changé :
#   · T-6 et T-10 : la ligne de journal de la rotation porte maintenant le nombre de sessions fermées (`pinRotationEntry(count, sessionsEnded)`) ; la mutation est la même (la ligne n'est plus écrite ; elle
#     est écrite par `db`, hors de la transaction) ;
#   · T-7 : « rien à faire » est maintenant `count === 0 && sessionsEnded === 0` ; la mutation est la même (le « rien à faire » n'est plus reconnu : la construction de la ligne LÈVE) ;
#   · T-9 : le titre du test du `--dry-run` a changé avec le test (il compte aussi les sessions vivantes) — le titre relevé est reporté ;
#   · G-1 RÉORIENTÉE (AGENTS.md : « une cible devenue sans objet se réoriente ou se retire, par écrit ») : le module de rotation NOMME désormais les sessions À BON DROIT (il les termine, rang 71) ; la faute
#     possible n'est plus « il nomme les sessions » mais « il nomme les APPAREILS » (S-399 : il n'en révoque aucun) ; l'insertion et le titre suivent la garde réorientée.
FICHIER = "neutralisation/neutralize-r59.py"
REMPLACEMENTS = [
(
"""      r'''    await tx.auditLog.create({ data: pinRotationEntry(count) });''', r'''    void pinRotationEntry(count);''', ["rotation", "int-rotation"])""",
"""      r'''    await tx.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });''', r'''    void pinRotationEntry(count, sessionsEnded);''', ["rotation", "int-rotation"])"""
),
(
"""      r'''    if (count === 0) return { outcome: "NOTHING" };''', r'''    if (count === -1) return { outcome: "NOTHING" };''', ["rotation", "int-rotation"])""",
"""      r'''    if (count === 0 && sessionsEnded === 0) return { outcome: "NOTHING" };''', r'''    if (count === -1 && sessionsEnded === -1) return { outcome: "NOTHING" };''', ["rotation", "int-rotation"])"""
),
(
"""      r'''    await tx.auditLog.create({ data: pinRotationEntry(count) });''', r'''    await db.auditLog.create({ data: pinRotationEntry(count) });''', ["rotation", "int-rotation"])""",
"""      r'''    await tx.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });''', r'''    await db.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });''', ["rotation", "int-rotation"])"""
),
(
"""cible("G-1. ⛔ C-3 — le module de rotation se met à NOMMER les sessions (il les toucherait : aucune notion de « session ouverte par PIN » n'existe)", ROTATION,
      r'''export const PIN_ROTATE_ACTION = "staff.pin_rotate";''', r'''export const PIN_ROTATE_ACTION = "staff.pin_rotate";
export const SESSIONS_TOUCHEES = "pro_staff_sessions";''', ["sources"], "insertion")""",
"""cible("G-1. ⛔ C-3, S-399 — le module de rotation se met à NOMMER les APPAREILS (il les toucherait ; RÉORIENTÉE au rang 71, D369 : il nomme désormais les sessions À BON DROIT, il les termine)", ROTATION,
      r'''export const PIN_ROTATE_ACTION = "staff.pin_rotate";''', r'''export const PIN_ROTATE_ACTION = "staff.pin_rotate";
export const APPAREILS_TOUCHES = "pro_staff_devices";''', ["sources"], "insertion")"""
),
(
"""    "G-1|sources": "rang 58 — le PIN et son secret : les gardes de SOURCE > ⛔ rang 59, R-2 — le module de rotation ne NOMME ni ses",""",
"""    "G-1|sources": "rang 58 — le PIN et son secret : les gardes de SOURCE > ⛔ rang 59, R-2 — le module de rotation ne NOMME aucun appareil",  # ⛔ rang 71 (D369) : la garde réorientée, son titre relevé"""
),
(
"""    "T-9|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ `--dry-run` : il COMPTE, il n'",""",
"""    "T-9|rotation": "rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal > ⛔ `--dry-run` : il COMPTE (les membres ET les sessions vivantes)",  # ⛔ rang 71 (D369) : le titre a changé avec le test"""
),
]
