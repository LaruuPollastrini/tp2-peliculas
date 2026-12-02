// Botones de login con GitHub y Google. Los usan Login y Register.
// OAuth: redirige al proveedor; al volver, Better Auth crea la sesion y manda al callbackURL.
// Si falla en el proveedor, vuelve a /login?error=<codigo> (ver lib/oauth-errors.ts) en vez de la
// pagina de error generica de Better Auth.
import { useEffect, useState } from "react";
import { signIn } from "../lib/auth-client";

type Provider = "github" | "google";

const LABELS: Record<Provider, string> = { github: "GitHub", google: "Google" };

interface SocialButtonsProps {
  callbackURL: string;
}

const buttonClass =
  "w-full rounded border border-sand py-2 font-medium text-cafe transition hover:bg-sand-soft disabled:cursor-wait disabled:opacity-60";

export const SocialButtons = ({ callbackURL }: SocialButtonsProps) => {
  // Mientras se pide la URL del proveedor y el navegador redirige, los botones quedan deshabilitados:
  // evita doble click (dos flujos OAuth a la vez terminan en "state_mismatch").
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Si el usuario vuelve con "atras" desde Google o GitHub, el navegador (sobre todo Safari) restaura la
  // pagina tal cual estaba desde su cache (bfcache), con el boton en "Redirigiendo...". El evento
  // pageshow con persisted=true avisa que la pagina salio de esa cache: ahi se rehabilitan los botones.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handle = async (provider: Provider) => {
    setError(null);
    setPending(provider);
    // newUserCallbackURL: la primera vez que alguien entra con el proveedor se crea su usuario (rol user).
    const { error } = await signIn.social({
      provider,
      callbackURL,
      newUserCallbackURL: callbackURL,
      errorCallbackURL: "/login",
    });
    // Si sale bien, el navegador ya se esta yendo al proveedor. Si falla antes (backend caido,
    // proveedor mal configurado), se muestra el error y se vuelven a habilitar los botones.
    if (error) {
      setError(error.message ?? `No se pudo conectar con ${LABELS[provider]}`);
      setPending(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {(["github", "google"] as const).map((provider) => (
        <button
          key={provider}
          type="button"
          disabled={pending !== null}
          onClick={() => handle(provider)}
          className={buttonClass}
        >
          {pending === provider ? `Redirigiendo a ${LABELS[provider]}...` : `Entrar con ${LABELS[provider]}`}
        </button>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};
