import exifr from "exifr";
import { locate } from "./locate";

export interface Found {
  /** Photos placed in this country / region. */
  count: number;
  /** Earliest and latest photo date (ms since epoch); `null` when no photo had a believable date. */
  first: number | null;
  last: number | null;
}

export interface PhotoScan {
  total: number;
  noLocation: number;
  countries: Record<string, Found>;
  regions: Record<string, Found>;
}

const PARALLEL = 6;

const EARLIEST = new Date(1950, 0, 1).getTime();

/**
 * When a photo was taken, from the first believable source. A camera with no clock set writes
 * "0000:00:00 00:00:00" (read as 1899), and a wrong clock can be years ahead.
 */
function takenAt(...sources: unknown[]): number | null {
  const latest = Date.now();
  for (const source of sources) {
    const ms = source instanceof Date ? source.getTime() : source;
    if (typeof ms === "number" && ms >= EARLIEST && ms <= latest) return ms;
  }
  return null;
}

function add(into: Record<string, Found>, code: string, at: number | null) {
  const f = (into[code] ??= { count: 0, first: null, last: null });
  f.count += 1;
  if (at === null) return;
  f.first = Math.min(f.first ?? at, at);
  f.last = Math.max(f.last ?? at, at);
}

/**
 * Read where and when each photo was taken, on this device. Only the location and the date are
 * read (exifr fetches just the parts of the file it needs, which also works for iPhone HEIC);
 * nothing is uploaded.
 */
export async function scanPhotos(files: File[], onProgress: (scan: PhotoScan, done: number) => void): Promise<PhotoScan> {
  const scan: PhotoScan = { total: files.length, noLocation: 0, countries: {}, regions: {} };
  let next = 0;
  let done = 0;

  const worker = async () => {
    while (next < files.length) {
      const file = files[next++];
      try {
        const tags = await exifr.parse(file, { gps: true, exif: { pick: ["DateTimeOriginal", "CreateDate"] }, tiff: false, ifd1: false });
        const lat = tags?.latitude;
        const lon = tags?.longitude;
        if (typeof lat !== "number" || typeof lon !== "number") {
          scan.noLocation += 1;
        } else {
          const at = takenAt(tags.DateTimeOriginal, tags.CreateDate, file.lastModified);
          const { country, region } = locate(lat, lon);
          if (!country) scan.noLocation += 1;
          else {
            add(scan.countries, country, at);
            if (region) add(scan.regions, region, at);
          }
        }
      } catch {
        // A file we can't read counts as "no location".
        scan.noLocation += 1;
      }
      done += 1;
      if (done % 10 === 0 || done === files.length) onProgress(scan, done);
    }
  };

  await Promise.all(Array.from({ length: Math.min(PARALLEL, files.length) }, worker));
  return scan;
}
