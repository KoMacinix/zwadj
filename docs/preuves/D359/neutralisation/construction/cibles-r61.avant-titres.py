
# ═══ LES CIBLES (rang 61, D359) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R61_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── S — la LOGIQUE PURE du portillon (`staff-layer-state.ts`).
cible("S-1. ⛔ S-295 — une PANNE de K-17 est lue « couche éteinte » (la garde s'ouvre sur une panne)", ETAT,
      'return state.phase === "idle" ? state : { ...state, phase: "unknown", member: null };', 'return state.phase === "idle" ? state : { ...state, phase: "off", member: null };',
      {"etat": A_DECOUVRIR})
cible("S-2. ⛔ S-295 — la garde est ouverte pendant l'état « inconnu »", ETAT,
      'return state.phase === "off" || state.phase === "active";', 'return state.phase === "off" || state.phase === "active" || state.phase === "unknown";',
      {"etat": A_DECOUVRIR})
cible("S-3. ⛔ ME-13 — un refus de session n'est pas lu quand la couche est « éteinte » (allumée depuis un autre poste, rien ne met dehors)", ETAT,
      'state.phase === "off" || state.phase === "active" || state.phase === "must-change" ? { ...state, phase: "entry", member: null, sticky: false } : state;',
      'state.phase === "autre" || state.phase === "active" || state.phase === "must-change" ? { ...state, phase: "entry", member: null, sticky: false } : state;',
      {"etat": A_DECOUVRIR})
cible("S-4. ⛔ R-4, S-313 — un AUTRE membre qui prend la place ne fait pas avancer l'époque (l'application n'est pas remontée)", ETAT,
      "epoch: changed ? state.epoch + 1 : state.epoch,", "epoch: state.epoch,",
      {"etat": A_DECOUVRIR})
cible("S-5. ⛔ DR5 — LE MÊME membre qui revient fait avancer l'époque (sa saisie serait perdue)", ETAT,
      "epoch: changed ? state.epoch + 1 : state.epoch,", "epoch: state.epoch + 1,",
      {"etat": A_DECOUVRIR})
cible("S-6. ⛔ S-313 — « Verrouiller » ne fait pas avancer l'époque (le brouillon et la saisie survivent au geste voulu)", ETAT,
      "member: null, sticky: true, epoch: state.epoch + 1 }", "member: null, sticky: true, epoch: state.epoch }",
      {"etat": A_DECOUVRIR})
cible("S-7. ⛔ P8 — « Verrouiller » ne pose pas le verrou voulu (une lecture qui voit encore la session rend l'accès)", ETAT,
      "member: null, sticky: true, epoch: state.epoch + 1 }", "member: null, sticky: false, epoch: state.epoch + 1 }",
      {"etat": A_DECOUVRIR})
cible("S-8. ⛔ P8 — le verrou voulu est ignoré à la lecture", ETAT,
      "if (state.sticky) return {", "if (false) return {",
      {"etat": A_DECOUVRIR})
cible("S-9. ⛔ LA-19, ME-1 — un secret à l'écran n'empêche plus une lecture d'adopter le membre (la garde démonte l'écran du PIN)", ETAT,
      "if (event.hold) return {", "if (false) return {",
      {"etat": A_DECOUVRIR})
cible("S-10. ⛔ ME-4 — une lecture qui rend un AUTRE membre l'adopte sans identification", ETAT,
      "if (state.shown && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return {", "if (false && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return {",
      {"etat": A_DECOUVRIR})
cible("S-11. ⛔ R-4 — le propriétaire du brouillon ne dépend plus de l'époque", ETAT,
      '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`', '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|0`',
      {"etat": A_DECOUVRIR})
cible("S-12. ⛔ R-4 — le propriétaire du brouillon ne dépend plus du membre", ETAT,
      '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`', '`${state.ownerId ?? ""}||${state.epoch}`',
      {"etat": A_DECOUVRIR})
