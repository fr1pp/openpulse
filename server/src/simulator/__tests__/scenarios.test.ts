import { getAllScenarios, getScenario } from "../../simulator/scenarios";

describe("scenarios", () => {
  describe("getAllScenarios()", () => {
    it("returns an array of length 4", () => {
      const scenarios = getAllScenarios();
      expect(Array.isArray(scenarios)).toBe(true);
      expect(scenarios).toHaveLength(4);
    });

    it("every scenario has id, name, description, durationMs > 0, and parameterOverrides", () => {
      const scenarios = getAllScenarios();
      for (const scenario of scenarios) {
        expect(typeof scenario.id).toBe("string");
        expect(typeof scenario.name).toBe("string");
        expect(typeof scenario.description).toBe("string");
        expect(typeof scenario.durationMs).toBe("number");
        expect(scenario.durationMs).toBeGreaterThan(0);
        expect(typeof scenario.parameterOverrides).toBe("object");
        expect(scenario.parameterOverrides).not.toBeNull();
      }
    });

    it("all scenario durationMs values are positive numbers", () => {
      const scenarios = getAllScenarios();
      for (const scenario of scenarios) {
        expect(scenario.durationMs).toBeGreaterThan(0);
      }
    });
  });

  describe("getScenario()", () => {
    it('returns the bradycardia definition with id "bradycardia"', () => {
      const scenario = getScenario("bradycardia");
      expect(scenario).toBeDefined();
      expect(scenario!.id).toBe("bradycardia");
    });

    it('returns the feverSpike definition with id "feverSpike"', () => {
      const scenario = getScenario("feverSpike");
      expect(scenario).toBeDefined();
      expect(scenario!.id).toBe("feverSpike");
    });

    it('returns the desaturation definition with id "desaturation"', () => {
      const scenario = getScenario("desaturation");
      expect(scenario).toBeDefined();
      expect(scenario!.id).toBe("desaturation");
    });

    it('returns the hypertensiveCrisis definition with id "hypertensiveCrisis"', () => {
      const scenario = getScenario("hypertensiveCrisis");
      expect(scenario).toBeDefined();
      expect(scenario!.id).toBe("hypertensiveCrisis");
    });

    it("returns undefined for an unknown id", () => {
      // Cast to any to bypass ScenarioId type constraint for the test
      const scenario = getScenario("unknown" as any);
      expect(scenario).toBeUndefined();
    });
  });
});
