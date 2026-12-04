// Plataformas principales en España. TMDB devuelve ~100 (tiendas de alquiler,
// canales de Amazon, variantes "with Ads"...): solo mostramos estas y agrupamos
// sus variantes bajo la principal.
import type { Option, Provider } from "./types";

export interface MainProvider {
  /** ID de TMDB de la plataforma principal. */
  id: number;
  /** Nombre a mostrar. */
  name: string;
  /** IDs de TMDB de variantes que cuentan como esta plataforma. */
  aliases: number[];
}

export const MAIN_PROVIDERS: MainProvider[] = [
  { id: 8, name: "Netflix", aliases: [1796] }, // Netflix Standard with Ads
  { id: 119, name: "Prime Video", aliases: [2100] }, // Amazon Prime Video with Ads
  { id: 337, name: "Disney+", aliases: [] },
  { id: 1899, name: "HBO Max", aliases: [1825] }, // HBO Max Amazon Channel
  { id: 2241, name: "Movistar Plus+", aliases: [149] }, // Movistar Plus+ Ficción Total
  { id: 350, name: "Apple TV", aliases: [] },
  { id: 63, name: "Filmin", aliases: [64] }, // Filmin Plus
  { id: 1773, name: "SkyShowtime", aliases: [] },
  { id: 62, name: "Atresplayer", aliases: [] },
  { id: 541, name: "RTVE Play", aliases: [] },
  { id: 11, name: "MUBI", aliases: [201] }, // MUBI Amazon Channel
  { id: 393, name: "FlixOlé", aliases: [684] }, // FlixOlé Amazon Channel
  { id: 300, name: "Pluto TV", aliases: [] },
];

/** ID de variante o principal → plataforma principal. */
const BY_ANY_ID = new Map<number, MainProvider>();
for (const p of MAIN_PROVIDERS) {
  BY_ANY_ID.set(p.id, p);
  for (const alias of p.aliases) BY_ANY_ID.set(alias, p);
}

/**
 * Opciones del selector: siempre todas las principales, en nuestro orden.
 * De la lista de TMDB solo se toma el logo; si falta, se muestran sin logo.
 */
export function toProviderOptions(all: Option[]): Option[] {
  const logos = new Map(all.map((o) => [o.id, o.logoUrl]));
  return MAIN_PROVIDERS.map((m) => ({
    id: m.id,
    name: m.name,
    logoUrl: logos.get(m.id),
  }));
}

/** Expande las plataformas elegidas con sus variantes (para filtrar en TMDB). */
export function expandProviderIds(ids: number[]): number[] {
  const result = new Set<number>();
  for (const id of ids) {
    result.add(id);
    for (const alias of BY_ANY_ID.get(id)?.aliases ?? []) result.add(alias);
  }
  return [...result];
}

/**
 * Deja solo plataformas principales, agrupando variantes y sin duplicados.
 * El logo se toma de la propia principal si aparece, si no de la variante.
 */
export function collapseProviders(providers: Provider[]): Provider[] {
  const result = new Map<number, Provider>();
  // Primero las principales, para que su logo gane al de las variantes.
  const isMain = (p: Provider) => BY_ANY_ID.get(p.id)?.id === p.id;
  const ordered = [...providers.filter(isMain), ...providers.filter((p) => !isMain(p))];
  for (const p of ordered) {
    const main = BY_ANY_ID.get(p.id);
    if (!main || result.has(main.id)) continue;
    result.set(main.id, { id: main.id, name: main.name, logoUrl: p.logoUrl });
  }
  // Mantener el orden de MAIN_PROVIDERS
  return MAIN_PROVIDERS.filter((m) => result.has(m.id)).map((m) => result.get(m.id)!);
}
