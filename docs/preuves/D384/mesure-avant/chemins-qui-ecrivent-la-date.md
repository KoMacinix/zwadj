# R-1 (2) — les chemins qui ÉCRIVENT la date d'un devis, à beab3e0 (lecture, rien modifié)

`this.price(` n'a que DEUX appelants dans `apps/api/src/venues/quotes.service.ts` : `create` (l. 183) et `revise` (l. 271). `price()` lit `input.eventDate` (l. 520, `parseCivilDate(...) as CivilDate`) et le recopie dans `eventDate: new Date(civilUtcMs(date))` (l. 582) : c'est le seul endroit qui construit la date stockée d'un devis. Aucun contrôle de date n'y existe ; `quoteCreateSchema`/`quoteReviseSchema` ne vérifient que la forme (`isRealCivilDate`, `packages/types/src/quote.ts` l. 372).
- `convert` (l. 313 s.) : relit `current.eventDate` (la date STOCKÉE), calcule la fenêtre (`computeBookingWindow`) — AUCUN contrôle de date, comme le disait la consigne.
- `promote` (l. 433 s.) et `deliver` (l. 221 s.) : ne lisent jamais `eventDate`.
- `completeClientName`, `cancel`, `conversion`, `listForVenue` : ne la lisent ni ne l'écrivent.
- L'adaptateur `quote-store.prisma.ts` reçoit la date DÉJÀ construite (`priced.eventDate`) : il ne la décide pas.
Conclusion : la consigne est confirmée — deux chemins, `create` et `revise`, tous deux par `price()`. Rien ne contredit R-1 (2).
