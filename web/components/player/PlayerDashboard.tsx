"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiFetch } from "@/lib/api";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Trophy,
  Users,
  CheckCircle2,
  Clock,
  Calendar,
  ExternalLink,
  PlusCircle,
  Copy,
  Check,
  UserPlus,
  LogOut,
} from "lucide-react";

interface PlayerTournament {
  id: string;
  name: string;
  game: string;
  date: string;
  format: string;
  checkInStatus: "Requis" | "Validé" | "Fermé";
  nextMatch?: string;
}

interface PlayerTeam {
  id: string;
  name: string;
  tag: string;
  game: string;
  inviteCode: string;
  members: string[];
}

interface Game {
  id?: string;
  name: string;
}

const INITIAL_REGISTRATIONS: PlayerTournament[] = [
  {
    id: "1",
    name: "Lille Smash Ultimate - Winter",
    game: "Super Smash Bros Ultimate",
    date: "15 Décembre 2026",
    format: "Double Élimination",
    checkInStatus: "Requis",
    nextMatch: "Tour 1 — 18h30",
  },
  {
    id: "2",
    name: "Mario Kart 8 Deluxe - Grand Prix",
    game: "Mario Kart 8 Deluxe",
    date: "10 Décembre 2026",
    format: "FFA (Chacun pour soi)",
    checkInStatus: "Validé",
    nextMatch: "Course 2 — En cours",
  },
  {
    id: "3",
    name: "Tournoi d'Échecs Epitech",
    game: "Échecs",
    date: "25 Octobre 2026",
    format: "Ronde Suisse",
    checkInStatus: "Fermé",
  },
];

const INITIAL_TEAMS: PlayerTeam[] = [
  {
    id: "t1",
    name: "Epitech Lille Esport",
    tag: "EPI",
    game: "Valorant",
    inviteCode: "EPI-VAL-4829",
    members: ["Mathis (Capitaine)", "Neil", "Mattéo"],
  },
];

