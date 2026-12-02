// Poster de una pelicula. La imagen vive en el almacenamiento externo (Supabase Storage): aca solo llega la URL.
// Sin poster, o si la imagen no carga (link roto), muestra un recuadro neutro con el titulo.
import { useState } from "react";

interface PosterProps {
  url?: string | null;
  title: string;
  className?: string; // tamaño: lo decide quien lo usa (ancho; el alto sale de la proporcion 2:3)
  showTitle?: boolean; // en miniaturas chicas el recuadro sin imagen va vacio
}

export const Poster = ({ url, title, className = "", showTitle = true }: PosterProps) => {
  // Se guarda QUE url fallo (y no un booleano): si cambia la url, la nueva se vuelve a intentar.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(url) && failedUrl !== url;

  return (
    <div className={`aspect-[2/3] shrink-0 overflow-hidden rounded bg-sand-soft ${className}`}>
      {showImage ? (
        <img
          src={url!}
          alt={`Póster de ${title}`}
          loading="lazy"
          onError={() => setFailedUrl(url ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center p-2 text-center font-serif text-sm leading-tight text-topo">
          {showTitle && title}
        </div>
      )}
    </div>
  );
};
