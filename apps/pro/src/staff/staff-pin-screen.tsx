// Rang 62 (D360, L36-4b) — P4, P5, P6 : LE CHOIX DU MEMBRE ET LE PIN, sur un poste RECONNU — et l'ÉCRAN DE VERROUILLAGE, qui est le MÊME écran quand l'application a déjà été montrée (S-298).
//
// ⛔ Ce que l'écran décide, et ce qu'il ne décide jamais :
//   · il n'offre QUE les membres reconnus sur ce poste (`knownMembers`, K-17 ; DR5) — nom et rôle, rien d'autre : ni identifiant affiché, ni PIN, ni mot de passe ;
//   · le champ du PIN est un champ `password` NUMÉRIQUE (des points, jamais les chiffres), `autoComplete="off"`, de nom `staff-pin` (distinct du mot de passe, ME-9), de gauche à droite même en page arabe (ME-8), SANS `maxLength` :
//     un collage plus long que le PIN doit atteindre la règle de saisie AVANT d'être coupé (D325) ; le « clavier » est celui du système (S-324) ;
//   · l'envoi part À LA DERNIÈRE FRAPPE et UNE SEULE FOIS (ME-10) : un drapeau de référence est lu avant tout appel — un double déclenchement dans le même tour ne consomme pas deux des trois essais ;
//   · ⛔ la saisie est VIDÉE AVANT d'attendre la réponse (S-325, R-4) : un champ contrôlé de React recopie sa valeur dans l'attribut `value` du document, donc un PIN gardé dans l'état pendant la requête serait LISIBLE dans le
//     DOM ; il voyage dans une variable locale de l'appel, nulle part ailleurs ;
//   · ⛔ l'aide « trois essais au plus » est PERMANENTE (S-302) : elle ne dépend d'aucune réponse (ce serait un oracle), et AUCUN décompte n'est jamais affiché — l'écran ne peut pas le connaître (aucun refus ne dit pourquoi, R-3 de D341) ;
//   · un refus, une limite de débit et une panne se lisent trois fois différemment (ME-6, `classifyStaffError`) ; le PIN refusé a SON message (le message unique des identifiants parle de mot de passe) ;
//   · le déblocage est une connexion par MOT DE PASSE (« Me connecter avec mon mot de passe », toujours visible) : K-15 rend alors un PIN neuf, montré une fois par l'écran du secret.
// Verrouillé (l'application a été montrée) : une boîte modale nommée (`role="dialog"`, `aria-modal`), qui dit QUI était connecté — et rien d'autre : aucun contenu de l'application n'est copié ici (ME-3). Le focus entre dans le champ
// du PIN ; l'application derrière est retirée de l'arbre (`display: none`, `hidden`, `inert`) par la garde, ce qui est le piège à focus.
// ⚠ Ce composant n'importe aucun crochet de routage et n'écrit dans aucun stockage ; le PIN n'est lu d'aucune réponse (K-23 n'en rend jamais).
// ⚠ Rang 62 : RÉÉCRIT le 28/11/2026 après la perte du dossier temporaire de la session (réinitialisation du poste).
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { StaffKnownMemberDTO } from "@zwadj/types";
import { FormError, LangToggle } from "../auth/auth-ui";
import { classifyStaffError, staffProblemMessageKey, type StaffProblem } from "./staff-errors";
import { useStaffLayer } from "./staff-layer-context";
import { applyPinInput, isPinComplete } from "./staff-pin-input";
import { StaffShell } from "./staff-shell";

/** Un PIN refusé a SON message ; tout le reste passe par le classement unique des erreurs du personnel. */
function pinProblemKey(problem: StaffProblem): string {
  return problem.kind === "credentials" ? "staff.ui.pin.refused" : staffProblemMessageKey(problem);
}

