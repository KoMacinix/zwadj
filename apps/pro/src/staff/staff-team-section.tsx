// Rang 63 (D361, L36-4c) — P1 : LA SECTION « ÉQUIPE » DE LA PAGE COMPTE, LA SEULE PORTE DE LA COUCHE DU PERSONNEL (M06 : K-14 est le seul écrivain du drapeau ; cette section est le seul écran qui l'appelle).
//
// ⛔ Ce que la section décide, UN seul endroit :
//   · couche éteinte, e-mail DIT vérifié (`emailVerified === true` : un champ absent n'ouvre rien) : ce que la couche change et l'AVERTISSEMENT « cela ne se défait pas » (Q3 (a)) sont écrits AVANT tout geste (S-337) ;
//     le formulaire du responsable n'apparaît qu'au clic (S-333 : la page d'un pro qui ne s'en sert pas ne porte ni champ ni appel de plus) ; ses règles sont celles du CONTRAT (`staffActivateSchema`, importé, D147), la
//     confirmation du mot de passe se vérifie À L'ÉCRAN ; l'envoi du formulaire N'APPELLE RIEN : il ouvre une boîte de confirmation qui REDIT l'avertissement et nomme le responsable ; seul « Confirmer » appelle K-14,
//     à VOL UNIQUE (ME-10) ;
//   · couche éteinte, e-mail non vérifié : une carte qui renvoie vers la section e-mail (une ancre), sans formulaire ni appel — K-14 le refuserait (403) ;
//   · couche allumée, le MANAGER identifié : « l'équipe est en place », à son nom, et LA GESTION DES MEMBRES (rang 70, D368 : `StaffMembersPanel`) ; un employé : RIEN (P1 : « ensuite, le Manager seulement ») ;
//     sous un verrou, la carte du Manager reste MONTÉE (masquée et inerte par le portillon, S-298) : elle se tient au rôle du dernier membre identifié, un autre membre remonte l'application.
// ⛔ ME-1 : le PIN rendu par K-14 vit dans l'état LOCAL de cette section, le temps de l'écran du secret (un seul bouton, jamais copier ni imprimer) ; le fournisseur ne reçoit que le MEMBRE, à l'acquittement. Tant que le PIN
// est affiché, la couche reste « éteinte » à l'écran (le fournisseur retient ses lectures). ⛔ S-335 : si la section DISPARAÎT pendant que le PIN est affiché (on quitte la page), cela vaut acquittement — le Manager est
// adopté au démontage, comme le ferait un rechargement ; le PIN est perdu (« il ne sera plus affiché »).
// ⛔ ME-6 : un refus métier, une limite de débit et une panne se lisent trois fois différemment (`classifyStaffError`) ; un 409 « déjà activée » fait relire K-17 par le fournisseur (un autre onglet l'a fait).
// ⚠ LIMITES ÉCRITES : la couche ne s'éteint plus (aucune route ne remet le drapeau à nul, Q3 (a)) ; un PIN perdu avant d'être noté ne se revoit pas, et la connexion par mot de passe n'en rend pas un neuf tant qu'il est
// valable (D356 : trois PIN faux le verrouillent, puis le mot de passe en rend un neuf) ; un PRO connecté a toujours, aujourd'hui, un e-mail vérifié (la connexion le refuse sinon) : la carte « e-mail » est une précondition
// défensive (LC-13).
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { validate, type FieldErrors } from "@zwadj/api-client";
import { ConfirmDialog } from "@zwadj/ui";
import { staffActivateSchema, type StaffActivateInput, type StaffMemberDTO } from "@zwadj/types";
import { useAuth } from "../auth/auth-context";
import { Field, FormError, PasswordField, useValidationMessage } from "../auth/auth-ui";
import { classifyStaffError, staffProblemMessageKey } from "./staff-errors";
import { StaffMembersPanel } from "./staff-members-section";
import { useStaffLayer } from "./staff-layer-context";
import { StaffSecretScreen } from "./staff-secret-screen";

/** L'ancre de la section « Équipe » de la page Compte. */
export const ACCOUNT_TEAM_SECTION_ID = "account-team";
/** L'ancre de la section e-mail de la page Compte : la carte « e-mail à vérifier » y renvoie. Un seul endroit : la page Compte la pose, la section la vise. */
export const ACCOUNT_EMAIL_SECTION_ID = "account-email";

export function StaffTeamSection() {
  const { user } = useAuth();
  const layer = useStaffLayer();
  // le rôle du dernier membre identifié (nul couche éteinte) : il survit au verrou, la carte aussi
  if (layer.accessRole === "MANAGER") return <TeamActive />;
  if (layer.phase !== "off") return null;
  if (user?.emailVerified === true) return <TeamActivation />;
  return <TeamEmailRequired />;
}

function TeamCard({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section className="account-section" id={ACCOUNT_TEAM_SECTION_ID} aria-labelledby={titleId}>
      <h2 id={titleId}>{t("staff.ui.team.title")}</h2>
      {children}
    </section>
  );
}

