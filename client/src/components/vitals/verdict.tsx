import { calmSummary, concernSentence } from "@/lib/triage.ts";
import { useNow } from "@/lib/use-now.ts";
import type { PatientStory } from "@/lib/use-story.ts";

import { Skeleton } from "../ui/feedback.tsx";
import { StatusNote } from "./status.tsx";

// A patient's state in a sentence or two, for a clinician.
export function ClinicalVerdict({ story }: { story: PatientStory }) {
  const now = useNow();
  if (story.loading) return <Skeleton className="h-16" />;

  return (
    <StatusNote status={story.status}>
      {!story.latest
        ? "No readings yet."
        : story.concerns.length === 0
          ? `All four vital signs are in range. ${calmSummary(story.readings, now)}.`
          : story.concerns
              .map((concern, index) => concernSentence(concern, now, index === 0))
              .join(" ")}
    </StatusNote>
  );
}
