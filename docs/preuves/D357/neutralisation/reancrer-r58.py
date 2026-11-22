"""D357 — révise les ONZE ancres de neutralisation/neutralize-r58.py que le lot périme (le hacheur et le service changent de forme : l'identifiant du membre entre dans chaque appel). Chaque révision est (avant, après) ;
le script ASSERTE qu'il y a exactement une occurrence de chaque motif et que le fichier garde ses fins de ligne CRLF. Rien d'autre n'est touché : le MOTEUR, les mesures et les autres cibles restent."""
import hashlib
import sys

sys.stdout.reconfigure(encoding="utf-8")
P = "neutralisation/neutralize-r58.py"
brut = open(P, "rb").read()
assert brut.count(b"\r\n") > 900 and brut.count(b"\n") == brut.count(b"\r\n"), "le harnais doit être entièrement en CRLF"
avant_sha = hashlib.sha256(brut).hexdigest()
t = brut.decode("utf-8").replace("\r\n", "\n")

REVISIONS = [
    ("H-1", """    return createHmac("sha256", this.secret).update(pin).digest();''', r'''    return createHmac("sha256", "cle-fixe").update(pin).digest();''', ["hacheur", "int-pin"])""",
            """    return createHmac("sha256", this.secret).update(JSON.stringify([STAFF_PIN_HMAC_LABEL, memberId, pin])).digest();''', r'''    return createHmac("sha256", "cle-fixe").update(JSON.stringify([STAFF_PIN_HMAC_LABEL, memberId, pin])).digest();''', ["hacheur", "int-pin"])"""),
    ("H-2", """    return this.digest(pin).toString("hex");''', r'''    return this.digest(pin).toString("base64");''', ["hacheur"])""",
            """    return this.digest(memberId, pin).toString("hex");''', r'''    return this.digest(memberId, pin).toString("base64");''', ["hacheur"])"""),
    ("H-5", """    timingSafeEqual(this.digest(pin), FACTICE);''', r'''    timingSafeEqual(FACTICE, FACTICE);''', ["hacheur"])""",
            """    timingSafeEqual(this.digest(memberId, pin), FACTICE);''', r'''    timingSafeEqual(FACTICE, FACTICE);''', ["hacheur"])"""),
    ("H-6", """    const calcule = this.digest(pin);''', r'''    const calcule = this.digest([...pin].reverse().join(""));''', ["hacheur"])""",
            """    const calcule = this.digest(memberId, pin);''', r'''    const calcule = this.digest(memberId, [...pin].reverse().join(""));''', ["hacheur"])"""),
    ("S-1", """    if (layer === null || layer.enabledAt === null) return this.refuserLePin(input.pin);''', r'''    if (layer === null || layer.enabledAt === null) throw identifiantsRefuses();''', ["service"])""",
            """    if (layer === null || layer.enabledAt === null) return this.refuserLePin(input.memberId, input.pin);''', r'''    if (layer === null || layer.enabledAt === null) throw identifiantsRefuses();''', ["service"])"""),
    ("S-2", """    if (member === null || !admis || cookies.devices.length === 0) return this.refuserLePin(input.pin);''', r'''    if (member === null || !admis) return this.refuserLePin(input.pin);''', ["service", "int-pin"])""",
            """    if (member === null || !admis || cookies.devices.length === 0) return this.refuserLePin(input.memberId, input.pin);''', r'''    if (member === null || !admis) return this.refuserLePin(input.memberId, input.pin);''', ["service", "int-pin"])"""),
    ("S-4", """    if (!reservation.reserved) return this.refuserLePin(input.pin);''', r'''    if (!reservation.reserved) throw identifiantsRefuses();''', ["service"])""",
            """    if (!reservation.reserved) return this.refuserLePin(input.memberId, input.pin);''', r'''    if (!reservation.reserved) throw identifiantsRefuses();''', ["service"])"""),
    ("S-5", """    if (!this.pins.verify(input.pin, reservation.pinHash)) {''', r'''    if (!this.pins.verify(reservation.pinHash, input.pin)) {''', ["service"])""",
            """    if (!this.pins.verify(member.id, input.pin, reservation.pinHash)) {''', r'''    if (!this.pins.verify(member.id, reservation.pinHash, input.pin)) {''', ["service"])"""),
    ("S-12", """      pinHash: this.pins.hash(pin),
      sessionTokenHash: this.tokens.hash(sessionToken),
      deviceTokenHash''', r'''      pinHash: this.pins.hash(this.pins.generate()),
      sessionTokenHash: this.tokens.hash(sessionToken),
      deviceTokenHash''', ["service", "int-emission"])""",
            """      pinHash: this.pins.hash(memberId, pin),
      sessionTokenHash: this.tokens.hash(sessionToken),
      deviceTokenHash''', r'''      pinHash: this.pins.hash(memberId, this.pins.generate()),
      sessionTokenHash: this.tokens.hash(sessionToken),
      deviceTokenHash''', ["service", "int-emission"])"""),
    ("S-14", """      newPinHash: this.pins.hash(pin),''', r'''      expectedPasswordHash: reservation.passwordHash,
      newPinHash: this.pins.hash(this.pins.generate()),''', ["service", "int-emission"])""",
            """      newPinHash: this.pins.hash(member.id, pin),''', r'''      expectedPasswordHash: reservation.passwordHash,
      newPinHash: this.pins.hash(member.id, this.pins.generate()),''', ["service", "int-emission"])"""),
    ("S-16", """      newPasswordHash,
      newPinHash: this.pins.hash(pin)''', r'''      newPasswordHash,
      newPinHash: this.pins.hash(this.pins.generate())''', ["service", "int-emission"])""",
            """      newPasswordHash,
      newPinHash: this.pins.hash(staff.memberId, pin)''', r'''      newPasswordHash,
      newPinHash: this.pins.hash(staff.memberId, this.pins.generate())''', ["service", "int-emission"])"""),
]
for ident, ancien, neuf in REVISIONS:
    assert t.count(ancien) == 1, (ident, t.count(ancien))
    t = t.replace(ancien, neuf)
    print(f"{ident} : révisée")
sortie = t.replace("\n", "\r\n").encode("utf-8")
open(P, "wb").write(sortie)
print("sha256 avant :", avant_sha)
print("sha256 après :", hashlib.sha256(sortie).hexdigest())