cible("S-13. ⛔ D345 — le propriétaire du brouillon ne dépend plus du compte", ETAT,
      '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`', '`|${state.lastMemberId ?? ""}|${state.epoch}`',
      {"etat": A_DECOUVRIR})
cible("S-14. ⛔ S-311 — avant d'avoir jamais montré l'application, une entrée en garde déjà les enfants montés", ETAT,
      'return state.shown && (state.phase === "entry" || state.phase === "must-change" || state.phase === "unknown");', 'return (state.phase === "entry" || state.phase === "must-change" || state.phase === "unknown");',
      {"etat": A_DECOUVRIR})
cible("S-15. ⛔ famille D115 — sans compte PRO, le portillon part de « chargement » (il lirait K-17 pour personne)", ETAT,
      'phase: ownerId === null ? "idle" : "loading"', 'phase: "loading"',
      {"etat": A_DECOUVRIR})
cible("S-16. ⛔ MD-ADM-10 — le même compte relu remet tout à zéro", ETAT,
      "return event.ownerId === state.ownerId ? state : initialStaffState(event.ownerId);", "return initialStaffState(event.ownerId);",
      {"etat": A_DECOUVRIR})
cible("S-17. ⛔ ME-12 — l'horloge des opérations juge toute réponse « courante » (une réponse plus ancienne l'emporte)", ETAT,
      "isCurrent: (ticket) => ticket === courant", "isCurrent: () => true",
      {"etat": A_DECOUVRIR})
cible("S-18. ⛔ S-310 — le choix « mot de passe » / « PIN » est inversé", ETAT,
      'return state.knownMembers.length === 0 ? "password" : "pin";', 'return state.knownMembers.length === 0 ? "pin" : "password";',
      {"etat": A_DECOUVRIR})
cible("S-19. ⛔ P8 — l'adoption ne lève pas le verrou voulu", ETAT,
      "shown: state.shown || phase === \"active\", sticky: false };", "shown: state.shown || phase === \"active\", sticky: state.sticky };",
      {"etat": A_DECOUVRIR})
cible("S-20. ⛔ P3 — un mot de passe à changer n'est pas reconnu (le membre entre dans l'application)", ETAT,
      'member.mustChangePassword ? "must-change" : "active"', 'member.mustChangePassword && false ? "must-change" : "active"',
      {"etat": A_DECOUVRIR})

# ── E — le CLASSEMENT des erreurs (`staff-errors.ts`).
cible("E-1. ⛔ ME-6 — la limite de débit (429) est lue comme une panne", ERREURS,
      'if (error.status === 429 || error.code === "RATE_LIMITED") return { kind: "rate-limit" };', 'if (false) return { kind: "rate-limit" };',
      {"erreurs": A_DECOUVRIR})
cible("E-2. ⛔ S-296 — le 401 de session du personnel n'est plus reconnu (il s'afficherait comme un refus)", ERREURS,
      "error.status === 401 && error.code === StaffErrorCode.STAFF_SESSION_REQUIRED", 'error.status === 401 && error.code === "AUTRE"',
      {"erreurs": A_DECOUVRIR})
cible("E-3. ⛔ ME-6 — une panne serveur (5xx) est lue comme un REFUS", ERREURS,
      "if (error.status >= 400 && error.status < 500) {", "if (error.status >= 400) {",
      {"erreurs": A_DECOUVRIR})
cible("E-4. ⛔ ME-5 — le 403 `STAFF_CAPABILITY_DENIED` n'est plus la classe « droits »", ERREURS,
      "error.status === 403 && error.code === StaffErrorCode.STAFF_CAPABILITY_DENIED", 'error.status === 403 && error.code === "AUTRE"',
      {"erreurs": A_DECOUVRIR})
