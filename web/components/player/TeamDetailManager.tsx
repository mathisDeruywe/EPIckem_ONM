"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  Crown,
  Copy,
  Check,
  RefreshCw,
  UserMinus,
  Trophy,
  Shield,
  Calendar,
} from "lucide-react";

interface TeamMember {
  id: string;
  name: string;
  role: "Capitaine" | "Titulaire" | "Remplaçant";
  joinedAt: string;
}

interface TeamTournamentHistory {
  id: string;
  name: string;
  date: string;
  placement: string;
  status: "En cours" | "Terminé";
}

const INITIAL_MEMBERS: TeamMember[] = [
  { id: "m1", name: "Mathis", role: "Capitaine", joinedAt: "12 Oct 2026" },
  { id: "m2", name: "Mattéo", role: "Titulaire", joinedAt: "13 Oct 2026" },
  { id: "m3", name: "Neil", role: "Remplaçant", joinedAt: "14 Oct 2026" },
];

const MOCK_HISTORY: TeamTournamentHistory[] = [
  {
    id: "1",
    name: "Lille Smash Ultimate - Winter",
    date: "15 Décembre 2026",
    placement: "En lice",
    status: "En cours",
  },
  {
    id: "3",
    name: "Tournoi d'Échecs Epitech",
    date: "25 Octobre 2026",
    placement: "Top 4",
    status: "Terminé",
  },
];

export function TeamDetailManager({ teamId }: { teamId: string }) {
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [inviteCode, setInviteCode] = useState("EPI-VAL-4829");
  const [copied, setCopied] = useState(false);

  const team = {
    id: teamId,
    name: "Epitech Lille Esport",
    tag: "EPI",
    game: "Valorant",
  };

  const copyCode = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const regenerateCode = () => {
    const nextCode = `${team.tag}-${Math.floor(1000 + Math.random() * 9000)}`;
    setInviteCode(nextCode);
  };

  const promoteCaptain = (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) => ({
        ...m,
        role:
          m.id === memberId
            ? "Capitaine"
            : m.role === "Capitaine"
              ? "Titulaire"
              : m.role,
      })),
    );
  };

  const removeMember = (memberId: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="space-y-3">
          <Link
            href="/player"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <ChevronLeft className="w-4 h-4 mr-1" aria-hidden="true" />
            Retour à l&apos;espace joueur
          </Link>

          <div className="flex items-center gap-3">
            <Badge className="bg-primary/15 text-primary border-primary/30 font-mono text-sm px-2.5 py-1">
              [{team.tag}]
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
              {team.name}
            </h1>
          </div>
          <p className="text-muted-foreground text-lg">{team.game}</p>
        </div>

        {/* Bloc code d'invitation */}
        <Card className="border-border/50 bg-card/50 min-w-[260px]">
          <CardContent className="p-4 space-y-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Code d&apos;invitation
            </span>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-1.5 rounded-md bg-muted font-mono text-sm font-semibold text-primary">
                {inviteCode}
              </code>
              <Button
                variant="outline"
                size="icon"
                onClick={copyCode}
                aria-label="Copier le code d'invitation"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={regenerateCode}
                aria-label="Régénérer le code d'invitation"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contenu principal : Roster + Historique */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gestion du Roster */}
        <Card className="lg:col-span-7 border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" aria-hidden="true" />
              Roster ({members.length})
            </CardTitle>
            <CardDescription>
              Gérez les rôles des membres ou transférez le rôle de capitaine.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-border/50 bg-background/50"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {member.name}
                    </span>
                    {member.role === "Capitaine" ? (
                      <Badge className="bg-primary/15 text-primary border-primary/30 gap-1 text-xs">
                        <Crown className="w-3 h-3" aria-hidden="true" />
                        Capitaine
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        {member.role}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Membre depuis le {member.joinedAt}
                  </p>
                </div>

                {member.role !== "Capitaine" && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => promoteCaptain(member.id)}
                      className="text-xs gap-1"
                    >
                      <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                      Nommer capitaine
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMember(member.id)}
                      aria-label={`Exclure ${member.name} de l'équipe`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <UserMinus className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Historique des tournois */}
        <Card className="lg:col-span-5 border-border/50 bg-card/50 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" aria-hidden="true" />
              Tournois de l&apos;équipe
            </CardTitle>
            <CardDescription>
              Compétitions en cours et résultats passés.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {MOCK_HISTORY.map((item) => (
              <Link
                key={item.id}
                href={`/tournaments/${item.id}`}
                className="block p-3 rounded-lg border border-border/50 bg-background/50 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-medium text-sm text-foreground">
                    {item.name}
                  </span>
                  <Badge
                    variant={item.status === "En cours" ? "default" : "outline"}
                    className={
                      item.status === "En cours"
                        ? "bg-primary text-primary-foreground text-xs"
                        : "text-xs"
                    }
                  >
                    {item.placement}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar
                    className="w-3 h-3 text-primary/70"
                    aria-hidden="true"
                  />
                  {item.date}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
