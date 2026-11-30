#!/usr/bin/env python3
"""D361 — applique le code du lot L36-4c APRÈS le commit des rouges (D334, item 5) : la section « Équipe » (fichier neuf, copié depuis le dossier passé en argument), le fournisseur (`activate`), la page Compte (la section
montée, l'ancre de la section e-mail) et les deux catalogues (`staff.ui.team`, FR et AR).
⛔ Chaque remplacement COMPTE son ancre AVANT (attendu exactement 1) et relit son marqueur APRÈS dans le fichier écrit (AGENTS.md : « un remplacement de texte sans assertion est un remplacement fantôme ») ; un compte
inattendu ARRÊTE tout, avant toute écriture. Les fichiers EXISTANTS gardent leurs fins de ligne (CRLF dans l'arbre de travail : mesuré en octets) ; le fichier NEUF est normalisé en CRLF, comme ses voisins de production.
Les catalogues sont relus et réécrits par `json` (aller-retour vérifié à l'identique AVANT l'écriture : seules les lignes de `staff.ui.team` s'ajoutent).
Usage, depuis la RACINE : python3 appliquer-code.py <dossier qui contient staff-team-section.tsx>   — PIÈCE (D291), jamais promue en instrument."""
import json
import os
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine du monorepo")
SOURCE = sys.argv[1]
CRLF = "\r\n"


def lire(chemin: str) -> str:
    return open(chemin, "rb").read().decode("utf-8")


def ecrire(chemin: str, texte: str) -> None:
    open(chemin, "wb").write(texte.encode("utf-8"))


def fins(texte: str) -> str:
    b = texte.encode("utf-8")
    return f"CRLF {b.count(b'\r\n')} · LF nus {b.count(b'\n') - b.count(b'\r\n')}"


def remplacer(texte: str, avant: str, apres: str, libelle: str) -> str:
    avant = avant.replace("\n", CRLF)
    apres = apres.replace("\n", CRLF)
    n = texte.count(avant)
    print(f"  {libelle} : ancre {n} (attendu 1)")
    if n != 1:
        raise SystemExit(f"✗ ARRÊT : ancre « {libelle} » trouvée {n} fois")
    return texte.replace(avant, apres)


plan: list[tuple[str, str]] = []

# ── 1. la section « Équipe » : fichier NEUF, normalisé en CRLF
neuf = lire(os.path.join(SOURCE, "staff-team-section.tsx")).replace("\r\n", "\n").replace("\n", CRLF)
plan.append(("apps/pro/src/staff/staff-team-section.tsx", neuf))

# ── 2. le fournisseur : `activate`, K-14 rendu À L'APPELANT
CONTEXTE = "apps/pro/src/staff/staff-layer-context.tsx"
c = lire(CONTEXTE)
print(f"{CONTEXTE} ({fins(c)})")
c = remplacer(
    c,
    "//   · il ne reçoit, ne garde et n'expose JAMAIS un secret (ME-1) : `login` et `changePassword` rendent la réponse à l'APPELANT",
    "//   · il ne reçoit, ne garde et n'expose JAMAIS un secret (ME-1) : `login`, `changePassword` et `activate` (K-14, rang 63) rendent la réponse à l'APPELANT",
    "en-tête : activate rend à l'appelant",
)
c = remplacer(
    c,
    'import type { StaffKnownMemberDTO, StaffLoginDTO, StaffLoginInput, StaffMemberDTO, StaffPasswordChangeDTO, StaffPasswordChangeInput, StaffPinLoginInput, StaffSessionStateDTO } from "@zwadj/types";',
    'import {\n  StaffErrorCode,\n  type StaffActivateInput,\n  type StaffActivationDTO,\n  type StaffKnownMemberDTO,\n  type StaffLoginDTO,\n  type StaffLoginInput,\n  type StaffMemberDTO,\n  type StaffPasswordChangeDTO,\n  type StaffPasswordChangeInput,\n  type StaffPinLoginInput,\n  type StaffSessionStateDTO\n} from "@zwadj/types";',
    "import des types de K-14",
)
c = remplacer(
    c,
    "  /** K-18. Même règle que `login`. */\n  changePassword(input: StaffPasswordChangeInput): Promise<StaffPasswordChangeDTO>;\n",
    "  /** K-18. Même règle que `login`. */\n  changePassword(input: StaffPasswordChangeInput): Promise<StaffPasswordChangeDTO>;\n"
    "  /** K-14 (rang 63, D361) — la PORTE : la seule section « Équipe » l'appelle. Même règle que `login` : la réponse (le Manager ET son PIN) va À L'APPELANT, AUCUN état ne change, et le Manager n'est adopté qu'à\n"
    "   *  l'acquittement de l'écran du secret. Un 409 « déjà activée » fait relire K-17 (un autre onglet l'a fait) ; l'erreur est toujours relancée. */\n"
    "  activate(input: StaffActivateInput): Promise<StaffActivationDTO>;\n",
    "interface : activate",
)
c = remplacer(
    c,
    "        return await staff.changePassword(input);\n      } catch (error) {\n        pendingRef.current = before;\n        throw error;\n      }\n    },\n    [staff]\n  );\n\n  const adopt = useCallback(",
    "        return await staff.changePassword(input);\n      } catch (error) {\n        pendingRef.current = before;\n        throw error;\n      }\n    },\n    [staff]\n  );\n\n"
    "  // K-14 (rang 63, D361) : la réponse va à l'APPELANT, telle quelle ; tant que son PIN est à l'écran, une lecture de K-17 ne change pas la phase (`pendingRef`). Un 409 « déjà activée » : K-17 est relu — l'écran se couvre\n"
    "  // si la couche a été allumée ailleurs — et l'erreur est relancée à l'appelant, qui affiche le refus. Aucun autre refus ne relit quoi que ce soit.\n"
    "  const activate = useCallback(\n"
    "    async (input: StaffActivateInput) => {\n"
    "      const before = pendingRef.current;\n"
    "      pendingRef.current = true;\n"
    "      try {\n"
    "        return await staff.activate(input);\n"
    "      } catch (error) {\n"
    "        pendingRef.current = before;\n"
    "        if ((error as { code?: unknown } | null)?.code === StaffErrorCode.STAFF_ALREADY_ACTIVATED) void read();\n"
    "        throw error;\n"
    "      }\n"
    "    },\n"
    "    [read, staff]\n"
    "  );\n\n"
    "  const adopt = useCallback(",
    "implémentation : activate",
)
c = remplacer(c, "      changePassword,\n      pinLogin,\n      adopt,", "      changePassword,\n      activate,\n      pinLogin,\n      adopt,", "valeur exposée : activate")
c = remplacer(
    c,
    "    [state, login, changePassword, pinLogin, adopt, lock, leave, retry]",
    "    [state, login, changePassword, activate, pinLogin, adopt, lock, leave, retry]",
    "dépendances de la valeur",
)
plan.append((CONTEXTE, c))

