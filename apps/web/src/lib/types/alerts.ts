export interface ProcessedAlert {
  id: number;
  alertId: number;
  alertName?: string;
  alertTime: number;
  resolveTime: number | null;
  text: string;
  durationMs: number;
  isResolved: boolean;
  isInvalid: boolean;
  attachedIncidentId: string | null;
  values: Record<string, number>;
  labels: Record<string, string>;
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

export const KPI_THRESHOLDS = {
  alertCoverageRatio: 99,
  falsePositiveRate: 20,
  uptimeRatio: 99.9,
} as const;

export interface EffectivenessVerdict {
  isEffective: boolean;
  alertCoveragePassed: boolean;
  falsePositivePassed: boolean;
  uptimePassed: boolean;
}

export interface MonitorState {
  alerts: ProcessedAlert[];
  incidents: Incident[];
  kpis: KpiMetrics | null;
  isLoading: boolean;
  error: string | null;
}
