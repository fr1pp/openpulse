import { getCachedPatientIds, setCachedPatientIds } from "../../socket/patient-cache";

describe("patient-cache", () => {
  beforeEach(() => {
    setCachedPatientIds([]);
  });

  it("getCachedPatientIds() returns an array", () => {
    const ids = getCachedPatientIds();
    expect(Array.isArray(ids)).toBe(true);
  });

  it("getCachedPatientIds() returns [] after reset", () => {
    expect(getCachedPatientIds()).toEqual([]);
  });

  it("after setCachedPatientIds([1, 2, 3]), getCachedPatientIds() returns [1, 2, 3]", () => {
    setCachedPatientIds([1, 2, 3]);
    expect(getCachedPatientIds()).toEqual([1, 2, 3]);
  });

  it("after setCachedPatientIds([]), getCachedPatientIds() returns []", () => {
    setCachedPatientIds([1, 2, 3]);
    setCachedPatientIds([]);
    expect(getCachedPatientIds()).toEqual([]);
  });

  it("overwriting with a new array replaces old values: set [1,2,3], then set [4,5], get [4,5]", () => {
    setCachedPatientIds([1, 2, 3]);
    setCachedPatientIds([4, 5]);
    expect(getCachedPatientIds()).toEqual([4, 5]);
  });
});
