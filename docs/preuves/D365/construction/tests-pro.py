"""D365 — applique les modifications des DEUX fichiers de test EXISTANTS du Pro (avant le code). Chaque substitution COMPTE ses occurrences avant (attendu 1) ; un compte inattendu arrête TOUT avant la moindre écriture.
Lit et écrit en OCTETS, fins de ligne CRLF conservées. Usage, depuis la racine."""
import sys

sys.stdout.reconfigure(encoding="utf-8")
CHANGEMENTS = {
    "apps/pro/src/venues/block-day.spec.ts": [
        (
            """  it("une période qui finit à minuit pile LA VEILLE, ou qui commence à minuit pile le LENDEMAIN (sans soirée de nuit) : ne touche pas", () => {
    const veille = bloc("2026-08-14T00:00", "2026-08-15T00:00", "veille");
    const lendemain = bloc("2026-08-16T00:00", "2026-08-17T00:00", "lendemain");
    expect(blocksTouchingDay([veille, lendemain], D, JOURNEE_FIN)).toEqual([]);
    expect(blocksTouchingDay([veille, lendemain], D, 0)).toEqual([]);
  });
  it("⛔ une soirée qui FINIT À 02:00 : le blocage de la journée SUIVANTE touche la date (sa fin est recouverte), pas celui de la veille", () => {
    const veille = bloc("2026-08-14T00:00", "2026-08-15T00:00", "veille");
    const lendemain = bloc("2026-08-16T00:00", "2026-08-17T00:00", "lendemain");
    expect(blocksTouchingDay([veille, lendemain], D, SOIREE_FIN).map((b) => b.id)).toEqual(["lendemain"]);
  });
""",
            """  it("une période qui finit à minuit pile LA VEILLE, ou qui commence à minuit pile le LENDEMAIN (sans soirée de nuit) : ne touche pas", () => {
    const veille = bloc("2026-08-14T00:00", "2026-08-15T00:00", "veille");
    const lendemain = bloc("2026-08-16T00:00", "2026-08-17T00:00", "lendemain");
    const apres = bloc("2026-08-16T00:00", "2026-08-16T05:00", "apres"); // à des heures, à partir de la fin de la date
    expect(blocksTouchingDay([veille, lendemain, apres], D, JOURNEE_FIN)).toEqual([]);
    expect(blocksTouchingDay([veille, lendemain, apres], D, 0)).toEqual([]);
  });
  // ⛔ Rang 67 (D365) — la réponse de Ko : la soirée de D appartient à D. La JOURNÉE entière suivante ne la ferme plus, donc le panneau du jour ne la liste plus ; un blocage À DES HEURES de la nuit la ferme toujours.
  it("⛔ une soirée qui FINIT À 02:00 : la JOURNÉE suivante ne touche PLUS la date ; un blocage À DES HEURES de la nuit, si ; la veille, non", () => {
    const veille = bloc("2026-08-14T00:00", "2026-08-15T00:00", "veille");
    const lendemain = bloc("2026-08-16T00:00", "2026-08-17T00:00", "lendemain");
    const nuit = bloc("2026-08-16T00:00", "2026-08-16T02:00", "nuit");
    expect(blocksTouchingDay([veille, lendemain, nuit], D, SOIREE_FIN).map((b) => b.id)).toEqual(["nuit"]);
  });
  it("⛔ une période de PLUSIEURS journées qui commence le lendemain, même avec un créneau de 48 h : ne touche pas ; une qui contient la date : touche", () => {
    const suivantes = bloc("2026-08-16T00:00", "2026-08-19T00:00", "suivantes");
    const contient = bloc("2026-08-13T00:00", "2026-08-16T00:00", "contient");
    expect(blocksTouchingDay([suivantes, contient], D, SOIREE_FIN).map((b) => b.id)).toEqual(["contient"]);
    expect(blocksTouchingDay([suivantes, contient], D, 2880).map((b) => b.id)).toEqual(["contient"]);
  });
  it("un blocage qui commence à 00:00 le lendemain mais ne finit pas à minuit (00:00 → 23:59) est À DES HEURES : il touche la date de la soirée", () => {
    const presque = bloc("2026-08-16T00:00", "2026-08-16T23:59", "presque");
    expect(blocksTouchingDay([presque], D, SOIREE_FIN).map((b) => b.id)).toEqual(["presque"]);
  });
""",
        ),
    ],
    "apps/pro/src/venues/calendar-day-blocks.test.tsx": [
        (
            """// de l'appel, et la disponibilité (« Bloqué ») est RELUE chez lui — l'écran ne la calcule jamais (D78).""",
            """// de l'appel, et la disponibilité (« Bloqué ») est RELUE chez lui — l'écran ne la calcule jamais (D78). Rang 67 (D365) : sa règle est celle du moteur d'aujourd'hui — une JOURNÉE entière (00:00 → 00:00) ferme
// les créneaux qui COMMENCENT ces jours-là, un blocage à des heures ferme ce qu'il recouvre.""",
        ),
        (
            """// `TypeError` (patron de D362). ⚠ Le faux serveur répète la règle du moteur (« un créneau est bloqué quand sa fenêtre recouvre un blocage ») pour que le jour change de statut APRÈS un blocage : c'est le DOUBLE qui le sait,""",
            """// `TypeError` (patron de D362). ⚠ Le faux serveur répète la règle du moteur pour que le jour change de statut APRÈS un blocage : c'est le DOUBLE qui le sait,""",
        ),
        (
            """      const bloque = !options.statutsMenteurs && blocs.some((b) => b.startsAt < fin && b.endsAt > debut);""",
            """      const journees = (b: AvailabilityBlockDTO) => b.startsAt.endsWith("T00:00") && b.endsAt.endsWith("T00:00");
      const bloque = !options.statutsMenteurs && blocs.some((b) => (journees(b) ? b.startsAt <= debut && debut < b.endsAt : b.startsAt < fin && b.endsAt > debut));""",
        ),
        (
            """  it("⛔ minuit franchi : le blocage de la JOURNÉE SUIVANTE est listé sur la date dont la soirée finit à 02:00, avec « Débloquer » — et ce jour se lit « Bloqué »", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("s1", "2026-08-16T00:00", "2026-08-17T00:00")]));
    await panneauPret();
    expect(statutDuJour("2026-08-15", "BLOCKED")).toBe(true);
    const liste = listeDesPeriodes();
    expect(liste.textContent).toContain("2026-08-16");
    expect(bouton(DEBLOQUER)).not.toBeNull();
    // et il reste possible de bloquer la date elle-même : aucun blocage ne couvre SA journée
    expect(bouton(BLOQUER)).not.toBeNull();
  });
""",
            """  // ⛔ Rang 67 (D365) — la réponse de Ko : la soirée de D appartient à D. Le blocage de la JOURNÉE SUIVANTE ne la ferme plus, et le panneau ne le liste plus sous D (« Débloquer » lèverait le LENDEMAIN).
  it("⛔ minuit franchi : la JOURNÉE SUIVANTE n'est plus listée sur la date dont la soirée finit à 02:00 — « aucune période », pas de « Débloquer », « Bloquer cette date » offert, le jour se lit « Disponible »", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("s1", "2026-08-16T00:00", "2026-08-17T00:00")]));
    await panneauPret();
    expect(present(AUCUN)).toBe(true);
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(bouton(BLOQUER)).not.toBeNull();
    expect(statutDuJour("2026-08-15", "AVAILABLE")).toBe(true);
  });

  it("⛔ minuit franchi : un blocage À DES HEURES de la nuit (00:00 → 02:00 le lendemain) reste listé sur la date de la soirée, avec « Débloquer » — et ce jour se lit « Bloqué »", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("s2", "2026-08-16T00:00", "2026-08-16T02:00")]));
    await panneauPret();
    expect(statutDuJour("2026-08-15", "BLOCKED")).toBe(true);
    const liste = listeDesPeriodes();
    expect(liste.textContent).toContain("2026-08-16 00:00");
    expect(bouton(DEBLOQUER)).not.toBeNull();
    // et il reste possible de bloquer la date elle-même : aucun blocage ne couvre SA journée
    expect(bouton(BLOQUER)).not.toBeNull();
  });
""",
        ),
    ],
}

prevus = {}
for chemin, liste in CHANGEMENTS.items():
    brut = open(chemin, "rb").read()
    texte = brut.decode("utf-8")
    crlf = brut.count(b"\r\n")
    nus = brut.count(b"\n") - crlf
    normal = texte.replace("\r\n", "\n")
    for avant, apres in liste:
        n = normal.count(avant)
        print(f"{chemin} : « {avant.strip()[:60]}… » {n} occurrence(s) (attendu 1)")
        if n != 1:
            raise SystemExit("✗ ARRÊT, rien n'est écrit")
        normal = normal.replace(avant, apres)
        if normal.count(apres) != 1:
            raise SystemExit("✗ ARRÊT : marqueur absent après")
    prevus[chemin] = normal.replace("\n", "\r\n") if crlf and not nus else normal
    print(f"  fins de ligne avant : CRLF {crlf}, LF nus {nus}")
for chemin, texte in prevus.items():
    open(chemin, "wb").write(texte.encode("utf-8"))
    b = open(chemin, "rb").read()
    print(f"écrit {chemin} : CRLF {b.count(bytes([13,10]))}, LF nus {b.count(bytes([10])) - b.count(bytes([13,10]))}")
