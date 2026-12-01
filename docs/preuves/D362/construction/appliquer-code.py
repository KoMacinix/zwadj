#!/usr/bin/env python3
"""D362 — APPLIQUE le code du lot (L36-4d) à l'arbre, en un passage, APRÈS le commit des pièces de rouge (D334, item 5). Chaque remplacement assert SON nombre d'occurrences AVANT et le marqueur APRÈS (D289) ; les fins de
ligne du fichier sont conservées (CRLF relevé en octets). Usage, depuis la RACINE : python3 appliquer-code.py <dossier des deux fichiers neufs> — PIÈCE (D291)."""
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine")
NEUF = sys.argv[1]
modifies = []


def lire(p):
    b = open(p, "rb").read()
    crlf = b.count(b"\r\n")
    nus = b.count(b"\n") - crlf
    assert crlf == 0 or nus == 0, (p, "fins de ligne mêlées", crlf, nus)
    return b.decode("utf-8").replace("\r\n", "\n"), crlf > 0


def ecrire(p, s, crlf):
    if crlf:
        s = s.replace("\n", "\r\n")
    open(p, "wb").write(s.encode("utf-8"))


def modifier(p, remplacements):
    s, crlf = lire(p)
    for item in remplacements:
        avant, apres = item[0], item[1]
        n = item[2] if len(item) > 2 else 1
        assert s.count(avant) == n, (p, avant[:90], "attendu", n, "vu", s.count(avant))
        s = s.replace(avant, apres)
        assert apres == "" or apres in s, (p, "marqueur absent", apres[:90])
    ecrire(p, s, crlf)
    modifies.append((p, len(remplacements)))


def neuf(p):
    nom = os.path.basename(p)
    assert not os.path.exists(p), (p, "existe déjà")
    s = open(os.path.join(NEUF, nom), encoding="utf-8").read().replace("\r\n", "\n")
    ecrire(p, s, True)
    modifies.append((p, "neuf"))


P = "apps/pro/src/"
neuf(P + "staff/staff-access.ts")
neuf(P + "staff/staff-access-view.tsx")

# ── le portillon : le rôle retenu (S-342) ──
modifier(P + "staff/staff-layer-state.ts", [
    ("""  /** Le dernier membre vu actif : la clé du brouillon (S-299, S-313). Il ne devient PAS « aucun » pendant un verrou, sans quoi une pause effacerait tout. */
  lastMemberId: string | null;
""", """  /** Le dernier membre vu actif : la clé du brouillon (S-299, S-313). Il ne devient PAS « aucun » pendant un verrou, sans quoi une pause effacerait tout. */
  lastMemberId: string | null;
  /** Rang 64 (D362, S-342) — le RÔLE du dernier membre identifié : ce que l'écran lit pour dire ce qu'il montre. Il ne devient PAS « aucun » pendant un verrou (l'application montée ne change pas sous le voile) ; `null` couche éteinte. */
  lastRole: StaffRole | null;
"""),
    ("""lastMemberId: null, epoch: 0, shown: false, sticky: false };
}""", """lastMemberId: null, lastRole: null, epoch: 0, shown: false, sticky: false };
}"""),
    ("""  return { ...state, phase, member, lastMemberId: member.id, epoch: changed ? state.epoch + 1 : state.epoch, shown: state.shown || phase === "active", sticky: false };""",
     """  return { ...state, phase, member, lastMemberId: member.id, lastRole: member.role, epoch: changed ? state.epoch + 1 : state.epoch, shown: state.shown || phase === "active", sticky: false };"""),
    ("""    a.lastMemberId === b.lastMemberId &&
""", """    a.lastMemberId === b.lastMemberId &&
    a.lastRole === b.lastRole &&
"""),
    ("""      if (!dto.enabled) return { ...state, phase: "off", member: null, knownMembers: [], lastMemberId: null, shown: true, sticky: false };""",
     """      if (!dto.enabled) return { ...state, phase: "off", member: null, knownMembers: [], lastMemberId: null, lastRole: null, shown: true, sticky: false };"""),
    ("""import type { StaffKnownMemberDTO, StaffMemberDTO, StaffSessionStateDTO } from "@zwadj/types";""",
     """import type { StaffKnownMemberDTO, StaffMemberDTO, StaffRole, StaffSessionStateDTO } from "@zwadj/types";"""),
])

