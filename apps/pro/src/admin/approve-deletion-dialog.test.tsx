// Rang 79 (D377, MFA-5, R-4) — LA BOÎTE D'APPROBATION d'une suppression de compte : l'irréversible, et le CODE de la MFA quand le serveur l'exige.
//
// ⛔ Ce que la boîte doit tenir, et que ce fichier mesure (modes E5-2, E5-4 à E5-7) :
//  · elle dit l'irréversible et le nombre de salles archivées ; le champ du code n'y paraît que lorsque le serveur l'a exigé (`codeRequested`) ; le premier envoi part SANS code ;
//  · la saisie passe par `checkMfaCode` (le module de MFA-4) : vide ⇒ « Saisissez le code », chiffres arabo-indiens convertis, rien de rogné (aucun `maxLength`, D325) ;
//  · l'envoi est à VOL UNIQUE (un code rejoué serait refusé et ferait paraître refusé un code juste) ; le champ est VIDÉ dès l'envoi, AVANT la réponse (D360) ;
//  · un refus de code a SON texte (la mention des 30 secondes), une limite de débit le sien : jamais l'un pour l'autre (D217) ;
//  · la saisie ne reste NULLE PART hors du champ (ni le DOM, ni le texte d'un message).
// Les textes viennent de l'AUTORITÉ (`ADMIN_TEXTS`), jamais recopiés (D209).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ADMIN_TEXTS } from "./admin-texts";
import { ApproveDeletionDialog, type ApproveDeletionDialogProps } from "./approve-deletion-dialog";
import { elementAttendu, elementPresent } from "../test-support/native-presence";

afterEach(cleanup);

const T = ADMIN_TEXTS.deletions.approveDialog;
const M = ADMIN_TEXTS.mfa;

function rendre(over: Partial<ApproveDeletionDialogProps> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  const props: ApproveDeletionDialogProps = { open: true, venueCount: 2, codeRequested: false, failure: null, submitting: false, onConfirm, onCancel, ...over };
  const vue = render(<ApproveDeletionDialog {...props} />);
  return { ...vue, onConfirm, onCancel, props };
}
const boite = () => elementPresent(() => screen.queryByRole("dialog"));
const champ = () => within(boite()).queryByLabelText(T.code.label) as HTMLInputElement | null;
const confirmer = () => fireEvent.click(elementPresent(() => within(boite()).queryByRole("button", { name: T.confirm })));

