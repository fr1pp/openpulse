import { Play, Pause, Clock } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";

import {
  usePauseSimulator,
  useResumeSimulator,
  useSetSimulatorSpeed,
} from "@/api/mutations/simulator";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useSimulatorStatus } from "@/hooks/use-simulator-status";

export function SimulatorToolbar() {
  const { data: status } = useSimulatorStatus();
  const pauseMutation = usePauseSimulator();
  const resumeMutation = useResumeSimulator();
  const speedMutation = useSetSimulatorSpeed();

  const isRunning = status?.running ?? false;
  const serverSpeed = status?.speed ?? 1;

  // Local speed state decoupled from server polling to prevent jitter during drag
  const [localSpeed, setLocalSpeed] = useState(serverSpeed);
  const interactingRef = useRef(false);

  useEffect(() => {
    if (!interactingRef.current) {
      setLocalSpeed(serverSpeed);
    }
  }, [serverSpeed]);

  function handlePlayPause() {
    if (isRunning) {
      pauseMutation.mutate();
    } else {
      resumeMutation.mutate();
    }
  }

  function handleSpeedDrag(value: number[]) {
    interactingRef.current = true;
    const speed = value[0];
    if (speed !== undefined) setLocalSpeed(speed);
  }

  function handleSpeedCommit(value: number[]) {
    interactingRef.current = false;
    const speed = value[0];
    if (speed !== undefined)
      speedMutation.mutate(speed, {
        onError: () => toast.error("Failed to update speed — please try again."),
      });
  }

  const simTime = status?.simulatedTime
    ? new Date(status.simulatedTime).toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
      {/* Play / Pause */}
      <Button
        variant={isRunning ? "default" : "outline"}
        size="icon"
        className="h-9 w-9 shrink-0 rounded-lg"
        onClick={handlePlayPause}
        disabled={pauseMutation.isPending || resumeMutation.isPending}
        aria-label={isRunning ? "Pause simulation" : "Resume simulation"}
      >
        {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>

      {/* Speed slider */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-medium tracking-wide text-muted-foreground/70 uppercase">
              Speed
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {localSpeed}×
            </span>
          </div>
          <Slider
            aria-label="Simulation speed"
            value={[localSpeed]}
            min={1}
            max={24}
            step={1}
            onValueChange={handleSpeedDrag}
            onValueCommit={handleSpeedCommit}
            disabled={speedMutation.isPending}
            className="flex-1"
          />
          <div className="flex justify-between">
            <span className="text-[10px] text-muted-foreground/70">1× real-time</span>
            <span className="text-[10px] text-muted-foreground/70">24× fast</span>
          </div>
        </div>
      </div>

      {/* Sim time */}
      <div className="flex shrink-0 flex-col items-end gap-0.5 border-l border-border/60 pl-4">
        <span className="text-[10px] tracking-wide text-muted-foreground/70 uppercase">
          sim time
        </span>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span className="font-mono text-xs tabular-nums">{simTime}</span>
        </div>
      </div>
    </div>
  );
}