cible("E-5. ⛔ MD-ADM-15 — une erreur d'API n'est plus reconnue (tout devient « panne »)", ERREURS,
      'e.name === "ApiError"', 'e.name !== "ApiError"',
      {"erreurs": A_DECOUVRIR})
cible("E-6. ⛔ D217 — un refus de code inconnu est lu comme une panne", ERREURS,
      'error.issues as StaffIssue[] };\n    return { kind: "refused", messageKey: "staff.ui.errors.refusedGeneric" };\n  }', 'error.issues as StaffIssue[] };\n    return { kind: "outage" };\n  }',
      {"erreurs": A_DECOUVRIR})
cible("E-7. ⛔ ME-6 — le message d'une panne est celui d'un refus générique", ERREURS,
      'return "staff.ui.errors.outage";', 'return "staff.ui.errors.refusedGeneric";',
      {"erreurs": A_DECOUVRIR})
cible("E-8. ⛔ ME-6 — le message de la limite de débit est celui d'une panne", ERREURS,
      'return "staff.ui.errors.rateLimited";', 'return "staff.ui.errors.outage";',
      {"erreurs": A_DECOUVRIR})
cible("E-9. ⛔ R-3 de D341 — le refus d'identifiants n'a plus son message du catalogue", ERREURS,
      "return STAFF_ERROR_MESSAGE_KEYS.STAFF_INVALID_CREDENTIALS;", 'return "staff.ui.errors.refusedGeneric";',
      {"erreurs": A_DECOUVRIR})

# ── R — l'INTERRUPTEUR UNIQUE du 401 (`staff-refusal.ts`).
cible("R-1. ⛔ S-296 — l'enveloppeur ne signale plus le refus de session", REFUS,
      "if (isStaffSessionRefusal(error)) onRefusal();", "/* signal retiré */",
      {"refus": A_DECOUVRIR})
cible("R-2. ⛔ S-296 — l'enveloppeur signale TOUT 401, y compris celui du compte commun", REFUS,
      "e.status === 401 && e.code === StaffErrorCode.STAFF_SESSION_REQUIRED", 'e.status === 401 && typeof e.code === "string"',
      {"refus": A_DECOUVRIR})
cible("R-3. ⛔ S-296 — l'enveloppeur AVALE le refus (l'appelant croit à un succès)", REFUS,
      "if (isStaffSessionRefusal(error)) onRefusal();\n        throw error;", "if (isStaffSessionRefusal(error)) { onRefusal(); return undefined as T; }\n        throw error;",
      {"refus": A_DECOUVRIR})
cible("R-4. ⛔ LA-21 — l'enveloppeur ne transmet plus les arguments tels quels (le second est perdu)", REFUS,
      "return await api.authedRequest<T>(...args);", "return await api.authedRequest<T>(args[0]);",
      {"refus": A_DECOUVRIR})

# ── D — la FABRIQUE par défaut (`staff-default-client.ts`) et son remplacement de test (`test-setup.ts`).
cible("D-1. ⛔ S-309 — la valeur de PRODUCTION n'est plus le vrai client", DEFAUT,
      "return createStaffClient(request);", "return createStaffClient((async () => ({ enabled: false, member: null, knownMembers: [] })) as never);",
      {"defaut": A_DECOUVRIR})
cible("D-2. ⛔ S-309 — `test-setup.ts` remplace un AUTRE module que la seule fabrique du personnel", SETUP,
      'vi.mock("./staff/staff-default-client", () => {', 'vi.mock("./auth/require-pro", () => ({}));\nvi.mock("./staff/staff-default-client", () => {',
      {"defaut": A_DECOUVRIR}, "insertion")

# ── P — le FOURNISSEUR de l'état (`staff-layer-context.tsx`).
cible("P-1. ⛔ S-295, D120 — une réponse de K-17 mal formée est lue « couche éteinte »", CONTEXTE,
      'if (!isSessionState(dto)) {\n        dispatch({ type: "read-failed" });', 'if (!isSessionState(dto)) {\n        dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });',
      {"contexte": A_DECOUVRIR})
