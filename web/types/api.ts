export type UserRole = "ADMIN" | "PLAYER" | "SPECTATOR";

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface GameStat {
  id: string;
  name: string;
  key: string;
  label: string;
  dataType: "NUMBER" | "BOOLEAN" | "STRING" | "SELECT";
}

export interface Game {
  id: string;
  name: string;
  slug?: string;
  stats?: GameStat[];
}

export interface AuditLog {
  id: string;
  action: string;
  actorId?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ApiErrorPayload {
  error: string;
  message: string;
  details?: unknown;
}
