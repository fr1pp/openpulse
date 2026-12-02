import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { SearchX, Users } from "lucide-react";
import { useState } from "react";

import { EmptyState, ErrorNote, SkeletonRows } from "@/components/ui/feedback.tsx";
import { Page, PageHeader, Stack } from "@/components/ui/page.tsx";
import { Panel } from "@/components/ui/panel.tsx";
import { WardBoard } from "@/components/ward/ward-board.tsx";
import { WardLede, WardSearch } from "@/components/ward/ward-controls.tsx";
import { errorMessage } from "@/lib/api.ts";
import { patientsQuery, wardQuery } from "@/lib/queries.ts";
import { useNow } from "@/lib/use-now.ts";
import { searchWard, wardRows, wardSummary, wardTiers } from "@/lib/ward.ts";

interface WardSearchParams {
  q?: string;
}

export const Route = createFileRoute("/_clinician/dashboard")({
  validateSearch: (search): WardSearchParams => ({
    ...(typeof search.q === "string" && search.q && { q: search.q }),
  }),
  loader: ({ context }) => {
    void context.queryClient.query(patientsQuery).catch(noop);
    void context.queryClient.query(wardQuery).catch(noop);
  },
  head: () => ({ meta: [{ title: "Ward · openpulse" }] }),
  component: WardPage,
});

function WardPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const now = useNow();
  const patients = useQuery(patientsQuery);
  const ward = useQuery(wardQuery);

  // Kept in state as well as the URL, so the box answers before the navigation settles.
  const [query, setQuery] = useState(search.q ?? "");
  const find = (next: string) => {
    setQuery(next);
    void navigate({ replace: true, resetScroll: false, search: next ? { q: next } : {} });
  };

  const loading = patients.isPending || ward.isPending;
  const failure = patients.error ?? ward.error;
  const rows = wardRows(patients.data ?? [], ward.data ?? []);
  const visible = searchWard(rows, query);
  const lastReading = rows.reduce<string | null>((latest, row) => {
    const at = row.entry?.latest?.recordedAt;
    return at && (!latest || at > latest) ? at : latest;
  }, null);

  return (
    <Page>
      <PageHeader
        title="Ward"
        lede={
          loading ? (
            "Loading patients…"
          ) : (
            <WardLede summary={wardSummary(wardTiers(rows))} lastReading={lastReading} now={now} />
          )
        }
        actions={<WardSearch value={query} onChange={find} />}
      />

      <Stack>
        {failure && <ErrorNote>{errorMessage(failure)}</ErrorNote>}
        {loading ? (
          <Panel label="Patients">
            <SkeletonRows count={6} />
          </Panel>
        ) : rows.length === 0 ? (
          <Panel label="Patients">
            <EmptyState icon={Users} title="No patients yet">
              Add a patient from the Patients page and their readings appear here.
            </EmptyState>
          </Panel>
        ) : visible.length === 0 ? (
          <Panel label="Patients">
            <EmptyState icon={SearchX} title="No patients match">
              <Button data-variant="link" onClick={() => find("")}>
                Show all patients
              </Button>
            </EmptyState>
          </Panel>
        ) : (
          <WardBoard rows={visible} now={now} />
        )}
      </Stack>
    </Page>
  );
}
