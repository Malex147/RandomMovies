"use client";

import Image from "next/image";

export interface Chip<T> {
  value: T;
  label: string;
  logoUrl?: string;
}

/** off = sin marcar; on = incluido; excluded = descartado (solo géneros). */
export type ChipState = "off" | "on" | "excluded";

interface ChipGroupProps<T> {
  legend: string;
  hint?: string;
  chips: Chip<T>[];
  stateOf: (value: T) => ChipState;
  onToggle: (value: T) => void;
}

const STATE_CLASSES: Record<ChipState, string> = {
  off: "border-velvet-3 bg-velvet text-ticket/85 hover:border-mauve hover:text-ticket",
  on: "border-brass bg-brass font-semibold text-ink",
  excluded: "border-reject bg-reject font-semibold text-ticket line-through decoration-2",
};

const STATE_SUFFIX: Record<ChipState, string> = {
  off: "",
  on: ", incluido",
  excluded: ", excluido",
};

/** Grupo de botones conmutables. Sirve para selección única, múltiple o de tres estados. */
export function ChipGroup<T>({ legend, hint, chips, stateOf, onToggle }: ChipGroupProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-baseline justify-between gap-2">
        <span className="font-display text-xl font-bold tracking-wide text-ticket">{legend}</span>
        {hint && <span className="text-right text-xs text-mauve">{hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => {
          const state = stateOf(chip.value);
          return (
            <button
              key={String(chip.value)}
              type="button"
              aria-pressed={state !== "off"}
              onClick={() => onToggle(chip.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                STATE_CLASSES[state]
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
              {STATE_SUFFIX[state] && <span className="sr-only">{STATE_SUFFIX[state]}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
