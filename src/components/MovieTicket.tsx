import Image from "next/image";
import type { Movie } from "@/lib/types";

function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const formatNumber = (n: number) => n.toLocaleString("es-ES");

/** La película elegida, como una entrada de cine: póster en la matriz, datos en el cuerpo. */
export function MovieTicket({ movie }: { movie: Movie }) {
  const showOriginal =
    movie.originalTitle && movie.originalTitle.toLowerCase() !== movie.title.toLowerCase();

  return (
    <article className="ticket ticket-print" aria-labelledby="movie-title">
      <div className="ticket-stub p-3 sm:p-4">
        <div className="relative mx-auto aspect-[2/3] w-full max-w-[220px] overflow-hidden rounded-sm bg-ticket-shade">
          {movie.posterUrl ? (
            <Image
              src={movie.posterUrl}
              alt={`Póster de ${movie.title}`}
              fill
              sizes="(max-width: 640px) 220px, 260px"
              className="object-cover"
              priority
            />
          ) : (
            <div className="flex h-full items-center justify-center p-4 text-center font-display text-2xl font-bold text-ink/50">
              Sin póster
            </div>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-7">
        <header>
          <h2
            id="movie-title"
            className="font-display text-4xl leading-[0.95] font-extrabold text-balance sm:text-5xl"
          >
            {movie.title}
          </h2>
          {showOriginal && <p className="mt-1 text-sm text-ink/70">{movie.originalTitle}</p>}
        </header>

        <dl className="flex flex-wrap gap-x-8 gap-y-3 border-y border-ink/20 py-3">
          <div>
            <dt className="text-xs text-ink/65">Año</dt>
            <dd className="font-display text-2xl font-bold whitespace-nowrap">
              {movie.year ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink/65">Duración</dt>
            <dd className="font-display text-2xl font-bold whitespace-nowrap">
              {movie.runtime ? formatRuntime(movie.runtime) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink/65">
              Nota TMDB ({formatNumber(movie.voteCount)} votos)
            </dt>
            <dd className="font-display text-2xl font-bold whitespace-nowrap">
              {movie.rating.toLocaleString("es-ES", { minimumFractionDigits: 1 })}
            </dd>
          </div>
        </dl>

        {movie.genres.length > 0 && (
          <p className="text-sm font-semibold">{movie.genres.map((g) => g.name).join(", ")}</p>
        )}

        {movie.overview ? (
          <p className="max-w-[62ch] leading-relaxed text-ink/90">{movie.overview}</p>
        ) : (
          <p className="text-ink/65">No hay sinopsis en español.</p>
        )}

        <div>
          <h3 className="mb-2 text-xs text-ink/65">Disponible en</h3>
          {movie.providers.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {movie.providers.map((p) => (
                <li
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink py-1 pr-3 pl-1 text-sm text-ticket"
                >
                  {p.logoUrl && (
                    <Image src={p.logoUrl} alt="" width={22} height={22} className="rounded-full" />
                  )}
                  {p.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/75">
              No está en ninguna de las plataformas principales ahora mismo.
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm font-semibold">
          {movie.watchUrl && (
            <a
              href={movie.watchUrl}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
            >
              Ver todas las opciones para verla
            </a>
          )}
          <a
            href={movie.tmdbUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
          >
            Ficha en TMDB
          </a>
        </div>
      </div>
    </article>
  );
}

/** Entrada en blanco antes de la primera búsqueda. */
export function EmptyTicket() {
  return (
    <div className="ticket opacity-90">
      <div className="ticket-stub p-3 sm:p-4">
        <div className="mx-auto aspect-[2/3] w-full max-w-[220px] rounded-sm border-2 border-dashed border-ink/25" />
      </div>
      <div className="flex flex-col justify-center gap-3 p-5 sm:p-7">
        <p className="font-display text-4xl leading-none font-extrabold sm:text-5xl">
          Tu película, aquí
        </p>
        <p className="max-w-[48ch] text-ink/80">
          Marca en los filtros lo que te apetezca, o nada si te da igual, y pulsa{" "}
          <strong>Elegir película</strong>. Si no te convence, pide otra: no se repiten.
        </p>
      </div>
    </div>
  );
}
