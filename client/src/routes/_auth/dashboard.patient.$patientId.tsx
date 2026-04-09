import type { VitalReadingPayload, HistoricalReading } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Activity, Wind, Thermometer } from "lucide-react";
import { useState, useCallback } from "react";
import { z } from "zod/v4";

import { patientsQueryOptions } from "@/api/queries/patients";
import { recentVitalsQueryOptions, vitalsKeys, fetchLatestVital } from "@/api/queries/vitals";
import {
  vitalChartConfig,
  vitalYDomains,
  hrThresholdLines,
  bpThresholdLines,
  spo2ThresholdLines,
  tempThresholdLines,
  hrBands,
  bpBands,
  spo2Bands,
  tempBands,
  compactRelativeTime,
} from "@/components/charts/chart-config";
import { VitalChart } from "@/components/charts/VitalChart";
import { EditPatientDialog } from "@/components/management/EditPatientDialog";
import { PatientIdentitySection } from "@/components/patient-detail/PatientIdentitySection";
import { PatientNavBar } from "@/components/patient-detail/PatientNavBar";
import { VitalChartPanel } from "@/components/patient-detail/VitalChartPanel";
import { Skeleton } from "@/components/ui/skeleton";
import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
} from "@/lib/thresholds";
import { formatVitalParts, formatBPParts } from "@/lib/vitals-format";

const patientDetailSearchSchema = z.object({
  filter: z.enum(["critical", "concerning"]).optional(),
  search: z.string().optional(),
});

export const Route = createFileRoute("/_auth/dashboard/patient/$patientId")({
  validateSearch: patientDetailSearchSchema,
  component: PatientDetailPage,
});

