// SONDE D368 (LA-6) — PIÈCE, jamais promue en test : la boîte « Changer mon mot de passe » du MENU (D359) reste-t-elle au-dessus de l'écran de verrouillage ? Copiée le temps d'une mesure dans `apps/pro/src/staff/`, jouée,
// puis RETIRÉE (l'arbre revérifié propre). Calibrée : la boîte est vue AVANT le verrou, et l'écran de verrouillage est vu après.
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { ProHeader } from "../shell/pro-header";
import { aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp, settled } from "../test-support/staff-harness";

const T = messages.fr.staff.ui;
afterEach(() => cleanup());

it("sonde LA-6 — la boîte du menu sous le verrou", async () => {
  const m = aMember({ hasPin: true, pin: "2468", accountName: "Sonde responsable" });
  const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
  renderStaffApp({ staff, app: <ProHeader /> });
  await waitFor(() => expect(screen.queryByRole("button", { name: messages.fr.account.ui.menu.trigger })).not.toBeNull());
  fireEvent.click(screen.getByRole("button", { name: messages.fr.account.ui.menu.trigger }));
  fireEvent.click(screen.getByRole("menuitem", { name: T.menu.changePassword }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: T.password.title })).not.toBeNull());
  await settled(staff);
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  act(() => void fireEvent(window, new Event("focus")));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: T.pin.lockedTitle })).not.toBeNull());
  const dialogue = screen.queryByRole("dialog", { name: T.password.title });
  const conteneur = document.querySelector(".staff-app");
  console.info(
    `SONDE LA-6 : boîte du menu EXPOSÉE sous le verrou : ${dialogue !== null} ; dans le conteneur masqué : ${dialogue?.closest(".staff-app") !== null && dialogue !== null} ; conteneur masqué présent et inerte : ${conteneur?.hasAttribute("inert") === true}`
  );
});
