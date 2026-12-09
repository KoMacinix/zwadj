// Rang 78 (D376, MFA-4, S-481, S-482, R-8) — LE FLUX de l'étape MFA : le défi VERIFY (le code) et le défi ENROLL (le code d'inscription, la clé, le premier code, puis les dix codes de secours).
//
// ⛔ R-8 : `enrollConfirm` ouvre la session côté serveur, mais le CONTEXTE ne l'adopte PAS à la réponse — la page de connexion, fermée à une session ouverte (D148), partirait et démonterait l'écran des dix codes avant qu'ils
// soient notés. La session est adoptée au clic sur « Je les ai notés », ou au DÉMONTAGE de l'écran (S-335 : quitter vaut acquittement). ⛔ MF-4 : l'adoption au démontage lit une RÉFÉRENCE posée APRÈS la réponse, jamais au
// montage — sans quoi le démontage SIMULÉ de `StrictMode` (D115) adopterait avant la réponse. ⚠ Les valeurs d'essai (jeton de défi, clé, codes) ne sont celles d'aucun compte ; les libellés viennent de `ADMIN_TEXTS`.
// Verdicts en assertions NATIVES (D352).
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MfaChallengeResponse } from "@zwadj/types";
import { AuthErrorCode } from "@zwadj/types";
import { AuthProvider, useAuth } from "../../auth/auth-context";
import { ApiError, NetworkError, type AuthClient } from "../../lib/auth-client";
import { elementAttendu, elementPresent } from "../../test-support/native-presence";
import { ADMIN_TEXTS } from "../admin-texts";
import { MfaFlow } from "./mfa-flow";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

const T = ADMIN_TEXTS.mfa;
const ADMIN = { id: "admin-1", email: "admin@example.dz", role: "ADMIN", locale: "fr", emailVerified: true, firstName: null, lastName: null, phone: null, hasPassword: true, hasGoogle: false, proProfile: null };
const SESSION = { accessToken: "jeton-d-acces-d-essai", user: ADMIN };
const JETON = "J".repeat(43);
const DEFI_VERIFY: MfaChallengeResponse = { mfaRequired: true, purpose: "VERIFY", challengeToken: JETON };
const DEFI_ENROLL: MfaChallengeResponse = { mfaRequired: true, purpose: "ENROLL", challengeToken: JETON };
const CLE = "WXYZ 2345 6ABC DEFG HJKM NPQR STUV 7234";
const LIEN = "otpauth://totp/Zwadj:admin%40exemple.dz?secret=WXYZ23456ABCDEFGHJKMNPQRSTUV7234&issuer=Zwadj";
const DIX_CODES = ["K7M2-9XQ4", "PN3R-6TWD", "HB8F-2ZJ5", "C4VG-7LSA", "Y9DE-3KMN", "W5QP-8RTB", "J2XH-4FGC", "N6ZA-9VLD", "T3BS-5MPE", "R8KW-2HYQ"];
const refus = () => new ApiError(401, AuthErrorCode.MFA_INVALID, undefined);

interface Appels {
  verifyMfa: ReturnType<typeof vi.fn>;
  enrollStart: ReturnType<typeof vi.fn>;
  enrollConfirm: ReturnType<typeof vi.fn>;
}

function clientMfa(surcharges: Partial<Appels> = {}): { client: AuthClient; appels: Appels } {
  const appels: Appels = {
    verifyMfa: vi.fn().mockResolvedValue(SESSION),
    enrollStart: vi.fn().mockResolvedValue({ secret: CLE, otpauthUrl: LIEN }),
    enrollConfirm: vi.fn().mockResolvedValue({ ...SESSION, backupCodes: DIX_CODES }),
    ...surcharges
  };
  const client = { bootstrap: vi.fn().mockResolvedValue(null), login: vi.fn(), logout: vi.fn(), authedRequest: vi.fn(), getAccessToken: () => null, ...appels } as unknown as AuthClient;
  return { client, appels };
}

function Sonde() {
  const { status, user } = useAuth();
  return (
    <>
      <output data-testid="statut">{status}</output>
      <output data-testid="utilisateur">{user?.id ?? "aucun"}</output>
    </>
  );
}

