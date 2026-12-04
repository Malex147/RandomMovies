# RandomMovies

Aplicación web que devuelve **una película aleatoria** que cumple los filtros que elija el usuario.

## Filtros

Todos son opcionales. Sin seleccionar nada = sin filtro (cualquier película).

| Filtro | Tipo | Semántica |
|---|---|---|
| Géneros | chip de 3 estados (clic: incluido → excluido → nada) | Incluidos: **OR**, basta con que tenga uno. Excluidos (rojo, tachado): no puede tener **ninguno** |
| Plataformas | multiselección | **OR**: basta con que esté en una de las plataformas elegidas (región `ES`) |
| Duración máxima | número (minutos) | `runtime <= valor` |
| Valoración mínima | número (0–10) | `vote_average >= valor` |

## Stack (decidido)

- **Next.js (App Router) + React + TypeScript**. Un solo proyecto con frontend y backend.
  - Motivo: la API de películas necesita una clave secreta que **no puede ir al navegador**. Next.js permite tener el endpoint proxy (`route handler`) en el mismo repo sin montar un servidor aparte.
- **Tailwind CSS** para estilos.
- **Fuente de datos: TMDB API v3** (https://developer.themoviedb.org/docs). Gratis, tiene géneros, duración, valoración y plataformas por país (datos de JustWatch) y su endpoint `/discover/movie` soporta todos los filtros directamente.
- **Sin base de datos**: todo se consulta a TMDB en tiempo real.
- **Despliegue previsto**: Vercel (plan gratuito).
- Node 24 (ver `.nvmrc`), npm.

## Arquitectura

Arquitectura **por capas ligera** sobre las convenciones de Next.js (App Router). Nada de hexagonal, DI ni interfaces por capa: es una app pequeña.

| Capa | Dónde | Responsabilidad | Equivalente MVC |
|---|---|---|---|
| Presentación | `src/app/page.tsx`, `src/components/*` | UI, estado del formulario, llamar a `/api/*` | Vista |
| API | `src/app/api/*/route.ts` | Leer y validar query params, llamar al servicio, devolver JSON y códigos HTTP. **Sin lógica de negocio** | Controlador |
| Servicio | `src/lib/randomMovie.ts` | Lógica de elegir película aleatoria (algoritmo de abajo). Funciones puras/testeables, sin depender de Next.js | Modelo (lógica) |
| Datos | `src/lib/tmdb.ts` | Llamadas HTTP a TMDB, auth y mapeo de respuestas a tipos propios | Modelo (repositorio) |

Las dependencias van solo hacia abajo: Presentación → API → Servicio → Datos.

```
Navegador (React, client component)
   │  GET /api/random?genres=28,12&providers=8,337&maxRuntime=120&minRating=7
   ▼
Next.js route handler  (src/app/api/random/route.ts)   ← usa TMDB_API_TOKEN (servidor)
   │
   ▼
TMDB API  (/discover/movie, /genre/movie/list, /watch/providers/movie, /movie/{id})
```

Estructura:

```
src/
  app/
    page.tsx                 # Cabecera + <MoviePicker> + pie con atribución TMDB/JustWatch
    layout.tsx               # Fuentes y metadatos (lang="es")
    globals.css              # Tokens de color (Tailwind @theme) y estilos de la "entrada"
    api/
      random/route.ts        # GET → valida filtros y llama a getRandomMovie()
      options/route.ts       # GET → géneros y plataformas principales (cacheado)
  components/
    MoviePicker.tsx          # Client component: estado (filtros, peli, vistas) y llamadas a /api
    FilterPanel.tsx          # Los 4 filtros como grupos de chips (+ EMPTY_FILTERS, cycleGenre)
    ChipGroup.tsx            # Botones conmutables con estado off/on/excluded (aria-pressed + texto sr-only)
    MovieTicket.tsx          # Resultado como entrada de cine + EmptyTicket (estado inicial)
  lib/
    randomMovie.ts           # Servicio: getRandomMovie(filters, exclude). Lógica de selección.
    providers.ts             # Lista fija de plataformas principales y sus variantes.
    tmdb.ts                  # Cliente TMDB (fetch + tipos). Solo servidor (`import "server-only"`).
    filters.ts               # parseFilters / parseExclude / filtersToSearchParams. Cliente y servidor.
    types.ts                 # Tipos compartidos (Filters, Movie, Option, ApiError...)
```

## UI

- Una sola pantalla. Desktop: filtros a la izquierda, resultado a la derecha. Móvil: apilado.
- Tema "taquilla de cine": fondo terciopelo burdeos, el resultado es una **entrada de cine** (póster en la matriz, línea perforada, datos en el cuerpo). Colores en `globals.css` (`velvet`, `ticket`, `ink`, `brass`, `mauve`).
- Tipografías: *Big Shoulders* (`font-display`, títulos) e *Instrument Sans* (texto).
- Único movimiento: la entrada "se imprime" al llegar un resultado (`.ticket-print`), desactivado con `prefers-reduced-motion`.
- Botón principal: "Elegir película" → tras el primer resultado pasa a "Otra película".
- **"Otra película" no repite**: el cliente guarda los IDs ya vistos y los manda en `exclude`. Si con esos filtros ya no quedan nuevas (404), vuelve a empezar sin `exclude`.
- Textos en español, sin mayúsculas en etiquetas.

## Plataformas

Solo se muestran las principales en España (`MAIN_PROVIDERS` en `lib/providers.ts`): Netflix, Prime Video, Disney+, HBO Max, Movistar Plus+, Apple TV, Filmin, SkyShowtime, Atresplayer, RTVE Play, MUBI, FlixOlé, Pluto TV. Cada una lista sus variantes de TMDB (p. ej. Netflix 8 + "Netflix Standard with Ads" 1796):
- Al **filtrar**, se expanden con sus variantes (`expandProviderIds`).
- Al **mostrar** una peli, las variantes se agrupan en la principal y el resto se omite (`collapseProviders`).
- Para añadir una plataforma: buscar su ID en `/watch/providers/movie?watch_region=ES` y añadirla a `MAIN_PROVIDERS`.

## API

| Endpoint | Respuesta |
|---|---|
| `GET /api/options` | `200 OptionsResponse` (`{ genres, providers }`; géneros alfabéticos, solo plataformas principales) |
| `GET /api/random?genres=28,12&withoutGenres=27&providers=8,337&maxRuntime=120&minRating=7&exclude=550,13` | `200 Movie` · `400` params inválidos · `404` ningún resultado · `502` fallo de TMDB |

Los errores siempre son `{ "error": "mensaje en español" }` (`ApiError`). Todos los params de `/api/random` son opcionales; `minRating=0` equivale a sin filtro. `withoutGenres` = géneros excluidos (400 si un género está a la vez en `genres`). `exclude` = IDs de pelis ya vistas (máx. 100, los inválidos se ignoran). `Movie.providers` solo trae plataformas principales.

## Caché

`next.config.ts` tiene `cacheComponents: true` → la caché se hace con la directiva `"use cache"` + `cacheLife()` en `lib/tmdb.ts`, **no** con `fetch(..., { next: { revalidate } })` ni `export const dynamic`:
- `getGenres`, `getProviders`, `getMovie` → `cacheLife("days")`
- `discoverMovies` → `cacheLife("hours")`
- `Math.random()` siempre **fuera** de funciones cacheadas (está en el servicio).
- `/api/options` llama a `await connection()` para no prerenderizarse en el build (si TMDB fallase, se congelaría el error).
- **En producción, Next oculta el mensaje de los errores lanzados dentro de `"use cache"`** (llegan como error genérico con `digest`, y `instanceof TmdbError` falla). Por eso la configuración se valida fuera, con `getConfigError()`, al principio de cada route handler.
```

Reglas:
- `lib/tmdb.ts` y cualquier cosa que lea `TMDB_API_TOKEN` **solo** se usa desde código de servidor (route handlers / server components). Nunca prefijar la variable con `NEXT_PUBLIC_`.
- El frontend solo habla con `/api/*`, nunca con TMDB directamente (salvo las imágenes de `image.tmdb.org`, que son públicas).
- Mantenerlo simple: nada de gestores de estado globales, ORMs ni librerías innecesarias.

## Lógica de "película aleatoria"

TMDB no tiene endpoint aleatorio. Algoritmo en `getRandomMovie()` (`src/lib/randomMovie.ts`), que usa `/api/random`:

1. Construir la query de `/discover/movie` a partir de los filtros:
   - `with_genres=28|12` (`|` = OR, `,` sería AND → usar `|`)
   - `without_genres=27,10749` (excluye pelis con cualquiera de ellos; comprobado que `,` y `|` se comportan igual)
   - `with_watch_providers=8|337` + `watch_region=ES` (+ `with_watch_monetization_types=flatrate` para suscripción)
   - `with_runtime.lte=120` y `with_runtime.gte=1` (excluir pelis sin duración)
   - `vote_average.gte=7` y `vote_count.gte=50` (evitar notas con 2 votos)
   - Siempre: `include_adult=false`, `language=es-ES`
2. Pedir la página 1 → leer `total_pages` (TMDB limita a **500** páginas).
3. Elegir página aleatoria en `[1, min(total_pages, 500)]` (si es la 1, reutilizar) y barajar sus resultados.
4. Para cada candidata, pedir el detalle `/movie/{id}?append_to_response=watch/providers` y **re-comprobar los filtros** (duración, nota y géneros excluidos) con `matchesFilters()`. Devolver la primera que cumpla.
   - Motivo: **`with_runtime.lte` de TMDB no es fiable** (con máx. 95 min devuelve *Up* de 96, *WALL·E* de 98…, ~30% de fallos). La duración real solo está en el detalle.
   - Límites: hasta 3 páginas distintas y 12 detalles por petición.
5. Si no hay resultados → 404 con mensaje claro para la UI.

Géneros (`/genre/movie/list`) y plataformas (`/watch/providers/movie?watch_region=ES`) cambian poco: caché de días (ver "Caché").

Observaciones de los datos de TMDB:
- **`/watch/providers/movie?watch_region=ES` devuelve una lista vacía** (desde dic. 2026; con US o GB sí funciona). Por eso `getProviders()` pide la lista global sin región y solo se usa para los logos: las opciones salen siempre de `MAIN_PROVIDERS`, y si los logos fallan se muestran sin logo. `/discover` y el detalle de cada peli sí funcionan bien para ES.
- La lista de plataformas de TMDB trae ~100 para ES, incluidas tiendas de alquiler/compra (Apple TV Store, Rakuten…) y variantes ("Netflix Standard with Ads"). Solo filtramos `flatrate|free|ads`, así que las tiendas no sirven → usamos la lista fija de "Plataformas".
- Pelis sin traducción al español devuelven el título original (p. ej. en japonés). Decidido: se deja así.

## Variables de entorno

Definidas en `.env.local` (no se sube a git). Plantilla en `.env.example`. En Vercel hay que configurarlas a mano (Settings → Environments → Production → Environment Variables) y volver a desplegar.

- `TMDB_API_TOKEN` — vale cualquiera de las dos credenciales de TMDB: la "API Key" v3 (32 hex → se envía como `?api_key=`) o el "API Read Access Token" v4 (JWT `eyJ...` → `Authorization: Bearer`). `tmdbGet()` detecta cuál es. Ahora mismo se usa la v3.
- `TMDB_REGION` — región para plataformas (por defecto `ES`).
- `TMDB_LANGUAGE` — idioma de los textos (por defecto `es-ES`).

## Comandos

```powershell
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint
```

### Versiones

Next.js 16.5, React 19.3, Tailwind 4, ESLint 10. Esta versión de Next.js es más nueva que lo que conoce el modelo: antes de escribir código de Next, consultar la documentación incluida en `node_modules/next/dist/docs/` (ver `AGENTS.md`).

@AGENTS.md

## Requisitos legales TMDB / JustWatch

- Mostrar el logo/atribución de TMDB: "This product uses the TMDB API but is not endorsed or certified by TMDB."
- Los datos de plataformas vienen de JustWatch: hay que atribuirles ("Datos de plataformas: JustWatch").

## Estado

- [x] Decisión de stack y arquitectura
- [x] Scaffold Next.js (en la raíz del repo)
- [x] Cliente TMDB + `/api/options` + `/api/random` (probado contra TMDB real)
- [x] UI: filtros + entrada de cine + "Otra película" sin repetir (probada en desktop y móvil)
- [ ] Despliegue en Vercel
