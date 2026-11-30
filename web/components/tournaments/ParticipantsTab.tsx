"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Users, CheckCircle2, Clock, XCircle } from "lucide-react";

interface Participant {
  id: string;
  seed: number;
  tag: string;
  team?: string;
  status: "En lice" | "Check-in" | "Éliminé";
  wins: number;
  losses: number;
}

const MOCK_PARTICIPANTS: Participant[] = [
  {
    id: "p1",
    seed: 1,
    tag: "Tarik",
    team: "KC",
    status: "En lice",
    wins: 4,
    losses: 0,
  },
  {
    id: "p2",
    seed: 2,
    tag: "Kameto",
    team: "KC",
    status: "En lice",
    wins: 3,
    losses: 1,
  },
  {
    id: "p3",
    seed: 3,
    tag: "Gotaga",
    team: "M8",
    status: "En lice",
    wins: 3,
    losses: 1,
  },
  {
    id: "p4",
    seed: 4,
    tag: "MisterMV",
    team: "SOL",
    status: "En lice",
    wins: 2,
    losses: 1,
  },
  {
    id: "p5",
    seed: 5,
    tag: "Glutonny",
    team: "SOL",
    status: "Check-in",
    wins: 1,
    losses: 1,
  },
  {
    id: "p6",
    seed: 6,
    tag: "Raflow",
    team: "BMS",
    status: "Éliminé",
    wins: 1,
    losses: 2,
  },
  {
    id: "p7",
    seed: 7,
    tag: "NaetorU",
    team: "GW",
    status: "Éliminé",
    wins: 0,
    losses: 2,
  },
  { id: "p8", seed: 8, tag: "Oryon", status: "Éliminé", wins: 0, losses: 2 },
];

export function ParticipantsTab() {
  const [search, setSearch] = useState("");

  const filteredParticipants = MOCK_PARTICIPANTS.filter((p) => {
    const query = search.toLowerCase();
    return (
      p.tag.toLowerCase().includes(query) ||
      (p.team && p.team.toLowerCase().includes(query))
    );
  });

  const getStatusBadge = (status: Participant["status"]) => {
    switch (status) {
      case "En lice":
        return (
          <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20 gap-1">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            En lice
          </Badge>
        );
      case "Check-in":
        return (
          <Badge variant="secondary" className="gap-1">
            <Clock className="w-3 h-3" aria-hidden="true" />
            Check-in
          </Badge>
        );
      case "Éliminé":
        return (
          <Badge variant="outline" className="text-muted-foreground gap-1">
            <XCircle className="w-3 h-3" aria-hidden="true" />
            Éliminé
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête et recherche */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" aria-hidden="true" />
            Participants ({filteredParticipants.length})
          </h2>
          <p className="text-muted-foreground">
            Liste des joueurs inscrits, classés par seed initial.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Rechercher un joueur ou une équipe..."
            aria-label="Rechercher un joueur ou une équipe"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card/50 border-border/60"
          />
        </div>
      </div>

      {/* Grille des participants */}
      {filteredParticipants.length === 0 ? (
        <Card className="border-border/50 bg-card/30 p-8 text-center text-muted-foreground">
          Aucun participant ne correspond à &laquo; {search} &raquo;.
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredParticipants.map((participant) => (
            <Card
              key={participant.id}
              className={`border-border/50 bg-card/50 transition-colors ${
                participant.status === "Éliminé"
                  ? "opacity-70"
                  : "hover:border-primary/50"
              }`}
            >
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Seed */}
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-sm font-bold text-primary"
                    title={`Seed #${participant.seed}`}
                  >
                    #{participant.seed}
                  </div>

                  {/* Pseudo & Équipe */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      {participant.team && (
                        <span className="text-xs font-mono text-muted-foreground">
                          [{participant.team}]
                        </span>
                      )}
                      <span className="font-semibold text-foreground truncate">
                        {participant.tag}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      {participant.wins}V - {participant.losses}D
                    </p>
                  </div>
                </div>

                {/* Statut */}
                <div className="shrink-0">
                  {getStatusBadge(participant.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
