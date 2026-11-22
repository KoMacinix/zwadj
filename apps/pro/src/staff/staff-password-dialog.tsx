// Rang 61 (D359, L36-4a) — LA BOÎTE DE DIALOGUE DU CHANGEMENT VOLONTAIRE DE MOT DE PASSE (« Changer mon mot de passe », menu de compte, S-305).
//
// Une boîte MODALE (`role="dialog"`, `aria-modal`), nommée par son titre, bâtie sur `useDismissLayer` de `@zwadj/ui` — le MÊME piège de focus que `ConfirmDialog` et le menu de compte : Échap ferme, Tab boucle, le
// focus revient au déclencheur. Elle ne contient que le formulaire de P3 : le changement obligatoire et le volontaire sont le MÊME formulaire.
import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useDismissLayer } from "@zwadj/ui";
import { StaffPasswordForm } from "./staff-password-form";

export function StaffPasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  useDismissLayer({ open, panelRef, onDismiss: onClose, lockScroll: true });

  if (!open) return null;

  return createPortal(
    <div className="dialog-overlay">
      <div className="dialog-panel staff-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panelRef}>
        <h2 id={titleId}>{t("staff.ui.password.title")}</h2>
        <StaffPasswordForm mandatory={false} onClose={onClose} />
      </div>
    </div>,
    document.body
  );
}
