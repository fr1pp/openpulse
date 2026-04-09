import { SimulatedClock } from "../../simulator/clock";

describe("SimulatedClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("defaults to speed 1", () => {
    const clock = new SimulatedClock();
    expect(clock.getSpeed()).toBe(1);
  });

  it("getSpeed() returns the current speed multiplier", () => {
    const clock = new SimulatedClock(3);
    expect(clock.getSpeed()).toBe(3);
  });

  it("at speed 1, after 1000ms, simulated time is approximately wall time (within 5ms)", () => {
    const clock = new SimulatedClock(1);
    const before = Date.now();
    vi.advanceTimersByTime(1000);
    const simTime = clock.getSimulatedTime().getTime();
    const wallTime = Date.now();
    expect(Math.abs(simTime - wallTime)).toBeLessThanOrEqual(5);
    // also confirm it advanced roughly 1000ms from start
    expect(simTime - before).toBeGreaterThanOrEqual(995);
    expect(simTime - before).toBeLessThanOrEqual(1005);
  });

  it("at speed 2, after 1000ms wall time, simulated time advances ~2000ms", () => {
    const clock = new SimulatedClock(2);
    const startSim = clock.getSimulatedTime().getTime();
    vi.advanceTimersByTime(1000);
    const elapsed = clock.getSimulatedTime().getTime() - startSim;
    expect(Math.abs(elapsed - 2000)).toBeLessThanOrEqual(5);
  });

  it("setSpeed() preserves current simulated time (sim time before and immediately after setSpeed are within 5ms)", () => {
    const clock = new SimulatedClock(1);
    vi.advanceTimersByTime(500);
    const simBefore = clock.getSimulatedTime().getTime();
    clock.setSpeed(5);
    const simAfter = clock.getSimulatedTime().getTime();
    expect(Math.abs(simAfter - simBefore)).toBeLessThanOrEqual(5);
  });

  it("after reset(), simulated time is approximately current wall time (within 5ms)", () => {
    const clock = new SimulatedClock(1);
    vi.advanceTimersByTime(5000);
    clock.reset();
    const simTime = clock.getSimulatedTime().getTime();
    const wallTime = Date.now();
    expect(Math.abs(simTime - wallTime)).toBeLessThanOrEqual(5);
  });
});
