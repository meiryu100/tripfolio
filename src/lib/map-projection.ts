import { geoProjection } from "d3-geo";

/**
 * The world map's projection: Miller cylindrical.
 *
 * Meridians are vertical and parallels horizontal (like the USA-only map), and the
 * polar regions are stretched less than in Mercator, so Europe comes out bigger and
 * Africa smaller than in Natural Earth: it looks like a regular wall map.
 */

function millerRaw(lambda: number, phi: number): [number, number] {
  return [lambda, 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * phi))];
}

export function worldProjection() {
  return geoProjection(millerRaw);
}