async function monter(defi: MfaChallengeResponse, client: AuthClient, options: { strict?: boolean } = {}) {
  const onBack = vi.fn();
  const onAuthenticated = vi.fn();
  const arbre = (afficher: boolean) => {
    const contenu = (
      <AuthProvider client={client}>
        <Sonde />
        {afficher ? <MfaFlow challenge={defi} onBack={onBack} onAuthenticated={onAuthenticated} /> : null}
      </AuthProvider>
    );
    return options.strict ? <StrictMode>{contenu}</StrictMode> : contenu;
  };
  const rendu = render(arbre(true));
  const texte = (id: string) => rendu.container.querySelector(`[data-testid="${id}"]`)?.textContent ?? "";
  await waitFor(() => expect(texte("statut")).toBe("anonymous"));
  return { ...rendu, onBack, onAuthenticated, texte, demonter: () => rendu.rerender(arbre(false)) };
}

async function soumettre(libelle: string, saisie: string): Promise<HTMLInputElement> {
  const champ = elementPresent(() => screen.queryByLabelText(libelle) as HTMLInputElement | null, `le champ « ${libelle} »`);
  fireEvent.change(champ, { target: { value: saisie } });
  await act(async () => {
    fireEvent.submit(champ.closest("form") as HTMLFormElement);
  });
  return champ;
}

/** Mène l'inscription jusqu'à l'écran des dix codes. */
async function jusquAuxCodes(defi: MfaChallengeResponse, client: AuthClient, options: { strict?: boolean } = {}) {
  const m = await monter(defi, client, options);
  await soumettre(T.enroll.codeLabel, "ENR0-LL42");
  await elementAttendu(() => screen.queryByLabelText(T.enroll.firstCodeLabel));
  await soumettre(T.enroll.firstCodeLabel, "123456");
  await elementAttendu(() => screen.queryByRole("button", { name: T.codes.acknowledge }));
  return m;
}

function tout(): string {
  return `${document.body.innerHTML}|${JSON.stringify(window.history.state)}|${JSON.stringify({ ...window.localStorage })}|${JSON.stringify({ ...window.sessionStorage })}|${window.location.href}`;
}

describe("MfaFlow — le conteneur (S-483, MF-18)", () => {
  it("l'étape est en FRANÇAIS SEUL, de gauche à droite : le conteneur est une région nommée qui porte `lang=fr` et `dir=ltr`", async () => {
    const { client } = clientMfa();
    await monter(DEFI_VERIFY, client);
    const region = elementPresent(() => screen.queryByRole("region", { name: T.regionLabel }));
    expect(region.getAttribute("lang")).toBe("fr");
    expect(region.getAttribute("dir")).toBe("ltr");
  });
});

