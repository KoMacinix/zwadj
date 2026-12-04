import json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
noms = [n for n in z.namelist() if n.endswith(".network")]
vus = 0
for n in noms:
    for ligne in z.read(n).decode("utf-8", "replace").splitlines():
        e = json.loads(ligne)
        s = e.get("snapshot", {})
        url = s.get("request", {}).get("url", "")
        if "/accept" in url or "/bookings" in url:
            vus += 1
            print(s.get("request", {}).get("method"), url.split("/api/v1")[-1][:80], "→", s.get("response", {}).get("status"), s.get("startedDateTime", "")[11:23])
print(f"{len(noms)} fichier(s) réseau, {vus} requête(s) bookings")
