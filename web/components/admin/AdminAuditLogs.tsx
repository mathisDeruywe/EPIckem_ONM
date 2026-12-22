"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import type { AuditLog } from "@/types/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw, ShieldCheck } from "lucide-react";

export function AdminAuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<AuditLog[] | { logs: AuditLog[] }>(
        "/audit-logs?limit=50",
      );
      setLogs(Array.isArray(data) ? data : (data.logs ?? []));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de charger le journal d'audit.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialLogs() {
      try {
        const data = await apiFetch<AuditLog[] | { logs: AuditLog[] }>(
          "/audit-logs?limit=50",
        );
        if (!cancelled) {
          setLogs(Array.isArray(data) ? data : (data.logs ?? []));
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Impossible de charger le journal d'audit.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialLogs();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary" aria-hidden="true" />
          Journal d&apos;audit ({logs.length})
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={loadLogs}
          className="gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Actualiser
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded-md bg-destructive/15 border border-destructive/40 text-sm text-destructive"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <p className="text-muted-foreground animate-pulse">
          Chargement des logs...
        </p>
      ) : logs.length === 0 ? (
        <Card className="border-border/50 bg-card/30 p-8 text-center text-muted-foreground">
          Aucune action enregistrée dans le journal d&apos;audit.
        </Card>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id} className="border-border/50 bg-card/50">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-primary/15 text-primary border-primary/30 font-mono text-xs">
                      {log.action}
                    </Badge>
                    {log.targetType && (
                      <span className="text-xs text-muted-foreground font-mono">
                        {log.targetType}
                        {log.targetId ? ` #${log.targetId}` : ""}
                      </span>
                    )}
                  </div>
                  {log.actorId && (
                    <p className="text-xs text-muted-foreground">
                      Acteur : <span className="font-mono">{log.actorId}</span>
                    </p>
                  )}
                </div>
                <time className="text-xs text-muted-foreground font-mono shrink-0">
                  {new Date(log.createdAt).toLocaleString("fr-FR")}
                </time>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
