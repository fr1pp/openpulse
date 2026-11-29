import type { Status } from "@openpulse/shared";
import { Input, InputClear, InputGroup } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Search, X } from "lucide-react";

import type { WardFilter, WardSort } from "@/lib/ward.ts";

const SORTS: Array<{ value: WardSort; label: string }> = [
  { value: "severity", label: "Most urgent first" },
  { value: "name", label: "Name" },
];

export interface WardView {
  filter: WardFilter | "all";
  query: string;
  sort: WardSort;
}

interface WardControlsProps {
  view: WardView;
  total: number;
  counts: Record<Status, number>;
  onChange: (change: Partial<WardView>) => void;
}

export function WardControls({ view, total, counts, onChange }: WardControlsProps) {
  return (
    <>
      <SegmentedControl
        aria-label="Filter by status"
        className="max-sm:w-full max-sm:*:data-[slot=segmented-control-item]:flex-1"
        value={view.filter}
        onValueChange={(value) => onChange({ filter: value ?? "all" })}
      >
        <SegmentedControlIndicator />
        <SegmentedControlItem value="all">All {total}</SegmentedControlItem>
        <SegmentedControlItem value="critical">Critical {counts.critical}</SegmentedControlItem>
        <SegmentedControlItem value="concerning">
          Concerning {counts.concerning}
        </SegmentedControlItem>
        <SegmentedControlItem value="normal">Normal {counts.normal}</SegmentedControlItem>
      </SegmentedControl>

      <InputGroup className="max-sm:w-full sm:w-56">
        <Search className="size-4 text-ink-2" />
        <Input
          type="search"
          aria-label="Search patients"
          placeholder="Name or condition"
          value={view.query}
          onValueChange={(value) => onChange({ query: value })}
        />
        <InputClear aria-label="Clear search">
          <X />
        </InputClear>
      </InputGroup>

      <Select
        items={SORTS}
        value={view.sort}
        onValueChange={(value) => onChange({ sort: value === "name" ? "name" : "severity" })}
      >
        <SelectTrigger aria-label="Sort patients" className="max-sm:w-full sm:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORTS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
              <SelectItemIndicator />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
