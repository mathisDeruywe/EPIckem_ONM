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
import { UserPlus, AlertCircle } from "lucide-react";

type RegisterFieldErrors = Partial<
  Record<"email" | "username" | "password", string>
>;

function extractFieldErrors(details: unknown): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};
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
      if (path === "email") errors.email = message;
      if (path === "username") errors.username = message;
      if (path === "password") errors.password = message;
    }
  }
  return errors;
}

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    const localErrors: RegisterFieldErrors = {};
    if (!email.trim() || !email.includes("@")) {
      localErrors.email =
        "Format d'email invalide. Utilisez une adresse du type nom@exemple.com.";
    }
    if (username.trim().length < 3) {
      localErrors.username =
        "Nom d'utilisateur trop court. Saisissez au moins 3 caractères.";
    }
    if (password.length < 8) {
      localErrors.password =
        "Mot de passe trop court. Utilisez au moins 8 caractères.";
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await register(email.trim(), username.trim(), password);
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = extractFieldErrors(err.details);
        if (Object.keys(mapped).length > 0) {
          setFieldErrors(mapped);
        } else if (err.status === 409) {
          setGlobalError(
            "Cet email ou ce nom d'utilisateur est déjà utilisé. Essayez de vous connecter ou choisissez un autre pseudo.",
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
            <UserPlus className="w-6 h-6 text-primary" aria-hidden="true" />
            Inscription
          </CardTitle>
          <CardDescription>
            Créez un compte spectateur pour pronostiquer et suivre les tournois.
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
              <Label htmlFor="email">Adresse email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="ex: nom@exemple.com"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                required
              />
              {fieldErrors.email && (
                <p
                  id="email-error"
                  role="alert"
                  className="text-xs text-destructive flex items-center gap-1"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Nom d&apos;utilisateur</Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                placeholder="ex: ShadowK"
                aria-invalid={Boolean(fieldErrors.username)}
                aria-describedby={
                  fieldErrors.username ? "username-error" : "username-hint"
                }
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (fieldErrors.username) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      username: undefined,
                    }));
                  }
                }}
                required
              />
              {fieldErrors.username ? (
                <p
                  id="username-error"
                  role="alert"
                  className="text-xs text-destructive flex items-center gap-1"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.username}</span>
                </p>
              ) : (
                <p id="username-hint" className="text-xs text-muted-foreground">
                  3 caractères minimum, affiché sur les classements.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : "password-hint"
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
              {fieldErrors.password ? (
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
              ) : (
                <p id="password-hint" className="text-xs text-muted-foreground">
                  8 caractères minimum recommandés.
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Création en cours..." : "Créer mon compte"}
            </Button>

            <p className="text-center text-sm text-muted-foreground pt-2">
              Déjà inscrit ?{" "}
              <Link
                href="/login"
                className="text-primary hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                Se connecter
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
