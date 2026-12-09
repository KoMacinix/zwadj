// Rang 78 (D376, MFA-4, S-481, S-482, S-483, R-8) — LE FLUX de l'étape MFA d'un administrateur, rendu PAR la page de connexion (aucune route neuve) : le défi VERIFY (le code), ou le défi ENROLL (le code d'inscription,
// la clé et le premier code, puis les dix codes de secours).
//
// ⛔ ÉTAT LOCAL SEULEMENT. Le jeton de défi arrive en propriété de la page de connexion ; la clé, le lien et les dix codes vivent ICI, dans l'état de ce composant, le temps de leur écran — jamais le contexte, l'adresse,
// `history.state`, un stockage ni un attribut. Une garde de SOURCE tient la forme : ce fichier est le SEUL de l'administration qui lit les codes de secours, la clé et le lien.
// ⛔ SEUL LE CONTEXTE ADOPTE UNE SESSION (jeton d'accès, utilisateur) : aucun écran ne tient un jeton d'accès (S-482). `verifyMfa` du contexte l'adopte, comme le login.
// ⛔ R-8 : `enrollConfirm` du contexte NE l'adopte PAS — le serveur a ouvert la session, mais si le contexte l'adoptait à la réponse, la page de connexion (fermée à une session ouverte, D148) partirait vers `/admin` et
// démonterait l'écran des dix codes avant qu'ils soient notés. Le flux garde l'utilisateur dans une RÉFÉRENCE posée APRÈS la réponse (jamais au montage : le démontage SIMULÉ de `StrictMode` n'adopterait RIEN, MF-4) ;
// la session est adoptée au clic sur « Je les ai notés », ou au DÉMONTAGE de l'écran (S-335 : quitter vaut acquittement — comme un rechargement, les codes sont alors perdus).
// ⛔ Un envoi est à VOL UNIQUE (une référence lue avant l'appel) : un rejeu d'un code serait refusé par le serveur et ferait paraître refusé un code juste (MF-8).
// ⛔ Un refus, une limite de débit et une panne ont TROIS textes (D217). Le conteneur est en français et de gauche à droite (`lang="fr"` `dir="ltr"`, S-483), même sur une page arabe.
import { useEffect, useRef, useState } from "react";
import type { AuthUserDTO, MfaChallengeResponse } from "@zwadj/types";
import { useAuth } from "../../auth/auth-context";
import { ADMIN_TEXTS } from "../admin-texts";
import "../admin.css";
import { MfaBackupCodesScreen } from "./mfa-backup-codes-screen";
import { MfaEnrollCodeScreen } from "./mfa-enroll-code-screen";
import { MfaEnrollSecretScreen } from "./mfa-enroll-secret-screen";
import { classifyMfaError } from "./mfa-errors";
import { MfaVerifyScreen } from "./mfa-verify-screen";

const T = ADMIN_TEXTS.mfa;

type Step =
  | { kind: "verify" }
  | { kind: "enroll-code" }
  | { kind: "enroll-secret"; secret: string; otpauthUrl: string }
  | { kind: "codes"; codes: readonly string[] }
  | { kind: "done" };

export interface MfaFlowProps {
  /** Le défi rendu par le login : ni jeton d'accès ni cookie, seulement de quoi prouver (VERIFY) ou s'inscrire (ENROLL). */
  challenge: MfaChallengeResponse;
  /** « Revenir à la connexion » : le parent oublie le défi et rend le formulaire du mot de passe. */
  onBack: () => void;
  /** La session est ADOPTÉE (par le contexte) : le parent choisit la destination. */
  onAuthenticated: (user: AuthUserDTO) => void;
}

export function MfaFlow({ challenge, onBack, onAuthenticated }: MfaFlowProps) {
  const { verifyMfa, enrollStart, enrollConfirm, adoptSession } = useAuth();
  const [step, setStep] = useState<Step>(challenge.purpose === "ENROLL" ? { kind: "enroll-code" } : { kind: "verify" });
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const inFlight = useRef(false);
  /** L'administrateur dont la session est ouverte côté serveur mais pas encore adoptée : posé APRÈS la réponse de `confirm`, lu à l'acquittement ou au démontage (S-335). */
  const awaiting = useRef<AuthUserDTO | null>(null);
  const adoptRef = useRef(adoptSession);
  useEffect(() => {
    adoptRef.current = adoptSession;
  }, [adoptSession]);
  useEffect(
    () => () => {
      const user = awaiting.current;
      if (user === null) return;
      awaiting.current = null;
      adoptRef.current(user);
    },
    []
  );

  /** Un envoi à vol unique : le travail, puis le texte du refus d'un code (propre à l'écran), de la limite de débit ou de la panne. Un REFUS vide le champ ; une panne ne le vide pas (rien ne prouve que la tentative ait été comptée). */
  const guarded = async (work: () => unknown, refusedText: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setFailure(null);
    setSubmitting(true);
    try {
      await work();
    } catch (error) {
      const kind = classifyMfaError(error);
      setFailure(kind === "refused" ? refusedText : kind === "rate-limited" ? T.rateLimited : T.unavailable);
      if (kind === "refused") setResetCount((n) => n + 1);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const verify = (code: string) =>
    guarded(async () => {
      const user = await verifyMfa({ challengeToken: challenge.challengeToken, code });
      onAuthenticated(user);
    }, T.verify.refused);

  const start = (enrollmentCode: string) =>
    guarded(async () => {
      const started = await enrollStart({ challengeToken: challenge.challengeToken, enrollmentCode });
      setStep({ kind: "enroll-secret", secret: started.secret, otpauthUrl: started.otpauthUrl });
    }, T.enroll.codeRefused);

  const confirm = (code: string) =>
    guarded(async () => {
      const confirmed = await enrollConfirm({ challengeToken: challenge.challengeToken, code });
      awaiting.current = confirmed.user;
      setStep({ kind: "codes", codes: confirmed.backupCodes });
    }, T.enroll.firstCodeRefused);

  const acknowledge = () => {
    const user = awaiting.current;
    awaiting.current = null;
    setStep({ kind: "done" });
    if (user === null) return;
    adoptSession(user);
    onAuthenticated(user);
  };

  return (
    <section className="mfa-step" lang="fr" dir="ltr" aria-label={T.regionLabel}>
      {step.kind === "verify" ? <MfaVerifyScreen error={failure} submitting={submitting} resetCount={resetCount} onSubmit={(code) => void verify(code)} onBack={onBack} /> : null}
      {step.kind === "enroll-code" ? <MfaEnrollCodeScreen error={failure} submitting={submitting} resetCount={resetCount} onSubmit={(code) => void start(code)} onBack={onBack} /> : null}
      {step.kind === "enroll-secret" ? (
        <MfaEnrollSecretScreen secret={step.secret} otpauthUrl={step.otpauthUrl} error={failure} submitting={submitting} resetCount={resetCount} onSubmit={(code) => void confirm(code)} onBack={onBack} />
      ) : null}
      {step.kind === "codes" ? <MfaBackupCodesScreen codes={step.codes} onAcknowledge={acknowledge} /> : null}
    </section>
  );
}