export function StaffPinScreen({ onUsePassword }: { onUsePassword: () => void }) {
  const { t } = useTranslation();
  const layer = useStaffLayer();
  const known = layer.knownMembers;
  const locked = layer.locked;
  // Verrouillé : le membre qui était connecté est choisi d'office. Un seul membre reconnu : de même (S-326). Sinon la liste.
  const [chosenId, setChosenId] = useState<string | null>(() => (locked && layer.lastMember !== null ? layer.lastMember.id : null));
  const chosen: StaffKnownMemberDTO | null = known.find((m) => m.id === chosenId) ?? (known.length === 1 ? (known[0] ?? null) : null);
  const [digits, setDigits] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const titleId = useId();
  const fieldId = useId();
  const helpId = useId();

  // Le focus entre dans le champ du PIN (ME-17) ; sans membre choisi, sur le premier nom de la liste. Il revient dans le champ après chaque réponse.
  const chosenNow = chosen?.id ?? null;
  useEffect(() => {
    if (submitting) return;
    if (chosenNow !== null) inputRef.current?.focus();
    else listRef.current?.querySelector("button")?.focus();
  }, [submitting, chosenNow]);

  const roleLabel = (m: StaffKnownMemberDTO) => (m.role === "MANAGER" ? t("staff.ui.pin.roleManager") : t("staff.ui.pin.roleEmployee"));

  const send = async (member: StaffKnownMemberDTO, pin: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    setDigits("");
    try {
      await layer.pinLogin({ memberId: member.id, pin });
    } catch (problem) {
      setError(t(pinProblemKey(classifyStaffError(problem))));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = applyPinInput(event.target.value);
    setDigits(next);
    if (chosen !== null && isPinComplete(next)) void send(chosen, next);
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (chosen !== null && isPinComplete(digits)) void send(chosen, digits);
  };

  const chooseAnother = () => {
    // Le choix est vidé avec la saisie : jamais un PIN à demi tapé pour un autre membre. (« Choisir un autre membre » n'est offert qu'à partir de deux membres.)
    setChosenId(null);
    setError(null);
    setDigits("");
  };

  const corps = (
    <>
      <h1 id={titleId}>{locked ? t("staff.ui.pin.lockedTitle") : t("staff.ui.pin.title")}</h1>
      {locked && layer.lastMember !== null ? <p className="staff-intro">{t("staff.ui.pin.lockedBy", { name: layer.lastMember.accountName })}</p> : null}
      {chosen === null ? (
        <ul className="staff-members" ref={listRef}>
          {known.map((m) => (
            <li key={m.id}>
              <button type="button" className="staff-member" onClick={() => setChosenId(m.id)}>
                <span className="staff-member-name">{m.accountName}</span>
                <span className="staff-member-role">{roleLabel(m)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <form className="form" onSubmit={onSubmit} noValidate>
          <p className="staff-intro">{t("staff.ui.pin.forMember", { name: chosen.accountName })}</p>
          <FormError message={error} />
          <div className="field">
            <label htmlFor={fieldId}>{t("staff.ui.pin.label")}</label>
            <input
              id={fieldId}
              ref={inputRef}
              className="staff-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              name="staff-pin"
              dir="ltr"
              value={digits}
              onChange={onChange}
              disabled={submitting}
              aria-describedby={helpId}
              aria-invalid={error !== null ? true : undefined}
            />
          </div>
          {submitting ? (
            <p className="staff-help" role="status">
              {t("staff.ui.pin.checking")}
            </p>
          ) : null}
        </form>
      )}
      <p className="staff-help" id={helpId}>
        {t("staff.ui.pin.help")}
      </p>
      <div className="staff-pin-actions">
        {chosen !== null && known.length > 1 ? (
          <button type="button" className="link-accent" onClick={chooseAnother}>
            {t("staff.ui.pin.chooseOther")}
          </button>
        ) : null}
        <button type="button" className="link-accent" onClick={onUsePassword}>
          {t("staff.ui.pin.usePassword")}
        </button>
      </div>
    </>
  );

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
      {locked ? (
        <div role="dialog" aria-modal="true" aria-labelledby={titleId}>
          {corps}
        </div>
      ) : (
        corps
      )}
    </StaffShell>
  );
}
