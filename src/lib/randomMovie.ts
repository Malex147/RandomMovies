// Capa de servicio: elegir una película aleatoria que cumpla los filtros.
import { collapseProviders, expandProviderIds } from "./providers";
import { discoverMovies, getMovie, MAX_DISCOVER_PAGE, type DiscoverPage } from "./tmdb";
import type { Filters, Movie } from "./types";

/** Dependencias inyectables para poder probar la lógica sin red ni Next.js. */
export interface RandomMovieDeps {
  discover: (filters: Filters, page: number) => Promise<DiscoverPage>;
  getMovie: (id: number) => Promise<Movie>;
  /** Devuelve un número en [0, 1). */
  random: () => number;
}

const defaultDeps: RandomMovieDeps = {
  discover: discoverMovies,
  getMovie,
  random: Math.random,
};

/** Páginas aleatorias distintas a probar antes de rendirse. */
const MAX_PAGE_ATTEMPTS = 3;
/** Detalles de película a pedir como máximo por petición (acota la latencia). */
const MAX_DETAIL_LOOKUPS = 12;

/** Entero aleatorio en [min, max]. */
export function randomInt(min: number, max: number, random: () => number = Math.random): number {
  return min + Math.floor(random() * (max - min + 1));
}

/** Copia barajada (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i, random);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Comprueba los filtros contra el detalle real de la película.
 * Necesario porque el filtro `with_runtime.lte` de /discover no es fiable
 * (devuelve pelis más largas que el máximo).
 */
export function matchesFilters(movie: Movie, filters: Filters): boolean {
  if (filters.maxRuntime !== undefined) {
    if (movie.runtime === null || movie.runtime > filters.maxRuntime) return false;
  }
  if (filters.minRating !== undefined && movie.rating < filters.minRating) {
    return false;
  }
  if (movie.genres.some((g) => filters.excludedGenres.includes(g.id))) {
    return false;
  }
  return true;
}

/**
 * Devuelve una película aleatoria que cumple los filtros, o `null` si no hay ninguna.
 *
 * TMDB no tiene endpoint aleatorio: se pide la página 1 para saber cuántas páginas
 * hay, se elige una al azar (máx. 500, límite de TMDB) y dentro de ella se prueban
 * candidatas en orden aleatorio hasta encontrar una que cumpla los filtros de verdad.
 *
 * @param exclude IDs de pelis ya vistas, para que "otra" no repita.
 */
export async function getRandomMovie(
  userFilters: Filters,
  exclude: number[] = [],
  deps: RandomMovieDeps = defaultDeps,
): Promise<Movie | null> {
  // Elegir "Netflix" también debe encontrar pelis que TMDB tiene en "Netflix with Ads", etc.
  const filters: Filters = {
    ...userFilters,
    providers: expandProviderIds(userFilters.providers),
  };
  const excluded = new Set(exclude);

  const first = await deps.discover(filters, 1);
  const lastPage = Math.min(first.totalPages, MAX_DISCOVER_PAGE);
  if (lastPage < 1 || first.movieIds.length === 0) {
    return null;
  }

  const triedPages = new Set<number>();
  let lookups = 0;

  for (let attempt = 0; attempt < MAX_PAGE_ATTEMPTS && triedPages.size < lastPage; attempt++) {
    let pageNumber: number;
    do {
      pageNumber = randomInt(1, lastPage, deps.random);
    } while (triedPages.has(pageNumber));
    triedPages.add(pageNumber);

    const ids =
      pageNumber === 1 ? first.movieIds : (await deps.discover(filters, pageNumber)).movieIds;

    const candidates = ids.filter((id) => !excluded.has(id));
    for (const id of shuffle(candidates, deps.random)) {
      if (lookups >= MAX_DETAIL_LOOKUPS) return null;
      lookups++;
      const movie = await deps.getMovie(id);
      if (matchesFilters(movie, filters)) {
        return { ...movie, providers: collapseProviders(movie.providers) };
      }
    }
  }
  return null;
}