cible("P-2. ⛔ S-295 — une PANNE de K-17 (la requête échoue) est lue « couche éteinte »", CONTEXTE,
      '      if (!clock.isCurrent(ticket)) return;\n      dispatch({ type: "read-failed" });\n    } finally {', '      if (!clock.isCurrent(ticket)) return;\n      dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });\n    } finally {',
      {"contexte": A_DECOUVRIR})
cible("P-3. ⛔ ME-12 — une réponse de K-17 plus ancienne est appliquée", CONTEXTE,
      "if (!clock.isCurrent(ticket)) return;\n      if (!isSessionState(dto)) {", "if (false) return;\n      if (!isSessionState(dto)) {",
      {"contexte": A_DECOUVRIR})
cible("P-4. ⛔ ME-1, LA-19 — la connexion adopte le membre AVANT l'acquittement (la garde démonte l'écran du secret)", CONTEXTE,
      "return await staff.login(input);", "{ const r = await staff.login(input); dispatch({ type: \"adopt\", member: r.member }); return r; }",
      {"contexte": A_DECOUVRIR, "garde": A_DECOUVRIR})
cible("P-5. ⛔ LA-19 — une lecture n'est plus « retenue » pendant qu'un secret est à l'écran", CONTEXTE,
      "dispatch({ type: \"read\", dto, hold: pendingRef.current });", "dispatch({ type: \"read\", dto, hold: false });",
      {"contexte": A_DECOUVRIR})
cible("P-6. ⛔ S-296 — un refus qui arrive pendant une lecture en déclenche une autre (boucle)", CONTEXTE,
      "if (readsInFlight.current === 0) void read();", "{ void read(); }",
      {"contexte": A_DECOUVRIR})
cible("P-7. ⛔ ME-13 — un refus de session ne relit pas K-17", CONTEXTE,
      "if (readsInFlight.current === 0) void read();", "/* relecture retirée */",
      {"contexte": A_DECOUVRIR})
cible("P-8. ⛔ P8 — un K-16 en échec empêche le verrou (l'erreur remonte)", CONTEXTE,
      "    } catch {\n      // Un K-16 en échec n'empêche PAS le verrou", "    } catch (e) {\n      throw e;\n      // Un K-16 en échec n'empêche PAS le verrou",
      {"contexte": A_DECOUVRIR})
cible("P-9. ⛔ ME-15 — « Quitter ce poste » ne tente plus K-16 avant la déconnexion du compte", CONTEXTE,
      "      await staff.logout();\n    } catch {\n      // ME-15", "      /* K-16 retiré */\n    } catch {\n      // ME-15",
      {"contexte": A_DECOUVRIR})
cible("P-10. ⛔ famille D115 — le portillon lit K-17 pour tout compte (un ADMIN, un CLIENT)", CONTEXTE,
      'const ownerId = user?.role === "PRO" ? user.id : null;', "const ownerId = user?.id ?? null;",
      {"contexte": A_DECOUVRIR})
cible("P-11. ⛔ ME-6 — « Verrouiller » ne met pas l'application dehors", CONTEXTE,
      'dispatch({ type: "lock" });', "/* verrou retiré */",
      {"contexte": A_DECOUVRIR})

# ── G — la GARDE (`staff-gate.tsx`).
cible("G-1. ⛔ R-1, ME-7 — couche éteinte, la garde ne rend plus les enfants tels quels (le portillon masque l'application)", GARDE,
      'if (phase === "off" || phase === "idle") return <>{children}</>;', 'if (phase === "idle") return <>{children}</>;',
      {"garde": A_DECOUVRIR})
cible("G-2. ⛔ ME-16 — pendant le chargement de K-17, les enfants sont montés", GARDE,
      "{keepMounted ? (", '{(keepMounted || phase === "loading") ? (',
      {"garde": A_DECOUVRIR})
