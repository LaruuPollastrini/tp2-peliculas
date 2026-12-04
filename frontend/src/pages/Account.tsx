// Ruta privada "/cuenta" (cualquier usuario logueado): datos del usuario, con que puede iniciar sesion
// (cuentas vinculadas: ver LinkedAccounts) y SUS sesiones abiertas.
// Opcional "panel de sesiones": ademas del panel admin, cada usuario administra sus propias sesiones.
//   - authClient.listSessions()        -> en que dispositivos esta logueado
//   - authClient.revokeSession(token)  -> cerrar uno (ej: una compu que quedo abierta)
//   - authClient.revokeOtherSessions() -> cerrar todos menos este
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { authClient, useSession } from "../lib/auth-client";
import { ConfirmModal } from "../components/ConfirmModal";
import { UserAvatar } from "../components/UserAvatar";
import { describeDevice, type UserSession } from "../components/admin/UserSessions";
import { LinkedAccounts } from "../components/LinkedAccounts";
import { oauthErrorMessage } from "../lib/oauth-errors";

const formatDate = (value: string | Date) =>
  new Date(value).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });

type Pending = { kind: "one"; session: UserSession } | { kind: "others" } | null;

export const Account = () => {
  const { data } = useSession();
  // Si vincular Google o GitHub falla en el proveedor, Better Auth vuelve a /cuenta?error=<codigo>.
  const [searchParams] = useSearchParams();
  const linkError = searchParams.get("error");
  const [sessions, setSessions] = useState<UserSession[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    const { data, error } = await authClient.listSessions();
    if (error) {
      setLoadError(error.message ?? "No se pudieron cargar tus sesiones");
      return;
    }
    const now = Date.now();
    setSessions(
      (data as UserSession[])
        .filter((s) => new Date(s.expiresAt).getTime() > now)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return null; // ProtectedRoute ya garantiza la sesion
  const { user, session: current } = data;
  const others = sessions?.filter((s) => s.token !== current.token) ?? [];

  const closeModal = () => {
    setPending(null);
    setRevokeError(null);
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    const { error } =
      pending.kind === "one"
        ? await authClient.revokeSession({ token: pending.session.token })
        : await authClient.revokeOtherSessions();
    setBusy(false);
    if (error) {
      setRevokeError(error.message ?? "No se pudo cerrar la sesión");
      return;
    }
    closeModal();
    await load();
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center gap-4 rounded-md border border-sand bg-lino p-6">
        <UserAvatar name={user.name} image={user.image} />
        <div>
          <h2 className="font-serif text-3xl font-medium text-cafe">{user.name}</h2>
          <p className="text-sm text-topo">
            {user.email}, rol <strong>{user.role ?? "user"}</strong>
          </p>
        </div>
      </div>

      {linkError && (
        <p role="alert" className="rounded bg-sand-soft p-3 text-sm text-cafe">
          {oauthErrorMessage(linkError)}
        </p>
      )}

      <LinkedAccounts />

      <div className="rounded-md border border-sand bg-lino p-6">
        <h3 className="font-serif text-2xl font-medium text-cafe">Dónde iniciaste sesión</h3>
        <p className="mb-4 text-sm text-topo">
          Si ves un dispositivo que no reconocés, o dejaste la sesión abierta en otra compu, cerrala desde acá.
        </p>

        {loadError && (
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
        )}
        {!sessions && !loadError && <p className="text-sm text-topo">Cargando sesiones...</p>}

        {sessions && (
          <ul className="flex flex-col gap-2">
            {sessions.map((s) => {
              const isCurrent = s.token === current.token;
              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded border border-sand bg-arena px-3 py-2"
                >
                  <div className="text-sm">
                    <p className="font-medium text-cafe">
                      {describeDevice(s.userAgent)}
                      {isCurrent && <span className="ml-2 text-xs font-normal text-oliva">este dispositivo</span>}
                    </p>
                    <p className="text-xs text-topo">
                      Inició {formatDate(s.createdAt)}, vence {formatDate(s.expiresAt)}
                      {s.ipAddress ? `, IP ${s.ipAddress}` : ""}
                    </p>
                  </div>
                  {/* La sesion actual se cierra con "Salir", que ademas te lleva al inicio. */}
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        setRevokeError(null);
                        setPending({ kind: "one", session: s });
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
        )}

        {others.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setRevokeError(null);
              setPending({ kind: "others" });
            }}
            className="mt-3 rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
          >
            Cerrar todas las demás sesiones
          </button>
        )}
      </div>

      <ConfirmModal
        open={pending !== null}
        danger
        busy={busy}
        error={revokeError}
        title={pending?.kind === "others" ? "Cerrar las demás sesiones" : "Cerrar sesión"}
        confirmLabel={pending?.kind === "others" ? "Cerrar las demás" : "Cerrar sesión"}
        message={
          pending?.kind === "others" ? (
            <>Se van a cerrar tus sesiones en todos los demás dispositivos. En este seguís conectado.</>
          ) : (
            <>
              Se va a cerrar tu sesión en{" "}
              <strong>{pending?.kind === "one" ? describeDevice(pending.session.userAgent) : ""}</strong>.
            </>
          )
        }
        onConfirm={confirm}
        onCancel={closeModal}
      />
    </section>
  );
};
