// Rang 78 (D376, MFA-4, MF-5, MF-13, ME-1) — l'écran des DIX CODES DE SECOURS, montrés UNE fois (patron de l'écran du secret rendu une fois de D359).
//
// ⛔ Il reçoit les codes EN PROPRIÉTÉS, n'importe AUCUN fournisseur, AUCUN crochet d'état ni de routage : il ne peut rien confier à personne — ni à une adresse, ni à l'historique, ni à un stockage, ni à un attribut.
// UN SEUL bouton, « Je les ai notés » ; aucun geste qui sorte les codes de l'écran. Il ne se ferme pas tout seul et ne se rouvre jamais : l'appelant le démonte à l'acquittement et les codes disparaissent du document.
// Il dit aussi qu'on attendra le code SUIVANT pour se reconnecter (S-467 : le code qui vient de confirmer l'inscription est déjà employé).
import { ADMIN_TEXTS } from "../admin-texts";

const T = ADMIN_TEXTS.mfa;

export interface MfaBackupCodesScreenProps {
  codes: readonly string[];
  onAcknowledge: () => void;
}

export function MfaBackupCodesScreen({ codes, onAcknowledge }: MfaBackupCodesScreenProps) {
  return (
    <div className="state-panel mfa-codes">
      <h1>{T.codes.title}</h1>
      <p>{T.codes.notice}</p>
      <ul className="mfa-codes-list">
        {codes.map((code) => (
          <li key={code} dir="ltr">
            {code}
          </li>
        ))}
      </ul>
      <p>{T.codes.nextCodeNote}</p>
      <button type="button" className="btn btn-accent" onClick={onAcknowledge}>
        {T.codes.acknowledge}
      </button>
    </div>
  );
}
