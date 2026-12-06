import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The site's font (Plus Jakarta Sans, public/fonts, OFL) for share images drawn with `next/og`.
 * Pass `fonts: shareFonts()` to ImageResponse and set `fontFamily: SHARE_FONT` on the root element.
 * Text in scripts the font lacks (Hebrew, Japanese, …) still falls back to the renderer's own fonts.
 */

export const SHARE_FONT = "Plus Jakarta Sans";

const WEIGHTS = { 400: "Regular", 600: "SemiBold", 700: "Bold", 800: "ExtraBold" } as const;
type Weight = keyof typeof WEIGHTS;

let fonts: { name: string; data: Buffer; weight: Weight; style: "normal" }[] | undefined;

export function shareFonts() {
  fonts ??= (Object.keys(WEIGHTS).map(Number) as Weight[]).map((weight) => ({
    name: SHARE_FONT,
    data: readFileSync(join(process.cwd(), `public/fonts/PlusJakartaSans-${WEIGHTS[weight]}.ttf`)),
    weight,
    style: "normal" as const,
  }));
  return fonts;
}
