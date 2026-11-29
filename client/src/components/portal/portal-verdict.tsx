import { relativeTime } from "@/lib/format.ts";
import { plainVerdict } from "@/lib/plain.ts";
import { useNow } from "@/lib/use-now.ts";
import type { PatientStory } from "@/lib/use-story.ts";

import { Skeleton } from "../ui/feedback.tsx";
import { StatusHero } from "../vitals/status.tsx";

export function PortalVerdict({ story }: { story: PatientStory }) {
  const now = useNow();
  if (story.loading) return <Skeleton className="h-36" />;
  const verdict = plainVerdict(story.latest, story.concerns, now);

  return (
    <StatusHero
      status={verdict.status}
      title={verdict.title}
      footer={story.latest && `Last checked ${relativeTime(story.latest.recordedAt, now)}`}
    >
      {verdict.body}
    </StatusHero>
  );
}
