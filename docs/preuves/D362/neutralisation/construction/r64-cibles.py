TABLE = "apps/pro/src/staff/staff-access.ts"
VUE = "apps/pro/src/staff/staff-access-view.tsx"
ETAT = "apps/pro/src/staff/staff-layer-state.ts"
CONTEXTE = "apps/pro/src/staff/staff-layer-context.tsx"
ERREURS = "apps/pro/src/staff/staff-errors.ts"
APP = "apps/pro/src/App.tsx"
NAVIGATION = "apps/pro/src/shell/pro-nav.tsx"
ENTETE = "apps/pro/src/shell/pro-header.tsx"
PORTEE = "apps/pro/src/shell/venue-scope.tsx"
SALLES = "apps/pro/src/shell/pro-venues-context.tsx"
PANNEAU = "apps/pro/src/dashboard/dashboard-aside.tsx"
PARCOURS = "apps/pro/src/dashboard/walkin-journey.tsx"
LISTE = "apps/pro/src/venues/venue-list-page.tsx"
ASSISTANT = "apps/pro/src/venues/edit-venue-page.tsx"
CRENEAUX = "apps/pro/src/venues/slots-section.tsx"
DEMANDES = "apps/pro/src/venues/booking-requests-section.tsx"
VISITES = "apps/pro/src/venues/visits-section.tsx"
PHOTOS = "apps/pro/src/venues/photos-section.tsx"
CALENDRIER = "apps/pro/src/venues/venue-calendar.tsx"
PUBLICATION = "apps/pro/src/venues/publication-review.tsx"
COMPTE = "apps/pro/src/account/account-settings-page.tsx"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 64, D362) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R64_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── T — la TABLE des accès (`staff-access.ts`).
cible("T-1. ⛔ Q2 (a) — « Ma salle » se lit au lieu de s'écrire (l'employé la voit)", TABLE,
      '"nav.venues": { capability: "salle", mode: "write"', '"nav.venues": { capability: "salle", mode: "read"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("T-2. ⛔ R-2 — le tableau de bord change de capacité (devis → salle)", TABLE,
      '"nav.dashboard": { capability: "devis"', '"nav.dashboard": { capability: "salle"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "garde": "chaque ligne d'ENTRÉE nomme la route qui la justifie, et sa capacité est CELLE de la ligne"})
cible("T-3. ⛔ Q2 (a) — « Paramètres » passe à une capacité que l'employé a (compte → agenda)", TABLE,
      '"menu.settings": { capability: "compte"', '"menu.settings": { capability: "agenda"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("T-4. ⛔ Q2 (a) — « Ajouter une salle » se lit au lieu de s'écrire", TABLE,
      '"menu.addVenue": { capability: "salle", mode: "write"', '"menu.addVenue": { capability: "salle", mode: "read"',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("T-5. ⛔ R-2 — une action DIVERGE du serveur : « Accepter » se juge par l'agenda", TABLE,
      '"bookings.accept": ecrit("demandes"),', '"bookings.accept": ecrit("agenda"),',
      {"garde": "chaque ligne d'ACTION : une méthode de client qui existe, qui ÉCRIT, et la capacité de sa route est CELLE de la ligne"})
cible("T-6. ⛔ R-2 — une ligne RETIRÉE : « annuler un devis » n'a plus de ligne", TABLE,
      '  "quotes.cancel": ecrit("devis"),\n', '  // ligne retirée\n',
      {"garde": "⛔ TOUTE écriture d'un client de l'app Pro a SA ligne, ou une exemption que le serveur confirme — une ligne retirée rougit ici"})
cible("T-7. ⛔ R-2 — un tarif jugé par la capacité de la salle", TABLE,
      '"venue.deletePricingRule": ecrit("prix"),', '"venue.deletePricingRule": ecrit("salle"),',
      {"garde": "chaque ligne d'ACTION : une méthode de client qui existe, qui ÉCRIT, et la capacité de sa route est CELLE de la ligne"})
cible("T-8. ⛔ R-2 — le changement d'e-mail du compte n'a plus de ligne", TABLE,
      '  "account.changeEmail": ecrit("compte"),\n', '  // ligne retirée\n',
      {"garde": "⛔ TOUTE écriture d'un client de l'app Pro a SA ligne, ou une exemption que le serveur confirme — une ligne retirée rougit ici"})
cible("T-9. ⛔ R-2 — l'entrée « Calendrier » diverge de la route qu'elle ouvre", TABLE,
      '"nav.calendar": { capability: "agenda"', '"nav.calendar": { capability: "devis"',
      {"garde": "chaque ligne d'ENTRÉE nomme la route qui la justifie, et sa capacité est CELLE de la ligne"})
cible("T-10. ⛔ R-3 — couche éteinte, le compte commun ne voit plus rien", TABLE,
      "if (role === null) return true;", "if (role === null) return false;",
      {"table": "⛔ la couche ÉTEINTE (aucun rôle) : tout, comme aujourd'hui", "ecrans": "la navigation, le panneau et le menu d'hier (trois entrées)"})
cible("T-11. ⛔ un identifiant inconnu est ACCEPTÉ (fermé par défaut perdu)", TABLE,
      "if (!Object.prototype.hasOwnProperty.call(PRO_ACCESS, id)) return false;", "if (!Object.prototype.hasOwnProperty.call(PRO_ACCESS, id)) return true;",
      {"table": "⛔ un identifiant inconnu est refusé à un rôle (fermé par défaut), même à un Manager"})
cible("T-12. ⛔ le MODE de la ligne est ignoré (tout se juge en lecture)", TABLE,
      "return peut(role, regle.capability, regle.mode);", 'return peut(role, regle.capability, "read");',
      {"table": "⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", "ecrans": "la navigation : quatre entrées, sans « Ma salle »"})

# ── L — le rôle retenu (`staff-layer-state.ts`, `staff-layer-context.tsx`).
cible("L-1. ⛔ S-342 — l'adoption ne retient pas le rôle du membre", ETAT,
      "lastRole: member.role, epoch:", "lastRole: state.lastRole, epoch:",
      {"etat": "aucun avant une identification ; celui du membre adopté ensuite", "ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("L-2. ⛔ S-342 — la couche éteinte garde le rôle d'avant", ETAT,
      "lastMemberId: null, lastRole: null, shown: true", "lastMemberId: null, lastRole: state.lastRole, shown: true",
      {"etat": "la couche éteinte et le changement de compte l'effacent"})
cible("L-3. ⛔ S-342 — sous le verrou le rôle se lit dans le membre (qui n'y est plus)", CONTEXTE,
      "accessRole: state.lastRole,", "accessRole: state.member?.role ?? null,",
      {"ecrans": "sous le voile, la navigation d'un employé reste sans « Ma salle »"})

# ── V — le geste masqué et l'écran fermé (`staff-access-view.tsx`).
cible("V-1. ⛔ R-3 — un geste refusé est rendu quand même", VUE,
      "return can(access) ? <>{children}</> : null;", "return can(access) || access.length > 0 ? <>{children}</> : null;",
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("V-2. ⛔ S-341 — l'écran fermé monte sa page (la garde ne regarde que le tableau de bord)", VUE,
      "if (can(entry)) return <>{children}</>;", 'if (can("nav.dashboard")) return <>{children}</>;',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles"})
cible("V-3. ⛔ S-341 — le retour au tableau de bord est offert même quand il est fermé (une boucle)", VUE,
      '{can("nav.dashboard") ? (', '{can("nav.dashboard") || entry.length > 0 ? (',
      {"gestes": "la table refuse d'écrire les devis : le tableau de bord est un écran fermé, sans boucle vers lui-même > un refus, et AUCUN lien « retour au tableau de bord »"})
cible("V-4. ⛔ S-341 — la page fermée est montée avec le refus (à la place de l'en-tête, qu'elle porte elle-même)", VUE,
      "<ProHeader />", "{children}",
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles"})

# ── R — les routes (`App.tsx`).
cible("R-1. ⛔ la page Compte sort de la garde d'écran", APP,
      '<StaffScreen entry="menu.settings">\n              <AccountSettingsPage />\n            </StaffScreen>', '<AccountSettingsPage key="sans-garde" />',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /compte", "garde": "chaque route PRO de `App.tsx` (sous `RequireProSession`) passe par `StaffScreen`, avec une entrée de la table"})
cible("R-2. ⛔ « Ma salle » (la liste) s'ouvre avec l'entrée du tableau de bord", APP,
      '<StaffScreen entry="nav.venues">\n              <VenueListPage />', '<StaffScreen entry="nav.dashboard">\n              <VenueListPage />',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles"})
cible("R-3. ⛔ « Nouvelle salle » s'ouvre avec l'entrée des demandes", APP,
      '<StaffScreen entry="menu.addVenue">', '<StaffScreen entry="nav.requests">',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles/nouvelle"})
cible("R-4. ⛔ l'assistant d'une salle s'ouvre avec l'entrée du calendrier", APP,
      '<StaffScreen entry="nav.venues">\n              <EditVenuePage />', '<StaffScreen entry="nav.calendar">\n              <EditVenuePage />',
      {"ecrans": "⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord > /salles/v1"})
cible("R-5. ⛔ le tableau de bord exige le compte : l'employé n'a plus d'écran d'accueil", APP,
      '<StaffScreen entry="nav.dashboard">\n              <DashboardPage />', '<StaffScreen entry="menu.settings">\n              <DashboardPage />',
      {"ecrans": "le panneau du tableau de bord : sans « Ma salle »"})

# ── N — la navigation, le menu, le panneau, la portée de salle.
cible("N-1. ⛔ Q2 (a) — la navigation ne filtre plus", NAVIGATION,
      "{entries.filter((entry) => can(entry.access)).map((entry) => (", "{entries.map((entry) => (",
      {"ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("N-2. ⛔ Q2 (a) — le panneau ne filtre plus", PANNEAU,
      "{entries.filter((entry) => can(entry.access)).map((entry) => (", "{entries.map((entry) => (",
      {"ecrans": "le panneau du tableau de bord : sans « Ma salle »"})
cible("N-3. ⛔ Q2 (a) — le menu offre « Ajouter une salle » à tous", ENTETE,
      '...(can("menu.addVenue") ? [', '...(can("nav.dashboard") ? [',
      {"ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("N-4. ⛔ Q2 (a) — le menu offre « Paramètres » à tous", ENTETE,
      '...(can("menu.settings") ? [', '...(can("nav.requests") ? [',
      {"ecrans": "le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties"})
cible("N-5. ⛔ Q2 (a) — sans salle, « Créer ma salle » est offert à tous", PORTEE,
      '<StaffOnly access="menu.addVenue">', '<StaffOnly access="nav.dashboard">',
      {"ecrans": "sans aucune salle, le tableau de bord le dit SANS proposer d'en créer une"})
cible("N-6. ⛔ l'entrée « Ma salle » de la navigation se juge comme les demandes", NAVIGATION,
      '{ to: VENUES_PATH, access: "nav.venues",', '{ to: VENUES_PATH, access: "nav.requests",',
      {"ecrans": "la navigation : quatre entrées, sans « Ma salle »"})
cible("N-7. ⛔ l'entrée « Ma salle » du panneau se juge comme les demandes", PANNEAU,
      '{ to: VENUES_PATH, access: "nav.venues",', '{ to: VENUES_PATH, access: "nav.requests",',
      {"ecrans": "le panneau du tableau de bord : sans « Ma salle »"})

# ── G — les gestes d'écriture.
cible("G-1. ⛔ « Continuer » (la recherche de la fiche) ne suit plus la ligne des clients", PARCOURS,
      '<StaffOnly access="clients.lookup">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "le contact du parcours — la table refuse d'ÉCRIRE les clients > « Continuer » (la recherche de la fiche)"})
cible("G-2. ⛔ « Bloquer la date » ne suit plus la ligne des demandes", PARCOURS,
      '<StaffOnly access="bookings.accept">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "les issues du devis — « Bloquer la date » écrit AUSSI les demandes > la table refuse d'écrire les demandes : « Bloquer la date » disparaît, « Enregistrer sans bloquer » reste"})
cible("G-3. ⛔ « Accepter » ne suit plus la table", DEMANDES,
      '<StaffOnly access="bookings.accept">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("G-4. ⛔ « Refuser » ne suit plus la table", DEMANDES,
      '<StaffOnly access="bookings.decline">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("G-5. ⛔ « Annuler la réservation » ne suit plus la table", DEMANDES,
      '<StaffOnly access="bookings.cancel">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Annuler » sur une date verrouillée"})
cible("G-6. ⛔ « Annuler le rendez-vous » ne suit plus la table", VISITES,
      '<StaffOnly access="venue.cancelVisitBooking">', '<StaffOnly access="nav.dashboard">',
      {"gestes": "« Demandes » et « Réservations » — la table refuse d'ÉCRIRE les demandes > « Accepter », « Refuser » et « Annuler le rendez-vous »"})
cible("G-7. ⛔ les blocages de dates ne suivent plus la ligne de l'agenda", ASSISTANT,
      '<StaffOnly access="venue.createAvailabilityBlock">', '<StaffOnly access="nav.venues">',
      {"gestes": "l'assistant d'une salle (Manager) — la table refuse d'écrire l'agenda > les tarifs d'un créneau (prix) et les blocages de dates (agenda), à l'étape 4"})
cible("G-8. ⛔ les prestations ne suivent plus leur ligne", ASSISTANT,
      '<StaffOnly access="services.create">', '<StaffOnly access="nav.venues">',
      {"gestes": "l'assistant d'une salle (Manager) — la table refuse d'écrire les prestations > les prestations, à l'étape 5"})
cible("G-9. ⛔ les tarifs d'un créneau ne suivent plus la ligne des prix", CRENEAUX,
      '<StaffOnly access="venue.createPricingRule">', '<StaffOnly access="venue.createSlotTemplate">',
      {"gestes": "l'assistant d'une salle (Manager) — la table refuse d'écrire les prix > les tarifs d'un créneau (prix) et les blocages de dates (agenda), à l'étape 4"})
cible("G-10. ⛔ le lien « Calendrier » de l'assistant ne suit plus la ligne de l'agenda", ASSISTANT,
      '<StaffOnly access="nav.calendar">', '<StaffOnly access="nav.venues">',
      {"gestes": "le lien « Calendrier » — la table refuse de LIRE l'agenda > ni dans la navigation ni au pied de l'assistant"})

# ── F — le REFUS qui se lit comme un refus (R-4).
cible("F-1. ⛔ R-4 — la règle unique rend toujours le message de panne", ERREURS,
      "return isCapabilityRefusal(error) ? STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED : fallback;", "return isCapabilityRefusal(error) ? fallback : fallback;",
      {"refus": "« Ma salle » — refus > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-2. ⛔ R-4 — aucune erreur n'est reconnue comme un refus", ERREURS,
      'return classifyStaffError(error).kind === "rights";', 'return classifyStaffError(error).kind === "rate-limit";',
      {"refus": "« Ma salle » — refus > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-3. ⛔ R-4 — une PANNE se lit comme un refus", ERREURS,
      "return isCapabilityRefusal(error) ? STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED : fallback;", "return STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED || fallback;",
      {"refus": "« Ma salle » — panne > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-4. ⛔ la disponibilité refusée dit « la mise à jour a échoué »", LISTE,
      'setActionError(t(failureKey(err, "venue.ui.status.updateError")));', 'setActionError(t(err ? "venue.ui.status.updateError" : "venue.ui.status.updateError"));',
      {"refus": "« Ma salle » — refus > changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus"})
cible("F-5. ⛔ la suppression refusée depuis la liste se lit comme un échec", LISTE,
      't(failureKey(err, "venue.ui.delete.error")) : apiErrorMessage(err));', 't("venue.ui.delete.error") : apiErrorMessage(err));',
      {"refus": "« Ma salle » — refus > supprimer depuis la liste"})
cible("F-6. ⛔ la liste refusée se lit comme un chargement en échec", LISTE,
      '{t(state.refused ? "staff.errors.capabilityDenied" : "venue.ui.list.loadError")}', '{t("venue.ui.list.loadError")}',
      {"refus": "« Ma salle » — refus > la liste elle-même refusée à la lecture (la page)"})
cible("F-7. ⛔ le fournisseur des salles ne retient pas le refus", SALLES,
      'const echec: ProVenuesState = isCapabilityRefusal(error) ? { kind: "error", refused: true } : { kind: "error" };', 'const echec: ProVenuesState = { kind: "error" };',
      {"refus": "« Ma salle » — refus > la liste elle-même refusée à la lecture (la page)"})
cible("F-8. ⛔ la portée de salle propose « Réessayer » sur un refus", PORTEE,
      "if (state.refused) {", "if (state.refused && count > 99) {",
      {"refus": "« Ma salle » — refus > la liste refusée à la lecture (un écran global) : pas de « Réessayer » pour un refus"})
cible("F-9. ⛔ la carte d'une salle lit un refus comme une lecture en panne", PUBLICATION,
      '{t(state.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}', '{t("publicationReview.loadError")}',
      {"refus": "« Ma salle » — refus > le refus de publication illisible sur la carte"})
cible("F-10. ⛔ l'étape « Publication » lit un refus comme une panne", PUBLICATION,
      '{t(review.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}', '{t("publicationReview.loadError")}',
      {"refus": "l'assistant d'une salle — refus > le refus de publication à l'étape « Publication »"})
cible("F-11. ⛔ la lecture du refus de publication ne retient pas le refus", PUBLICATION,
      'if (!cancelled) setState(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "error" });', 'if (!cancelled) setState(cause ? { kind: "error" } : { kind: "error" });',
      {"refus": "« Ma salle » — refus > le refus de publication illisible sur la carte"})
cible("F-12. ⛔ la suppression refusée depuis l'assistant se lit comme un échec", ASSISTANT,
      'setFormError(t(failureKey(err, "venue.ui.delete.error")));', 'setFormError(t(err ? "venue.ui.delete.error" : "venue.ui.delete.error"));',
      {"refus": "l'assistant d'une salle — refus > supprimer la salle"})
cible("F-13. ⛔ la lecture refusée d'une salle se lit comme une panne", ASSISTANT,
      '{t(state.kind === "error" && state.refused ? "staff.errors.capabilityDenied" : "venue.ui.form.loadError")}', '{t("venue.ui.form.loadError")}',
      {"refus": "l'assistant d'une salle — refus > la lecture de la salle"})
cible("F-14. ⛔ l'ordre des photos refusé se lit comme une désynchronisation", PHOTOS,
      'setSectionError(t(failureKey(error, "venue.ui.photos.orderError")));', 'setSectionError(t(error ? "venue.ui.photos.orderError" : "venue.ui.photos.orderError"));',
      {"refus": "l'assistant d'une salle — refus > l'ordre des photos"})
cible("F-15. ⛔ le rafraîchissement refusé de la galerie se lit comme une panne", PHOTOS,
      'setSectionError(t(failureKey(error, "venue.ui.photos.refreshError")));', 'setSectionError(t(error ? "venue.ui.photos.refreshError" : "venue.ui.photos.refreshError"));',
      {"refus": "l'assistant d'une salle — refus > le rafraîchissement de la galerie après une suppression"})
cible("F-16. ⛔ le compteur des visites refusé se lit « indisponible »", PANNEAU,
      'setVisits({ kind: isCapabilityRefusal(cause) ? "refused" : "error" });', 'setVisits({ kind: cause ? "error" : "error" });',
      {"refus": "le tableau de bord — refus > les deux compteurs du panneau"})
cible("F-17. ⛔ le compteur des demandes refusé se lit « indisponible »", PANNEAU,
      'setPending({ kind: isCapabilityRefusal(cause) ? "refused" : "error" });', 'setPending({ kind: cause ? "error" : "error" });',
      {"refus": "le tableau de bord — refus > les deux compteurs du panneau"})
cible("F-18. ⛔ le compteur refusé s'affiche avec la phrase de la panne", PANNEAU,
      'state.kind === "refused" ? t("staff.ui.denied.short") : t("venue.ui.aside.countError")', 'state.kind === "refused" ? t("venue.ui.aside.countError") : t("venue.ui.aside.countError")',
      {"refus": "le tableau de bord — refus > les deux compteurs du panneau"})
cible("F-19. ⛔ la transformation refusée se lit « résumé indisponible »", PANNEAU,
      'setConversionFailure(failureKey(cause, "venue.ui.aside.quotesUnavailable"));', 'setConversionFailure(cause ? "venue.ui.aside.quotesUnavailable" : "venue.ui.aside.quotesUnavailable");',
      {"refus": "le tableau de bord — refus > la transformation des devis"})
cible("F-20. ⛔ le calendrier refusé se lit « n'a pas pu être chargé »", CALENDRIER,
      'if (!cancelled) setError(t(failureKey(cause, "venue.ui.calendar.error")));', 'if (!cancelled) setError(t(cause ? "venue.ui.calendar.error" : "venue.ui.calendar.error"));',
      {"refus": "le calendrier — refus > la lecture des disponibilités"})
cible("F-21. ⛔ le catalogue refusé se lit comme un catalogue illisible", PARCOURS,
      '{t(catalogue.refused ? "staff.errors.capabilityDenied" : "venue.ui.walkin.servicesError")}', '{t("venue.ui.walkin.servicesError")}',
      {"refus": "le catalogue du parcours sur place — refus > les prestations refusées"})
cible("F-22. ⛔ la page Compte lit un refus comme un échec de lecture", COMPTE,
      'setLoadFailure(failureKey(cause, "account.ui.deletion.loadFailed"));', 'setLoadFailure(cause ? "account.ui.deletion.loadFailed" : "account.ui.deletion.loadFailed");',
      {"refus": "la page Compte — refus > la lecture de la demande de suppression"})
cible("F-23. ⛔ le refus d'« Accepter » s'efface quand la liste se relit", DEMANDES,
      "if (isCapabilityRefusal(cause)) setError(toMessageRef.current(cause));", "if (isCapabilityRefusal(cause)) setError(null);",
      {"refus": "une demande refusée RESTE lisible après la relecture de la liste > le refus de capacité d'« Accepter » ne s'efface pas quand la liste se relit"})

# ── S — la garde de source (aucune entrée sans capacité).
cible("S-1. ⛔ une entrée de la navigation perd son `access`", NAVIGATION,
      '{ to: REQUESTS_PATH, access: "nav.requests",', "{ to: REQUESTS_PATH, /* acces retire */",
      {"garde": "chaque entrée de la navigation et du panneau porte son `access`"})
cible("S-2. ⛔ une entrée du panneau perd son `access`", PANNEAU,
      '{ to: CALENDAR_PATH, access: "nav.calendar",', "{ to: CALENDAR_PATH, /* acces retire */",
      {"garde": "chaque entrée de la navigation et du panneau porte son `access`"})

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-7 — une clé du refus manque en ARABE", CATALOGUE_AR,
      '"short": "غير مسموح"', '"courtRetire": "غير مسموح"',
      {"catalogue": "chaque clé écrite dans une source existe en FRANÇAIS et en ARABE"})
cible("C-2. ⛔ R-7 — un texte du refus est recopié en français dans le catalogue arabe", CATALOGUE_AR,
      '"title": "شاشة غير متاحة",', '"title": "Écran non disponible",',
      {"catalogue": "aucun texte vide ; aucun texte arabe identique au français (une copie non traduite)"})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ Q2 (a) — dans le navigateur, la navigation ne filtre plus", NAVIGATION,
      "{entries.filter((entry) => can(entry.access)).map((entry) => (", "{entries.map((entry) => (",
      {"e2e-r64": "D-1 — l'EMPLOYÉ"})
cible("X-2. ⛔ S-341 — dans le navigateur, l'écran fermé monte sa page", VUE,
      "if (can(entry)) return <>{children}</>;", 'if (can("nav.dashboard")) return <>{children}</>;',
      {"e2e-r64": "D-1 — l'EMPLOYÉ"})
cible("X-3. ⛔ Q2 (a) — dans le navigateur, le menu offre « Paramètres » à un employé", ENTETE,
      '...(can("menu.settings") ? [', '...(can("nav.requests") ? [',
      {"e2e-r64": "D-1 — l'EMPLOYÉ"})
cible("X-4. ⛔ R-3 — dans le navigateur, le Manager ne voit plus tout (le rôle retenu est celui d'un employé)", CONTEXTE,
      "accessRole: state.lastRole,", 'accessRole: state.lastRole === null ? null : "EMPLOYEE",',
      {"e2e-r64": "D-2 — le MANAGER"})
