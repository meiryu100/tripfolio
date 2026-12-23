import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { encodeSharedYear, parseSharedYear } from "@/lib/year-share";
import { plural } from "@/lib/utils";
import { route } from "@/server/http/handler";
import { mapImageSize, worldMapSvg } from "@/server/share/map-svg";
import { SHARE_FONT, shareFonts } from "@/server/share/fonts";
import type { CountryStatus } from "@/lib/types";

/**
 * A 1200×630 share card for the year recap: "2026: 5 countries" and the countries of that year on the map.
 * The numbers come from the URL (`?y=…&c=…`, see src/lib/year-share.ts). No name, nothing stored.
 */

const mark = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/brand/tripfolio-mark.png")).toString("base64")}`;

const WIDTH = 1200;
const HEIGHT = 630;
// The map must fit under the title and the subtitle, so its height is capped too.
const MAP_SIZE = mapImageSize(940, 350);

// Each distinct URL is a fresh render, so this route has a lower limit than other reads.
export const GET = route({ auth: false, limit: { max: 30, window: 60 } }, async ({ req }) => {
  const q = req.nextUrl.searchParams;
  const year = parseSharedYear({ y: q.get("y"), c: q.get("c"), n: q.get("n"), t: q.get("t"), d: q.get("d") });

  // Many spellings of the same recap would each be rendered and cached separately: send them all to one canonical URL.
  const canonical = encodeSharedYear(year).toString();
  if (req.nextUrl.search.replace(/^\?/, "") !== canonical) {
    const target = new URL(req.nextUrl);
    target.search = canonical;
    return NextResponse.redirect(target, { status: 308, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  }

  const statuses: Record<string, CountryStatus> = Object.fromEntries(year.countries.map((code) => [code, "visited" as const]));
  const svg = worldMapSvg(statuses);
  const line = [
    plural(year.trips, "trip"),
    year.days > 0 ? plural(year.days, "day") + " on the road" : "",
    year.newCountries > 0 ? `${year.newCountries} new` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return new ImageResponse(
    (
      <div style={{ width: WIDTH, height: HEIGHT, display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #f0f9ff 0%, #e0f2fe 100%)", padding: "44px 56px 28px", fontFamily: SHARE_FONT }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 820 }}>
            <div style={{ fontSize: 56, fontWeight: 700, color: "#0c4a6e", lineHeight: 1.1 }}>
              {`My ${year.year}: ${plural(year.countries.length, "country", "countries")}`}
            </div>
            <div style={{ marginTop: 14, fontSize: 30, color: "#0369a1", fontWeight: 600 }}>{line || "My year in travel"}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
            <img src={mark} height={56} alt="" />
            {/* Satori leaves a gap between text runs; pull the second one back. */}
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#003180" }}>
              Trip<span style={{ color: "#06a6f2", marginLeft: -8 }}>folio</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
          <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={MAP_SIZE.width} height={MAP_SIZE.height} alt="" />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 22, color: "#475569" }}>
          <span>trip-folio.com</span>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: shareFonts(),
      // The same URL always gives the same card, so it can be cached publicly.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    },
  );
});
