import type { FieldId } from "./types";

export interface AiItem {
  status: "confirmed" | "unclear" | "missing";
  field: FieldId;
  title: string;
  value?: string;
  quote?: string;
  reason?: string;
  question?: string;
}

const FIELDS: FieldId[] = ["deliverables", "features", "pages", "platform", "deadline", "budget", "content", "design", "doneCriteria", "hosting", "audience"];

const SYSTEM = `You review a client's project request for a freelancer.
Your job is to separate what the client ACTUALLY SAID from what is vague or missing.
Rules:
- "confirmed": the request clearly states it. "quote" MUST be copied character-for-character from the request (a short phrase, 2-12 words). Do not paraphrase the quote.
- "unclear": the request mentions it but in vague or ambiguous words (e.g. modern, simple, ASAP, like Amazon, budget thoda kam). Quote the exact vague phrase, explain why in "reason", and give one short "question" for the client.
- "missing": an important decision the request does not settle. No quote. Give a "question".
- Never invent facts, numbers, dates, pages or features. If it is not in the text, it is not confirmed.
- The request may be in English, Hindi or Hinglish. Quotes must stay in the original language and spelling.
- "value" is a short neutral summary for confirmed items only.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          status: { type: "STRING", enum: ["confirmed", "unclear", "missing"] },
          field: { type: "STRING", enum: FIELDS },
          title: { type: "STRING" },
          value: { type: "STRING" },
          quote: { type: "STRING" },
          reason: { type: "STRING" },
          question: { type: "STRING" },
        },
        required: ["status", "field", "title"],
      },
    },
  },
  required: ["items"],
};

export function aiAvailable(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

/** Models tried in order. Google limits older models for new projects, so newer ones come first. */
export function modelList(): string[] {
  const list = [process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-lite-latest", "gemini-2.5-flash"];
  return list.filter((m, i): m is string => !!m && list.indexOf(m) === i);
}

/** Keep "thinking" short so answers arrive in a few seconds. */
function thinkingFor(model: string): Record<string, unknown> {
  return model.startsWith("gemini-2.5") ? { thinkingBudget: 0 } : { thinkingLevel: "low" };
}

/** Calls Gemini with a strict JSON schema. Throws on any failure so the caller can fall back. */
export async function analyzeWithAI(maskedText: string, timeoutMs = 28000, perModelMs = 12000): Promise<AiItem[]> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("No GEMINI_API_KEY");
  const deadline = Date.now() + timeoutMs;
  const errors: string[] = [];
  for (const model of modelList()) {
    for (const withThinking of [true, false]) {
      const left = deadline - Date.now();
      if (left < 1500) break;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.min(left, perModelMs));
      const generationConfig: Record<string, unknown> = { temperature: 0, responseMimeType: "application/json", responseSchema: SCHEMA };
      if (withThinking) generationConfig.thinkingConfig = thinkingFor(model);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          signal: ctrl.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM }] },
            contents: [{ role: "user", parts: [{ text: `Client request:\n"""\n${maskedText}\n"""` }] }],
            generationConfig,
          }),
        });
        if (!res.ok) {
          let detail = "";
          try { const j = await res.json(); detail = String(j?.error?.status || j?.error?.message || "").slice(0, 60); } catch { /* ignore */ }
          if (res.status === 401 || res.status === 403) throw new Error(`${model}: HTTP ${res.status} ${detail}`.trim());
          // 400 with thinking settings: retry the same model without them
          if (res.status === 400 && withThinking) continue;
          errors.push(`${model}: ${res.status}${detail ? " " + detail : ""}`);
          break; // next model
        }
        const data = await res.json();
        const text: string | undefined = data?.candidates?.[0]?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("");
        if (!text) { errors.push(`${model}: empty`); break; }
        return parseAiItems(text);
      } catch (e) {
        if (e instanceof Error && /HTTP 40[13]/.test(e.message)) throw e;
        errors.push(`${model}: ${e instanceof Error ? (e.name === "AbortError" ? "timeout" : e.message.slice(0, 60)) : "error"}`);
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw new Error(errors.join("; ") || "no model available");
}

/** Parse and sanity-check AI JSON. Unknown fields or statuses are dropped. */
export function parseAiItems(json: string): AiItem[] {
  const parsed = JSON.parse(json);
  const arr: unknown[] = Array.isArray(parsed?.items) ? parsed.items : [];
  const out: AiItem[] = [];
  for (const raw of arr) {
    const r = raw as Record<string, unknown>;
    const status = r.status as AiItem["status"];
    const field = r.field as FieldId;
    if (!["confirmed", "unclear", "missing"].includes(status)) continue;
    if (!FIELDS.includes(field)) continue;
    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 300) : undefined);
    out.push({ status, field, title: str(r.title) || field, value: str(r.value), quote: str(r.quote), reason: str(r.reason), question: str(r.question) });
  }
  return out.slice(0, 60);
}
