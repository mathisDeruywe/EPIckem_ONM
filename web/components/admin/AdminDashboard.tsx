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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Trophy,
  Users,
  PlusCircle,
  Settings,
  Sparkles,
  Calendar,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { AdminPickemManager } from "@/components/admin/AdminPickemManager";
import { useAuth } from "@/components/auth/AuthProvider";
import { AdminGamesManager } from "@/components/admin/AdminGamesManager";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";
import { AdminAuditLogs } from "@/components/admin/AdminAuditLogs";

interface AdminTournament {
  id: string;
  name: string;
  game: string;
  format: string;
  date: string;
  maxPlayers: number;
  registeredPlayers: number;
  status: "Brouillon" | "Inscriptions ouvertes" | "En cours" | "Terminé";
}

const INITIAL_TOURNAMENTS: AdminTournament[] = [
  {
    id: "1",
    name: "Lille Smash Ultimate - Winter",
    game: "Super Smash Bros Ultimate",
    format: "Double Élimination",
    date: "2026-12-15",
    maxPlayers: 64,
    registeredPlayers: 45,
    status: "Inscriptions ouvertes",
  },
  {
    id: "2",
    name: "Mario Kart 8 Deluxe - Grand Prix",
    game: "Mario Kart 8 Deluxe",
    format: "FFA (Chacun pour soi)",
    date: "2026-12-10",
    maxPlayers: 12,
    registeredPlayers: 12,
    status: "En cours",
  },
  {
    id: "3",
    name: "Tournoi d'Échecs Epitech",
    game: "Échecs",
    format: "Ronde Suisse",
    date: "2026-10-25",
    maxPlayers: 32,
    registeredPlayers: 32,
    status: "Terminé",
  },
];

