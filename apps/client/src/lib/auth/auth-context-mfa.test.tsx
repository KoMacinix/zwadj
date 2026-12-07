// Rang 76 (D374, MFA-2, MD-20) — le login rend une UNION : une session, ou le DÉFI d'un administrateur. Le site client ne sert JAMAIS un administrateur ; s'il recevait un défi,
// il n'ouvrirait AUCUNE session — le fournisseur reste « anonyme », sans utilisateur, et l'appelant reçoit `MfaRequiredError`. Un CLIENT ne voit jamais de défi : la session d'aujourd'hui.
// ⚠ Verdicts en assertions NATIVES (`toBe`), jamais par une requête de Testing Library (D352).
import { act, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AuthClient } from "./auth-client";
import { AuthProvider, useAuth } from "./auth-context";

const CLIENT = { id: "client-1", email: "aya@example.dz", role: "CLIENT", locale: "fr", emailVerified: true, firstName: "Aya", lastName: null, phone: null, hasPassword: true, hasGoogle: false, proProfile: null };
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
          login({ email: "aya@example.dz", password: "x" }).catch((e: unknown) => setErreur(e instanceof Error ? e.name : "inconnue"));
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

describe("Client — un défi au login n'ouvre aucune session (MD-20)", () => {
  it("un DÉFI : le fournisseur reste anonyme, sans utilisateur, et l'appelant reçoit MfaRequiredError", async () => {
    const r = await jouer(DEFI);
    expect(r.statut).toBe("anonymous");
    expect(r.utilisateur).toBe("aucun");
    expect(r.erreur).toBe("MfaRequiredError");
  });

  it("une SESSION (un CLIENT) : connecté, comme aujourd'hui", async () => {
    const r = await jouer({ accessToken: "jwt", user: CLIENT });
    expect(r.statut).toBe("authenticated");
    expect(r.utilisateur).toBe("client-1");
    expect(r.erreur).toBe("");
  });
});
