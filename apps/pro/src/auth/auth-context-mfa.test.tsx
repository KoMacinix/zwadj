// Rang 76 (D374, MFA-2, MD-20) — le login rend une UNION : une session, ou le DÉFI d'un administrateur. L'application Pro n'a pas encore l'écran du code (MFA-4) :
// un défi reçu n'ouvre AUCUNE session — le fournisseur reste « anonyme », sans utilisateur, et l'appelant reçoit `MfaRequiredError`. Drapeau fermé, aucun défi n'arrive : la session d'aujourd'hui.
// ⚠ Verdicts en assertions NATIVES (`toBe`), jamais par une requête de Testing Library (D352).
import { act, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AuthClient } from "../lib/auth-client";
import { AuthProvider, useAuth, type AuthContextValue } from "./auth-context";

const ADMIN = { id: "admin-1", email: "admin@example.dz", role: "ADMIN", locale: "fr", emailVerified: true, firstName: null, lastName: null, phone: null, hasPassword: true, hasGoogle: false, proProfile: null };
const DEFI = { mfaRequired: true, purpose: "VERIFY", challengeToken: "C".repeat(43) };

function client(reponse: unknown): AuthClient {
  return { bootstrap: vi.fn().mockResolvedValue(null), login: vi.fn().mockResolvedValue(reponse), logout: vi.fn(), authedRequest: vi.fn(), getAccessToken: () => null } as unknown as AuthClient;
}

function Sonde() {
  const { status, user, login } = useAuth();
  const [erreur, setErreur] = useState("");
  return (
    <>
      <output data-testid="statut">{status}</output>
      <output data-testid="utilisateur">{user?.id ?? "aucun"}</output>
      <output data-testid="erreur">{erreur}</output>
      <button
        type="button"
        onClick={() => {
          login({ email: "admin@example.dz", password: "x" }).catch((e: unknown) => setErreur(e instanceof Error ? e.name : "inconnue"));
        }}
      >
        entrer
      </button>
    </>
  );
}

async function jouer(reponse: unknown): Promise<{ statut: string; utilisateur: string; erreur: string }> {
  const { container } = render(
    <AuthProvider client={client(reponse)}>
      <Sonde />
    </AuthProvider>
  );
  const texte = (id: string) => container.querySelector(`[data-testid="${id}"]`)?.textContent ?? "";
  await waitFor(() => expect(texte("statut")).toBe("anonymous"));
  await act(async () => {
    container.querySelector("button")?.click();
  });
  await waitFor(() => expect(texte("statut") === "authenticated" || texte("erreur") !== "").toBe(true));
  return { statut: texte("statut"), utilisateur: texte("utilisateur"), erreur: texte("erreur") };
}

describe("Pro — un défi au login n'ouvre aucune session (MD-20)", () => {
  it("un DÉFI : le fournisseur reste anonyme, sans utilisateur, et l'appelant reçoit MfaRequiredError", async () => {
    const r = await jouer(DEFI);
    expect(r.statut).toBe("anonymous");
    expect(r.utilisateur).toBe("aucun");
    expect(r.erreur).toBe("MfaRequiredError");
  });

  it("une SESSION (drapeau fermé, ou tout autre rôle) : connecté, comme aujourd'hui", async () => {
    const r = await jouer({ accessToken: "jwt", user: ADMIN });
    expect(r.statut).toBe("authenticated");
    expect(r.utilisateur).toBe("admin-1");
    expect(r.erreur).toBe("");
  });
});

// ── Rang 78 (D376, MFA-4, S-482, S-484, S-485, R-8) — LE CONTEXTE gagne la réponse brute du login et les trois appels MFA ; SEUL lui adopte une session. `login()` ci-dessus est INCHANGÉ (ses deux cas restent tels quels).
// ⚠ Verdicts en assertions NATIVES. Les valeurs d'essai (jeton de défi, codes de secours) ne sont celles d'aucun compte.
const DEFI_ENROLL = { mfaRequired: true, purpose: "ENROLL", challengeToken: "E".repeat(43) };
const SESSION = { accessToken: "jeton-d-acces-d-essai", user: ADMIN };
const DIX_CODES = ["AAAA-1111", "BBBB-2222", "CCCC-3333", "DDDD-4444", "EEEE-5555", "FFFF-6666", "GGGG-7777", "HHHH-8888", "JJJJ-9999", "KKKK-2222"];

