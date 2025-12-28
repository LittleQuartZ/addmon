import * as React from "react";
import { format } from "date-fns";
import { Plus, Link, Link2Off } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Incident, ProcessedAlert } from "@/lib/types/alerts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface IncidentManagerProps {
  incidents: Incident[];
  selectedAlert: ProcessedAlert | null;
  onAddIncident: (incident: Omit<Incident, "attachedAlertIds">) => void;
  onAttachAlert: (alertId: number, incidentId: string) => void;
  onDetachAlert: (alertId: number) => void;
}

export function IncidentManager({
  incidents,
  selectedAlert,
  onAddIncident,
  onAttachAlert,
  onDetachAlert,
}: IncidentManagerProps) {
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [startTime, setStartTime] = React.useState("");
  const [endTime, setEndTime] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startTime || !endTime) return;

    const newIncident: Omit<Incident, "attachedAlertIds"> = {
      id: crypto.randomUUID(),
      title,
      description,
      startTime: new Date(startTime).getTime(),
      endTime: new Date(endTime).getTime(),
    };

    onAddIncident(newIncident);
    setTitle("");
    setDescription("");
    setStartTime("");
    setEndTime("");
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <Card className="shrink-0 rounded-none border-x-0 border-t-0 border-b">
        <CardHeader className="pb-3">
          <CardTitle>Create Incident</CardTitle>
          <CardDescription>
            Log a confirmed Redis incident to track downtime.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Redis Master OOM"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief details about the incident"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="startTime">Start Time</Label>
                <Input
                  id="startTime"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" className="w-full mt-2" size="sm">
              <Plus className="mr-2 size-4" />
              Create Incident
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex-1 overflow-auto px-1">
        <div className="space-y-4 pb-4">
          <h3 className="text-xs font-medium text-muted-foreground px-4 uppercase tracking-wider">
            Active Incidents ({incidents.length})
          </h3>

          {incidents.length === 0 ? (
            <div className="px-4 py-8 text-center text-muted-foreground text-xs border border-dashed mx-4">
              No incidents recorded
            </div>
          ) : (
            <div className="grid gap-3 px-1">
              {incidents.map((incident) => {
                const isCurrentAlertAttached =
                  selectedAlert?.attachedIncidentId === incident.id;

                return (
                  <Card
                    key={incident.id}
                    className={cn(
                      "relative transition-colors",
                      isCurrentAlertAttached &&
                        "border-primary/50 bg-primary/5",
                    )}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="grid gap-1">
                          <CardTitle className="leading-tight">
                            {incident.title}
                          </CardTitle>
                          <CardDescription className="font-mono text-[10px]">
                            ID: {incident.id.slice(0, 8)}
                          </CardDescription>
                        </div>
                        {selectedAlert && (
                          <Button
                            variant={
                              isCurrentAlertAttached
                                ? "destructive"
                                : "secondary"
                            }
                            size="xs"
                            onClick={() =>
                              isCurrentAlertAttached
                                ? onDetachAlert(selectedAlert.id)
                                : onAttachAlert(selectedAlert.id, incident.id)
                            }
                            className={cn(
                              "shrink-0",
                              isCurrentAlertAttached &&
                                "bg-destructive/10 text-destructive hover:bg-destructive/20",
                            )}
                          >
                            {isCurrentAlertAttached ? (
                              <>
                                <Link2Off className="mr-1 size-3" />
                                Detach Alert
                              </>
                            ) : (
                              <>
                                <Link className="mr-1 size-3" />
                                Attach Alert
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pb-2 grid gap-1.5">
                      <p className="text-xs text-muted-foreground">
                        {incident.description || "No description provided."}
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground font-mono mt-1 pt-2 border-t border-border/50">
                        <div>
                          <span className="opacity-50 block mb-0.5">START</span>
                          {format(incident.startTime, "yyyy-MM-dd HH:mm")}
                        </div>
                        <div>
                          <span className="opacity-50 block mb-0.5">END</span>
                          {format(incident.endTime, "yyyy-MM-dd HH:mm")}
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-0 pb-3 text-[10px] text-muted-foreground">
                      <div className="flex items-center gap-1.5 w-full">
                        <div
                          className={cn(
                            "size-1.5 rounded-full",
                            incident.attachedAlertIds.length > 0
                              ? "bg-primary"
                              : "bg-muted-foreground/30",
                          )}
                        />
                        {incident.attachedAlertIds.length} alerts attached
                      </div>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
