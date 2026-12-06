/**
 * The share-image renderer (`next/og`) draws text in the order it is typed, left to right, so
 * Hebrew and Arabic come out backwards: "דוד כהן" shows as "ןהכ דוד". `visualOrder` puts a line
 * in the order it should appear on screen, as a browser would for left-to-right text, so the
 * renderer draws it right. A small form of the Unicode bidi algorithm: Hebrew and Arabic letters
 * run right to left, numbers inside them stay left to right, spaces and punctuation between two
 * right-to-left words join them, and brackets inside right-to-left text are mirrored.
 * Arabic is shaped first (`shapeArabic`: each letter in its joined form), so reversing it keeps
 * the letters connected. Text without Hebrew or Arabic is returned unchanged.
 * The whole line is reordered at once, so use it for text that fits on one line (names).
 */

import { shapeArabic } from "./arabic";

type Kind = "L" | "R" | "EN" | "N";

// Hebrew, Arabic and their presentation forms (what `shapeArabic` turns Arabic letters into).
const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
const LETTER = /[\p{L}\p{M}]/u;
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/; // also Arabic-Indic and Persian digits
const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«" };

const OPENS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSES: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

const graphemes =new Intl.Segmenter(undefined, { granularity: "grapheme" });

function kindOf(cluster: string): Kind {
  if (DIGIT.test(cluster)) return "EN";
  if (RTL.test(cluster)) return "R";
  if (LETTER.test(cluster)) return "L";
  return "N";
}

export function visualOrder(text: string): string {
  if (!RTL.test(text)) return text;
  const units = Array.from(graphemes.segment(shapeArabic(text)), (s) => s.segment);
  const kinds = units.map(kindOf);

  // Numbers after left-to-right letters belong to them.
  let lastStrong: Kind = "L";
  for (let i = 0; i < kinds.length; i++) {
    if (kinds[i] === "L" || kinds[i] === "R") lastStrong = kinds[i];
    else if (kinds[i] === "EN" && lastStrong === "L") kinds[i] = "L";
  }

  // A pair of brackets takes one direction for both: left to right if there is left-to-right
  // text inside, else right to left if there is right-to-left text inside and before it. So
  // "יוסף (אבו עלי)" keeps its brackets around "אבו עלי".
  const open: number[] = [];
  for (let i = 0; i < units.length; i++) {
    if (units[i] in OPENS) open.push(i);
    else if (units[i] in CLOSES) {
      const at = open.findLastIndex((o) => units[o] === CLOSES[units[i]]);
      if (at < 0) continue;
      const o = open[at];
      open.length = at;
      const inside = kinds.slice(o + 1, i);
      let before: Kind = "L";
      for (let k = o - 1; k >= 0; k--) {
        if (kinds[k] !== "N") {
          before = kinds[k];
          break;
        }
      }
      const rtlInside = inside.some((k) => k === "R" || k === "EN");
      const resolved: Kind | null = inside.includes("L") ? "L" : rtlInside ? (before === "L" ? "L" : "R") : null;
      if (resolved) kinds[o] = kinds[i] = resolved;
    }
  }

  // Spaces and punctuation take the direction of the text on both sides when it agrees
  // (numbers count as right to left here), and left to right otherwise.
  const dir = (k: Kind) => (k === "L" ? "L" : "R");
  for (let i = 0; i < kinds.length; ) {
    if (kinds[i] !== "N") {
      i++;
      continue;
    }
    let j = i;
    while (j < kinds.length && kinds[j] === "N") j++;
    const before = i > 0 ? dir(kinds[i - 1]) : "L";
    const after = j < kinds.length ? dir(kinds[j]) : "L";
    const resolved: Kind = before === "R" && after === "R" ? "R" : "L";
    for (let k = i; k < j; k++) kinds[k] = resolved;
    i = j;
  }

  // Levels: left to right 0, right to left 1, numbers inside right-to-left text 2.
  const levels = kinds.map((k) => (k === "L" ? 0 : k === "R" ? 1 : 2));
  const out = units.map((u, i) => (levels[i] % 2 === 1 ? (MIRROR[u] ?? u) : u));

  // Reverse every run at each level, highest first.
  for (let level = 2; level >= 1; level--) {
    for (let i = 0; i < out.length; ) {
      if (levels[i] < level) {
        i++;
        continue;
      }
      let j = i;
      while (j < out.length && levels[j] >= level) j++;
      const run = out.slice(i, j).reverse();
      const runLevels = levels.slice(i, j).reverse();
      out.splice(i, j - i, ...run);
      levels.splice(i, j - i, ...runLevels);
      i = j;
    }
  }
  return out.join("");
}
