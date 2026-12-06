// D371 — INSTRUMENT JETABLE, archivé comme PREUVE, jamais promu en instrument (D291) : il n'est pas le code du futur lot.
// Pourquoi il existe : le cadrage de la MFA doit dire si un code TOTP se calcule SANS bibliothèque neuve (node:crypto seul). On le mesure contre
// l'AUTORITÉ publiée (RFC 6238, annexe B ; RFC 4648 § 10), pas contre une valeur écrite de mémoire : les vecteurs ci-dessous sont ceux de ces textes.
// Instruments concurrents écartés : une bibliothèque (otplib, otpauth) — elle aurait mesuré la bibliothèque, pas la faisabilité sans elle.
// Calibration (deux bras, D286) : bras POSITIF = les six vecteurs publiés doivent sortir ; bras NÉGATIF = un secret d'un caractère différent et un
// instant décalé d'un pas NE doivent PAS les reproduire — un calculateur qui répondrait toujours la même chose passerait le premier bras seul.
// Ce que l'instrument imprime à côté de chaque verdict : le nombre de cas examinés (D290).
"use strict";
const { createHmac } = require("node:crypto");

function hotp(secretBytes, counter, digits) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", secretBytes).update(buf).digest();
  const off = h[h.length - 1] & 0x0f;
  const bin = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(bin % 10 ** digits).padStart(digits, "0");
}
const totp = (secretBytes, seconds, step, digits) => hotp(secretBytes, Math.floor(seconds / step), digits);

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(bytes) {
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i < bits.length; i += 5) out += ALPHA[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  while (out.length % 8 !== 0) out += "=";
  return out;
}
function base32Decode(text) {
  let bits = "";
  for (const c of text.replace(/=+$/, "")) bits += ALPHA.indexOf(c).toString(2).padStart(5, "0");
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

// RFC 6238, annexe B — SHA-1, secret ASCII « 12345678901234567890 », 8 chiffres, pas de 30 s.
const SECRET = Buffer.from("12345678901234567890", "ascii");
const VECTEURS = [
  [59, "94287082"],
  [1111111109, "07081804"],
  [1111111111, "14050471"],
  [1234567890, "89005924"],
  [2000000000, "69279037"],
  [20000000000, "65353130"]
];

let ok = true;
let positifs = 0;
for (const [t, attendu] of VECTEURS) {
  const rendu = totp(SECRET, t, 30, 8);
  if (rendu === attendu) positifs += 1;
  else ok = false;
}
console.log(`bras POSITIF : ${positifs} vecteurs reproduits sur ${VECTEURS.length} examinés (attendu ${VECTEURS.length})`);

const AUTRE = Buffer.from("12345678901234567891", "ascii");
let negatifs = 0;
for (const [t, attendu] of VECTEURS) {
  if (totp(AUTRE, t, 30, 8) !== attendu) negatifs += 1; // un secret différent ne doit PAS rendre le vecteur
}
for (const [t, attendu] of VECTEURS) {
  if (totp(SECRET, t + 30, 30, 8) !== attendu) negatifs += 1; // un pas plus loin ne doit PAS rendre le vecteur
}
console.log(`bras NÉGATIF : ${negatifs} non-reproductions sur ${VECTEURS.length * 2} examinées (attendu ${VECTEURS.length * 2})`);
if (negatifs !== VECTEURS.length * 2) ok = false;

// RFC 4648 § 10 : BASE32("foobar") = "MZXW6YTBOI======" ; et l'aller-retour.
const b32 = base32Encode(Buffer.from("foobar", "ascii"));
const aller = base32Decode(b32).toString("ascii");
console.log(`base32 : « foobar » -> ${b32} (attendu MZXW6YTBOI======) ; retour -> ${aller} (attendu foobar)`);
if (b32 !== "MZXW6YTBOI======" || aller !== "foobar") ok = false;

// Six chiffres, le format des applications d'authentification (RFC 6238 § 1.2 le permet) : le même secret, les mêmes instants.
console.log(`six chiffres (T=59, T=1111111109) : ${totp(SECRET, 59, 30, 6)}, ${totp(SECRET, 1111111109, 30, 6)} (les six derniers chiffres des vecteurs à huit : 287082 et 081804)`);
if (totp(SECRET, 59, 30, 6) !== "287082" || totp(SECRET, 1111111109, 30, 6) !== "081804") ok = false;

console.log(ok ? "VERDICT : un TOTP se calcule avec node:crypto seul, et reproduit les vecteurs publiés." : "VERDICT : ÉCHEC — ne pas conclure à la faisabilité sans dépendance.");

// ───────────── CALCUL (de l'arithmétique, PAS une mesure : le dépôt n'a aucun code MFA à mesurer) ─────────────
console.log("");
console.log("CALCUL — probabilité qu'une personne qui CONNAÎT déjà le mot de passe devine un code à six chiffres (arithmétique pure, hypothèse : tirages indépendants).");
const ESPACE = 10 ** 6;
const FENETRE = 3; // le code du pas courant et ceux des deux pas voisins (±1 pas de 30 s) : trois codes valables
const politiques = [
  ["pause de 15 min après 5 échecs, jamais définitive (comme le personnel, D341)", 5 * 96],
  ["verrou DUR après 10 échecs consécutifs, levé par Ko (un seul lot de dix essais)", 10],
  ["aucun verrou par compte, seule la limite par adresse : 10 essais / 15 min / IP, une seule adresse", 10 * 96]
];
for (const [nom, parJour] of politiques) {
  const unJour = 1 - Math.pow(1 - FENETRE / ESPACE, parJour);
  const unAn = nom.startsWith("verrou DUR") ? 1 - Math.pow(1 - FENETRE / ESPACE, 10) : 1 - Math.pow(1 - FENETRE / ESPACE, parJour * 365);
  console.log(`  ${nom} : ${parJour} essais par jour ; P(succès en 1 jour) = ${(unJour * 100).toFixed(4)} % ; P(succès en 1 an) = ${(unAn * 100).toFixed(2)} %`);
}
console.log("  (la deuxième ligne n'a qu'UNE série d'essais par construction : le verrou dur ne se lève que par Ko ; les deux autres comptent 365 jours d'essais ininterrompus)");
console.log(`  (le nombre d'examens ci-dessus : ${politiques.length} politiques, espace ${ESPACE}, fenêtre ${FENETRE})`);
