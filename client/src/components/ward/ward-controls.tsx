import { Input, InputClear, InputGroup } from "@ui-sdk/react/input";
import { Search, X } from "lucide-react";

import { relativeTime } from "@/lib/format.ts";
import type { WardSummary } from "@/lib/ward.ts";

import { StatusMark } from "../vitals/status.tsx";

export function WardSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InputGroup className="max-sm:w-full sm:w-64">
      <Search className="size-4 text-ink-2" />
      <Input
        type="search"
        aria-label="Search patients"
        placeholder="Name or condition"
        value={value}
        onValueChange={onChange}
      />
      <InputClear aria-label="Clear search">
        <X />
      </InputClear>
    </InputGroup>
  );
}

// The ward in a sentence, with the part that matters most picked out.
export function WardLede({
  summary,
  lastReading,
  now,
}: {
  summary: WardSummary;
  lastReading: string | null;
  now: number;
}) {
  return (
    <>
      <StatusMark status={summary.status}>{summary.lead}</StatusMark>{" "}
      {summary.rest && `${summary.rest}. `}
      {lastReading && <span className="text-ink-2">Updated {relativeTime(lastReading, now)}.</span>}
    </>
  );
}