export function PlayerDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  const [registrations, setRegistrations] = useState<PlayerTournament[]>(
    INITIAL_REGISTRATIONS,
  );
  const [teams, setTeams] = useState<PlayerTeam[]>(INITIAL_TEAMS);
  const [games, setGames] = useState<Game[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Formulaire création d'équipe
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [teamGame, setTeamGame] = useState("");

  // Formulaire rejoindre une équipe
  const [joinCode, setJoinCode] = useState("");
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);

  // Redirection si non connecté
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  // Chargement des jeux depuis le backend (GET /api/v1/games)
  useEffect(() => {
    let mounted = true;
    async function loadGames() {
      try {
        const data = await apiFetch<Game[] | { games: Game[] }>("/games", {
          skipAuth: true,
        });
        if (!mounted) return;
        const list = Array.isArray(data) ? data : (data.games ?? []);
        setGames(list);
        if (list.length > 0) {
          setTeamGame((prev) => prev || list[0].name);
        }
      } catch {
        // Si l'API ne répond pas, on garde la liste vide sans casser l'UI
      }
    }
    loadGames();
    return () => {
      mounted = false;
    };
  }, []);

  if (authLoading || !user) {
    return (
      <div className="p-8 text-muted-foreground animate-pulse">
        Chargement de votre espace joueur...
      </div>
    );
  }

  const handleCheckIn = (tournamentId: string) => {
    setRegistrations((prev) =>
      prev.map((t) =>
        t.id === tournamentId ? { ...t, checkInStatus: "Validé" } : t,
      ),
    );
  };

  const handleUnregister = (tournamentId: string) => {
    setRegistrations((prev) => prev.filter((t) => t.id !== tournamentId));
  };

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !teamTag.trim() || !teamGame.trim()) return;

    const cleanTag = teamTag.trim().toUpperCase().slice(0, 5);
    const randomCode = `${cleanTag}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newTeam: PlayerTeam = {
      id: `t-${Date.now()}`,
      name: teamName.trim(),
      tag: cleanTag,
      game: teamGame.trim(),
      inviteCode: randomCode,
      members: [`${user.username} (Capitaine)`],
    };

    setTeams((prev) => [newTeam, ...prev]);
    setTeamName("");
    setTeamTag("");
    setTeamGame("");
  };

  const handleJoinTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoinFeedback(
      `Demande envoyée pour le code ${joinCode.trim().toUpperCase()}.`,
    );
    setJoinCode("");
    setTimeout(() => setJoinFeedback(null), 3000);
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const pendingCheckIns = registrations.filter(
    (r) => r.checkInStatus === "Requis",
  ).length;

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div>
        <h1 className="text-4xl font-bold text-foreground tracking-tight">
          Espace Joueur — {user.username}
        </h1>
        <p className="text-muted-foreground text-lg mt-1">
          Connecté en tant que{" "}
          <span className="text-primary font-medium">{user.email}</span> (
          {user.role}).
        </p>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-primary" aria-hidden="true" />
              Inscriptions actives
            </CardDescription>
            <CardTitle className="text-3xl">{registrations.length}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
              Check-in en attente
            </CardDescription>
            <CardTitle className="text-3xl text-primary">
              {pendingCheckIns}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" aria-hidden="true" />
              Mes équipes
            </CardDescription>
            <CardTitle className="text-3xl">{teams.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Onglets */}
      <Tabs defaultValue="tournaments" className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:w-105">
          <TabsTrigger value="tournaments">
            Mes Tournois &amp; Check-in
          </TabsTrigger>
          <TabsTrigger value="teams">Mes Équipes</TabsTrigger>
        </TabsList>

        {/* Onglet 1 : Tournois & Check-in */}
        <TabsContent value="tournaments" className="mt-6 space-y-4">
          {registrations.length === 0 ? (
            <Card className="border-border/50 bg-card/30 p-8 text-center text-muted-foreground">
              Vous n&apos;êtes inscrit à aucun tournoi pour le moment.
            </Card>
          ) : (
            registrations.map((tournament) => (
              <Card
                key={tournament.id}
                className={`border-border/50 bg-card/50 transition-colors ${
                  tournament.checkInStatus === "Requis"
                    ? "border-primary/60 shadow-sm shadow-primary/10"
                    : "hover:border-primary/40"
                }`}
              >
                <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {tournament.checkInStatus === "Requis" && (
                        <Badge className="bg-primary text-primary-foreground animate-pulse gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          Check-in requis
                        </Badge>
                      )}
                      {tournament.checkInStatus === "Validé" && (
                        <Badge className="bg-primary/15 text-primary border-primary/30 gap-1">
                          <CheckCircle2
                            className="w-3 h-3"
                            aria-hidden="true"
                          />
                          Check-in validé
                        </Badge>
                      )}
                      {tournament.checkInStatus === "Fermé" && (
                        <Badge
                          variant="outline"
                          className="text-muted-foreground"
                        >
                          Terminé
                        </Badge>
                      )}
                      <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded text-muted-foreground">
                        {tournament.format}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-foreground">
                      {tournament.name}
                    </h2>

                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span>{tournament.game}</span>
                      <span className="flex items-center gap-1">
                        <Calendar
                          className="w-3.5 h-3.5 text-primary/70"
                          aria-hidden="true"
                        />
                        {tournament.date}
                      </span>
                      {tournament.nextMatch && (
                        <span className="font-mono text-xs text-primary">
                          {tournament.nextMatch}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {tournament.checkInStatus === "Requis" && (
                      <Button
                        onClick={() => handleCheckIn(tournament.id)}
                        className="gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Faire mon Check-in
                      </Button>
                    )}

                    <Link href={`/tournaments/${tournament.id}`}>
                      <Button variant="secondary" size="sm" className="gap-1.5">
                        Voir le tournoi
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    </Link>

                    {tournament.checkInStatus !== "Fermé" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleUnregister(tournament.id)}
                        aria-label={`Se désinscrire de ${tournament.name}`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <LogOut className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Onglet 2 : Équipes */}
        <TabsContent value="teams" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Formulaires Créer / Rejoindre */}
            <div className="lg:col-span-5 space-y-6">
              <Card className="border-border/50 bg-card/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PlusCircle
                      className="w-5 h-5 text-primary"
                      aria-hidden="true"
                    />
                    Créer une équipe
                  </CardTitle>
                  <CardDescription>
                    Créez votre roster et partagez le code d&apos;invitation à
                    vos coéquipiers.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateTeam} className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2 space-y-2">
                        <Label htmlFor="team-name">Nom de l&apos;équipe</Label>
                        <Input
                          id="team-name"
                          placeholder="Ex: Karmine Corp"
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="team-tag">Tag</Label>
                        <Input
                          id="team-tag"
                          placeholder="KC"
                          maxLength={5}
                          value={teamTag}
                          onChange={(e) => setTeamTag(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="team-game">Jeu principal</Label>
                      {games.length > 0 ? (
                        <Select
                          value={teamGame}
                          onValueChange={(value) => {
                            if (value) setTeamGame(value);
                          }}
                        >
                          <SelectTrigger id="team-game">
                            <SelectValue placeholder="Choisir un jeu" />
                          </SelectTrigger>
                          <SelectContent>
                            {games.map((g) => (
                              <SelectItem key={g.id ?? g.name} value={g.name}>
                                {g.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          id="team-game"
                          placeholder="Ex: Valorant, League of Legends..."
                          value={teamGame}
                          onChange={(e) => setTeamGame(e.target.value)}
                          required
                        />
                      )}
                    </div>

                    <Button type="submit" className="w-full gap-2">
                      <PlusCircle className="w-4 h-4" aria-hidden="true" />
                      Créer l&apos;équipe
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <UserPlus
                      className="w-5 h-5 text-primary"
                      aria-hidden="true"
                    />
                    Rejoindre avec un code
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleJoinTeam} className="flex gap-2">
                    <Input
                      placeholder="Ex: EPI-VAL-4829"
                      aria-label="Code d'invitation d'équipe"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      required
                    />
                    <Button type="submit" variant="secondary">
                      Rejoindre
                    </Button>
                  </form>
                  {joinFeedback && (
                    <p className="text-xs text-primary mt-2" role="status">
                      {joinFeedback}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Liste des équipes */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-xl font-bold">
                Vos équipes ({teams.length})
              </h2>

              {teams.map((team) => (
                <Card key={team.id} className="border-border/50 bg-card/50">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-primary/15 text-primary border-primary/30 font-mono">
                            [{team.tag}]
                          </Badge>
                          <h3 className="text-lg font-bold text-foreground">
                            {team.name}
                          </h3>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {team.game}
                        </p>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyInviteCode(team.inviteCode)}
                        className="font-mono text-xs gap-1.5"
                      >
                        {copiedCode === team.inviteCode ? (
                          <>
                            <Check
                              className="w-3.5 h-3.5 text-primary"
                              aria-hidden="true"
                            />
                            Copié !
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            {team.inviteCode}
                          </>
                        )}
                      </Button>

                      <Link href={`/player/teams/${team.id}`}>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="gap-1.5"
                        >
                          Gérer
                          <ExternalLink
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </Button>
                      </Link>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Membres ({team.members.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {team.members.map((member, idx) => (
                          <span
                            key={idx}
                            className="text-xs px-2.5 py-1 rounded-md bg-muted text-foreground border border-border/40"
                          >
                            {member}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
