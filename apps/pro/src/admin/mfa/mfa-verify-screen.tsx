// Rang 78 (D376, MFA-4, MF-8, MF-10, MF-13, MF-16, MF-17) — l'écran du CODE d'un administrateur (défi `VERIFY`) : un champ, un bouton, un retour.
//
// PRÉSENTATIF : il reçoit son texte d'erreur et son état d'envoi en propriétés, valide la saisie par les schémas PARTAGÉS (`checkMfaCode`) et appelle `onSubmit` avec la saisie CONVERTIE (chiffres arabo-indiens → ASCII).
// Le champ accepte le code à six chiffres de l'application OU un code de secours : le serveur distingue les deux. ⛔ Aucun `maxLength` (D325), aucun `inputMode` numérique (la saisie peut être un code de secours),
// `autoComplete="one-time-code"` pour que le navigateur propose le code, `dir="ltr"` (des chiffres et des tirets de gauche à droite, même sur une page arabe).
import { useEffect, useRef, useState } from "react";
import { Field, FormError } from "../../auth/auth-ui";
import { ADMIN_TEXTS } from "../admin-texts";
import { checkMfaCode, type MfaCodeProblem } from "./mfa-input";

const T = ADMIN_TEXTS.mfa;

export interface MfaVerifyScreenProps {
  /** Le texte d'un refus ou d'une panne déjà TRADUIT par l'appelant, ou `null`. */
  error: string | null;
  submitting: boolean;
  /** L'appelant l'incrémente après un REFUS : le champ est alors vidé (la saisie reprend). */
  resetCount?: number;
  onSubmit: (code: string) => void;
  onBack: () => void;
}

export function MfaVerifyScreen({ error, submitting, resetCount = 0, onSubmit, onBack }: MfaVerifyScreenProps) {
  const [saisie, setSaisie] = useState("");
  const [probleme, setProbleme] = useState<MfaCodeProblem | null>(null);
  const [dernierReset, setDernierReset] = useState(resetCount);
  const champ = useRef<HTMLInputElement>(null);

  // Un refus de l'appelant vide la saisie : l'état se DÉRIVE pendant le rendu (jamais un effet), le nœud du champ reste le même.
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
      <h1>{T.verify.title}</h1>
      <p>{T.verify.intro}</p>
      <FormError message={erreurChamp === undefined ? error : null} />
      <Field label={T.verify.codeLabel} required error={erreurChamp}>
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
      <button type="submit" className="btn btn-accent" disabled={submitting}>
        {submitting ? T.verify.submitting : T.verify.submit}
      </button>
      <button type="button" className="link-accent mfa-back" onClick={onBack}>
        {T.backToLogin}
      </button>
    </form>
  );
}
