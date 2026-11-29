import { isClinicalObservation } from "@openpulse/shared";
import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { SearchX, Users } from "lucide-react";
import { useState } from "react";

import { EventsFeed } from "@/components/events-feed.tsx";
import { EmptyState, ErrorNote, SkeletonRows } from "@/components/ui/feedback.tsx";
import { Columns, Page, PageHeader } from "@/components/ui/page.tsx";
import { Panel, PanelBody } from "@/components/ui/panel.tsx";
import { WardControls } from "@/components/ward/ward-controls.tsx";
import type { WardView } from "@/components/ward/ward-controls.tsx";
import { WardList } from "@/components/ward/ward-list.tsx";
import { errorMessage } from "@/lib/api.ts";
import { relativeTime } from "@/lib/format.ts";
import { eventsQuery, patientsQuery, wardQuery } from "@/lib/queries.ts";
import { useNow } from "@/lib/use-now.ts";
import { arrangeWard, countByStatus, wardRows, wardSummary } from "@/lib/ward.ts";
import type { WardFilter } from "@/lib/ward.ts";

interface WardSearch {
  status?: WardFilter;
  q?: string;
  sort?: "name";
}

const FILTERS: readonly WardFilter[] = ["critical", "concerning", "normal"];

export const Route = createFileRoute("/_clinician/dashboard")({
  validateSearch: (search): WardSearch => {
    const status = FILTERS.find((filter) => filter === search.status);
    return {
      ...(status && { status }),
      ...(typeof search.q === "string" && search.q && { q: search.q }),
      ...(search.sort === "name" && { sort: "name" as const }),
    };
  },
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
  const events = useQuery(eventsQuery);

  // Kept in state as well as the URL, so the controls answer before the navigation settles.
  const [view, setView] = useState<WardView>({
    filter: search.status ?? "all",
    query: search.q ?? "",
    sort: search.sort ?? "severity",
  });
  const update = (change: Partial<WardView>) => {
    const next = { ...view, ...change };
    setView(next);
    void navigate({
      replace: true,
      search: {
        ...(next.filter !== "all" && { status: next.filter }),
        ...(next.query && { q: next.query }),
        ...(next.sort === "name" && { sort: "name" as const }),
      },
    });
  };

  const loading = patients.isPending || ward.isPending;
  const failure = patients.error ?? ward.error;
  const rows = wardRows(patients.data ?? [], ward.data ?? []);
  const counts = countByStatus(rows);
  const visible = arrangeWard(rows, {
    filter: view.filter === "all" ? undefined : view.filter,
    query: view.query,
    sort: view.sort,
  });
  const lastReading = rows.reduce<string | null>((latest, row) => {
    const at = row.entry?.latest?.recordedAt;
    return at && (!latest || at > latest) ? at : latest;
  }, null);

  return (
    <Page>
      <PageHeader
        title="Ward"
        description={
          loading
            ? "Loading patients…"
            : `${wardSummary(counts)}${lastReading ? ` · last reading ${relativeTime(lastReading, now)}` : ""}`
        }
        actions={<WardControls view={view} total={rows.length} counts={counts} onChange={update} />}
      />

      <Columns
        rail={
          <Panel title="Events" fill>
            {events.error ? (
              <PanelBody>
                <ErrorNote>{errorMessage(events.error)}</ErrorNote>
              </PanelBody>
            ) : (
              <EventsFeed
                label="Ward events"
                events={(events.data ?? []).filter(isClinicalObservation)}
              />
            )}
          </Panel>
        }
      >
        {failure && <ErrorNote>{errorMessage(failure)}</ErrorNote>}
        <Panel label="Patients">
          {loading ? (
            <SkeletonRows count={6} />
          ) : rows.length === 0 ? (
            <EmptyState icon={Users} title="No patients yet">
              Add a patient from the Patients page and their readings appear here.
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState icon={SearchX} title="No patients match">
              <Button data-variant="link" onClick={() => update({ filter: "all", query: "" })}>
                Show all patients
              </Button>
            </EmptyState>
          ) : (
            <WardList rows={visible} now={now} />
          )}
        </Panel>
      </Columns>
    </Page>
  );
}
