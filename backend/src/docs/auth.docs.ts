// Documentacion Swagger 2.0 de los endpoints de Better Auth que usa la app (/api/auth/*).
// No los escribimos nosotros: los monta toNodeHandler(auth) en server.ts. Se documentan los que usa el
// frontend (registro, login, logout, sesion, login social) y los del plugin admin (usuarios, roles, sesiones).
import type { DocsModule } from "./common.js";
import { withSession } from "./common.js";

const AUTH = "Autenticación";
const ADMIN = "Administración de usuarios";

const unauthorized = { description: "Sin sesion o credenciales invalidas", schema: { $ref: "#/definitions/AuthError" } };
const forbidden = { description: "La sesion no tiene rol admin", schema: { $ref: "#/definitions/AuthError" } };
const badRequest = { description: "Datos invalidos", schema: { $ref: "#/definitions/AuthError" } };

const body = (ref: string) => [{ name: "body", in: "body", required: true, schema: { $ref: `#/definitions/${ref}` } }];

const definitions = {
  AuthError: {
    type: "object",
    description: "Formato de error de Better Auth",
    properties: {
      code: { type: "string", example: "INVALID_EMAIL_OR_PASSWORD" },
      message: { type: "string", example: "Invalid email or password" },
    },
  },
  User: {
    type: "object",
    properties: {
      id: { type: "string" },
      name: { type: "string", example: "Usuario" },
      email: { type: "string", example: "user@peliculas.com" },
      emailVerified: { type: "boolean" },
      image: { type: "string" },
      role: { type: "string", enum: ["user", "admin"], example: "user", description: "Todo usuario nuevo es user" },
      banned: { type: "boolean" },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" },
    },
  },
  Session: {
    type: "object",
    properties: {
      id: { type: "string" },
      token: { type: "string" },
      userId: { type: "string" },
      expiresAt: { type: "string", format: "date-time" },
      ipAddress: { type: "string" },
      userAgent: { type: "string" },
      createdAt: { type: "string", format: "date-time" },
    },
  },
  SignUpInput: {
    type: "object",
    required: ["name", "email", "password"],
    properties: {
      name: { type: "string", example: "Nuevo usuario" },
      email: { type: "string", format: "email", example: "nuevo@peliculas.com" },
      password: { type: "string", minLength: 8, example: "Password123" },
    },
  },
  SignInInput: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email", example: "user@peliculas.com" },
      password: { type: "string", example: "User12345" },
    },
  },
  SocialSignInInput: {
    type: "object",
    required: ["provider"],
    properties: {
      provider: { type: "string", enum: ["github", "google"], example: "google" },
      callbackURL: { type: "string", example: "/home", description: "A donde vuelve el usuario despues de loguearse" },
    },
  },
  UserAndToken: {
    type: "object",
    properties: { token: { type: "string" }, user: { $ref: "#/definitions/User" } },
  },
  SessionAndUser: {
    type: "object",
    properties: { session: { $ref: "#/definitions/Session" }, user: { $ref: "#/definitions/User" } },
  },
  CreateUserInput: {
    type: "object",
    required: ["name", "email", "password"],
    properties: {
      name: { type: "string", example: "Nuevo admin" },
      email: { type: "string", format: "email", example: "otro@peliculas.com" },
      password: { type: "string", minLength: 8, example: "Password123" },
      role: { type: "string", enum: ["user", "admin"], example: "user" },
    },
  },
  SetRoleInput: {
    type: "object",
    required: ["userId", "role"],
    properties: { userId: { type: "string" }, role: { type: "string", enum: ["user", "admin"], example: "admin" } },
  },
  UserIdInput: {
    type: "object",
    required: ["userId"],
    properties: { userId: { type: "string" } },
  },
  SessionTokenInput: {
    type: "object",
    required: ["sessionToken"],
    properties: { sessionToken: { type: "string", description: "El token de la sesion a cerrar (de list-user-sessions)" } },
  },
  BanInput: {
    type: "object",
    required: ["userId"],
    properties: {
      userId: { type: "string" },
      banReason: { type: "string", example: "Uso indebido", description: "Opcional: lo ve el usuario al intentar entrar" },
    },
  },
  LinkSocialInput: {
    type: "object",
    required: ["provider"],
    properties: {
      provider: { type: "string", enum: ["github", "google"], example: "google" },
      callbackURL: { type: "string", example: "/cuenta" },
      errorCallbackURL: { type: "string", example: "/cuenta" },
    },
  },
  UnlinkInput: {
    type: "object",
    required: ["providerId"],
    properties: {
      providerId: { type: "string", enum: ["github", "google"], example: "github" },
      accountId: { type: "string", description: "Id de la cuenta en el proveedor (de list-accounts)" },
    },
  },
  LinkedAccount: {
    type: "object",
    properties: {
      id: { type: "string" },
      providerId: { type: "string", example: "google", description: "credential = email y contraseña" },
      accountId: { type: "string" },
      createdAt: { type: "string", format: "date-time" },
    },
  },
  TokenInput: {
    type: "object",
    required: ["token"],
    properties: { token: { type: "string", description: "Token de la sesion a cerrar (de list-sessions)" } },
  },
  SuccessResponse: {
    type: "object",
    properties: { success: { type: "boolean", example: true } },
  },
};