cible("G-3. ⛔ S-295 — pendant une panne de K-17, les enfants sont montés", GARDE,
      "{keepMounted ? (", '{(keepMounted || phase === "unknown") ? (',
      {"garde": A_DECOUVRIR})
cible("G-4. ⛔ ME-3 — l'application verrouillée n'est plus masquée (`display: none` et `hidden` retirés)", GARDE,
      'style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>', 'style={{ display: "contents" }} inert={!open}>',
      {"garde": A_DECOUVRIR})
cible("G-5. ⛔ ME-3 — l'application verrouillée n'est plus INERTE (au clavier, au lecteur d'écran)", GARDE,
      'style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>', 'style={{ display: open ? "contents" : "none" }} hidden={!open}>',
      {"garde": A_DECOUVRIR})
cible("G-6. ⛔ R-4, S-313 — l'époque n'est plus la clé du conteneur (un autre membre trouve la saisie du précédent)", GARDE,
      '<div key={epoch} className="staff-app"', '<div className="staff-app"',
      {"garde": A_DECOUVRIR})
cible("G-7. ⛔ S-311 — un refus DÉMONTE l'application (sa saisie est perdue)", GARDE,
      "{keepMounted ? (", "{open ? (",
      {"garde": A_DECOUVRIR})
cible("G-8. ⛔ P3 — le changement obligatoire n'affiche plus son écran", GARDE,
      '<StaffPasswordForm mandatory />', 'null',
      {"garde": A_DECOUVRIR})
cible("G-9. ⛔ S-295 — « Réessayer » ne relit rien", GARDE,
      "onClick={retry}", "onClick={() => undefined}",
      {"garde": A_DECOUVRIR})
cible("G-10. ⛔ S-294 — le portillon n'est plus posé dans la garde du PRO", REQUIRE_PRO,
      "return <StaffGate>{children}</StaffGate>;", "return <>{children}</>;",
      {"garde": A_DECOUVRIR, "sources": A_DECOUVRIR})

# ── N — l'écran d'IDENTIFICATION (`staff-entry-screen.tsx`).
cible("N-1. ⛔ ME-10 — un second envoi part pendant le premier (deux essais consommés)", ENTREE,
      "if (inFlight.current) return;", "/* envoi unique retiré */",
      {"entree": A_DECOUVRIR})
cible("N-2. ⛔ ME-1 — le membre est adopté avant le PIN (l'application s'ouvre, le PIN n'est jamais montré)", ENTREE,
      "if (result.pin === null) layer.adopt(result.member);", "if (true) layer.adopt(result.member);",
      {"entree": A_DECOUVRIR, "garde": A_DECOUVRIR})
cible("N-3. ⛔ ME-6 — toute erreur de connexion est lue comme une panne", ENTREE,
      "setFormError(t(staffProblemMessageKey(classifyStaffError(error))));", 'setFormError(t("staff.ui.errors.outage"));',
      {"entree": A_DECOUVRIR})
cible("N-4. ⛔ S-302 — l'aide « demandez à votre responsable » n'apparaît qu'après un refus (un oracle)", ENTREE,
      '<p className="staff-help">{t("staff.ui.entry.help")}</p>', '{formError ? <p className="staff-help">{t("staff.ui.entry.help")}</p> : null}',
      {"entree": A_DECOUVRIR}, "insertion")
cible("N-5. ⛔ ME-11 — le nom de compte est un champ « e-mail »", ENTREE,
      'type="text"', 'type="email"',
      {"entree": A_DECOUVRIR})
cible("N-6. ⛔ D32 — la validation partagée n'est plus rejouée avant l'envoi (un champ vide part au serveur)", ENTREE,
      "const checked = validate(staffLoginSchema, { accountName, password });", "const checked = { errors: null as null, data: { accountName, password } };",
      {"entree": A_DECOUVRIR})
