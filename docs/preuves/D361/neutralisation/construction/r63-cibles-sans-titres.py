
SECTION = "apps/pro/src/staff/staff-team-section.tsx"
CONTEXTE = "apps/pro/src/staff/staff-layer-context.tsx"
PAGE = "apps/pro/src/account/account-settings-page.tsx"
CATALOGUE_FR = "packages/i18n/messages/fr.json"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 63, D361) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R63_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── S — la SECTION « Équipe » (`staff-team-section.tsx`).
cible("S-1. ⛔ S-337 — l'avertissement « cela ne se défait pas » n'est plus dans la carte AVANT tout geste (il n'apparaît qu'avec le formulaire)", SECTION,
      '<strong>{t("staff.ui.team.warning")}</strong>', '<strong>{open ? t("staff.ui.team.warning") : ""}</strong>',
      {"equipe": A_DECOUVRIR})
cible("S-2. ⛔ S-337 — la boîte de confirmation ne redit plus l'avertissement", SECTION,
      ' ${t("staff.ui.team.warning")}`}', '` /* avertissement retiré de la boîte */}',
      {"equipe": A_DECOUVRIR})
cible("S-3. ⛔ P1 — envoyer le formulaire appelle K-14 DIRECTEMENT (aucune boîte de confirmation)", SECTION,
      "    setPending(checked.data);", "    void send(checked.data);",
      {"equipe": A_DECOUVRIR})
cible("S-4. ⛔ P1 — « Annuler » dans la boîte appelle K-14 quand même", SECTION,
      "onCancel={() => setPending(null)}", "onCancel={() => { const input = pending; setPending(null); if (input !== null) void send(input); }}",
      {"equipe": A_DECOUVRIR})
cible("S-5. ⛔ S-334 — la porte s'ouvre à un e-mail qui n'est pas DIT vérifié (`!== false` au lieu de `=== true`)", SECTION,
      "if (user?.emailVerified === true) return <TeamActivation />;", "if (user?.emailVerified !== false) return <TeamActivation />;",
      {"equipe": A_DECOUVRIR, "sources": A_DECOUVRIR})
cible("S-6. ⛔ P1 — un e-mail NON vérifié reçoit le formulaire au lieu de la carte qui renvoie vers la section e-mail", SECTION,
      "  return <TeamEmailRequired />;", "  return <TeamActivation />;",
      {"equipe": A_DECOUVRIR})
cible("S-7. ⛔ P1 — la carte « e-mail à vérifier » renvoie vers la MAUVAISE section", SECTION,
      'href={`#${ACCOUNT_EMAIL_SECTION_ID}`}', 'href={`#${ACCOUNT_TEAM_SECTION_ID}`}',
      {"equipe": A_DECOUVRIR})
cible("S-8. ⛔ ME-1, S-300 — le formulaire est ouvert d'office (des champs et des libellés de plus sur la page d'un pro qui ne s'en sert pas, S-333)", SECTION,
      "const [open, setOpen] = useState(false);", "const [open, setOpen] = useState(true);",
      {"equipe": A_DECOUVRIR})
cible("S-9. ⛔ la confirmation du mot de passe n'est plus vérifiée à l'écran", SECTION,
      'if (confirmation !== password) errors.confirmation = "staff.ui.password.mismatch";', "/* confirmation non vérifiée */",
      {"equipe": A_DECOUVRIR})
cible("S-10. ⛔ D147 — les règles du CONTRAT (`staffActivateSchema`) ne sont plus appliquées à l'écran", SECTION,
      "const checked = validate(staffActivateSchema, { accountName, password });", "const checked = { errors: undefined as FieldErrors | undefined, data: { accountName, password } };",
      {"equipe": A_DECOUVRIR})
cible("S-11. ⛔ ME-10 — l'envoi n'est plus à vol unique (un second envoi pendant que K-14 est en vol en fait un second)", SECTION,
      "if (inFlight.current) return;", "/* garde retirée */",
      {"equipe": A_DECOUVRIR})
cible("S-12. ⛔ P-PIN — « Je l'ai noté » n'adopte plus le Manager (la couche reste « éteinte » à l'écran)", SECTION,
      "            setIssued(null);\n            layer.adopt(member);", "            setIssued(null);\n            void member;",
      {"equipe": A_DECOUVRIR})
cible("S-13. ⛔ S-335 — quitter la section pendant que le PIN est affiché n'adopte plus le Manager", SECTION,
      "      adoptRef.current(member);", "      void member;",
      {"equipe": A_DECOUVRIR})
cible("S-14. ⛔ ME-6 — un refus métier et une limite de débit se lisent comme une PANNE", SECTION,
      "setFormError(t(staffProblemMessageKey(classifyStaffError(error))));", 'setFormError(t("staff.ui.errors.outage"));',
      {"equipe": A_DECOUVRIR})
cible("S-15. ⛔ P1 — un EMPLOYÉ voit la carte « équipe activée » (« ensuite, le Manager seulement »)", SECTION,
      'if (layer.phase === "active" && layer.member?.role === "MANAGER") return', 'if (layer.phase === "active" && layer.member !== null) return',
      {"equipe": A_DECOUVRIR})
cible("S-16. ⛔ P1 — la porte est offerte dans une autre phase qu'« éteinte » (un employé identifié la voit)", SECTION,
      'if (layer.phase !== "off") return null;', 'if (layer.phase === "loading") return null;',
      {"equipe": A_DECOUVRIR})
