// Campo "Póster" del formulario de peliculas. Sube la imagen apenas se elige (POST /api/uploads/poster)
// y le pasa al formulario solo la URL que devuelve el backend: en MongoDB se guarda unicamente esa URL.
// Validacion del lado del cliente (tipo y tamaño) antes de subir, igual que la del backend.
import { useRef, useState, type ChangeEvent } from "react";
import { api, getErrorMessage } from "../../lib/api";
import { Poster } from "../Poster";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_MB = 2;

interface PosterFieldProps {
  value: string | null;
  title: string; // para el texto alternativo y el recuadro sin imagen
  onChange: (url: string | null) => void;
}

export const PosterField = ({ value, title, onChange }: PosterFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;

    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("La imagen tiene que ser JPG, PNG o WebP");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`La imagen no puede pesar más de ${MAX_SIZE_MB} MB`);
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append("poster", file);
      const { data } = await api.post<{ url: string }>("/uploads/poster", body);
      onChange(data.url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const buttonClass = "rounded border border-sand px-3 py-1.5 text-sm text-cafe hover:bg-sand-soft disabled:opacity-50";

  return (
    <div className="flex flex-col gap-1 text-sm text-cafe">
      <span>Póster</span>
      <div className="flex items-start gap-4">
        <Poster url={value} title={title || "Sin póster"} className="w-24" />
        <div className="flex flex-col items-start gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED_TYPES.join(",")}
            onChange={handleFile}
            className="hidden"
          />
          <button type="button" disabled={uploading} onClick={() => inputRef.current?.click()} className={buttonClass}>
            {uploading ? "Subiendo..." : value ? "Cambiar póster" : "Subir póster"}
          </button>
          {value && !uploading && (
            <button type="button" onClick={() => onChange(null)} className={buttonClass}>
              Quitar póster
            </button>
          )}
          <span className="text-xs text-topo">JPG, PNG o WebP, hasta {MAX_SIZE_MB} MB.</span>
          {error && (
            <span role="alert" className="text-xs text-red-600">
              {error}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
