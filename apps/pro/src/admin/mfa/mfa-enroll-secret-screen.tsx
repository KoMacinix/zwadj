// Rang 78 (D376, MFA-4, MF-6) — l'écran de la CLÉ et du PREMIER CODE (défi `ENROLL`, seconde étape) : la clé groupée par quatre et le lien `otpauth://`, rendus UNE fois par le serveur, puis le premier code de l'application.
//
// ⛔ MF-6 : la clé et le lien ne sont affichés qu'en TEXTE — jamais un `href`, jamais un attribut (un attribut serait un second lieu du secret, S-489). Cet écran les reçoit en PROPRIÉTÉS, n'importe aucun fournisseur ni aucun
// routage, et ne les confie à personne : l'appelant (le flux) les garde dans SON état local le temps de l'écran, et les efface dès que le premier code est confirmé. Les deux valeurs sont de gauche à droite (`dir="ltr"`),
// même sur une page arabe, et passent à la ligne au lieu d'élargir la page. Le champ du premier code est celui de la connexion : mêmes règles (aucun `maxLength`, saisie convertie à l'envoi).
import { useEffect, useRef, useState } from "react";
import { Field, FormError } from "../../auth/auth-ui";
import { ADMIN_TEXTS } from "../admin-texts";
import { checkMfaCode, type MfaCodeProblem } from "./mfa-input";

const T = ADMIN_TEXTS.mfa;

export interface MfaEnrollSecretScreenProps {
  secret: string;
  otpauthUrl: string;
  error: string | null;
  submitting: boolean;
  resetCount?: number;
  onSubmit: (code: string) => void;
  onBack: () => void;
}

export function MfaEnrollSecretScreen({ secret, otpauthUrl, error, submitting, resetCount = 0, onSubmit, onBack }: MfaEnrollSecretScreenProps) {
  const [saisie, setSaisie] = useState("");
  const [probleme, setProbleme] = useState<MfaCodeProblem | null>(null);
  const [dernierReset, setDernierReset] = useState(resetCount);
  const champ = useRef<HTMLInputElement>(null);

  if (resetCount !== dernierReset) {
    setDernierReset(resetCount);
    setSaisie("");
  }

  useEffect(() => {
    champ.current?.focus();
  }, []);

  const envoyer = (evenement: React.FormEvent) => {
    evenement.preventDefault();
    if (submitting) return;
    const verdict = checkMfaCode("code", saisie);
    if (!verdict.ok) {
      setProbleme(verdict.problem);
      return;
    }
    setProbleme(null);
    onSubmit(verdict.value);
  };

  const erreurChamp = probleme === null ? undefined : probleme === "required" ? T.fieldRequired : T.fieldInvalid;

  return (
    <form className="form" onSubmit={envoyer} noValidate>
      <h1>{T.enroll.secretTitle}</h1>
      <p>{T.enroll.secretIntro}</p>
      <div className="mfa-secret">
        <p className="mfa-secret-label">{T.enroll.keyLabel}</p>
        <p className="mfa-secret-value" dir="ltr" data-mfa-key="">
          {secret}
        </p>
        <p className="mfa-secret-label">{T.enroll.linkLabel}</p>
        <p className="mfa-secret-value mfa-secret-link" dir="ltr" data-mfa-link="">
          {otpauthUrl}
        </p>
      </div>
      <p>{T.enroll.firstCodeIntro}</p>
      <FormError message={erreurChamp === undefined ? error : null} />
      <Field label={T.enroll.firstCodeLabel} required error={erreurChamp}>
        {({ id, describedBy, invalid, required }) => (
          <input
            id={id}
            ref={champ}
            name="mfa-first-code"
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
      <button type="submit" className="btn btn-accent" disabled={submitting}>
        {submitting ? T.enroll.confirmSubmitting : T.enroll.confirmSubmit}
      </button>
      <button type="button" className="link-accent mfa-back" onClick={onBack}>
        {T.backToLogin}
      </button>
    </form>
  );
}
