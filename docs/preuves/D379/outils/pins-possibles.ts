// D379 — l'ensemble EXACT des PIN que `generatePin` peut tirer, DÉRIVÉ du module (jamais recopié).
// Un entier n de [0, 10^L) est tirable si generatePin(() => n) rend sans lever. Sortie : un PIN par ligne, puis le compte sur stderr.
import { STAFF_LIMITS } from "@zwadj/types";
import { generatePin } from "../../../../apps/api/src/staff/staff-pin";

const L = STAFF_LIMITS.PIN_LENGTH;
const max = 10 ** L;
const tirables: string[] = [];
for (let n = 0; n < max; n += 1) {
  try {
    const pin = generatePin(() => n, L);
    if (pin !== String(n).padStart(L, "0")) throw new Error(`generatePin(${n}) a rendu ${pin}`);
    tirables.push(pin);
  } catch (e) {
    if (!String((e as Error).message).includes("tirages triviaux")) throw e;
  }
}
process.stdout.write(tirables.join("\n") + "\n");
process.stderr.write(`PIN tirables : ${tirables.length} sur ${max} (attendu ${max - 210} = ${max} - 210 triviaux, en-tete de staff-pin.ts)\n`);
