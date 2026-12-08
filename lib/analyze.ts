import type { AnalysisResult, BriefField, ChecklistEntry, FieldId, Question, ReviewItem } from "./types";
import { extractRules, detectProjectType } from "./rules";
import { CHECKLISTS, FIELD_LABELS, FIELD_PRIORITY, MISSING_QUESTIONS } from "./checklists";
import { findQuote, maskPII } from "./text";
import type { AiItem } from "./llm";

export const MAX_INPUT = 5000;
export const TBC = "To be confirmed";

export type AiFn = (maskedText: string) => Promise<AiItem[]>;

export async function analyze(request: string, aiFn?: AiFn): Promise<AnalysisResult> {
  const text = request.slice(0, MAX_INPUT);
  const { type, quote: typeQuote } = detectProjectType(text);
  let items: ReviewItem[] = extractRules(text);

  let mode: AnalysisResult["mode"] = "rules-only";
  let notice: string | undefined;
  let aiRejected = 0;
  const aiMissing = new Map<FieldId, string>();

  if (aiFn) {
    try {
      const aiItems = await aiFn(maskPII(text));
      mode = "ai+rules";
      let n = 0;
      for (const a of aiItems) {
        if (a.status === "missing") {
          if (a.question && !aiMissing.has(a.field)) aiMissing.set(a.field, a.question);
          continue;
        }
        // THE GUARD: a quote that is not in the request never gets in.
        const span = a.quote ? findQuote(text, a.quote) : null;
        if (!span) {
          aiRejected++;
          continue;
        }
        let status = a.status;
        // A "confirmed" point whose quote is only a vague term is downgraded.
        const insideVague = items.some((i) => i.status === "unclear" && i.start! <= span.start && span.end <= i.end!);
        if (status === "confirmed" && insideVague) status = "unclear";
        // Skip duplicates of what the rules already found.
        const dup = items.some((i) => i.field === a.field && i.status === status && i.start! < span.end && span.start < i.end!);
        if (dup) continue;
        items.push({
          id: `a${++n}`,
          status,
          field: a.field,
          title: a.title,
          value: status === "confirmed" ? a.value || text.slice(span.start, span.end) : undefined,
          quote: text.slice(span.start, span.end),
          start: span.start,
          end: span.end,
          reason: status === "unclear" ? a.reason || "The wording is open to more than one reading." : undefined,
          question: status === "unclear" ? a.question || MISSING_QUESTIONS[a.field].question : undefined,
          source: "ai",
        });
      }
    } catch (e) {
      mode = "rules-only";
      const why = e instanceof Error ? e.message.replace(/AIza[\w-]+|AQ\.[\w.-]+/g, "[key]") : "unknown error";
      notice = `The AI step was unavailable (${why}), so this review used the built-in rules only. Results may be less complete.`;
    }
  } else {
    notice = "Running in rules-only mode (no AI key configured).";
  }

  // Final validator over EVERY quoted item, whatever produced it.
  let checked = 0;
  let verified = 0;
  items = items.filter((i) => {
    if (i.status === "missing") return true;
    checked++;
    const ok = !!i.quote && findQuote(text, i.quote) !== null;
    if (ok) verified++;
    return ok;
  });

  // Missing decisions: checklist fields with no confirmed or unclear evidence.
  const fields = new Set<FieldId>(CHECKLISTS[type]);
  for (const f of aiMissing.keys()) fields.add(f);
  let m = 0;
  for (const f of fields) {
    const covered = items.some((i) => i.field === f && i.status !== "missing");
    if (covered) continue;
    items.push({
      id: `m${++m}`,
      status: "missing",
      field: f,
      title: `${FIELD_LABELS[f]} not stated`,
      reason: MISSING_QUESTIONS[f].why,
      question: aiMissing.get(f) || MISSING_QUESTIONS[f].question,
      source: "checklist",
    });
  }

  const order = { confirmed: 0, unclear: 1, missing: 2 } as const;
  items.sort((a, b) => order[a.status] - order[b.status] || FIELD_PRIORITY[a.field] - FIELD_PRIORITY[b.field] || (a.start ?? 0) - (b.start ?? 0));

  return {
    request: text,
    projectType: type,
    projectTypeQuote: typeQuote,
    items,
    brief: buildBrief(items, [...fields]),
    checklist: buildChecklist(items, [...fields]),
    questions: buildQuestions(items),
    stats: {
      confirmed: items.filter((i) => i.status === "confirmed").length,
      unclear: items.filter((i) => i.status === "unclear").length,
      missing: items.filter((i) => i.status === "missing").length,
      quotesChecked: checked,
      quotesVerified: verified,
      aiQuotesRejected: aiRejected,
    },
    mode,
    notice,
  };
}

function uniq(arr: string[]): string[] {
  const seen = new Set<string>();
  return arr.filter((s) => {
    const k = s.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The brief reads ONLY confirmed items. Everything else is "To be confirmed". */
export function buildBrief(items: ReviewItem[], fields: FieldId[]): BriefField[] {
  const all = new Set<FieldId>(fields);
  items.filter((i) => i.status === "confirmed").forEach((i) => all.add(i.field));
  const ordered = [...all].sort((a, b) => FIELD_PRIORITY[a] - FIELD_PRIORITY[b]);
  return ordered.map((f) => {
    const conf = items.filter((i) => i.field === f && i.status === "confirmed");
    return {
      field: f,
      label: FIELD_LABELS[f],
      value: conf.length ? uniq(conf.map((c) => c.value || c.quote || "")).join("; ") : TBC,
      confirmed: conf.length > 0,
      quotes: uniq(conf.map((c) => c.quote || "")),
    };
  });
}

export function buildChecklist(items: ReviewItem[], fields: FieldId[]): ChecklistEntry[] {
  const out: ChecklistEntry[] = [];
  const conf = items.filter((i) => i.status === "confirmed");
  for (const f of ["deliverables", "features", "pages", "platform"] as FieldId[]) {
    for (const c of conf.filter((i) => i.field === f)) {
      const prefix = f === "deliverables" ? "Deliver" : f === "features" ? "Build" : FIELD_LABELS[f];
      const text = `${prefix}: ${c.value || c.quote}`;
      if (!out.some((o) => o.text.toLowerCase() === text.toLowerCase())) out.push({ text, confirmed: true, quote: c.quote });
    }
  }
  for (const f of fields) {
    if (!conf.some((i) => i.field === f)) out.push({ text: `${FIELD_LABELS[f]}: ${TBC}`, confirmed: false });
  }
  return out;
}

export function buildQuestions(items: ReviewItem[], max = 8): Question[] {
  const qs: Question[] = [];
  const seen = new Set<string>();
  const candidates = items
    .filter((i) => (i.status === "missing" || i.status === "unclear") && i.question)
    .sort((a, b) => FIELD_PRIORITY[a.field] - FIELD_PRIORITY[b.field] || (a.status === "missing" ? -1 : 1));
  for (const i of candidates) {
    const key = i.question!.toLowerCase();
    if (seen.has(key)) continue;
    // at most two questions per field, so the list stays short
    if (qs.filter((q) => q.field === i.field).length >= 2) continue;
    seen.add(key);
    const why = i.status === "unclear" && i.quote ? `You wrote "${i.quote}". ${i.reason ?? ""}`.trim() : i.reason ?? "";
    qs.push({ field: i.field, text: i.question!, priority: FIELD_PRIORITY[i.field], why });
  }
  return qs.slice(0, max);
}