cible("N-7. ⛔ P8 — « Quitter ce poste » de l'écran d'identification ne fait rien", ENTREE,
      "onClick={() => void layer.leave()}", "onClick={() => undefined}",
      {"entree": A_DECOUVRIR})
cible("N-8. ⛔ R-3 — le PIN part dans l'adresse (`#`) — il survit à l'écran qui le montre", ENTREE,
      "else setIssued({ member: result.member, pin: result.pin });", "else { window.location.hash = result.pin; setIssued({ member: result.member, pin: result.pin }); }",
      {"entree": A_DECOUVRIR, "e2e-r61": A_DECOUVRIR})

# ── W — l'écran du SECRET (`staff-secret-screen.tsx`).
cible("W-1. ⛔ ME-8 — les chiffres du secret ne sont plus de gauche à droite en page arabe", SECRET,
      '<p className="staff-secret-value" dir="ltr">', '<p className="staff-secret-value">',
      {"secret": A_DECOUVRIR})
cible("W-2. ⛔ S-300 — un bouton « copier » apparaît à côté de « Je l'ai noté »", SECRET,
      '<button type="button" className="btn btn-accent" onClick={onAcknowledge}>', '<button type="button" onClick={() => undefined}>copier</button>\n      <button type="button" className="btn btn-accent" onClick={onAcknowledge}>',
      {"secret": A_DECOUVRIR, "sources": A_DECOUVRIR}, "insertion")
cible("W-3. ⛔ R-3 — « Je l'ai noté » ne fait rien", SECRET,
      "onClick={onAcknowledge}>", "onClick={() => undefined}>",
      {"secret": A_DECOUVRIR})
cible("W-4. ⛔ ME-1 — le secret est copié dans un attribut du document", SECRET,
      '<p className="staff-secret-value" dir="ltr">', '<p className="staff-secret-value" dir="ltr" title={secret}>',
      {"secret": A_DECOUVRIR})
cible("W-5. ⛔ ME-1 — l'écran du secret importe un crochet d'état", SECRET,
      'import { StaffShell } from "./staff-shell";', 'import { StaffShell } from "./staff-shell";\nimport { useState } from "react";\nvoid useState;',
      {"sources": A_DECOUVRIR}, "insertion")

# ── M — le CHANGEMENT de mot de passe (`staff-password-form.tsx`, `staff-password-dialog.tsx`).
cible("M-1. ⛔ P3 — la confirmation n'est plus vérifiée à l'écran", MDP,
      'if (confirmation !== next) errors.confirmation = "staff.ui.password.mismatch";', "/* confirmation retirée */",
      {"mdp": A_DECOUVRIR})
cible("M-2. ⛔ D147 — la politique du nouveau mot de passe n'est plus rejouée à l'écran", MDP,
      "const checked = validate(staffPasswordChangeSchema, { currentPassword: current, newPassword: next });", "const checked = { errors: null as null, data: { currentPassword: current, newPassword: next } };",
      {"mdp": A_DECOUVRIR})
cible("M-3. ⛔ ME-6 — tout refus du changement est lu comme une panne", MDP,
      "setFormError(t(staffProblemMessageKey(classifyStaffError(error))));", 'setFormError(t("staff.ui.errors.outage"));',
      {"mdp": A_DECOUVRIR})
cible("M-4. ⛔ ME-1 — le PIN neuf rendu par K-18 n'est jamais montré", MDP,
      "if (result.pin === null) finish(result.member);", "if (true) finish(result.member);",
      {"mdp": A_DECOUVRIR})
cible("M-5. ⛔ ME-10 — un second envoi du changement part pendant le premier", MDP,
      "if (inFlight.current) return;", "/* envoi unique retiré */",
      {"mdp": A_DECOUVRIR})
cible("M-6. ⛔ S-305 — le changement volontaire n'annonce pas son succès", MDP,
      '<p role="status">{t("staff.ui.password.done")}</p>', '<p role="status">{""}</p>',
      {"mdp": A_DECOUVRIR})
