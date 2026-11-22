import hashlib
import sys

sys.stdout.reconfigure(encoding="utf-8")
P = "neutralisation/neutralize-r58.py"
brut = open(P, "rb").read()
assert brut.count(b"\n") == brut.count(b"\r\n")
av = hashlib.sha256(brut).hexdigest()
t = brut.decode("utf-8").replace("\r\n", "\n")
H = "hash — HMAC-SHA-256 du PIN, avec le secret ET l'identifiant du membre > ⛔ la valeur est celle de la NORME : le HMAC-SHA-256 hexadécimal de"
V = "verify — compare le PIN présenté au hachage stocké, pour CE membre > "
REV = [
    ('"H-1|hacheur": "hash — HMAC-SHA-256 du PIN avec le secret > ⛔ la valeur est celle de la NORME : le HMAC-SHA-256 hexadécimal du"', f'"H-1|hacheur": "{H}"'),
    ('"H-2|hacheur": "hash — HMAC-SHA-256 du PIN avec le secret > ⛔ la valeur est celle de la NORME : le HMAC-SHA-256 hexadécimal du"', f'"H-2|hacheur": "{H}"'),
    ('"H-3|hacheur": "verify — compare le PIN présenté au hachage stocké > ⛔ un hachage MAL FORMÉ (vide, trop court, non hexadécimal"', f'"H-3|hacheur": "{V}⛔ un hachage MAL FORMÉ (vide, trop court, non hexadécimal"'),
    ('"H-6|hacheur": "verify — compare le PIN présenté au hachage stocké > le bon PIN contre son hachage : vrai"', f'"H-6|hacheur": "{V}le bon PIN du bon membre contre son hachage : vrai"'),
]
for a, b in REV:
    assert t.count(a) == 1, (t.count(a), a[:40])
    t = t.replace(a, b)
out = t.replace("\n", "\r\n").encode("utf-8")
open(P, "wb").write(out)
print("sha256 avant :", av)
print("sha256 après :", hashlib.sha256(out).hexdigest())
