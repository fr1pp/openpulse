/**
 * Module-level cache for active patient IDs.
 *
 * Populated by the 30-second patient refresh interval in index.ts.
 * Used by socket handlers to avoid querying the DB on every connection.
 */
let cachedIds: number[] = [];

export function setCachedPatientIds(ids: number[]): void {
  cachedIds = ids;
}

export function getCachedPatientIds(): number[] {
  return cachedIds;
}
