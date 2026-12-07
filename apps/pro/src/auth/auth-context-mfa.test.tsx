// Rang 76 (D374, MFA-2, MD-20) — le login rend une UNION : une session, ou le DÉFI d'un administrateur. L'application Pro n'a pas encore l'écran du code (MFA-4) :
// un défi reçu n'ouvre AUCUNE session — le fournisseur reste « anonyme », sans utilisateur, et l'appelant reçoit `MfaRequiredError`. Drapeau fermé, aucun défi n'arrive : la session d'aujourd'hui.
// ⚠ Verdicts en assertions NATIVES (`toBe`), jamais par une requête de Testing Library (D352).
import { act, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AuthClient } from "../lib/auth-client";
import { AuthProvider, useAuth } from "./auth-context";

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
