// Tests de la vue compte CLIENT (Lot A11b). On ne re-teste pas ici ce qu'A11a
// couvre déjà (AccountMenu, initialsOf, les trois états de suppression) : ce
// qui est propre au Client, et testé, c'est
//  - le profil porté par `User` et NON par un ProProfile ;
//  - la garde de session, première page protégée du site client ;
//  - le cas Google-only, qui est ICI l'état par défaut d'une part réelle des
//    comptes (tout compte créé via « Continuer avec Google »).
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { messages } from "@zwadj/i18n";
import type { AccountClient } from "@zwadj/api-client";
import { DEFAULT_PHONE_COUNTRY, PHONE_COUNTRIES, type AuthUserDTO } from "@zwadj/types";
import { AuthProvider } from "../../lib/auth/auth-context";
import type { AuthClient } from "../../lib/auth/auth-client";
import { AccountSettingsView } from "./account-settings-view";

const USER: AuthUserDTO = {
  id: "u1",
  email: "aya@example.dz",
  role: "CLIENT",
  locale: "fr",
  emailVerified: true,
  firstName: "Aya",
  lastName: "Boudiaf",
  phone: null,
  hasPassword: true,
  hasGoogle: false,
  proProfile: null
};

function makeAuth(user: AuthUserDTO | null): AuthClient {
  return {
    bootstrap: vi.fn().mockResolvedValue(user),
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    register: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    me: vi.fn().mockResolvedValue(user),
    authedRequest: vi.fn().mockResolvedValue(user),
    getAccessToken: () => "token"
  } as unknown as AuthClient;
}

function makeClient(overrides: Partial<AccountClient> = {}): AccountClient {
  return {
    updateProfile: vi.fn().mockResolvedValue(USER),
    changeEmail: vi.fn().mockResolvedValue({ status: "pending_verification", pendingEmail: "neuf@example.dz" }),
    changePassword: vi.fn().mockResolvedValue(undefined),
    getDeletionRequest: vi.fn().mockResolvedValue(null),
    requestDeletion: vi.fn(),
    cancelDeletion: vi.fn(),
    reloadUser: vi.fn().mockResolvedValue(USER),
    ...overrides
  };
}

// ⛔ D378 (rang 80) — LES TROIS CHARGEMENTS DE LA PAGE S'ATTENDENT, ILS NE SE DEVINENT PAS.
// La vue monte TROIS composants qui chargent en arrière-plan : « Mes réservations » (`BookingsSection`),
// « Mes rendez-vous » (`VisitBookingsSection`) et la suppression (`DeletionSection`). Aucun test de ce
// fichier ne les attendait : un test qui finissait sur une assertion synchrone laissait leurs `setState`
// tomber APRÈS sa dernière ligne — dans le crochet de la garde console, qui y lisait un « not wrapped
// in act(...) » (mesuré : 1 passe sur 20 sous charge, 0 sur 18 au repos ; D377 l'avait vu rougir).
// ⚠ On attend l'ÉVÉNEMENT (les trois textes « chargement » ont disparu), pas un délai. Les textes viennent du
// CATALOGUE, jamais recopiés (D209-6). Ce crochet est enregistré APRÈS le nettoyage de RTL : vitest rejoue les
// `afterEach` en ordre inverse, il passe donc AVANT le démontage — ce que la mesure de `docs/preuves/D378/`
// vérifie par un double de serveur LENT (sans lui, les mêmes tests émettent leurs avertissements à coup sûr).
const TEXTES_DE_CHARGEMENT = [
  messages.fr.account.ui.bookings.loading,
  messages.fr.account.ui.visits.loading,
  messages.fr.common.loading
];

async function chargementsTermines() {
  await waitFor(() => {
    for (const texte of TEXTES_DE_CHARGEMENT) expect(screen.queryByText(texte)).toBeNull();
  });
}

afterEach(async () => {
  await chargementsTermines();
});

