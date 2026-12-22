"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, AlertCircle } from "lucide-react";

type LoginFieldErrors = Partial<Record<"identifier" | "password", string>>;

function extractFieldErrors(details: unknown): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  if (!Array.isArray(details)) return errors;

  for (const issue of details) {
    if (
      issue &&
      typeof issue === "object" &&
      "path" in issue &&
      "message" in issue
    ) {
      const path = Array.isArray(issue.path) ? String(issue.path[0]) : "";
      const message = String(issue.message);
      if (path === "identifier") errors.identifier = message;
      if (path === "password") errors.password = message;
    }
  }
  return errors;
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    const localErrors: LoginFieldErrors = {};
    if (!identifier.trim()) {
      localErrors.identifier =
        "Veuillez saisir votre adresse email ou votre nom d'utilisateur.";
    }
    if (!password) {
      localErrors.password = "Veuillez saisir votre mot de passe.";
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const user = await login(identifier.trim(), password);
      if (user.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/player");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = extractFieldErrors(err.details);
        if (Object.keys(mapped).length > 0) {
          setFieldErrors(mapped);
        } else if (err.status === 401) {
          setGlobalError(
            "Identifiant ou mot de passe incorrect. Vérifiez votre saisie ou créez un compte.",
          );
        } else {
          setGlobalError(err.message);
        }
      } else {
        setGlobalError(
          "Impossible de contacter le serveur. Vérifiez que l'API est bien démarrée.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-border/50 bg-card/50">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <LogIn className="w-6 h-6 text-primary" aria-hidden="true" />
            Connexion
          </CardTitle>
          <CardDescription>
            Connectez-vous avec votre email ou votre nom d&apos;utilisateur.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {globalError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-md bg-destructive/15 border border-destructive/40 text-sm text-destructive"
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{globalError}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="identifier">
                Email ou nom d&apos;utilisateur
              </Label>
              <Input
                id="identifier"
                type="text"
                autoComplete="username"
                placeholder="ex: player.demo@example.invalid"
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={
                  fieldErrors.identifier ? "identifier-error" : undefined
                }
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      identifier: undefined,
                    }));
                  }
                }}
                required
              />
              {fieldErrors.identifier && (
                <p
                  id="identifier-error"
                  role="alert"
                  className="text-xs text-destructive flex items-center gap-1"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.identifier}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : undefined
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                required
              />
              {fieldErrors.password && (
                <p
                  id="password-error"
                  role="alert"
                  className="text-xs text-destructive flex items-center gap-1"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Connexion en cours..." : "Se connecter"}
            </Button>

            <p className="text-center text-sm text-muted-foreground pt-2">
              Pas encore de compte ?{" "}
              <Link
                href="/register"
                className="text-primary hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                Créer un compte
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
