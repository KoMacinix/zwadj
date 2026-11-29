// Rang 62 (D360, L36-4b) — LA RÈGLE DE SAISIE DU CHAMP DU PIN (ME-8, S-301 ; patron de `applyPhoneInput`, D325).
//
// ⛔ D187 : une règle du chemin d'identité vit dans un module SANS DÉPENDANCE de React ni du réseau — il se rejoue en millisecondes, donc il se NEUTRALISE à chaque passage. L'écran du PIN ne fait que l'appeler.
// ⛔ Pourquoi elle existe : un clavier arabe produit des chiffres ARABO-INDIENS (« ٤٢٠٧ », U+0660 à U+0669) ou arabo-indiens ÉTENDUS (clavier persan ou ourdou, U+06F0 à U+06F9), que le schéma du serveur refuse (`^[0-9]{4}$`) :
// sans conversion, un PIN JUSTE serait refusé sans raison visible ET décompterait un essai sur trois. La règle convertit chaque chiffre vers l'ASCII, écarte tout le reste, puis COUPE à `PIN_LENGTH` — dans cet ordre : des lettres
// collées au début ne mangent jamais la place des chiffres, et un collage plus long que le PIN n'est pas rogné par le navigateur AVANT d'avoir été converti (c'est pourquoi le champ n'a aucun `maxLength`, D325).
// ⚠ La longueur est celle de `STAFF_LIMITS.PIN_LENGTH` (`@zwadj/types`) : le seul paramètre de longueur ou de durée que le navigateur est autorisé à lire (son commentaire destine ce paramètre aux écrans). Jamais un 4 écrit ici.
// ⚠ Rang 62 : RÉÉCRIT le 28/11/2026 après la perte du dossier temporaire de la session (réinitialisation du poste) — depuis la lecture adverse (LB-18, LB-19), les tests et le cadrage de D358.
import { STAFF_LIMITS } from "@zwadj/types";

const PIN_LENGTH = STAFF_LIMITS.PIN_LENGTH;
const ARABO_INDIEN = 0x0660; // ٠ … ٩
const ARABO_INDIEN_ETENDU = 0x06f0; // ۰ … ۹

/** Un caractère devient son chiffre ASCII s'il en est un (dans l'un des trois alphabets), sinon `null`. */
function chiffreDe(caractere: string): string | null {
  const code = caractere.charCodeAt(0);
  if (code >= 0x30 && code <= 0x39) return caractere;
  if (code >= ARABO_INDIEN && code <= ARABO_INDIEN + 9) return String(code - ARABO_INDIEN);
  if (code >= ARABO_INDIEN_ETENDU && code <= ARABO_INDIEN_ETENDU + 9) return String(code - ARABO_INDIEN_ETENDU);
  return null;
}

/** Ce que le champ garde de ce qu'on tape ou colle : des chiffres ASCII, au plus `PIN_LENGTH`. Idempotente. */
export function applyPinInput(brut: string): string {
  let sortie = "";
  for (const caractere of brut) {
    const chiffre = chiffreDe(caractere);
    if (chiffre !== null) sortie += chiffre;
  }
  return sortie.slice(0, PIN_LENGTH);
}

/** La saisie est complète : `PIN_LENGTH` chiffres ASCII, exactement ce que `applyPinInput` produit. */
export function isPinComplete(saisie: string): boolean {
  return saisie.length === PIN_LENGTH && applyPinInput(saisie) === saisie;
}
