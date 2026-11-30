"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "lucide-react";

interface BracketMatch {
  id: string;
  player1: string;
  player2: string;
  score1: number | null;
  score2: number | null;
  status: "Terminé" | "En cours" | "À venir";
}

interface BracketRound {
  name: string;
  matches: BracketMatch[];
}

const MOCK_BRACKET: BracketRound[] = [
  {
    name: "Quarts de finale",
    matches: [
      {
        id: "qf1",
        player1: "Tarik",
        player2: "Oryon",
        score1: 3,
        score2: 0,
        status: "Terminé",
      },
      {
        id: "qf2",
        player1: "Kameto",
        player2: "NaetorU",
        score1: 3,
        score2: 1,
        status: "Terminé",
      },
      {
        id: "qf3",
        player1: "Gotaga",
        player2: "Raflow",
        score1: 3,
        score2: 2,
        status: "Terminé",
      },
      {
        id: "qf4",
        player1: "MisterMV",
        player2: "Glutonny",
        score1: 3,
        score2: 2,
        status: "Terminé",
      },
    ],
  },
  {
    name: "Demi-finales",
    matches: [
      {
        id: "sf1",
        player1: "Tarik",
        player2: "Kameto",
        score1: 3,
        score2: 1,
        status: "Terminé",
      },
      {
        id: "sf2",
        player1: "Gotaga",
        player2: "MisterMV",
        score1: 2,
        score2: 2,
        status: "En cours",
      },
    ],
  },
  {
    name: "Finale",
    matches: [
      {
        id: "f1",
        player1: "Tarik",
        player2: "TBD",
        score1: null,
        score2: null,
        status: "À venir",
      },
    ],
  },
];

export function BracketTab() {
  const [hoveredPlayer, setHoveredPlayer] = useState<string | null>(null);

  const isHighlighted = (player: string) =>
    hoveredPlayer !== null && player !== "TBD" && hoveredPlayer === player;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="w-6 h-6 text-primary" aria-hidden="true" />
            Arbre du tournoi (Top 8)
          </h2>
          <p className="text-muted-foreground">
            Survolez un joueur pour suivre son parcours dans le bracket.
          </p>
        </div>
        <Badge variant="outline" className="w-fit font-mono text-xs">
          Winner Bracket
        </Badge>
      </div>

      {/* Conteneur scrollable horizontalement */}
      <div className="overflow-x-auto pb-4">
        <div className="inline-flex min-w-full gap-10 p-6 rounded-xl border border-border/50 bg-card/30">
          {MOCK_BRACKET.map((round, roundIndex) => (
            <div
              key={round.name}
              className="flex flex-col min-w-[240px] flex-1"
            >
              {/* Titre du tour */}
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground text-center mb-6 pb-2 border-b border-border/40">
                {round.name}
              </h3>

              {/* Liste des matchs centrés verticalement pour aligner l'arbre */}
              <div className="flex flex-col justify-around flex-1 gap-6">
                {round.matches.map((match) => {
                  const p1Won =
                    match.status === "Terminé" &&
                    match.score1 !== null &&
                    match.score2 !== null &&
                    match.score1 > match.score2;
                  const p2Won =
                    match.status === "Terminé" &&
                    match.score1 !== null &&
                    match.score2 !== null &&
                    match.score2 > match.score1;

                  return (
                    <div key={match.id} className="relative flex items-center">
                      {/* Carte de match */}
                      <div
                        className={`w-full rounded-lg border bg-card/80 overflow-hidden shadow-sm transition-colors ${
                          match.status === "En cours"
                            ? "border-primary/70 shadow-primary/10"
                            : "border-border/60"
                        }`}
                      >
                        {/* En-tête miniature du match */}
                        <div className="flex items-center justify-between px-3 py-1 bg-muted/40 border-b border-border/40 text-[11px] font-mono text-muted-foreground">
                          <span>#{match.id.toUpperCase()}</span>
                          {match.status === "En cours" && (
                            <span className="text-primary font-semibold animate-pulse">
                              ● LIVE
                            </span>
                          )}
                        </div>

                        {/* Joueur 1 */}
                        <div
                          onMouseEnter={() =>
                            match.player1 !== "TBD" &&
                            setHoveredPlayer(match.player1)
                          }
                          onMouseLeave={() => setHoveredPlayer(null)}
                          className={`flex items-center justify-between px-3 py-2 text-sm border-b border-border/30 transition-colors cursor-default ${
                            isHighlighted(match.player1)
                              ? "bg-primary/20 text-primary font-bold"
                              : p1Won
                                ? "bg-primary/10 text-foreground font-semibold"
                                : "text-muted-foreground"
                          }`}
                        >
                          <span className="truncate">{match.player1}</span>
                          <span className="font-mono ml-2">
                            {match.score1 ?? "-"}
                          </span>
                        </div>

                        {/* Joueur 2 */}
                        <div
                          onMouseEnter={() =>
                            match.player2 !== "TBD" &&
                            setHoveredPlayer(match.player2)
                          }
                          onMouseLeave={() => setHoveredPlayer(null)}
                          className={`flex items-center justify-between px-3 py-2 text-sm transition-colors cursor-default ${
                            isHighlighted(match.player2)
                              ? "bg-primary/20 text-primary font-bold"
                              : p2Won
                                ? "bg-primary/10 text-foreground font-semibold"
                                : "text-muted-foreground"
                          }`}
                        >
                          <span className="truncate">{match.player2}</span>
                          <span className="font-mono ml-2">
                            {match.score2 ?? "-"}
                          </span>
                        </div>
                      </div>

                      {/* Connecteur horizontal vers le tour suivant */}
                      {roundIndex < MOCK_BRACKET.length - 1 && (
                        <div
                          className="w-10 h-px bg-border/60 shrink-0 -mr-10"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
