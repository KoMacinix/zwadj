// App Pro : SPA react-router. Les slugs /auth/verification-email et
// /auth/reinitialisation sont des CONTRATS (liens d'email, Lot 0/4 — PRO_URL
// sans préfixe de locale) ; les autres slugs suivent la même convention que
// le site client. Providers et Routes sont exportés séparément pour les tests
// (MemoryRouter côté jsdom, BrowserRouter en prod).
//
// Lot A5 : `/` n'était plus le tableau de bord placeholder (D24) mais la liste
// des salles. Lot UIP-A le REPREND : le top panel annonce cinq entrées, dont
// « Tableau de bord » en premier et « Ma salle / Mes salles » en second — la
// table de routes suit donc la navigation, `/` redevient le tableau de bord et
// la liste passe à `/salles`.
//
// ⚠ DETTE FERMÉE : `/salles` n'était PAS une route déclarée. Elle tombait sur
// le `<Route path="*">` et redirigeait silencieusement vers `/`. La spec e2e A5
// la listait pourtant déjà (« mes salles », `/salles`) : elle mesurait un
// rechargement qui n'atteignait jamais l'écran nommé.
//
// ⚠ `/salles/:id/calendrier` DISPARAÎT. Son calendrier devient l'entrée
// « Calendrier », ses demandes et ses visites l'entrée « Demandes », ses devis
// le corps du tableau de bord. Aucune de ces trois surfaces n'était atteignable
// autrement qu'en ouvrant une salle.
//
// Les clients du domaine venue sont fournis une fois pour toute la zone
// protégée, et restent injectables pour les tests.
import { Navigate, Route, Routes, BrowserRouter } from "react-router";
import { AuthProvider } from "./auth/auth-context";
import type { AuthClient } from "./lib/auth-client";
import type { AdminClient, BookingsProClient, ProClientsClient, ReferentialsClient, QuotesClient, ServicesClient, StaffClient, VenueProClient, VenuePublicationClient } from "@zwadj/api-client";
import { LoginPage } from "./auth/login-page";
import { RegisterPage } from "./auth/register-page";
import { ForgotPage, ResetPage, VerifyEmailPage } from "./auth/recovery-pages";
import { RedirectIfSession, RequireProSession } from "./auth/require-pro";
import { RequireAdminSession } from "./auth/require-admin";
import { AdminClientProvider } from "./admin/admin-client-context";
import { AdminShell } from "./admin/admin-shell";
import { DeletionRequestsPage } from "./admin/deletion-requests-page";
import { VenueQueuePage } from "./admin/venue-queue-page";
import { VenueReviewPage } from "./admin/venue-review-page";
import { VenueProvider } from "./venues/venue-client-context";
import { ProVenuesProvider } from "./shell/pro-venues-context";
import { WalkinDraftProvider } from "./dashboard/walkin-draft-context";
import { StaffLayerProvider } from "./staff/staff-layer-context";
import { StaffScreen } from "./staff/staff-access-view";
import { AccountSettingsPage } from "./account/account-settings-page";
import { VenueListPage } from "./venues/venue-list-page";
import { CreateVenuePage } from "./venues/create-venue-page";
import { EditVenuePage } from "./venues/edit-venue-page";
import { DashboardPage } from "./dashboard/dashboard-page";
import { RequestsPage } from "./venues/requests-page";
import { CalendarPage } from "./venues/calendar-page";
import { BookingsPage } from "./venues/bookings-page";
import { ACCOUNT_PATH, ADMIN_DELETIONS_PATH, ADMIN_PATH, ADMIN_VENUE_PATH_PATTERN, BOOKINGS_PATH, CALENDAR_PATH, DASHBOARD_PATH, FORGOT_PASSWORD_PATH, LOGIN_PATH, NEW_VENUE_PATH, REGISTER_PATH, REQUESTS_PATH, RESET_PASSWORD_PATH, VENUE_PATH_PATTERN, VENUES_PATH, VERIFY_EMAIL_PATH } from "./routes";

