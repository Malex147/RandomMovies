// GET /api/options → géneros y plataformas para los selectores del formulario.
import { connection } from "next/server";
import { toProviderOptions } from "@/lib/providers";
import { getConfigError, getGenres, getProviders, TmdbError } from "@/lib/tmdb";
import type { ApiError, OptionsResponse } from "@/lib/types";

export async function GET() {
  // Resolver en cada petición (no en el build) para no congelar un error de TMDB.
  // Los datos siguen cacheados 1 día por "use cache" en lib/tmdb.ts.
  await connection();
  const configError = getConfigError();
  if (configError) {
    return Response.json({ error: configError } satisfies ApiError, { status: 500 });
  }
  try {
    // Los logos son opcionales: si TMDB falla ahí, las plataformas salen sin logo.
    const [genres, allProviders] = await Promise.all([
      getGenres(),
      getProviders().catch(() => []),
    ]);
    const providers = toProviderOptions(allProviders);
    return Response.json({ genres, providers } satisfies OptionsResponse);
  } catch (err) {
    console.error("[api/options]", err);
    const message =
      err instanceof TmdbError ? err.message : "Error inesperado cargando las opciones.";
    return Response.json({ error: message } satisfies ApiError, { status: 502 });
  }
}
