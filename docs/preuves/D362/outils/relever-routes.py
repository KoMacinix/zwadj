#!/usr/bin/env python3
"""D362 — le RELEVÉ DES ÉCRITURES (consigne du rang 64, R-1) : pour chaque méthode d'un client d'API que l'app Pro peut appeler, la ROUTE qu'elle appelle et la CAPACITÉ que le serveur exige.

Mode d'emploi, depuis la RACINE du monorepo :
    python3 docs/preuves/D362/outils/relever-routes.py

POURQUOI IL EXISTE : la consigne exige que le relevé soit « tiré du code et de la garde serveur, jamais de mémoire ». Il lit (1) chaque `apps/api/src/**/*.controller.ts` — le préfixe `@Controller`, les verbes
`@Get/@Post/@Patch/@Put/@Delete`, et les déclarations `@RequiresStaffCapability`, `@StaffExempt`, `@StaffAnyMember`, `@Public`, `@Roles` posées sur la classe ou la méthode (celle de la méthode l'emporte, comme
`getAllAndOverride` du garde) ; (2) chaque `packages/api-client/src/*-client.ts` — la méthode de la fabrique, le verbe (`method:`, GET sans lui) et le chemin LITTÉRAL de l'appel `request(...)` (D182) ; il les
rapproche (`:param` et `${…}` deviennent `*`, la chaîne de requête est retirée). AUCUN fichier n'est modifié.

INSTRUMENTS ÉCARTÉS : le routeur réel de NestJS (`test/int/route-collector.ts`) exige une base et une application démarrée — hors de portée d'un relevé d'avant le code ; la garde de source de l'app Pro
(`staff-access-source-guard.test.ts`, lot D362) fait ensuite la même confrontation par l'arbre TypeScript : DEUX lectures indépendantes, dont l'une est dans la suite.

CALIBRATION (rejouée à chaque lancement, abandon au premier manqué) : `quotes.create` → POST /venues/*/quotes, capacité « devis » ; `staff.activate` → exempte ; `venue.cancelVisitBooking` → « demandes » (la
déclaration de CLASSE d'un contrôleur dont les rôles changent par méthode) ; `venue.availability` → « agenda » (deux classes dans un fichier) ; et un NÉGATIF : une méthode inconnue ne rend aucune route.
"""
import os
import re
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO.")
    sys.exit(2)

VERBES = {"Get": "GET", "Post": "POST", "Patch": "PATCH", "Put": "PUT", "Delete": "DELETE"}
DECO = re.compile(r"^\s*@(Controller|Get|Post|Patch|Put|Delete|RequiresStaffCapability|StaffExempt|StaffAnyMember|Public|Roles)\((.*?)\)\s*$")


def sans_commentaires(texte: str) -> str:
    texte = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), texte, flags=re.S)
    return "\n".join("" if l.lstrip().startswith("//") else l for l in texte.split("\n"))


def normaliser(chemin: str) -> str:
    chemin = re.sub(r"\$\{[^}]*\([^)]*\)[^}]*\}", "*", chemin)
    chemin = re.sub(r"\$\{[^}]*\}", "*", chemin)
    chemin = chemin.split("?")[0]
    chemin = re.sub(r":[A-Za-z_]+", "*", chemin)
    return "/" + chemin.strip("/")


def routes_serveur():
    routes, controleurs = {}, 0
    for racine, _, fichiers in os.walk("apps/api/src"):
        for f in sorted(fichiers):
            if not f.endswith(".controller.ts"):
                continue
            chemin = os.path.join(racine, f).replace("\\", "/")
            lignes = sans_commentaires(open(chemin, encoding="utf-8").read()).split("\n")
            attente, classe = [], None
            for n, ligne in enumerate(lignes, 1):
                m = DECO.match(ligne)
                if m:
                    attente.append((m.group(1), m.group(2)))
                    continue
                if re.match(r"^\s*export class \w+", ligne):
                    classe = dict(attente)
                    attente = []
                    controleurs += 1
                    continue
                if classe is None:
                    continue
                if re.match(r"^\s{2}(async\s+)?[a-zA-Z]\w*\s*\(", ligne) and not ligne.lstrip().startswith("constructor"):
                    deco = dict(attente)
                    verbe = next((v for v in VERBES if v in deco), None)
                    if verbe is not None:
                        prefixe = classe.get("Controller", "").strip().strip("\"'")
                        suffixe = deco[verbe].strip().strip("\"'")
                        route = (VERBES[verbe], normaliser(prefixe + "/" + suffixe))
                        cap = deco.get("RequiresStaffCapability", classe.get("RequiresStaffCapability"))
                        routes[route] = {
                            "capacite": cap.strip().strip("\"'") if cap is not None else None,
                            "exempte": "StaffExempt" in deco or "StaffExempt" in classe,
                            "membre": "StaffAnyMember" in deco or "StaffAnyMember" in classe,
                            "public": "Public" in deco or "Public" in classe,
                            "roles": deco.get("Roles", classe.get("Roles", "")),
                            "ou": f"{chemin}:{n}",
                        }
                    attente = []
    return routes, controleurs


