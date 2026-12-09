import "server-only";
import { geoPath } from "d3-geo";
import type { FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import worldRegions from "@/data/regions-world.json";
import usStates from "@/data/us-states-world.json";
import world from "@/data/world-110m.json";
import { worldProjection } from "@/lib/map-projection";
import { isRegionCountry } from "@/lib/regions";
import type { CountryStatus } from "@/lib/types";

/**
 * The world map as a standalone SVG string, for images rendered on the server
 * (share cards). Same projection and regions treatment (US states, Canadian provinces, ...) as the in-app map, with
 * colors baked in since there's no CSS here: the light theme's by default, or DARK_MAP_COLORS.
 */

export const MAP_W = 960;

export type MapColors = typeof LIGHT_MAP_COLORS;

const LIGHT_MAP_COLORS = {
  visited: "#10b981",
  wishlist: "#f97316",
  land: "#d6e6f2",
  border: "#ffffff",
  // A region with no status of its own inside a marked country: 45% of the country's color over land.
  visitedTint: "#7dd2bf",
  wishlistTint: "#e6b28f",
  marker: "#0369a1",
};

/** The dark theme's map colors (globals.css .dark), as hex since the image renderer has no oklch. */
export const DARK_MAP_COLORS: MapColors = {
  visited: "#36a67e",
  wishlist: "#f2995e",
  land: "#22344f",
  border: "#13213a",
  visitedTint: "#3d8468",
  wishlistTint: "#bf7b54",
  marker: "#9cc0ff",
};

const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
const fc = feature(topo, topo.objects.countries) as FeatureCollection<Geometry>;
// Size the SVG to the map's own shape (about 2.3 : 1) instead of a fixed frame.
const fitted = worldProjection().fitWidth(MAP_W - 8, fc);
const [[, top], [, bottom]] = geoPath(fitted).bounds(fc);
export const MAP_H = Math.ceil(bottom - top) + 8;

/** Size of the map image inside a share card: as wide as `maxWidth`, but never taller than `maxHeight`. */
export function mapImageSize(maxWidth: number, maxHeight: number) {
  const width = Math.min(maxWidth, Math.floor((maxHeight * MAP_W) / MAP_H));
  return { width, height: Math.round((width * MAP_H) / MAP_W) };
}
const projection = fitted.fitExtent([[4, 4], [MAP_W - 4, MAP_H - 4]], fc);
// One decimal is plenty at share-card size and keeps the SVG small.
const path = geoPath(projection).digits(1);

const COUNTRY_SHAPES = fc.features.filter((f) => !isRegionCountry(String(f.id))).map((f) => ({ code: String(f.id), d: path(f) ?? "" }));
const usTopo = usStates as unknown as Topology<{ states: GeometryCollection }>;
const regionsTopo = worldRegions as unknown as Topology<{ regions: GeometryCollection }>;
const REGION_SHAPES = [
  ...(feature(usTopo, usTopo.objects.states) as FeatureCollection<Geometry>).features,
  ...(feature(regionsTopo, regionsTopo.objects.regions) as FeatureCollection<Geometry>).features,
].map((f) => ({ code: String(f.id), country: String(f.id).slice(0, 2), d: path(f) ?? "" }));

/**
 * `marker` ([lat, lng]) adds a ring around one spot, so a small country (Tuvalu, Malta) can still be
 * found on a map this size.
 */
export function worldMapSvg(
  statuses: Record<string, CountryStatus>,
  regionStatuses: Record<string, CountryStatus> = {},
  marker?: [number, number],
  colors: MapColors = LIGHT_MAP_COLORS,
) {
  const fill = (s: CountryStatus | undefined) => (s === "visited" ? colors.visited : s === "wishlist" ? colors.wishlist : colors.land);
  const regionFill = (code: string, country: string) => {
    const own = regionStatuses[code];
    if (own) return fill(own);
    const c = statuses[country];
    return c === "visited" ? colors.visitedTint : c === "wishlist" ? colors.wishlistTint : colors.land;
  };
  const shapes = [
    ...COUNTRY_SHAPES.map(({ code, d }) => `<path d="${d}" fill="${fill(statuses[code])}"/>`),
    ...REGION_SHAPES.map(({ code, country, d }) => `<path d="${d}" fill="${regionFill(code, country)}"/>`),
  ].join("");
  const point = marker && projection([marker[1], marker[0]]);
  const ring = point ? `<circle cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="14" fill="none" stroke="${colors.marker}" stroke-width="3"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_W} ${MAP_H}" width="${MAP_W}" height="${MAP_H}"><g stroke="${colors.border}" stroke-width="0.5" stroke-linejoin="round">${shapes}</g>${ring}</svg>`;
}
