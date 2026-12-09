// Rang 78 (D376, MFA-4, S-481, S-483, R-4, R-5, R-8) — LA PAGE DE CONNEXION qui ROUTE sur l'union du login : une session passe comme avant, un DÉFI ouvre l'étape MFA rendue PAR la page (aucune route neuve).
//
// Ce que la page mesure ici, de bout en bout dans l'application (`AppProviders` + `AppRoutes`, un `MemoryRouter`) :
//  · un défi n'ouvre AUCUNE session et ne quitte pas `/auth/connexion` ; le formulaire du mot de passe disparaît (le mot de passe n'est plus tenu) ;
//  · R-8 : après `confirm`, la page de connexion — fermée à une session ouverte (D148) — NE PART PAS : les dix codes restent à l'écran jusqu'à « Je les ai notés » ; alors seulement on est sous `/admin` ;
//  · S-483 : sur la page ARABE, l'étape est en français, `lang=fr` `dir=ltr` ;
//  · R-4 / R-5 : drapeau fermé, un administrateur (une session) et un PRO passent comme avant, sans étape MFA.
// ⚠ Libellés : `messages` (le formulaire) et `ADMIN_TEXTS` (l'étape) — jamais recopiés. Les valeurs d'essai ne sont celles d'aucun compte. Verdicts natifs (D352).
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import { AuthErrorCode } from "@zwadj/types";
import { AppProviders, AppRoutes } from "../App";
import { initI18n } from "../i18n";
import { ADMIN_TEXTS } from "../admin/admin-texts";
import { ApiError, type AuthClient } from "../lib/auth-client";
import { LOGIN_PATH, ADMIN_PATH, DASHBOARD_PATH } from "../routes";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { makeAdminServerDouble } from "../test-support/admin-doubles";
import { makeAuthDouble, makeReferentialsDouble, makeVenueClientDouble } from "../test-support/client-doubles";

initI18n();
afterEach(async () => {
  cleanup();
  if (i18next.language !== "fr") await act(async () => void (await i18next.changeLanguage("fr")));
});

const T = ADMIN_TEXTS.mfa;
const LOGIN = messages.fr.auth.ui.login;
const ADMIN = { id: "admin-1", email: "admin@example.dz", role: "ADMIN", locale: "fr", emailVerified: true, firstName: null, lastName: null, phone: null, hasPassword: true, hasGoogle: false, proProfile: null } as const;
const PRO = { ...ADMIN, id: "pro-1", email: "pro@example.dz", role: "PRO", proProfile: { businessName: "Salle El Ryad", phone: "+213551234567", phone2: null, notifyByEmail: true, notifyBySms: false } } as const;
const JETON = "J".repeat(43);
const CLE = "WXYZ 2345 6ABC DEFG HJKM NPQR STUV 7234";
const LIEN = "otpauth://totp/Zwadj:admin%40exemple.dz?secret=WXYZ23456ABCDEFGHJKMNPQRSTUV7234&issuer=Zwadj";
const DIX_CODES = ["K7M2-9XQ4", "PN3R-6TWD", "HB8F-2ZJ5", "C4VG-7LSA", "Y9DE-3KMN", "W5QP-8RTB", "J2XH-4FGC", "N6ZA-9VLD", "T3BS-5MPE", "R8KW-2HYQ"];
const DEFI = (purpose: "VERIFY" | "ENROLL") => ({ mfaRequired: true, purpose, challengeToken: JETON });

function Chemin() {
  return <output data-testid="chemin">{useLocation().pathname}</output>;
}

