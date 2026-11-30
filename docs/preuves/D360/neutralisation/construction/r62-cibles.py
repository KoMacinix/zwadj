# ═══ LES CIBLES (rang 62, D360) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R62_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── I — la RÈGLE DE SAISIE du PIN (`staff-pin-input.ts`).
cible("I-1. ⛔ S-301 — les chiffres ARABO-INDIENS ne sont plus convertis (un PIN juste est refusé sans raison visible)", PIN_REGLE,
      "if (code >= ARABO_INDIEN && code <= ARABO_INDIEN + 9) return String(code - ARABO_INDIEN);", "if (false) return String(code - ARABO_INDIEN);",
      {"regle": "⛔ les chiffres ARABO-INDIENS sont convertis vers l'ASCII (sans quoi un PIN juste"})
cible("I-2. ⛔ S-301 — les chiffres arabo-indiens ÉTENDUS ne sont plus convertis", PIN_REGLE,
      "if (code >= ARABO_INDIEN_ETENDU && code <= ARABO_INDIEN_ETENDU + 9) return String(code - ARABO_INDIEN_ETENDU);", "if (false) return String(code - ARABO_INDIEN_ETENDU);",
      {"regle": "les chiffres arabo-indiens ÉTENDUS (clavier persan, ourdou) sont convertis de mê"})
cible("I-3. ⛔ S-301 — ce qui n'est pas un chiffre est GARDÉ (espaces, lettres, signes)", PIN_REGLE,
      "if (chiffre !== null) sortie += chiffre;", "sortie += chiffre ?? caractere;",
      {"regle": "tout ce qui n'est pas un chiffre est écarté (espaces, tirets, lettres, signes, r"})
cible("I-4. ⛔ S-301 — la saisie n'est plus coupée à la longueur du PIN", PIN_REGLE,
      "return sortie.slice(0, PIN_LENGTH);", "return sortie;",
      {"regle": "⛔ la longueur est celle de `STAFF_LIMITS.PIN_LENGTH` : un collage plus long est "})
cible("I-5. ⛔ S-301 — la saisie est coupée UN chiffre trop tôt", PIN_REGLE,
      "return sortie.slice(0, PIN_LENGTH);", "return sortie.slice(0, PIN_LENGTH - 1);",
      {"regle": "des chiffres ASCII sont gardés tels quels, jusqu'à la longueur du PIN"})
cible("I-6. ⛔ S-301 — une saisie « complète » n'est plus jugée sur ses chiffres ASCII", PIN_REGLE,
      "return saisie.length === PIN_LENGTH && applyPinInput(saisie) === saisie;", "return saisie.length === PIN_LENGTH;",
      {"regle": "faux pour une chaîne de la bonne longueur qui n'est pas faite de chiffres ASCII "})
cible("I-7. ⛔ D325 — la longueur du PIN est écrite en dur (un 4), plus lue de `@zwadj/types`", PIN_REGLE,
      "return sortie.slice(0, PIN_LENGTH);", "return sortie.slice(0, 4);",
      {"sources": "la longueur du PIN vient de `@zwadj/types` : aucun 4 écrit dans la règle de sais"})

# ── N — l'écran du PIN (`staff-pin-screen.tsx`).
cible("N-1. ⛔ ME-9 — le champ du PIN montre les chiffres (`type=\"text\"` au lieu de `password`)", PIN_ECRAN,
      'type="password"', 'type="text"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-2. ⛔ ME-9 — le champ du PIN n'est plus numérique", PIN_ECRAN,
      'inputMode="numeric"', 'inputMode="text"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-3. ⛔ ME-9 — le champ du PIN autorise la saisie semi-automatique du navigateur", PIN_ECRAN,
      '              autoComplete="off"', '              autoComplete="on"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-4. ⛔ ME-9 — le champ du PIN porte le nom du champ « mot de passe »", PIN_ECRAN,
      'name="staff-pin"', 'name="password"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-5. ⛔ ME-8 — le champ du PIN n'est plus de gauche à droite (les chiffres s'inversent en page arabe)", PIN_ECRAN,
      'dir="ltr"', 'dir="rtl"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-6. ⛔ D325 — le champ du PIN reçoit un `maxLength` (un collage long est rogné AVANT la règle de saisie)", PIN_ECRAN,
      'name="staff-pin"', 'name="staff-pin" maxLength={4}',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "⛔ aucun `maxLength` : un collage long ne doit pas être rogné par le navigateur A"}, "insertion")
