// Rang 78 (D376, MFA-4) — les DEUX écrans de l'inscription : le code d'inscription, puis la clé et le premier code.
//
// ⛔ MF-6 : la clé et le lien `otpauth://` ne sont affichés qu'en TEXTE — jamais un `href`, jamais un attribut (un attribut serait un second lieu du secret, S-489). Les deux écrans sont présentatifs : le secret leur vient en
// propriétés, ils n'importent aucun fournisseur. ⚠ Les libellés viennent de `ADMIN_TEXTS`. Verdicts natifs (D352).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { elementPresent } from "../../test-support/native-presence";
import { ADMIN_TEXTS } from "../admin-texts";
import { MfaEnrollCodeScreen } from "./mfa-enroll-code-screen";
import { MfaEnrollSecretScreen } from "./mfa-enroll-secret-screen";

afterEach(cleanup);
const T = ADMIN_TEXTS.mfa;
// Valeurs d'ESSAI : un secret Base32 groupé par quatre (32 caractères, comme le serveur le rend) et son lien. Elles ne sont celles d'aucun compte.
const CLE = "ABCD EFGH JKMN PQRS TUVW XYZ2 3456 7ABC";
const LIEN = "otpauth://totp/Zwadj:admin%40exemple.dz?secret=ABCDEFGHJKMNPQRSTUVWXYZ234567ABC&issuer=Zwadj";

function envoyer(champ: HTMLInputElement, saisie: string) {
  fireEvent.change(champ, { target: { value: saisie } });
  fireEvent.submit(champ.closest("form") as HTMLFormElement);
}