function TeamActive() {
  const { t } = useTranslation();
  const { member, lastMember } = useStaffLayer();
  // sous le verrou `member` est nul : le dernier membre identifié reste « moi » (LA-18)
  const me = member ?? lastMember;
  return (
    <TeamCard>
      <p className="account-hint">{t("staff.ui.team.activeBody", { name: me?.accountName ?? "", role: t("staff.ui.pin.roleManager") })}</p>
      <StaffMembersPanel ownId={me?.id ?? null} />
    </TeamCard>
  );
}

function TeamEmailRequired() {
  const { t } = useTranslation();
  return (
    <TeamCard>
      <p className="account-hint">{t("staff.ui.team.intro")}</p>
      <p className="account-hint">{t("staff.ui.team.emailRequired")}</p>
      <a className="link-accent" href={`#${ACCOUNT_EMAIL_SECTION_ID}`}>
        {t("staff.ui.team.emailLink", { section: t("account.ui.email.title") })}
      </a>
    </TeamCard>
  );
}

function TeamActivation() {
  const { t } = useTranslation();
  const layer = useStaffLayer();
  const tval = useValidationMessage();
  const [open, setOpen] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** Ce que la boîte de confirmation va envoyer : la saisie VALIDÉE, figée au moment de l'envoi du formulaire. */
  const [pending, setPending] = useState<StaffActivateInput | null>(null);
  const inFlight = useRef(false);
  /** Le Manager ET son PIN, le temps de l'écran du secret — l'état LOCAL de cette section, nulle part ailleurs (ME-1). */
  const [issued, setIssued] = useState<{ member: StaffMemberDTO; pin: string } | null>(null);
  /** Le Manager qui attend son adoption : lu au démontage (S-335). */
  const awaiting = useRef<StaffMemberDTO | null>(null);
  const adopt = layer.adopt;
  const adoptRef = useRef(adopt);
  useEffect(() => {
    adoptRef.current = adopt;
  }, [adopt]);
  useEffect(
    () => () => {
      const member = awaiting.current;
      if (member === null) return;
      awaiting.current = null;
      adoptRef.current(member);
    },
    []
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const checked = validate(staffActivateSchema, { accountName, password });
    const errors: FieldErrors = { ...(checked.errors ?? {}) };
    if (confirmation !== password) errors.confirmation = "staff.ui.password.mismatch";
    if (checked.errors || errors.confirmation) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setPending(checked.data);
  };

  const send = async (input: StaffActivateInput) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    try {
      const result = await layer.activate(input);
      awaiting.current = result.member;
      setIssued({ member: result.member, pin: result.pin });
    } catch (error) {
      setFormError(t(staffProblemMessageKey(classifyStaffError(error))));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  if (issued !== null) {
    return (
      <TeamCard>
        <StaffSecretScreen
          embedded
          title={t("staff.ui.secret.pinTitle")}
          notice={t("staff.ui.secret.pinNotice")}
          secret={issued.pin}
          acknowledgeLabel={t("staff.ui.secret.ack")}
          onAcknowledge={() => {
            const member = issued.member;
            awaiting.current = null;
            setIssued(null);
            layer.adopt(member);
          }}
        />
      </TeamCard>
    );
  }

  return (
    <TeamCard>
      <p className="account-hint">{t("staff.ui.team.intro")}</p>
      <ul className="account-hint">
        <li>{t("staff.ui.team.changesAccount")}</li>
        <li>{t("staff.ui.team.changesPin")}</li>
        <li>{t("staff.ui.team.changesManager")}</li>
      </ul>
      <p className="account-hint">
        <strong>{t("staff.ui.team.warning")}</strong>
      </p>
      {open ? (
        <form noValidate onSubmit={submit}>
          <p className="account-hint">{t("staff.ui.team.formIntro")}</p>
          <FormError message={formError} />
          <Field label={t("staff.ui.team.accountName")} required hint={t("staff.ui.team.accountNameHint")} error={tval(fieldErrors.accountName)}>
            {({ id, describedBy, invalid, required }) => (
              <input
                id={id}
                type="text"
                autoComplete="username"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                required={required}
              />
            )}
          </Field>
          <PasswordField label={t("staff.ui.team.password")} required value={password} onChange={setPassword} error={tval(fieldErrors.password)} autoComplete="new-password" />
          <PasswordField label={t("staff.ui.team.confirmation")} required value={confirmation} onChange={setConfirmation} error={tval(fieldErrors.confirmation)} autoComplete="new-password" />
          <button type="submit" className="btn btn-accent" disabled={submitting}>
            {submitting ? t("staff.ui.team.submitting") : t("staff.ui.team.submit")}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={submitting}
            onClick={() => {
              setOpen(false);
              setFieldErrors({});
              setFormError(null);
            }}
          >
            {t("staff.ui.team.cancel")}
          </button>
        </form>
      ) : (
        <button type="button" className="btn btn-accent" onClick={() => setOpen(true)}>
          {t("staff.ui.team.start")}
        </button>
      )}
      <ConfirmDialog
        open={pending !== null}
        title={t("staff.ui.team.confirmTitle")}
        description={`${t("staff.ui.team.confirmBody", { name: pending?.accountName ?? "" })} ${t("staff.ui.team.warning")}`}
        confirmLabel={t("staff.ui.team.confirmCta")}
        cancelLabel={t("staff.ui.team.cancel")}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          const input = pending;
          setPending(null);
          if (input !== null) void send(input);
        }}
      />
    </TeamCard>
  );
}
