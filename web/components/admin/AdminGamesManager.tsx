"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import type { Game } from "@/types/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Gamepad2, Plus, Trash2, AlertCircle, RefreshCw } from "lucide-react";

export function AdminGamesManager({
  onGamesChange,
}: {
  onGamesChange?: (games: Game[]) => void;
}) {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newGameName, setNewGameName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [statInputs, setStatInputs] = useState<Record<string, string>>({});

  const loadGames = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Game[] | { games: Game[] }>("/games");
      const list = Array.isArray(data) ? data : (data.games ?? []);
      setGames(list);
      onGamesChange?.(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de charger les jeux.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialGames() {
      try {
        const data = await apiFetch<Game[] | { games: Game[] }>("/games");
        if (!cancelled) {
          const list = Array.isArray(data) ? data : (data.games ?? []);
          setGames(list);
          onGamesChange?.(list);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Impossible de charger les jeux.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialGames();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameName.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<Game>("/games", {
        method: "POST",
        body: JSON.stringify({ name: newGameName.trim() }),
      });
      setNewGameName("");
      await loadGames();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de la création du jeu.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGame = async (id: string) => {
    setError(null);
    try {
      await apiFetch<void>(`/games/${id}`, { method: "DELETE" });
      await loadGames();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de la suppression du jeu.",
      );
    }
  };

  const handleAddStat = async (gameId: string) => {
    const label = (statInputs[gameId] ?? "").trim();
    if (!label) return;

    // Génère une clé propre (ex: "Buts marqués" -> "buts_marques")
    const key = label
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

    setError(null);
    try {
      await apiFetch(`/games/${gameId}/stats`, {
        method: "POST",
        body: JSON.stringify({
          key: key || "stat",
          label,
          dataType: "NUMBER",
        }),
      });
      setStatInputs((prev) => ({ ...prev, [gameId]: "" }));
      await loadGames();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de l'ajout de la statistique.",
      );
    }
  };

  const handleDeleteStat = async (gameId: string, statId: string) => {
    setError(null);
    try {
      await apiFetch<void>(`/games/${gameId}/stats/${statId}`, {
        method: "DELETE",
      });
      await loadGames();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de la suppression.",
      );
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded-md bg-destructive/15 border border-destructive/40 text-sm text-destructive"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Formulaire d'ajout de jeu */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-primary" aria-hidden="true" />
            Ajouter un jeu
          </CardTitle>
          <CardDescription>
            Déclarez les jeux disponibles sur la plateforme et leurs
            statistiques de manche.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreateGame}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1 space-y-1">
              <Label htmlFor="new-game-name" className="sr-only">
                Nom du jeu
              </Label>
              <Input
                id="new-game-name"
                placeholder="Ex: Super Smash Bros Ultimate, Valorant, Échecs..."
                value={newGameName}
                onChange={(e) => setNewGameName(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={submitting} className="gap-1.5">
              <Plus className="w-4 h-4" aria-hidden="true" />
              {submitting ? "Ajout..." : "Ajouter"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Liste des jeux */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Jeux configurés ({games.length})</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={loadGames}
          className="gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Actualiser
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground animate-pulse">
          Chargement des jeux...
        </p>
      ) : games.length === 0 ? (
        <Card className="border-border/50 bg-card/30 p-8 text-center text-muted-foreground">
          Aucun jeu enregistré pour le moment.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {games.map((game) => (
            <Card key={game.id} className="border-border/50 bg-card/50">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-lg text-foreground">
                      {game.name}
                    </h3>
                    {game.slug && (
                      <p className="text-xs font-mono text-muted-foreground">
                        {game.slug}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteGame(game.id)}
                    aria-label={`Supprimer ${game.name}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>

                {/* Statistiques de manche */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Statistiques suivies
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(game.stats ?? []).length === 0 ? (
                      <span className="text-xs text-muted-foreground">
                        Aucune statistique
                      </span>
                    ) : (
                      (game.stats ?? []).map((stat) => (
                        <Badge
                          key={stat.id}
                          variant="secondary"
                          className="gap-1.5 pr-1 text-xs"
                        >
                          {String(stat.label ?? stat.name ?? stat.key)}
                          <button
                            type="button"
                            onClick={() => handleDeleteStat(game.id, stat.id)}
                            aria-label={`Supprimer la statistique ${String(stat.label ?? stat.name ?? stat.key)}`}
                            className="hover:text-destructive"
                          >
                            ×
                          </button>
                        </Badge>
                      ))
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Input
                      placeholder="Ex: Kills, Buts, Personnage..."
                      aria-label={`Ajouter une statistique pour ${game.name}`}
                      value={statInputs[game.id] ?? ""}
                      onChange={(e) =>
                        setStatInputs((prev) => ({
                          ...prev,
                          [game.id]: e.target.value,
                        }))
                      }
                      className="h-8 text-xs"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleAddStat(game.id)}
                      className="h-8 text-xs"
                    >
                      Ajouter
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
