// Rang 70 (D368, L36-4e) — P9 : LA GESTION DES MEMBRES, dans la section « Équipe » de la page Compte, pour le MANAGER seul (la section qui la monte en décide ; le serveur reste l'autorité, R-3).
//
// ⛔ Ce que l'écran fait : la liste (K-19) — nom, rôle, état (le jugement du serveur), dernière connexion au fuseau d'Alger — ; « Ajouter un membre » (K-20, nom et rôle, aucun rôle présélectionné : aucune route ne le
// change) ; « Réinitialiser » (K-21) et « Désactiver » (K-22) derrière une boîte qui dit ce qu'ils font ; sur MA ligne, ni l'un ni l'autre, mais « Changer mon mot de passe » (S-305). La liste est RELUE après chaque
// geste, réussi ou non (R-3) : une issue inconnue (réseau coupé) se lit sur la liste, jamais devinée.
// ⛔ R-2, ME-1 — LE TEMPORAIRE : séparé du membre par `splitTemporarySecret` ; il vit dans l'état LOCAL de ce composant, le temps de l'écran du secret (un seul bouton, jamais copier ni imprimer) ; ni le fournisseur,
// ni l'adresse, ni l'historique, ni un stockage, ni un attribut ne le voient ; à « Je l'ai noté » ou au démontage il n'est plus nulle part. Zwadj ne l'envoie à personne (D325) : l'écran le dit.
// ⛔ R-4 — un échec de geste reste près de SA ligne (`useRowFailures`, le patron de D367), effacé au geste suivant CONFIRMÉ sur elle (ouvrir puis annuler une boîte ne l'efface pas) ; un refus de capacité reste au
// bandeau de la section (D362).
// ⛔ S-298, LA-6 — sous le verrou, ce composant reste MONTÉ (masqué et inerte par le portillon) : ce que le Manager remplissait revient quand LUI se ré-identifie ; un autre membre remonte l'application et ne trouve
// rien. Les boîtes, elles, sont des portails hors du conteneur masqué : elles se FERMENT au verrou. Aucun appel de membres sous le verrou ; la liste est relue à la réouverture.
// ⛔ Rang 71 (D369, L36-3c, (D), S-402 — S-386 remplacée) — LE TEMPORAIRE NE SURVIT PAS AU VERROU : sous le verrou la page est cachée, pas vidée (ME-3), et le mot de passe d'un AUTRE compte n'y attend pas. Il est
// effacé dès que l'application se couvre (et l'écran du secret ne se rend que couche ACTIVE : aucune image sous le verrou) ; le portillon a gardé le NOM du membre, et la carte DIT au même responsable revenu que le
// mot de passe n'a pas été noté et qu'il faut réinitialiser ; la phrase part au geste suivant confirmé.
// ⚠ LIMITES ÉCRITES : quitter la page pendant que le temporaire est affiché le perd (le membre existe : réinitialiser) ; « masqué » n'est pas « effacé de la mémoire de la page » (ME-3) ; un membre désactivé ne se
// réactive pas et son nom reste pris (Q1).
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { validate, type FieldErrors } from "@zwadj/api-client";
import { ConfirmDialog } from "@zwadj/ui";
import { StaffRole, formatInstantDate, staffMemberCreateSchema, type StaffMemberListItemDTO } from "@zwadj/types";
import { Field, FormError, useValidationMessage } from "../auth/auth-ui";
import { RowFailure, useRowFailures } from "../lib/row-failures";
import { StaffOnly } from "./staff-access-view";
import { classifyStaffError, isCapabilityRefusal, staffProblemMessageKey, type StaffProblem } from "./staff-errors";
import { useStaffLayer, useStaffMembersApi } from "./staff-layer-context";
import { MEMBER_ROLE_KEYS, MEMBER_STATE_KEYS, readMembers, rowKind, splitTemporarySecret, type IssuedSecret } from "./staff-members";
import { StaffPasswordDialog } from "./staff-password-dialog";
import { StaffSecretScreen } from "./staff-secret-screen";

type Gesture = { kind: "reset" | "disable"; member: StaffMemberListItemDTO };

const ROLE_CHOICES = [StaffRole.MANAGER, StaffRole.EMPLOYEE] as const;
const OUTAGE: StaffProblem = { kind: "outage" };
/** Les textes de chaque boîte, écrits en toutes lettres : la garde du catalogue ne voit pas une clé bâtie à la volée. */
const CONFIRM_TEXTS = {
  reset: { title: "staff.ui.members.resetTitle", body: "staff.ui.members.resetBody", cta: "staff.ui.members.resetCta" },
  disable: { title: "staff.ui.members.disableTitle", body: "staff.ui.members.disableBody", cta: "staff.ui.members.disableCta" }
} as const;

