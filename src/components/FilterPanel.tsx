"use client";

import { ChipGroup, type Chip, type ChipState } from "./ChipGroup";
import type { Filters, OptionsResponse } from "@/lib/types";

const RUNTIME_CHIPS: Chip<number | undefined>[] = [
  { value: undefined, label: "Sin límite" },
  { value: 90, label: "Hasta 90 min" },
  { value: 120, label: "Hasta 2 h" },
  { value: 150, label: "Hasta 2 h 30" },
];

const RATING_CHIPS: Chip<number | undefined>[] = [
  { value: undefined, label: "Cualquiera" },
  { value: 6, label: "6 o más" },
  { value: 7, label: "7 o más" },
  { value: 8, label: "8 o más" },
];

export const EMPTY_FILTERS: Filters = { genres: [], excludedGenres: [], providers: [] };

const toggle = (list: number[], id: number) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

const onOff = (selected: boolean): ChipState => (selected ? "on" : "off");

/** Géneros: sin marcar → incluido → excluido → sin marcar. */
function cycleGenre(filters: Filters, id: number): Filters {
  if (filters.genres.includes(id)) {
    return {
      ...filters,
      genres: filters.genres.filter((g) => g !== id),
      excludedGenres: [...filters.excludedGenres, id],
    };
  }
  if (filters.excludedGenres.includes(id)) {
    return { ...filters, excludedGenres: filters.excludedGenres.filter((g) => g !== id) };
  }
  return { ...filters, genres: [...filters.genres, id] };
}

interface FilterPanelProps {
  options: OptionsResponse | null;
  optionsError: string | null;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export function FilterPanel({ options, optionsError, filters, onChange }: FilterPanelProps) {
  const hasFilters =
    filters.genres.length > 0 ||
    filters.excludedGenres.length > 0 ||
    filters.providers.length > 0 ||
    filters.maxRuntime !== undefined ||
    filters.minRating !== undefined;

  return (
    <div className="flex flex-col gap-6">
      {optionsError && (
        <p role="alert" className="rounded-md bg-velvet px-3 py-2 text-sm text-ticket">
          No se han podido cargar los géneros y plataformas: {optionsError}
        </p>
      )}

      {!options && !optionsError && (
        <p className="text-sm text-mauve" aria-live="polite">
          Cargando géneros y plataformas…
        </p>
      )}

      {options && (
        <>
          <ChipGroup
            legend="Géneros"
            hint="Un clic: vale con que tenga uno. Otro clic: que no lo tenga"
            chips={options.genres.map((g) => ({ value: g.id, label: g.name }))}
            stateOf={(id) =>
              filters.genres.includes(id)
                ? "on"
                : filters.excludedGenres.includes(id)
                  ? "excluded"
                  : "off"
            }
            onToggle={(id) => onChange(cycleGenre(filters, id))}
          />
          <ChipGroup
            legend="Plataformas"
            hint="Vale con que esté en una"
            chips={options.providers.map((p) => ({
              value: p.id,
              label: p.name,
              logoUrl: p.logoUrl,
            }))}
            stateOf={(id) => onOff(filters.providers.includes(id))}
            onToggle={(id) => onChange({ ...filters, providers: toggle(filters.providers, id) })}
          />
        </>
      )}

      <ChipGroup
        legend="Duración"
        chips={RUNTIME_CHIPS}
        stateOf={(v) => onOff(filters.maxRuntime === v)}
        onToggle={(v) => onChange({ ...filters, maxRuntime: v })}
      />
      <ChipGroup
        legend="Nota mínima"
        hint="Sobre 10, en TMDB"
        chips={RATING_CHIPS}
        stateOf={(v) => onOff(filters.minRating === v)}
        onToggle={(v) => onChange({ ...filters, minRating: v })}
      />

      {hasFilters && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="self-start text-sm text-mauve underline decoration-velvet-3 underline-offset-4 hover:text-ticket"
        >
          Quitar todos los filtros
        </button>
      )}
    </div>
  );
}
