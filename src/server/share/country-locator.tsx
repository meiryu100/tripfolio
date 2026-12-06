import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import facts from "@/data/country-facts.json";
import { getCountryBySlug, nameInSentence } from "@/lib/countries";
import { DARK_MAP_COLORS, MAP_H, MAP_W, worldMapSvg } from "@/server/share/map-svg";

/**
 * A country's locator map: the world with the country colored in and circled, so even a tiny island
 * can be found. The light version is the country page's link preview; the page shows the light or
 * dark version to match the site's theme.
 */

export const LOCATOR_SIZE = { width: 1200, height: 630 };

const MAP_WIDTH = 1000;

// The site's font (Plus Jakarta Sans, public/fonts, OFL), in the weights the image uses.
const FONT_WEIGHTS = { 600: "SemiBold", 700: "Bold", 800: "ExtraBold" } as const;
let fonts: { name: string; data: Buffer; weight: 600 | 700 | 800; style: "normal" }[] | undefined;
function jakarta() {
  fonts ??= Object.entries(FONT_WEIGHTS).map(([weight, file]) => ({
    name: "Plus Jakarta Sans",
    data: readFileSync(join(process.cwd(), `public/fonts/PlusJakartaSans-${file}.ttf`)),
    weight: Number(weight) as 600 | 700 | 800,
    style: "normal" as const,
  }));
  return fonts;
}

// The Sky theme's colors (globals.css), light and dark.
const THEMES = {
  light: { bg: "linear-gradient(170deg, #ffffff 0%, #f1f6fd 100%)", title: "#11233f", sub: "#1a5bc4", trip: "#003180", folio: "#06a6f2", map: undefined },
  dark: { bg: "linear-gradient(170deg, #13284a 0%, #0b1528 100%)", title: "#e8f0fb", sub: "#9cc0ff", trip: "#ffffff", folio: "#38bdf8", map: DARK_MAP_COLORS },
};

export function countryLocatorImage(slug: string, theme: keyof typeof THEMES) {
  const t = THEMES[theme];
  const country = getCountryBySlug(slug);
  const latlng = country ? ((facts as Record<string, { latlng: number[] }>)[country.code]?.latlng as [number, number] | undefined) : undefined;
  const svg = worldMapSvg(country ? { [country.code]: "visited" } : {}, {}, latlng, t.map);
  const mark = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/brand/tripfolio-mark.png")).toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", background: t.bg, padding: "40px 56px 24px", fontFamily: "Plus Jakarta Sans" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 820 }}>
            <div style={{ fontSize: 54, fontWeight: 700, color: t.title, lineHeight: 1.1 }}>
              {country ? `Where is ${nameInSentence(country)}?` : "Every country in the world"}
            </div>
            {country && <div style={{ marginTop: 10, fontSize: 28, color: t.sub, fontWeight: 600 }}>{country.subregion || country.continent}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
            <img src={mark} height={52} alt="" />
            <div style={{ display: "flex", fontSize: 32, fontWeight: 800, color: t.trip }}>
              Trip<span style={{ color: t.folio, marginLeft: -8 }}>folio</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
          <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={MAP_WIDTH} height={Math.round((MAP_WIDTH * MAP_H) / MAP_W)} alt="" />
        </div>
      </div>
    ),
    { ...LOCATOR_SIZE, fonts: jakarta() },
  );
}
