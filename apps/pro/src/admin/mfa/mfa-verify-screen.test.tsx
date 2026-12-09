// Rang 78 (D376, MFA-4, MF-8, MF-10, MF-13, MF-16, MF-17) — l'écran du CODE (défi `VERIFY`) : un champ, un bouton, un retour.
//
// L'écran est PRÉSENTATIF : il reçoit son texte d'erreur et son état d'envoi en propriétés, valide la saisie par les schémas PARTAGÉS (`checkMfaCode`) et appelle `onSubmit` avec la saisie CONVERTIE (chiffres arabo-indiens → ASCII).
// ⚠ Les libellés viennent de `ADMIN_TEXTS` (l'autorité), jamais recopiés. Verdicts en assertions NATIVES (D352) : `queryBy…` + `expect(…).not.toBeNull()`.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { elementPresent } from "../../test-support/native-presence";
import { ADMIN_TEXTS } from "../admin-texts";
import { MfaVerifyScreen } from "./mfa-verify-screen";

afterEach(cleanup);
const T = ADMIN_TEXTS.mfa;

function monter(props: Partial<Parameters<typeof MfaVerifyScreen>[0]> = {}) {
  const onSubmit = vi.fn();
  const onBack = vi.fn();
  const rendu = render(<MfaVerifyScreen error={null} submitting={false} onSubmit={onSubmit} onBack={onBack} {...props} />);
  const champ = elementPresent(() => screen.queryByLabelText(T.verify.codeLabel) as HTMLInputElement | null, "le champ du code, nommé par un <label> visible");
  return { ...rendu, onSubmit, onBack, champ };
}

function envoyer(champ: HTMLInputElement, saisie: string) {
  fireEvent.change(champ, { target: { value: saisie } });
  fireEvent.submit(champ.closest("form") as HTMLFormElement);
}

describe("MfaVerifyScreen", () => {
  it("MF-17 — le champ : `autoComplete=one-time-code`, `dir=ltr`, `required`, texte (jamais `type=number`), AUCUN `maxLength` (un collage long n'est pas rogné avant la règle, D325), AUCUN `inputMode` (la saisie peut être un code de secours)", () => {
    const { champ } = monter();
    expect(champ.getAttribute("autocomplete")).toBe("one-time-code");
    expect(champ.getAttribute("dir")).toBe("ltr");
    expect(champ.required).toBe(true);
    expect(champ.type).toBe("text");
    expect(champ.hasAttribute("maxlength")).toBe(false);
    expect(champ.getAttribute("inputmode")).toBeNull();
  });

  it("le formulaire est `noValidate` (D32 : jamais la validation native du navigateur) et le titre est un <h1>", () => {
    const { champ } = monter();
    expect((champ.closest("form") as HTMLFormElement).noValidate).toBe(true);
    const titre = elementPresent(() => screen.queryByRole("heading", { level: 1, name: T.verify.title }));
    expect(titre.tagName).toBe("H1");
  });

  it("une saisie vide : RIEN n'est envoyé, et le champ dit « required » dans le texte de l'application, annoncé en `role=alert`", () => {
    const { champ, onSubmit } = monter();
    envoyer(champ, "   ");
    expect(onSubmit).not.toHaveBeenCalled();
    const alerte = elementPresent(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.fieldRequired);
    expect(champ.getAttribute("aria-invalid")).toBe("true");
  });

  it("MF-16 — un code collé en chiffres arabo-indiens part en chiffres ASCII, espace gardée : le serveur normalise le reste", () => {
    const { champ, onSubmit } = monter();
    envoyer(champ, "١٢٣ ٤٥٦");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("123 456");
  });

  it("un code de secours part tel qu'il est tapé (casse, tirets) : l'écran ne devine pas lequel des deux codes c'est", () => {
    const { champ, onSubmit } = monter();
    envoyer(champ, "abcd-EFGH");
    expect(onSubmit).toHaveBeenCalledWith("abcd-EFGH");
  });

  it("MF-10 et MF-13 — le texte d'erreur reçu est affiché tel quel en `role=alert` ; l'écran n'en invente aucun", () => {
    monter({ error: T.verify.refused });
    const alerte = elementPresent(() => screen.queryByRole("alert"));
    expect(alerte.textContent).toBe(T.verify.refused);
  });

  it("MF-8 — pendant l'envoi : le bouton est désactivé et dit « Vérification… » ; un second envoi n'appelle RIEN", () => {
    const { champ, onSubmit } = monter({ submitting: true });
    const bouton = elementPresent(() => screen.queryByRole("button", { name: T.verify.submitting }) as HTMLButtonElement | null);
    expect(bouton.disabled).toBe(true);
    envoyer(champ, "123456");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("« Revenir à la connexion » est offert et appelle `onBack` — sans rien envoyer", () => {
    const { onBack, onSubmit } = monter();
    const retour = elementPresent(() => screen.queryByRole("button", { name: T.backToLogin }));
    fireEvent.click(retour);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