cible("M-7. ⛔ S-305 — « Annuler » ne ferme pas la boîte de dialogue", MDP,
      '<button type="button" className="btn btn-ghost" onClick={onClose}>', '<button type="button" className="btn btn-ghost" onClick={() => undefined}>',
      {"mdp": A_DECOUVRIR})
cible("M-8. ⛔ ME-17 — la boîte de dialogue n'est plus annoncée modale", DIALOGUE,
      'aria-modal="true"', 'data-modale="non"',
      {"mdp": A_DECOUVRIR})

# ── H — le MENU de compte (`pro-header.tsx`).
cible("H-1. ⛔ P8 — couche active, le menu garde « Se déconnecter » (ni « Verrouiller » ni « Quitter ce poste »)", ENTETE,
      'staff.phase === "active"', 'staff.phase === "jamais"',
      {"menu": A_DECOUVRIR})
cible("H-2. ⛔ R-1, ME-7 — couche éteinte, le menu porte les entrées du personnel", ENTETE,
      'staff.phase === "active"', "true",
      {"menu": A_DECOUVRIR})
cible("H-3. ⛔ P8 — « Verrouiller » ne verrouille pas : il quitte le poste", ENTETE,
      "onSelect: () => void staff.lock() }", "onSelect: () => void staff.leave() }",
      {"menu": A_DECOUVRIR})
cible("H-4. ⛔ ME-15 — « Quitter ce poste » ne passe plus par K-16 (déconnexion du compte seule)", ENTETE,
      "onSelect: () => void staff.leave(), destructive: true }", "onSelect: () => void logout(), destructive: true }",
      {"menu": A_DECOUVRIR, "e2e-r61": A_DECOUVRIR})
cible("H-5. ⛔ S-305 — « Changer mon mot de passe » n'ouvre rien", ENTETE,
      "onSelect: () => setPasswordOpen(true) }", "onSelect: () => undefined }",
      {"menu": A_DECOUVRIR})

# ── B — le BROUILLON (`walkin-draft-context.tsx`).
cible("B-1. ⛔ R-4 — la boîte du brouillon ne change plus avec le propriétaire (un autre membre retrouve le brouillon du précédent)", BROUILLON,
      "if (boite.proprietaire !== draftOwner) {", "if (false) {",
      {"propriete": A_DECOUVRIR, "brouillon": A_DECOUVRIR})
cible("B-2. ⛔ R-4, D345 — le propriétaire du brouillon se réduit au COMPTE (le membre et l'époque sont ignorés)", BROUILLON,
      "const { draftOwner } = useStaffLayer();", 'const { draftOwner: proprietaireComplet } = useStaffLayer();\n  const draftOwner = proprietaireComplet.split("|")[0] ?? "";',
      {"propriete": A_DECOUVRIR})
cible("B-3. ⛔ R-5 de D345 — le brouillon d'une AUTRE salle est rendu", BROUILLON,
      "if (garde.venueId !== venueId) {", "if (false) {",
      {"brouillon": A_DECOUVRIR})
cible("B-4. ⛔ D345 — « effacer » n'efface plus", BROUILLON,
      "effacer: () => {\n        courante.garde = null;", "effacer: () => {\n        /* effacer retiré */",
      {"brouillon": A_DECOUVRIR})

# ── V — la LISTE des salles derrière le portillon (`pro-venues-context.tsx`).
cible("V-1. ⛔ LA-14 — la lecture refusée n'est plus retentée à l'ouverture du portillon (la liste reste « indisponible »)", FOURNISSEUR,
      "    refusedRef.current = false;\n    silentRef.current = false;\n    idleRef.current = false;\n    setAttempt((n) => n + 1);\n  }, [gateOpen, isPro]);", "    refusedRef.current = false;\n  }, [gateOpen, isPro]);",
      {"liste": A_DECOUVRIR, "e2e-r61": A_DECOUVRIR})
