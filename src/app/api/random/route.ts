// GET /api/random?genres=28,12&providers=8,337&maxRuntime=120&minRating=7&exclude=550,13
// Todos los parámetros son opcionales. `exclude` = IDs ya vistos (para "otra película").
import type { NextRequest } from "next/server";
import { parseExclude, parseFilters } from "@/lib/filters";
import { getRandomMovie } from "@/lib/randomMovie";
import { getConfigError, TmdbError } from "@/lib/tmdb";
import type { ApiError, Movie } from "@/lib/types";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const configError = getConfigError();
  if (configError) {
    return Response.json({ error: configError } satisfies ApiError, { status: 500 });
  }

  const params = request.nextUrl.searchParams;
  const parsed = parseFilters(params);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error } satisfies ApiError, { status: 400 });
  }

  try {
    const movie = await getRandomMovie(parsed.filters, parseExclude(params));
    if (!movie) {
      return Response.json(
        { error: "No hay ninguna película que cumpla esos filtros." } satisfies ApiError,
        { status: 404, headers: noStore },
      );
    }
    return Response.json(movie satisfies Movie, { headers: noStore });
  } catch (err) {
    console.error("[api/random]", err);
    const message =
      err instanceof TmdbError ? err.message : "Error inesperado buscando la película.";
    return Response.json({ error: message } satisfies ApiError, { status: 502 });
  }
}
