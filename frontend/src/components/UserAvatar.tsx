// Foto del usuario en el encabezado. Con Google o GitHub, Better Auth guarda la foto del perfil en user.image.
// Sin foto (registro con email) o si no carga, muestra las iniciales.
import { useState } from "react";

interface UserAvatarProps {
  name: string;
  image?: string | null;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");

export const UserAvatar = ({ name, image }: UserAvatarProps) => {
  const [failed, setFailed] = useState(false);

  if (image && !failed) {
    return (
      <img
        src={image}
        alt=""
        // Las fotos de Google (lh3.googleusercontent.com) a veces no cargan si se manda el Referer.
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-7 w-7 rounded-full border border-sand object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 items-center justify-center rounded-full bg-sand-soft text-xs font-medium text-cafe"
    >
      {initials(name) || "?"}
    </span>
  );
};