CLIENTS = {
    "venue": ("packages/api-client/src/venue-client.ts", "createVenueProClient"),
    "quotes": ("packages/api-client/src/quotes-client.ts", "createQuotesClient"),
    "services": ("packages/api-client/src/services-client.ts", "createServicesClient"),
    "bookings": ("packages/api-client/src/bookings-client.ts", "createBookingsProClient"),
    "clients": ("packages/api-client/src/clients-client.ts", "createProClientsClient"),
    "account": ("packages/api-client/src/account-client.ts", "createAccountClient"),
    "publication": ("packages/api-client/src/venue-publication-client.ts", "createVenuePublicationClient"),
    "staff": ("packages/api-client/src/staff-client.ts", "createStaffClient"),
}


def methodes_client():
    sortie = {}
    for cle, (fichier, fabrique) in CLIENTS.items():
        lignes = sans_commentaires(open(fichier, encoding="utf-8").read()).split("\n")
        debut = next(i for i, l in enumerate(lignes) if re.match(rf"^export function {fabrique}\b", l))
        fin = next(i for i in range(debut + 1, len(lignes)) if lignes[i].startswith("}"))
        bornes = [(i, m.group(2)) for i in range(debut, fin) for m in [re.match(r"^\s{4}(async\s+)?([a-zA-Z]\w*)\s*(:|\()", lignes[i])] if m]
        for k, (i, nom) in enumerate(bornes):
            j = bornes[k + 1][0] if k + 1 < len(bornes) else fin
            corps = "\n".join(lignes[i:j])
            appel = re.search(r"request(?:<[^()]*?>)?\(\s*(\"[^\"]*\"|`[^`]*`)", corps)
            if appel is None:
                continue
            verbe = re.search(r"method:\s*\"([A-Z]+)\"", corps)
            sortie[f"{cle}.{nom}"] = (verbe.group(1) if verbe else "GET", normaliser(appel.group(1)[1:-1]), f"{fichier}:{i + 1}")
    return sortie


def decrire(r):
    if r is None:
        return "AUCUNE ROUTE SERVEUR"
    if r["exempte"]:
        return "exempte (aucune session de personnel)"
    if r["membre"]:
        return "route du membre (tout rôle)"
    if r["capacite"] is None:
        return "AUCUNE DÉCLARATION (règle par défaut S-107)"
    return r["capacite"]


routes, controleurs = routes_serveur()
methodes = methodes_client()

CALIBRATION = [
    ("quotes.create", ("POST", "/venues/*/quotes"), "devis"),
    ("staff.activate", ("POST", "/pro/staff/activate"), "exempte (aucune session de personnel)"),
    ("venue.cancelVisitBooking", ("DELETE", "/pro/venues/*/visit-bookings/*"), "demandes"),
    ("venue.availability", ("GET", "/pro/venues/*/availability"), "agenda"),
]
manques = 0
for cle, route, attendu in CALIBRATION:
    verbe, chemin, _ = methodes.get(cle, (None, None, None))
    vu = decrire(routes.get((verbe, chemin)))
    ok = (verbe, chemin) == route and vu == attendu
    manques += 0 if ok else 1
    print(f"calibration {'✓' if ok else '✗'} {cle} → {verbe} {chemin} → {vu} (attendu {route[0]} {route[1]} → {attendu})")
negatif = methodes.get("quotes.methodeInconnue") is None
manques += 0 if negatif else 1
print(f"calibration {'✓' if negatif else '✗'} (négatif) une méthode inconnue ne rend aucune route")
if manques:
    print(f"✗ {manques} calibration(s) manquée(s) : abandon.")
    sys.exit(2)

print(f"\nparcouru : {controleurs} classe(s) de contrôleur, {len(routes)} route(s) serveur, {len(methodes)} méthode(s) de client dans {len(CLIENTS)} fabrique(s)")
print("\n== MÉTHODES D'ÉCRITURE (verbe ≠ GET) : client.méthode | verbe chemin | capacité serveur | rôles | contrôleur")
sans = 0
ecritures = 0
for cle in sorted(methodes):
    verbe, chemin, _ = methodes[cle]
    if verbe == "GET":
        continue
    ecritures += 1
    r = routes.get((verbe, chemin))
    texte = decrire(r)
    if r is None or texte.startswith("AUCUNE"):
        sans += 1
    print(f"{cle:34s} | {verbe:6s} {chemin:62s} | {texte:38s} | {(r or {}).get('roles', ''):18s} | {(r or {}).get('ou', '')}")
print(f"→ {ecritures} méthode(s) d'écriture examinée(s) ; sans capacité serveur : {sans} (attendu 0)")
print("\n== LECTURES (GET), pour R-4 : ce qu'un écran lit")
lectures = 0
for cle in sorted(methodes):
    verbe, chemin, _ = methodes[cle]
    if verbe != "GET":
        continue
    lectures += 1
    print(f"{cle:34s} | {verbe:6s} {chemin:62s} | {decrire(routes.get((verbe, chemin)))}")
print(f"→ {lectures} lecture(s)")
sys.exit(0 if sans == 0 else 1)
