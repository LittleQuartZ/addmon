import type { Incident, KpiMetrics, ProcessedAlert } from "@/lib/types/alerts";

const isTauri = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function processAlerts(
  jsonContent: string,
): Promise<ProcessedAlert[]> {
  if (isTauri()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<ProcessedAlert[]>("process_alerts_json", { jsonContent });
  }

  const response = await fetch("/api/process-alerts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ json_content: jsonContent }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: response.statusText }));
    throw new Error(error.error ?? "Request failed");
  }

  return response.json();
}

export async function calculateKpis(
  alerts: ProcessedAlert[],
  incidents: Incident[],
): Promise<KpiMetrics> {
  if (isTauri()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<KpiMetrics>("calculate_kpis_command", { alerts, incidents });
  }

  const response = await fetch("/api/calculate-kpis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ alerts, incidents }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: response.statusText }));
    throw new Error(error.error ?? "Request failed");
  }

  return response.json();
}

export async function healthCheck(): Promise<string> {
  if (isTauri()) {
    return "ok";
  }

  const response = await fetch("/api/health");
  return response.text();
}
