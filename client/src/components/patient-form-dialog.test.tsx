import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { expect, test, vi } from "vitest";

import { fail, mockApi, renderWithQuery } from "@/test/app.tsx";
import { detail, patients } from "@/test/fixtures.ts";

import { PatientFormDialog } from "./patient-form-dialog.tsx";

const agent = createAgent();
const priya = patients[0]!;

function renderAdd(onSaved = vi.fn()) {
  renderWithQuery(<PatientFormDialog trigger="Add patient" onSaved={onSaved} />);
  return onSaved;
}

async function openDialog(name = "Add patient") {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name }));
  return { user, dialog: await screen.findByRole("dialog") };
}

type User = ReturnType<typeof userEvent.setup>;

async function enterDate(user: User, dialog: HTMLElement, iso: string) {
  const group = within(dialog).getByRole("group", { name: "Date of birth" });
  const [year, month, day] = iso.split("-");
  await user.click(within(group).getByRole("spinbutton", { name: /month/i }));
  await user.keyboard(`${month}${day}${year}`);
}

function dateOfBirth(dialog: HTMLElement) {
  return dialog.querySelector<HTMLInputElement>('input[name="dateOfBirth"]')?.value;
}

test("the trigger opens a named dialog with every field labelled", async () => {
  renderAdd();
  const { dialog } = await openDialog();

  expect(screen.getByRole("dialog", { name: "Add a patient" })).toBe(dialog);
  for (const label of ["First name", "Last name", "Date of birth", "Primary condition"]) {
    expect(within(dialog).getByLabelText(label)).toBeTruthy();
  }
  expect(within(dialog).getByRole("combobox", { name: "Gender" })).toBeTruthy();
  expect(within(dialog).getByRole("button", { name: "Add patient" }).getAttribute("type")).toBe(
    "submit",
  );
});

test("submitting empty shows a message per required field and sends nothing", async () => {
  const calls = mockApi({});
  renderAdd();
  const { user, dialog } = await openDialog();

  await user.click(within(dialog).getByRole("button", { name: "Add patient" }));

  for (const message of [
    "Enter a first name",
    "Enter a last name",
    "Enter a date of birth",
    "Choose a gender",
  ]) {
    expect(within(dialog).getByText(message)).toBeTruthy();
  }
  expect(within(dialog).getByLabelText("First name").getAttribute("aria-invalid")).toBe("true");
  expect(
    within(dialog).getByLabelText("Primary condition").getAttribute("aria-invalid"),
  ).toBeNull();
  expect(calls).toEqual([]);
  await waitFor(() =>
    expect(within(dialog).getByLabelText("First name")).toBe(document.activeElement),
  );
});

test("a field's message clears once it is edited", async () => {
  mockApi({});
  renderAdd();
  const { user, dialog } = await openDialog();
  await user.click(within(dialog).getByRole("button", { name: "Add patient" }));

  await user.type(within(dialog).getByLabelText("First name"), "Ada");

  expect(within(dialog).queryByText("Enter a first name")).toBeNull();
  expect(within(dialog).getByText("Enter a last name")).toBeTruthy();
});