modifier(P + "staff/staff-layer-context.tsx", [
    ("""  type StaffPinLoginInput,
  type StaffSessionStateDTO
} from "@zwadj/types";""", """  type StaffPinLoginInput,
  type StaffRole,
  type StaffSessionStateDTO
} from "@zwadj/types";"""),
    ("""  /** Le membre identifié, ou `null`. */
  member: StaffMemberDTO | null;
""", """  /** Le membre identifié, ou `null`. */
  member: StaffMemberDTO | null;
  /** Rang 64 (D362, S-342) — le rôle que les écrans lisent pour dire ce qu'ils montrent : celui du dernier membre identifié (il survit au verrou) ; `null` couche éteinte. */
  accessRole: StaffRole | null;
"""),
    ("""      member: state.member,
      knownMembers: state.knownMembers,""", """      member: state.member,
      accessRole: state.lastRole,
      knownMembers: state.knownMembers,"""),
])

# ── le refus de capacité, UN seul classement (R-4) ──
modifier(P + "staff/staff-errors.ts", [
    ("""/** La clé de catalogue du texte d'un problème.""", """/** Un 403 `STAFF_CAPABILITY_DENIED` : le profil ne permet pas ce geste (un refus, jamais une panne). */
export function isCapabilityRefusal(error: unknown): boolean {
  return classifyStaffError(error).kind === "rights";
}

/** Rang 64 (D362, R-4) — la clé à afficher pour l'échec d'un écran ordinaire : le REFUS de capacité l'emporte sur le message de panne propre à l'écran. UN seul endroit pour la règle. */
export function failureKey(error: unknown, fallback: string): string {
  return isCapabilityRefusal(error) ? STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED : fallback;
}

/** La clé de catalogue du texte d'un problème."""),
])

# ── les routes ──
app = P + "App.tsx"
modifier(app, [
    ("""import { StaffLayerProvider } from "./staff/staff-layer-context";
""", """import { StaffLayerProvider } from "./staff/staff-layer-context";
import { StaffScreen } from "./staff/staff-access-view";
"""),
] + [
    (f"""          <RequireProSession>
            <{page} />
          </RequireProSession>""", f"""          <RequireProSession>
            <StaffScreen entry="{entree}">
              <{page} />
            </StaffScreen>
          </RequireProSession>""") for page, entree in [
        ("DashboardPage", "nav.dashboard"),
        ("RequestsPage", "nav.requests"),
        ("CalendarPage", "nav.calendar"),
        ("BookingsPage", "nav.bookings"),
        ("AccountSettingsPage", "menu.settings"),
        ("VenueListPage", "nav.venues"),
        ("CreateVenuePage", "menu.addVenue"),
        ("EditVenuePage", "nav.venues"),
    ]
])

# ── la navigation, le menu, la portée de salle, le panneau ──
modifier(P + "shell/pro-nav.tsx", [
    ("""import { venuesLabelKey } from "./venues-label";
""", """import { venuesLabelKey } from "./venues-label";
import type { ProEntryId } from "../staff/staff-access";
import { useStaffAccess } from "../staff/staff-access-view";
"""),
    ("""interface NavEntry {
  to: string;
""", """interface NavEntry {
  to: string;
  /** Rang 64 (D362) — l'entrée de la table des accès : sans elle, une entrée ne compile pas. */
  access: ProEntryId;
"""),
    ("""  const { count } = useProVenues();
""", """  const { count } = useProVenues();
  const can = useStaffAccess();
"""),
    ("""    { to: "/", label: t("venue.ui.nav.dashboard"), end: true },
    { to: VENUES_PATH, label: t(venuesLabelKey(count)) },
    { to: REQUESTS_PATH, label: t("venue.ui.nav.requests") },
    { to: CALENDAR_PATH, label: t("venue.ui.nav.calendar") },
    { to: BOOKINGS_PATH, label: t("venue.ui.nav.bookings") }
  ];""", """    { to: "/", access: "nav.dashboard", label: t("venue.ui.nav.dashboard"), end: true },
    { to: VENUES_PATH, access: "nav.venues", label: t(venuesLabelKey(count)) },
    { to: REQUESTS_PATH, access: "nav.requests", label: t("venue.ui.nav.requests") },
    { to: CALENDAR_PATH, access: "nav.calendar", label: t("venue.ui.nav.calendar") },
    { to: BOOKINGS_PATH, access: "nav.bookings", label: t("venue.ui.nav.bookings") }
  ];"""),
    ("""        {entries.map((entry) => (""", """        {entries.filter((entry) => can(entry.access)).map((entry) => ("""),
])