export function AppProviders({
  children,
  client,
  venues,
  referentials,
  bookingsPro,
  servicesClient,
  quotesClient,
  clientsClient,
  adminClient,
  publicationClient,
  staffClient
}: {
  children: React.ReactNode;
  client?: AuthClient;
  /** Injectables pour les tests (comme `client` pour l'auth). */
  venues?: VenueProClient;
  referentials?: ReferentialsClient;
  bookingsPro?: BookingsProClient;
  servicesClient?: ServicesClient;
  quotesClient?: QuotesClient;
  /** Rang 41 (D336) — le client des fiches client (`/pro/clients`). */
  clientsClient?: ProClientsClient;
  /** ADM-2 (D350) — le client de l'ADMINISTRATION (`/admin`). */
  adminClient?: AdminClient;
  /** ADM-2 (D350) — le client de lecture du refus par le pro (`GET /pro/venues/:id/publication`). */
  publicationClient?: VenuePublicationClient;
  /** Rang 61 (D359, L36-4a) — le client de la COUCHE DU PERSONNEL (`/pro/staff`). Sans lui, le vrai client, bâti sur la session (S-309) ; les tests de l'app Pro posent par défaut « couche éteinte » (`test-setup.ts`). */
  staffClient?: StaffClient;
}) {
  return (
    <AuthProvider client={client}>
      {/* Rang 61 (D359, L36-4a) — la couche du personnel : SOUS AuthProvider (elle lit la session du compte commun et bâtit son client sur `api.authedRequest`), AU-DESSUS de tout ce qui lit
          ou garde quelque chose pour un membre (S-294). Elle ne lit RIEN avant qu'un PRO soit connecté. */}
      <StaffLayerProvider client={staffClient}>
      {/* Sous AuthProvider : le client venue se construit sur
          `api.authedRequest` et partage donc le mutex de refresh (§8). */}
      <VenueProvider
        venues={venues}
        referentials={referentials}
        bookingsPro={bookingsPro}
        servicesClient={servicesClient}
        quotesClient={quotesClient}
        clientsClient={clientsClient}
        publicationClient={publicationClient}
      >
        {/* UIP-A — la liste des salles est lue UNE FOIS pour toute la coquille :
            libellé adaptatif de la nav, sélecteur de portée et panneau gauche
            posent la même question. Trois `listMine()` au montage d'une page
            seraient trois allers-retours pour une seule réponse. */}
        {/* Rang 47 (D345) — le brouillon du parcours « Nouvelle réservation », EN MÉMOIRE, au-dessus des routes : il survit au changement d'onglet (R-1, R-2).
            Il ne lit AUCUNE liste de salles : « une seule source » de `ProVenuesProvider` tient (R-5). */}
        <ProVenuesProvider>
          <WalkinDraftProvider>
            {/* ADM-2 (D350) : le client de l'administration ne garde AUCUNE donnée — chaque écran lit à son montage (MD-ADM-10). */}
            <AdminClientProvider client={adminClient}>{children}</AdminClientProvider>
          </WalkinDraftProvider>
        </ProVenuesProvider>
      </VenueProvider>
      </StaffLayerProvider>
    </AuthProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {/* ⚠ Les trois POINTS D'ENTRÉE sont fermés à une session ouverte : un pro
          connecté qui tapait `/auth/connexion` voyait le formulaire et pouvait se
          reconnecter par-dessus lui-même. */}
      <Route
        path={LOGIN_PATH}
        element={
          <RedirectIfSession>
            <LoginPage />
          </RedirectIfSession>
        }
      />
      <Route
        path={REGISTER_PATH}
        element={
          <RedirectIfSession>
            <RegisterPage />
          </RedirectIfSession>
        }
      />
      <Route
        path={FORGOT_PASSWORD_PATH}
        element={
          <RedirectIfSession>
            <ForgotPage />
          </RedirectIfSession>
        }
      />
      {/* ⚠ Ces DEUX-LÀ restent ouvertes, et ce n'est pas un oubli : elles
          consomment un jeton reçu par e-mail. La vérification d'adresse est même
          atteinte APRÈS un changement d'e-mail, donc en étant connecté — la
          fermer casserait le parcours qu'elle sert. */}
      <Route path={RESET_PASSWORD_PATH} element={<ResetPage />} />
      <Route path={VERIFY_EMAIL_PATH} element={<VerifyEmailPage />} />
      <Route
        path={DASHBOARD_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="nav.dashboard">
              <DashboardPage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      <Route
        path={REQUESTS_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="nav.requests">
              <RequestsPage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      <Route
        path={CALENDAR_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="nav.calendar">
              <CalendarPage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      <Route
        path={BOOKINGS_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="nav.bookings">
              <BookingsPage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      <Route
        path={ACCOUNT_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="menu.settings">
              <AccountSettingsPage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      {/* UIP-A — la liste, désormais DÉCLARÉE. */}
      <Route
        path={VENUES_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="nav.venues">
              <VenueListPage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      {/* STATIQUE AVANT PARAM : sans cet ordre, /salles/nouvelle serait capté
          par /salles/:id et partirait chercher une salle d'id « nouvelle ». */}
      <Route
        path={NEW_VENUE_PATH}
        element={
          <RequireProSession>
            <StaffScreen entry="menu.addVenue">
              <CreateVenuePage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      <Route
        path={VENUE_PATH_PATTERN}
        element={
          <RequireProSession>
            <StaffScreen entry="nav.venues">
              <EditVenuePage />
            </StaffScreen>
          </RequireProSession>
        }
      />
      {/* ADM-2 (D350, D-1) — la section d'ADMINISTRATION : un ADMIN y entre, un PRO ou un CLIENT y lit un refus explicite, un anonyme est renvoyé à la connexion (`RequireAdminSession`). */}
      <Route
        path={ADMIN_PATH}
        element={
          <RequireAdminSession>
            <AdminShell>
              <VenueQueuePage />
            </AdminShell>
          </RequireAdminSession>
        }
      />
      <Route
        path={ADMIN_DELETIONS_PATH}
        element={
          <RequireAdminSession>
            <AdminShell>
              <DeletionRequestsPage />
            </AdminShell>
          </RequireAdminSession>
        }
      />
      <Route
        path={ADMIN_VENUE_PATH_PATTERN}
        element={
          <RequireAdminSession>
            <AdminShell>
              <VenueReviewPage />
            </AdminShell>
          </RequireAdminSession>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </BrowserRouter>
  );
}
