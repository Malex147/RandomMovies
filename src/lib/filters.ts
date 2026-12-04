// Conversión entre Filters y query string de /api/random. Compartido por cliente y servidor.
import type { Filters } from "./types";

export type ParseResult = { ok: true; filters: Filters } | { ok: false; error: string };

function parseIdList(raw: string | null, name: string): number[] | string {
  if (!raw) return [];
  const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
  const ids = parts.map(Number);
  if (ids.some((n) => !Number.isInteger(n) || n <= 0)) {
    return `"${name}" debe ser una lista de IDs separados por comas`;
  }
  return [...new Set(ids)];
}

function parseNumber(
  raw: string | null,
  name: string,
  min: number,
  max: number,
): number | undefined | string {
  if (raw === null || raw.trim() === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) {
    return `"${name}" debe ser un número entre ${min} y ${max}`;
  }
  return n;
}

/** Lee y valida los filtros de la query string. Parámetros ausentes = sin filtro. */
export function parseFilters(params: URLSearchParams): ParseResult {
  const genres = parseIdList(params.get("genres"), "genres");
  if (typeof genres === "string") return { ok: false, error: genres };

  const excludedGenres = parseIdList(params.get("withoutGenres"), "withoutGenres");
  if (typeof excludedGenres === "string") return { ok: false, error: excludedGenres };
  if (genres.some((id) => excludedGenres.includes(id))) {
    return { ok: false, error: "Un género no puede estar a la vez incluido y excluido" };
  }

  const providers = parseIdList(params.get("providers"), "providers");
  if (typeof providers === "string") return { ok: false, error: providers };

  const maxRuntime = parseNumber(params.get("maxRuntime"), "maxRuntime", 1, 1000);
  if (typeof maxRuntime === "string") return { ok: false, error: maxRuntime };

  const minRating = parseNumber(params.get("minRating"), "minRating", 0, 10);
  if (typeof minRating === "string") return { ok: false, error: minRating };

  return {
    ok: true,
    filters: {
      genres,
      excludedGenres,
      providers,
      maxRuntime: maxRuntime === undefined ? undefined : Math.floor(maxRuntime),
      // 0 equivale a "sin filtro"
      minRating: minRating === 0 ? undefined : minRating,
    },
  };
}

/** Máximo de IDs en `exclude` (acota el tamaño de la URL). */
export const MAX_EXCLUDE = 100;

/** Lee `exclude` (pelis ya vistas). Valores inválidos se ignoran: no es un filtro del usuario. */
export function parseExclude(params: URLSearchParams): number[] {
  const raw = params.get("exclude");
  if (!raw) return [];
  return raw
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(-MAX_EXCLUDE);
}

/** Construye la query string para /api/random (omite los filtros vacíos). */
export function filtersToSearchParams(filters: Filters, exclude: number[] = []): URLSearchParams {
  const params = new URLSearchParams();
  if (exclude.length > 0) params.set("exclude", exclude.slice(-MAX_EXCLUDE).join(","));
  if (filters.genres.length > 0) params.set("genres", filters.genres.join(","));
  if (filters.excludedGenres.length > 0) {
    params.set("withoutGenres", filters.excludedGenres.join(","));
  }
  if (filters.providers.length > 0) params.set("providers", filters.providers.join(","));
  if (filters.maxRuntime !== undefined) params.set("maxRuntime", String(filters.maxRuntime));
  if (filters.minRating !== undefined) params.set("minRating", String(filters.minRating));
  return params;
}
