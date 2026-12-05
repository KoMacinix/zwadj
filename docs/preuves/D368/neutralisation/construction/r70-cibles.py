# ═══ LES CIBLES (rang 70, D368) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R70_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

SECTION = "apps/pro/src/staff/staff-members-section.tsx"
PUR = "apps/pro/src/staff/staff-members.ts"
EQUIPE = "apps/pro/src/staff/staff-team-section.tsx"
FOURNISSEUR = "apps/pro/src/staff/staff-layer-context.tsx"
ACCES = "apps/pro/src/staff/staff-access.ts"
PATRON = "apps/pro/src/lib/row-failures.tsx"

POSER_CREATION = "        closeForm();\n        setIssued({ name: split.member.accountName, secret: split.secret });\n"
ETAT_SECRET = "const [issued, setIssued] = useState<{ name: string; secret: IssuedSecret } | null>(null);"
TRI_DU_GESTE = "      if (isCapabilityRefusal(error)) setCapability(classifyStaffError(error));\n      else record(id, error);\n"
AIGUILLAGE = 'if (layer.accessRole === "MANAGER") return <TeamActive />;'
FERMETURE = "    setPasswordOpen(false);\n  }, [open]);"
ENVOI_CREATION = 'validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : role });'

# ── S — la règle du secret (R-2) : chacun de ses points.
cible("S-1. ⛔ le fournisseur LIT le temporaire au passage (il entre dans le portillon)", FOURNISSEUR,
      "      createMember: (input) => staff.createMember(input),", "      createMember: (input) => staff.createMember(input).then((r) => { void r.temporaryPassword; return r; }),", {"source": 'UN SEUL fichier de production lit `.temporaryPassword`', "source#2": 'ni le fournisseur, ni la logique pure'})
cible("S-2. ⛔ le temporaire est écrit dans l'historique", SECTION,
      POSER_CREATION, "        closeForm();\n        window.history.replaceState({ t: split.secret.password }, \"\");\n        setIssued({ name: split.member.accountName, secret: split.secret });\n", {"membres": "C-5 ⛔ R-2 : tant qu'il est affiché"})
cible("S-3. ⛔ le temporaire est écrit dans le stockage du navigateur", SECTION,
      POSER_CREATION, "        closeForm();\n        window.localStorage.setItem(\"zwadj.dernier\", split.secret.password);\n        setIssued({ name: split.member.accountName, secret: split.secret });\n", {"membres": "C-3 ⛔ après « Je l'ai noté »", "gardes": "staff/staff-members-section.tsx n'écrit dans aucun stockage"})
cible("S-4. ⛔ le temporaire est posé en attribut", SECTION,
      '<div className="staff-temporary">', '<div className="staff-temporary" data-secret={issued.secret.password}>', {"membres": "C-5 ⛔ R-2 : tant qu'il est affiché", "source": 'la section ne journalise rien'})
cible("S-5. ⛔ « Je l'ai noté » ne fait plus disparaître le temporaire", SECTION,
      "onAcknowledge={() => setIssued(null)}", "onAcknowledge={() => undefined}", {"membres": "C-3 ⛔ après « Je l'ai noté »"})
cible("S-6. ⛔ le temporaire survit au démontage et revient (gardé hors du composant)", SECTION,
      ETAT_SECRET, "const [issued, setIssuedState] = useState<any>(() => (window as any)['temporaire-' + ownId] ?? null);\n  const setIssued = (v: any) => { (window as any)['temporaire-' + ownId] = v; setIssuedState(v); };", {"membres": 'C-4 ⛔ la page quittée'})
cible("S-7. ⛔ la séparation rend le membre BRUT : le secret glissé dedans en sort", PUR,
      "  return { member, secret: { password, expiresAt } };", "  return { member: r.member as StaffMemberListItemDTO, secret: { password, expiresAt } };", {"pur": 'même si le serveur glissait le secret DANS le membre'})
cible("S-8. ⛔ un temporaire VIDE est accepté (un écran du secret vide)", PUR,
      '|| password === "" || typeof expiresAt !== "string"', '|| password === null || typeof expiresAt !== "string"', {"pur": 'un mot de passe vide : refusée'})
cible("S-9. ⛔ la réinitialisation ne montre plus son temporaire", SECTION,
      "        else setIssued({ name: split.member.accountName, secret: split.secret });", "        else void split;", {"membres": 'I-2 ⛔ confirmer'})

# ── V — sous le verrou (S-298, LA-5, LA-6).
cible("V-1. ⛔ la carte du responsable se démonte sous le verrou (le temporaire et la saisie perdus)", EQUIPE,
      AIGUILLAGE, 'if (layer.phase === "active" && layer.accessRole === "MANAGER") return <TeamActive />;', {"membres": 'V-1 ⛔ le MÊME responsable'})
cible("V-2. ⛔ la liste est lue SOUS le verrou", SECTION,
      "    if (open) void load();\n  }, [open, load]);", "    if (open || !open) void load();\n  }, [open, load]);", {"membres": 'V-1 ⛔ le MÊME responsable'})
