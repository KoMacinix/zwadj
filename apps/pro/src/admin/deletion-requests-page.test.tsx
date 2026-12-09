// ADM-2 (D350, rang 52, R-5 écran 3) — les demandes de suppression de compte : liste, rejeter avec motif, approuver APRÈS une confirmation qui dit que c'est IRRÉVERSIBLE.
//
// L'approbation anonymise le compte et archive ses salles : rien ne la défait. Ce que l'écran doit tenir, et que ce fichier mesure :
//  · AUCUN appel d'approbation avant la confirmation ; annuler ne part pas ; la confirmation DIT l'irréversible et le nombre de salles archivées ;
//  · une action n'est jamais affichée comme faite avant la réponse (MD-ADM-15) — le faux serveur n'enregistre qu'à la réponse ;
//  · une demande que l'utilisateur a ANNULÉE entre-temps (400 DELETION_REQUEST_NOT_PENDING) est un REFUS lisible, la liste est relue, jamais un « approuvée » ;
//  · rejeter exige un motif (restriction délibérée de l'écran, écrite : l'utilisateur dont le compte reste actif reçoit ce motif par e-mail) ;
//  · une panne n'est pas la liste vide (D217).
// Les textes viennent de l'AUTORITÉ (`ADMIN_TEXTS`), la date du formateur partagé, jamais recopiés (D209).
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { initI18n } from "../i18n";
import { AdminClientProvider } from "./admin-client-context";
import { ADMIN_TEXTS } from "./admin-texts";
import { formatAdminDate } from "./admin-format";
import { DeletionRequestsPage } from "./deletion-requests-page";
import { ApiError, NetworkError, aDeletion, makeAdminServerDouble, type AdminServerDouble } from "../test-support/admin-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";

initI18n();
afterEach(cleanup);

function renderPage(server: AdminServerDouble) {
  return render(
    <MemoryRouter>
      <AdminClientProvider client={server.client}>
        <DeletionRequestsPage />
      </AdminClientProvider>
    </MemoryRouter>
  );
}
const carteDe = (email: string) => elementPresent(() => screen.queryByText(email, { exact: false })).closest("li") as HTMLElement;
const appels = (s: AdminServerDouble, nom: string) => s.calls.filter((c) => c[0] === nom);

describe("la liste — ce que l'admin lit avant de décider", () => {
  it("une demande : l'adresse du compte, son rôle, la date de la demande, le motif de l'utilisateur (ou son absence), le nombre de salles qui seraient archivées", async () => {
    const pro = aDeletion({ userEmail: "pro@exemple.dz", userRole: "PRO", reason: "Je ferme ma salle.", venueCount: 3 });
    const client = aDeletion({ userEmail: "client@exemple.dz", userRole: "CLIENT", reason: null, venueCount: 0 });
    renderPage(makeAdminServerDouble({ deletions: [pro, client] }));

    const cartePro = within((await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }))).closest("li") as HTMLElement);
    elementPresent(() => cartePro.queryByText(ADMIN_TEXTS.deletions.role.PRO));
    elementPresent(() => cartePro.queryByText("Je ferme ma salle."));
    elementPresent(() => cartePro.queryByText(formatAdminDate(pro.requestedAt), { exact: false }));
    elementPresent(() => cartePro.queryByText(ADMIN_TEXTS.deletions.venueCount(3), { exact: false }));

    const carteClient = within(carteDe("client@exemple.dz"));
    elementPresent(() => carteClient.queryByText(ADMIN_TEXTS.deletions.role.CLIENT));
    elementPresent(() => carteClient.queryByText(ADMIN_TEXTS.deletions.noReason));
    expect(carteClient.queryByText(ADMIN_TEXTS.deletions.venueCount(0), { exact: false })).toBeNull();
  });

  it("aucune demande : le message vide — et PAS d'alerte ; le titre est un `<h1>`", async () => {
    renderPage(makeAdminServerDouble());
    await elementAttendu(() => screen.queryByRole("heading", { level: 1, name: ADMIN_TEXTS.deletions.title }));
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.empty));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("une PANNE n'est pas le vide : l'alerte, la relecture, jamais « aucune demande »", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })] });
    server.failNext("listDeletionRequests", new NetworkError());
    renderPage(server);
    expect(await elementAttendu(() => screen.queryByRole("alert"))).toHaveTextContent(ADMIN_TEXTS.deletions.loadError);
    expect(screen.queryByText(ADMIN_TEXTS.deletions.empty)).toBeNull();
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: ADMIN_TEXTS.common.retry })));
    await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }));
  });
});

