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
