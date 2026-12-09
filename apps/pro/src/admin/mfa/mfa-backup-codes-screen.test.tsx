// Rang 78 (D376, MFA-4, MF-5, MF-13) — l'écran des DIX CODES DE SECOURS, montrés UNE fois (patron de l'écran du secret de D359).
//
// Il reçoit les codes EN PROPRIÉTÉS, n'importe aucun fournisseur ni aucun crochet d'état, et n'a QU'UN bouton : « Je les ai notés » (jamais « copier »). Il dit aussi qu'on attendra le code suivant pour se reconnecter (S-467).
// Les valeurs d'essai ne sont celles d'aucun compte. Verdicts natifs (D352).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { elementPresent } from "../../test-support/native-presence";
import { ADMIN_TEXTS } from "../admin-texts";
import { MfaBackupCodesScreen } from "./mfa-backup-codes-screen";

afterEach(cleanup);
const T = ADMIN_TEXTS.mfa;
const CODES = ["K7M2-9XQ4", "PN3R-6TWD", "HB8F-2ZJ5", "C4VG-7LSA", "Y9DE-3KMN", "W5QP-8RTB", "J2XH-4FGC", "N6ZA-9VLD", "T3BS-5MPE", "R8KW-2HYQ"];

describe("MfaBackupCodesScreen", () => {
  it("MF-5 — les dix codes sont à l'écran, UN par élément de liste, de gauche à droite, dans l'ordre reçu", () => {
    const { container } = render(<MfaBackupCodesScreen codes={CODES} onAcknowledge={vi.fn()} />);
    const lignes = Array.from(container.querySelectorAll("li"));
    expect(lignes.map((ligne) => ligne.textContent)).toEqual(CODES);
    for (const ligne of lignes) expect(ligne.getAttribute("dir")).toBe("ltr");
  });

  it("UN SEUL bouton, « Je les ai notés » : ni « copier » ni « imprimer »", () => {
    const { container } = render(<MfaBackupCodesScreen codes={CODES} onAcknowledge={vi.fn()} />);
    const boutons = Array.from(container.querySelectorAll("button"));
    expect(boutons.length).toBe(1);
    expect(boutons[0]?.textContent).toBe(T.codes.acknowledge);
  });

  it("le clic appelle `onAcknowledge` UNE fois", () => {
    const onAcknowledge = vi.fn();
    render(<MfaBackupCodesScreen codes={CODES} onAcknowledge={onAcknowledge} />);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.codes.acknowledge })));
    expect(onAcknowledge).toHaveBeenCalledTimes(1);
  });

  it("MF-13 (S-467) — l'écran dit qu'on attendra le code SUIVANT pour se reconnecter, et qu'ils ne seront plus affichés", () => {
    render(<MfaBackupCodesScreen codes={CODES} onAcknowledge={vi.fn()} />);
    expect(elementPresent(() => screen.queryByText(T.codes.nextCodeNote)).textContent).toBe(T.codes.nextCodeNote);
    expect(elementPresent(() => screen.queryByText(T.codes.notice)).textContent).toBe(T.codes.notice);
  });

  it("aucun des dix codes n'est dans un ATTRIBUT du document rendu (seulement comme texte d'un nœud)", () => {
    const { container } = render(<MfaBackupCodesScreen codes={CODES} onAcknowledge={vi.fn()} />);
    const sansTexte = container.innerHTML.replace(/>[^<]*</gu, "><");
    for (const code of CODES) expect(sansTexte.includes(code), code).toBe(false);
  });
});