function clientMfa(surcharges: Record<string, unknown> = {}): AuthClient {
  return {
    bootstrap: vi.fn().mockResolvedValue(null),
    login: vi.fn().mockResolvedValue(DEFI_ENROLL),
    logout: vi.fn(),
    authedRequest: vi.fn(),
    getAccessToken: () => null,
    verifyMfa: vi.fn().mockResolvedValue(SESSION),
    enrollStart: vi.fn().mockResolvedValue({ secret: "ABCD EFGH", otpauthUrl: "otpauth://totp/x" }),
    enrollConfirm: vi.fn().mockResolvedValue({ ...SESSION, backupCodes: DIX_CODES }),
    ...surcharges
  } as unknown as AuthClient;
}

/** Monte le fournisseur, attend « anonyme », rend une prise sur le contexte COURANT et une lecture de l'état. */
async function monter(client: AuthClient) {
  let courant: AuthContextValue | null = null;
  function Prise() {
    courant = useAuth();
    return (
      <>
        <output data-testid="statut">{courant.status}</output>
        <output data-testid="utilisateur">{courant.user?.id ?? "aucun"}</output>
      </>
    );
  }
  const { container } = render(
    <AuthProvider client={client}>
      <Prise />
    </AuthProvider>
  );
  const texte = (id: string) => container.querySelector(`[data-testid="${id}"]`)?.textContent ?? "";
  await waitFor(() => expect(texte("statut")).toBe("anonymous"));
  return { ctx: () => courant as unknown as AuthContextValue, texte };
}

