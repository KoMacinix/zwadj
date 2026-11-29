// Rang 61 (D359, L36-4a) — LA GARDE DU PORTILLON DU PERSONNEL (`StaffGate`), posée dans `RequireProSession` pour un PRO seulement (S-294 : l'ADMIN n'y passe pas, DR5).
//
// ⛔ Ce que la garde décide, UN seul endroit (la logique est dans `staff-layer-state.ts`) :
//   · `loading` : le loader de marque, AUCUN enfant (ME-16) ;
//   · `off` : les enfants, RENDUS TELS QUELS — un fragment, aucun conteneur, aucun attribut : l'application d'hier, exactement (R-1, ME-7) ;
//   · `unknown` : « état indisponible » et « Réessayer » ; JAMAIS les enfants, jamais « éteint » (S-295) ;
//   · `entry` : l'écran du mot de passe (S-310 : le lot b y mettra le choix du membre et le clavier du PIN) ;
//   · `must-change` : l'écran du changement obligatoire — rien d'autre n'est accessible ;
//   · `active` : les enfants.
// ⛔ S-311, ME-3 : quand l'application a déjà été montrée, un refus de session ne la DÉMONTE pas (sa saisie vivrait dans son état et serait perdue) : elle reste dans l'arbre, masquée (`display: none` + `hidden`) et
// INERTE (`inert`), donc ni visible ni exposée à un lecteur d'écran ni atteignable au clavier ; aucun de ses textes n'est copié dans l'écran d'identification. Le MÊME membre qui revient la retrouve ; un AUTRE
// membre la trouve NEUVE : l'époque est la clé du conteneur, elle change quand un autre membre prend la place (S-313, R-4).
// ⚠ LIMITE ÉCRITE : « invisible » n'est pas « effacé de la mémoire de la page » — les outils de développement du navigateur lisent le DOM masqué. Le lot protège du regard, pas de la main sur le clavier.
// ⚠ Le passage de « éteint » à « entrée » (ME-13, la couche allumée depuis un autre poste) fait apparaître le conteneur : l'application est alors remontée une fois. C'est dit, pas évité : l'appel qui vient d'être
// refusé a échoué de toute façon, et le brouillon du parcours sur place est en mémoire au-dessus des routes.
import "./staff.css";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { BrandLoader } from "@zwadj/ui";
import { LangToggle } from "../auth/auth-ui";
import { StaffEntryScreen } from "./staff-entry-screen";
import { useStaffLayer } from "./staff-layer-context";
import { StaffPasswordForm } from "./staff-password-form";
import { StaffShell } from "./staff-shell";

function StaffUnavailable() {
  const { t } = useTranslation();
  const { retry } = useStaffLayer();
  return (
    <StaffShell footer={<LangToggle />}>
      <div className="state-panel">
        <h1>{t("staff.ui.unknown.title")}</h1>
        <p>{t("staff.ui.unknown.body")}</p>
        <button type="button" className="btn btn-accent" onClick={retry}>
          {t("staff.ui.unknown.retry")}
        </button>
      </div>
    </StaffShell>
  );
}

export function StaffGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { phase, keepMounted, epoch } = useStaffLayer();
  const open = phase === "active";

  // ME-17 (rang 62) : le focus RETOURNE à l'élément d'où l'on venait quand l'application se rouvre (le même membre qui déverrouille). Tant qu'elle est ouverte, on retient le dernier élément qui a pris le focus DANS elle ; à la réouverture
  // on le rend s'il est encore dans le document (un autre membre remonte l'application : l'ancien nœud n'y est plus, rien n'est rendu). Ces crochets sont posés avant tout `return` : l'ordre des crochets ne dépend jamais de la phase.
  const conteneur = useRef<HTMLDivElement>(null);
  const dernierFocus = useRef<HTMLElement | null>(null);
  const etaitOuverte = useRef(false);
  useEffect(() => {
    if (!open) return;
    const retient = (event: FocusEvent) => {
      const cible = event.target;
      if (cible instanceof HTMLElement && conteneur.current?.contains(cible)) dernierFocus.current = cible;
    };
    document.addEventListener("focusin", retient);
    return () => document.removeEventListener("focusin", retient);
  }, [open]);
  useEffect(() => {
    if (open && !etaitOuverte.current) {
      const element = dernierFocus.current;
      if (element !== null && element.isConnected) element.focus();
    }
    etaitOuverte.current = open;
  }, [open]);

  // La couche est éteinte (ou il n'y a pas de PRO) : l'application d'hier, sans une ligne de plus.
  if (phase === "off" || phase === "idle") return <>{children}</>;

  const ecran =
    phase === "loading" ? (
      <main className="auth-main" aria-busy="true">
        <BrandLoader label={t("common.loading")} />
      </main>
    ) : phase === "unknown" ? (
      <StaffUnavailable />
    ) : phase === "entry" ? (
      <StaffEntryScreen />
    ) : phase === "must-change" ? (
      <StaffPasswordForm mandatory />
    ) : null;

  return (
    <>
      {keepMounted ? (
        <div key={epoch} ref={conteneur} className="staff-app" style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>
          {children}
        </div>
      ) : null}
      {ecran}
    </>
  );
}