function PatientDetailPage() {
  const { patientId } = Route.useParams();
  const id = Number(patientId);

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false);

  // Patient list — select narrows to this patient so the component
  // doesn't re-render when other patients' data changes
  const { data: patient, isLoading: patientsLoading } = useQuery({
    ...patientsQueryOptions,
    select: (patients) => patients.find((p) => p.id === id),
  });
  // Recent vitals for real-time display in chart headers (30-min window)
  const { isLoading: vitalsLoading } = useQuery(recentVitalsQueryOptions(id));

  // Latest vital for header values (always active for live data)
  const { data: latest } = useQuery({
    queryKey: vitalsKeys.latest(id),
    queryFn: () => fetchLatestVital(id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const isInitialLoading = patientsLoading || vitalsLoading;

  // Patient not found — navigate to bad ID or patient was removed
  if (!patientsLoading && !patient) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
        <p className="text-sm font-medium text-muted-foreground">Patient not found</p>
        <Link
          to="/dashboard"
          className="text-xs text-muted-foreground/60 underline underline-offset-2 transition-colors hover:text-muted-foreground"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  const renderHR = useCallback(
    (
      activeData: VitalReadingPayload[] | HistoricalReading[],
      _range: string,
      isHistory: boolean
    ) => (
      <VitalChart
        data={activeData}
        dataKey="heartRate"
        config={{ heartRate: vitalChartConfig.heartRate }}
        thresholdLines={hrThresholdLines}
        bands={hrBands}
        yDomain={vitalYDomains.heartRate}
        evaluator={evaluateHeartRate}
        className="h-[240px] sm:h-[280px]"
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ),
    []
  );

  const renderBP = useCallback(
    (
      activeData: VitalReadingPayload[] | HistoricalReading[],
      _range: string,
      isHistory: boolean
    ) => (
      <VitalChart
        data={activeData}
        dataKey="bpSystolic"
        config={{ bpSystolic: vitalChartConfig.bpSystolic }}
        thresholdLines={bpThresholdLines}
        bands={bpBands}
        yDomain={vitalYDomains.bpSystolic}
        evaluator={evaluateBPSystolic}
        className="h-[240px] sm:h-[280px]"
        tooltipKeys={[{ key: "bpDiastolic", label: "Diastolic", unit: "mmHg" }]}
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ),
    []
  );

  const renderSpO2 = useCallback(
    (
      activeData: VitalReadingPayload[] | HistoricalReading[],
      _range: string,
      isHistory: boolean
    ) => (
      <VitalChart
        data={activeData}
        dataKey="spo2"
        config={{ spo2: vitalChartConfig.spo2 }}
        thresholdLines={spo2ThresholdLines}
        bands={spo2Bands}
        yDomain={vitalYDomains.spo2}
        evaluator={evaluateSpO2}
        className="h-[240px] sm:h-[280px]"
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ),
    []
  );

  const renderTemp = useCallback(
    (
      activeData: VitalReadingPayload[] | HistoricalReading[],
      _range: string,
      isHistory: boolean
    ) => (
      <VitalChart
        data={activeData}
        dataKey="temperature"
        config={{ temperature: vitalChartConfig.temperature }}
        thresholdLines={tempThresholdLines}
        bands={tempBands}
        yDomain={vitalYDomains.temperature}
        evaluator={evaluateTemperature}
        className="h-[240px] sm:h-[280px]"
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ),
    []
  );

  return (
    <div className="flex flex-col gap-10">
      {/* Patient context: nav + unified identity section */}
      <div className="flex flex-col gap-4">
        <PatientNavBar currentId={id} />
        <PatientIdentitySection patient={patient} patientId={id} onEdit={() => setEditOpen(true)} />
      </div>

      {/* Charts section: heading row anchors the legend to its charts */}
      <div className="flex flex-col gap-4">
        {/* Charts */}
        {isInitialLoading ? (
          <div
            className="grid grid-cols-1 gap-5 md:grid-cols-2"
            aria-label="Vital sign charts loading"
            aria-busy="true"
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[300px] rounded-2xl sm:h-[380px]" />
            ))}
          </div>
        ) : (
          <div
            className="grid grid-cols-1 gap-5 md:grid-cols-2"
            role="region"
            aria-label="Vital sign charts"
          >
            {/* Heart Rate */}
            <VitalChartPanel
              icon={Heart}
              label="HR"
              currentValue={formatVitalParts("heartRate", latest?.heartRate ?? null).num}
              unit={formatVitalParts("heartRate", latest?.heartRate ?? null).unit}
              threshold={evaluateHeartRate(latest?.heartRate ?? null)}
              patientId={id}
              storageKey="openpulse-time-range-heartRate"
              lastUpdated={latest?.recordedAt}
              renderChart={renderHR}
            />

            {/* Blood Pressure */}
            <VitalChartPanel
              icon={Activity}
              label="BP"
              currentValue={
                formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null).num
              }
              unit={formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null).unit}
              threshold={evaluateBPSystolic(latest?.bpSystolic ?? null)}
              patientId={id}
              storageKey="openpulse-time-range-bp"
              lastUpdated={latest?.recordedAt}
              renderChart={renderBP}
            />

            {/* SpO2 */}
            <VitalChartPanel
              icon={Wind}
              label="SpO2"
              currentValue={formatVitalParts("spo2", latest?.spo2 ?? null).num}
              unit={formatVitalParts("spo2", latest?.spo2 ?? null).unit}
              threshold={evaluateSpO2(latest?.spo2 ?? null)}
              patientId={id}
              storageKey="openpulse-time-range-spo2"
              lastUpdated={latest?.recordedAt}
              renderChart={renderSpO2}
            />

            {/* Temperature */}
            <VitalChartPanel
              icon={Thermometer}
              label="Temp"
              currentValue={formatVitalParts("temperature", latest?.temperature ?? null).num}
              unit={formatVitalParts("temperature", latest?.temperature ?? null).unit}
              threshold={evaluateTemperature(latest?.temperature ?? null)}
              patientId={id}
              storageKey="openpulse-time-range-temperature"
              lastUpdated={latest?.recordedAt}
              renderChart={renderTemp}
            />
          </div>
        )}
      </div>

      {/* Edit patient dialog */}
      <EditPatientDialog open={editOpen} onOpenChange={setEditOpen} patient={patient ?? null} />
    </div>
  );
}