// ⛔ D380 (rang 82, R-4) — L'ATTENTE DE D378 COMMENÇAIT TROP TARD : ELLE EST AUSSI AU DÉBUT DU TEST.
// MESURÉ (docs/preuves/D380/mesure-avant/) : 1 passe rouge sur 200 du fichier seul, cinq avertissements (2 `BookingsSection`,
// 2 `VisitBookingsSection`, 1 `DeletionSection`) sous le test « un premier chiffre refusé reste SEUL » — un test qui finit sur des
// événements synchrones juste après `findByLabelText`. Les trois sections ne démarrent leurs lectures qu'au MONTAGE de la page,
// APRÈS la session hydratée : leurs `setState` peuvent tomber dans l'écart entre la fin du test et le démarrage du `afterEach`
// ci-dessus (INFÉRENCE, non démontrée). On attend donc AUSSI avant le corps du test : le titre de la section de suppression est
// là (sans lui, « les textes de chargement ont disparu » serait vrai AVANT que la page n'existe), puis les trois textes de
// chargement ont disparu. Pas d'`act` vide, pas de délai, pas de plafond ; `afterEach` conservé. Sans utilisateur (garde de
// session, la page ne s'affiche jamais) il n'y a rien à attendre : le test appelle `monterVue`.
async function pageStabilisee() {
  await screen.findByRole("heading", { name: messages.fr.account.ui.deletion.title });
  await chargementsTermines();
}

// Le montage seul, SYNCHRONE : le test « anonyme » l'appelle directement — rendre la main avant sa première attente laisserait
// le `bootstrap` de `AuthProvider` répondre hors `act` (mesuré : un avertissement `AuthProvider` dès la première passe).
function monterVue(client: AccountClient, user: AuthUserDTO | null) {
  const auth = makeAuth(user);
  return {
    auth,
    ...render(
      <NextIntlClientProvider locale="fr" messages={messages.fr}>
        <AuthProvider client={auth}>
          <AccountSettingsView client={client} />
        </AuthProvider>
      </NextIntlClientProvider>
    )
  };
}

async function renderView(client: AccountClient, user: AuthUserDTO = USER) {
  const rendu = monterVue(client, user);
  await pageStabilisee();
  return rendu;
}