modifier(P + "shell/pro-header.tsx", [
    ("""import { useStaffLayer } from "../staff/staff-layer-context";
""", """import { useStaffLayer } from "../staff/staff-layer-context";
import { useStaffAccess } from "../staff/staff-access-view";
"""),
    ("""  const staff = useStaffLayer();
""", """  const staff = useStaffLayer();
  const can = useStaffAccess();
"""),
    ("""  const items: AccountMenuItem[] = [
    { key: "add-venue", label: t("venue.ui.list.new"), onSelect: () => navigate(NEW_VENUE_PATH) },
    { key: "settings", label: t("account.ui.menu.settings"), onSelect: () => navigate(ACCOUNT_PATH) },
    ...sessionItems
  ];""", """  // Rang 64 (D362, Q2 (a)) — une entrée que ce membre ne peut pas utiliser n'est PAS rendue.
  const items: AccountMenuItem[] = [
    ...(can("menu.addVenue") ? [{ key: "add-venue", label: t("venue.ui.list.new"), onSelect: () => navigate(NEW_VENUE_PATH) }] : []),
    ...(can("menu.settings") ? [{ key: "settings", label: t("account.ui.menu.settings"), onSelect: () => navigate(ACCOUNT_PATH) }] : []),
    ...sessionItems
  ];"""),
])

modifier(P + "shell/venue-scope.tsx", [
    ("""import { useProVenues } from "./pro-venues-context";
""", """import { useProVenues } from "./pro-venues-context";
import { StaffOnly } from "../staff/staff-access-view";
"""),
    ("""  if (state.kind === "error") {
    return (
      <div className="state-panel">
        <p role="alert">{t("venue.ui.scope.error")}</p>
        <button type="button" className="btn" onClick={reload}>
          {t("venue.ui.scope.retry")}
        </button>
      </div>
    );
  }""", """  if (state.kind === "error") {
    // Rang 64 (D362, R-4) — un REFUS de capacité n'est pas une panne : « Réessayer » ne servirait à rien.
    if (state.refused) {
      return (
        <div className="state-panel">
          <p role="alert">{t("staff.errors.capabilityDenied")}</p>
        </div>
      );
    }
    return (
      <div className="state-panel">
        <p role="alert">{t("venue.ui.scope.error")}</p>
        <button type="button" className="btn" onClick={reload}>
          {t("venue.ui.scope.retry")}
        </button>
      </div>
    );
  }"""),
    ("""        <Link className="btn btn-accent" to={NEW_VENUE_PATH}>
          {t("venue.ui.scope.create")}
        </Link>""", """        <StaffOnly access="menu.addVenue">
          <Link className="btn btn-accent" to={NEW_VENUE_PATH}>
            {t("venue.ui.scope.create")}
          </Link>
        </StaffOnly>"""),
])

modifier(P + "shell/pro-venues-context.tsx", [
    ("""  | { kind: "error" }
  | { kind: "ready"; venues: VenueProDTO[] };""", """  /** `refused` (rang 64, D362, R-4) : le serveur a REFUSÉ la lecture au profil — ce n'est pas une panne. */
  | { kind: "error"; refused?: boolean }
  | { kind: "ready"; venues: VenueProDTO[] };"""),
    ("""import { isStaffSessionRefusal } from "../staff/staff-refusal";
""", """import { isStaffSessionRefusal } from "../staff/staff-refusal";
import { isCapabilityRefusal } from "../staff/staff-errors";
"""),
    ("""        setSnap((prev) => (silent && prev.ownerId === ownerId && prev.state.kind === "ready" ? prev : { state: { kind: "error" }, knownCount: prev.ownerId === ownerId ? prev.knownCount : 0, ownerId }));""",
     """        const echec: ProVenuesState = isCapabilityRefusal(error) ? { kind: "error", refused: true } : { kind: "error" };
        setSnap((prev) => (silent && prev.ownerId === ownerId && prev.state.kind === "ready" ? prev : { state: echec, knownCount: prev.ownerId === ownerId ? prev.knownCount : 0, ownerId }));"""),
])

