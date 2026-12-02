"use client";

import { useState } from "react";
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
import { Plus, Trash2, Lock, Unlock, Sparkles, PlusCircle } from "lucide-react";

type QuestionType =
  "Le plus choisi" | "Oui / Non" | "Meilleur sur une statistique";

interface AdminPickemQuestion {
  id: string;
  tournamentId: string;
  tournamentName: string;
  type: QuestionType;
  question: string;
  points: number;
  options: string[];
  isLocked: boolean;
}

interface TournamentOption {
  id: string;
  name: string;
}

const INITIAL_QUESTIONS: AdminPickemQuestion[] = [
  {
    id: "q1",
    tournamentId: "1",
    tournamentName: "Lille Smash Ultimate - Winter",
    type: "Le plus choisi",
    question: "Quel personnage sera le plus joué durant le Top 8 ?",
    points: 150,
    options: ["Steve", "Pyra / Mythra", "Fox", "Kazuya"],
    isLocked: false,
  },
  {
    id: "q2",
    tournamentId: "1",
    tournamentName: "Lille Smash Ultimate - Winter",
    type: "Oui / Non",
    question: "Y aura-t-il un 3-0 en Grande Finale ?",
    points: 100,
    options: ["Oui", "Non"],
    isLocked: false,
  },
];

export function AdminPickemManager({
  tournaments,
}: {
  tournaments: TournamentOption[];
}) {
  const [questions, setQuestions] =
    useState<AdminPickemQuestion[]>(INITIAL_QUESTIONS);
  const [tournamentId, setTournamentId] = useState<string>(
    tournaments[0]?.id ?? "1",
  );
  const [type, setType] = useState<QuestionType>("Le plus choisi");
  const [questionText, setQuestionText] = useState("");
  const [points, setPoints] = useState("100");
  const [options, setOptions] = useState<string[]>(["", ""]);

  const handleTypeChange = (value: string | null) => {
    if (!value) return;
    const nextType = value as QuestionType;
    setType(nextType);
    if (nextType === "Oui / Non") {
      setOptions(["Oui", "Non"]);
    } else if (
      options.length === 2 &&
      options[0] === "Oui" &&
      options[1] === "Non"
    ) {
      setOptions(["", ""]);
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((opt, i) => (i === index ? value : opt)));
  };

  const addOption = () => {
    setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!questionText.trim() || cleanedOptions.length < 2) return;

    const selectedTournament = tournaments.find((t) => t.id === tournamentId);

    const newQuestion: AdminPickemQuestion = {
      id: `q-${Date.now()}`,
      tournamentId,
      tournamentName: selectedTournament?.name ?? "Tournoi",
      type,
      question: questionText.trim(),
      points: Number(points) || 100,
      options: cleanedOptions,
      isLocked: false,
    };

    setQuestions((prev) => [newQuestion, ...prev]);
    setQuestionText("");
    setPoints("100");
    setOptions(type === "Oui / Non" ? ["Oui", "Non"] : ["", ""]);
  };

  const toggleLock = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, isLocked: !q.isLocked } : q)),
    );
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Formulaire de création */}
      <Card className="lg:col-span-5 border-border/50 bg-card/50 h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
            Nouvelle question Pick&apos;em
          </CardTitle>
          <CardDescription>
            Ajoutez une question bonus liée à un tournoi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pickem-tournament">Tournoi</Label>
              <Select
                value={tournamentId}
                onValueChange={(value) => {
                  if (value) setTournamentId(value);
                }}
              >
                <SelectTrigger id="pickem-tournament">
                  <SelectValue placeholder="Sélectionner un tournoi" />
                </SelectTrigger>
                <SelectContent>
                  {tournaments.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pickem-type">Modèle</Label>
                <Select value={type} onValueChange={handleTypeChange}>
                  <SelectTrigger id="pickem-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Le plus choisi">
                      Le plus choisi
                    </SelectItem>
                    <SelectItem value="Oui / Non">Oui / Non</SelectItem>
                    <SelectItem value="Meilleur sur une statistique">
                      Meilleur sur une statistique
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pickem-points">Points attribués</Label>
                <Input
                  id="pickem-points"
                  type="number"
                  min={10}
                  step={10}
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pickem-question">Intitulé de la question</Label>
              <Input
                id="pickem-question"
                placeholder="Ex: Quel joueur fera le plus de 3-0 ?"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Options de réponse</Label>
                {type !== "Oui / Non" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={addOption}
                    className="h-7 text-xs gap-1 text-primary"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Ajouter
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                {options.map((opt, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      placeholder={`Option ${index + 1}`}
                      value={opt}
                      disabled={type === "Oui / Non"}
                      onChange={(e) =>
                        handleOptionChange(index, e.target.value)
                      }
                      required
                    />
                    {type !== "Oui / Non" && options.length > 2 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOption(index)}
                        aria-label={`Supprimer l'option ${index + 1}`}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button type="submit" className="w-full gap-2">
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              Ajouter la question
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Liste des questions existantes */}
      <div className="lg:col-span-7 space-y-4">
        <h2 className="text-xl font-bold">
          Questions configurées ({questions.length})
        </h2>

        {questions.length === 0 ? (
          <Card className="border-border/50 bg-card/30 p-8 text-center text-muted-foreground">
            Aucune question Pick&apos;em configurée pour le moment.
          </Card>
        ) : (
          questions.map((q) => (
            <Card
              key={q.id}
              className={`border-border/50 bg-card/50 transition-opacity ${
                q.isLocked ? "opacity-75" : ""
              }`}
            >
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {q.type}
                    </Badge>
                    <Badge className="bg-primary/15 text-primary border-primary/30">
                      +{q.points} pts
                    </Badge>
                    {q.isLocked && (
                      <Badge
                        variant="outline"
                        className="text-destructive border-destructive/40"
                      >
                        Verrouillée
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => toggleLock(q.id)}
                      className="gap-1.5"
                    >
                      {q.isLocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                          Déverrouiller
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          Verrouiller
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteQuestion(q.id)}
                      aria-label="Supprimer la question"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {q.tournamentName}
                  </p>
                  <h3 className="font-semibold text-base text-foreground">
                    {q.question}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {q.options.map((opt, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2.5 py-1 rounded-md bg-muted text-muted-foreground border border-border/40"
                    >
                      {opt}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