cible("V-3. ⛔ la boîte de confirmation reste ouverte sous le verrou", SECTION,
      "    setPending(null);\n    setPasswordOpen(false);\n  }, [open]);", "    setPending((p) => p);\n    setPasswordOpen(false);\n  }, [open]);", {"membres": 'V-3 ⛔ la boîte de confirmation'})
cible("V-4. ⛔ « Changer mon mot de passe » reste ouvert sous le verrou", SECTION,
      FERMETURE, "    setPasswordOpen((p) => p);\n  }, [open]);", {"membres": 'V-4 « Changer mon mot de passe »'})

# ── L — la liste (K-19) et ce qu'une ligne offre.
cible("L-1. ⛔ un état se lit comme un autre", PUR,
      'TEMPORARY_EXPIRED: "staff.ui.members.stateTemporaryExpired",', 'TEMPORARY_EXPIRED: "staff.ui.members.stateMustChange",', {"membres": 'L-1 ⛔ les QUATRE états'})
cible("L-2. ⛔ la dernière connexion est lue à Londres", SECTION,
      "{ date: formatInstantDate(member.lastLoginAt, i18n.language) }", "{ date: formatInstantDate(member.lastLoginAt.slice(0, 10) + \"T12:00:00.000Z\", i18n.language) }", {"membres": 'L-2 ⛔ la dernière connexion'})
cible("L-3. ⛔ l'échéance du temporaire est lue à Londres", SECTION,
      "formatInstantDate(issued.secret.expiresAt, i18n.language)", "formatInstantDate(issued.secret.expiresAt.slice(0, 10) + \"T12:00:00.000Z\", i18n.language)", {"membres": 'C-2 ⛔ créer'})
cible("L-4. ⛔ MA ligne offre « Réinitialiser » et « Désactiver »", PUR,
      '  if (member.id === ownId) return "own";', '  if (member.id === ownId) return "manage";', {"membres": 'L-3 ⛔ sur MA ligne', "pur": 'MA ligne : le changement de mot de passe'})
cible("L-5. ⛔ une ligne désactivée offre encore des gestes", PUR,
      'return member.state === StaffAccountState.DISABLED ? "none" : "manage";', 'return "manage";', {"membres": 'L-3 ⛔ sur MA ligne', "pur": 'un autre membre : les gestes'})
cible("L-6. ⛔ sans identifiant de soi, les gestes sont offerts", PUR,
      'if (ownId === null) return "none";', 'if (ownId === null) return "manage";', {"pur": 'sans identifiant de soi'})
cible("L-7. ⛔ une ligne mal formée est acceptée", PUR,
      "  return lus.some((m) => m === null) ? null : (lus as StaffMemberListItemDTO[]);", "  return lus as StaffMemberListItemDTO[];", {"pur": 'une ligne nulle parmi des bonnes'})
cible("L-8. ⛔ une réponse mal formée devient une liste vide, présentée comme un fait", SECTION,
      "      if (read === null) {\n        setListProblem(OUTAGE);\n", "      if (read === null) {\n        setMembers([]);\n", {"membres": 'L-8 ⛔ une liste MAL FORMÉE'})
cible("L-9. ⛔ « Réessayer » ne s'offre qu'au refus de droits", SECTION,
      '{listProblem.kind === "rights" ? null : (', '{listProblem.kind !== "rights" ? null : (', {"membres": 'L-6 ⛔ une PANNE de lecture', "membres#2": 'L-7 ⛔ un 403 de CAPACITÉ à la lecture'})
cible("L-10. ⛔ un EMPLOYÉ voit la section du responsable", EQUIPE,
      AIGUILLAGE, "if (layer.accessRole !== null) return <TeamActive />;", {"membres": 'L-4 un EMPLOYÉ ne voit rien'})

# ── C — la création (K-20).
cible("C-1. ⛔ un rôle est présélectionné", SECTION,
      'const [role, setRole] = useState<string>("");', "const [role, setRole] = useState<string>(StaffRole.EMPLOYEE);", {"membres": "C-1 le formulaire n'apparaît"})
cible("C-2. ⛔ le rôle n'est plus requis au navigateur", SECTION,
      "onChange={() => setRole(choice)} required />", "onChange={() => setRole(choice)} />", {"membres": "C-1 le formulaire n'apparaît"})
cible("C-3. ⛔ le rôle saisi n'est pas celui envoyé", SECTION,
      ENVOI_CREATION, 'validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : StaffRole.MANAGER });', {"membres": 'C-2 ⛔ créer'})
cible("C-4. ⛔ la création n'est plus à vol unique", SECTION,
      "if (createInFlight.current) return;", "if (createInFlight.current && event === null) return;", {"membres": 'C-7 ⛔ un second envoi'})
