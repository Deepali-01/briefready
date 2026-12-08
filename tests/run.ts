/**
 * BriefReady test suite. Run with: npm test
 * Checks the core promise on a set of sample requests:
 *  1. every quoted phrase is verbatim in the request (target 100%)
 *  2. the brief contains only confirmed details; the rest is "To be confirmed"
 *  3. expected vague terms are caught and expected decisions flagged Missing
 *  4. the AI guard rejects invented quotes and survives AI failure
 */
import { analyze, TBC } from "../lib/analyze";
import { findQuote, maskPII } from "../lib/text";
import { SAMPLES } from "./samples";
import type { AiItem } from "../lib/llm";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, ok: boolean) {
  if (ok) pass++; else { fail++; failures.push(name); }
}

async function main() {
  let quotes = 0, verified = 0, vagueExpected = 0, vagueCaught = 0, missExpected = 0, missCaught = 0;

  for (const s of SAMPLES) {
    const r = await analyze(s.text);
    for (const it of r.items) {
      if (it.status === "missing") continue;
      quotes++;
      if (it.quote && findQuote(s.text, it.quote)) verified++;
    }
    // brief only from confirmed
    const confirmedValues = new Set(r.items.filter((i) => i.status === "confirmed").map((i) => (i.value || i.quote || "").toLowerCase()));
    for (const b of r.brief) {
      if (!b.confirmed) check(`${s.id}: unconfirmed brief field ${b.field} is TBC`, b.value === TBC);
      else check(`${s.id}: brief ${b.field} built from confirmed`, b.value.split("; ").every((v) => confirmedValues.has(v.toLowerCase())));
    }
    for (const v of s.vague ?? []) {
      vagueExpected++;
      const hit = r.items.some((i) => i.status === "unclear" && i.quote?.toLowerCase().includes(v.toLowerCase()));
      if (hit) vagueCaught++;
      check(`${s.id}: vague "${v}" flagged`, hit);
    }
    for (const f of s.missing ?? []) {
      missExpected++;
      const hit = r.items.some((i) => i.status === "missing" && i.field === f);
      if (hit) missCaught++;
      check(`${s.id}: missing ${f} flagged`, hit);
    }
    for (const f of s.confirmed ?? []) {
      check(`${s.id}: ${f} confirmed`, r.items.some((i) => i.status === "confirmed" && i.field === f));
    }
    check(`${s.id}: has questions`, r.questions.length > 0 && r.questions.length <= 8);
  }

  // ---- AI guard tests with a fake model ----
  const text = "Need a website for my salon with booking. Make it modern. Budget around 20k.";
  const fakeAi = async (): Promise<AiItem[]> => [
    { status: "confirmed", field: "features", title: "Booking", value: "Online booking", quote: "with booking" },
    { status: "confirmed", field: "pages", title: "Pages", value: "5 pages", quote: "a 5 page website" }, // invented
    { status: "confirmed", field: "deadline", title: "Deadline", value: "2 weeks", quote: "within two weeks" }, // invented
    { status: "confirmed", field: "design", title: "Style", value: "Modern", quote: "modern" }, // vague as confirmed
    { status: "missing", field: "content", title: "Content", question: "Will you send the salon photos and price list?" },
  ];
  const r = await analyze(text, fakeAi);
  check("AI: invented quotes rejected (2)", r.stats.aiQuotesRejected === 2);
  check("AI: invented pages never confirmed", !r.items.some((i) => i.field === "pages" && i.status === "confirmed"));
  check("AI: invented deadline never in brief", r.brief.find((b) => b.field === "deadline")?.value === TBC);
  check("AI: vague 'modern' not confirmed", !r.items.some((i) => i.status === "confirmed" && i.quote?.toLowerCase() === "modern"));
  check("AI: AI missing question used", r.items.some((i) => i.status === "missing" && i.field === "content" && i.question?.includes("salon photos")));
  check("AI: mode ai+rules", r.mode === "ai+rules");
  check("AI: all quotes verified", r.stats.quotesVerified === r.stats.quotesChecked);

  const failing = async (): Promise<AiItem[]> => { throw new Error("timeout"); };
  const r2 = await analyze(text, failing);
  check("Fallback: rules-only when AI fails", r2.mode === "rules-only" && !!r2.notice && r2.items.length > 0);

  check("PII: email masked", !maskPII("mail me at raj@shop.in").includes("@"));
  check("PII: phone masked", maskPII("call 9876543210").includes("[PHONE]"));
  check("Quote match ignores case/spacing", !!findQuote("Need  it ASAP", "need it asap"));
  check("Quote match rejects paraphrase", !findQuote("Need it ASAP", "needed it asap"));

  const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) : "n/a");
  console.log("\nBriefReady test report");
  console.log("----------------------");
  console.log(`Sample requests:            ${SAMPLES.length}`);
  console.log(`Quotes verified verbatim:   ${verified}/${quotes} (${pct(verified, quotes)}%)`);
  console.log(`Expected vague terms caught:${vagueCaught}/${vagueExpected} (${pct(vagueCaught, vagueExpected)}%)`);
  console.log(`Expected Missing flagged:   ${missCaught}/${missExpected} (${pct(missCaught, missExpected)}%)`);
  console.log(`Assertions passed:          ${pass}/${pass + fail}`);
  if (fail) { console.log("\nFailures:"); failures.forEach((f) => console.log("  - " + f)); process.exit(1); }
  console.log("\nAll checks passed.");
}

main();