cible("N-7. ⛔ ME-10 — l'envoi n'est plus à vol unique (deux déclenchements = deux essais consommés)", PIN_ECRAN,
      "if (inFlight.current) return;", "/* garde retirée */",
      {"pin": "⛔ ME-10 : deux déclenchements dans le même tour, la réponse retenue : UN seul ap", "sources": "⛔ l'envoi est à VOL UNIQUE : un drapeau de référence lu avant tout appel"})
cible("N-8. ⛔ R-4, LB-19 — la saisie n'est plus vidée AVANT l'attente (le PIN tapé reste lisible dans le document)", PIN_ECRAN,
      '    setDigits("");\n    try {', "    /* saisie gardée pendant l'attente */\n    try {",
      {"pin": "⛔ PENDANT l'envoi (réponse retenue) : le champ est vide et le PIN n'est pas dans", "sources": "⛔ l'écran VIDE sa saisie AVANT d'attendre la réponse (le champ contrôlé de React"})
cible("N-9. ⛔ S-301 — l'envoi part à CHAQUE frappe (jamais attendre la dernière)", PIN_ECRAN,
      "if (chosen !== null && isPinComplete(next)) void send(chosen, next);", "if (chosen !== null && next.length > 0) void send(chosen, next);",
      {"pin": "avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et "})
cible("N-10. ⛔ S-301 — la règle de saisie est ignorée (le champ envoie ce qu'on a tapé, chiffres arabo-indiens compris)", PIN_ECRAN,
      "const next = applyPinInput(event.target.value);", "const next = event.target.value;",
      {"pin": "⛔ des chiffres ARABO-INDIENS sont convertis AVANT l'envoi : K-23 reçoit « 2468 »"})
cible("N-11. ⛔ ME-6 — un PIN refusé, une limite de débit et une panne se lisent comme la même panne", PIN_ECRAN,
      'return problem.kind === "credentials" ? "staff.ui.pin.refused" : staffProblemMessageKey(problem);', 'return staffProblemMessageKey({ kind: "outage" });',
      {"pin": "⛔ trois PIN faux, puis le BON : refusé du MÊME message, à l'oct"})
cible("N-12. ⛔ S-302 — le PIN refusé prend le message GÉNÉRIQUE d'un refus (ni le sien, ni l'aide)", PIN_ECRAN,
      '"staff.ui.pin.refused" : staffProblemMessageKey(problem);', '"staff.ui.errors.refusedGeneric" : staffProblemMessageKey(problem);',
      {"pin": "⛔ trois PIN faux, puis le BON : refusé du MÊME message, à l'oct"})
cible("N-13. ⛔ S-302 — l'aide « trois essais » n'apparaît qu'APRÈS un refus (elle devient un oracle)", PIN_ECRAN,
      '{t("staff.ui.pin.help")}', '{error === null ? "" : t("staff.ui.pin.help")}',
      {"pin": "⛔ l'aide « trois essais au plus » est là AVANT toute saisie, ap"})
cible("N-14. ⛔ P5 — « Me connecter avec mon mot de passe » ne mène plus nulle part (le déblocage est impossible)", PIN_ECRAN,
      'className="link-accent" onClick={onUsePassword}>', 'className="link-accent" onClick={() => undefined}>',
      {"pin": "« Me connecter avec mon mot de passe » est TOUJOURS visible (la"})
cible("N-15. ⛔ DR5 — plusieurs membres reconnus : le premier est choisi d'office (la liste n'est plus offerte)", PIN_ECRAN,
      "(known.length === 1 ? (known[0] ?? null) : null)", "(known[0] ?? null /* le premier, d'office */)",
      {"pin": "un poste reconnu n'offre ni le formulaire du mot de passe ni un membre inconnu d"})
