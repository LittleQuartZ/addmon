import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownWideNarrow, FileUp, Filter, Search } from "lucide-react";
import * as React from "react";

import { ModeToggle } from "@/components/mode-toggle";
import { AlertList } from "@/components/monitor/alert-list";
import { IncidentManager } from "@/components/monitor/incident-manager";
import { KpiDashboard } from "@/components/monitor/kpi-dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { calculateKpis, processAlerts } from "@/lib/api/client";
import type { Incident, KpiMetrics, ProcessedAlert } from "@/lib/types/alerts";

type StatusFilter = "all" | "resolved" | "unresolved";
type SortBy = "alertTime" | "duration";

export const Route = createFileRoute("/")({
  component: MonitorPage,
});

function MonitorPage() {
  const [alerts, setAlerts] = React.useState<ProcessedAlert[]>([]);
  const [incidents, setIncidents] = React.useState<Incident[]>([]);
  const [kpis, setKpis] = React.useState<KpiMetrics | null>(null);
  const [selectedAlert, setSelectedAlert] =
    React.useState<ProcessedAlert | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortBy>("alertTime");

  const filteredAlerts = React.useMemo(() => {
    const filtered = alerts.filter((alert) => {
      if (statusFilter === "resolved" && !alert.isResolved) return false;
      if (statusFilter === "unresolved" && alert.isResolved) return false;

      if (!searchQuery.trim()) return true;

      const query = searchQuery.toLowerCase();
      if (alert.alertName?.toLowerCase().includes(query)) return true;

      for (const value of Object.values(alert.labels)) {
        if (value.toLowerCase().includes(query)) return true;
      }

      return false;
    });

    return filtered.sort((a, b) => {
      if (sortBy === "duration") {
        return b.durationMs - a.durationMs;
      }
      return b.alertTime - a.alertTime;
    });
  }, [alerts, searchQuery, statusFilter, sortBy]);

  const selectAllState = React.useMemo(() => {
    if (filteredAlerts.length === 0) return "none" as const;
    const invalidCount = filteredAlerts.filter((a) => a.isInvalid).length;
    if (invalidCount === 0) return "none" as const;
    if (invalidCount === filteredAlerts.length) return "all" as const;
    return "some" as const;
  }, [filteredAlerts]);

  const recalculateKpis = React.useCallback(
    async (currentAlerts: ProcessedAlert[], currentIncidents: Incident[]) => {
      try {
        const newKpis = await calculateKpis(currentAlerts, currentIncidents);
        setKpis(newKpis);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [],
  );

  const isTauri = "__TAURI_INTERNALS__" in window;
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleLoadFile = async () => {
    if (isTauri) {
      try {
        setIsLoading(true);
        setError(null);

        const { open } = await import("@tauri-apps/plugin-dialog");
        const { readTextFile } = await import("@tauri-apps/plugin-fs");

        const filePath = await open({
          multiple: false,
          filters: [{ name: "JSON", extensions: ["json"] }],
        });

        if (!filePath) {
          setIsLoading(false);
          return;
        }

        const content = await readTextFile(filePath);
        const newAlerts = await processAlerts(content);

        setAlerts(newAlerts);
        setSelectedAlert(null);
        await recalculateKpis(newAlerts, incidents);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsLoading(false);
      }
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsLoading(true);
      setError(null);

      const content = await file.text();
      const newAlerts = await processAlerts(content);

      setAlerts(newAlerts);
      setSelectedAlert(null);
      await recalculateKpis(newAlerts, incidents);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
      e.target.value = "";
    }
  };

  const handleToggleInvalid = (alertId: number, isInvalid: boolean) => {
    setAlerts((prev) => {
      const updated = prev.map((a) =>
        a.id === alertId ? { ...a, isInvalid } : a,
      );
      recalculateKpis(updated, incidents);
      return updated;
    });

    if (selectedAlert?.id === alertId) {
      setSelectedAlert((prev) => (prev ? { ...prev, isInvalid } : null));
    }
  };

  const handleToggleAllInvalid = (isInvalid: boolean) => {
    const filteredIds = new Set(filteredAlerts.map((a) => a.id));
    setAlerts((prev) => {
      const updated = prev.map((a) =>
        filteredIds.has(a.id) ? { ...a, isInvalid } : a,
      );
      recalculateKpis(updated, incidents);
      return updated;
    });

    if (selectedAlert && filteredIds.has(selectedAlert.id)) {
      setSelectedAlert((prev) => (prev ? { ...prev, isInvalid } : null));
    }
  };

  const handleSelectAlert = (alert: ProcessedAlert) => {
    setSelectedAlert(alert);
  };

  const handleAddIncident = (incident: Omit<Incident, "attachedAlertIds">) => {
    const newIncident: Incident = {
      ...incident,
      attachedAlertIds: [],
    };
    const newIncidents = [...incidents, newIncident];
    setIncidents(newIncidents);
    recalculateKpis(alerts, newIncidents);
  };

  const handleAttachAlert = (alertId: number, incidentId: string) => {
    const updatedAlerts = alerts.map((a) =>
      a.id === alertId ? { ...a, attachedIncidentId: incidentId } : a,
    );
    const updatedIncidents = incidents.map((i) =>
      i.id === incidentId && !i.attachedAlertIds.includes(alertId)
        ? { ...i, attachedAlertIds: [...i.attachedAlertIds, alertId] }
        : i,
    );

    setAlerts(updatedAlerts);
    setIncidents(updatedIncidents);
    recalculateKpis(updatedAlerts, updatedIncidents);

    if (selectedAlert?.id === alertId) {
      setSelectedAlert((prev) =>
        prev ? { ...prev, attachedIncidentId: incidentId } : null,
      );
    }
  };

  const handleDetachAlert = (alertId: number) => {
    const alert = alerts.find((a) => a.id === alertId);
    const incidentId = alert?.attachedIncidentId;

    const updatedAlerts = alerts.map((a) =>
      a.id === alertId ? { ...a, attachedIncidentId: null } : a,
    );
    const updatedIncidents = incidentId
      ? incidents.map((i) =>
        i.id === incidentId
          ? {
            ...i,
            attachedAlertIds: i.attachedAlertIds.filter(
              (aid) => aid !== alertId,
            ),
          }
          : i,
      )
      : incidents;

    setAlerts(updatedAlerts);
    setIncidents(updatedIncidents);
    recalculateKpis(updatedAlerts, updatedIncidents);

    if (selectedAlert?.id === alertId) {
      setSelectedAlert((prev) =>
        prev ? { ...prev, attachedIncidentId: null } : null,
      );
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <header className="flex shrink-0 items-center border-b px-4 py-3">
        <h1 className="text-sm font-semibold mr-auto">Alert Monitor</h1>
        <ModeToggle />
        <Button className="ml-2" onClick={handleLoadFile} disabled={isLoading}>
          <FileUp className="mr-2 size-4" />
          {isLoading ? "Loading..." : "Load Alerts JSON"}
        </Button>
      </header>

      {error && (
        <div className="shrink-0 border-b border-destructive/50 bg-destructive/10 px-4 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      <div className="shrink-0 border-b p-4">
        <KpiDashboard kpis={kpis} isLoading={isLoading} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[1fr_360px]">
        <div className="flex min-h-0 flex-col border-r">
          <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
            <Checkbox
              checked={selectAllState === "all"}
              indeterminate={selectAllState === "some"}
              onCheckedChange={(checked) =>
                handleToggleAllInvalid(checked === true)
              }
              disabled={filteredAlerts.length === 0}
              aria-label="Mark all filtered as invalid"
            />
            <span className="text-xs font-medium text-muted-foreground">
              {filteredAlerts.length}
              {(searchQuery || statusFilter !== "all") && ` / ${alerts.length}`}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="sm" className="h-7 gap-1 px-2">
                    <Filter className="size-3" />
                    <span className="text-xs">
                      {statusFilter === "all"
                        ? "All"
                        : statusFilter === "resolved"
                          ? "Resolved"
                          : "Unresolved"}
                    </span>
                  </Button>
                }
              />
              <DropdownMenuContent align="start">
                <DropdownMenuRadioGroup
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as StatusFilter)}
                >
                  <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="resolved">
                    Resolved
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="unresolved">
                    Unresolved
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="sm" className="h-7 gap-1 px-2">
                    <ArrowDownWideNarrow className="size-3" />
                    <span className="text-xs">
                      {sortBy === "alertTime" ? "Newest" : "Longest"}
                    </span>
                  </Button>
                }
              />
              <DropdownMenuContent align="start">
                <DropdownMenuRadioGroup
                  value={sortBy}
                  onValueChange={(v) => setSortBy(v as SortBy)}
                >
                  <DropdownMenuRadioItem value="alertTime">
                    Newest First
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="duration">
                    Longest Duration
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="relative ml-auto flex-1 max-w-xs">
              <Search className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search alerts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-7 pl-7 text-xs"
              />
            </div>
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <Card className="max-w-sm">
                <CardHeader>
                  <CardTitle>No Alerts Loaded</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Click "Load Alerts JSON" to import alert data from a Grafana
                  Alerts API export.
                </CardContent>
              </Card>
            </div>
          ) : (
            <AlertList
              alerts={filteredAlerts}
              incidents={incidents}
              onToggleInvalid={handleToggleInvalid}
              onSelectAlert={handleSelectAlert}
              selectedAlertId={selectedAlert?.id}
              className="flex-1"
            />
          )}
        </div>

        <div className="min-h-0 overflow-hidden">
          <IncidentManager
            incidents={incidents}
            selectedAlert={selectedAlert}
            onAddIncident={handleAddIncident}
            onAttachAlert={handleAttachAlert}
            onDetachAlert={handleDetachAlert}
          />
        </div>
      </div>
    </div>
  );
}
