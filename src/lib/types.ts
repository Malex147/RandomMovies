// Tipos compartidos entre frontend y backend. Sin dependencias de servidor.

/** Filtros de búsqueda. Un campo vacío/undefined significa "sin filtro". */
export interface Filters {
  /** IDs de género de TMDB. OR: basta con que la peli tenga uno. */
  genres: number[];
  /** IDs de género excluidos: la peli no puede tener ninguno. */
  excludedGenres: number[];
  /** IDs de plataforma (watch provider) de TMDB. OR: basta con una. */
  providers: number[];
  /** Duración máxima en minutos. */
  maxRuntime?: number;
  /** Valoración mínima (0–10). */
  minRating?: number;
}

/** Opción de un selector (género o plataforma). */
export interface Option {
  id: number;
  name: string;
  /** Solo plataformas: URL del logo. */
  logoUrl?: string;
}

export interface OptionsResponse {
  genres: Option[];
  providers: Option[];
}

export interface Provider {
  id: number;
  name: string;
  logoUrl: string | null;
}

export interface Movie {
  id: number;
  title: string;
  originalTitle: string;
  overview: string;
  /** Año de estreno, si se conoce. */
  year: number | null;
  /** Duración en minutos, si se conoce. */
  runtime: number | null;
  rating: number;
  voteCount: number;
  genres: Option[];
  posterUrl: string | null;
  backdropUrl: string | null;
  /** Plataformas de suscripción/gratis en la región configurada. */
  providers: Provider[];
  /** Página de TMDB con enlaces para ver la peli (datos de JustWatch). */
  watchUrl: string | null;
  tmdbUrl: string;
}

/** Cuerpo de las respuestas de error de /api/*. */
export interface ApiError {
  error: string;
}