function monter(surcharges: Record<string, unknown>) {
  const client = makeAuthDouble({
    bootstrap: vi.fn().mockResolvedValue(null),
    verifyMfa: vi.fn().mockResolvedValue({ accessToken: "jeton-d-acces-d-essai", user: ADMIN }),
    enrollStart: vi.fn().mockResolvedValue({ secret: CLE, otpauthUrl: LIEN }),
    enrollConfirm: vi.fn().mockResolvedValue({ accessToken: "jeton-d-acces-d-essai", user: ADMIN, backupCodes: DIX_CODES }),
    ...surcharges
  } as unknown as Partial<AuthClient>);
  const rendu = render(
    <MemoryRouter initialEntries={[LOGIN_PATH]}>
      <AppProviders client={client} adminClient={makeAdminServerDouble().client} venues={makeVenueClientDouble(null, { listMine: vi.fn().mockResolvedValue([]) })} referentials={makeReferentialsDouble()}>
        <Chemin />
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
  const chemin = () => rendu.container.querySelector('[data-testid="chemin"]')?.textContent ?? "";
  return { client: client as unknown as Record<string, ReturnType<typeof vi.fn>>, chemin, ...rendu };
}

async function seConnecter(libelles: { email: string; password: string; submit: string } = LOGIN) {
  const email = (await elementAttendu(() => screen.queryByLabelText(libelles.email, { exact: true }))) as HTMLInputElement;
  fireEvent.change(email, { target: { value: "admin@example.dz" } });
  const motDePasse = elementPresent(() => screen.queryByLabelText(libelles.password, { exact: true }) as HTMLInputElement | null);
  fireEvent.change(motDePasse, { target: { value: "Motdepasse-d-essai1" } });
  await act(async () => {
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: libelles.submit })));
  });
}

async function saisir(libelle: string, saisie: string) {
  const champ = await elementAttendu(() => screen.queryByLabelText(libelle) as HTMLInputElement | null);
  fireEvent.change(champ, { target: { value: saisie } });
  await act(async () => {
    fireEvent.submit(champ.closest("form") as HTMLFormElement);
  });
}

