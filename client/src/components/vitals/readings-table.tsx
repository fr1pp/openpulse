import { classify, formatVital, MEASURE_INFO, MEASURES, RANGES, worst } from "@openpulse/shared";
import type { HistoryPoint, Measure, TimeRange } from "@openpulse/shared";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import { memo, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { rowTime } from "@/lib/format.ts";

import { DataTable, Td, Th } from "../ui/table.tsx";
import { StatusIcon } from "./status.tsx";

// Plain column names short enough for five columns on a phone.
const BRIEF: Record<Measure, string> = {
  heartRate: "Heart",
  bloodPressure: "Pressure",
  spo2: "Oxygen",
  temperature: "Temp",
};

function period(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes === 1) return "one minute";
  return minutes < 60 ? `${minutes} minutes` : "one hour";
}

function Heads({ audience, hidden = false }: { audience: Audience; hidden?: boolean }) {
  // Hidden, a name still sets its column's width; it just takes no height.
  const name = (content: ReactNode) =>
    hidden ? <span className="block h-0 overflow-hidden">{content}</span> : content;
  return (
    <tr>
      <Th scope="col">{name("Time")}</Th>
      {MEASURES.map((measure) => (
        <Th key={measure} scope="col" align="end">
          {name(
            <>
              {audience === "patient" ? (
                <>
                  <span className="max-sm:sr-only">{MEASURE_INFO[measure].plainLabel}</span>
                  <span aria-hidden="true" className="sm:hidden">
                    {BRIEF[measure]}
                  </span>
                </>
              ) : (
                MEASURE_INFO[measure].shortLabel
              )}{" "}
              <span className="font-normal tracking-normal normal-case max-sm:hidden">
                {MEASURE_INFO[measure].unit}
              </span>
            </>,
          )}
        </Th>
      ))}
    </tr>
  );
}

type Audience = "clinician" | "patient";

interface ReadingsTableProps {
  history: readonly HistoryPoint[];
  range: TimeRange;
  audience: Audience;
}

// The same readings as the charts, as rows: every value is reachable without a pointer.
// Memoised, because its hundreds of cells would otherwise be rebuilt on every tab press and
// every move of the chart's cursor.
export const ReadingsTable = memo(function ReadingsTable({
  history,
  range,
  audience,
}: ReadingsTableProps) {
  const rows = history.toReversed();
  const head = useRef<HTMLTableElement>(null);
  const body = useRef<HTMLTableElement>(null);

  // The rows size their columns; the column names above them follow.
  useLayoutEffect(() => {
    const cells = [...(body.current?.tHead?.rows[0]?.cells ?? [])];
    const cols = [...(head.current?.querySelectorAll("col") ?? [])];
    const match = () =>
      cells.forEach((cell, index) => {
        const col = cols[index];
        if (col) col.style.width = `${cell.getBoundingClientRect().width}px`;
      });
    match();
    const observer = new ResizeObserver(match);
    for (const cell of cells) observer.observe(cell);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* The column names sit outside the scrolling box, so iOS's overscroll bounce can't drag
          them along with the rows. The table keeps its own header for screen readers. */}
      <table
        ref={head}
        aria-hidden="true"
        data-density="compact"
        className="data-table table-fixed"
      >
        <colgroup>
          <col />
          {MEASURES.map((measure) => (
            <col key={measure} />
          ))}
        </colgroup>
        <thead>
          <Heads audience={audience} />
        </thead>
      </table>
      {/* svh, not dvh: as Safari's toolbar slides in and out while scrolling, dvh changes every
          frame, and a table sized from it would move everything under it mid-scroll. */}
      <ScrollArea className="h-[min(26rem,70svh)] rounded-none border-0">
        <ScrollAreaViewport render={<section aria-label="Readings table" />} className="size-full">
          <ScrollAreaContent className="p-0">
            <DataTable ref={body} caption="Readings, newest first" density="compact">
              <thead data-hidden>
                <Heads audience={audience} hidden />
              </thead>
              <tbody className="tabular-nums">
                {rows.map((point) => (
                  <tr key={point.at}>
                    <th scope="row" className="font-normal whitespace-nowrap">
                      {rowTime(point.at, range)}
                    </th>
                    {MEASURES.map((measure) => {
                      const { keys } = MEASURE_INFO[measure];
                      const level = worst(keys.map((key) => classify(key, point[key]?.avg)));
                      const flagged = level === "concerning" || level === "critical";
                      return (
                        <Td key={measure} align="end" className="whitespace-nowrap">
                          {flagged && (
                            <>
                              <StatusIcon
                                status={level}
                                size="sm"
                                className="me-1.5 align-middle"
                              />
                              <span className="sr-only">{level}: </span>
                            </>
                          )}
                          {keys.map((key) => formatVital(key, point[key]?.avg)).join("/")}
                        </Td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            {rows.length === 0 && (
              <p className="px-inset py-10 text-center text-sm text-ink-2">
                No readings in this period
              </p>
            )}
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
      <p className="border-t-2 border-edge px-inset py-2 text-xs text-ink-2">
        Each row is the average over {period(RANGES[range].bucketSeconds)}.
      </p>
    </>
  );
});
