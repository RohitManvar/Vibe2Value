"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { label } from "@/lib/format";
import type { Facet } from "@/lib/types";

export default function FilterMenu({ name, options, selected, onChange }: {
  name: string;
  options: Facet[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const text = selected.length === 0 ? name : selected.length === 1 ? label(selected[0]) : `${name}: ${selected.length}`;

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3.5 text-[15px] ${selected.length ? "border-ink font-medium" : "border-line hover:border-muted"}`}
      >
        {text}
        <ChevronDown size={16} className="text-muted" />
      </button>
      {open && (
        <fieldset className="absolute left-0 top-full z-30 mt-1.5 max-h-80 w-60 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-xl">
          <legend className="sr-only">{name}</legend>
          {options.map((o) => (
            <label key={o.value} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-[15px] hover:bg-sunken">
              <input
                type="checkbox"
                className="size-4 accent-ink"
                checked={selected.includes(o.value)}
                onChange={() => onChange(selected.includes(o.value) ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
              />
              <span className="flex-1">{label(o.value)}</span>
              <span className="text-sm text-muted">{o.count}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
