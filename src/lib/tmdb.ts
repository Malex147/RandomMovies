// Capa de datos: cliente HTTP de TMDB. Solo servidor (usa TMDB_API_TOKEN).
import "server-only";
import { cacheLife } from "next/cache";
import type { Filters, Movie, Option, Provider } from "./types";

const API_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

/** TMDB no devuelve páginas por encima de esta en /discover. */
export const MAX_DISCOVER_PAGE = 500;

/** Tipos de disponibilidad que cuentan como "está en la plataforma". */
const MONETIZATION_TYPES = "flatrate|free|ads";

/** Mínimo de votos cuando se filtra por valoración (evita notas con 2 votos). */
const MIN_VOTE_COUNT = 50;

export class TmdbError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "TmdbError";
  }
}

const MISSING_TOKEN_MESSAGE =
  "Falta la variable de entorno TMDB_API_TOKEN (en local: .env.local; en Vercel: Settings → Environments → Production → Environment Variables, y volver a desplegar).";

/**
 * Comprueba la configuración FUERA de las funciones con "use cache": en producción,
 * Next oculta el mensaje de los errores lanzados dentro de ellas.
 * Devuelve el mensaje de error, o null si está todo bien.
 */
export function getConfigError(): string | null {
  return process.env.TMDB_API_TOKEN?.trim() ? null : MISSING_TOKEN_MESSAGE;
}

const region = () => process.env.TMDB_REGION || "ES";
const language = () => process.env.TMDB_LANGUAGE || "es-ES";

async function tmdbGet<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const token = process.env.TMDB_API_TOKEN?.trim();
  if (!token) {
    throw new TmdbError(MISSING_TOKEN_MESSAGE);
  }

  const url = new URL(API_BASE + path);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  // Se acepta tanto la "API Key" v3 (32 hex, va en la query) como el
  // "API Read Access Token" v4 (JWT, va en la cabecera Authorization).
  const headers: Record<string, string> = { Accept: "application/json" };
  if (/^[0-9a-f]{32}$/i.test(token)) {
    url.searchParams.set("api_key", token);
  } else {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new TmdbError(`TMDB respondió ${res.status} en ${path}`, res.status);
  }
  return res.json() as Promise<T>;
}

const imageUrl = (path: string | null | undefined, size: string) =>
  path ? `${IMAGE_BASE}/${size}${path}` : null;

// ---------------------------------------------------------------------------
// Respuestas crudas de TMDB (solo los campos que usamos)
// ---------------------------------------------------------------------------

interface RawGenre {
  id: number;
  name: string;
}

interface RawProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
  display_priorities?: Record<string, number>;
}

interface RawDiscoverMovie {
  id: number;
}

export interface DiscoverPage {
  page: number;
  totalPages: number;
  totalResults: number;
  movieIds: number[];
}

interface RawMovieDetail {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  release_date: string;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
  genres: RawGenre[];
  poster_path: string | null;
  backdrop_path: string | null;
  "watch/providers"?: {
    results: Record<
      string,
      { link?: string; flatrate?: RawProvider[]; free?: RawProvider[]; ads?: RawProvider[] }
    >;
  };
}

// ---------------------------------------------------------------------------
// Catálogos (cambian poco → caché de días)
// ---------------------------------------------------------------------------

export async function getGenres(): Promise<Option[]> {
  "use cache";
  cacheLife("days");

  const data = await tmdbGet<{ genres: RawGenre[] }>("/genre/movie/list", {
    language: language(),
  });
  return data.genres
    .map((g) => ({ id: g.id, name: g.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/**
 * Todas las plataformas de TMDB (solo se usa para sacar logos).
 * Se pide SIN `watch_region`: con `watch_region=ES` TMDB devolvía una lista vacía
 * (dic. 2026), aunque /discover y el detalle de cada peli sí funcionan para ES.
 */
export async function getProviders(): Promise<Option[]> {
  "use cache";
  cacheLife("days");

  const data = await tmdbGet<{ results: RawProvider[] }>("/watch/providers/movie", {
    language: language(),
  });
  return data.results.map((p) => ({
    id: p.provider_id,
    name: p.provider_name,
    logoUrl: imageUrl(p.logo_path, "w92") ?? undefined,
  }));
}

// ---------------------------------------------------------------------------
// Búsqueda y detalle
// ---------------------------------------------------------------------------

/** Traduce nuestros filtros a parámetros de /discover/movie. */
export function buildDiscoverParams(filters: Filters): Record<string, string> {
  const params: Record<string, string> = {
    include_adult: "false",
    include_video: "false",
    language: language(),
    sort_by: "popularity.desc",
  };

  // "|" = OR en TMDB ("," sería AND)
  if (filters.genres.length > 0) {
    params.with_genres = filters.genres.join("|");
  }
  // Excluye las pelis que tengan cualquiera de estos géneros
  if (filters.excludedGenres.length > 0) {
    params.without_genres = filters.excludedGenres.join(",");
  }
  if (filters.providers.length > 0) {
    params.with_watch_providers = filters.providers.join("|");
    params.watch_region = region();
    params.with_watch_monetization_types = MONETIZATION_TYPES;
  }
  if (filters.maxRuntime !== undefined) {
    params["with_runtime.lte"] = String(filters.maxRuntime);
    params["with_runtime.gte"] = "1"; // excluir pelis sin duración conocida
  }
  if (filters.minRating !== undefined) {
    params["vote_average.gte"] = String(filters.minRating);
    params["vote_count.gte"] = String(MIN_VOTE_COUNT);
  }
  return params;
}

export async function discoverMovies(filters: Filters, page: number): Promise<DiscoverPage> {
  "use cache";
  cacheLife("hours");

  const data = await tmdbGet<{
    page: number;
    total_pages: number;
    total_results: number;
    results: RawDiscoverMovie[];
  }>("/discover/movie", { ...buildDiscoverParams(filters), page: String(page) });

  return {
    page: data.page,
    totalPages: data.total_pages,
    totalResults: data.total_results,
    movieIds: data.results.map((m) => m.id),
  };
}

export async function getMovie(id: number): Promise<Movie> {
  "use cache";
  cacheLife("days");

  const raw = await tmdbGet<RawMovieDetail>(`/movie/${id}`, {
    language: language(),
    append_to_response: "watch/providers",
  });

  const regional = raw["watch/providers"]?.results?.[region()];
  const seen = new Set<number>();
  const providers: Provider[] = [];
  for (const p of [...(regional?.flatrate ?? []), ...(regional?.free ?? []), ...(regional?.ads ?? [])]) {
    if (seen.has(p.provider_id)) continue;
    seen.add(p.provider_id);
    providers.push({
      id: p.provider_id,
      name: p.provider_name,
      logoUrl: imageUrl(p.logo_path, "w92"),
    });
  }

  const year = raw.release_date ? Number(raw.release_date.slice(0, 4)) : NaN;

  return {
    id: raw.id,
    title: raw.title,
    originalTitle: raw.original_title,
    overview: raw.overview,
    year: Number.isFinite(year) ? year : null,
    runtime: raw.runtime || null,
    rating: Math.round(raw.vote_average * 10) / 10,
    voteCount: raw.vote_count,
    genres: raw.genres.map((g) => ({ id: g.id, name: g.name })),
    posterUrl: imageUrl(raw.poster_path, "w500"),
    backdropUrl: imageUrl(raw.backdrop_path, "w1280"),
    providers,
    watchUrl: regional?.link ?? null,
    tmdbUrl: `https://www.themoviedb.org/movie/${raw.id}`,
  };
}
