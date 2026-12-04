// Mensajes para los errores del login con Google o GitHub.
// Si algo falla en el proveedor, Better Auth redirige a errorCallbackURL (/login) con ?error=<codigo>.
// Los codigos son de Better Auth y de OAuth 2.0 (RFC 6749); el usuario ve un mensaje entendible.
const MESSAGES: Record<string, string> = {
  // El usuario toco "Cancelar" en la pantalla de Google / GitHub.
  access_denied: "Cancelaste el inicio de sesión con el proveedor. Podés volver a intentarlo cuando quieras.",
  // La cuenta del proveedor no tiene email verificado o no lo comparte.
  email_not_found: "El proveedor no compartió tu email. Revisá los permisos de tu cuenta e intentá de nuevo.",
  "email_doesn't_match": "El email de la cuenta del proveedor no coincide con el de tu usuario.",
  account_not_linked: "Ya existe una cuenta con ese email que no se pudo vincular. Entrá con email y contraseña.",
  unable_to_create_user: "No se pudo crear tu usuario. Intentá de nuevo en unos minutos.",
  unable_to_link_account: "No se pudo vincular la cuenta del proveedor con tu usuario.",
  // Vincular una cuenta de Google/GitHub que ya pertenece a OTRO usuario de la app.
  account_already_linked_to_different_user: "Esa cuenta ya está vinculada a otro usuario de la app.",
  // El "state" de OAuth no coincide: se abrio el login en otra pestaña, expiro o se reutilizo el link.
  state_mismatch: "El inicio de sesión expiró o se abrió en otra pestaña. Volvé a intentarlo.",
  state_not_found: "El inicio de sesión expiró o se abrió en otra pestaña. Volvé a intentarlo.",
  please_restart_the_process: "El inicio de sesión expiró. Volvé a intentarlo.",
  invalid_code: "Google o GitHub devolvieron un código inválido. Volvé a intentarlo.",
  no_code: "Google o GitHub no devolvieron el código de autorización. Volvé a intentarlo.",
  oauth_provider_not_found: "Ese proveedor de inicio de sesión no está configurado.",
  // Un admin bloqueo la cuenta (plugin admin de Better Auth).
  banned: "Tu cuenta está bloqueada. Si creés que es un error, contactá a un administrador.",
};

const FALLBACK = "No se pudo iniciar sesión con el proveedor externo. Volvé a intentarlo o entrá con email y contraseña.";

export const oauthErrorMessage = (code: string): string => MESSAGES[code.toLowerCase()] ?? `${FALLBACK} (${code})`;
