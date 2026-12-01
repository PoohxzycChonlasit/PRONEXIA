"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

export function DsDialog({
  open,
  ariaLabel,
  maxWidthClass = "max-w-md",
  onClose,
  preventClose = false,
  children,
}: {
  open: boolean;
  ariaLabel: string;
  maxWidthClass?: string;
  onClose?: () => void;
  preventClose?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label={ariaLabel}
      aria-modal="true"
      onCancel={(event) => {
        if (preventClose) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        onClose?.();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !preventClose) {
          onClose?.();
        }
      }}
      className={`px-dialog m-auto w-[calc(100%-2rem)] ${maxWidthClass} bg-transparent p-0 backdrop:bg-[var(--px-backdrop)]`}
    >
      <div className="px-settle w-full">{children}</div>
    </dialog>
  );
}
