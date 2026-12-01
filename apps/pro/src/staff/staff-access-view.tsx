// Rang 64 (D362, L36-4d, R-3, S-341, S-342) — LES TROIS LECTURES DE LA TABLE À L'ÉCRAN : le crochet, le geste masqué, l'écran fermé.
//
// ⛔ Le rôle vient du portillon (`accessRole`) : celui du dernier membre identifié — il ne change pas sous le verrou (S-342) ; `null` couche éteinte. Aucun écran ne lit `peut()` lui-même : il passe par la table.
// ⛔ Ce qu'un membre ne peut pas utiliser n'est PAS rendu (Q2 (a)) : ni grisé, ni suivi d'un refus. L'adresse tapée d'un écran fermé montre un refus SANS monter la page (aucun appel de cette page, S-341) — jamais
// une redirection muette, qui ferait croire à un lien cassé.
// ⚠ Le serveur reste l'AUTORITÉ : ceci évite des boutons qui échoueraient, ce n'est pas une sécurité ; un refus qui arrive quand même se lit comme un refus (R-4, `failureKey`).
import { useCallback, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ProHeader } from "../shell/pro-header";
import { DASHBOARD_PATH } from "../routes";
import { canUse, type ProAccessId, type ProEntryId } from "./staff-access";
import { useStaffLayer } from "./staff-layer-context";

export function useStaffAccess(): (id: ProAccessId) => boolean {
  const { accessRole } = useStaffLayer();
  return useCallback((id: ProAccessId) => canUse(accessRole, id), [accessRole]);
}

/** Un geste : rendu pour qui peut l'utiliser, absent pour les autres. */
export function StaffOnly({ access, children }: { access: ProAccessId; children: ReactNode }) {
  const can = useStaffAccess();
  return can(access) ? <>{children}</> : null;
}

/** Un écran de la zone Pro : la page, ou son refus — la page n'est alors PAS montée. */
export function StaffScreen({ entry, children }: { entry: ProEntryId; children: ReactNode }) {
  const { t } = useTranslation();
  const can = useStaffAccess();
  if (can(entry)) return <>{children}</>;
  return (
    <>
      <ProHeader />
      <main className="page">
        <div className="state-panel">
          <h1>{t("staff.ui.denied.title")}</h1>
          <p>{t("staff.ui.denied.body")}</p>
          {/* aucun lien vers un écran fermé : le tableau de bord lui-même peut l'être */}
          {can("nav.dashboard") ? (
            <Link className="btn btn-accent" to={DASHBOARD_PATH}>
              {t("staff.ui.denied.back")}
            </Link>
          ) : null}
        </div>
      </main>
    </>
  );
}