const paths = {
  "/auth/sign-up/email": {
    post: {
      tags: [AUTH],
      summary: "Registrarse con email y contraseña",
      description: "Crea el usuario con rol user e inicia la sesion (deja la cookie).",
      parameters: body("SignUpInput"),
      responses: { 200: { description: "Usuario creado", schema: { $ref: "#/definitions/UserAndToken" } }, 400: badRequest, 422: { description: "El email ya esta registrado", schema: { $ref: "#/definitions/AuthError" } } },
    },
  },
  "/auth/sign-in/email": {
    post: {
      tags: [AUTH],
      summary: "Iniciar sesion con email y contraseña",
      description: "Si las credenciales son correctas deja la cookie de sesion (se guarda en la coleccion session).",
      parameters: body("SignInInput"),
      responses: {
        200: { description: "Sesion iniciada", schema: { $ref: "#/definitions/UserAndToken" } },
        400: badRequest,
        401: unauthorized,
        403: { description: "Usuario bloqueado por un admin (code BANNED_USER)", schema: { $ref: "#/definitions/AuthError" } },
      },
    },
  },
  "/auth/sign-in/social": {
    post: {
      tags: [AUTH],
      summary: "Iniciar sesion con GitHub o Google",
      description: "Devuelve la URL del proveedor a la que hay que redirigir. Despues el proveedor vuelve a /api/auth/callback/<provider>.",
      parameters: body("SocialSignInInput"),
      responses: {
        200: {
          description: "URL de autorizacion del proveedor",
          schema: { type: "object", properties: { url: { type: "string" }, redirect: { type: "boolean", example: true } } },
        },
        400: badRequest,
      },
    },
  },
  "/auth/get-session": {
    get: {
      tags: [AUTH],
      summary: "Sesion actual",
      description: "La usa useSession() en el frontend. Sin sesion responde null.",
      security: withSession,
      responses: { 200: { description: "La sesion y el usuario, o null", schema: { $ref: "#/definitions/SessionAndUser" } } },
    },
  },
  "/auth/sign-out": {
    post: {
      tags: [AUTH],
      summary: "Cerrar sesion",
      description: "Borra la sesion de la base y la cookie.",
      security: withSession,
      responses: { 200: { description: "Sesion cerrada", schema: { $ref: "#/definitions/SuccessResponse" } } },
    },
  },
  "/auth/list-accounts": {
    get: {
      tags: [AUTH],
      summary: "Mis métodos de inicio de sesión",
      description: "Cuentas vinculadas al usuario logueado: credential (email y contraseña), google, github.",
      security: withSession,
      responses: { 200: { description: "Cuentas", schema: { type: "array", items: { $ref: "#/definitions/LinkedAccount" } } }, 401: unauthorized },
    },
  },
  "/auth/link-social": {
    post: {
      tags: [AUTH],
      summary: "Vincular Google o GitHub",
      description: "Devuelve la URL del proveedor. Al volver, la cuenta queda vinculada al usuario logueado (acepta otro email).",
      security: withSession,
      parameters: body("LinkSocialInput"),
      responses: {
        200: { description: "URL de autorizacion", schema: { type: "object", properties: { url: { type: "string" }, redirect: { type: "boolean" } } } },
        401: unauthorized,
      },
    },
  },
  "/auth/unlink-account": {
    post: {
      tags: [AUTH],
      summary: "Desvincular Google o GitHub",
      description: "No permite quitar el ultimo metodo de inicio de sesion.",
      security: withSession,
      parameters: body("UnlinkInput"),
      responses: { 200: { description: "Cuenta desvinculada", schema: { $ref: "#/definitions/SuccessResponse" } }, 400: badRequest, 401: unauthorized },
    },
  },
  "/auth/list-sessions": {
    get: {
      tags: [AUTH],
      summary: "Mis sesiones",
      description: "Las sesiones del usuario logueado (pagina Mi cuenta).",
      security: withSession,
      responses: { 200: { description: "Sesiones", schema: { type: "array", items: { $ref: "#/definitions/Session" } } }, 401: unauthorized },
    },
  },
  "/auth/revoke-session": {
    post: {
      tags: [AUTH],
      summary: "Cerrar una de mis sesiones",
      description: "Cierra una sesion propia en otro dispositivo.",
      security: withSession,
      parameters: body("TokenInput"),
      responses: { 200: { description: "Sesion cerrada", schema: { $ref: "#/definitions/SuccessResponse" } }, 401: unauthorized },
    },
  },
  "/auth/revoke-other-sessions": {
    post: {
      tags: [AUTH],
      summary: "Cerrar todas mis sesiones menos la actual",
      security: withSession,
      responses: { 200: { description: "Sesiones cerradas", schema: { $ref: "#/definitions/SuccessResponse" } }, 401: unauthorized },
    },
  },
  "/auth/admin/list-users": {
    get: {
      tags: [ADMIN],
      summary: "Listar usuarios",
      description: "Solo admin (plugin admin de Better Auth).",
      security: withSession,
      parameters: [
        { name: "limit", in: "query", type: "integer", default: 100 },
        { name: "offset", in: "query", type: "integer", default: 0 },
        { name: "sortBy", in: "query", type: "string", default: "createdAt" },
        { name: "sortDirection", in: "query", type: "string", enum: ["asc", "desc"] },
      ],
      responses: {
        200: {
          description: "Usuarios",
          schema: { type: "object", properties: { users: { type: "array", items: { $ref: "#/definitions/User" } }, total: { type: "integer" } } },
        },
        401: unauthorized,
        403: forbidden,
      },
    },
  },
  "/auth/admin/create-user": {
    post: {
      tags: [ADMIN],
      summary: "Crear un usuario",
      description: "Solo admin. Puede crearlo directamente como admin.",
      security: withSession,
      parameters: body("CreateUserInput"),
      responses: { 200: { description: "Usuario creado", schema: { type: "object", properties: { user: { $ref: "#/definitions/User" } } } }, 400: badRequest, 401: unauthorized, 403: forbidden },
    },
  },
  "/auth/admin/set-role": {
    post: {
      tags: [ADMIN],
      summary: "Cambiar el rol de un usuario",
      description: "Solo admin.",
      security: withSession,
      parameters: body("SetRoleInput"),
      responses: { 200: { description: "Rol cambiado", schema: { type: "object", properties: { user: { $ref: "#/definitions/User" } } } }, 400: badRequest, 401: unauthorized, 403: forbidden },
    },
  },
  "/auth/admin/list-user-sessions": {
    post: {
      tags: [ADMIN],
      summary: "Sesiones de un usuario",
      description: "Solo admin. Todas las sesiones guardadas del usuario (el panel muestra solo las vigentes).",
      security: withSession,
      parameters: body("UserIdInput"),
      responses: {
        200: { description: "Sesiones", schema: { type: "object", properties: { sessions: { type: "array", items: { $ref: "#/definitions/Session" } } } } },
        401: unauthorized,
        403: forbidden,
      },
    },
  },
  "/auth/admin/revoke-user-session": {
    post: {
      tags: [ADMIN],
      summary: "Cerrar una sesion de un usuario",
      description: "Solo admin. Ese dispositivo queda deslogueado.",
      security: withSession,
      parameters: body("SessionTokenInput"),
      responses: { 200: { description: "Sesion cerrada", schema: { $ref: "#/definitions/SuccessResponse" } }, 401: unauthorized, 403: forbidden },
    },
  },
  "/auth/admin/revoke-user-sessions": {
    post: {
      tags: [ADMIN],
      summary: "Cerrar todas las sesiones de un usuario",
      description: "Solo admin. El usuario queda deslogueado en todos sus dispositivos.",
      security: withSession,
      parameters: body("UserIdInput"),
      responses: { 200: { description: "Sesiones cerradas", schema: { $ref: "#/definitions/SuccessResponse" } }, 401: unauthorized, 403: forbidden },
    },
  },
};

