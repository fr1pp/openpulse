import { Skeleton } from "@/components/ui/skeleton";
import type { SeverityFilter } from "@/lib/patient-severity";
import { cn } from "@/lib/utils";

export interface SectionCardsStats {
  total: number;
  critical: number;
  concerning: number;
  normal: number;
}

interface SectionCardsProps {
  stats: SectionCardsStats;
  isLoading: boolean;
  activeFilter: SeverityFilter | undefined;
  onFilterChange: (filter: SeverityFilter | undefined) => void;
}

export function SectionCards({
  stats,
  isLoading,
  activeFilter,
  onFilterChange,
}: SectionCardsProps) {
  if (isLoading) {
    return (
      <div className="flex flex-wrap items-center gap-5">
        {[48, 28, 40, 32].map((w, i) => (
          <Skeleton
            key={i}
            className={`h-7 w-${w === 48 ? "12" : w === 28 ? "8" : w === 40 ? "10" : "8"} rounded`}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Patient status summary"
    >
      {/* Total — inert */}
      <div className="flex items-baseline gap-1.5 px-2 py-1">
        <span className="font-mono text-2xl leading-none font-bold text-foreground tabular-nums">
          {stats.total}
        </span>
        <span className="text-xs text-muted-foreground">patients</span>
      </div>

      <Divider />

      {/* Critical — clickable filter toggle */}
      <button
        type="button"
        onClick={() => onFilterChange(activeFilter === "critical" ? undefined : "critical")}
        disabled={stats.critical === 0 && activeFilter !== "critical"}
        className={cn(
          "flex items-baseline gap-1.5 rounded-lg px-2 py-1",
          "transition-all duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          stats.critical > 0 || activeFilter === "critical"
            ? "cursor-pointer hover:bg-red-500/8"
            : "cursor-default opacity-60",
          activeFilter === "critical" ? "bg-red-500/10 ring-1 ring-red-500/25" : ""
        )}
        aria-pressed={activeFilter === "critical"}
        aria-label={`${stats.critical} critical patients — click to filter`}
      >
        <span
          className={cn(
            "font-mono text-2xl leading-none font-bold tabular-nums",
            stats.critical > 0 ? "text-red-600/90 dark:text-red-400/90" : "text-foreground"
          )}
        >
          {stats.critical}
        </span>
        <span className="text-xs text-muted-foreground">critical</span>
      </button>

      <Divider />

      {/* Concerning — clickable filter toggle */}
      <button
        type="button"
        onClick={() => onFilterChange(activeFilter === "concerning" ? undefined : "concerning")}
        disabled={stats.concerning === 0 && activeFilter !== "concerning"}
        className={cn(
          "flex items-baseline gap-1.5 rounded-lg px-2 py-1",
          "transition-all duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          stats.concerning > 0 || activeFilter === "concerning"
            ? "cursor-pointer hover:bg-amber-500/8"
            : "cursor-default opacity-60",
          activeFilter === "concerning" ? "bg-amber-500/10 ring-1 ring-amber-500/25" : ""
        )}
        aria-pressed={activeFilter === "concerning"}
        aria-label={`${stats.concerning} concerning patients — click to filter`}
      >
        <span
          className={cn(
            "font-mono text-2xl leading-none font-bold tabular-nums",
            stats.concerning > 0 ? "text-amber-600/90 dark:text-amber-400/90" : "text-foreground"
          )}
        >
          {stats.concerning}
        </span>
        <span className="text-xs text-muted-foreground">concerning</span>
      </button>

      <Divider />

      {/* Stable — inert, shows the reassuring "all clear" count */}
      <div className="flex items-baseline gap-1.5 px-2 py-1">
        <span className="font-mono text-2xl leading-none font-bold text-foreground tabular-nums">
          {stats.normal}
        </span>
        <span className="text-xs text-muted-foreground">stable</span>
      </div>
    </div>
  );
}

function Divider() {
  return <div className="mx-1 hidden h-4 w-px shrink-0 bg-border/60 sm:block" aria-hidden="true" />;
}
