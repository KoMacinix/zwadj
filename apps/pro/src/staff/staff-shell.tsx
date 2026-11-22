// Rang 61 (D359, L36-4a) — LA COQUILLE COMMUNE DES ÉCRANS PLEINE PAGE DU PERSONNEL (identification, secret rendu une fois, changement obligatoire, état indisponible).
//
// Les mêmes classes que la carte « mauvais rôle » de `RequireProSession` (`auth-main`, `auth-card`, `auth-formpane`) : aucun style neuf pour la mise en page, aucune couleur en dur (D26). Aucun crochet ici (D128) : la
// coquille ne sait ni la langue ni l'état de la couche — l'écran du secret la partage, et il n'importe aucun fournisseur (ME-1). Le pied (`footer`) est un NŒUD que l'écran fournit : l'écran du secret n'en met pas
// (UN seul bouton, S-300).
export function StaffShell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="auth-main">
      <div className="auth-card staff-card">
        <section className="auth-formpane">
          {children}
          {footer ? <div className="staff-foot">{footer}</div> : null}
        </section>
      </div>
    </main>
  );
}
