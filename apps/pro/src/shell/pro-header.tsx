// En-tête de la coquille Pro — EXTRAIT de `dashboard.tsx` (Lot A5). Le
// placeholder D24 disparaît en tant qu'accueil (l'accueil réel est la liste des
// salles), mais son en-tête, lui, était bon : marque + nom d'établissement +
// bascule de langue + déconnexion. Il est donc promu ici et réutilisé au-dessus
// de la liste ET des formulaires, plutôt que dupliqué sur trois écrans.
//
// Lot UIP-A : l'en-tête porte désormais le TOP PANEL. Il est monté ici et non
// dans chaque page pour une raison mécanique : c'est le seul composant que les
// six écrans pro rendaient déjà tous. L'accrocher ailleurs aurait demandé de
// toucher six fichiers pour obtenir la même chose, avec six occasions d'en
// oublier un — et un écran sans navigation est un cul-de-sac.
//
// Lot A11a : le nom affiché en clair et le bouton « Se déconnecter » cèdent la
// place à un ROND À INITIALES ouvrant un menu. « Ajouter une salle » y est
// DÉPLACÉ depuis la page liste — il n'existe plus qu'ici, sinon il y aurait
// deux chemins pour la même action.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { AccountMenu, ThemeToggle, ZwadjLogo, type AccountMenuItem } from "@zwadj/ui";
import { useAuth } from "../auth/auth-context";
import { LangToggle } from "../auth/auth-ui";
import { useStaffLayer } from "../staff/staff-layer-context";
import { useStaffAccess } from "../staff/staff-access-view";
import { StaffPasswordDialog } from "../staff/staff-password-dialog";
import { ProNav } from "./pro-nav";
import { ACCOUNT_PATH, NEW_VENUE_PATH } from "../routes";

export function ProHeader() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const staff = useStaffLayer();
  const can = useStaffAccess();
  const [passwordOpen, setPasswordOpen] = useState(false);
  // ⛔ Rang 71 (D369, L36-3c, (C), S-387, S-401) — la boîte du MENU se FERME au verrou, comme celles de la carte des membres : c'est un portail dans `document.body`, hors du conteneur que le portillon masque — ouverte,
  // elle resterait au-dessus de l'écran de verrouillage (LA-6 de D368, mesuré). La condition est AU RENDU (aucune image de la boîte sous le verrou) ET l'état repart à faux (elle ne revient pas au même membre). Un PIN
  // que K-18 venait d'y rendre part avec elle (S-401).
  const sessionActive = staff.phase === "active";
  useEffect(() => {
    if (!sessionActive) setPasswordOpen(false);
  }, [sessionActive]);

  // Rang 61 (D359, L36-4a, P8, S-303, S-305) — COUCHE ÉTEINTE, le menu est CELUI D'AUJOURD'HUI. Couche active : « Se déconnecter » devient « Quitter ce poste » (K-16 d'abord, puis le compte commun, ME-15),
  // et « Changer mon mot de passe » et « Verrouiller » s'ajoutent.
  const sessionItems: AccountMenuItem[] =
    staff.phase === "active"
      ? [
          { key: "staff-password", label: t("staff.ui.menu.changePassword"), onSelect: () => setPasswordOpen(true) },
          { key: "staff-lock", label: t("staff.ui.menu.lock"), onSelect: () => void staff.lock() },
          { key: "staff-leave", label: t("staff.ui.menu.leave"), onSelect: () => void staff.leave(), destructive: true }
        ]
      : [{ key: "logout", label: t("auth.ui.header.logout"), onSelect: () => void logout(), destructive: true }];
  // Rang 64 (D362, Q2 (a)) — une entrée que ce membre ne peut pas utiliser n'est PAS rendue.
  const items: AccountMenuItem[] = [
    ...(can("menu.addVenue") ? [{ key: "add-venue", label: t("venue.ui.list.new"), onSelect: () => navigate(NEW_VENUE_PATH) }] : []),
    ...(can("menu.settings") ? [{ key: "settings", label: t("account.ui.menu.settings"), onSelect: () => navigate(ACCOUNT_PATH) }] : []),
    ...sessionItems
  ];

  return (
    <>
      <header className="site-header">
      <ZwadjLogo iconSize={22} suffix="PRO" />
      <div className="header-auth">
        {/* UI-D4 — thème ET langue sur TOUTES les pages pro. Elles ne vivaient
            que dans la coquille d'authentification et dans `dashboard.tsx`, qui
            n'est plus routé : une fois connecté, le pro n'avait plus aucun des
            deux. */}
        <ThemeToggle label={t("auth.ui.pro.theme")} />
        <LangToggle />
        {/* Le menu n'a de sens qu'authentifié — l'en-tête est déjà sous
            RequireProSession, mais la garde évite un rond « ? » si le contexte
            n'est pas encore hydraté. */}
        {user ? (
          <AccountMenu
            displayName={user.proProfile?.businessName ?? null}
            email={user.email}
            items={items}
            triggerLabel={t("account.ui.menu.trigger")}
          />
        ) : null}
      </div>
      </header>
      <ProNav />
      <StaffPasswordDialog open={passwordOpen && sessionActive} onClose={() => setPasswordOpen(false)} />
    </>
  );
}