export function AdminDashboard() {
  const { user, isLoading: authLoading } = useAuth();

  const [tournaments, setTournaments] =
    useState<AdminTournament[]>(INITIAL_TOURNAMENTS);
  const [activeTab, setActiveTab] = useState("list");
  const [createdSuccess, setCreatedSuccess] = useState(false);

  // États du formulaire de création
  const [name, setName] = useState("");
  const [game, setGame] = useState("");
  const [format, setFormat] = useState("Double Élimination");
  const [date, setDate] = useState("");
  const [maxPlayers, setMaxPlayers] = useState("32");

  if (authLoading) {
    return (
      <div className="p-8 text-muted-foreground animate-pulse">
        Vérification des droits...
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <Card className="border-destructive/40 bg-destructive/10 p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold text-destructive">
          Accès réservé aux administrateurs
        </h1>
        <p className="text-muted-foreground">
          Connectez-vous avec un compte administrateur pour accéder à cet
          espace.
        </p>
        <Link href="/login">
          <Button>Se connecter</Button>
        </Link>
      </Card>
    );
  }

  const handleCreateTournament = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !game.trim() || !date) return;

    const newTournament: AdminTournament = {
      id: String(tournaments.length + 1),
      name: name.trim(),
      game: game.trim(),
      format,
      date,
      maxPlayers: Number(maxPlayers) || 32,
      registeredPlayers: 0,
      status: "Inscriptions ouvertes",
    };

    setTournaments((prev) => [newTournament, ...prev]);
    setName("");
    setGame("");
    setDate("");
    setMaxPlayers("32");
    setCreatedSuccess(true);

    setTimeout(() => {
      setCreatedSuccess(false);
      setActiveTab("list");
    }, 1000);
  };

  const toggleStatus = (id: string) => {
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextStatus: AdminTournament["status"] =
          t.status === "Inscriptions ouvertes"
            ? "En cours"
            : t.status === "En cours"
              ? "Terminé"
              : "Inscriptions ouvertes";
        return { ...t, status: nextStatus };
      }),
    );
  };

  const totalPlayers = tournaments.reduce(
    (acc, t) => acc + t.registeredPlayers,
    0,
  );
  const activeCount = tournaments.filter((t) => t.status === "En cours").length;

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground tracking-tight">
            Administration
          </h1>
          <p className="text-muted-foreground text-lg mt-1">
            Créez et pilotez vos tournois internes, formats et questions
            Pick&apos;em.
          </p>
        </div>

        <Button
          size="lg"
          onClick={() => setActiveTab("create")}
          className="gap-2"
        >
          <PlusCircle className="w-5 h-5" aria-hidden="true" />
          Nouveau tournoi
        </Button>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-primary" aria-hidden="true" />
              Tournois gérés
            </CardDescription>
            <CardTitle className="text-3xl">{tournaments.length}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
              En cours
            </CardDescription>
            <CardTitle className="text-3xl text-primary">
              {activeCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" aria-hidden="true" />
              Joueurs inscrits
            </CardDescription>
            <CardTitle className="text-3xl">{totalPlayers}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Onglets d'administration */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex flex-wrap h-auto gap-1 w-full lg:w-fit">
          <TabsTrigger value="list">Mes Tournois</TabsTrigger>
          <TabsTrigger value="create">Créer un tournoi</TabsTrigger>
          <TabsTrigger value="pickem">Questions Pick&apos;em</TabsTrigger>
          <TabsTrigger value="games">Jeux</TabsTrigger>
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="audit">Audit</TabsTrigger>
        </TabsList>

        {/* Liste des tournois */}
        <TabsContent value="list" className="mt-6 space-y-4">
          {tournaments.map((tournament) => (
            <Card
              key={tournament.id}
              className="border-border/50 bg-card/50 hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        tournament.status === "En cours"
                          ? "default"
                          : tournament.status === "Terminé"
                            ? "outline"
                            : "secondary"
                      }
                      className={
                        tournament.status === "En cours"
                          ? "bg-primary text-primary-foreground"
                          : ""
                      }
                    >
                      {tournament.status}
                    </Badge>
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
                    <span className="flex items-center gap-1">
                      <Users
                        className="w-3.5 h-3.5 text-primary/70"
                        aria-hidden="true"
                      />
                      {tournament.registeredPlayers}/{tournament.maxPlayers}{" "}
                      joueurs
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleStatus(tournament.id)}
                    className="gap-1.5"
                  >
                    <Settings className="w-4 h-4" aria-hidden="true" />
                    Changer statut
                  </Button>
                  <Link href={`/tournaments/${tournament.id}`}>
                    <Button variant="secondary" size="sm" className="gap-1.5">
                      Voir
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Formulaire de création */}
        <TabsContent value="create" className="mt-6">
          <Card className="border-border/50 bg-card/50 max-w-2xl">
            <CardHeader>
              <CardTitle>Créer un tournoi interne</CardTitle>
              <CardDescription>
                Configurez les paramètres de base. Vous pourrez ensuite ajouter
                des questions Pick&apos;em.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTournament} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="tournament-name">Nom du tournoi</Label>
                  <Input
                    id="tournament-name"
                    placeholder="Ex: Epitech Valorant Cup"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tournament-game">Jeu</Label>
                  <Input
                    id="tournament-game"
                    placeholder="Ex: Valorant, Super Smash Bros Ultimate..."
                    value={game}
                    onChange={(e) => setGame(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tournament-format">Format</Label>
                    <Select
                      value={format}
                      onValueChange={(value) => {
                        if (value) setFormat(value);
                      }}
                    >
                      <SelectTrigger id="tournament-format">
                        <SelectValue placeholder="Choisir un format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Double Élimination">
                          Double Élimination
                        </SelectItem>
                        <SelectItem value="Élimination Directe">
                          Élimination Directe
                        </SelectItem>
                        <SelectItem value="Ronde Suisse">
                          Ronde Suisse
                        </SelectItem>
                        <SelectItem value="FFA (Chacun pour soi)">
                          FFA (Chacun pour soi)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tournament-players">
                      Nombre max de joueurs
                    </Label>
                    <Input
                      id="tournament-players"
                      type="number"
                      min={2}
                      max={256}
                      value={maxPlayers}
                      onChange={(e) => setMaxPlayers(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tournament-date">Date de début</Label>
                  <Input
                    id="tournament-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" size="lg" className="w-full gap-2">
                  {createdSuccess ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      Tournoi créé !
                    </>
                  ) : (
                    <>
                      <PlusCircle className="w-5 h-5" aria-hidden="true" />
                      Créer le tournoi
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Question Pick'em */}
        <TabsContent value="pickem" className="mt-6">
          <AdminPickemManager
            tournaments={tournaments.map((t) => ({ id: t.id, name: t.name }))}
          />
        </TabsContent>

        <TabsContent value="games" className="mt-6">
          <AdminGamesManager />
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <AdminUsersManager />
        </TabsContent>

        <TabsContent value="audit" className="mt-6">
          <AdminAuditLogs />
        </TabsContent>
      </Tabs>
    </div>
  );
}
