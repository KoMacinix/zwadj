// Rang 61 (D359, L36-4a) — P3 : LE CHANGEMENT DE MOT DE PASSE DU PERSONNEL (K-18), obligatoire (l'écran de la garde) et volontaire (la boîte de dialogue du menu, S-305 : le même formulaire, il ne coûte rien de plus).
//
// ⛔ Tant que le mot de passe est à changer, RIEN d'autre n'est accessible : la garde ne monte pas l'application (le serveur répond d'ailleurs 403 `STAFF_CAPABILITY_DENIED` à tout autre appel). ⛔ La confirmation se
// vérifie À L'ÉCRAN (une saisie qui ne correspond pas ne part pas) ; la politique du nouveau mot de passe est celle du CONTRAT (`staffPasswordChangeSchema`, importé, jamais recopié, D147). ⛔ ME-6 : « mot de passe
// actuel faux », « identique à l'ancien », « trop courant » sont des REFUS avec leur message — jamais « indisponible ». ⛔ ME-10 : un envoi à la fois.
// ⛔ ME-1 : quand le serveur rend un PIN neuf (la règle d'émission de D356), il passe par l'écran du secret, dans l'état LOCAL de ce formulaire ; le fournisseur ne reçoit que le membre, à l'acquittement.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { staffPasswordChangeSchema, type StaffPasswordChangeDTO } from "@zwadj/types";
import { validate, type FieldErrors } from "@zwadj/api-client";
import { FormError, LangToggle, PasswordField, useValidationMessage } from "../auth/auth-ui";
import { classifyStaffError, staffProblemMessageKey } from "./staff-errors";
import { useStaffLayer } from "./staff-layer-context";
import { StaffSecretScreen } from "./staff-secret-screen";
import { StaffShell } from "./staff-shell";

export function StaffPasswordForm({ mandatory, onClose }: { mandatory: boolean; onClose?: () => void }) {
  const { t } = useTranslation();
  const layer = useStaffLayer();
  const tval = useValidationMessage();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const inFlight = useRef(false);
  /** Le membre ET son PIN neuf, le temps de l'écran du secret — l'état LOCAL de ce formulaire (ME-1). */
  const [issued, setIssued] = useState<{ member: StaffPasswordChangeDTO["member"]; pin: string } | null>(null);

  const finish = (member: StaffPasswordChangeDTO["member"]) => {
    layer.adopt(member);
    if (!mandatory) setDone(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    setFormError(null);
    const checked = validate(staffPasswordChangeSchema, { currentPassword: current, newPassword: next });
    const errors: FieldErrors = { ...(checked.errors ?? {}) };
    if (confirmation !== next) errors.confirmation = "staff.ui.password.mismatch";
    if (checked.errors || errors.confirmation) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    inFlight.current = true;
    setSubmitting(true);
    try {
      const result = await layer.changePassword(checked.data);
      if (result.pin === null) finish(result.member);
      else setIssued({ member: result.member, pin: result.pin });
    } catch (error) {
      setFormError(t(staffProblemMessageKey(classifyStaffError(error))));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  if (issued !== null) {
    return (
      <StaffSecretScreen
        embedded={!mandatory}
        title={t("staff.ui.secret.pinTitle")}
        notice={t("staff.ui.secret.pinNotice")}
        secret={issued.pin}
        acknowledgeLabel={t("staff.ui.secret.ack")}
        onAcknowledge={() => {
          const member = issued.member;
          setIssued(null);
          finish(member);
        }}
      />
    );
  }

  if (done) {
    return (
      <div className="state-panel">
        <p role="status">{t("staff.ui.password.done")}</p>
        <button type="button" className="btn btn-accent" onClick={onClose}>
          {t("staff.ui.password.close")}
        </button>
      </div>
    );
  }

  const formulaire = (
    <form className="form" onSubmit={(event) => void submit(event)} noValidate>
      <p className="staff-intro">{mandatory ? t("staff.ui.password.mandatoryIntro") : t("staff.ui.password.voluntaryIntro")}</p>
      <FormError message={formError} />
      <PasswordField label={t("staff.ui.password.current")} required value={current} onChange={setCurrent} error={tval(fieldErrors.currentPassword)} autoComplete="current-password" />
      <PasswordField label={t("staff.ui.password.new")} required value={next} onChange={setNext} error={tval(fieldErrors.newPassword)} autoComplete="new-password" />
      <PasswordField label={t("staff.ui.password.confirm")} required value={confirmation} onChange={setConfirmation} error={tval(fieldErrors.confirmation)} autoComplete="new-password" />
      <button type="submit" className="btn btn-accent" disabled={submitting}>
        {submitting ? t("staff.ui.password.submitting") : t("staff.ui.password.submit")}
      </button>
      {!mandatory ? (
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {t("staff.ui.password.cancel")}
        </button>
      ) : null}
    </form>
  );

  // La boîte de dialogue porte son propre titre ; l'écran de la garde est PLEINE PAGE — rien d'autre n'est accessible, mais « Quitter ce poste » reste offert.
  if (!mandatory) return formulaire;
  return (
    <StaffShell
      footer={
        <>
          <button type="button" className="link-accent" onClick={() => void layer.leave()}>
            {t("staff.ui.entry.leave")}
          </button>
          <LangToggle />
        </>
      }
    >
      <h1>{t("staff.ui.password.title")}</h1>
      {formulaire}
    </StaffShell>
  );
}