# ── 3. la page Compte : la section « Équipe », l'ancre de la section e-mail
PAGE = "apps/pro/src/account/account-settings-page.tsx"
p = lire(PAGE)
print(f"{PAGE} ({fins(p)})")
p = remplacer(
    p,
    "// Quatre sections indépendantes, chacune avec son propre état de soumission :\n",
    "// Quatre sections indépendantes, chacune avec son propre état de soumission :\n",
    "en-tête (contrôle de présence)",
)
p = remplacer(
    p,
    "// localisées. Propriétés CSS logiques uniquement (RTL).\n",
    "// localisées. Propriétés CSS logiques uniquement (RTL).\n//\n"
    "// Rang 63 (D361, L36-4c) : une cinquième section, « Équipe » (`StaffTeamSection`), est LA PORTE de la couche du personnel ; elle n'appelle rien tant qu'on n'a pas confirmé. La section e-mail porte\n"
    "// l'ancre (`ACCOUNT_EMAIL_SECTION_ID`) vers laquelle « Équipe » renvoie un compte dont l'e-mail n'est pas vérifié.\n",
    "en-tête : la section Équipe",
)
p = remplacer(
    p,
    'import { ProHeader } from "../shell/pro-header";\n',
    'import { ProHeader } from "../shell/pro-header";\nimport { ACCOUNT_EMAIL_SECTION_ID, StaffTeamSection } from "../staff/staff-team-section";\n',
    "import de la section",
)
p = remplacer(
    p,
    '    <section className="account-section">\n      <h2>{t("account.ui.email.title")}</h2>',
    '    <section className="account-section" id={ACCOUNT_EMAIL_SECTION_ID}>\n      <h2>{t("account.ui.email.title")}</h2>',
    "ancre de la section e-mail",
)
p = remplacer(
    p,
    "        <PasswordSection client={accountClient} />\n        <DeletionSection client={accountClient} />",
    "        <PasswordSection client={accountClient} />\n        <StaffTeamSection />\n        <DeletionSection client={accountClient} />",
    "montage de la section",
)
plan.append((PAGE, p))

