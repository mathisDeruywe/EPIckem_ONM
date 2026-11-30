"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lock, CheckCircle2, Sparkles, Clock } from "lucide-react";

interface PickemOption {
  id: string;
  label: string;
  publicPercentage: number;
}

interface PickemQuestion {
  id: string;
  type: "Le plus choisi" | "Oui / Non" | "Meilleur sur une statistique";
  question: string;
  points: number;
  closesAt: string;
  isLocked: boolean;
  options: PickemOption[];
}

const MOCK_PICKEM_QUESTIONS: PickemQuestion[] = [
  {
    id: "q1",
    type: "Le plus choisi",
    question: "Quel personnage sera le plus joué durant le Top 8 ?",
    points: 150,
    closesAt: "Ferme dans 2h 15m",
    isLocked: false,
    options: [
      { id: "opt1", label: "Steve", publicPercentage: 48 },
      { id: "opt2", label: "Pyra / Mythra", publicPercentage: 27 },
      { id: "opt3", label: "Fox", publicPercentage: 15 },
      { id: "opt4", label: "Kazuya", publicPercentage: 10 },
    ],
  },
  {
    id: "q2",
    type: "Oui / Non",
    question: "Y aura-t-il un 3-0 en Grande Finale ?",
    points: 100,
    closesAt: "Ferme dans 4h 00m",
    isLocked: false,
    options: [
      { id: "opt5", label: "Oui", publicPercentage: 32 },
      { id: "opt6", label: "Non", publicPercentage: 68 },
    ],
  },
  {
    id: "q3",
    type: "Meilleur sur une statistique",
    question: "Quel joueur aura le meilleur ratio de victoires en poules ?",
    points: 200,
    closesAt: "Verrouillé (phase en cours)",
    isLocked: true,
    options: [
      { id: "opt7", label: "Tarik", publicPercentage: 54 },
      { id: "opt8", label: "Kameto", publicPercentage: 26 },
      { id: "opt9", label: "Gotaga", publicPercentage: 20 },
    ],
  },
];

export function PickemTab() {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({
    q3: "opt7", // Exemple d'une réponse déjà validée avant verrouillage
  });
  const [saved, setSaved] = useState(false);

  const handleSelect = (
    questionId: string,
    optionId: string,
    isLocked: boolean,
  ) => {
    if (isLocked) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    setSaved(false);
  };

  const handleSave = () => {
    // Plus tard : appel API POST /tournaments/:id/pickem
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            Questions Pick&apos;em
          </h2>
          <p className="text-muted-foreground">
            Répondez aux questions bonus avant leur verrouillage pour grimper
            dans le classement.
          </p>
        </div>

        <Button
          onClick={handleSave}
          size="lg"
          className="min-w-50"
          aria-live="polite"
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Pronostics enregistrés
            </>
          ) : (
            "Valider mes Pick'em"
          )}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {MOCK_PICKEM_QUESTIONS.map((q) => {
          const currentChoice = selectedAnswers[q.id];

          return (
            <Card
              key={q.id}
              className={`border-border/50 bg-card/50 flex flex-col ${
                q.isLocked
                  ? "opacity-80"
                  : "hover:border-primary/40 transition-colors"
              }`}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="secondary" className="font-mono text-xs">
                    {q.type}
                  </Badge>
                  <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20">
                    +{q.points} pts
                  </Badge>
                </div>
                <CardTitle className="text-lg leading-snug">
                  {q.question}
                </CardTitle>
                <CardDescription className="flex items-center gap-1.5 pt-1">
                  {q.isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-destructive" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-primary" />
                  )}
                  <span>{q.closesAt}</span>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1">
                <div
                  role="radiogroup"
                  aria-label={q.question}
                  className="space-y-3"
                >
                  {q.options.map((opt) => {
                    const isSelected = currentChoice === opt.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={q.isLocked}
                        onClick={() => handleSelect(q.id, opt.id, q.isLocked)}
                        className={`relative w-full text-left p-3 rounded-lg border transition-all overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isSelected
                            ? "border-primary bg-primary/10 font-semibold"
                            : "border-border/60 bg-background/50 hover:border-primary/50"
                        } ${q.isLocked ? "cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        {/* Barre de répartition du public en arrière-plan */}
                        <div
                          className="absolute inset-y-0 left-0 bg-primary/10 transition-all duration-500"
                          style={{ width: `${opt.publicPercentage}%` }}
                          aria-hidden="true"
                        />

                        <div className="relative flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                isSelected
                                  ? "border-primary bg-primary"
                                  : "border-muted-foreground"
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />
                              )}
                            </span>
                            {opt.label}
                          </span>
                          <span className="text-xs font-mono text-muted-foreground">
                            {opt.publicPercentage}% du public
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>

              <CardFooter className="pt-0 text-xs text-muted-foreground">
                {q.isLocked
                  ? "Les pronostics sont fermés pour cette question."
                  : currentChoice
                    ? "Choix sélectionné — pensez à valider en haut."
                    : "Sélectionnez une réponse ci-dessus."}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