cible("S-17. ⛔ ME-1 — la section confie le PIN au fournisseur (`adopt` reçoit le secret avec le membre)", SECTION,
      "      setIssued({ member: result.member, pin: result.pin });", "      setIssued({ member: result.member, pin: result.pin });\n      layer.adopt({ ...result.member, pin: result.pin } as typeof result.member);",
      {"equipe": A_DECOUVRIR}, "insertion")

# ── P — la PAGE Compte (`account-settings-page.tsx`).
cible("P-1. ⛔ P1 — la section e-mail perd son ancre : la carte renvoie vers RIEN", PAGE,
      ' id={ACCOUNT_EMAIL_SECTION_ID}>', ' data-ancre-retiree>',
      {"equipe": A_DECOUVRIR})

# ── F — le FOURNISSEUR (`staff-layer-context.tsx`).
cible("F-1. ⛔ ME-1 — le fournisseur ADOPTE le Manager dès la réponse de K-14 (avant que le PIN soit acquitté)", CONTEXTE,
      "        return await staff.activate(input);", "        const reponse = await staff.activate(input);\n        adopt(reponse.member);\n        return reponse;",
      {"contexte": A_DECOUVRIR, "sources": A_DECOUVRIR})
cible("F-2. ⛔ ME-1 — le fournisseur LIT le PIN de la réponse de K-14", CONTEXTE,
      "        return await staff.activate(input);", "        const reponse = await staff.activate(input);\n        void reponse.pin;\n        return reponse;",
      {"sources": A_DECOUVRIR})
cible("F-3. ⛔ un 409 « déjà activée » ne relit plus K-17 (l'onglet ne voit pas que la couche est allumée ailleurs)", CONTEXTE,
      "        if ((error as { code?: unknown } | null)?.code === StaffErrorCode.STAFF_ALREADY_ACTIVATED) void read();", "        /* relecture retirée */",
      {"contexte": A_DECOUVRIR, "equipe": A_DECOUVRIR})
cible("F-4. ⛔ TOUT refus de K-14 relit K-17 (une relecture sans objet sur un 403, un 400, une panne)", CONTEXTE,
      "        if ((error as { code?: unknown } | null)?.code === StaffErrorCode.STAFF_ALREADY_ACTIVATED) void read();", "        void read();",
      {"contexte": A_DECOUVRIR, "equipe": A_DECOUVRIR})
cible("F-5. ⛔ LA-19 — pendant que le PIN de l'activation est à l'écran, une lecture de K-17 rouvre la garde (la retenue n'est plus posée)", CONTEXTE,
      "      pendingRef.current = true;\n      try {\n        return await staff.activate(input);", "      pendingRef.current = before;\n      try {\n        return await staff.activate(input);",
      {"contexte": A_DECOUVRIR})

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-5 — une clé de l'activation manque en ARABE (la porte de parité)", CATALOGUE_AR,
      '"confirmCta": "تأكيد",', '"confirmCtaRetiree": "تأكيد",',
      {"catalogue": A_DECOUVRIR})
cible("C-2. ⛔ R-5 — un texte de l'activation est recopié en français dans le catalogue arabe", CATALOGUE_AR,
      '"submit": "متابعة",', '"submit": "Continuer",',
      {"catalogue": A_DECOUVRIR})
cible("C-3. ⛔ R-5 — un paramètre de l'arabe ne correspond plus au français", CATALOGUE_AR,
      '"confirmBody": "سيُنشأ الملف «{name}» بصفته المسؤول.",', '"confirmBody": "سيُنشأ الملف «{nom}» بصفته المسؤول.",',
      {"catalogue": A_DECOUVRIR})
cible("C-4. ⛔ LC-16, ME-11 — le libellé du mot de passe du responsable devient celui du changement de mot de passe (deux champs du même nom sur la page)", CATALOGUE_FR,
      '"password": "Mot de passe du responsable",', '"password": "Nouveau mot de passe",',
      {"equipe": A_DECOUVRIR})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ P1 — dans le navigateur, la section « Équipe » n'est pas montée sur la page Compte", PAGE,
      "        <StaffTeamSection />", "        {null /* section retirée */}",
      {"e2e-r63": "E-1 — le chemin réel", "e2e-r63#2": "E-2 — un pro dont l'e-mail n'est PAS vérifié"})
cible("X-2. ⛔ P1 — dans le navigateur, envoyer le formulaire appelle K-14 sans confirmation", SECTION,
      "    setPending(checked.data);", "    void send(checked.data);",
      {"e2e-r63": "E-1 — le chemin réel"})
cible("X-3. ⛔ P-PIN — dans le navigateur, « Je l'ai noté » n'ouvre pas l'application comme le Manager", SECTION,
      "            setIssued(null);\n            layer.adopt(member);", "            setIssued(null);\n            void member;",
      {"e2e-r63": "E-1 — le chemin réel"})
cible("X-4. ⛔ P1 — dans le navigateur, un e-mail NON vérifié reçoit le formulaire", SECTION,
      "  return <TeamEmailRequired />;", "  return <TeamActivation />;",
      {"e2e-r63": "E-2 — un pro dont l'e-mail n'est PAS vérifié"})
