// D358 — M16 : la table des capacités, relue DANS le source (jamais recopiée). Lecture seule.
const s = require("fs").readFileSync("packages/types/src/staff-capabilities.ts", "utf8");
let n = 0;
for (const m of s.matchAll(/^\s{2}(\w+): ligne\(StaffAccess\.(\w+), StaffAccess\.(\w+)\)/gm)) {
  console.log(m[1].padEnd(13), m[2].padEnd(6), m[3]);
  n++;
}
console.log("lignes lues :", n);