describe("garde de session — première page protégée du site client", () => {
  it("anonyme : pas de formulaire, un lien de connexion", async () => {
    monterVue(makeClient(), null);
    expect(await screen.findByText(/Connectez-vous pour accéder/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Prénom")).not.toBeInTheDocument();
  });
});

describe("profil CLIENT — porté par User, pas par un ProProfile", () => {
  it("affiche prénom/nom/téléphone, et AUCUN champ d'établissement", async () => {
    await renderView(makeClient());
    expect(await screen.findByLabelText("Prénom")).toHaveValue("Aya");
    expect(screen.getByLabelText("Nom")).toHaveValue("Boudiaf");
    expect(screen.getByLabelText("Téléphone (facultatif)")).toBeInTheDocument();
    // Ces deux-là sont réservés au pro : les voir ici signifierait qu'on a
    // recopié l'écran Pro sans le retailler.
    expect(screen.queryByLabelText("Nom de l'établissement")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Second téléphone (facultatif)")).not.toBeInTheDocument();
  });

  it("téléphone vidé ⇒ null EXPLICITE (il est facultatif à l'inscription client)", async () => {
    const client = makeClient();
    await renderView(client, { ...USER, phone: "+213770000001" });

    fireEvent.change(await screen.findByLabelText("Téléphone (facultatif)"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() =>
      expect(client.updateProfile).toHaveBeenCalledWith({ firstName: "Aya", lastName: "Boudiaf", phone: null })
    );
  });
});

describe("mot de passe — le compte Google-only est ici le cas COURANT (D42)", () => {
  it("hasPassword=false : « Définir », deux champs, aucun « Mot de passe actuel »", async () => {
    await renderView(makeClient(), { ...USER, hasPassword: false, hasGoogle: true });
    expect(await screen.findByRole("heading", { name: "Définir un mot de passe" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Mot de passe actuel")).not.toBeInTheDocument();
  });

  it("mode « définir » : currentPassword absent du corps, session rechargée via /me", async () => {
    const client = makeClient();
    const { auth } = await renderView(client, { ...USER, hasPassword: false, hasGoogle: true });

    fireEvent.change(await screen.findByLabelText("Nouveau mot de passe"), { target: { value: "Motdepasse1" } });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), { target: { value: "Motdepasse1" } });
    fireEvent.click(screen.getByRole("button", { name: "Définir le mot de passe" }));

    await waitFor(() => expect(client.changePassword).toHaveBeenCalledWith({ newPassword: "Motdepasse1" }));
    // `refreshUser()` du contexte client passe par `api.me()`.
    await waitFor(() => expect(auth.me).toHaveBeenCalled());
    expect(await screen.findByText(/soit avec Google, soit avec votre email/)).toBeInTheDocument();
  });
});

describe("suppression — pas de promesse d'archivage côté client", () => {
  it("les conséquences sont affichées, mais RIEN sur des salles conservées", async () => {
    await renderView(makeClient());
    expect(await screen.findByRole("button", { name: "Demander la suppression" })).toBeInTheDocument();
    // Un client n'a pas de salle : lui promettre qu'elles sont conservées
    // serait incompréhensible.
    expect(screen.queryByText(/conservées en archive/)).not.toBeInTheDocument();
  });
});

// ══ RANG 32 (D325) — le téléphone du compte client est le champ PARTAGÉ ═══════════════════════════════════════════════
describe("profil CLIENT — le téléphone (facultatif) est le champ partagé : mobile seulement", () => {
  const PAYS = PHONE_COUNTRIES[DEFAULT_PHONE_COUNTRY];
  const FR_PHONE = messages.fr.common.phone;

  it("un numéro enregistré s'affiche en chiffres NATIONAUX, l'indicatif et le drapeau devant", async () => {
    await renderView(makeClient(), { ...USER, phone: "+213770000001" });
    const champ = (await screen.findByLabelText("Téléphone (facultatif)")) as HTMLInputElement;
    expect(champ.value).toBe("770000001");
    expect(screen.getByRole("img", { name: `${FR_PHONE.country[DEFAULT_PHONE_COUNTRY]}, ${PAYS.dialCode}` })).toBeInTheDocument();
  });

  it("⚠ LE FORMAT ENVOYÉ N'A PAS CHANGÉ : l'indicatif puis les chiffres saisis", async () => {
    const client = makeClient();
    await renderView(client);
    fireEvent.change(await screen.findByLabelText("Téléphone (facultatif)"), { target: { value: "0770 00 00 01" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() =>
      expect(client.updateProfile).toHaveBeenCalledWith({ firstName: "Aya", lastName: "Boudiaf", phone: `${PAYS.dialCode}770000001` })
    );
  });

  it("⚠ un premier chiffre refusé reste SEUL avec son message — un fixe ne se tape pas", async () => {
    await renderView(makeClient());
    const champ = (await screen.findByLabelText("Téléphone (facultatif)")) as HTMLInputElement;
    for (const caractere of "0212") fireEvent.change(champ, { target: { value: champ.value + caractere } });
    expect(champ.value).toBe("0");
    expect(screen.getByRole("alert")).toHaveTextContent(FR_PHONE.leadingDigit[DEFAULT_PHONE_COUNTRY]);
  });

  it("un numéro INCOMPLET est refusé par le schéma partagé : aucun appel", async () => {
    const client = makeClient();
    await renderView(client);
    const champ = (await screen.findByLabelText("Téléphone (facultatif)")) as HTMLInputElement;
    for (const caractere of PAYS.leadingDigits.charAt(0) + "12") fireEvent.change(champ, { target: { value: champ.value + caractere } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByText(messages.fr.auth.validation.phoneInvalid)).toBeInTheDocument();
    expect(client.updateProfile).not.toHaveBeenCalled();
  });
});