# ── 4. les catalogues : `staff.ui.team`, FR et AR (mêmes clés, mêmes paramètres)
TEXTES = {
    "fr": {
        "title": "Équipe",
        "intro": "Donnez à chaque personne qui travaille sur ce compte son propre profil du personnel.",
        "changesAccount": "Chaque poste demandera un nom de compte et un mot de passe du personnel.",
        "changesPin": "Chaque personne aura un code PIN pour reprendre la main sur un poste déjà reconnu.",
        "changesManager": "Le premier profil est celui du responsable, que vous créez maintenant.",
        "warning": "Cela ne se défait pas : une fois l'équipe mise en place, elle le reste.",
        "start": "Mettre en place l'équipe",
        "formIntro": "Le profil du responsable : ce nom de compte et ce mot de passe l'identifieront sur chaque poste.",
        "accountName": "Nom de compte du responsable",
        "accountNameHint": "Ce n'est pas l'adresse e-mail du compte de la salle.",
        "password": "Mot de passe du responsable",
        "confirmation": "Confirmer le mot de passe du responsable",
        "submit": "Continuer",
        "submitting": "Mise en place…",
        "cancel": "Annuler",
        "confirmTitle": "Mettre en place l'équipe ?",
        "confirmBody": "Le profil « {name} » sera créé comme responsable.",
        "confirmCta": "Confirmer",
        "emailRequired": "Vérifiez d'abord l'adresse e-mail de votre compte : la mise en place de l'équipe l'exige.",
        "emailLink": "Aller à la section « {section} »",
        "activeBody": "L'équipe est en place. Vous êtes connecté comme « {name} » ({role}).",
    },
    "ar": {
        "title": "الفريق",
        "intro": "امنح كل شخص يعمل على هذا الحساب ملف موظف خاصاً به.",
        "changesAccount": "سيطلب كل جهاز اسم حساب وكلمة مرور خاصين بالموظفين.",
        "changesPin": "سيكون لكل شخص رمز PIN لاستئناف العمل على جهاز معروف مسبقاً.",
        "changesManager": "الملف الأول هو ملف المسؤول، الذي تنشئه الآن.",
        "warning": "لا يمكن التراجع عن ذلك: بعد إعداد الفريق يبقى مفعّلاً.",
        "start": "إعداد الفريق",
        "formIntro": "ملف المسؤول: سيُعرَّف به على كل جهاز باسم الحساب وكلمة المرور هذين.",
        "accountName": "اسم حساب المسؤول",
        "accountNameHint": "ليس هو البريد الإلكتروني لحساب القاعة.",
        "password": "كلمة مرور المسؤول",
        "confirmation": "تأكيد كلمة مرور المسؤول",
        "submit": "متابعة",
        "submitting": "جارٍ الإعداد…",
        "cancel": "إلغاء",
        "confirmTitle": "إعداد الفريق؟",
        "confirmBody": "سيُنشأ الملف «{name}» بصفته المسؤول.",
        "confirmCta": "تأكيد",
        "emailRequired": "تحقّق أولاً من البريد الإلكتروني لحسابك: إعداد الفريق يتطلّب ذلك.",
        "emailLink": "الانتقال إلى قسم «{section}»",
        "activeBody": "الفريق مُعَدّ. أنت متصل باسم «{name}» ({role}).",
    },
}
if list(TEXTES["fr"]) != list(TEXTES["ar"]):
    raise SystemExit("✗ ARRÊT : les clés FR et AR diffèrent")
for langue in ("fr", "ar"):
    chemin = f"packages/i18n/messages/{langue}.json"
    brut = lire(chemin)
    print(f"{chemin} ({fins(brut)})")
    texte = brut.replace("\r\n", "\n")
    donnees = json.loads(texte)
    if json.dumps(donnees, ensure_ascii=False, indent=2) + "\n" != texte:
        raise SystemExit(f"✗ ARRÊT : l'aller-retour JSON de {chemin} n'est pas identique")
    ui = donnees["staff"]["ui"]
    print(f"  staff.ui.team présent avant : {'team' in ui} (attendu False)")
    if "team" in ui:
        raise SystemExit("✗ ARRÊT : staff.ui.team existe déjà")
    ui["team"] = TEXTES[langue]
    nouveau = (json.dumps(donnees, ensure_ascii=False, indent=2) + "\n").replace("\n", CRLF)
    ajoutees = len(nouveau.split(CRLF)) - len(brut.split(CRLF))
    print(f"  lignes ajoutées : {ajoutees} (attendu {len(TEXTES[langue]) + 2})")
    if ajoutees != len(TEXTES[langue]) + 2:
        raise SystemExit("✗ ARRÊT : nombre de lignes ajoutées inattendu")
    plan.append((chemin, nouveau))

# ── écriture, puis relecture des marqueurs DANS les fichiers écrits
for chemin, texte in plan:
    ecrire(chemin, texte)
MARQUEURS = [
    ("apps/pro/src/staff/staff-team-section.tsx", "export function StaffTeamSection()", 1),
    ("apps/pro/src/staff/staff-team-section.tsx", "layer.activate(", 1),
    (CONTEXTE, "return await staff.activate(input);", 1),
    (CONTEXTE, "activate(input: StaffActivateInput): Promise<StaffActivationDTO>;", 1),
    (CONTEXTE, "      activate,\r\n", 1),
    (PAGE, "<StaffTeamSection />", 1),
    (PAGE, "id={ACCOUNT_EMAIL_SECTION_ID}", 1),
    ("packages/i18n/messages/fr.json", '"activeBody": "L\'équipe est en place.', 1),
    ("packages/i18n/messages/ar.json", '"activeBody": "الفريق مُعَدّ.', 1),
]
print("relecture des marqueurs dans les fichiers ÉCRITS :")
faux = 0
for chemin, marqueur, attendu in MARQUEURS:
    n = lire(chemin).count(marqueur)
    print(f"  {'✓' if n == attendu else '✗'} {chemin} : « {marqueur[:60]} » {n} (attendu {attendu})")
    faux += n != attendu
for chemin, _ in plan:
    print(f"  fins de ligne {chemin} : {fins(lire(chemin))}")
raise SystemExit(1 if faux else 0)