cible("N-16. ⛔ ME-17 — l'écran de verrouillage n'est plus une boîte de dialogue", PIN_ECRAN,
      '<div role="dialog" aria-modal="true" aria-labelledby={titleId}>', '<div aria-modal="true" aria-labelledby={titleId}>',
      {"verrou": "le conteneur est masqué (`display: none` ET `h"})
cible("N-17. ⛔ ME-17 — l'écran de verrouillage n'est plus modal", PIN_ECRAN,
      '<div role="dialog" aria-modal="true"', '<div role="dialog" aria-modal="false"',
      {"verrou": "l'écran de verrouillage est une BOÎTE MODALE n"})
cible("N-18. ⛔ P6 — l'écran de verrouillage ne dit plus QUI était connecté", PIN_ECRAN,
      "{locked && layer.lastMember !== null ?", "{false && layer.lastMember !== null ?",
      {"verrou": "l'écran de verrouillage est une BOÎTE MODALE n"})
cible("N-19. ⛔ S-326 — le membre qui était connecté n'est plus choisi d'office au verrou", PIN_ECRAN,
      "(locked && layer.lastMember !== null ? layer.lastMember.id : null)", "(null as string | null)",
      {"verrou": "le focus entre dans le champ du PIN : le membr"})
cible("N-20. ⛔ ME-17 — le focus n'entre plus dans le champ du PIN", PIN_ECRAN,
      "if (chosenNow !== null) inputRef.current?.focus();", "if (chosenNow !== null) undefined;",
      {"pin": "le focus entre DANS le champ (ME-17), et le membre choisi est nommé", "verrou": "le focus entre dans le champ du PIN : le membr"})
cible("N-21. ⛔ ME-10 — l'écran ne dit plus qu'il vérifie pendant l'envoi", PIN_ECRAN,
      "{submitting ? (", "{false ? (",
      {"pin": "pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau "})
cible("N-22. ⛔ ME-10 — le champ reste saisissable pendant l'envoi", PIN_ECRAN,
      "disabled={submitting}", "disabled={false}",
      {"pin": "pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau "})
cible("N-23. ⛔ DR5 — « Choisir un autre membre » est offert à un membre seul", PIN_ECRAN,
      "{chosen !== null && known.length > 1 ? (", "{chosen !== null ? (",
      {"pin": "un seul membre reconnu : il est choisi d'office, le champ est là, « Choisir un a"})
cible("N-24. ⛔ ME-6 — l'erreur de l'écran du PIN n'est plus affichée", PIN_ECRAN,
      "<FormError message={error} />", "{null}",
      {"pin": "pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau "})
cible("N-25. ⛔ K-23 — l'écran envoie un autre PIN que celui qui a été tapé", PIN_ECRAN,
      "await layer.pinLogin({ memberId: member.id, pin });", 'await layer.pinLogin({ memberId: member.id, pin: "0000" });',
      {"pin": "avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et "})
cible("N-26. ⛔ R-4 — le PIN tapé est écrit dans un stockage du navigateur", PIN_ECRAN,
      "    inFlight.current = true;", '    inFlight.current = true;\n    window.sessionStorage.setItem("staff-pin", pin);',
      {"sources": "staff/staff-pin-screen.tsx n'écrit dans aucun stockage, aucune adresse, aucun hi"}, "insertion")
cible("N-27. ⛔ R-4 — l'écran lit un PIN dans la réponse de K-23 (qui n'en rend jamais)", PIN_ECRAN,
      "await layer.pinLogin({ memberId: member.id, pin });", "void ((await layer.pinLogin({ memberId: member.id, pin })) as { pin?: string }).pin;",
      {"sources": "l'écran du PIN ne lit pas `.pin` d'une réponse : K-23 n'en rend jamais"})

# ── W — l'AIGUILLAGE (`staff-entry-screen.tsx`).
cible("W-1. ⛔ P4 — un poste reconnu voit TOUJOURS le formulaire du mot de passe (le choix du membre n'est jamais offert)", ENTREE,
      '(() => (layer.entryKind === "pin" ? "pin" : "password"))', '(() => "password" as "pin" | "password")',
      {"entree": "⛔ rang 62 (D360, L36-4b) — un poste RECONNU (des membres déjà vus) voit le CHOIX", "pin": "un poste reconnu n'offre ni le formulaire du mot de passe ni un membre inconnu d"})
