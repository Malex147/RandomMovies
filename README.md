# RandomMovies

Te recomienda una película aleatoria según los géneros, las plataformas, la duración máxima y la valoración mínima que elijas. Los datos vienen de [TMDB](https://www.themoviedb.org/).

## Puesta en marcha

1. Copia `.env.example` a `.env.local` y pon tu "API Key" o tu "API Read Access Token" de TMDB en `TMDB_API_TOKEN`.
2. Instala y arranca:

```powershell
npm install
npm run dev
```

3. Abre http://localhost:3000.

Detalles de arquitectura y decisiones: ver [CLAUDE.md](CLAUDE.md).

---

This product uses the TMDB API but is not endorsed or certified by TMDB. Datos de plataformas: JustWatch.
