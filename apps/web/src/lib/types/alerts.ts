export interface ProcessedAlert {
  id: number;
  alertId: number;
  alertName?: string;
  newState: string;
  prevState: string;
  time: number;
  timeEnd: number;
  text: string;
  durationMs: number;
  isFiring: boolean;
  isInvalid: boolean;
  attachedIncidentId: string | null;
  values: Record<string, number>;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  startTime: number;
  endTime: number;
  attachedAlertIds: number[];
}

export interface KpiMetrics {
  errorCoverageRatio: number;
  totalIncidents: number;
  coveredIncidents: number;
  overallDowntimeMs: number;
  overallDowntimeFormatted: string;
  invalidAlertRatio: number;
  totalFiringAlerts: number;
  invalidAlerts: number;
}

export interface MonitorState {
  alerts: ProcessedAlert[];
  incidents: Incident[];
  kpis: KpiMetrics | null;
  isLoading: boolean;
  error: string | null;
}