cible("W-2. ⛔ P5 — le formulaire du mot de passe n'offre plus le retour au choix du membre", ENTREE,
      'onBackToPin={layer.entryKind === "pin" ? () => setMode("pin") : undefined}', "onBackToPin={undefined}",
      {"pin": "« Me connecter avec mon mot de passe » est TOUJOURS visible"})

# ── F — le FOURNISSEUR (`staff-layer-context.tsx`).
cible("F-1. ⛔ K-23 — la connexion par PIN n'adopte pas le membre (la garde reste fermée sur un PIN juste)", CONTEXTE,
      "      adopt(member);\n      return member;", "      void member; /* adoption retirée */\n      return member;",
      {"contexte": "un PIN juste : K-23 reçoit le membre et le PIN, le", "pin": "avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et "})
cible("F-2. ⛔ D120 — une réponse de K-23 sans membre ouvre quand même", CONTEXTE,
      'if (!isMember(member)) throw new Error("Réponse inattendue de la connexion par PIN.");', "/* contrôle retiré */",
      {"pin": "une réponse de K-23 mal formée est une"})
cible("F-3. ⛔ R-1, S-323 — K-17 est interrogé aussi COUCHE ÉTEINTE (une minuterie pour tout pro)", CONTEXTE,
      "const polling = shouldPollStaff(state);", 'const polling = state.phase !== "idle";',
      {"verrou": "⛔ R-1, S-323 : COUCHE ÉTEINTE — a"})
cible("F-4. ⛔ S-297 — la période de l'interrogation double", CONTEXTE,
      "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);", "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS * 2);",
      {"verrou": "⛔ rien avant 30 secondes, une lecture à 30 secondes, une de plus à 60"})
cible("F-5. ⛔ S-297 — un onglet MASQUÉ est interrogé", CONTEXTE,
      'if (document.visibilityState === "hidden") return;', "/* visibilité ignorée */",
      {"verrou": "onglet MASQUÉ : aucune lecture ;"})
cible("F-6. ⛔ ME-4 — le retour de focus de la fenêtre n'interroge plus K-17", CONTEXTE,
      'window.addEventListener("focus", lire);', "/* écouteur de focus retiré */",
      {"verrou": "le conteneur est masqué (`display: none` ET `h"})
cible("F-7. ⛔ S-297 — le retour de visibilité de l'onglet n'interroge plus K-17", CONTEXTE,
      'document.addEventListener("visibilitychange", lire);', "/* écouteur de visibilité retiré */",
      {"verrou": "onglet MASQUÉ : aucune lecture ;"})
cible("F-8. ⛔ S-322 — une lecture silencieuse qui lève met la personne dehors (« indisponible »)", CONTEXTE,
      '      if (!quiet) dispatch({ type: "read-failed" });\n    } finally {', '      dispatch({ type: "read-failed" });\n    } finally {',
      {"verrou": "⛔ S-322 : une lecture SILENCIEUSE qui échoue (réseau, réponse mal formée) ne met"})
cible("F-9. ⛔ S-322 — une réponse mal formée à une lecture silencieuse met la personne dehors", CONTEXTE,
      '        if (!quiet) dispatch({ type: "read-failed" });\n        return;', '        dispatch({ type: "read-failed" });\n        return;',
      {"verrou": "⛔ S-322 : une lecture SILENCIEUSE"})
cible("F-10. ⛔ ME-12 — une lecture silencieuse plus ANCIENNE que la dernière opération est appliquée", CONTEXTE,
      "if (!clock.isCurrent(ticket)) return;\n      if (!isSessionState(dto)) {", "if (false) return;\n      if (!isSessionState(dto)) {",
      {"verrou": "⛔ ME-12 : une lecture silencieuse"})
