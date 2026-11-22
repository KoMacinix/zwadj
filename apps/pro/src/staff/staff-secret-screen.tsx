// Rang 61 (D359, L36-4a) — P-PIN : L'ÉCRAN DU SECRET RENDU UNE FOIS (le PIN ; le mot de passe temporaire du lot e a le MÊME écran, avec ses textes).
//
// ⛔ R-3, S-300 : UN SEUL bouton, « Je l'ai noté » — ni copier, ni imprimer —, le secret en chiffres de gauche à droite même en page arabe (`dir="ltr"`, comme le téléphone, D325), et son texte n'existe nulle part
// ailleurs que dans cet écran. ⛔ ME-1 : il reçoit ses textes ET son secret en PROPRIÉTÉS et n'importe AUCUN fournisseur, AUCUN crochet d'état ni de routage : il ne peut rien confier à personne, ni à une adresse, ni à
// l'historique, ni à un stockage (la garde de source de `staff-source-guard.test.ts` le verrouille). L'appelant le démonte à l'acquittement : le secret disparaît du document.
// Il ne se ferme pas tout seul et ne se rouvre jamais ; il ne sait PAS pourquoi un secret est émis (premier, expiré, verrouillé, effacé par la rotation du secret) : un seul libellé pour tous les cas.
import { StaffShell } from "./staff-shell";

export interface StaffSecretScreenProps {
  title: string;
  notice: string;
  secret: string;
  acknowledgeLabel: string;
  onAcknowledge: () => void;
  /** Dans une boîte de dialogue (le changement volontaire de mot de passe) : sans la coquille pleine page. */
  embedded?: boolean;
}

export function StaffSecretScreen({ title, notice, secret, acknowledgeLabel, onAcknowledge, embedded = false }: StaffSecretScreenProps) {
  const contenu = (
    <div className="state-panel staff-secret">
      <h1>{title}</h1>
      <p>{notice}</p>
      <p className="staff-secret-value" dir="ltr">
        {secret}
      </p>
      <button type="button" className="btn btn-accent" onClick={onAcknowledge}>
        {acknowledgeLabel}
      </button>
    </div>
  );
  return embedded ? contenu : <StaffShell>{contenu}</StaffShell>;
}
