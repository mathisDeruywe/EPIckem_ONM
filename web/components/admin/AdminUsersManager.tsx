"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import type { User, UserRole } from "@/types/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, RefreshCw, Users } from "lucide-react";

export function AdminUsersManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<User[] | { users: User[] }>("/users");
      setUsers(Array.isArray(data) ? data : (data.users ?? []));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de charger les utilisateurs.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialUsers() {
      try {
        const data = await apiFetch<User[] | { users: User[] }>("/users");
        if (!cancelled) {
          setUsers(Array.isArray(data) ? data : (data.users ?? []));
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Impossible de charger les utilisateurs.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setUpdatingId(userId);
    setError(null);
    try {
      await apiFetch(`/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role } : u)),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de modifier le rôle.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" aria-hidden="true" />
          Utilisateurs ({users.length})
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={loadUsers}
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
          Chargement des utilisateurs...
        </p>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id} className="border-border/50 bg-card/50">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {u.username}
                    </span>
                    <Badge variant="outline" className="font-mono text-xs">
                      {u.role}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>

                <div className="w-full sm:w-44">
                  <Select
                    value={u.role}
                    disabled={updatingId === u.id}
                    onValueChange={(value) => {
                      if (value && value !== u.role) {
                        handleRoleChange(u.id, value as UserRole);
                      }
                    }}
                  >
                    <SelectTrigger aria-label={`Rôle de ${u.username}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SPECTATOR">SPECTATOR</SelectItem>
                      <SelectItem value="PLAYER">PLAYER</SelectItem>
                      <SelectItem value="ADMIN">ADMIN</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