cible("F-11. ⛔ LB-15 — le retour de visibilité et le retour de focus font DEUX requêtes", CONTEXTE,
      "if (readsInFlight.current > 0) return;", "/* garde retirée */",
      {"verrou": "⛔ le retour de visibilité ET le r"})
cible("F-12. ⛔ P6 — le membre qui était connecté n'est plus nommé", CONTEXTE,
      "lastMember: state.knownMembers.find((m) => m.id === state.lastMemberId) ?? null,", "lastMember: null,",
      {"contexte": "`locked` et `lastMember` : verrouillé APRÈS avoir", "verrou": "l'écran de verrouillage est une BOÎTE MODALE n"})
cible("F-13. ⛔ P6 — l'écran n'est jamais « verrouillé »", CONTEXTE,
      "locked: isLockedState(state),", "locked: false,",
      {"contexte": "`locked` et `lastMember` : verrouillé APRÈS avoir", "verrou": "le conteneur est masqué (`display: none` ET `h"})
cible("F-14. ⛔ S-297 — la période est écrite en dur dans le fournisseur (plus lue de LA constante)", CONTEXTE,
      "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);", "const timer = setInterval(lire, 30000);",
      {"sources": "le fournisseur arme UN `setI"})

# ── T — la LOGIQUE PURE du lot b (`staff-layer-state.ts`).
cible("T-1. ⛔ ME-4 — une lecture qui rend un AUTRE membre n'efface plus le brouillon du premier (l'époque n'avance pas)", ETAT,
      "knownMembers: dto.knownMembers, sticky: true, epoch: state.epoch + 1 };", "knownMembers: dto.knownMembers, sticky: true };",
      {"etat": "l'époque AVANCE, donc le propri", "verrou": "le serveur a maintenant la session de B : le retour de focus couvre l'onglet, il"})
cible("T-2. ⛔ LB-15 — une lecture qui n'apporte rien rend un état NEUF (la coquille se re-rend toutes les 30 s)", ETAT,
      'return event.type === "read" && sameState(state, next) ? state : next;', "return next;",
      {"etat": "même membre, mêmes membres reconnu"})
cible("T-3. ⛔ LB-15 — deux états qui diffèrent par le MEMBRE sont jugés identiques", ETAT,
      "sameMember(a.member, b.member) &&", "true &&",
      {"etat": "le rôle ou le nom du membre change"})
cible("T-4. ⛔ LB-15 — deux états qui diffèrent par les membres RECONNUS sont jugés identiques", ETAT,
      "sameKnownMembers(a.knownMembers, b.knownMembers) &&", "true &&",
      {"etat": "« retenir » : le membre rendu par K-17 ne rouvre pas la gar"})
cible("T-5. ⛔ S-323 — l'interrogation tourne aussi à l'entrée (un écran verrouillé interroge)", ETAT,
      'return state.phase === "active" || state.phase === "must-change";', 'return state.phase === "active" || state.phase === "must-change" || state.phase === "entry";',
      {"etat": "⛔ seuls les états où UN MEMBRE est identifié interrogent : actif et changement o", "verrou": "une minuterie par membre identifi"})
cible("T-6. ⛔ S-323 — l'interrogation ne tourne pas pendant le changement obligatoire", ETAT,
      'return state.phase === "active" || state.phase === "must-change";', 'return state.phase === "active";',
      {"etat": "⛔ seuls les états où UN MEMBRE est identifié interrogent : actif et changement o", "verrou": "⛔ ME-12 : une lecture silencieuse"})
cible("T-7. ⛔ P6 — une entrée à froid est jugée « verrouillée »", ETAT,
      'return state.phase === "entry" && state.shown;', 'return state.phase === "entry";',
      {"etat": "« verrouillé » = l'application a été montrée, et l'on est à l'entrée ; une entré", "contexte": "`locked` et `lastMember` : verrouillé APRÈS avoir"})
cible("T-8. ⛔ S-297 — la période de l'interrogation n'est plus de 30 secondes", ETAT,
      "export const STAFF_POLL_INTERVAL_MS = 30_000;", "export const STAFF_POLL_INTERVAL_MS = 60_000;",
      {"etat": "la période est de 30 secondes (cadrage D358, S-297) — UNE constante, que la gard", "verrou": "⛔ rien avant 30 secondes, une lec"})

