// Rang 78 (D376, MFA-4) — l'écran du CODE D'INSCRIPTION (défi `ENROLL`, première étape) : celui que le script de promotion a remis à l'administrateur (valable 30 minutes ; l'inscription entière tient dans les 5 minutes du défi).
//
// PRÉSENTATIF, comme l'écran du code de connexion : texte d'erreur et état d'envoi reçus en propriétés, validation par le schéma PARTAGÉ du champ, saisie CONVERTIE à l'envoi, aucun `maxLength` (D325).
import { useEffect, useRef, useState } from "react";
import { Field, FormError } from "../../auth/auth-ui";
import { ADMIN_TEXTS } from "../admin-texts";
import { checkMfaCode, type MfaCodeProblem } from "./mfa-input";

const T = ADMIN_TEXTS.mfa;

export interface MfaEnrollCodeScreenProps {
  error: string | null;
  submitting: boolean;
  resetCount?: number;
  onSubmit: (enrollmentCode: string) => void;
  onBack: () => void;
}

export function MfaEnrollCodeScreen({ error, submitting, resetCount = 0, onSubmit, onBack }: MfaEnrollCodeScreenProps) {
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
    const verdict = checkMfaCode("enrollmentCode", saisie);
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
      <h1>{T.enroll.codeTitle}</h1>
      <p>{T.enroll.codeIntro}</p>
      <FormError message={erreurChamp === undefined ? error : null} />
      <Field label={T.enroll.codeLabel} required error={erreurChamp}>
        {({ id, describedBy, invalid, required }) => (
          <input
            id={id}
            ref={champ}
            name="mfa-enrollment-code"
            type="text"
            value={saisie}
            onChange={(evenement) => setSaisie(evenement.target.value)}
            autoComplete="off"
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            required={required}
            dir="ltr"
          />
        )}
      </Field>
      <button type="submit" className="btn btn-accent" disabled={submitting}>
        {submitting ? T.enroll.codeSubmitting : T.enroll.codeSubmit}
      </button>
      <button type="button" className="link-accent mfa-back" onClick={onBack}>
        {T.backToLogin}
      </button>
    </form>
  );
}