cible("C-5. ⛔ la liste n'est pas relue après une création", SECTION,
      "      createInFlight.current = false;\n      setCreating(false);\n      void load();", "      createInFlight.current = false;\n      setCreating(false);\n      void 0;", {"membres": 'C-6 ⛔ nom déjà pris'})
cible("C-6. ⛔ un refus de capacité à la création s'écrit dans le formulaire", SECTION,
      "      if (isCapabilityRefusal(error)) setCapability(classifyStaffError(error));\n      else setFormError(say(classifyStaffError(error)));", "      setFormError(say(classifyStaffError(error)));", {"membres": 'C-9 ⛔ un 403 de capacité à la création'})

# ── G — les gestes (K-21, K-22) : la boîte, le vol, la relecture.
cible("G-1. ⛔ « Réinitialiser » part sans confirmation", SECTION,
      'onClick={() => setPending({ kind: "reset", member })}', 'onClick={() => void run({ kind: "reset", member })}', {"membres": 'I-1 ⛔ « Réinitialiser » ouvre'})
cible("G-2. ⛔ « Désactiver » part sans confirmation", SECTION,
      'onClick={() => setPending({ kind: "disable", member })}', 'onClick={() => void run({ kind: "disable", member })}', {"membres": 'D-1 ⛔ la boîte dit'})
cible("G-3. ⛔ la désactivation ne se présente plus comme une destruction", SECTION,
      'destructive={pending?.kind === "disable"}', "destructive={false}", {"membres": 'D-1 ⛔ la boîte dit'})
cible("G-4. ⛔ les gestes d'une ligne restent allumés pendant le vol", SECTION,
      "const inFlight = busy.has(member.id);", 'const inFlight = busy.has("");', {"membres": "F-6 ⛔ pendant qu'un geste"})
cible("G-5. ⛔ la liste n'est plus relue après un geste", SECTION,
      "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void load();", "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void 0;", {"membres": 'I-3 ⛔ un membre désactivé AILLEURS'})

# ── F — l'échec près de la ligne (R-4).
cible("F-1. ⛔ le geste suivant n'efface plus le message de la ligne", SECTION,
      "    forget(id);\n", "    void id;\n", {"membres": 'F-1 ⛔ il survit à la relecture'})
cible("F-2. ⛔ le message n'est plus écrit près de la ligne", SECTION,
      "{failures.has(member.id) ? <RowFailure message={say(classifyStaffError(failures.get(member.id)))} /> : null}", "{null}", {"membres": 'F-2 ⛔ un geste sur une AUTRE ligne'})
cible("F-3. ⛔ le message n'est plus annoncé (plus de role=alert)", PATRON,
      '<p className="field-error" role="alert" style={{ margin: 0 }}>', '<p className="field-error" style={{ margin: 0 }}>', {"membres": 'F-3 ⛔ 429'})
cible("F-4. ⛔ un refus de capacité part sous la ligne", SECTION,
      TRI_DU_GESTE, "      record(id, error ?? null);\n", {"membres": 'F-4 ⛔ un 403 de CAPACITÉ reste'})

# ── A — la table d'accès (R-3 : les écritures neuves ont leur ligne, à la capacité du serveur).
cible("A-1. ⛔ une écriture des membres n'a plus de ligne", ACCES,
      '"staff.disableMember": ecrit("personnel"),', '"staff.disableMembre": ecrit("personnel"),', {"acces": "TOUTE écriture d'un client"})
cible("A-2. ⛔ une ligne diverge du serveur", ACCES,
      '"staff.createMember": ecrit("personnel"),', '"staff.createMember": ecrit("salle"),', {"acces": "chaque ligne d'ACTION"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r70-gestion-membres.e2e.ts`.
cible("X-1. ⛔ (navigateur) MA ligne offre les deux gestes", PUR,
      '  if (member.id === ownId) return "own";', '  if (member.id === ownId) return "manage";', {"e2e-r70": 'E-1 — scénario e'})
cible("X-2. ⛔ (navigateur) « Je l'ai noté » ne fait plus disparaître le temporaire", SECTION,
      "onAcknowledge={() => setIssued(null)}", "onAcknowledge={() => undefined}", {"e2e-r70": 'E-1 — scénario e'})
cible("X-3. ⛔ (navigateur) la liste n'est plus relue après un geste", SECTION,
      "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void load();", "      setBusy((all) => new Set([...all].filter((other) => other !== id)));\n      void 0;", {"e2e-r70": 'E-1 — scénario e'})
cible("X-4. ⛔ (navigateur) le rôle saisi n'est pas celui envoyé : l'employé devient responsable", SECTION,
      ENVOI_CREATION, 'validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : StaffRole.MANAGER });', {"e2e-r70": 'E-1 — scénario e', "e2e-r70#2": 'E-2 — scénario d'})
cible("X-5. ⛔ (navigateur) un échec de geste n'est plus écrit près de la ligne", SECTION,
      TRI_DU_GESTE, "      setCapability(classifyStaffError(error));\n", {"e2e-r70": 'E-1 — scénario e'})
