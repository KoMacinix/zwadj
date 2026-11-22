// Rang 61 (D359, L36-4a) — P2 : LA CONNEXION DU PERSONNEL PAR MOT DE PASSE (« Profil du personnel »), puis P-PIN quand le serveur rend un PIN.
//
// ⛔ ME-11 : un titre, des libellés et une aide qui DISTINGUENT cet écran de la connexion du compte commun (ici un NOM DE COMPTE, pas une adresse e-mail). ⛔ R-3 de D341 : tous les refus d'identifiants sont UN message
// (compte inconnu, membre désactivé, mauvais mot de passe, pause, temporaire expiré) — l'écran ne le décompose jamais. ⛔ S-302 : l'aide « demandez à votre responsable » est PERMANENTE, jamais conditionnée par une
// réponse (ce serait un oracle) ; aucun décompte d'essais. ⛔ ME-6 : un refus, une limite de débit et une panne se lisent trois fois différemment (`classifyStaffError`). ⛔ ME-10 : un envoi à la fois — un second
// clic ou un second `submit` pendant la requête n'en part pas.
// ⛔ ME-1 : le PIN rendu par la connexion vit dans l'état LOCAL de cet écran, le temps de l'écran du secret ; le fournisseur de la couche ne le reçoit jamais — il ne reçoit que le MEMBRE, à l'acquittement.
// ⚠ S-310 : tant que le lot b n'est pas livré, un poste reconnu (l'état « pin ») voit CET écran — la connexion par mot de passe marche toujours.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { staffLoginSchema, type StaffLoginDTO } from "@zwadj/types";
import { validate, type FieldErrors } from "@zwadj/api-client";
import { Field, FormError, LangToggle, PasswordField, useValidationMessage } from "../auth/auth-ui";
import { classifyStaffError, staffProblemMessageKey } from "./staff-errors";
import { useStaffLayer } from "./staff-layer-context";
import { StaffSecretScreen } from "./staff-secret-screen";
import { StaffShell } from "./staff-shell";

export function StaffEntryScreen() {
  const { t } = useTranslation();
  const layer = useStaffLayer();
  const tval = useValidationMessage();
  const [accountName, setAccountName] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  /** Le membre ET son PIN, le temps de l'écran du secret — l'état LOCAL de cet écran, nulle part ailleurs (ME-1). */
  const [issued, setIssued] = useState<{ member: StaffLoginDTO["member"]; pin: string } | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    setFormError(null);
    const checked = validate(staffLoginSchema, { accountName, password });
    if (checked.errors) {
      setFieldErrors(checked.errors);
      return;
    }
    setFieldErrors({});
    inFlight.current = true;
    setSubmitting(true);
    try {
      const result = await layer.login(checked.data);
      if (result.pin === null) layer.adopt(result.member);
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
        title={t("staff.ui.secret.pinTitle")}
        notice={t("staff.ui.secret.pinNotice")}
        secret={issued.pin}
        acknowledgeLabel={t("staff.ui.secret.ack")}
        onAcknowledge={() => {
          const member = issued.member;
          setIssued(null);
          layer.adopt(member);
        }}
      />
    );
  }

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
      <form className="form" onSubmit={(event) => void submit(event)} noValidate>
        <h1>{t("staff.ui.entry.title")}</h1>
        <p className="staff-intro">{t("staff.ui.entry.intro")}</p>
        <FormError message={formError} />
        <Field label={t("staff.ui.entry.accountName")} required error={tval(fieldErrors.accountName)}>
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              type="text"
              value={accountName}
              onChange={(event) => setAccountName(event.target.value)}
              autoComplete="username"
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              required={required}
            />
          )}
        </Field>
        <PasswordField
          label={t("staff.ui.entry.password")}
          required
          value={password}
          onChange={setPassword}
          error={tval(fieldErrors.password)}
          autoComplete="current-password"
        />
        <button type="submit" className="btn btn-accent" disabled={submitting}>
          {submitting ? t("staff.ui.entry.submitting") : t("staff.ui.entry.submit")}
        </button>
        <p className="staff-help">{t("staff.ui.entry.help")}</p>
      </form>
    </StaffShell>
  );
}
