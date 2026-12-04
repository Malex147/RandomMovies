import { MoviePicker } from "@/components/MoviePicker";

export default function Home() {
  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <header className="mb-10 max-w-2xl">
          <h1 className="font-display text-6xl leading-[0.9] font-black tracking-tight text-ticket sm:text-8xl">
            ¿Qué vemos hoy?
          </h1>
          <p className="mt-4 text-lg text-mauve">
            Dinos qué te apetece y te proponemos una película al azar. Si no te convence, pide
            otra.
          </p>
        </header>

        <MoviePicker />
      </main>

      <footer className="border-t border-velvet-3 px-5 py-6 text-xs text-mauve sm:px-8">
        <p className="mx-auto max-w-6xl">
          This product uses the TMDB API but is not endorsed or certified by TMDB. Datos de
          películas de{" "}
          <a href="https://www.themoviedb.org" className="underline underline-offset-2">
            TMDB
          </a>{" "}
          y de plataformas de{" "}
          <a href="https://www.justwatch.com" className="underline underline-offset-2">
            JustWatch
          </a>
          .
        </p>
      </footer>
    </>
  );
}
