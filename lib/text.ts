/**
 * Quote verification helpers.
 * A quote is accepted only if it appears in the original request,
 * ignoring letter case and runs of whitespace. Nothing else is tolerated:
 * no paraphrase, no added words.
 */

interface Normalized {
  text: string;
  /** map[i] = index in the original string of normalized char i */
  map: number[];
}

function normalize(src: string): Normalized {
  let text = "";
  const map: number[] = [];
  let lastWasSpace = false;
  for (let i = 0; i < src.length; i++) {
    let ch = src[i];
    // treat curly quotes and apostrophes as straight ones
    if (ch === "‘" || ch === "’") ch = "'";
    if (ch === "“" || ch === "”") ch = '"';
    if (/\s/.test(ch)) {
      if (lastWasSpace) continue;
      ch = " ";
      lastWasSpace = true;
    } else {
      lastWasSpace = false;
    }
    text += ch.toLowerCase();
    map.push(i);
  }
  return { text, map };
}

export interface Span {
  start: number;
  end: number;
}

/** Find a quote in the source. Returns the span in the ORIGINAL string, or null. */
export function findQuote(source: string, quote: string): Span | null {
  if (!quote) return null;
  const q = normalize(quote.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")).text;
  if (q.length < 2) return null;
  const s = normalize(source);
  const idx = s.text.indexOf(q);
  if (idx === -1) return null;
  const start = s.map[idx];
  const end = s.map[idx + q.length - 1] + 1;
  return { start, end };
}

export function isVerbatim(source: string, quote: string): boolean {
  return findQuote(source, quote) !== null;
}

/** Mask emails and phone numbers before text leaves the server. */
export function maskPII(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]")
    .replace(/(\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, "[PHONE]")
    .replace(/\+\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{0,4}/g, "[PHONE]");
}

export function overlaps(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}
