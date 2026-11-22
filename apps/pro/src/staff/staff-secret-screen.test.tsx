// Rang 61 (D359, L36-4a) — L'ÉCRAN DU SECRET RENDU UNE FOIS (P-PIN ; le mot de passe temporaire du lot e a le même écran), isolé de tout fournisseur.
//
// ⛔ R-3, S-300 : un seul écran, UN SEUL bouton (« Je l'ai noté »), jamais un bouton copier ni imprimer, les chiffres de gauche à droite même en page arabe, et le texte n'existe nulle part ailleurs que dans cet écran. Il reçoit
// ses textes et son secret en PROPRIÉTÉS : il n'importe aucun fournisseur, donc ne peut rien lui confier (ME-1) — la garde de source de `staff-source-guard.test.ts` le verrouille.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StaffSecretScreen } from "./staff-secret-screen";

afterEach(() => cleanup());

const props = (over: Partial<Parameters<typeof StaffSecretScreen>[0]> = {}) => ({
  title: "Voici votre code PIN",
  notice: "Notez-le maintenant : il ne sera plus affiché.",
  secret: "4827",
  acknowledgeLabel: "Je l'ai noté",
  onAcknowledge: vi.fn(),
  ...over
});

describe("l'écran du secret", () => {
  it("montre le titre, l'avertissement et le secret, ce dernier en chiffres de gauche à droite (`dir=\"ltr\"`)", () => {
    render(<StaffSecretScreen {...props()} />);
    expect(screen.queryByText("Voici votre code PIN")).not.toBeNull();
    expect(screen.queryByText("Notez-le maintenant : il ne sera plus affiché.")).not.toBeNull();
    const valeur = screen.queryByText("4827");
    expect(valeur).not.toBeNull();
    expect(valeur?.getAttribute("dir")).toBe("ltr");
  });
  it("⛔ UN SEUL bouton : « Je l'ai noté » — ni copier, ni imprimer, ni afficher (S-300)", () => {
    render(<StaffSecretScreen {...props()} />);
    expect(screen.queryAllByRole("button").map((b) => b.textContent)).toEqual(["Je l'ai noté"]);
    expect(document.querySelectorAll("button, a, [role='button'], input[type='button'], input[type='submit']").length).toBe(1);
  });
  it("« Je l'ai noté » appelle l'acquittement UNE fois ; l'écran ne se ferme pas tout seul", () => {
    const onAcknowledge = vi.fn();
    render(<StaffSecretScreen {...props({ onAcknowledge })} />);
    expect(onAcknowledge).toHaveBeenCalledTimes(0);
    fireEvent.click(screen.getByRole("button", { name: "Je l'ai noté" }));
    expect(onAcknowledge).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("4827")).not.toBeNull();
  });
  it("le secret n'est ni dans un champ, ni dans un attribut, ni dans un lien : une seule occurrence, un texte", () => {
    const { container } = render(<StaffSecretScreen {...props()} />);
    expect(container.querySelectorAll("input, textarea").length).toBe(0);
    expect(container.innerHTML.split("4827").length - 1).toBe(1);
  });
  it("démonté, le secret n'est plus dans le document (rien ne le retient)", () => {
    const { unmount } = render(<StaffSecretScreen {...props()} />);
    unmount();
    expect(document.body.innerHTML.includes("4827")).toBe(false);
  });
  it("sert un secret d'une autre longueur et d'une autre nature (le mot de passe temporaire du lot e) sans rien changer", () => {
    render(<StaffSecretScreen {...props({ secret: "Kp7-mXq93Rtv" })} />);
    expect(screen.queryByText("Kp7-mXq93Rtv")?.getAttribute("dir")).toBe("ltr");
  });
});
