// Ventana modal de confirmacion (consigna: "previa a toda eliminacion, con opciones para cancelar o confirmar").
// Usa el elemento <dialog> nativo con showModal(): bloquea el resto de la pagina, lleva el foco
// adentro y se cierra con Escape (que cuenta como "Cancelar").
import { useEffect, useRef, type ReactNode } from "react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean; // boton rojo para acciones que no se pueden deshacer
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal = ({
  open,
  title,
  message,
  confirmLabel,
  danger = false,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Sincroniza la prop `open` con el dialog nativo.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-modal-title"
      // Escape dispara "cancel": se trata igual que el boton Cancelar.
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-full max-w-md rounded-md border border-sand bg-lino p-6 text-cafe backdrop:bg-cafe/40"
    >
      <h3 id="confirm-modal-title" className="font-serif text-2xl font-medium">
        {title}
      </h3>
      <div className="mt-3 text-sm text-topo">{message}</div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        {/* Cancelar primero: es la opcion segura y recibe el foco al abrir. */}
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onCancel}
          className="rounded border border-sand px-4 py-2 text-sm hover:bg-sand-soft disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`rounded px-4 py-2 text-sm font-medium text-lino disabled:opacity-50 ${
            danger ? "bg-red-700 hover:bg-red-800" : "bg-cafe hover:bg-cafe-soft"
          }`}
        >
          {busy ? "Procesando..." : confirmLabel}
        </button>
      </div>
    </dialog>
  );
};
