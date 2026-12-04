"use client";

import { useEffect, useState } from "react";
import { FilterPanel } from "./FilterPanel";
import { EmptyTicket, MovieTicket } from "./MovieTicket";
import { filtersToSearchParams } from "@/lib/filters";
import type { ApiError, Filters, Movie, OptionsResponse } from "@/lib/types";

const EMPTY_FILTERS: Filters = { genres: [], providers: [] };

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "empty" };

async function readError(res: Response): Promise<string> {
  try {
    return ((await res.json()) as ApiError).error;
  } catch {
    return `Error ${res.status}`;
  }
}

export function MoviePicker() {
  const [options, setOptions] = useState<OptionsResponse | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [movie, setMovie] = useState<Movie | null>(null);
  /** IDs ya mostrados: "Otra película" no los repite. */
  const [seen, setSeen] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    fetch("/api/options")
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res));
        setOptions((await res.json()) as OptionsResponse);
      })
      .catch((err: Error) => setOptionsError(err.message));
  }, []);

  async function pickMovie() {
    setStatus({ kind: "loading" });
    try {
      let res = await fetch(`/api/random?${filtersToSearchParams(filters, seen)}`);
      let seenSoFar = seen;

      // Ya se han visto todas las que cumplen los filtros: empezar de nuevo.
      if (res.status === 404 && seen.length > 0) {
        seenSoFar = [];
        res = await fetch(`/api/random?${filtersToSearchParams(filters)}`);
      }

      if (res.status === 404) {
        setMovie(null);
        setStatus({ kind: "empty" });
        return;
      }
      if (!res.ok) {
        setStatus({ kind: "error", message: await readError(res) });
        return;
      }

      const next = (await res.json()) as Movie;
      setMovie(next);
      setSeen([...seenSoFar, next.id]);
      setStatus({ kind: "idle" });
    } catch {
      setStatus({ kind: "error", message: "No hay conexión con el servidor. Inténtalo de nuevo." });
    }
  }

  const loading = status.kind === "loading";
  const buttonLabel = loading ? "Buscando…" : movie ? "Otra película" : "Elegir película";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(320px,400px)_1fr] lg:gap-12">
      <section aria-labelledby="filters-title" className="flex flex-col gap-6">
        <h2 id="filters-title" className="sr-only">
          Filtros
        </h2>
        <FilterPanel
          options={options}
          optionsError={optionsError}
          filters={filters}
          onChange={setFilters}
        />
      </section>

      <section aria-label="Resultado" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={pickMovie}
            disabled={loading}
            className="rounded-md bg-brass px-7 py-3.5 font-display text-2xl font-extrabold tracking-wide text-ink shadow-[0_4px_0_var(--color-brass-deep)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-brass-deep)] disabled:cursor-wait disabled:opacity-70"
          >
            {buttonLabel}
          </button>
          {movie && seen.length > 1 && (
            <p className="text-sm text-mauve">
              Llevas {seen.length} propuestas; no se repiten.
            </p>
          )}
        </div>

        <div aria-live="polite">
          {status.kind === "error" && (
            <p role="alert" className="mb-4 rounded-md bg-velvet-2 px-4 py-3 text-ticket">
              {status.message}
            </p>
          )}
          {status.kind === "empty" && (
            <p className="mb-4 rounded-md bg-velvet-2 px-4 py-3 text-ticket">
              Ninguna película cumple todos esos filtros. Prueba a quitar alguno o a subir la
              duración máxima.
            </p>
          )}
        </div>

        {movie ? <MovieTicket key={movie.id} movie={movie} /> : <EmptyTicket />}
      </section>
    </div>
  );
}