cible("V-2. ⛔ ME-7 — la liste est relue à CHAQUE ouverture du portillon (couche éteinte : une lecture de trop)", FOURNISSEUR,
      "if (!opened || !isPro || !refusedRef.current) return;", "if (!opened || !isPro) return;",
      {"liste": A_DECOUVRIR})
cible("V-3. ⛔ LA-14 — le refus de session n'est plus retenu (rien à retenter)", FOURNISSEUR,
      "if (isStaffSessionRefusal(error)) refusedRef.current = true;", "/* refus non retenu */",
      {"liste": A_DECOUVRIR})

# ── A — l'OBSERVATEUR dans la session du compte (`auth-context.tsx`) et le MONTAGE (`App.tsx`).
cible("A-1. ⛔ D128 — `api.authedRequest` n'est plus enveloppé (aucun refus de session n'est observé)", AUTH,
      "const api = useMemo(() => observeStaffRefusals(rawApi, () => refusalListeners.current.forEach((listener) => listener())), [rawApi]);", "const api = rawApi;",
      {"contexte": A_DECOUVRIR, "garde": A_DECOUVRIR})
cible("A-2. ⛔ S-296 — l'enveloppeur signale à PERSONNE (aucun abonné n'est appelé)", AUTH,
      "refusalListeners.current.forEach((listener) => listener())", "undefined",
      {"contexte": A_DECOUVRIR})
cible("K-1. ⛔ S-309 — le client du personnel injecté est ignoré par le montage", APP,
      "<StaffLayerProvider client={staffClient}>", "<StaffLayerProvider>",
      {"garde": A_DECOUVRIR})
cible("K-2. ⛔ S-294 — le brouillon du parcours sur place est monté AU-DESSUS du fournisseur du personnel (il ne peut plus lire le propriétaire)", APP,
      "<StaffLayerProvider client={staffClient}>", "<WalkinDraftProvider><StaffLayerProvider client={staffClient}>",
      {"sources": A_DECOUVRIR}, "insertion")

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-6 — un texte arabe est la copie du français (non traduit)", CATALOGUE_AR,
      '"title": "حالة الموظفين غير متاحة"', '"title": "État du personnel indisponible"',
      {"catalogue": A_DECOUVRIR})
cible("C-2. ⛔ R-6 — une clé du catalogue français est renommée (la source écrit une clé qui n'existe plus)", CATALOGUE_FR,
      '"refusedGeneric": "Cette demande a été refusée."', '"refuseGenerique": "Cette demande a été refusée."',
      {"catalogue": A_DECOUVRIR})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ R-1 — le portillon est retiré de la garde du PRO : l'application est montée sous une couche allumée (dans le vrai navigateur)", REQUIRE_PRO,
      "return <StaffGate>{children}</StaffGate>;", "return <>{children}</>;",
      {"e2e-r61": A_DECOUVRIR})
cible("X-2. ⛔ ME-13 — l'enveloppeur ne signale plus le refus : la couche allumée ailleurs ne met personne dehors (dans le vrai navigateur)", AUTH,
      "refusalListeners.current.forEach((listener) => listener())", "undefined",
      {"e2e-r61": A_DECOUVRIR})
cible("X-3. ⛔ S-311 — l'application verrouillée n'est plus masquée NI inerte dans le vrai navigateur", GARDE,
      'style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>', 'style={{ display: "contents" }}>',
      {"e2e-r61": A_DECOUVRIR})
cible("X-4. ⛔ S-309 — le vrai client du personnel est remplacé par un client « couche éteinte » : K-17 n'est jamais lu (dans le vrai navigateur)", DEFAUT,
      "return createStaffClient(request);", "return createStaffClient((async () => ({ enabled: false, member: null, knownMembers: [] })) as never);",
      {"e2e-r61": A_DECOUVRIR})
