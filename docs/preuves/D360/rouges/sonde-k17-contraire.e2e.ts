// D360 — SONDE CONTRAIRE de la limite 2 du cadrage (pièce de preuve, JAMAIS promue en test : elle se COPIE sous `e2e/specs/` le temps d'un jeu, puis se retire).
//
// POURQUOI UNE SONDE CONTRAIRE : « K-17 ne rend AUCUN membre après dix minutes d'inactivité » est un fait du SERVEUR, déjà codé (lu : `peekSession`, `s.last_activity_at > now() - IDLE_TIMEOUT_MINUTES`). Un test de ce
// fait ne peut pas être rouge « faute de code » : il est vert s'il est juste. La consigne (R-3) demande qu'il soit « écrit rouge ». Ce que la règle des portes en fait, écrit AVANT de mesurer : la sonde est écrite
// avec l'attendu CONTRAIRE (« après onze minutes, K-17 rend encore le membre ») et jouée sur la chaîne RÉELLE — navigateur Chromium, API réelle, base jetable `zwadj_e2e`, horodatage d'activité reculé dans la base.
// ROUGE ATTENDU, par une assertion `expect(received).toBe(expected)` avec l'attendu et le reçu (D323) : cela prouve que la sonde LIT le verdict du serveur. Si elle passait, le serveur aurait contredit la lecture :
// c'est un défaut du SERVEUR, ARRÊT de ce point (R-2). Le test promu (`e2e/specs/r62-pin-verrouillage.e2e.ts`, E-3) porte l'attendu VRAI et ses deux autres bras (neuf minutes : le membre est rendu ; plafond de douze heures).
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { API, DATABASE_URL } from "../playwright.config";
import { accessTokenOf, createVerifiedAccount, loginContext, seedReferentials } from "../fixtures/harness";

const MANAGER = "Manager sonde";
const SECRET = "Zx9-sonde-k17-Q4";

test.beforeAll(() => {
  seedReferentials();
});

test("SONDE CONTRAIRE — après onze minutes d'inactivité, K-17 rend ENCORE le membre (attendu FAUX : doit rougir)", async ({ browser }) => {
  const pro = await createVerifiedAccount("PRO");
  const contexte = await browser.newContext();
  try {
    await loginContext(contexte, pro);
    const jeton = await accessTokenOf(pro);
    const headers = { authorization: `Bearer ${jeton}` };
    const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, { headers, data: { accountName: MANAGER, password: SECRET } });
    expect(activation.status(), await activation.text()).toBe(201);
    const db = new Client({ connectionString: DATABASE_URL });
    await db.connect();
    try {
      await db.query(
        `UPDATE pro_staff_sessions s SET last_activity_at = now() - interval '11 minutes'
           FROM pro_staff_members m JOIN pro_profiles p ON p.id = m.pro_profile_id JOIN users u ON u.id = p.user_id
          WHERE s.member_id = m.id AND s.ended_at IS NULL AND u.email = $1`,
        [pro.email]
      );
    } finally {
      await db.end();
    }
    const lecture = await contexte.request.get(`${API}/api/v1/pro/staff/session`, { headers });
    const etat = (await lecture.json()) as { member: { accountName: string } | null };
    // L'ATTENDU CONTRAIRE : si le serveur fait ce que la lecture dit, `etat.member` est `null` et cette assertion ROUGIT.
    expect(etat.member?.accountName).toBe(MANAGER);
  } finally {
    await contexte.close();
  }
});
