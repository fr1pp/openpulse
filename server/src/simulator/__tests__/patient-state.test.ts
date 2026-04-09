import { PatientState } from "../../simulator/patient-state";

// The actual PatientBaseline uses systolic/diastolic keys (not bpSystolic/bpDiastolic)
const baseline = {
  heartRate: { mean: 75, stdDev: 5 },
  systolic: { mean: 120, stdDev: 10 },
  diastolic: { mean: 80, stdDev: 7 },
  spo2: { mean: 98, stdDev: 1 },
  temperature: { mean: 37, stdDev: 0.3 },
};

const mockScenario = {
  id: "bradycardia" as const,
  name: "Bradycardia",
  description: "Slow heart rate",
  durationMs: 60000,
  parameterOverrides: {
    heartRate: { muShift: -20, thetaMultiplier: 0.5 },
  },
};

describe("PatientState", () => {
  describe("constructor", () => {
    it("sets patientId", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      expect(state.patientId).toBe(1);
    });

    it("sets patientName", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      expect(state.patientName).toBe("Alice");
    });

    it("initialises currentValues.heartRate near baseline mean (within 3 stdDevs)", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      // Constructor adds gaussianRandom() * stdDev * 0.3 offset; with stdDev=5 and factor=0.3 this is ±~4.5 at 3σ
      expect(state.currentValues.heartRate).toBeGreaterThan(baseline.heartRate.mean - 5);
      expect(state.currentValues.heartRate).toBeLessThan(baseline.heartRate.mean + 5);
    });

    it("initialises currentValues.bpSystolic near baseline systolic mean", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      expect(state.currentValues.bpSystolic).toBeGreaterThan(baseline.systolic.mean - 10);
      expect(state.currentValues.bpSystolic).toBeLessThan(baseline.systolic.mean + 10);
    });

    it("uses exact initialValues when provided, setting heartRate to baseline mean exactly", () => {
      const initialValues = {
        heartRate: 75,
        bpSystolic: 120,
        bpDiastolic: 80,
        spo2: 98,
        temperature: 37,
      };
      const state = new PatientState(1, "Alice", baseline as any, initialValues);
      expect(state.currentValues.heartRate).toBe(75);
      expect(state.currentValues.bpSystolic).toBe(120);
    });
  });

  describe("applyScenario()", () => {
    it("sets activeScenario on the state", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.applyScenario(mockScenario as any, Date.now() + 60000);
      expect(state.activeScenario).not.toBeNull();
    });

    it("stores the scenario id on activeScenario", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.applyScenario(mockScenario as any, Date.now() + 60000);
      expect(state.activeScenario!.id).toBe("bradycardia");
    });
  });

  describe("getEffectiveParams()", () => {
    it("returns merged params when scenario is active with an override for the vital", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.applyScenario(mockScenario as any, Date.now() + 60000);
      const baseParams = { mu: 75, theta: 0.3, sigma: 5, dt: 1 };
      const result = state.getEffectiveParams("heartRate", baseParams);
      // muShift: -20 → mu = 75 - 20 = 55; thetaMultiplier: 0.5 → theta = 0.3 * 0.5 = 0.15
      expect(result.mu).toBe(55);
      expect(result.theta).toBeCloseTo(0.15);
      expect(result.sigma).toBe(5); // no sigmaMultiplier
      expect(result.dt).toBe(1);
    });

    it("returns base params unchanged for a vital not overridden by the scenario", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.applyScenario(mockScenario as any, Date.now() + 60000);
      const baseParams = { mu: 98, theta: 0.5, sigma: 1, dt: 1 };
      const result = state.getEffectiveParams("spo2", baseParams);
      expect(result).toEqual(baseParams);
    });
  });

  describe("clearScenario()", () => {
    it("sets activeScenario to null", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.applyScenario(mockScenario as any, Date.now() + 60000);
      state.clearScenario();
      expect(state.activeScenario).toBeNull();
    });
  });

  describe("resetToBaseline()", () => {
    it("restores currentValues.heartRate to baseline mean", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.currentValues.heartRate = 999; // tamper
      state.resetToBaseline();
      expect(state.currentValues.heartRate).toBe(baseline.heartRate.mean);
    });

    it("sets isAnomaly to false", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.isAnomaly = true;
      state.resetToBaseline();
      expect(state.isAnomaly).toBe(false);
    });

    it("clears activeScenario (sets to null)", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      state.applyScenario(mockScenario as any, Date.now() + 60000);
      state.resetToBaseline();
      expect(state.activeScenario).toBeNull();
    });
  });

  describe("toSimState()", () => {
    it("returns an object with patientId, patientName, currentValues, isAnomaly", () => {
      const state = new PatientState(1, "Alice", baseline as any);
      const simState = state.toSimState(Date.now());
      expect(simState).toHaveProperty("patientId", 1);
      expect(simState).toHaveProperty("patientName", "Alice");
      expect(simState).toHaveProperty("currentValues");
      expect(simState).toHaveProperty("isAnomaly");
    });
  });
});
