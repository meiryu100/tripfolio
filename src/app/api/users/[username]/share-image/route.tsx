import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSession } from "@/server/auth/session";
import { safeDecode } from "@/lib/utils";
import { notFound } from "@/server/http/errors";
import { errorResponse } from "@/server/http/handler";
import { visualOrder } from "@/server/share/bidi";
import { mapImageSize, worldMapSvg } from "@/server/share/map-svg";
import { getProfileShare, shareSummary } from "@/server/share/profile-share";
import { SHARE_FONT, shareFonts } from "@/server/share/fonts";

/**
 * A 1200×630 share card: name, travel stats and the colored world map. It's the
 * link preview (Open Graph) for public profiles and the image behind "Share my map".
 * Respects privacy: what's hidden from the viewer is hidden on the card.
 */

const mark = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/brand/tripfolio-mark.png")).toString("base64")}`;

const WIDTH = 1200;
const HEIGHT = 630;
// The map must fit under a 2-line title and the subtitle, so its height is capped too.
const MAP_SIZE = mapImageSize(940, 340);

export async function GET(_req: Request, ctx: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await ctx.params;
    const viewer = await getSession();
    const name = safeDecode(username);
    if (name.includes("\u0000")) throw notFound();
    const { profile, map, regionStatuses, stats } = await getProfileShare(viewer?.user.id ?? null, name);
    const showMap = profile.canView.visited || profile.canView.wishlist;
    const svg = worldMapSvg(showMap ? map.statuses : {}, showMap ? regionStatuses : {});
    const line = profile.canView.visited ? shareSummary(stats) : "Mapping the world on Tripfolio";

    const card = (title: string) => (
      <div style={{ width: WIDTH, height: HEIGHT, display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #f0f9ff 0%, #e0f2fe 100%)", padding: "44px 56px 28px", fontFamily: SHARE_FONT }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, maxWidth: 820, marginRight: 24 }}>
            {/* Break between words, inside one only if it can't fit a line. Two lines, then "…", so
                the map keeps its room. Satori's lineClamp needs display: block; no fixed height, which
                would cut the tails of g, y and p. */}
            <div style={{ display: "block", fontSize: 56, fontWeight: 700, color: "#0c4a6e", lineHeight: 1.2, wordBreak: "break-word", lineClamp: 2 }}>{title}</div>
            <div style={{ marginTop: 14, fontSize: 30, color: "#0369a1", fontWeight: 600 }}>{line}</div>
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
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#475569" }}>
          <span>{`@${profile.username}`}</span>
          <span>trip-folio.com</span>
        </div>
      </div>
    );
    const options = { width: WIDTH, height: HEIGHT, fonts: shareFonts() };

    // ImageResponse draws lazily, while the response streams, so a renderer error would cut the
    // response off (an empty reply, a 500 in the logs) where no catch sees it. Draw it here
    // instead, and if the name can't be drawn (letters the renderer chokes on), use the username.
    let png: ArrayBuffer;
    try {
      png = await new ImageResponse(card(visualOrder(`${profile.firstName} ${profile.lastName}`)), options).arrayBuffer();
    } catch (err) {
      console.error(`share-image: couldn't draw the name of @${profile.username}, using the username`, err);
      png = await new ImageResponse(card(profile.username), options).arrayBuffer();
    }
    return new Response(png, {
      headers: {
        "Content-Type": "image/png",
        // Signed-in viewers may see more than the public card, so only cache the public one.
        "Cache-Control": viewer ? "private, no-store" : "public, max-age=600, s-maxage=600",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
