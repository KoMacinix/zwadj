#!/usr/bin/env python3
"""D379 — le compteur de R-1 : sur l'ensemble EXACT des PIN tirables (fichier produit par pins-possibles.ts), combien de PIN figureraient, par périmètre, dans une capture de la sonde.
Usage : python3 compter-pins.py <pins.txt> <capture.json> [<capture2.json> ...]
Chaque compte imprime ce qu'il a parcouru (D290) et son attendu. Se calibre sur deux bras à chaque lancement (D286) ; un cas manqué ABANDONNE (code 2).
Les captures sont MASQUÉES (le PIN réel du compte jetable y est « <PIN> ») : la présence réelle est dans `presenceDuPinNeufApres`, imprimée telle quelle."""
import io, json, re, sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

def occ(texte, p):
    n, i = 0, texte.find(p)
    while i != -1:
        n += 1
        i = texte.find(p, i + 1)
    return n

def perimetres(c):
    """périmètre -> liste de chaînes parcourues"""
    return {
        "html entier (page.content, :169)": [c["html"]],
        "adresse entière (page.url, :170)": [c["url"]],
        "chemin + requête (sans hôte ni port)": [c["cheminRequete"]],
        "texte rendu (corps sans script/style)": [c["texte"]],
        "valeurs de champs": c["champs"] or [""],
        "valeurs de tous les attributs du corps": c["attributs"] or [""],
        "stockages + historique": [json.dumps(c["stockages"], ensure_ascii=False)],
    }

def faux_rouge(pins, cap_apres):
    """les PIN dont la présence ferait rougir la spec D'AUJOURD'HUI : :169 (html), :170 (url entière), :134 (value=\"p\" dans le html)"""
    h, u = cap_apres["html"], cap_apres["url"]
    return [p for p in pins if p in h or p in u or f'value="{p}"' in h]

def calibrer():
    pins = ["1234", "5273", "0600", "9999"]
    fake = {"html": "<style>U+0600-06FF</style> http://localhost:5273/ ", "url": "http://localhost:5273/", "cheminRequete": "/", "texte": "Bonjour 2026", "champs": [""], "attributs": ["x"], "stockages": {}}
    ok = True
    ok &= faux_rouge(pins, fake) == ["5273", "0600"]            # (+) trouve les deux plantés, (−) ne trouve pas 1234 ni 9999
    ok &= occ("a1234b1234", "1234") == 2 and occ("abc", "1234") == 0  # (+) deux occurrences, (−) aucune
    ok &= [p for p in pins if occ("x 2026 y", p) > occ("x y", p)] == []  # (−) 2026 n'est pas dans l'ensemble de calibration
    ok &= [p for p in ["2026"] if occ("x 2026 y", p) > occ("x y", p)] == ["2026"]  # (+) le différentiel voit l'ajout
    ok &= [p for p in ["2026"] if occ("x 2026 y", p) > occ("x 2026 y", p)] == []   # (−) deux textes égaux : rien
    return ok

if not calibrer():
    print("✗ CALIBRATION MANQUÉE — le compteur ne juge pas"); sys.exit(2)
print("✓ calibration : 5 cas (deux bras), tenus")

pins = [l.strip() for l in io.open(sys.argv[1], encoding="utf-8") if l.strip()]
print(f"PIN examinés : {len(pins)} (attendu 9790)")
for chemin in sys.argv[2:]:
    c = json.load(io.open(chemin, encoding="utf-8"))
    print(f"\n=== {chemin}")
    print("présence RÉELLE du PIN neuf après acquittement (mesure confondue exclue : doit être tout faux) :", c["presenceDuPinNeufApres"])
    avant, apres = perimetres(c["avant"]), perimetres(c["apres"])
    for nom in apres:
        textes = apres[nom]
        dedans = [p for p in pins if any(p in t for t in textes)]
        diff = [p for p in pins if sum(occ(t, p) for t in apres[nom]) > sum(occ(t, p) for t in avant[nom])]
        print(f"  {nom:48s} chaînes parcourues {len(textes):4d} ({sum(len(t) for t in textes)} car.) · PIN présents {len(dedans):5d} / {len(pins)} · différentiel > avant {len(diff):5d}")
        if nom.startswith(("texte", "valeurs", "stock", "chemin")) and (dedans or diff):
            print(f"      présents : {dedans[:12]}{' …' if len(dedans) > 12 else ''} · différentiel : {diff[:12]}")
    fr = faux_rouge(pins, c["apres"])
    print(f"  FAUX ROUGE DE LA SPEC D'AUJOURD'HUI (:169 ∪ :170 ∪ :134) : {len(fr)} PIN sur {len(pins)} → probabilité par passe = {len(fr)}/{len(pins)} = {len(fr)/len(pins):.4f} (1/9790 = {1/9790:.5f})")
    print(f"      dont via le html seul : {sum(1 for p in pins if p in c['apres']['html'])} · via l'adresse seule : {sum(1 for p in pins if p in c['apres']['url'])}")
