"use client";

import Image from "next/image";

export interface Chip<T> {
  value: T;
  label: string;
  logoUrl?: string;
}

interface ChipGroupProps<T> {
  legend: string;
  hint?: string;
  chips: Chip<T>[];
  isSelected: (value: T) => boolean;
  onToggle: (value: T) => void;
}

/** Grupo de botones conmutables (aria-pressed). Sirve para selección única o múltiple. */
export function ChipGroup<T>({ legend, hint, chips, isSelected, onToggle }: ChipGroupProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-baseline justify-between gap-2">
        <span className="font-display text-xl font-bold tracking-wide text-ticket">{legend}</span>
        {hint && <span className="text-xs text-mauve">{hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => {
          const selected = isSelected(chip.value);
          return (
            <button
              key={String(chip.value)}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(chip.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                selected
                  ? "border-brass bg-brass font-semibold text-ink"
                  : "border-velvet-3 bg-velvet text-ticket/85 hover:border-mauve hover:text-ticket"
              } ${chip.logoUrl ? "pl-1.5" : ""}`}
            >
              {chip.logoUrl && (
                <Image
                  src={chip.logoUrl}
                  alt=""
                  width={20}
                  height={20}
                  className="rounded-full"
                />
              )}
              {chip.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
