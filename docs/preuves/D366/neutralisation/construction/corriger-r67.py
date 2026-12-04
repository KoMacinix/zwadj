# D366 — met à jour les ancres de la POSE de neutralize-r67.py après le code du rang 68 (mêmes mutations, titres inchangés). Substitutions comptées, CRLF gardé.
p = "neutralisation/neutralize-r67.py"
b = open(p, "rb").read(); assert b.count(b"\r\n") == b.count(b"\n")
t = b.decode("utf-8").replace("\r\n", "\n")
def sub(a, n):
    global t
    c = t.count(a); print(f"  « {a[:70]} » : {c} (attendu 1)"); assert c == 1; t = t.replace(a, n)
sub('APPEL_POSE = "blockCloses(block, { startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() })"',
    'APPEL_POSE = "blockCloses(block, judgedWindow(booking, bookingMode))"')
sub('APPEL_POSE, "blockCloses({ startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() }, block)"',
    'APPEL_POSE, "blockCloses(judgedWindow(booking, bookingMode), block)"')
open(p, "wb").write(t.replace("\n", "\r\n").encode("utf-8"))
r = open(p, "rb").read(); print(f"{p} : CRLF {r.count(bytes([13,10]))} · LF nus {r.count(bytes([10])) - r.count(bytes([13,10]))}")
