# RandomMovies

Aplicación web que devuelve **una película aleatoria** que cumple los filtros que elija el usuario.

## Filtros

Todos son opcionales. Sin seleccionar nada = sin filtro (cualquier película).

| Filtro | Tipo | Semántica |
|---|---|---|
| Géneros | multiselección | **OR**: basta con que la peli tenga uno de los géneros elegidos |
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

Estructura objetivo:

```
src/
  app/
    page.tsx                 # Página principal: formulario + resultado
    layout.tsx
    api/
      random/route.ts        # GET → valida filtros y llama a getRandomMovie()
      options/route.ts       # GET → géneros y plataformas disponibles (cacheado)
  components/                # FilterForm, MovieCard, MultiSelect...
  lib/
    randomMovie.ts           # Servicio: getRandomMovie(filters). Lógica de selección aleatoria.
    tmdb.ts                  # Cliente TMDB (fetch + tipos). Solo se importa en servidor.
    types.ts                 # Tipos compartidos (Filters, Movie, Option)
```

Reglas:
- `lib/tmdb.ts` y cualquier cosa que lea `TMDB_API_TOKEN` **solo** se usa desde código de servidor (route handlers / server components). Nunca prefijar la variable con `NEXT_PUBLIC_`.
- El frontend solo habla con `/api/*`, nunca con TMDB directamente (salvo las imágenes de `image.tmdb.org`, que son públicas).
- Mantenerlo simple: nada de gestores de estado globales, ORMs ni librerías innecesarias.

## Lógica de "película aleatoria"

TMDB no tiene endpoint aleatorio. Algoritmo en `getRandomMovie()` (`src/lib/randomMovie.ts`), que usa `/api/random`:

1. Construir la query de `/discover/movie` a partir de los filtros:
   - `with_genres=28|12` (`|` = OR, `,` sería AND → usar `|`)
   - `with_watch_providers=8|337` + `watch_region=ES` (+ `with_watch_monetization_types=flatrate` para suscripción)
   - `with_runtime.lte=120` y `with_runtime.gte=1` (excluir pelis sin duración)
   - `vote_average.gte=7` y `vote_count.gte=50` (evitar notas con 2 votos)
   - Siempre: `include_adult=false`, `language=es-ES`
2. Pedir la página 1 → leer `total_pages` (TMDB limita a **500** páginas).
3. Elegir página aleatoria en `[1, min(total_pages, 500)]`, pedirla (si es la 1, reutilizar) y elegir un resultado aleatorio.
4. Pedir el detalle `/movie/{id}?append_to_response=watch/providers` para mostrar duración y plataformas en ES.
5. Si no hay resultados → responder 404 con mensaje claro para la UI.

Géneros (`/genre/movie/list?language=es-ES`) y plataformas (`/watch/providers/movie?watch_region=ES`) cambian poco: cachear con `next: { revalidate: 86400 }`.

## Variables de entorno

Definidas en `.env.local` (no se sube a git). Plantilla en `.env.example`.

- `TMDB_API_TOKEN` — "API Read Access Token" (v4) de TMDB, se envía como `Authorization: Bearer <token>`.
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
- [ ] Cliente TMDB + `/api/options` + `/api/random`
- [ ] UI: formulario de filtros + tarjeta de película + botón "otra"
- [ ] Despliegue en Vercel
