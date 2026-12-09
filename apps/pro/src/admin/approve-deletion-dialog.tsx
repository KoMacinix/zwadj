// Rang 79 (D377, MFA-5, R-4) — LA BOÎTE D'APPROBATION d'une suppression de compte : l'irréversible, et le CODE de la MFA quand le serveur l'exige.
//
// ⛔ POURQUOI ELLE VIT ICI ET PAS DANS `@zwadj/ui` : le `ConfirmDialog` partagé ne porte pas de champ, et le lui donner changerait un composant que les DEUX applications emploient. Cette boîte est propre à l'administration,
// donc à l'application Pro ; elle reprend le même socle (portail, `useDismissLayer`, classes `dialog-*`, focus initial sur « Annuler » : une frappe distraite n'approuve rien).
// ⛔ LE CHAMP N'EST MONTRÉ QUE LORSQUE LE SERVEUR L'A EXIGÉ (`codeRequested`) : le client ne connaît pas le drapeau (aucun contrat ne l'expose, consigne 1 b), le premier envoi part donc SANS code et c'est le 401 `MFA_INVALID`
// qui fait paraître le champ (S-492). Drapeau fermé, le champ ne paraît jamais.
// ⛔ La saisie passe par `checkMfaCode` (le module de l'étape du code de MFA-4) : vide ⇒ « Saisissez le code », chiffres arabo-indiens convertis, rien de rogné (aucun `maxLength`, D325). Le champ est VIDÉ dès l'envoi,
// AVANT la réponse (D360 : un champ contrôlé de React recopie sa valeur dans le document) ; l'envoi est à VOL UNIQUE (un code rejoué serait refusé et ferait paraître refusé un code juste).
// ⛔ Un refus de code et une limite de débit ont CHACUN leur texte (D217) : ceux de l'étape du code de la connexion, jamais un texte de panne ni de session expirée.
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDismissLayer } from "@zwadj/ui";
import { Field } from "../auth/auth-ui";
import { ADMIN_TEXTS } from "./admin-texts";
import { checkMfaCode, type MfaCodeProblem } from "./mfa/mfa-input";
import type { StepUpFailure } from "./stepup-errors";

const T = ADMIN_TEXTS.deletions.approveDialog;
const M = ADMIN_TEXTS.mfa;

export interface ApproveDeletionDialogProps {
  open: boolean;
  /** Le nombre de salles qui seraient archivées (celui de la liste). */
  venueCount: number;
  /** Le serveur a exigé un code : le champ est montré. */
  codeRequested: boolean;
  /** Le dernier échec du CODE, ou `null` (aucun code n'a encore été refusé). */
  failure: StepUpFailure | null;
  /** Une approbation est en vol : le bouton est inactif et « Annuler » aussi. */
  submitting: boolean;
  /** `undefined` : le premier envoi, sans code. */
  onConfirm: (code: string | undefined) => void;
  onCancel: () => void;
}

export function ApproveDeletionDialog({ open, venueCount, codeRequested, failure, submitting, onConfirm, onCancel }: ApproveDeletionDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  // Pendant l'attente, ni Échap ni le fond ne ferment : la requête est partie, la réponse décidera de la suite.
  const annuler = () => {
    if (!submitting) onCancel();
  };

  useDismissLayer({ open, panelRef, onDismiss: annuler, initialFocusRef: cancelRef, lockScroll: true });

  if (!open) return null;

  return createPortal(
    <div
      className="dialog-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) annuler();
      }}
    >
      <Panel
        panelRef={panelRef}
        cancelRef={cancelRef}
        venueCount={venueCount}
        codeRequested={codeRequested}
        failure={failure}
        submitting={submitting}
        onConfirm={onConfirm}
        onCancel={annuler}
      />
    </div>,
    document.body
  );
}

interface PanelProps extends Omit<ApproveDeletionDialogProps, "open"> {
  panelRef: React.RefObject<HTMLDivElement | null>;
  cancelRef: React.RefObject<HTMLButtonElement | null>;
}

/** Le corps de la boîte : monté à l'ouverture, démonté à la fermeture — la saisie, ses erreurs et le vol unique sont donc remis à zéro à CHAQUE ouverture. */
function Panel({ panelRef, cancelRef, venueCount, codeRequested, failure, submitting, onConfirm, onCancel }: PanelProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-desc`;
  const [saisie, setSaisie] = useState("");
  const [probleme, setProbleme] = useState<MfaCodeProblem | null>(null);
  const champ = useRef<HTMLInputElement | null>(null);
  const envoye = useRef(false);

  // Le vol unique se relâche quand l'attente se termine (un refus laisse la boîte ouverte et la saisie reprend).
  useEffect(() => {
    if (!submitting) envoye.current = false;
  }, [submitting]);

  // Le champ vient de paraître : le focus lui revient (après celui de « Annuler » que pose `useDismissLayer` à l'ouverture).
  useEffect(() => {
    if (!codeRequested) return;
    const minuteur = setTimeout(() => champ.current?.focus(), 0);
    return () => clearTimeout(minuteur);
  }, [codeRequested]);

  const envoyer = (evenement: React.FormEvent) => {
    evenement.preventDefault();
    if (submitting || envoye.current) return;
    if (!codeRequested) {
      envoye.current = true;
      onConfirm(undefined);
      return;
    }
    const verdict = checkMfaCode("code", saisie);
    if (!verdict.ok) {
      setProbleme(verdict.problem);
      return;
    }
    setProbleme(null);
    envoye.current = true;
    setSaisie("");
    onConfirm(verdict.value);
  };

  const erreurChamp = probleme === null ? undefined : probleme === "required" ? M.fieldRequired : M.fieldInvalid;

  return (
    <div ref={panelRef} className="dialog-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
      <form onSubmit={envoyer} noValidate>
        <h2 className="dialog-title" id={titleId}>
          {T.title}
        </h2>
        <p className="dialog-desc" id={descriptionId}>
          {T.description(venueCount)}
        </p>
        {codeRequested ? (
          <div className="admin-dialog-code">
            <p>{T.code.intro}</p>
            <Field label={T.code.label} required error={erreurChamp}>
              {({ id, describedBy, invalid, required }) => (
                <input
                  id={id}
                  ref={champ}
                  name="mfa-code"
                  type="text"
                  value={saisie}
                  onChange={(evenement) => setSaisie(evenement.target.value)}
                  autoComplete="one-time-code"
                  aria-describedby={describedBy}
                  aria-invalid={invalid || undefined}
                  required={required}
                  dir="ltr"
                />
              )}
            </Field>
          </div>
        ) : null}
        {failure !== null ? (
          <p className="alert alert-error" role="alert">
            {failure === "refused" ? M.verify.refused : M.rateLimited}
          </p>
        ) : null}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" ref={cancelRef} onClick={onCancel} disabled={submitting}>
            {T.cancel}
          </button>
          <button type="submit" className="btn btn-danger" disabled={submitting}>
            {submitting ? T.confirming : T.confirm}
          </button>
        </div>
      </form>
    </div>
  );
}