modifier(P + "dashboard/dashboard-aside.tsx", [
    ("""import { useBookingsPro, useQuotes, useVenueVisits } from "../venues/venue-client-context";
""", """import { useBookingsPro, useQuotes, useVenueVisits } from "../venues/venue-client-context";
import { useStaffAccess } from "../staff/staff-access-view";
import { failureKey, isCapabilityRefusal } from "../staff/staff-errors";
"""),
    ("""type CountState = { kind: "loading" } | { kind: "error" } | { kind: "ready"; value: number };""",
     """type CountState = { kind: "loading" } | { kind: "error" } | { kind: "refused" } | { kind: "ready"; value: number };"""),
    ("""          {state.kind === "loading" ? "…" : t("venue.ui.aside.countError")}""",
     """          {state.kind === "loading" ? "…" : state.kind === "refused" ? t("staff.ui.denied.short") : t("venue.ui.aside.countError")}"""),
    ("""  const quotes = useQuotes();
  const isAr = i18n.language === "ar";
""", """  const quotes = useQuotes();
  const can = useStaffAccess();
  const isAr = i18n.language === "ar";
"""),
    ("""  const [conversion, setConversion] = useState<QuoteConversionDTO | null>(null);
""", """  const [conversion, setConversion] = useState<QuoteConversionDTO | null>(null);
  /** Rang 64 (D362, R-4) — la phrase de l'échec : la panne, ou le refus du serveur. */
  const [conversionFailure, setConversionFailure] = useState("venue.ui.aside.quotesUnavailable");
"""),
    ("""    } catch {
      setVisits({ kind: "error" });
    }""", """    } catch (cause) {
      setVisits({ kind: isCapabilityRefusal(cause) ? "refused" : "error" });
    }"""),
    ("""    } catch {
      setPending({ kind: "error" });
    }""", """    } catch (cause) {
      setPending({ kind: isCapabilityRefusal(cause) ? "refused" : "error" });
    }"""),
    ("""    } catch {
      setConversion(null);
    }""", """    } catch (cause) {
      setConversion(null);
      setConversionFailure(failureKey(cause, "venue.ui.aside.quotesUnavailable"));
    }"""),
    ("""    { to: VENUES_PATH, label: t("venue.ui.nav.myVenue"), icon: <VenueIcon /> },
    { to: REQUESTS_PATH, label: t("venue.ui.nav.requests"), icon: <RequestsIcon /> },
    { to: CALENDAR_PATH, label: t("venue.ui.nav.calendar"), icon: <CalendarIcon /> },
    { to: BOOKINGS_PATH, label: t("venue.ui.nav.bookings"), icon: <BookingsIcon /> }
  ];""", """    { to: VENUES_PATH, access: "nav.venues", label: t("venue.ui.nav.myVenue"), icon: <VenueIcon /> },
    { to: REQUESTS_PATH, access: "nav.requests", label: t("venue.ui.nav.requests"), icon: <RequestsIcon /> },
    { to: CALENDAR_PATH, access: "nav.calendar", label: t("venue.ui.nav.calendar"), icon: <CalendarIcon /> },
    { to: BOOKINGS_PATH, access: "nav.bookings", label: t("venue.ui.nav.bookings"), icon: <BookingsIcon /> }
  ] as const;"""),
    ("""          {entries.map((entry) => (""", """          {entries.filter((entry) => can(entry.access)).map((entry) => ("""),
    ("""            <p className="pro-fold-line">{t("venue.ui.aside.quotesUnavailable")}</p>""",
     """            <p className="pro-fold-line">{t(conversionFailure)}</p>"""),
])