describe("approuver — IRRÉVERSIBLE : la confirmation d'abord", () => {
  it("cliquer « Approuver » ouvre la confirmation, qui DIT l'irréversible et le nombre de salles archivées ; AUCUN appel n'est parti", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz", venueCount: 3 });
    const server = makeAdminServerDouble({ deletions: [d] });
    renderPage(server);
    await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }));

    fireEvent.click(elementPresent(() => within(carteDe("pro@exemple.dz")).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    const boite = await elementAttendu(() => screen.queryByRole("dialog"));
    elementPresent(() => within(boite).queryByText(ADMIN_TEXTS.deletions.approveDialog.title));
    elementPresent(() => within(boite).queryByText(ADMIN_TEXTS.deletions.approveDialog.description(3)));
    expect(appels(server, "approveDeletion")).toHaveLength(0);
  });

  it("ANNULER ferme la confirmation : aucun appel, la demande est toujours là", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })] });
    renderPage(server);
    await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }));

    fireEvent.click(elementPresent(() => within(carteDe("pro@exemple.dz")).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    const boite = await elementAttendu(() => screen.queryByRole("dialog"));
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.cancel })));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(appels(server, "approveDeletion")).toHaveLength(0);
    elementPresent(() => screen.queryByText("pro@exemple.dz", { exact: false }));
  });

  it("CONFIRMER : un seul appel ; tant que la réponse est RETENUE la demande est là et aucun « approuvée » ; à la réponse : l'avis, et la demande quitte la file", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz", venueCount: 1 });
    const server = makeAdminServerDouble({ deletions: [d] });
    renderPage(server);
    await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }));

    fireEvent.click(elementPresent(() => within(carteDe("pro@exemple.dz")).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    const liberer = server.hold();
    const boite = await elementAttendu(() => screen.queryByRole("dialog"));
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.confirm })));
    await waitFor(() => expect(appels(server, "approveDeletion")).toHaveLength(1));
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    elementPresent(() => screen.queryByText("pro@exemple.dz", { exact: false }));

    await act(async () => liberer());
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz")));
    expect(screen.queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })).toBeNull();
    expect(appels(server, "approveDeletion")).toEqual([["approveDeletion", d.id, undefined]]);
  });

  it("MD-ADM-15 — l'utilisateur a ANNULÉ sa demande entre-temps (400 DELETION_REQUEST_NOT_PENDING) : un REFUS lisible, la liste est relue, la demande disparaît, AUCUN « approuvée »", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d] });
    renderPage(server);
    await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }));

    fireEvent.click(elementPresent(() => within(carteDe("pro@exemple.dz")).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    server.actElsewhere((s) => {
      const demande = s.deletions.find((x) => x.id === d.id);
      if (demande) demande.status = "CANCELLED";
    });
    const boite = await elementAttendu(() => screen.queryByRole("dialog"));
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.confirm })));

    const a = await elementAttendu(() => screen.queryByRole("alert"));
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.codes.DELETION_REQUEST_NOT_PENDING);
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.refusedPrefix);
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    await waitFor(() => expect(screen.queryByText("pro@exemple.dz", { exact: false })).toBeNull());
  });

  it("une PANNE pendant l'approbation : « le résultat est inconnu » (ni refusé ni approuvé), et la liste est RELUE pour dire la vérité", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d] });
    renderPage(server);
    await elementAttendu(() => screen.queryByText("pro@exemple.dz", { exact: false }));

    server.failNext("approveDeletion", new NetworkError());
    fireEvent.click(elementPresent(() => within(carteDe("pro@exemple.dz")).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    const boite = await elementAttendu(() => screen.queryByRole("dialog"));
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.confirm })));

    const a = await elementAttendu(() => screen.queryByRole("alert"));
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.unknownOutcome);
    expect(a).not.toHaveTextContent(ADMIN_TEXTS.errors.refusedPrefix);
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    await waitFor(() => expect(appels(server, "listDeletionRequests")).toHaveLength(2));
  });
});

