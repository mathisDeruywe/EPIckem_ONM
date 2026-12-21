"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge } from "@/components/ui/badge";
import {
  Trophy,
  Radio,
  User,
  ShieldAlert,
  Zap,
  LogIn,
  LogOut,
  UserPlus,
} from "lucide-react";

const ROLE_LABELS = {
  ADMIN: "Admin",
  PLAYER: "Joueur",
  SPECTATOR: "Spectateur",
} as const;

export function Sidebar() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  const navItems = [
    { href: "/tournaments", icon: Trophy, label: "Tournois", show: true },
    { href: "/live", icon: Radio, label: "Direct", show: true },
    {
      href: "/player",
      icon: User,
      label: "Espace Joueur",
      show: Boolean(user),
    },
    {
      href: "/admin",
      icon: ShieldAlert,
      label: "Administration",
      show: user?.role === "ADMIN",
    },
  ].filter((item) => item.show);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const displayName = user?.username || user?.email || "??";

  return (
    <aside className="group fixed left-4 top-4 bottom-4 z-40 w-16 hover:w-72 flex flex-col rounded-2xl border border-border bg-card shadow-xl transition-all duration-300 overflow-hidden">
      {/* En-tête / Logo principal */}
      <Link
        href="/"
        className="flex h-20 shrink-0 items-center border-b border-border/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex h-full w-16 shrink-0 items-center justify-center">
          <Zap className="h-8 w-8 text-primary" aria-hidden="true" />
        </div>
        <span className="text-2xl font-bold text-primary opacity-0 transition-opacity duration-300 group-hover:opacity-100 whitespace-nowrap">
          EPIck&apos;em
        </span>
      </Link>

      {/* Liens de navigation */}
      <nav
        aria-label="Navigation principale"
        className="flex flex-1 flex-col gap-3 p-2 mt-4"
      >
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex h-14 items-center rounded-xl text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex h-full w-12 shrink-0 items-center justify-center">
              <item.icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <span className="text-base font-medium opacity-0 transition-opacity duration-300 group-hover:opacity-100 whitespace-nowrap">
              {item.label}
            </span>
          </Link>
        ))}
      </nav>

      {/* Zone Authentification / Compte */}
      <div className="border-t border-border/50 p-2 space-y-2">
        {isLoading ? (
          <div className="h-12 rounded-xl bg-muted/40 animate-pulse" />
        ) : user ? (
          <>
            {/* Infos utilisateur connecté */}
            <div className="flex h-12 items-center rounded-xl px-0.5 text-foreground">
              <div className="flex h-10 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary font-bold uppercase text-sm">
                {displayName.slice(0, 2)}
              </div>
              <div className="ml-2 min-w-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <p className="text-sm font-semibold truncate">{displayName}</p>
                <Badge
                  variant="secondary"
                  className="text-[10px] px-1.5 py-0 font-mono"
                >
                  {ROLE_LABELS[user.role] ?? user.role}
                </Badge>
              </div>
            </div>

            {/* Bouton Déconnexion */}
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-12 w-full items-center rounded-xl text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-full w-12 shrink-0 items-center justify-center">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium opacity-0 transition-opacity duration-300 group-hover:opacity-100 whitespace-nowrap">
                Déconnexion
              </span>
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="flex h-12 items-center rounded-xl text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-full w-12 shrink-0 items-center justify-center">
                <LogIn className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium opacity-0 transition-opacity duration-300 group-hover:opacity-100 whitespace-nowrap">
                Connexion
              </span>
            </Link>

            <Link
              href="/register"
              className="flex h-12 items-center rounded-xl text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-full w-12 shrink-0 items-center justify-center">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium opacity-0 transition-opacity duration-300 group-hover:opacity-100 whitespace-nowrap">
                Inscription
              </span>
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}
