#!/usr/bin/env python3
"""Lecture adverse du rang 59 (D357) : confronte les AFFIRMATIONS de la consigne du relecteur au dépôt, par lecture seule (rien n'est écrit, aucune base n'est jointe).
Usage, depuis la racine : python3 docs/preuves/D357/lecture-adverse/confronter-consigne.py
Chaque ligne imprime ce qui a été EXAMINÉ à côté du verdict (D290) : un « vrai » sur zéro élément examiné ne dit rien. Le texte est lu en OCTETS puis décodé (D289), jamais en mode texte."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")


def lire(chemin: str) -> str:
    return open(chemin, "rb").read().decode("utf-8")


def verdict(nom: str, ok: bool, detail: str) -> None:
    print(f"{'✓' if ok else '✗'} {nom} — {detail}")


hacheur = lire("apps/api/src/staff/staff-pin-hasher.ts")
lignes = hacheur.split("\n")
# 1. R-1 cite la ligne 29 : on relit la ligne 29 elle-même
l29 = lignes[28] if len(lignes) >= 29 else ""
verdict("R-1 · ligne 29 du hacheur", 'createHmac("sha256", this.secret).update(pin)' in l29, f"{len(lignes)} lignes parcourues ; ligne 29 = « {l29.strip()} »")
verdict("R-1 · UN seul calcul, trois chemins", len(re.findall(r"this\.digest\(", hacheur)) == 3, f"{len(re.findall(r'this[.]digest[(]', hacheur))} appels de `digest` (attendu 3 : hash, verify, verifyAgainstDummy)")

# 2. le patron admin:promote a-t-il « refus sans confirmation » ?
script = lire("apps/api/prisma/promote-first-admin.ts")
options = sorted(set(re.findall(r'"(--[a-z-]+)"', script)))
verdict("R-2 · patron : `--dry-run` existe", "--dry-run" in options, f"options reconnues par le patron : {options}")
verdict("R-2 · patron : AUCUNE confirmation explicite (la consigne attribue « refus sans confirmation » au patron)", "--confirm" not in script and "confirm" not in script.lower().replace("confirmer", ""), "le patron refuse sur le VERDICT (compte inconnu, non vérifié…), jamais sur l'absence d'une confirmation : « refus sans confirmation » est une règle NEUVE, pas un héritage du patron → décision de la session (S-283 et suivantes)")

# 3. K-15 : « PIN neuf si absent »
store = lire("apps/api/src/staff/staff-store.prisma.ts")
m = re.search(r"const etat = etatDuPin\(lignePin, lignePin\.now\);\s*\n\s*if \(etat === StaffPinState\.VALID\) return false;", store)
verdict("R-1/R-2 · l'émission est sautée si le PIN est VALIDE", m is not None, "`emettreLePin` : seul l'état VALID empêche l'émission (absent, expiré et verrouillé l'installent)")
# 4. « équivaut à un effacement » : un PIN d'ancien format est VALIDE tant qu'il n'est pas expiré ni verrouillé → pas d'émission
verdict("R-1 · « les PIN de développement existants deviennent invérifiables, ce qui ÉQUIVAUT à un effacement »", False,
        "FAUX tel quel : un PIN d'ancien format, non expiré et non verrouillé, reste VALIDE pour `etatDuPin` ⇒ la connexion par mot de passe n'en émet PAS de neuf, et la connexion par PIN le refuse (trois échecs, puis le verrou, puis le mot de passe qui en émet un). L'équivalence ne vaut qu'APRÈS l'effacement du script (R-2).")

# 5. « sessions ouvertes par PIN » : existe-t-il une notion ?
migration = [l for l in lire("apps/api/prisma/migrations/20261104170000_staff_layer/migration.sql").split("\n")]
debut = next(i for i, l in enumerate(migration) if 'CREATE TABLE "pro_staff_sessions"' in l)
colonnes = [re.match(r'\s+"([a-z_]+)"', l).group(1) for l in migration[debut + 1 : debut + 11] if re.match(r'\s+"([a-z_]+)"', l)]
verdict("R-2 · une notion de « session ouverte par PIN » existe-t-elle ?", not any(c in colonnes for c in ("opened_by", "auth_method", "login_method", "method")), f"colonnes de `pro_staff_sessions` : {colonnes} → AUCUNE ne dit COMMENT la session a été ouverte (`end_reason` dit comment elle a FINI) ⇒ le script ne révoque aucune session, et le dit")

# 6. l'identifiant du membre à l'activation
verdict("R-1 · à l'activation, l'identifiant du membre n'existe pas avant l'INSERT", 'id                  String          @id @default(dbgenerated("uuidv7()"))' in lire("apps/api/prisma/schema.prisma") and "pinHash: this.pins.hash(pin)" in lire("apps/api/src/staff/staff-session.service.ts"), "l'identifiant est tiré par la base (`uuidv7()`) ; le service hache le PIN AVANT l'appel de `store.activate` → le correctif exige un identifiant connu d'avance (décision de la session)")

# 7. K-23 : quel identifiant sert à vérifier ?
service = lire("apps/api/src/staff/staff-session.service.ts")
verdict("R-1 · K-23 vérifie aujourd'hui sans identifiant ; deux candidats (`member.id` lu en base, `input.memberId` du corps)", "this.pins.verify(input.pin, reservation.pinHash)" in service, "le schéma accepte un UUID en majuscules (zod `.uuid()`) et `::uuid` aussi : hacher la CHAÎNE REÇUE refuserait le bon PIN ⇒ l'identifiant du HACHAGE est celui lu en base (`member.id`)")

# 8. K-21 et K-22 effacent déjà les mêmes cinq colonnes
cinq = "pin_hash = NULL, pin_generated_at = NULL, pin_expires_at = NULL, pin_failed_count = 0, pin_locked_at = NULL"
verdict("R-2 · le script efface les MÊMES cinq colonnes que K-21 et K-22", store.count(cinq) == 2, f"{store.count(cinq)} occurrences de la liste dans l'adaptateur (attendu 2 : réinitialisation, désactivation)")

# 9. le journal : acteur SCRIPT existe déjà
audit = lire("apps/api/src/common/admin-audit.ts")
verdict("R-2 · acteur `SCRIPT` : précédent existant", 'actorRole: "SCRIPT"' in audit and "actorId: null" in audit, "`promoteAdminEntry` : `actorId: null`, `actorRole: \"SCRIPT\"` — la ligne de rotation suit ce patron")