describe("rejeter — un motif, qui part à l'utilisateur", () => {
  const ouvrir = async (server: AdminServerDouble, email: string) => {
    renderPage(server);
    await elementAttendu(() => screen.queryByText(email, { exact: false }));
    fireEvent.click(elementPresent(() => within(carteDe(email)).queryByRole("button", { name: ADMIN_TEXTS.deletions.reject })));
  };

  it("sans motif (vide ou blanc) : le message, AUCUN appel ; le champ est obligatoire (D32)", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })] });
    await ouvrir(server, "pro@exemple.dz");

    const champ = elementPresent(() => screen.queryByLabelText(ADMIN_TEXTS.deletions.noteLabel)) as HTMLTextAreaElement;
    expect(champ.required).toBe(true);
    fireEvent.change(champ, { target: { value: "   " } });
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: ADMIN_TEXTS.deletions.confirmReject })));
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.errors.validation["admin.validation.decisionNoteRequired"]));
    expect(champ.getAttribute("aria-invalid")).toBe("true");
    expect(appels(server, "rejectDeletion")).toHaveLength(0);
  });

  it("un motif trop long : le message de borne (celle de l'API, importée), aucun appel", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })] });
    await ouvrir(server, "pro@exemple.dz");
    fireEvent.change(elementPresent(() => screen.queryByLabelText(ADMIN_TEXTS.deletions.noteLabel)), { target: { value: "x".repeat(1001) } });
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: ADMIN_TEXTS.deletions.confirmReject })));
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.errors.validation["account.validation.decisionNoteTooLong"]));
    expect(appels(server, "rejectDeletion")).toHaveLength(0);
  });

  it("un motif valide part ROGNÉ ; à la réponse seulement l'avis « rejetée » ; la demande quitte la file", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d] });
    await ouvrir(server, "pro@exemple.dz");

    fireEvent.change(elementPresent(() => screen.queryByLabelText(ADMIN_TEXTS.deletions.noteLabel)), { target: { value: "  Commissions en cours de règlement.  " } });
    const liberer = server.hold();
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: ADMIN_TEXTS.deletions.confirmReject })));
    await waitFor(() => expect(appels(server, "rejectDeletion")).toHaveLength(1));
    expect(screen.queryByText(ADMIN_TEXTS.deletions.rejected("pro@exemple.dz"))).toBeNull();

    await act(async () => liberer());
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.rejected("pro@exemple.dz")));
    expect(screen.queryByText("pro@exemple.dz", { exact: false, selector: "li *" })).toBeNull();
    expect(appels(server, "rejectDeletion")).toEqual([["rejectDeletion", d.id, "Commissions en cours de règlement."]]);
  });

  it("« Annuler » referme le formulaire de rejet sans rien envoyer", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })] });
    await ouvrir(server, "pro@exemple.dz");
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: ADMIN_TEXTS.deletions.cancelReject })));
    expect(screen.queryByLabelText(ADMIN_TEXTS.deletions.noteLabel)).toBeNull();
    expect(appels(server, "rejectDeletion")).toHaveLength(0);
  });

  it("demande déjà traitée (annulée entre-temps) : un REFUS lisible, la liste relue", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d] });
    await ouvrir(server, "pro@exemple.dz");
    server.actElsewhere((s) => {
      const demande = s.deletions.find((x) => x.id === d.id);
      if (demande) demande.status = "CANCELLED";
    });
    fireEvent.change(elementPresent(() => screen.queryByLabelText(ADMIN_TEXTS.deletions.noteLabel)), { target: { value: "Motif." } });
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: ADMIN_TEXTS.deletions.confirmReject })));
    const a = await elementAttendu(() => screen.queryByRole("alert"));
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.codes.DELETION_REQUEST_NOT_PENDING);
    expect(screen.queryByText(ADMIN_TEXTS.deletions.rejected("pro@exemple.dz"))).toBeNull();
  });
});