# ── le parcours sur place ──
W = P + "dashboard/walkin-journey.tsx"
modifier(W, [
    ("""type Catalogue = { kind: "loading" } | { kind: "error" } | { kind: "ready"; rows: ServiceDTO[] };""",
     """type Catalogue = { kind: "loading" } | { kind: "error"; refused?: boolean } | { kind: "ready"; rows: ServiceDTO[] };"""),
    ("""      .catch(() => {
        if (!cancelled) setCatalogue({ kind: "error" });
      });""", """      .catch((cause: unknown) => {
        // Rang 64 (D362, R-4) — un refus de capacité n'est pas un catalogue illisible.
        if (!cancelled) setCatalogue(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "error" });
      });"""),
    ("""              {previousButton}
              {/* Même règle que l'étape Client (rang 32) : « Continuer » grisé DIT POURQUOI, et la liste est liée au bouton. */}
              <button
                type="button"
                className="wk-btn wk-btn-primary wk-btn-next"
                disabled={!identifiantPret || busy}
                aria-describedby={identifiantPret ? undefined : "wk-continue-reason"}
                onClick={confirmContact}
              >
                {t("venue.ui.walkin.continue")}
              </button>""", """              {previousButton}
              {/* Même règle que l'étape Client (rang 32) : « Continuer » grisé DIT POURQUOI, et la liste est liée au bouton. */}
              {/* Rang 64 (D362) — « Continuer » ici CHERCHE la fiche (K-1) : qui n'écrit pas les clients ne le voit pas. */}
              <StaffOnly access="clients.lookup">
              <button
                type="button"
                className="wk-btn wk-btn-primary wk-btn-next"
                disabled={!identifiantPret || busy}
                aria-describedby={identifiantPret ? undefined : "wk-continue-reason"}
                onClick={confirmContact}
              >
                {t("venue.ui.walkin.continue")}
              </button>
              </StaffOnly>"""),
    ("""              <p className="wk-hint" role="status">
                {t("venue.ui.walkin.servicesError")}
              </p>""", """              <p className="wk-hint" role="status">
                {t(catalogue.refused ? "staff.errors.capabilityDenied" : "venue.ui.walkin.servicesError")}
              </p>"""),
    ("""                <div className="wk-outcome-actions">
                  <button
                    type="button"
                    className="wk-btn"
                    disabled={busy || !contactReady || conclu}
                    onClick={() => conclude(true)}
                  >
                    {t("venue.ui.walkin.lockDate")}
                  </button>""", """                <div className="wk-outcome-actions">
                  {/* Rang 64 (D362) — « Bloquer la date » convertit PUIS accepte la demande : il exige aussi d'écrire les demandes. */}
                  <StaffOnly access="bookings.accept">
                  <button
                    type="button"
                    className="wk-btn"
                    disabled={busy || !contactReady || conclu}
                    onClick={() => conclude(true)}
                  >
                    {t("venue.ui.walkin.lockDate")}
                  </button>
                  </StaffOnly>"""),
    ("""import { useBookingsPro, useProClients, useQuotes, useServices } from "../venues/venue-client-context";
""", """import { useBookingsPro, useProClients, useQuotes, useServices } from "../venues/venue-client-context";
import { StaffOnly } from "../staff/staff-access-view";
import { isCapabilityRefusal } from "../staff/staff-errors";
"""),
])

# ── « Ma salle » ──
modifier(P + "venues/venue-list-page.tsx", [
    ("""import { PublicationListBadge } from "./publication-review";
""", """import { PublicationListBadge } from "./publication-review";
import { failureKey } from "../staff/staff-errors";
"""),
    ("""    } catch {
      // On remet l'ancienne valeur ET on le dit : sans le message, le pro croit
      // sa salle masquée alors qu'elle est toujours visible en ligne.
      setPendingStatus((current) => ({ ...current, [venue.id]: previous }));
      setActionError(t("venue.ui.status.updateError"));
    }""", """    } catch (err) {
      // On remet l'ancienne valeur ET on le dit : sans le message, le pro croit
      // sa salle masquée alors qu'elle est toujours visible en ligne.
      setPendingStatus((current) => ({ ...current, [venue.id]: previous }));
      // Rang 64 (D362, R-4) — un refus de capacité se dit comme un refus.
      setActionError(t(failureKey(err, "venue.ui.status.updateError")));
    }"""),
    ("""      setActionError(err instanceof Error ? t("venue.ui.delete.error") : apiErrorMessage(err));""",
     """      setActionError(err instanceof Error ? t(failureKey(err, "venue.ui.delete.error")) : apiErrorMessage(err));"""),
    ("""        {state.kind === "error" ? (
          <div className="state-panel">
            <p className="alert alert-error" role="alert">
              {t("venue.ui.list.loadError")}
            </p>
            <button type="button" className="btn btn-accent" onClick={load}>
              {t("venue.ui.list.retry")}
            </button>
          </div>
        ) : null}""", """        {state.kind === "error" ? (
          <div className="state-panel">
            <p className="alert alert-error" role="alert">
              {t(state.refused ? "staff.errors.capabilityDenied" : "venue.ui.list.loadError")}
            </p>
            {state.refused ? null : (
              <button type="button" className="btn btn-accent" onClick={load}>
                {t("venue.ui.list.retry")}
              </button>
            )}
          </div>
        ) : null}"""),
])

