// D358 — M07 : parité des clés du bloc staff et clés d'écran. Lecture seule.
const fr = require("../../../packages/i18n/messages/fr.json");
const ar = require("../../../packages/i18n/messages/ar.json");
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v ? flat(v, p + k + ".") : [p + k]));
const f = flat(fr.staff || {});
const a = flat(ar.staff || {});
console.log("fr", f.length, "ar", a.length, "ensembles égaux", JSON.stringify(f.slice().sort()) === JSON.stringify(a.slice().sort()));
console.log("clés d'écran (hors errors. et validation.) :", f.filter((k) => !/^(errors|validation)\./.test(k)).length);
console.log("staff.errors :", f.filter((k) => k.startsWith("errors.")).length, " staff.validation :", f.filter((k) => k.startsWith("validation.")).length);