describe("Pro — le contexte et la connexion à deux temps (S-482, R-8)", () => {
  it("beginLogin rend la réponse BRUTE : sur un DÉFI, rien n'est adopté (anonyme, aucun utilisateur) et le défi est rendu à l'appelant", async () => {
    const { ctx, texte } = await monter(clientMfa());
    let sortie: unknown;
    await act(async () => {
      sortie = await ctx().beginLogin({ email: "admin@example.dz", password: "x" });
    });
    expect(sortie).toEqual(DEFI_ENROLL);
    expect(texte("statut")).toBe("anonymous");
    expect(texte("utilisateur")).toBe("aucun");
  });

  it("beginLogin sur une SESSION l'adopte comme `login` : connecté, et la réponse est rendue", async () => {
    const { ctx, texte } = await monter(clientMfa({ login: vi.fn().mockResolvedValue(SESSION) }));
    let sortie: unknown;
    await act(async () => {
      sortie = await ctx().beginLogin({ email: "admin@example.dz", password: "x" });
    });
    expect(sortie).toEqual(SESSION);
    expect(texte("statut")).toBe("authenticated");
    expect(texte("utilisateur")).toBe("admin-1");
  });

  it("MF-7 — le jeton de défi n'est PAS dans le contexte : aucune valeur non fonctionnelle du contexte ne le contient, après un défi reçu", async () => {
    const { ctx } = await monter(clientMfa());
    await act(async () => {
      await ctx().beginLogin({ email: "admin@example.dz", password: "x" });
    });
    const valeurs = Object.values(ctx()).filter((v) => typeof v !== "function");
    expect(valeurs.length).toBeGreaterThan(0);
    expect(JSON.stringify(valeurs).includes(DEFI_ENROLL.challengeToken)).toBe(false);
  });

  it("verifyMfa ADOPTE la session (comme le login) : connecté, et rend l'utilisateur, jamais le jeton d'accès", async () => {
    const client = clientMfa();
    const { ctx, texte } = await monter(client);
    let sortie: unknown;
    await act(async () => {
      sortie = await ctx().verifyMfa({ challengeToken: "V".repeat(43), code: "123456" });
    });
    expect(texte("statut")).toBe("authenticated");
    expect(texte("utilisateur")).toBe("admin-1");
    expect(sortie).toEqual(ADMIN);
    expect((client as unknown as { verifyMfa: ReturnType<typeof vi.fn> }).verifyMfa).toHaveBeenCalledWith({ challengeToken: "V".repeat(43), code: "123456" });
  });

  it("enrollStart rend le secret à l'appelant et n'adopte RIEN", async () => {
    const { ctx, texte } = await monter(clientMfa());
    let sortie: unknown;
    await act(async () => {
      sortie = await ctx().enrollStart({ challengeToken: "E".repeat(43), enrollmentCode: "CODE" });
    });
    expect(sortie).toEqual({ secret: "ABCD EFGH", otpauthUrl: "otpauth://totp/x" });
    expect(texte("statut")).toBe("anonymous");
  });

  it("R-8 — enrollConfirm N'ADOPTE PAS la session : les dix codes reviennent à l'appelant, le contexte reste anonyme (sinon la page de connexion, fermée à une session ouverte, partirait et démonterait l'écran des codes)", async () => {
    const { ctx, texte } = await monter(clientMfa());
    let sortie: { user: unknown; backupCodes: string[] } | undefined;
    await act(async () => {
      sortie = await ctx().enrollConfirm({ challengeToken: "E".repeat(43), code: "123456" });
    });
    expect(texte("statut")).toBe("anonymous");
    expect(texte("utilisateur")).toBe("aucun");
    expect(sortie?.backupCodes).toEqual(DIX_CODES);
    expect(sortie?.user).toEqual(ADMIN);
  });

  it("S-482 — la réponse de enrollConfirm rendue à l'appelant ne porte AUCUN jeton d'accès : aucun écran ne tient un jeton", async () => {
    const { ctx } = await monter(clientMfa());
    let sortie: Record<string, unknown> = {};
    await act(async () => {
      sortie = (await ctx().enrollConfirm({ challengeToken: "E".repeat(43), code: "123456" })) as unknown as Record<string, unknown>;
    });
    expect(Object.keys(sortie).sort()).toEqual(["backupCodes", "user"]);
    expect(JSON.stringify(sortie).includes(SESSION.accessToken)).toBe(false);
  });

  it("adoptSession(user) adopte une session DÉJÀ ouverte côté client d'API : connecté, avec cet utilisateur", async () => {
    const { ctx, texte } = await monter(clientMfa());
    await act(async () => {
      ctx().adoptSession(ADMIN as unknown as Parameters<AuthContextValue["adoptSession"]>[0]);
    });
    expect(texte("statut")).toBe("authenticated");
    expect(texte("utilisateur")).toBe("admin-1");
  });

  it("S-484 — un client qui ne porte pas les trois appels MFA (un double, un client périmé) fait REJETER chacun avec une erreur nommée « mfa-client-missing » — jamais `undefined is not a function`", async () => {
    const { ctx } = await monter(clientMfa({ verifyMfa: undefined, enrollStart: undefined, enrollConfirm: undefined }));
    const essais = [
      () => ctx().verifyMfa({ challengeToken: "V".repeat(43), code: "1" }),
      () => ctx().enrollStart({ challengeToken: "E".repeat(43), enrollmentCode: "1" }),
      () => ctx().enrollConfirm({ challengeToken: "E".repeat(43), code: "1" })
    ];
    for (const essai of essais) {
      let message = "";
      await act(async () => {
        try {
          await essai();
        } catch (e) {
          message = e instanceof Error ? e.message : String(e);
        }
      });
      expect(message).toBe("mfa-client-missing");
    }
  });

  it("R-5 — `login()` d'un PRO est INCHANGÉ : une session passe telle quelle (connecté) et un défi LÈVE encore MfaRequiredError, même quand `beginLogin` existe", async () => {
    const { ctx, texte } = await monter(clientMfa({ login: vi.fn().mockResolvedValue({ accessToken: "jwt", user: { ...ADMIN, id: "pro-1", role: "PRO" } }) }));
    await act(async () => {
      await ctx().login({ email: "pro@example.dz", password: "x" });
    });
    expect(texte("statut")).toBe("authenticated");
    expect(texte("utilisateur")).toBe("pro-1");
    const defi = await monter(clientMfa());
    let nom = "";
    await act(async () => {
      try {
        await defi.ctx().login({ email: "admin@example.dz", password: "x" });
      } catch (e) {
        nom = e instanceof Error ? e.name : "";
      }
    });
    expect(nom).toBe("MfaRequiredError");
  });
});