E = P + "venues/edit-venue-page.tsx"
modifier(E, [
    ("""  | { kind: "error" }
  | { kind: "ready"; venue: VenueProDTO };""", """  /** `refused` (rang 64, D362, R-4) : la lecture REFUSÉE au profil — pas une panne. */
  | { kind: "error"; refused?: boolean }
  | { kind: "ready"; venue: VenueProDTO };"""),
    ("""      .catch((err: unknown) => setState({ kind: isVenueNotFound(err) ? "notFound" : "error" }));""",
     """      .catch((err: unknown) => setState(isVenueNotFound(err) ? { kind: "notFound" } : { kind: "error", refused: isCapabilityRefusal(err) }));"""),
    ("""    } catch {
      setFormError(t("venue.ui.delete.error"));
    }""", """    } catch (err) {
      setFormError(t(failureKey(err, "venue.ui.delete.error")));
    }"""),
    ("""            <p className="alert alert-error" role="alert">
              {t("venue.ui.form.loadError")}
            </p>
            <button type="button" className="btn btn-accent" onClick={load}>
              {t("venue.ui.list.retry")}
            </button>""", """            <p className="alert alert-error" role="alert">
              {t(state.kind === "error" && state.refused ? "staff.errors.capabilityDenied" : "venue.ui.form.loadError")}
            </p>
            {state.kind === "error" && state.refused ? null : (
              <button type="button" className="btn btn-accent" onClick={load}>
                {t("venue.ui.list.retry")}
              </button>
            )}"""),
    ("""          <GuardedSection title={t("venue.ui.blocks.section")}>
            <BlocksSection venueId={venue.id} />
          </GuardedSection>""", """          {/* Rang 64 (D362) — les sections d'une AUTRE capacité que la salle suivent la leur. */}
          <StaffOnly access="venue.createAvailabilityBlock">
            <GuardedSection title={t("venue.ui.blocks.section")}>
              <BlocksSection venueId={venue.id} />
            </GuardedSection>
          </StaffOnly>"""),
    ("""        <GuardedSection title={t("venue.ui.services.title")}>
          <ServicesSection venueId={venue.id} />
        </GuardedSection>""", """        <StaffOnly access="services.create">
          <GuardedSection title={t("venue.ui.services.title")}>
            <ServicesSection venueId={venue.id} />
          </GuardedSection>
        </StaffOnly>"""),
    ("""          <Link to={CALENDAR_PATH} className="btn" onClick={() => selectVenue(venue.id)}>
            {t("venue.ui.calendar.title")}
          </Link>""", """          <StaffOnly access="nav.calendar">
            <Link to={CALENDAR_PATH} className="btn" onClick={() => selectVenue(venue.id)}>
              {t("venue.ui.calendar.title")}
            </Link>
          </StaffOnly>"""),
    ("""import { CALENDAR_PATH, VENUES_PATH } from "../routes";
""", """import { CALENDAR_PATH, VENUES_PATH } from "../routes";
import { StaffOnly } from "../staff/staff-access-view";
import { failureKey, isCapabilityRefusal } from "../staff/staff-errors";
"""),
])

modifier(P + "venues/slots-section.tsx", [
    ("""import { useVenueSlotTemplates } from "./venue-client-context";
""", """import { useVenueSlotTemplates } from "./venue-client-context";
import { StaffOnly } from "../staff/staff-access-view";
"""),
    ("""                <button
                  type="button"
                  className="btn"
                  aria-expanded={expanded === slot.id}
                  onClick={() => setExpanded(expanded === slot.id ? null : slot.id)}
                  disabled={busy}
                >
                  {t("venue.ui.rules.toggle")}
                </button>""", """                {/* Rang 64 (D362) — les tarifs sont de la capacité PRIX, pas de la salle. */}
                <StaffOnly access="venue.createPricingRule">
                <button
                  type="button"
                  className="btn"
                  aria-expanded={expanded === slot.id}
                  onClick={() => setExpanded(expanded === slot.id ? null : slot.id)}
                  disabled={busy}
                >
                  {t("venue.ui.rules.toggle")}
                </button>
                </StaffOnly>"""),
])