// ── Rang 79 (D377, MFA-5, R-4) — le CODE de la MFA avant l'approbation : ce que l'écran tient quand le serveur l'EXIGE (`stepUp` du faux serveur) ─────────────────────────────
// Le faux serveur est HONNÊTE (D331) : le refus n'existe qu'à la RÉPONSE, jamais avant. Drapeau fermé (aucune option `stepUp`), l'approbation est celle d'avant et la boîte ne montre jamais de champ.
describe("MFA-5 — le code avant l'approbation irréversible", () => {
  const CODE = "123456";
  const refusDeCode = () => new ApiError(401, "MFA_INVALID", "auth.errors.mfaInvalid");

  async function ouvrir(server: AdminServerDouble, email = "pro@exemple.dz"): Promise<HTMLElement> {
    renderPage(server);
    await elementAttendu(() => screen.queryByText(email, { exact: false }));
    fireEvent.click(elementPresent(() => within(carteDe(email)).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    return elementAttendu(() => screen.queryByRole("dialog"));
  }
  const confirmerBoite = (boite: HTMLElement) => fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.confirm })));
  const champDuCode = () => screen.queryByLabelText(ADMIN_TEXTS.deletions.approveDialog.code.label) as HTMLInputElement | null;

  it("DRAPEAU FERMÉ (aucune exigence du serveur) : jamais de champ ; UN appel SANS code, comme aujourd'hui ; à la réponse l'avis et la demande quitte la file ; la boîte se ferme", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d] });
    const boite = await ouvrir(server);
    expect(champDuCode()).toBeNull();
    confirmerBoite(boite);
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz")));
    expect(appels(server, "approveDeletion")).toEqual([["approveDeletion", d.id, undefined]]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(champDuCode()).toBeNull();
  });

  it("⛔ DRAPEAU LEVÉ : le premier envoi part SANS code ; le 401 `MFA_INVALID` fait PARAÎTRE le champ — la boîte reste OUVERTE, la demande reste dans la file, aucun « approuvée », aucune alerte de refus (aucun code n'a été refusé), la liste n'est pas relue", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    expect(champDuCode()).toBeNull();
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    elementPresent(() => screen.queryByRole("dialog"));
    elementPresent(() => within(screen.getByRole("dialog")).queryByText(ADMIN_TEXTS.deletions.approveDialog.code.intro));
    expect(within(screen.getByRole("dialog")).queryByRole("alert")).toBeNull();
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    elementPresent(() => screen.queryByText("pro@exemple.dz", { exact: false }));
    expect(appels(server, "approveDeletion")).toEqual([["approveDeletion", d.id, undefined]]);
    expect(appels(server, "listDeletionRequests")).toHaveLength(1);
    expect(server.deletions[0]?.status).toBe("PENDING");
  });

  it("avec le BON code : le second envoi porte le code ; à la réponse seulement « approuvée », la boîte se ferme, la demande quitte la file ; le code n'est NULLE PART dans le document", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    fireEvent.change(champDuCode()!, { target: { value: CODE } });
    const liberer = server.hold();
    confirmerBoite(boite);
    await waitFor(() => expect(appels(server, "approveDeletion")).toHaveLength(2));
    expect(champDuCode()!.value).toBe("");
    expect(document.body.innerHTML.includes(CODE)).toBe(false);
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    elementPresent(() => screen.queryByText("pro@exemple.dz", { exact: false }));
    await act(async () => liberer());
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz")));
    expect(appels(server, "approveDeletion")[1]).toEqual(["approveDeletion", d.id, undefined, CODE]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(server.deletions[0]?.status).toBe("APPROVED");
  });

  it("⛔ un code FAUX : « code refusé » (les 30 secondes) DANS la boîte, qui reste OUVERTE ; le champ est vidé ; la demande reste ; ni « session expirée » ni « résultat inconnu » ; la liste n'est pas relue", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    fireEvent.change(champDuCode()!, { target: { value: "654321" } });
    confirmerBoite(boite);
    const a = await elementAttendu(() => within(screen.getByRole("dialog")).queryByRole("alert"));
    expect(a.textContent).toBe(ADMIN_TEXTS.mfa.verify.refused);
    expect(a.textContent).toContain("30 secondes");
    expect(champDuCode()!.value).toBe("");
    expect(screen.queryByText(ADMIN_TEXTS.errors.rights, { exact: false })).toBeNull();
    expect(screen.queryByText(ADMIN_TEXTS.errors.unknownOutcome, { exact: false })).toBeNull();
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    elementPresent(() => screen.queryByText("pro@exemple.dz", { exact: false }));
    expect(appels(server, "listDeletionRequests")).toHaveLength(1);
    // la saisie reprend : le bon code, ensuite, approuve
    fireEvent.change(champDuCode()!, { target: { value: CODE } });
    confirmerBoite(boite);
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz")));
  });

  it("une limite de DÉBIT (429) : SON texte dans la boîte, qui reste ouverte — jamais « code refusé »", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    fireEvent.change(champDuCode()!, { target: { value: CODE } });
    server.failNext("approveDeletion", new ApiError(429, "RATE_LIMITED", undefined));
    confirmerBoite(boite);
    const a = await elementAttendu(() => within(screen.getByRole("dialog")).queryByRole("alert"));
    expect(a.textContent).toBe(ADMIN_TEXTS.mfa.rateLimited);
    expect(a.textContent).not.toContain(ADMIN_TEXTS.mfa.verify.refused);
  });

  it("⛔ une demande qui n'est PLUS en attente (400 DELETION_REQUEST_NOT_PENDING) avec un code juste : ce n'est PAS un refus de code — la boîte se FERME, le refus de D350 s'affiche, la liste est relue, aucun « approuvée »", async () => {
    const d = aDeletion({ userEmail: "pro@exemple.dz" });
    const server = makeAdminServerDouble({ deletions: [d], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    server.actElsewhere((s) => {
      const demande = s.deletions.find((x) => x.id === d.id);
      if (demande) demande.status = "CANCELLED";
    });
    fireEvent.change(champDuCode()!, { target: { value: CODE } });
    confirmerBoite(boite);
    const a = await elementAttendu(() => screen.queryByRole("alert"));
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.codes.DELETION_REQUEST_NOT_PENDING);
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.refusedPrefix);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    await waitFor(() => expect(screen.queryByText("pro@exemple.dz", { exact: false })).toBeNull());
  });

  it("une PANNE pendant l'approbation avec un code : « le résultat est inconnu », la boîte se ferme, la liste est RELUE ; ni refusé ni approuvé", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    fireEvent.change(champDuCode()!, { target: { value: CODE } });
    server.failNext("approveDeletion", new NetworkError());
    confirmerBoite(boite);
    const a = await elementAttendu(() => screen.queryByRole("alert"));
    expect(a).toHaveTextContent(ADMIN_TEXTS.errors.unknownOutcome);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz"))).toBeNull();
    await waitFor(() => expect(appels(server, "listDeletionRequests")).toHaveLength(2));
  });

  it("E5-5 — deux clics sur « Approuver la suppression » dans le même tour : UN seul appel", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })] });
    const boite = await ouvrir(server);
    const liberer = server.hold();
    const bouton = elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.confirm }));
    fireEvent.click(bouton);
    fireEvent.click(bouton);
    await waitFor(() => expect(appels(server, "approveDeletion")).toHaveLength(1));
    await act(async () => liberer());
    await elementAttendu(() => screen.queryByText(ADMIN_TEXTS.deletions.approved("pro@exemple.dz")));
    expect(appels(server, "approveDeletion")).toHaveLength(1);
  });

  it("E5-9 — ANNULER après l'apparition du champ : rien n'est appelé de plus, la demande est toujours là ; la boîte rouverte ne montre PAS d'emblée le champ ni le texte d'un échec passé", async () => {
    const server = makeAdminServerDouble({ deletions: [aDeletion({ userEmail: "pro@exemple.dz" })], stepUp: { code: CODE } });
    const boite = await ouvrir(server);
    confirmerBoite(boite);
    await elementAttendu(() => champDuCode());
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: ADMIN_TEXTS.deletions.approveDialog.cancel })));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(appels(server, "approveDeletion")).toHaveLength(1);
    elementPresent(() => screen.queryByText("pro@exemple.dz", { exact: false }));
    fireEvent.click(elementPresent(() => within(carteDe("pro@exemple.dz")).queryByRole("button", { name: ADMIN_TEXTS.deletions.approve })));
    await elementAttendu(() => screen.queryByRole("dialog"));
    expect(champDuCode()).toBeNull();
    expect(within(screen.getByRole("dialog")).queryByRole("alert")).toBeNull();
  });
});
