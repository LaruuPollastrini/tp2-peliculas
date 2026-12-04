// Cuentas vinculadas (pagina Mi cuenta): con que se puede iniciar sesion este usuario.
// Opcional "login con Google": ademas de entrar con Google, un usuario creado con email y contraseña
// puede VINCULAR su cuenta de Google o GitHub (y despues entrar con cualquiera de las dos).
//   - authClient.listAccounts()   -> metodos vinculados ("credential" = email y contraseña)
//   - authClient.linkSocial()     -> redirige al proveedor y, al volver, queda vinculado
//   - authClient.unlinkAccount()  -> lo desvincula (Better Auth no deja quitar el ultimo metodo)
import { useCallback, useEffect, useState } from "react";
import { authClient } from "../lib/auth-client";
import { ConfirmModal } from "./ConfirmModal";

type Provider = "google" | "github";

interface LinkedAccount {
  id: string;
  providerId: string; // "credential", "google", "github"
  accountId: string;
  createdAt: string | Date;
}

const LABELS: Record<string, string> = {
  credential: "Email y contraseña",
  google: "Google",
  github: "GitHub",
};

const SOCIAL: Provider[] = ["google", "github"];

const buttonClass = "rounded border border-sand px-3 py-1 text-sm text-cafe hover:bg-sand-soft disabled:opacity-50";

export const LinkedAccounts = () => {
  const [accounts, setAccounts] = useState<LinkedAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [linking, setLinking] = useState<Provider | null>(null);
  const [toUnlink, setToUnlink] = useState<LinkedAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await authClient.listAccounts();
    if (error) setError(error.message ?? "No se pudieron cargar tus cuentas vinculadas");
    else setAccounts(data as LinkedAccount[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Igual que en el login: si se vuelve con "atras" desde el proveedor, el boton no queda trabado.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setLinking(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const link = async (provider: Provider) => {
    setError(null);
    setLinking(provider);
    // Vuelve a /cuenta; si el proveedor falla, a /cuenta?error=<codigo> (lo muestra la pagina).
    const { error } = await authClient.linkSocial({ provider, callbackURL: "/cuenta", errorCallbackURL: "/cuenta" });
    if (error) {
      setError(error.message ?? `No se pudo conectar con ${LABELS[provider]}`);
      setLinking(null);
    }
  };

  const confirmUnlink = async () => {
    if (!toUnlink) return;
    setBusy(true);
    // En esta version de Better Auth, accountId es el id de la cuenta en NUESTRA base (account.id),
    // no el id del usuario en GitHub/Google (account.accountId).
    const { error } = await authClient.unlinkAccount({ accountId: toUnlink.id });
    setBusy(false);
    if (error) {
      setUnlinkError(error.message ?? "No se pudo desvincular la cuenta");
      return;
    }
    setToUnlink(null);
    await load();
  };

  const linked = new Set(accounts?.map((a) => a.providerId));
  const onlyOne = (accounts?.length ?? 0) <= 1;

  return (
    <div className="rounded-md border border-sand bg-lino p-6">
      <h3 className="font-serif text-2xl font-medium text-cafe">Cómo iniciás sesión</h3>
      <p className="mb-4 text-sm text-topo">
        Vinculá Google o GitHub para entrar con un click. Siempre tiene que quedar al menos un método.
      </p>

      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}
      {!accounts && !error && <p className="text-sm text-topo">Cargando...</p>}

      {accounts && (
        <ul className="flex flex-col gap-2">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded border border-sand bg-arena px-3 py-2"
            >
              <span className="text-sm font-medium text-cafe">{LABELS[account.providerId] ?? account.providerId}</span>
              {/* Con un solo metodo no se ofrece desvincular: el usuario no podria volver a entrar. */}
              {!onlyOne && account.providerId !== "credential" && (
                <button
                  type="button"
                  onClick={() => {
                    setUnlinkError(null);
                    setToUnlink(account);
                  }}
                  className="rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
                >
                  Desvincular
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {accounts && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SOCIAL.filter((provider) => !linked.has(provider)).map((provider) => (
            <button
              key={provider}
              type="button"
              disabled={linking !== null}
              onClick={() => link(provider)}
              className={buttonClass}
            >
              {linking === provider ? `Redirigiendo a ${LABELS[provider]}...` : `Vincular ${LABELS[provider]}`}
            </button>
          ))}
        </div>
      )}

      <ConfirmModal
        open={toUnlink !== null}
        danger
        busy={busy}
        error={unlinkError}
        title="Desvincular cuenta"
        confirmLabel="Desvincular"
        message={
          <>
            Ya no vas a poder entrar con <strong>{toUnlink ? LABELS[toUnlink.providerId] : ""}</strong>. Podés volver a
            vincularla cuando quieras.
          </>
        }
        onConfirm={confirmUnlink}
        onCancel={() => setToUnlink(null)}
      />
    </div>
  );
};