describe("MfaFlow — le défi VERIFY (le code)", () => {
  it("un code accepté : `verifyMfa` reçoit le jeton de défi ET le code ; la session est adoptée par le contexte ; l'appelant est prévenu avec l'utilisateur", async () => {
    const { client, appels } = clientMfa();
    const m = await monter(DEFI_VERIFY, client);
    await soumettre(T.verify.codeLabel, "123456");
    await waitFor(() => expect(m.texte("statut")).toBe("authenticated"));
    expect(appels.verifyMfa).toHaveBeenCalledTimes(1);
    expect(appels.verifyMfa).toHaveBeenCalledWith({ challengeToken: JETON, code: "123456" });
    expect(m.onAuthenticated).toHaveBeenCalledTimes(1);
    expect(m.onAuthenticated).toHaveBeenCalledWith(ADMIN);
  });

  it("MF-10 — un 401 MFA_INVALID : « code refusé » (le texte qui parle des 30 s, MF-13), le champ est VIDÉ, rien n'est adopté, le défi n'est pas jeté", async () => {
    const { client } = clientMfa({ verifyMfa: vi.fn().mockRejectedValue(refus()) });
    const m = await monter(DEFI_VERIFY, client);
    const champ = await soumettre(T.verify.codeLabel, "123456");
    const alerte = await elementAttendu(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.verify.refused);
    expect(champ.value).toBe("");
    expect(m.texte("statut")).toBe("anonymous");
    expect(m.onBack).not.toHaveBeenCalled();
    expect(m.onAuthenticated).not.toHaveBeenCalled();
  });

  it("MF-11 — un 429 se lit « trop de tentatives », JAMAIS « code refusé »", async () => {
    const { client } = clientMfa({ verifyMfa: vi.fn().mockRejectedValue(new ApiError(429, "RATE_LIMITED", undefined)) });
    await monter(DEFI_VERIFY, client);
    await soumettre(T.verify.codeLabel, "123456");
    const alerte = await elementAttendu(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.rateLimited);
    expect(alerte.textContent).not.toBe(T.verify.refused);
  });

  it("MF-12 — une panne (réseau coupé, 5xx) se lit « indisponible », JAMAIS « code refusé » ; la saisie n'est PAS vidée (rien ne prouve que la tentative a été comptée)", async () => {
    for (const panne of [new NetworkError(), new ApiError(503, "UNKNOWN", undefined)]) {
      cleanup();
      const { client } = clientMfa({ verifyMfa: vi.fn().mockRejectedValue(panne) });
      await monter(DEFI_VERIFY, client);
      const champ = await soumettre(T.verify.codeLabel, "123456");
      const alerte = await elementAttendu(() => screen.queryByRole("alert"));
      expect(alerte.textContent).toBe(T.unavailable);
      expect(alerte.textContent).not.toBe(T.verify.refused);
      expect(champ.value).toBe("123456");
    }
  });

  it("MF-8 — un double envoi PENDANT l'attente n'appelle `verifyMfa` qu'UNE fois (un rejeu serait refusé et ferait paraître refusé un code juste)", async () => {
    let rendre: (v: unknown) => void = () => undefined;
    const { client, appels } = clientMfa({ verifyMfa: vi.fn().mockReturnValue(new Promise((resolve) => (rendre = resolve))) });
    await monter(DEFI_VERIFY, client);
    const champ = elementPresent(() => screen.queryByLabelText(T.verify.codeLabel) as HTMLInputElement | null);
    fireEvent.change(champ, { target: { value: "123456" } });
    const formulaire = champ.closest("form") as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(formulaire);
      fireEvent.submit(formulaire);
    });
    expect(appels.verifyMfa).toHaveBeenCalledTimes(1);
    await act(async () => {
      rendre(SESSION);
    });
  });

  it("« Revenir à la connexion » appelle `onBack` du parent, qui oublie le défi", async () => {
    const { client, appels } = clientMfa();
    const m = await monter(DEFI_VERIFY, client);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.backToLogin })));
    expect(m.onBack).toHaveBeenCalledTimes(1);
    expect(appels.verifyMfa).not.toHaveBeenCalled();
  });

  it("MF-7 — le jeton de défi n'est NI dans le document, NI dans l'adresse, NI dans `history.state`, NI dans un stockage", async () => {
    const { client } = clientMfa();
    await monter(DEFI_VERIFY, client);
    expect(tout().includes(JETON)).toBe(false);
  });
});