modifier(P + "venues/booking-requests-section.tsx", [
    ("""import { useBookingsPro } from "./venue-client-context";
""", """import { useBookingsPro } from "./venue-client-context";
import { StaffOnly } from "../staff/staff-access-view";
import { isCapabilityRefusal } from "../staff/staff-errors";
"""),
    ("""      // On recharge MÊME en cas d'échec : un 409 `BOOKING_SLOT_TAKEN` signifie
      // précisément que l'état affiché n'est plus le vrai.
      await load();""", """      // On recharge MÊME en cas d'échec : un 409 `BOOKING_SLOT_TAKEN` signifie
      // précisément que l'état affiché n'est plus le vrai.
      await load();
      // Rang 64 (D362, R-4) — `load` efface le message quand la relecture réussit : le REFUS de capacité reste à l'écran (un refus qui s'efface se lit comme une action qui n'a rien fait).
      if (isCapabilityRefusal(cause)) setError(toMessageRef.current(cause));"""),
    ("""                    <button
                      type="button"
                      className="btn btn-accent"
                      disabled={busy === row.id}
                      onClick={() => void run(row.id, () => bookings.accept(row.id))}
                    >
                      {t("venue.ui.requests.accept")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy === row.id}
                      onClick={() => void run(row.id, () => bookings.decline(row.id, {}))}
                    >
                      {t("venue.ui.requests.decline")}
                    </button>""", """                    <StaffOnly access="bookings.accept">
                    <button
                      type="button"
                      className="btn btn-accent"
                      disabled={busy === row.id}
                      onClick={() => void run(row.id, () => bookings.accept(row.id))}
                    >
                      {t("venue.ui.requests.accept")}
                    </button>
                    </StaffOnly>
                    <StaffOnly access="bookings.decline">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy === row.id}
                      onClick={() => void run(row.id, () => bookings.decline(row.id, {}))}
                    >
                      {t("venue.ui.requests.decline")}
                    </button>
                    </StaffOnly>"""),
    ("""                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy === row.id}
                      onClick={() => void run(row.id, () => bookings.cancel(row.id, { reason: t("venue.ui.requests.cancelReason") }))}
                    >
                      {t("venue.ui.requests.cancel")}
                    </button>""", """                    <StaffOnly access="bookings.cancel">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy === row.id}
                      onClick={() => void run(row.id, () => bookings.cancel(row.id, { reason: t("venue.ui.requests.cancelReason") }))}
                    >
                      {t("venue.ui.requests.cancel")}
                    </button>
                    </StaffOnly>"""),
])

modifier(P + "venues/visits-section.tsx", [
    ("""import { useVenueVisits } from "./venue-client-context";
""", """import { useVenueVisits } from "./venue-client-context";
import { StaffOnly } from "../staff/staff-access-view";
"""),
    ("""                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ marginInlineStart: "auto" }}
                    disabled={busy === row.id}
                    onClick={() => void cancel(row.id)}
                  >
                    {t("venue.ui.visits.cancel")}
                  </button>""", """                  <StaffOnly access="venue.cancelVisitBooking">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ marginInlineStart: "auto" }}
                    disabled={busy === row.id}
                    onClick={() => void cancel(row.id)}
                  >
                    {t("venue.ui.visits.cancel")}
                  </button>
                  </StaffOnly>"""),
])

modifier(P + "venues/photos-section.tsx", [
    ("""import { useVenueCrud, useVenueMedia } from "./venue-client-context";
""", """import { useVenueCrud, useVenueMedia } from "./venue-client-context";
import { failureKey } from "../staff/staff-errors";
"""),
    ("""    } catch {
      setSectionError(t("venue.ui.photos.refreshError"));
    }""", """    } catch (error) {
      setSectionError(t(failureKey(error, "venue.ui.photos.refreshError")));
    }"""),
    ("""    } catch {
      // Tout échec se traite pareil — PHOTO_ORDER_MISMATCH comme un 500 ou une
      // coupure réseau : refetch + « rafraîchis et réessaie ». Jamais un
      // rollback depuis un instantané local, jamais un échec muet.
      setSectionError(t("venue.ui.photos.orderError"));
      await refetch();""", """    } catch (error) {
      // Tout échec se traite pareil — PHOTO_ORDER_MISMATCH comme un 500 ou une
      // coupure réseau : refetch + « rafraîchis et réessaie ». Jamais un
      // rollback depuis un instantané local, jamais un échec muet.
      // ⛔ Rang 64 (D362, R-4) : SAUF le refus de capacité, qui se dit comme un refus.
      setSectionError(t(failureKey(error, "venue.ui.photos.orderError")));
      await refetch();"""),
])

modifier(P + "venues/venue-calendar.tsx", [
    ("""import { useVenueAvailability } from "./venue-client-context";
""", """import { useVenueAvailability } from "./venue-client-context";
import { failureKey } from "../staff/staff-errors";
"""),
    ("""      } catch {
        if (!cancelled) setError(t("venue.ui.calendar.error"));""", """      } catch (cause) {
        if (!cancelled) setError(t(failureKey(cause, "venue.ui.calendar.error")));"""),
])

