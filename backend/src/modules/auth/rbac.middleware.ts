import { Role } from "@prisma/client";
import { FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "../../plugins/error-handler.js";

export interface AuthUser {
  sub: string;
  role: Role;
  username: string;
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AuthUser;
    user: AuthUser;
  }
}

export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }
}

export function requireRoles(...allowedRoles: Role[]) {
  return async function roleGuard(request: FastifyRequest, _reply: FastifyReply) {
    const user = request.user;
    if (!user) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    if (!allowedRoles.includes(user.role)) {
      throw new AppError("Insufficient permissions", 403, "FORBIDDEN");
    }
  };
}