// Protege rutas: Better Auth lee la cookie de sesion y la busca en Mongo.
import { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";
import { UserRole } from "../types/auth.types.js";

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session) {
      res.status(401).json({ success: false, error: { message: "Sesion requerida" } });
      return;
    }

    req.user = session.user;
    next();
  } catch (error) {
    console.error("[auth] error reading session:", error);
    res.status(500).json({ success: false, error: { message: "No se pudo verificar la sesion" } });
  }
}

// optionalAuth: para rutas PUBLICAS que muestran algo distinto si quien pide es admin
// (por ejemplo, las peliculas dadas de baja logica). Si hay sesion setea req.user; si no, sigue igual.
// Nunca responde 401.
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (session) req.user = session.user;
  } catch (error) {
    console.error("[auth] error reading optional session:", error);
  }
  next();
}

// requireRole: siempre se usa DESPUES de authMiddleware, asume que req.user ya esta seteado.
export function requireRole(...rolesPermitidos: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: { message: "Sesion requerida" } });
      return;
    }

    if (!rolesPermitidos.includes(req.user.role as UserRole)) {
      res.status(403).json({ success: false, error: { message: "No tenes permisos para realizar esta accion" } });
      return;
    }

    next();
  };
}