modifier(P + "venues/publication-review.tsx", [
    ("""import { PublicationBadge } from "./venue-form";
""", """import { PublicationBadge } from "./venue-form";
import { isCapabilityRefusal } from "../staff/staff-errors";
"""),
    ("""export type PublicationReviewState = { kind: "idle" } | { kind: "loading" } | { kind: "error" } | { kind: "ready"; review: VenuePublicationReviewDTO };""",
     """/** `refused` (rang 64, D362, R-4) : la lecture REFUSÉE au profil — pas une panne. */
export type PublicationReviewState = { kind: "idle" } | { kind: "loading" } | { kind: "error"; refused?: boolean } | { kind: "ready"; review: VenuePublicationReviewDTO };"""),
    ("""      .catch(() => {
        if (!cancelled) setState({ kind: "error" });
      });""", """      .catch((cause: unknown) => {
        if (!cancelled) setState(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "error" });
      });"""),
    ("""        <p className="field-hint" style={{ margin: 0 }}>
          {t("publicationReview.loadError")}
        </p>""", """        <p className="field-hint" style={{ margin: 0 }}>
          {t(state.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}
        </p>"""),
    ("""  if (review.kind === "error") {
    return (
      <div>
        <p className="field-hint">{t("publicationReview.loadError")}</p>
        <button type="button" className="btn btn-ghost" onClick={retry}>
          {t("publicationReview.retry")}
        </button>
      </div>
    );
  }""", """  if (review.kind === "error") {
    return (
      <div>
        <p className="field-hint">{t(review.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}</p>
        {review.refused ? null : (
          <button type="button" className="btn btn-ghost" onClick={retry}>
            {t("publicationReview.retry")}
          </button>
        )}
      </div>
    );
  }"""),
])

modifier(P + "account/account-settings-page.tsx", [
    ("""import { ACCOUNT_EMAIL_SECTION_ID, StaffTeamSection } from "../staff/staff-team-section";
""", """import { ACCOUNT_EMAIL_SECTION_ID, StaffTeamSection } from "../staff/staff-team-section";
import { failureKey } from "../staff/staff-errors";
"""),
    ("""  const [loadFailed, setLoadFailed] = useState(false);
""", """  /** Rang 64 (D362, R-4) — la phrase de l'échec de lecture : la panne, ou le refus du serveur. */
  const [loadFailure, setLoadFailure] = useState<string | null>(null);
"""),
    ("""      .catch(() => {
        if (cancelled) return;
        // Échec de LECTURE : on n'affiche pas le formulaire de demande, sinon
        // on proposerait de re-soumettre à quelqu'un qui a peut-être déjà une
        // demande en cours — et la soumission taperait dans l'index unique.
        setLoadFailed(true);""", """      .catch((cause: unknown) => {
        if (cancelled) return;
        // Échec de LECTURE : on n'affiche pas le formulaire de demande, sinon
        // on proposerait de re-soumettre à quelqu'un qui a peut-être déjà une
        // demande en cours — et la soumission taperait dans l'index unique.
        setLoadFailure(failureKey(cause, "account.ui.deletion.loadFailed"));"""),
    ("""      ) : loadFailed ? (
        <Banner kind="ko" text={t("account.ui.deletion.loadFailed")} />""", """      ) : loadFailure !== null ? (
        <Banner kind="ko" text={t(loadFailure)} />"""),
])

# ── les deux catalogues ──
ANCRE = '''      "errors": {
        "sessionEnded":'''
for langue, textes in [
    ("fr", ("Écran non disponible", "Votre profil ne permet pas d'ouvrir cet écran.", "Retour au tableau de bord", "Non permis")),
    ("ar", ("شاشة غير متاحة", "ملفك الشخصي لا يسمح بفتح هذه الشاشة.", "العودة إلى لوحة القيادة", "غير مسموح")),
]:
    titre, corps, retour, court = textes
    bloc = f'''      "denied": {{
        "title": "{titre}",
        "body": "{corps}",
        "back": "{retour}",
        "short": "{court}"
      }},
'''
    modifier(f"packages/i18n/messages/{langue}.json", [(ANCRE, bloc + ANCRE)])
for p, count in modifies:
    print(p, count)
print(len(modifies), "fichier(s) traités")