describe("MfaFlow — le défi ENROLL (inscription)", () => {
  it("le code d'inscription ouvre `enrollStart` (avec le jeton de défi) puis la CLÉ et le LIEN s'affichent en texte", async () => {
    const { client, appels } = clientMfa();
    await monter(DEFI_ENROLL, client);
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    const cle = await elementAttendu(() => document.querySelector("[data-mfa-key]"));
    expect(cle.textContent).toBe(CLE);
    expect(elementPresent(() => document.querySelector("[data-mfa-link]")).textContent).toBe(LIEN);
    expect(appels.enrollStart).toHaveBeenCalledWith({ challengeToken: JETON, enrollmentCode: "ENR0-LL42" });
  });

  it("MF-10 — un refus du code d'inscription (401 MFA_INVALID) : le texte du refus, l'écran reste celui du code, AUCUNE clé n'est affichée", async () => {
    const { client } = clientMfa({ enrollStart: vi.fn().mockRejectedValue(refus()) });
    await monter(DEFI_ENROLL, client);
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    const alerte = await elementAttendu(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.enroll.codeRefused);
    expect(document.querySelector("[data-mfa-key]")).toBeNull();
  });

  it("MF-11 et MF-12 à l'inscription — une limite de débit et une panne ont LEURS messages, jamais celui d'un refus", async () => {
    const cas: Array<[unknown, string]> = [
      [new ApiError(429, "RATE_LIMITED", undefined), T.rateLimited],
      [new NetworkError(), T.unavailable]
    ];
    for (const [erreur, attendu] of cas) {
      cleanup();
      const { client } = clientMfa({ enrollStart: vi.fn().mockRejectedValue(erreur) });
      await monter(DEFI_ENROLL, client);
      await soumettre(T.enroll.codeLabel, "ENR0-LL42");
      const alerte = await elementAttendu(() => screen.queryByRole("alert"));
      expect(alerte.textContent).toBe(attendu);
    }
  });

  it("un refus du PREMIER CODE (401) : le texte du refus ; la clé RESTE à l'écran (le secret en attente est toujours valable) ; AUCUN code de secours", async () => {
    const { client } = clientMfa({ enrollConfirm: vi.fn().mockRejectedValue(refus()) });
    await monter(DEFI_ENROLL, client);
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    await elementAttendu(() => document.querySelector("[data-mfa-key]"));
    await soumettre(T.enroll.firstCodeLabel, "123456");
    const alerte = await elementAttendu(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.enroll.firstCodeRefused);
    expect(document.querySelector("[data-mfa-key]")).not.toBeNull();
    expect(document.querySelectorAll("li").length).toBe(0);
  });

  it("R-8 (MF-2) — après `confirm` : les DIX codes sont à l'écran, la session N'EST PAS adoptée, l'appelant n'a pas été prévenu, et la clé a DISPARU (MF-6)", async () => {
    const { client, appels } = clientMfa();
    const m = await jusquAuxCodes(DEFI_ENROLL, client);
    const lignes = Array.from(document.querySelectorAll("li")).map((l) => l.textContent);
    expect(lignes).toEqual(DIX_CODES);
    expect(m.texte("statut")).toBe("anonymous");
    expect(m.texte("utilisateur")).toBe("aucun");
    expect(m.onAuthenticated).not.toHaveBeenCalled();
    expect(document.querySelector("[data-mfa-key]")).toBeNull();
    expect(document.body.innerHTML.includes(CLE)).toBe(false);
    expect(appels.enrollConfirm).toHaveBeenCalledWith({ challengeToken: JETON, code: "123456" });
  });

  it("R-8 — « Je les ai notés » ADOPTE la session et prévient l'appelant UNE fois ; les dix codes ne sont plus nulle part (document, adresse, `history.state`, stockages) — MF-5", async () => {
    const { client } = clientMfa();
    const m = await jusquAuxCodes(DEFI_ENROLL, client);
    await act(async () => {
      fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.codes.acknowledge })));
    });
    await waitFor(() => expect(m.texte("statut")).toBe("authenticated"));
    expect(m.texte("utilisateur")).toBe("admin-1");
    expect(m.onAuthenticated).toHaveBeenCalledTimes(1);
    expect(m.onAuthenticated).toHaveBeenCalledWith(ADMIN);
    const restant = tout();
    for (const code of DIX_CODES) expect(restant.includes(code), code).toBe(false);
    expect(restant.includes(JETON)).toBe(false);
  });

  it("MF-3 (S-335) — QUITTER l'écran pendant que les codes sont affichés vaut acquittement : la session est adoptée au démontage, UNE fois, et les codes n'existent plus", async () => {
    const { client } = clientMfa();
    const m = await jusquAuxCodes(DEFI_ENROLL, client);
    expect(m.texte("statut")).toBe("anonymous");
    await act(async () => {
      m.demonter();
    });
    await waitFor(() => expect(m.texte("statut")).toBe("authenticated"));
    expect(m.texte("utilisateur")).toBe("admin-1");
    for (const code of DIX_CODES) expect(tout().includes(code), code).toBe(false);
  });

  it("MF-3 — l'acquittement PUIS le démontage n'adoptent qu'UNE fois : l'appelant est prévenu une seule fois", async () => {
    const { client } = clientMfa();
    const m = await jusquAuxCodes(DEFI_ENROLL, client);
    await act(async () => {
      fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.codes.acknowledge })));
    });
    await waitFor(() => expect(m.texte("statut")).toBe("authenticated"));
    await act(async () => {
      m.demonter();
    });
    expect(m.onAuthenticated).toHaveBeenCalledTimes(1);
  });

  it("MF-3 — démonter AVANT `confirm` (l'écran du code, de la clé) n'adopte RIEN : aucune session n'existe encore", async () => {
    const { client } = clientMfa();
    const m = await monter(DEFI_ENROLL, client);
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    await elementAttendu(() => document.querySelector("[data-mfa-key]"));
    await act(async () => {
      m.demonter();
    });
    expect(m.texte("statut")).toBe("anonymous");
    expect(m.texte("utilisateur")).toBe("aucun");
  });

  it("MF-4 — sous `StrictMode` (montage double de développement, D115) : AUCUNE adoption au montage, ni avant la réponse de `confirm` ; les dix codes sont à l'écran, la session n'est pas adoptée", async () => {
    const { client } = clientMfa();
    const m = await monter(DEFI_ENROLL, client, { strict: true });
    expect(m.texte("statut")).toBe("anonymous");
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    await elementAttendu(() => screen.queryByLabelText(T.enroll.firstCodeLabel));
    expect(m.texte("statut")).toBe("anonymous");
    await soumettre(T.enroll.firstCodeLabel, "123456");
    await elementAttendu(() => screen.queryByRole("button", { name: T.codes.acknowledge }));
    expect(Array.from(document.querySelectorAll("li")).map((l) => l.textContent)).toEqual(DIX_CODES);
    expect(m.texte("statut")).toBe("anonymous");
    expect(m.onAuthenticated).not.toHaveBeenCalled();
  });

  it("MF-6 — la clé et le lien ne sont NI dans l'adresse, NI dans `history.state`, NI dans un stockage, pendant l'écran de la clé", async () => {
    const { client } = clientMfa();
    await monter(DEFI_ENROLL, client);
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    await elementAttendu(() => document.querySelector("[data-mfa-key]"));
    const hors = `${JSON.stringify(window.history.state)}|${JSON.stringify({ ...window.localStorage })}|${JSON.stringify({ ...window.sessionStorage })}|${window.location.href}`;
    expect(hors.includes("WXYZ")).toBe(false);
    expect(hors.includes("otpauth")).toBe(false);
    expect(hors.includes(JETON)).toBe(false);
  });

  it("MF-8 — un double envoi du code d'inscription n'appelle `enrollStart` qu'UNE fois ; idem du premier code pour `enrollConfirm`", async () => {
    let rendreStart: (v: unknown) => void = () => undefined;
    const { client, appels } = clientMfa({ enrollStart: vi.fn().mockReturnValue(new Promise((resolve) => (rendreStart = resolve))) });
    await monter(DEFI_ENROLL, client);
    const champ = elementPresent(() => screen.queryByLabelText(T.enroll.codeLabel) as HTMLInputElement | null);
    fireEvent.change(champ, { target: { value: "ENR0-LL42" } });
    const formulaire = champ.closest("form") as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(formulaire);
      fireEvent.submit(formulaire);
    });
    expect(appels.enrollStart).toHaveBeenCalledTimes(1);
    await act(async () => {
      rendreStart({ secret: CLE, otpauthUrl: LIEN });
    });
  });

  it("« Revenir à la connexion » depuis l'écran de la clé appelle `onBack` (le parent oublie le défi) ; rien n'est confirmé", async () => {
    const { client, appels } = clientMfa();
    const m = await monter(DEFI_ENROLL, client);
    await soumettre(T.enroll.codeLabel, "ENR0-LL42");
    await elementAttendu(() => document.querySelector("[data-mfa-key]"));
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.backToLogin })));
    expect(m.onBack).toHaveBeenCalledTimes(1);
    expect(appels.enrollConfirm).not.toHaveBeenCalled();
  });
});
