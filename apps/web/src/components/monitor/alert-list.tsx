import * as React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import type { Incident, ProcessedAlert } from "@/lib/types/alerts";
import { AlertListItem } from "./alert-list-item";

interface AlertListProps {
  alerts: ProcessedAlert[];
  incidents: Incident[];
  onToggleInvalid: (alertId: number, isInvalid: boolean) => void;
  onSelectAlert: (alert: ProcessedAlert) => void;
  selectedAlertId?: number;
  className?: string;
}

export function AlertList({
  alerts,
  incidents,
  onToggleInvalid,
  onSelectAlert,
  selectedAlertId,
  className,
}: AlertListProps) {
  const parentRef = React.useRef<HTMLDivElement>(null);

  const incidentMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const incident of incidents) {
      map.set(incident.id, incident.title);
    }
    return map;
  }, [incidents]);

  const getItemKey = React.useCallback(
    (index: number) => alerts[index]?.id ?? index,
    [alerts],
  );

  const virtualizer = useVirtualizer({
    count: alerts.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 80,
    overscan: 5,
    getItemKey,
  });

  return (
    <div
      ref={parentRef}
      className={cn("h-full w-full overflow-y-auto contain-strict", className)}
    >
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualizer.getVirtualItems().map((virtualItem) => {
          const alert = alerts[virtualItem.index];
          if (!alert) return null;

          return (
            <AlertListItem
              key={virtualItem.key}
              alert={alert}
              incidentName={
                alert.attachedIncidentId
                  ? incidentMap.get(alert.attachedIncidentId)
                  : undefined
              }
              isSelected={selectedAlertId === alert.id}
              onToggleInvalid={onToggleInvalid}
              onSelect={onSelectAlert}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: `${virtualItem.size}px`,
                transform: `translateY(${virtualItem.start}px)`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