describe("MfaEnrollCodeScreen — le code d'inscription reçu de `admin:promote`", () => {
  function monter(props: Partial<Parameters<typeof MfaEnrollCodeScreen>[0]> = {}) {
    const onSubmit = vi.fn();
    const onBack = vi.fn();
    render(<MfaEnrollCodeScreen error={null} submitting={false} onSubmit={onSubmit} onBack={onBack} {...props} />);
    const champ = elementPresent(() => screen.queryByLabelText(T.enroll.codeLabel) as HTMLInputElement | null, "le champ du code d'inscription");
    return { onSubmit, onBack, champ };
  }

  it("le champ : `dir=ltr`, `required`, texte, AUCUN `maxLength`, nommé par un <label> visible ; formulaire `noValidate`", () => {
    const { champ } = monter();
    expect(champ.getAttribute("dir")).toBe("ltr");
    expect(champ.required).toBe(true);
    expect(champ.type).toBe("text");
    expect(champ.hasAttribute("maxlength")).toBe(false);
    expect((champ.closest("form") as HTMLFormElement).noValidate).toBe(true);
  });

  it("une saisie vide n'envoie rien et dit « required » ; une saisie valide part CONVERTIE", () => {
    const { champ, onSubmit } = monter();
    envoyer(champ, "");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(elementPresent(() => screen.queryByRole("alert")).textContent).toBe(T.fieldRequired);
    envoyer(champ, "٢٣٤٥-ABCD");
    expect(onSubmit).toHaveBeenCalledWith("2345-ABCD");
  });

  it("le refus reçu est affiché tel quel ; pendant l'envoi le bouton est désactivé ; « Revenir à la connexion » appelle `onBack`", () => {
    const { onBack } = monter({ error: T.enroll.codeRefused });
    expect(elementPresent(() => screen.queryByRole("alert")).textContent).toBe(T.enroll.codeRefused);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.backToLogin })));
    expect(onBack).toHaveBeenCalledTimes(1);
    cleanup();
    monter({ submitting: true });
    const bouton = elementPresent(() => screen.queryByRole("button", { name: T.enroll.codeSubmitting }) as HTMLButtonElement | null);
    expect(bouton.disabled).toBe(true);
  });

  it("MF-8 — pendant l'envoi, un second envoi n'appelle RIEN (le rejeu d'un code d'inscription ferait paraître refusé un code juste)", () => {
    const { champ, onSubmit } = monter({ submitting: true });
    envoyer(champ, "ENR0-LL42");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("MfaEnrollSecretScreen — la clé, le lien, puis le premier code", () => {
  function monter(props: Partial<Parameters<typeof MfaEnrollSecretScreen>[0]> = {}) {
    const onSubmit = vi.fn();
    const onBack = vi.fn();
    const rendu = render(<MfaEnrollSecretScreen secret={CLE} otpauthUrl={LIEN} error={null} submitting={false} onSubmit={onSubmit} onBack={onBack} {...props} />);
    const champ = elementPresent(() => screen.queryByLabelText(T.enroll.firstCodeLabel) as HTMLInputElement | null, "le champ du premier code");
    return { ...rendu, onSubmit, onBack, champ };
  }

  it("la clé groupée par quatre et le lien sont affichés en TEXTE, de gauche à droite (`dir=ltr`) même sur une page arabe", () => {
    const { container } = monter();
    const cle = elementPresent(() => container.querySelector("[data-mfa-key]"));
    expect(cle.textContent).toBe(CLE);
    expect(cle.getAttribute("dir")).toBe("ltr");
    const lien = elementPresent(() => container.querySelector("[data-mfa-link]"));
    expect(lien.textContent).toBe(LIEN);
    expect(lien.getAttribute("dir")).toBe("ltr");
  });

  it("MF-6 — AUCUN attribut ne porte la clé ni le lien : pas de `href`, pas de `value`, pas de `data-*` (hors les marqueurs vides), pas de `title`", () => {
    const { container } = monter();
    const brut = container.innerHTML;
    // Le secret (sans espaces) et ses fragments ne se retrouvent que comme TEXTE d'un nœud : on retire les nœuds de texte et on cherche dans ce qui reste (les balises et leurs attributs).
    const sansTexte = brut.replace(/>[^<]*</gu, "><");
    for (const fragment of ["ABCD", "otpauth", "secret=", "EFGH"]) {
      expect(sansTexte.includes(fragment), `« ${fragment} » dans un attribut`).toBe(false);
    }
    expect(container.querySelectorAll("a[href]").length).toBe(0);
  });

  it("le premier code : `autoComplete=one-time-code`, `dir=ltr`, `required`, AUCUN `maxLength` ; une saisie vide n'envoie rien, une saisie arabe part ASCII", () => {
    const { champ, onSubmit } = monter();
    expect(champ.getAttribute("autocomplete")).toBe("one-time-code");
    expect(champ.getAttribute("dir")).toBe("ltr");
    expect(champ.required).toBe(true);
    expect(champ.hasAttribute("maxlength")).toBe(false);
    envoyer(champ, " ");
    expect(onSubmit).not.toHaveBeenCalled();
    envoyer(champ, "١٢٣٤٥٦");
    expect(onSubmit).toHaveBeenCalledWith("123456");
  });

  it("le refus reçu est affiché ; pendant l'envoi le bouton est désactivé ; « Revenir à la connexion » appelle `onBack`", () => {
    const { onBack } = monter({ error: T.enroll.firstCodeRefused });
    expect(elementPresent(() => screen.queryByRole("alert")).textContent).toBe(T.enroll.firstCodeRefused);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.backToLogin })));
    expect(onBack).toHaveBeenCalledTimes(1);
    cleanup();
    monter({ submitting: true });
    expect((elementPresent(() => screen.queryByRole("button", { name: T.enroll.confirmSubmitting })) as HTMLButtonElement).disabled).toBe(true);
  });

  it("MF-8 — pendant l'envoi, un second envoi du premier code n'appelle RIEN (un pas TOTP ne sert qu'une fois)", () => {
    const { champ, onSubmit } = monter({ submitting: true });
    envoyer(champ, "123456");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