export function StaffMembersPanel({ ownId }: { ownId: string | null }) {
  const { t, i18n } = useTranslation();
  const api = useStaffMembersApi();
  const layer = useStaffLayer();
  const open = layer.phase === "active";
  const tval = useValidationMessage();
  const say = useCallback((problem: StaffProblem) => t(staffProblemMessageKey(problem)), [t]);

  // ── la liste (K-19) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const [members, setMembers] = useState<StaffMemberListItemDTO[] | null>(null);
  const [listProblem, setListProblem] = useState<StaffProblem | null>(null);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const ticket = (latest.current += 1);
    try {
      const read = readMembers(await api.listMembers());
      if (ticket !== latest.current) return;
      if (read === null) {
        setListProblem(OUTAGE);
        return;
      }
      setMembers(read);
      setListProblem(null);
    } catch (error) {
      if (ticket === latest.current) setListProblem(classifyStaffError(error));
    }
  }, [api]);
  // au montage, et à chaque réouverture après un verrou ; jamais sous le verrou
  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  // ── les gestes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const { failures, forget, record } = useRowFailures();
  const [capability, setCapability] = useState<StaffProblem | null>(null);
  const [pending, setPending] = useState<Gesture | null>(null);
  const [busy, setBusy] = useState<ReadonlySet<string>>(() => new Set());
  /** Le temporaire, le temps de l'écran du secret — l'état LOCAL de ce composant, nulle part ailleurs (ME-1). */
  const [issued, setIssued] = useState<{ name: string; secret: IssuedSecret } | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  // un verrou referme les boîtes : elles sont hors du conteneur masqué ; ⛔ rang 71, (D) : et il EFFACE le temporaire (le portillon en a gardé le NOM)
  useEffect(() => {
    if (open) return;
    setIssued(null);
    setPending(null);
    setPasswordOpen(false);
  }, [open]);

  // ⛔ Rang 71 (D369, (D), S-402) — le portillon apprend qu'un temporaire est À L'ÉCRAN : le NOM du membre, jamais le secret (ME-1) ; `null` à l'acquittement et au démontage (quitter la page : comportement d'avant).
  const { temporaryShown, dismissUnnoted } = layer;
  useEffect(() => {
    temporaryShown(issued === null ? null : issued.name);
  }, [issued, temporaryShown]);
  useEffect(() => () => temporaryShown(null), [temporaryShown]);

  // la boîte se ferme à la confirmation et les gestes de la ligne s'éteignent le temps du vol : un seul appel
  const run = async ({ kind, member }: Gesture) => {
    const { id } = member;
    setBusy((all) => new Set(all).add(id));
    setCapability(null);
    dismissUnnoted();
    forget(id);
    try {
      if (kind === "disable") {
        await api.disableMember(id);
      } else {
        const split = splitTemporarySecret(await api.resetMemberPassword(id));
        if (split === null) record(id, new Error("Réponse inattendue de la réinitialisation."));
        else setIssued({ name: split.member.accountName, secret: split.secret });
      }
    } catch (error) {
      if (isCapabilityRefusal(error)) setCapability(classifyStaffError(error));
      else record(id, error);
    } finally {
      setBusy((all) => new Set([...all].filter((other) => other !== id)));
      void load();
    }
  };

  // ── ajouter (K-20) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const [adding, setAdding] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [role, setRole] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const createInFlight = useRef(false);
  const roleName = useId();
  const roleErrorId = `${roleName}-err`;

  const closeForm = () => {
    setAdding(false);
    setAccountName("");
    setRole("");
    setFieldErrors({});
    setFormError(null);
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (createInFlight.current) return;
    setFormError(null);
    setCapability(null);
    const checked = validate(staffMemberCreateSchema, { accountName, role: role === "" ? undefined : role });
    if (checked.errors) {
      setFieldErrors(checked.errors);
      return;
    }
    setFieldErrors({});
    dismissUnnoted();
    createInFlight.current = true;
    setCreating(true);
    try {
      const split = splitTemporarySecret(await api.createMember(checked.data));
      if (split === null) setFormError(say(OUTAGE));
      else {
        closeForm();
        setIssued({ name: split.member.accountName, secret: split.secret });
      }
    } catch (error) {
      if (isCapabilityRefusal(error)) setCapability(classifyStaffError(error));
      else setFormError(say(classifyStaffError(error)));
    } finally {
      createInFlight.current = false;
      setCreating(false);
      void load();
    }
  };

  if (issued !== null && open) {
    return (
      <div className="staff-temporary">
        <StaffSecretScreen
          embedded
          title={t("staff.ui.members.secretTitle", { name: issued.name })}
          notice={`${t("staff.ui.secret.pinNotice")} ${t("staff.ui.members.secretSend")} ${t("staff.ui.members.secretExpiry", { date: formatInstantDate(issued.secret.expiresAt, i18n.language) })}`}
          secret={issued.secret.password}
          acknowledgeLabel={t("staff.ui.secret.ack")}
          onAcknowledge={() => setIssued(null)}
        />
      </div>
    );
  }

  const confirmTexts = CONFIRM_TEXTS[pending?.kind === "disable" ? "disable" : "reset"];
  const roleError = tval(fieldErrors.role);

  return (
    <div className="staff-admin">
      <h3>{t("staff.ui.members.title")}</h3>
      {open && layer.unnotedTemporary !== null ? (
        <p className="alert alert-error" role="status">
          {t("staff.ui.members.secretLost", { name: layer.unnotedTemporary })}
        </p>
      ) : null}
      {capability !== null ? (
        <p className="alert alert-error" role="alert">
          {say(capability)}
        </p>
      ) : null}
      {listProblem !== null ? (
        <div className="staff-list-problem">
          <p className="field-error" role="alert">
            {say(listProblem)}
          </p>
          {listProblem.kind === "rights" ? null : (
            <button type="button" className="btn btn-ghost" onClick={() => void load()}>
              {t("staff.ui.unknown.retry")}
            </button>
          )}
        </div>
      ) : null}
      {members === null ? (
        listProblem === null ? (
          <p className="account-hint">{t("common.loading")}</p>
        ) : null
      ) : (
        <ul className="staff-roster">
          {members.map((member) => {
            const kind = rowKind(member, ownId);
            const inFlight = busy.has(member.id);
            return (
              <li key={member.id} className="staff-roster-row">
                <p className="staff-roster-head">
                  <strong className="staff-member-name" dir="auto">
                    {member.accountName}
                  </strong>
                  {kind === "own" ? <span className="account-hint">{t("staff.ui.members.you")}</span> : null}
                </p>
                <p className="account-hint">
                  {t(MEMBER_ROLE_KEYS[member.role])} · {t(MEMBER_STATE_KEYS[member.state])}
                </p>
                <p className="account-hint">
                  {member.lastLoginAt === null ? t("staff.ui.members.neverLoggedIn") : t("staff.ui.members.lastLogin", { date: formatInstantDate(member.lastLoginAt, i18n.language) })}
                </p>
                {kind === "own" ? (
                  <div className="staff-roster-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => setPasswordOpen(true)}>
                      {t("staff.ui.menu.changePassword")}
                    </button>
                  </div>
                ) : kind === "manage" ? (
                  <div className="staff-roster-actions">
                    <StaffOnly access="staff.resetMemberPassword">
                      <button type="button" className="btn btn-ghost" disabled={inFlight} onClick={() => setPending({ kind: "reset", member })}>
                        {t("staff.ui.members.reset")}
                      </button>
                    </StaffOnly>
                    <StaffOnly access="staff.disableMember">
                      <button type="button" className="btn btn-ghost" disabled={inFlight} onClick={() => setPending({ kind: "disable", member })}>
                        {t("staff.ui.members.disable")}
                      </button>
                    </StaffOnly>
                  </div>
                ) : null}
                {failures.has(member.id) ? <RowFailure message={say(classifyStaffError(failures.get(member.id)))} /> : null}
              </li>
            );
          })}
        </ul>
      )}

      {members === null ? null : adding ? (
        <form noValidate onSubmit={(event) => void create(event)} className="staff-add">
          <FormError message={formError} />
          <Field label={t("staff.ui.members.accountName")} required hint={t("staff.ui.members.accountNameHint")} error={tval(fieldErrors.accountName)}>
            {({ id, describedBy, invalid, required }) => (
              <input
                id={id}
                type="text"
                autoComplete="off"
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                required={required}
              />
            )}
          </Field>
          <fieldset className="staff-role" aria-describedby={roleError ? roleErrorId : undefined}>
            <legend>{t("staff.ui.members.role")}</legend>
            {ROLE_CHOICES.map((choice) => (
              <label key={choice}>
                <input type="radio" name={roleName} value={choice} checked={role === choice} onChange={() => setRole(choice)} required />
                <span>{t(MEMBER_ROLE_KEYS[choice])}</span>
              </label>
            ))}
            {roleError ? (
              <p className="field-error" id={roleErrorId} role="alert">
                {roleError}
              </p>
            ) : (
              <p className="field-hint">{t("staff.ui.members.roleHint")}</p>
            )}
          </fieldset>
          <div className="staff-roster-actions">
            <button type="submit" className="btn btn-accent" disabled={creating}>
              {creating ? t("staff.ui.members.creating") : t("staff.ui.members.create")}
            </button>
            <button type="button" className="btn btn-ghost" disabled={creating} onClick={closeForm}>
              {t("staff.ui.team.cancel")}
            </button>
          </div>
        </form>
      ) : (
        <StaffOnly access="staff.createMember">
          <button type="button" className="btn btn-accent" onClick={() => setAdding(true)}>
            {t("staff.ui.members.add")}
          </button>
        </StaffOnly>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={t(confirmTexts.title, { name: pending?.member.accountName ?? "" })}
        description={t(confirmTexts.body)}
        confirmLabel={t(confirmTexts.cta)}
        cancelLabel={t("staff.ui.team.cancel")}
        destructive={pending?.kind === "disable"}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          const gesture = pending;
          setPending(null);
          if (gesture !== null) void run(gesture);
        }}
      />
      <StaffPasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  );
}