# ── Y — la GARDE (`staff-gate.tsx`) : le focus rendu.
cible("Y-1. ⛔ ME-17 — le focus ne revient plus à l'élément d'où l'on venait quand l'application se rouvre", GARDE,
      "if (element !== null && element.isConnected) element.focus();", "if (element !== null && element.isConnected) undefined;",
      {"verrou": "le même membre : sa saisie est là, son brouillon aussi, et le focus rev"})
cible("Y-2. ⛔ ME-17 — la garde ne retient plus le dernier élément qui a pris le focus", GARDE,
      'document.addEventListener("focusin", retient);', "/* écouteur retiré */",
      {"verrou": "le même membre : sa saisie est là, son brouillon aussi, et le focus rev"})

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-5 — un texte arabe du PIN est la copie du français (non traduit)", CATALOGUE_AR,
      '"usePassword": "الدخول بكلمة المرور",\n        "checking": "جارٍ التحقق…"', '"usePassword": "الدخول بكلمة المرور",\n        "checking": "Vérification…"',
      {"catalogue": "aucun texte vide ; aucun texte arabe identique au français (une copie non tradui"})
cible("C-2. ⛔ R-5 — une clé du PIN est renommée dans le catalogue français (la source écrit une clé qui n'existe plus)", CATALOGUE_FR,
      '"usePassword": "Me connecter avec mon mot de passe"', '"utiliseMotDePasse": "Me connecter avec mon mot de passe"',
      {"catalogue": "chaque clé écrite dans une source existe en FRANÇAIS et en ARABE"})
cible("C-3. ⛔ S-302 — l'aide du PIN annonce un nombre d'essais restants", CATALOGUE_FR,
      '"help": "Trois essais au plus : au-delà, ce PIN est verrouillé. Connectez-vous alors avec votre mot de passe."', '"help": "Il vous reste trois essais : au-delà, ce PIN est verrouillé. Connectez-vous alors avec votre mot de passe."',
      {"catalogue": "aucun texte du portillon ne dit la longueur du PIN ni un nombre d'essais restant"})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ ME-9 — dans le navigateur, le champ du PIN montre les chiffres", PIN_ECRAN,
      'type="password"', 'type="text"',
      {"e2e-r62": "E-1 — le choix du membre, le PIN, trois PIN faux"})
cible("X-2. ⛔ S-297 — dans le navigateur, la période de l'interrogation passe à une heure : l'écran ne se couvre plus tout seul", CONTEXTE,
      "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);", "const timer = setInterval(lire, 3_600_000);",
      {"e2e-r62": "E-2 — dix minutes d'inactivité JOUÉES"})
cible("X-3. ⛔ P4 — dans le navigateur, un poste reconnu voit TOUJOURS le formulaire du mot de passe", ENTREE,
      '(() => (layer.entryKind === "pin" ? "pin" : "password"))', '(() => "password" as "pin" | "password")',
      {"e2e-r62": "E-1 — le choix du membre, le PIN, trois PIN faux"})
cible("X-4. ⛔ K-23 — dans le navigateur, un PIN juste n'ouvre pas l'application", CONTEXTE,
      "      adopt(member);\n      return member;", "      void member; /* adoption retirée */\n      return member;",
      {"e2e-r62": "E-1 — le choix du membre, le PIN, trois PIN faux"})
cible("X-5. ⛔ ME-4 — dans le navigateur, le brouillon du premier onglet survit à un autre membre vu ailleurs", ETAT,
      "knownMembers: dto.knownMembers, sticky: true, epoch: state.epoch + 1 };", "knownMembers: dto.knownMembers, sticky: true };",
      {"e2e-r62": "E-4 — ME-4, deux onglets sur un même navigateur"})
cible("X-6. ⛔ R-1 — dans le navigateur, K-17 est interrogé couche ÉTEINTE", CONTEXTE,
      "const polling = shouldPollStaff(state);", 'const polling = state.phase !== "idle";',
      {"e2e-r62": "E-5 — R-1 : couche ÉTEINTE"})
