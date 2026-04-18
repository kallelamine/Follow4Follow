/** Must match client heartbeat interval (TaskPanel). */
export const ENGAGEMENT_HEARTBEAT_INTERVAL_SEC = 6;

export function requiredHeartbeats(minSessionSeconds: number): number {
  return Math.max(2, Math.ceil(minSessionSeconds / ENGAGEMENT_HEARTBEAT_INTERVAL_SEC));
}

export function requiredVisibleHeartbeats(totalRequired: number): number {
  return Math.max(1, Math.ceil(totalRequired * 0.2));
}