describe("l'irréversible d'abord (D350)", () => {
  it("fermée : rien n'est rendu", () => {
    rendre({ open: false });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ouverte : le titre, la description qui DIT l'irréversible et le nombre de salles archivées ; une boîte modale NOMMÉE", () => {
    rendre({ venueCount: 3 });
    const b = boite();
    expect(b.getAttribute("aria-modal")).toBe("true");
    expect(b.getAttribute("aria-labelledby")).not.toBeNull();
    elementPresent(() => within(b).queryByText(T.title));
    elementPresent(() => within(b).queryByText(T.description(3)));
  });

  it("ANNULER, Échap et le fond appellent `onCancel` ; jamais `onConfirm`", () => {
    const { onCancel, onConfirm } = rendre();
    fireEvent.click(elementPresent(() => within(boite()).queryByRole("button", { name: T.cancel })));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("E5-4 — le champ du code n'est montré que lorsque le serveur l'a exigé ; le premier envoi part SANS code", () => {
  it("`codeRequested` faux : AUCUN champ, AUCUNE phrase de code ; confirmer appelle `onConfirm(undefined)`", () => {
    const { onConfirm } = rendre({ codeRequested: false });
    expect(champ()).toBeNull();
    expect(within(boite()).queryByText(T.code.intro)).toBeNull();
    confirmer();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it("`codeRequested` vrai : le champ, son libellé VISIBLE (D143), la phrase qui explique ; le focus passe au champ", async () => {
    rendre({ codeRequested: true });
    const c = champ();
    expect(c).not.toBeNull();
    elementPresent(() => within(boite()).queryByText(T.code.intro));
    await elementAttendu(() => (document.activeElement === champ() ? document.activeElement : null));
  });

  it("le champ : `type=text`, `name`, `autoComplete=one-time-code`, `dir=ltr` (des chiffres de gauche à droite même sur une page arabe), AUCUN `maxLength` (un collage long n'est pas rogné avant la règle, D325)", () => {
    rendre({ codeRequested: true });
    const c = champ()!;
    expect(c.getAttribute("type")).toBe("text");
    expect(c.getAttribute("name")).toBe("mfa-code");
    expect(c.getAttribute("autocomplete")).toBe("one-time-code");
    expect(c.getAttribute("dir")).toBe("ltr");
    expect(c.hasAttribute("maxlength")).toBe(false);
  });
});

describe("la saisie du code — la règle est celle de l'étape du code de MFA-4", () => {
  it("vide (ou des espaces) : « Saisissez le code », AUCUN envoi", () => {
    const { onConfirm } = rendre({ codeRequested: true });
    confirmer();
    fireEvent.change(champ()!, { target: { value: "   " } });
    confirmer();
    expect(onConfirm).not.toHaveBeenCalled();
    elementPresent(() => within(boite()).queryByText(M.fieldRequired));
    expect(champ()!.getAttribute("aria-invalid")).toBe("true");
  });

  it("un code trop long pour en être un : le message de borne, AUCUN envoi (la borne est celle du schéma partagé)", () => {
    const { onConfirm } = rendre({ codeRequested: true });
    fireEvent.change(champ()!, { target: { value: "x".repeat(40) } });
    confirmer();
    expect(onConfirm).not.toHaveBeenCalled();
    elementPresent(() => within(boite()).queryByText(M.fieldInvalid));
  });

  it("un code à six chiffres part TEL QUEL ; les chiffres arabo-indiens sont CONVERTIS ; un code de secours aussi (le serveur distingue)", () => {
    const { onConfirm, rerender, props } = rendre({ codeRequested: true });
    // Chaque envoi est SUIVI de son attente (le parent passe `submitting`, puis le relâche sur un refus) : sans elle le vol unique n'en laisserait partir qu'un seul.
    const envoyerPuisAttendre = (saisie: string) => {
      fireEvent.change(champ()!, { target: { value: saisie } });
      confirmer();
      rerender(<ApproveDeletionDialog {...props} submitting />);
      rerender(<ApproveDeletionDialog {...props} submitting={false} />);
    };
    envoyerPuisAttendre("123456");
    envoyerPuisAttendre("١٢٣٤٥٦");
    envoyerPuisAttendre("AAAAA-BBBBB");
    expect(onConfirm.mock.calls.map((a) => a[0])).toEqual(["123456", "123456", "AAAAA-BBBBB"]);
  });
});

describe("E5-6 — la saisie ne reste nulle part : le champ est VIDÉ dès l'envoi, avant la réponse", () => {
  it("après l'envoi le champ est vide ; le code n'est ni dans un attribut du document ni dans un message", () => {
    rendre({ codeRequested: true });
    fireEvent.change(champ()!, { target: { value: "123456" } });
    confirmer();
    expect(champ()!.value).toBe("");
    expect(document.body.innerHTML.includes("123456")).toBe(false);
    expect(JSON.stringify(Object.entries(window.history.state ?? {})).includes("123456")).toBe(false);
    expect(window.location.href.includes("123456")).toBe(false);
  });
});

describe("E5-5 — l'envoi est à VOL UNIQUE", () => {
  it("pendant l'attente (`submitting`) le bouton est inactif et un second clic n'appelle rien ; le libellé dit l'attente", () => {
    const { onConfirm } = rendre({ codeRequested: true, submitting: true });
    const bouton = elementPresent(() => within(boite()).queryByRole("button", { name: T.confirming }));
    expect(bouton.hasAttribute("disabled")).toBe(true);
    fireEvent.click(bouton);
    fireEvent.change(champ()!, { target: { value: "123456" } });
    fireEvent.submit(boite().querySelector("form")!);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("deux clics rapprochés AVANT que le parent n'ait passé `submitting` : UN seul appel", () => {
    const { onConfirm } = rendre({ codeRequested: true });
    fireEvent.change(champ()!, { target: { value: "123456" } });
    const bouton = elementPresent(() => within(boite()).queryByRole("button", { name: T.confirm }));
    fireEvent.click(bouton);
    // Le champ est vidé dès l'envoi : le second clic ne se distingue du premier que si la saisie REVIENT avant que le parent ait passé `submitting` (sinon « Saisissez le code » l'écarterait, et le vol unique ne serait pas mesuré).
    fireEvent.change(champ()!, { target: { value: "123456" } });
    fireEvent.click(bouton);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("E5-1, E5-7 — un refus de code, une limite de débit : chacun SON texte (D217)", () => {
  it("un code REFUSÉ : le texte de l'étape du code (avec les 30 secondes), annoncé `role=alert` ; ni la limite de débit, ni les droits", () => {
    rendre({ codeRequested: true, failure: "refused" });
    const a = elementPresent(() => within(boite()).queryByRole("alert"));
    expect(a.textContent).toBe(M.verify.refused);
    expect(a.textContent).toContain("30 secondes");
    expect(a.textContent).not.toBe(M.rateLimited);
    expect(boite().textContent).not.toContain(ADMIN_TEXTS.errors.rights);
  });

  it("une limite de débit : SON texte, jamais « code refusé »", () => {
    rendre({ codeRequested: true, failure: "rate-limited" });
    const a = elementPresent(() => within(boite()).queryByRole("alert"));
    expect(a.textContent).toBe(M.rateLimited);
    expect(boite().textContent).not.toContain(M.verify.refused);
  });

  it("aucun échec : AUCUNE alerte", () => {
    rendre({ codeRequested: true, failure: null });
    expect(within(boite()).queryByRole("alert")).toBeNull();
  });
});
