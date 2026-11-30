import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { beforeEach, describe, expect, test } from "vitest";

import { fail, mockApi, renderApp } from "@/test/app.tsx";
import {
  admin,
  detail,
  member,
  patients,
  patientUser,
  reading,
  scenarios,
  simulator,
  ward,
} from "@/test/fixtures.ts";

let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

beforeEach(() => {
  approve = false;
});

const signedOut = { "GET /auth/me": () => fail(401, "Sign in to continue") };

function clinicianApi(user = admin, extra: Record<string, (body: unknown) => unknown> = {}) {
  return mockApi({
    "GET /auth/me": () => user,
    "GET /patients": () => patients,
    "GET /vitals/ward": () => ward,
    "GET /events": () => [],
    "GET /simulator": () => simulator,
    "GET /simulator/scenarios": () => scenarios,
    ...extra,
  });
}

// "more" and "closed" are the snapshot's notes about what it left out, not components.
function visibleComponents() {
  return agent
    .snapshot()
    .filter(
      (entry) => !entry.offPage && entry.component !== "more" && entry.component !== "closed",
    );
}

function expectEveryComponentNamed() {
  const components = visibleComponents();
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  return components.map((entry) => entry.label);
}

describe("clinician sign-in", () => {
  test("the form names its fields and its submit button", async () => {
    mockApi(signedOut);
    renderApp("/login");

    expect(await screen.findByRole("heading", { level: 1, name: "Sign in" })).toBeTruthy();
    expect(screen.getByLabelText("Email address").getAttribute("type")).toBe("email");
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("password");
    const submit = screen.getByRole("button", { name: "Sign in" });
    expect(submit.getAttribute("type")).toBe("submit");
    expect(submit.getAttribute("aria-disabled")).toBeNull();
  });

  test("submitting empty asks for both fields and sends nothing", async () => {
    const calls = mockApi(signedOut);
    renderApp("/login");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter your email address.")).toBeTruthy();
    expect(screen.getByText("Enter your password.")).toBeTruthy();
    expect(calls.filter((call) => call.key.startsWith("POST"))).toEqual([]);
  });

  test("a rejected sign-in shows the server's message", async () => {
    mockApi({
      ...signedOut,
      "POST /auth/login": () => fail(401, "Incorrect email or password"),
    });
    renderApp("/login");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Email address"), "nurse@openpulse.dev");
    await user.type(screen.getByLabelText("Password"), "wrong{Enter}");

    const alert = await screen.findByText("Incorrect email or password");
    expect(alert.getAttribute("role")).toBe("alert");
  });

  test("the Show password button reveals the password", async () => {
    mockApi(signedOut);
    renderApp("/login");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Password"), "secret");
    await user.click(screen.getByRole("button", { name: "Show password" }));

    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
  });

  test("a demo account signs in and lands on the ward", async () => {
    let signedIn = false;
    const calls = mockApi({
      "GET /auth/me": () => (signedIn ? admin : fail(401, "Sign in to continue")),
      "POST /auth/login": () => {
        signedIn = true;
        return admin;
      },
      "GET /patients": () => patients,
      "GET /vitals/ward": () => ward,
      "GET /events": () => [],
    });
    const { router } = renderApp("/login");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Use demo Admin" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Ward" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/dashboard");
    expect(calls.find((call) => call.key === "POST /auth/login")?.body).toEqual({
      email: "admin@openpulse.dev",
      password: "password123",
    });
  });

  test("an agent can fill in the form and sign in, without reading the password", async () => {
    const calls = mockApi({ ...signedOut, "POST /auth/login": () => fail(401, "Incorrect") });
    renderApp("/login");
    await screen.findByLabelText("Email address");

    const labels = expectEveryComponentNamed();
    for (const label of ["Email address", "Password", "Sign in"]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }
    const password = visibleComponents().find((entry) => entry.label === "Password");

    const result = await agent.act({
      steps: [
        { ref: "Email address", action: "setValue", args: ["nurse@openpulse.dev"] },
        { ref: "Password", action: "setValue", args: ["password123"] },
        { ref: "Sign in", action: "press" },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);

    await waitFor(() =>
      expect(calls.find((call) => call.key === "POST /auth/login")?.body).toEqual({
        email: "nurse@openpulse.dev",
        password: "password123",
      }),
    );
    expect(JSON.stringify(password)).not.toContain("password123");
    expect(JSON.stringify(agent.snapshot())).not.toContain("password123");
  });
});

describe("access rules", () => {
  test("a signed-out visitor to the ward is sent to sign in, and back afterwards", async () => {
    mockApi(signedOut);
    const { router } = renderApp("/dashboard?q=asthma");

    expect(await screen.findByRole("heading", { level: 1, name: "Sign in" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.search).toEqual({ redirect: "/dashboard?q=asthma" });
  });

  test("a patient can't open the clinician pages", async () => {
    mockApi({ "GET /auth/me": () => patientUser });
    const { router } = renderApp("/patients");

    expect(await screen.findByRole("heading", { level: 1, name: "Sign in" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/login");
  });

  test("a clinician can't open the patient portal", async () => {
    mockApi({ "GET /auth/me": () => admin });
    const { router } = renderApp("/portal");

    expect(
      await screen.findByRole("heading", { level: 1, name: "See your readings" }),
    ).toBeTruthy();
    expect(router.state.location.pathname).toBe("/portal/login");
  });

  test("an unknown address shows the not-found page", async () => {
    mockApi(signedOut);
    renderApp("/nowhere");
    expect(await screen.findByRole("heading", { name: "No signal on this page" })).toBeTruthy();
  });

  test("a failed session check shows a page with a way to retry", async () => {
    let attempts = 0;
    mockApi({
      "GET /auth/me": () => {
        attempts += 1;
        return attempts === 1 ? fail(500, "The server is restarting") : fail(401, "Signed out");
      },
    });
    renderApp("/login");
    const user = userEvent.setup();

    expect(await screen.findByRole("heading", { name: "This page didn't load" })).toBeTruthy();
    expect(screen.getByText("The server is restarting")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Sign in" })).toBeTruthy();
  });

  test("each page names itself in the document title", async () => {
    mockApi({
      "GET /auth/me": () => admin,
      "GET /patients": () => [],
      "GET /vitals/ward": () => [],
    });
    renderApp("/patients");

    await screen.findByRole("heading", { level: 1, name: "Patients" });
    await waitFor(() => expect(document.title).toBe("Patients · openpulse"));
  });
});

describe("ward", () => {
  const tier = (name: string) => screen.queryByRole("region", { name });
  const namesIn = (name: string) =>
    within(screen.getByRole("region", { name }))
      .getAllByRole("listitem")
      .map((row) => within(row).getByRole("link").textContent);

  test("sorts patients into tiers by urgency, with the summary to match", async () => {
    clinicianApi();
    renderApp("/dashboard");

    await screen.findByRole("link", { name: "Marcus Williams" });
    expect(namesIn("Needs you now")).toEqual(["Marcus Williams"]);
    expect(namesIn("Keep an eye on")).toEqual(["Priya Sharma"]);
    expect(namesIn("Stable")).toEqual(["Liam Torres"]);
    expect(screen.getByText("1 patient needs you now").getAttribute("data-status")).toBe(
      "critical",
    );
    expect(screen.getByText(/1 other to keep an eye on, 1 stable\./)).toBeTruthy();
  });

  test("a card says what is wrong in words, and what is still in range", async () => {
    clinicianApi();
    renderApp("/dashboard");

    const marcus = (await screen.findByRole("link", { name: "Marcus Williams" })).closest("li")!;
    expect(marcus.getAttribute("data-status")).toBe("critical");
    expect(within(marcus).getByText("Oxygen saturation", { selector: "p" })).toBeTruthy();
    expect(within(marcus).getByText("88")).toBeTruthy();
    expect(within(marcus).getByText(/^Critical just now/)).toBeTruthy();
    expect(within(marcus).getByText("In range: HR 72 · BP 120/80 · Temp 36.6")).toBeTruthy();

    const priya = screen.getByRole("link", { name: "Priya Sharma" }).closest("li")!;
    expect(within(priya).getByText("148/80")).toBeTruthy();
    expect(within(priya).getByText(/^High just now/)).toBeTruthy();
  });

  test("a second problem is listed under the first", async () => {
    clinicianApi(admin, {
      "GET /vitals/ward": () => [
        { patientId: 2, latest: reading(2, { spo2: 88, heartRate: 108 }), trend: [] },
      ],
    });
    renderApp("/dashboard");

    const marcus = (await screen.findByRole("link", { name: "Marcus Williams" })).closest("li")!;
    expect(within(marcus).getByText("HR 108").getAttribute("data-status")).toBe("concerning");
    expect(within(marcus).getByText("fast just now")).toBeTruthy();
    expect(namesIn("No readings yet")).toEqual(["Priya Sharma", "Liam Torres"]);
  });

  test("an empty tier is left out", async () => {
    clinicianApi(admin, {
      "GET /vitals/ward": () =>
        ward.map((entry) => ({ ...entry, latest: reading(entry.patientId) })),
    });
    renderApp("/dashboard");

    await screen.findByRole("link", { name: "Marcus Williams" });
    expect(tier("Needs you now")).toBeNull();
    expect(tier("Keep an eye on")).toBeNull();
    expect(namesIn("Stable")).toHaveLength(3);
    expect(screen.getByText("All 3 patients are stable")).toBeTruthy();
  });

  test("the search narrows the ward and is kept in the address", async () => {
    clinicianApi();
    const { router } = renderApp("/dashboard");
    const user = userEvent.setup();
    await screen.findByRole("link", { name: "Marcus Williams" });

    await user.type(screen.getByRole("searchbox", { name: "Search patients" }), "hyper");

    expect(namesIn("Keep an eye on")).toEqual(["Priya Sharma"]);
    expect(tier("Needs you now")).toBeNull();
    await waitFor(() => expect(router.state.location.search).toEqual({ q: "hyper" }));
  });

  test("the address restores the search", async () => {
    clinicianApi();
    renderApp("/dashboard?q=asthma");

    await screen.findByRole("link", { name: "Marcus Williams" });
    expect(screen.getByRole<HTMLInputElement>("searchbox", { name: "Search patients" }).value).toBe(
      "asthma",
    );
    expect(screen.queryByRole("link", { name: "Priya Sharma" })).toBeNull();
  });

  test("a search with no match offers a way back", async () => {
    clinicianApi();
    renderApp("/dashboard");
    const user = userEvent.setup();
    await screen.findByRole("link", { name: "Marcus Williams" });

    await user.type(screen.getByRole("searchbox", { name: "Search patients" }), "zzz");
    expect(screen.getByText("No patients match")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Show all patients" }));
    expect(screen.getAllByRole("link", { name: /Williams|Sharma|Torres/ })).toHaveLength(3);
  });

  test("an agent can find every patient and search the ward", async () => {
    clinicianApi();
    renderApp("/dashboard");
    await screen.findByRole("link", { name: "Marcus Williams" });

    const labels = expectEveryComponentNamed();
    for (const label of ["Search patients", "Marcus Williams", "Priya Sharma", "Liam Torres"]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    const result = await agent.act({
      steps: [{ ref: "Search patients", action: "setValue", args: ["asthma"] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() => expect(namesIn("Needs you now")).toEqual(["Marcus Williams"]));
    expect(tier("Stable")).toBeNull();
  });
});

describe("patient page", () => {
  const stat = (avg: number) => ({ min: avg, avg, max: avg });
  const latest = reading(2, { spo2: 88 });
  const at = (minutesAgo: number) =>
    new Date(new Date(latest.recordedAt).getTime() - minutesAgo * 60_000).toISOString();
  const bucket = (minutesAgo: number, spo2: number) => ({
    at: at(minutesAgo),
    count: 1,
    heartRate: stat(72),
    bpSystolic: stat(120),
    bpDiastolic: stat(80),
    spo2: stat(spo2),
    temperature: stat(36.6),
  });
  const patientApi = () =>
    clinicianApi(admin, {
      "GET /patients/2": () => detail(patients[1]!),
      "GET /vitals/2/latest": () => latest,
      "GET /vitals/2/history": () => [bucket(30, 97), bucket(20, 93), bucket(10, 89)],
    });

  test("says what is wrong in a sentence and lists each change that led to it", async () => {
    patientApi();
    renderApp("/patients/2");

    const verdict = await screen.findByText(
      "Oxygen saturation has been critical for 10 min and is still falling.",
    );
    expect(verdict.closest("output")?.getAttribute("data-status")).toBe("critical");

    const happened = within(screen.getByRole("list", { name: "What happened" }));
    expect(happened.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^SpO₂ fell below 90%\d/),
      expect.stringMatching(/^SpO₂ fell below 95%\d/),
    ]);
  });

  test("each vital is a tab with its reading and status, and choosing one charts it", async () => {
    patientApi();
    const { router } = renderApp("/patients/2");
    const user = userEvent.setup();

    const tabs = await screen.findAllByRole("tab");
    await waitFor(() => expect(tabs[2]!.textContent).toContain("88"));
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Heart rateNormal72bpm",
      "Blood pressureNormal120/80mmHg",
      "Oxygen saturationCritical88%",
      "TemperatureNormal36.6°C",
    ]);
    expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
    expect(await screen.findByRole("slider", { name: /^Heart rate reading/ })).toBeTruthy();

    await user.click(tabs[1]!);

    expect(await screen.findByRole("slider", { name: /^Systolic reading/ })).toBeTruthy();
    expect(screen.getByRole("slider", { name: /^Diastolic reading/ })).toBeTruthy();
    expect(screen.queryByRole("slider", { name: /^Heart rate reading/ })).toBeNull();
    await waitFor(() => expect(router.state.location.search).toEqual({ measure: "bloodPressure" }));
  });

  test("the address restores the vital and the range, and the table lists every reading", async () => {
    const calls = patientApi();
    renderApp("/patients/2?measure=spo2&range=1d");

    const tab = await screen.findByRole("tab", { name: /^Oxygen saturation/ });
    expect(tab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("radio", { name: "Last 24 hours" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    await waitFor(() =>
      expect(calls.filter((call) => call.key === "GET /vitals/2/history")).toHaveLength(2),
    );

    const table = await screen.findByRole("region", { name: "Readings table" });
    expect(await within(table).findAllByRole("row")).toHaveLength(4);
  });

  test("an agent can find the tabs, the range and the chart", async () => {
    patientApi();
    renderApp("/patients/2");
    await screen.findByRole("slider", { name: /^Heart rate reading/ });

    const labels = expectEveryComponentNamed();
    for (const label of ["Vital sign", "Time range", "Edit details"]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }
  });
});

describe("patient records", () => {
  test("only an admin sees the controls that add and remove patients", async () => {
    clinicianApi(member);
    renderApp("/patients");

    await screen.findByRole("link", { name: "Priya Sharma" });
    expect(screen.getByRole("button", { name: "Edit Priya Sharma" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Access card for Priya Sharma" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add patient" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove Priya Sharma" })).toBeNull();
  });

  test("the Name header reverses the order", async () => {
    clinicianApi();
    renderApp("/patients");
    const user = userEvent.setup();
    await screen.findByRole("link", { name: "Priya Sharma" });
    const names = () =>
      screen.getAllByRole("rowheader").map((cell) => within(cell).getByRole("link").textContent);

    expect(names()).toEqual(["Liam Torres", "Marcus Williams", "Priya Sharma"]);
    expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe(
      "ascending",
    );

    await user.click(screen.getByRole("button", { name: "Name" }));

    expect(names()).toEqual(["Priya Sharma", "Marcus Williams", "Liam Torres"]);
    expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe(
      "descending",
    );
  });

  test("removing asks first: Cancel keeps the patient, confirming removes them", async () => {
    const calls = clinicianApi(admin, {
      "DELETE /patients/2": () => new Response(null, { status: 204 }),
    });
    renderApp("/patients");
    const user = userEvent.setup();
    const trigger = await screen.findByRole("button", { name: "Remove Marcus Williams" });

    await user.click(trigger);
    const question = await screen.findByRole("alertdialog", { name: "Remove Marcus Williams?" });
    await user.click(within(question).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(calls.some((call) => call.key.startsWith("DELETE"))).toBe(false);
    expect(trigger).toBe(document.activeElement);

    await user.click(trigger);
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Remove patient",
      }),
    );
    await waitFor(() => expect(calls.some((call) => call.key === "DELETE /patients/2")).toBe(true));
    expect(await screen.findByText("Marcus Williams removed")).toBeTruthy();
  });

  test("an agent needs the person's say-so before it removes a patient", async () => {
    const calls = clinicianApi(admin, {
      "DELETE /patients/3": () => new Response(null, { status: 204 }),
    });
    renderApp("/patients");
    await screen.findByRole("button", { name: "Remove Liam Torres" });
    expectEveryComponentNamed();

    const remove = {
      steps: [{ ref: "Remove Liam Torres", action: "press", args: ["Remove patient"] }],
    };
    expect((await agent.act(remove)).ok).toBe(false);
    expect(calls.some((call) => call.key.startsWith("DELETE"))).toBe(false);

    approve = true;
    const result = await agent.act(remove);
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() => expect(calls.some((call) => call.key === "DELETE /patients/3")).toBe(true));
    expect(await screen.findByText("Liam Torres removed")).toBeTruthy();
  });

  test("the access card shows the code and offers a new one only to admins", async () => {
    clinicianApi(admin, { "GET /patients/1": () => detail(patients[0]!) });
    renderApp("/patients");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Access card for Priya Sharma" }));

    const dialog = await screen.findByRole("dialog", { name: "Access card for Priya Sharma" });
    expect(await within(dialog).findByText("PS32")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Copy code" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Print card" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "New code" })).toBeTruthy();
  });
});

describe("simulator", () => {
  test("the switch pauses the simulation", async () => {
    const calls = clinicianApi(admin, {
      "POST /simulator/pause": () => ({ ...simulator, running: false }),
    });
    renderApp("/simulator");
    const user = userEvent.setup();
    const running = await screen.findByRole("switch", { name: "Simulation running" });
    await waitFor(() => expect(running.getAttribute("aria-checked")).toBe("true"));

    running.focus();
    await user.keyboard(" ");

    await waitFor(() =>
      expect(calls.some((call) => call.key === "POST /simulator/pause")).toBe(true),
    );
    await waitFor(() => expect(running.getAttribute("aria-checked")).toBe("false"));
  });

  test("each patient has their own scenario menu and reset button", async () => {
    const calls = clinicianApi(admin, {
      "POST /simulator/scenario": () => simulator,
      "POST /simulator/reset": () => simulator,
    });
    renderApp("/simulator");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Scenario for Marcus Williams" }));
    await user.click(await screen.findByRole("menuitem", { name: /Fever spike/ }));
    await waitFor(() =>
      expect(calls.find((call) => call.key === "POST /simulator/scenario")?.body).toEqual({
        patientId: 2,
        scenarioId: "feverSpike",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Reset Priya Sharma" }));
    await waitFor(() =>
      expect(calls.find((call) => call.key === "POST /simulator/reset")?.body).toEqual({
        patientId: 1,
      }),
    );
  });

  test("an agent can change the speed, and resetting everyone needs approval", async () => {
    const calls = clinicianApi(admin, {
      "POST /simulator/speed": (body) => ({ ...simulator, ...(body as { speed: number }) }),
      "POST /simulator/reset": () => simulator,
    });
    renderApp("/simulator");
    await screen.findByRole("button", { name: "Scenario for Marcus Williams" });

    const labels = expectEveryComponentNamed();
    for (const label of ["Simulation running", "Speed", "Reset all patients"]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    const speed = await agent.act({ steps: [{ ref: "Speed", action: "setValue", args: [24] }] });
    expect(speed.ok, speed.error?.message).toBe(true);
    await waitFor(() =>
      expect(calls.find((call) => call.key === "POST /simulator/speed")?.body).toEqual({
        speed: 24,
      }),
    );

    const reset = {
      steps: [{ ref: "Reset all patients", action: "press", args: ["Reset everyone"] }],
    };
    expect((await agent.act(reset)).ok).toBe(false);
    expect(calls.some((call) => call.key === "POST /simulator/reset")).toBe(false);
    approve = true;
    expect((await agent.act(reset)).ok).toBe(true);
    await waitFor(() =>
      expect(calls.some((call) => call.key === "POST /simulator/reset")).toBe(true),
    );
  });
});

describe("patient portal", () => {
  test("typing a full code signs the patient in", async () => {
    let signedIn = false;
    const calls = mockApi({
      "GET /auth/me": () => (signedIn ? patientUser : fail(401, "Sign in to continue")),
      "POST /auth/patient-login": () => {
        signedIn = true;
        return patientUser;
      },
      "GET /vitals/1/latest": () => null,
      "GET /vitals/1/history": () => [],
    });
    const { router } = renderApp("/portal/login");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Access code"), "ps32");

    await waitFor(() =>
      expect(calls.find((call) => call.key === "POST /auth/patient-login")?.body).toEqual({
        code: "PS32",
      }),
    );
    expect(await screen.findByRole("heading", { level: 1, name: /, Priya$/ })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/portal");
  });

  test("a code in the link signs in without another press", async () => {
    const calls = mockApi({
      ...signedOut,
      "POST /auth/patient-login": () => fail(401, "That code wasn't recognised"),
    });
    renderApp("/portal/login?code=mw38");

    expect(await screen.findByText("That code wasn't recognised")).toBeTruthy();
    expect(calls.filter((call) => call.key === "POST /auth/patient-login")).toEqual([
      { key: "POST /auth/patient-login", body: { code: "MW38" } },
    ]);
  });

  test.each(["2345", "23E4"])("a code of digits (%s) in the link is still a code", async (code) => {
    const calls = mockApi({
      ...signedOut,
      "POST /auth/patient-login": () => fail(401, "That code wasn't recognised"),
    });
    renderApp(`/portal/login?code=${code}`);

    expect(await screen.findByText("That code wasn't recognised")).toBeTruthy();
    expect(calls.filter((call) => call.key === "POST /auth/patient-login")).toEqual([
      { key: "POST /auth/patient-login", body: { code } },
    ]);
  });

  test("the portal says the worst news first, in plain words", async () => {
    mockApi({
      "GET /auth/me": () => patientUser,
      "GET /vitals/1/latest": () => reading(1, { spo2: 88, heartRate: 108 }),
      "GET /vitals/1/history": () => [],
    });
    renderApp("/portal");

    const title = await screen.findByRole("heading", { level: 2, name: "Your oxygen is too low" });
    const verdict = title.closest("output")!;
    expect(verdict.getAttribute("data-status")).toBe("critical");
    expect(within(verdict).getByText(/^It has been below your usual range since \d/)).toBeTruthy();
    expect(
      within(verdict).getByText(
        /Your heartbeat is outside the usual range too\. Tell your care team now\. In an emergency call 999\.$/,
      ),
    ).toBeTruthy();
    expect(within(verdict).getByText(/^Last checked /)).toBeTruthy();
  });

  test("each reading is a card with its number, a plain word for it and its usual range", async () => {
    mockApi({
      "GET /auth/me": () => patientUser,
      "GET /vitals/1/latest": () => reading(1, { bpSystolic: 148 }),
      "GET /vitals/1/history": () => [],
    });
    renderApp("/portal");

    const card = (name: string) => screen.getByRole("heading", { level: 3, name }).closest("li")!;
    await screen.findByRole("heading", { level: 2, name: "Your blood pressure is a little high" });
    await waitFor(() => expect(within(card("Blood pressure")).getByText("148/80")).toBeTruthy());
    expect(within(card("Blood pressure")).getByText("A little high")).toBeTruthy();
    expect(
      await within(card("Blood pressure")).findByText("Top number · Usual range 90–140 over 60–90"),
    ).toBeTruthy();
    expect(within(card("Heartbeat")).getByText("In your usual range")).toBeTruthy();
    expect(within(card("Oxygen")).getByText("Usual range 95 or above")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Temperature" })).toBeTruthy();
  });

  test("with nothing out of range the portal says so, and a longer period refetches", async () => {
    const calls = mockApi({
      "GET /auth/me": () => patientUser,
      "GET /vitals/1/latest": () => reading(1),
      "GET /vitals/1/history": () => [],
    });
    const { router } = renderApp("/portal");
    const user = userEvent.setup();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Everything is in your usual range" }),
    ).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Last 6 hours" }).getAttribute("aria-checked")).toBe(
      "true",
    );

    await user.click(screen.getByRole("radio", { name: "Last 7 days" }));
    await waitFor(() =>
      expect(calls.filter((call) => call.key === "GET /vitals/1/history")).toHaveLength(2),
    );
    await waitFor(() => expect(router.state.location.search).toEqual({ range: "7d" }));
    expect(await screen.findByRole("region", { name: "Readings table" })).toBeTruthy();
  });

  test("before a first reading the portal says it is waiting", async () => {
    mockApi({
      "GET /auth/me": () => patientUser,
      "GET /vitals/1/latest": () => null,
      "GET /vitals/1/history": () => [],
    });
    renderApp("/portal");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Waiting for your first reading" }),
    ).toBeTruthy();
    expect(screen.getAllByText("Waiting for a reading")).toHaveLength(4);
  });

  test("an agent can find the period control on the portal", async () => {
    mockApi({
      "GET /auth/me": () => patientUser,
      "GET /vitals/1/latest": () => reading(1),
      "GET /vitals/1/history": () => [],
    });
    renderApp("/portal");
    await screen.findByRole("heading", { level: 3, name: "Heartbeat" });

    expect(expectEveryComponentNamed()).toContain("Show");
    const result = await agent.act({ steps: [{ ref: "Show", action: "setValue", args: ["7d"] }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  test("the table has one row per period with all four measures, and marks what is out of range", async () => {
    const stat = (avg: number) => ({ min: avg, avg, max: avg });
    mockApi({
      "GET /auth/me": () => patientUser,
      "GET /vitals/1/latest": () => ward[1]!.latest,
      "GET /vitals/1/history": () => [
        {
          at: "2026-01-05T10:00:00.000Z",
          count: 1,
          heartRate: stat(72),
          bpSystolic: stat(148),
          bpDiastolic: stat(84),
          spo2: stat(88),
          temperature: stat(36.6),
        },
      ],
    });
    renderApp("/portal?range=1d");

    const table = await screen.findByRole("region", { name: "Readings table" });
    const [heads, row] = await within(table).findAllByRole("row");
    expect(within(heads!).getAllByRole("columnheader")).toHaveLength(5);
    const cells = within(row!).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual([
      "72",
      "concerning: 148/84",
      "critical: 88",
      "36.6",
    ]);
    expect(screen.getByText("Each row is the average over 10 minutes.")).toBeTruthy();
  });
});