test("a complete form creates the patient and closes", async () => {
  const created = detail({ ...priya, id: 10, firstName: "Ada", lastName: "Byron" });
  const calls = mockApi({ "POST /patients": () => created });
  const onSaved = renderAdd();
  const { user, dialog } = await openDialog();

  await user.type(within(dialog).getByLabelText("First name"), "Ada");
  await user.type(within(dialog).getByLabelText("Last name"), "Byron");
  await enterDate(user, dialog, "1990-05-04");
  await user.click(within(dialog).getByRole("combobox", { name: "Gender" }));
  await user.click(await screen.findByRole("option", { name: "Female" }));
  await user.type(within(dialog).getByLabelText("Primary condition"), "Asthma");
  await user.keyboard("{Enter}");

  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(created));
  expect(calls).toEqual([
    {
      key: "POST /patients",
      body: {
        firstName: "Ada",
        lastName: "Byron",
        dateOfBirth: "1990-05-04",
        gender: "female",
        primaryCondition: "Asthma",
      },
    },
  ]);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("a field the server rejects is marked, and the dialog stays open", async () => {
  mockApi({
    "POST /patients": () =>
      fail(400, "Check the highlighted fields", { lastName: "That name is taken" }),
  });
  const onSaved = renderAdd();
  const { user, dialog } = await openDialog();

  await user.type(within(dialog).getByLabelText("First name"), "Ada");
  await user.type(within(dialog).getByLabelText("Last name"), "Byron");
  await enterDate(user, dialog, "1990-05-04");
  await user.click(within(dialog).getByRole("combobox", { name: "Gender" }));
  await user.click(await screen.findByRole("option", { name: "Other" }));
  await user.click(within(dialog).getByRole("button", { name: "Add patient" }));

  expect(await within(dialog).findByText("That name is taken")).toBeTruthy();
  expect(onSaved).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("a failure with no field shows in an alert", async () => {
  mockApi({ "PATCH /patients/1": () => fail(500, "Something went wrong") });
  renderWithQuery(<PatientFormDialog patient={priya} trigger="Edit details" />);
  const { user, dialog } = await openDialog("Edit details");

  await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

  expect((await within(dialog).findByRole("alert")).textContent).toBe("Something went wrong");
});

test("editing starts from the patient's details and sends the changes", async () => {
  const calls = mockApi({ "PATCH /patients/1": () => detail({ ...priya, lastName: "Rao" }) });
  renderWithQuery(<PatientFormDialog patient={priya} trigger="Edit details" />);
  const { user, dialog } = await openDialog("Edit details");

  expect(screen.getByRole("dialog", { name: "Edit Priya Sharma" })).toBe(dialog);
  const lastName = within(dialog).getByLabelText<HTMLInputElement>("Last name");
  expect(lastName.value).toBe("Sharma");
  expect(dateOfBirth(dialog)).toBe("1994-07-11");

  await user.clear(lastName);
  await user.type(lastName, "Rao");
  await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

  await waitFor(() => expect(calls).toHaveLength(1));
  expect(calls[0]).toMatchObject({
    key: "PATCH /patients/1",
    body: { firstName: "Priya", lastName: "Rao", gender: "female" },
  });
});

test("Cancel closes without saving and returns focus to the trigger", async () => {
  const calls = mockApi({});
  renderAdd();
  const { user, dialog } = await openDialog();

  await user.type(within(dialog).getByLabelText("First name"), "Ada");
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(calls).toEqual([]);
  expect(screen.getByRole("button", { name: "Add patient" })).toBe(document.activeElement);
});

test("an agent can find every field, fill the form and submit it", async () => {
  const created = detail({ ...priya, id: 11, firstName: "Grace", lastName: "Hopper" });
  const calls = mockApi({ "POST /patients": () => created });
  const onSaved = renderAdd();
  await openDialog();

  const components = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more");
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  const labels = components.map((entry) => entry.label);
  for (const label of ["First name", "Last name", "Date of birth", "Gender", "Primary condition"]) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label);
  }

  const result = await agent.act({
    steps: [
      { ref: "First name", action: "setValue", args: ["Grace"] },
      { ref: "Last name", action: "setValue", args: ["Hopper"] },
      { ref: "Date of birth", action: "setValue", args: ["1985-12-09"] },
      { ref: "Gender", action: "setValue", args: ["Female"] },
      { ref: "Primary condition", action: "setValue", args: ["Hypertension"] },
      { ref: "Add patient", action: "press" },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);

  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(created));
  expect(calls[0]?.body).toEqual({
    firstName: "Grace",
    lastName: "Hopper",
    dateOfBirth: "1985-12-09",
    gender: "female",
    primaryCondition: "Hypertension",
  });
});
