import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { EventsFeed } from "@/components/events-feed.tsx";
import { ResetEveryone, SimulatorControls } from "@/components/simulator/controls.tsx";
import { SimulatedPatients } from "@/components/simulator/simulated-patients.tsx";
import { ErrorNote, SkeletonRows } from "@/components/ui/feedback.tsx";
import { Columns, Page, PageHeader } from "@/components/ui/page.tsx";
import { Panel } from "@/components/ui/panel.tsx";
import { errorMessage } from "@/lib/api.ts";
import { eventsQuery, scenariosQuery, simulatorQuery } from "@/lib/queries.ts";
import { useWardStatuses } from "@/lib/use-ward-statuses.ts";

export const Route = createFileRoute("/_clinician/simulator")({
  loader: ({ context }) => {
    void context.queryClient.query(simulatorQuery).catch(noop);
    void context.queryClient.query(scenariosQuery).catch(noop);
  },
  head: () => ({ meta: [{ title: "Simulator · openpulse" }] }),
  component: SimulatorPage,
});

function SimulatorPage() {
  const status = useQuery(simulatorQuery);
  const scenarios = useQuery(scenariosQuery);
  const events = useQuery(eventsQuery);
  const statuses = useWardStatuses();

  return (
    <Page>
      <PageHeader
        title="Simulator"
        description="Drives the demo ward: every reading on this site comes from here"
        actions={<ResetEveryone />}
      />

      <Columns
        rail={
          <Panel title="Event log" fill>
            <EventsFeed label="Simulator event log" events={events.data ?? []} />
          </Panel>
        }
      >
        {status.error && <ErrorNote>{errorMessage(status.error)}</ErrorNote>}
        <SimulatorControls simulator={status.data} />
        <Panel title="Patients">
          {status.data ? (
            <SimulatedPatients
              patients={status.data.patients}
              scenarios={scenarios.data ?? []}
              statuses={statuses}
            />
          ) : (
            <SkeletonRows count={4} />
          )}
        </Panel>
      </Columns>
    </Page>
  );
}