const banPaths = {
  "/auth/admin/ban-user": {
    post: {
      tags: [ADMIN],
      summary: "Bloquear un usuario",
      description: "Solo admin. El usuario no puede iniciar sesion y se le cierran todas las sesiones.",
      security: withSession,
      parameters: body("BanInput"),
      responses: { 200: { description: "Usuario bloqueado", schema: { type: "object", properties: { user: { $ref: "#/definitions/User" } } } }, 400: badRequest, 401: unauthorized, 403: forbidden },
    },
  },
  "/auth/admin/unban-user": {
    post: {
      tags: [ADMIN],
      summary: "Desbloquear un usuario",
      description: "Solo admin.",
      security: withSession,
      parameters: body("UserIdInput"),
      responses: { 200: { description: "Usuario desbloqueado", schema: { type: "object", properties: { user: { $ref: "#/definitions/User" } } } }, 401: unauthorized, 403: forbidden },
    },
  },
};

export const authDocs: DocsModule[] = [
  { tag: { name: AUTH, description: "Better Auth: registro, login (email, GitHub, Google), sesión y logout" }, paths: {}, definitions },
  { tag: { name: ADMIN, description: "Plugin admin de Better Auth: usuarios, roles y sesiones (solo admin)" }, paths: { ...paths, ...banPaths }, definitions: {} },
];
