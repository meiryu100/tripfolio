"use client";

import { geoMercator, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { useMemo } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "@/data/world-110m.json";
import type { CountryStatus } from "@/lib/types";

const W = 400;
const H = 180;

const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
const fc = feature(topo, topo.objects.countries) as FeatureCollection<Geometry>;

const FILL: Record<CountryStatus | "none", string> = {
  visited: "var(--visited-fill)",
  wishlist: "var(--wishlist-fill)",
  none: "var(--land)",
};

/**
 * A close-up of one country and its neighbors, colored by the viewer's map (decorative; the sheet
 * below says the same in words). Renders nothing for countries too small for the 110m shapes.
 */
export function CountryCloseUp({ code, statuses, className }: { code: string; statuses: Record<string, CountryStatus>; className?: string }) {
  const paths = useMemo(() => {
    const target = fc.features.find((f) => String(f.id) === code) as Feature<Geometry> | undefined;
    if (!target) return null;
    // Leave room around the country so its neighbors frame it.
    const projection = geoMercator().fitExtent([[W * 0.22, H * 0.16], [W * 0.78, H * 0.84]], target);
    const path = geoPath(projection);
    return fc.features.map((f) => ({ code: String(f.id), d: path(f) ?? "" })).filter((p) => p.d);
  }, [code]);

  if (!paths) return null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      {paths.map((p, i) => {
        const own = p.code === code;
        return (
          <path
            // The 110m shapes repeat a few ids (e.g. Cyprus, Somalia split in parts).
            key={p.code + i}
            d={p.d}
            style={{ fill: FILL[statuses[p.code] ?? "none"], opacity: own ? 1 : 0.55 }}
            stroke="var(--surface)"
            strokeWidth={own ? 1.5 : 0.75}
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}
