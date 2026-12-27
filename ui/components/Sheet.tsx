"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

export default function Sheet({ title, onClose, width, children }: {
  title: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      style={width ? ({ "--sheet": width } as React.CSSProperties) : undefined}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface px-5 py-3 sm:px-7">
          <h2 className="truncate text-lg font-semibold">{title}</h2>
          <button onClick={() => ref.current?.close()} aria-label="Close" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-sunken">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 px-5 py-6 sm:px-7">{children}</div>
      </div>
    </dialog>
  );
}
