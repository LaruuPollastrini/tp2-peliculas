// Sesiones activas de un usuario (panel admin). Usa el plugin admin de Better Auth:
//   - authClient.admin.listUserSessions -> ver las sesiones (dispositivo, IP, inicio, vencimiento)
//   - authClient.admin.revokeUserSession -> cerrar UNA sesion (ese dispositivo queda deslogueado)
//   - authClient.admin.revokeUserSessions -> cerrar TODAS las sesiones del usuario
// Las dos revocaciones pasan por la ventana modal de confirmacion.
import { useCallback, useEffect, useState } from "react";
import { authClient } from "../../lib/auth-client";
import { ConfirmModal } from "../ConfirmModal";

export interface UserSession {
  id: string;
  token: string;
  createdAt: string | Date;
  expiresAt: string | Date;
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface UserSessionsProps {
  user: { id: string; name: string; email: string };
  currentSessionToken?: string; // la sesion del admin que esta mirando: no se puede revocar desde aca
  onChange?: () => void;
}

// "Chrome en macOS" a partir del user agent. Suficiente para reconocer el dispositivo.
export const describeDevice = (userAgent?: string | null) => {
  if (!userAgent) return "Dispositivo desconocido";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\//.test(userAgent)
      ? "Opera"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Chrome\//.test(userAgent)
          ? "Chrome"
          : /Safari\//.test(userAgent)
            ? "Safari"
            : /curl\//.test(userAgent)
              ? "curl"
              : "Navegador";
  const os = /iPhone|iPad/.test(userAgent)
    ? "iOS"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS X/.test(userAgent)
        ? "macOS"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Linux/.test(userAgent)
            ? "Linux"
            : null;
  return os ? `${browser} en ${os}` : browser;
};

const formatDate = (value: string | Date) =>
  new Date(value).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });

type Pending = { kind: "one"; session: UserSession } | { kind: "all" } | null;

export const UserSessions = ({ user, currentSessionToken, onChange }: UserSessionsProps) => {
  const [sessions, setSessions] = useState<UserSession[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    const { data, error } = await authClient.admin.listUserSessions({ userId: user.id });
    if (error) {
      setLoadError(error.message ?? "No se pudieron cargar las sesiones");
      return;
    }
    // Solo las vigentes, la mas reciente primero.
    const now = Date.now();
    const active = (data.sessions as UserSession[])
      .filter((s) => new Date(s.expiresAt).getTime() > now)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setSessions(active);
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const closeModal = () => {
    setPending(null);
    setRevokeError(null);
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    const { error } =
      pending.kind === "one"
        ? await authClient.admin.revokeUserSession({ sessionToken: pending.session.token })
        : await authClient.admin.revokeUserSessions({ userId: user.id });
    setBusy(false);
    if (error) {
      setRevokeError(error.message ?? "No se pudo cerrar la sesión");
      return;
    }
    closeModal();
    await load();
    onChange?.();
  };

  const othersCount = sessions?.filter((s) => s.token !== currentSessionToken).length ?? 0;
  // Si el admin mira sus propias sesiones, "cerrar todas" tambien lo desloguearia a el: no se ofrece.
  const isOwnList = sessions?.some((s) => s.token === currentSessionToken) ?? false;

  return (
    <div className="mt-3 rounded-md border border-sand bg-arena p-4">
      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}
      {!sessions && !loadError && <p className="text-sm text-topo">Cargando sesiones...</p>}

      {sessions && sessions.length === 0 && (
        <p className="text-sm text-topo">No tiene sesiones activas: no está logueado en ningún dispositivo.</p>
      )}

      {sessions && sessions.length > 0 && (
        <>
          <ul className="flex flex-col gap-2">
            {sessions.map((session) => {
              const isCurrent = session.token === currentSessionToken;
              return (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded border border-sand bg-lino px-3 py-2"
                >
                  <div className="text-sm">
                    <p className="font-medium text-cafe">
                      {describeDevice(session.userAgent)}
                      {isCurrent && <span className="ml-2 text-xs font-normal text-oliva">esta sesión</span>}
                    </p>
                    <p className="text-xs text-topo">
                      Inició {formatDate(session.createdAt)}, vence {formatDate(session.expiresAt)}
                      {session.ipAddress ? `, IP ${session.ipAddress}` : ""}
                    </p>
                  </div>
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        setRevokeError(null);
                        setPending({ kind: "one", session });
                      }}
                      className="rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
                    >
                      Cerrar sesión
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {!isOwnList && othersCount > 1 && (
            <button
              type="button"
              onClick={() => {
                setRevokeError(null);
                setPending({ kind: "all" });
              }}
              className="mt-3 rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
            >
              Cerrar todas las sesiones
            </button>
          )}
        </>
      )}

      <ConfirmModal
        open={pending !== null}
        danger
        busy={busy}
        error={revokeError}
        title={pending?.kind === "all" ? "Cerrar todas las sesiones" : "Cerrar sesión"}
        confirmLabel={pending?.kind === "all" ? "Cerrar todas" : "Cerrar sesión"}
        message={
          pending?.kind === "all" ? (
            <>
              <strong>{user.name}</strong> va a quedar deslogueado en todos sus dispositivos y va a tener que volver a
              ingresar.
            </>
          ) : (
            <>
              <strong>{user.name}</strong> va a quedar deslogueado en{" "}
              <strong>{pending?.kind === "one" ? describeDevice(pending.session.userAgent) : ""}</strong>. Sus otras
              sesiones siguen activas.
            </>
          )
        }
        onConfirm={confirm}
        onCancel={closeModal}
      />
    </div>
  );
};