describe("LoginPage — un DÉFI ouvre l'étape MFA, une session passe comme avant", () => {
  it("MF-1 — un défi VERIFY : l'étape du code est rendue, la page reste `/auth/connexion`, le formulaire du mot de passe a DISPARU, aucune session n'est ouverte", async () => {
    const { chemin, client } = monter({ login: vi.fn().mockResolvedValue(DEFI("VERIFY")) });
    await seConnecter();
    await elementAttendu(() => screen.queryByRole("region", { name: T.regionLabel }));
    expect(chemin()).toBe(LOGIN_PATH);
    expect(screen.queryByLabelText(LOGIN.password, { exact: true })).toBeNull();
    expect(client.login).toHaveBeenCalledTimes(1);
    expect(client.verifyMfa).not.toHaveBeenCalled();
  });

  it("un code accepté : `verifyMfa` reçoit le jeton ET le code, et on arrive SOUS `/admin` (la destination suit le rôle)", async () => {
    const { chemin, client } = monter({ login: vi.fn().mockResolvedValue(DEFI("VERIFY")) });
    await seConnecter();
    await saisir(T.verify.codeLabel, "123456");
    await waitFor(() => expect(chemin()).toBe(ADMIN_PATH));
    expect(client.verifyMfa).toHaveBeenCalledWith({ challengeToken: JETON, code: "123456" });
  });

  it("MF-10 — un code refusé : le texte du refus, la page ne bouge pas", async () => {
    const { chemin } = monter({ login: vi.fn().mockResolvedValue(DEFI("VERIFY")), verifyMfa: vi.fn().mockRejectedValue(new ApiError(401, AuthErrorCode.MFA_INVALID, undefined)) });
    await seConnecter();
    await saisir(T.verify.codeLabel, "123456");
    const alerte = await elementAttendu(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.verify.refused);
    expect(chemin()).toBe(LOGIN_PATH);
  });

  it("MF-14 — « Revenir à la connexion » rend le FORMULAIRE, mot de passe VIDÉ ; le défi est oublié : un nouvel envoi rappelle `login`", async () => {
    const { client } = monter({ login: vi.fn().mockResolvedValue(DEFI("VERIFY")) });
    await seConnecter();
    await elementAttendu(() => screen.queryByRole("region", { name: T.regionLabel }));
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.backToLogin })));
    const motDePasse = (await elementAttendu(() => screen.queryByLabelText(LOGIN.password, { exact: true }))) as HTMLInputElement;
    expect(motDePasse.value).toBe("");
    expect(screen.queryByRole("region", { name: T.regionLabel })).toBeNull();
    await seConnecter();
    expect(client.login).toHaveBeenCalledTimes(2);
  });

  it("R-8 de bout en bout — l'inscription : après `confirm` la page NE PART PAS (les dix codes sont à l'écran, `/auth/connexion`) ; « Je les ai notés » mène sous `/admin` et les codes ne sont plus dans le document", async () => {
    const { chemin, client } = monter({ login: vi.fn().mockResolvedValue(DEFI("ENROLL")) });
    await seConnecter();
    await saisir(T.enroll.codeLabel, "ENR0-LL42");
    await saisir(T.enroll.firstCodeLabel, "123456");
    const noter = await elementAttendu(() => screen.queryByRole("button", { name: T.codes.acknowledge }));
    expect(Array.from(document.querySelectorAll("li")).map((l) => l.textContent)).toEqual(DIX_CODES);
    expect(chemin()).toBe(LOGIN_PATH);
    expect(client.enrollConfirm).toHaveBeenCalledWith({ challengeToken: JETON, code: "123456" });
    await act(async () => {
      fireEvent.click(noter);
    });
    await waitFor(() => expect(chemin()).toBe(ADMIN_PATH));
    for (const code of DIX_CODES) expect(document.body.innerHTML.includes(code), code).toBe(false);
  });

  it("S-483 (MF-18) — sur la page ARABE, l'étape reste en FRANÇAIS, `lang=fr` `dir=ltr`, alors que la page est en RTL", async () => {
    await act(async () => void (await i18next.changeLanguage("ar")));
    expect(document.documentElement.dir).toBe("rtl");
    const AR = messages.ar.auth.ui.login;
    monter({ login: vi.fn().mockResolvedValue(DEFI("VERIFY")) });
    await seConnecter({ email: AR.email, password: AR.password, submit: AR.submit });
    const region = await elementAttendu(() => screen.queryByRole("region", { name: T.regionLabel }));
    expect(region.getAttribute("lang")).toBe("fr");
    expect(region.getAttribute("dir")).toBe("ltr");
    expect(document.documentElement.dir).toBe("rtl");
    expect(elementPresent(() => screen.queryByRole("heading", { level: 1, name: T.verify.title })).tagName).toBe("H1");
  });

  it("R-5 — un PRO passe comme avant : AUCUNE étape MFA, il arrive au tableau de bord", async () => {
    const { chemin, client } = monter({ login: vi.fn().mockResolvedValue({ accessToken: "jeton-d-acces-d-essai", user: PRO }) });
    await seConnecter();
    await waitFor(() => expect(chemin()).toBe(DASHBOARD_PATH));
    expect(screen.queryByRole("region", { name: T.regionLabel })).toBeNull();
    expect(client.verifyMfa).not.toHaveBeenCalled();
  });

  it("R-4 — drapeau FERMÉ : un administrateur reçoit une SESSION, passe comme avant sous `/admin`, sans étape MFA", async () => {
    const { chemin, client } = monter({ login: vi.fn().mockResolvedValue({ accessToken: "jeton-d-acces-d-essai", user: ADMIN }) });
    await seConnecter();
    await waitFor(() => expect(chemin()).toBe(ADMIN_PATH));
    expect(screen.queryByRole("region", { name: T.regionLabel })).toBeNull();
    expect(client.verifyMfa).not.toHaveBeenCalled();
    expect(client.enrollStart).not.toHaveBeenCalled();
  });

  it("un refus ordinaire du login (mauvais mot de passe) garde son comportement : le message du formulaire, aucune étape MFA", async () => {
    monter({ login: vi.fn().mockRejectedValue(new ApiError(401, AuthErrorCode.INVALID_CREDENTIALS, "auth.errors.invalidCredentials")) });
    await seConnecter();
    const alerte = await elementAttendu(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(messages.fr.auth.errors.invalidCredentials);
    expect(screen.queryByRole("region", { name: T.regionLabel })).toBeNull();
  });
});
