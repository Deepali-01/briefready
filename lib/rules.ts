import type { FieldId, ProjectType, ReviewItem } from "./types";
import { VAGUE_TERMS } from "./lexicon";

/**
 * Deterministic extraction. Every item it produces carries the exact
 * slice of the original text, so it is verbatim by construction.
 */

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NUMW = "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)";

interface Detector {
  field: FieldId;
  re: RegExp;
  title: (m: string) => string;
  value?: (m: string) => string;
  /** skip a match when the text just before it matches this */
  notAfter?: RegExp;
}

const STYLE_WORDS = /\b(modern|simple|basic|new|clean|professional|premium|beautiful|attractive|stylish|sleek|good|nice|best|quick)\s+/gi;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clean = (s: string) => s.replace(/\s+/g, " ").trim();
/** Brief value for a deliverable: drop articles and style words (those are flagged as Unclear separately). */
const deliverableValue = (m: string) => cap(clean(m.replace(/^(a|an|one|new) /i, "").replace(STYLE_WORDS, "")));

const FEATURE_WORDS = [
  "online ordering", "online order", "order online", "online booking", "table booking", "appointment booking", "booking",
  "appointments?", "payment gateway", "online payments?", "payments?", "upi", "razorpay", "login", "log in", "sign ?up", "signup",
  "registration", "otp", "user accounts?", "admin panel", "admin dashboard", "dashboard", "contact form", "enquiry form",
  "inquiry form", "blog", "gallery", "photo gallery", "portfolio", "shopping cart", "cart", "checkout", "wishlist",
  "product catalog(?:ue)?", "product listing", "search", "filters?", "reviews?", "ratings?", "chat", "live chat", "chatbot",
  "push notifications?", "notifications?", "email notifications?", "sms", "whatsapp button", "whatsapp integration",
  "google maps?", "map", "location tracking", "order tracking", "tracking", "invoices?", "invoice generation", "reports?",
  "analytics", "multi[- ]?language", "hindi and english", "dark mode", "newsletter", "testimonials", "faq", "menu",
  "inventory", "attendance", "video calls?", "live streaming", "subscriptions?", "coupons?", "referral", "leaderboard",
];

const DETECTORS: Detector[] = [
  // Deliverables
  { field: "deliverables", re: /\b(?:a |an |one |new )?(?:e-?commerce |business |company |personal |portfolio |static |dynamic |simple |modern |basic )*(?:website|web ?site|web app|web application|landing page|webpage|online store|portal)\b(?: for (?:my |our |a |an |the )?[a-z][a-z' -]{1,30}?(?=[,.!?\n]| with| and| that| which| so| to| like| similar|$))?/gi, title: () => "Deliverable", value: (m) => deliverableValue(m) },
  { field: "deliverables", re: /\b(?:a |an |one )?(?:mobile |flutter |hybrid |native )*(?:app|application|mobile application)\b(?: for (?:my |our |a |an |the )?[a-z][a-z' -]{1,30}?(?=[,.!?\n]| with| and| that| which| so| to| like| similar|$))?/gi, title: () => "Deliverable", value: (m) => deliverableValue(m) },
  { field: "deliverables", re: /\b(?:a |an |new )?(?:logo|brand identity|branding|visiting cards?|business cards?|brochure|poster|flyer|banner|social media posts?|instagram posts?|packaging design|ui design|ux design|ui\/ux|wireframes?|figma designs?|pitch deck)\b/gi, title: () => "Deliverable", value: (m) => deliverableValue(m), notAfter: /\b(provide|send|give|share|have|has|our|existing|my|already)\b[^.!?\n]{0,25}$/i },
  // Features
  { field: "features", re: new RegExp("\\b(?:" + FEATURE_WORDS.join("|") + ")\\b", "gi"), title: () => "Feature", value: (m) => cap(clean(m)) },
  // Pages / screens
  { field: "pages", re: new RegExp("\\b" + NUMW + "(?:\\s*(?:-|to)\\s*" + NUMW + ")?\\s*(?:pages?|screens?|sections?)\\b", "gi"), title: () => "Page count", value: (m) => clean(m) },
  { field: "pages", re: /\b(?:home|about(?: us)?|contact(?: us)?|services|pricing|menu|products?|careers|team|faq|gallery|blog)(?:,? (?:and )?(?:home|about(?: us)?|contact(?: us)?|services|pricing|menu|products?|careers|team|faq|gallery|blog))* pages?\b/gi, title: () => "Named pages", value: (m) => cap(clean(m)) },
  // Platform
  { field: "platform", re: /\b(?:android(?: and ios| and iphone| & ios)?|ios(?: and android)?|iphone|both (?:android and ios|platforms)|cross[- ]platform|flutter|react native|play ?store|app ?store|desktop app|windows app|web version)\b/gi, title: () => "Platform", value: (m) => cap(clean(m)) },
  // Deadline
  { field: "deadline", re: new RegExp("\\b(?:by|before|on|till|until|within|in|deadline(?: is)?|due|launch(?:ing)?(?: on| by| before)?|live (?:by|before|on))\\s+(?:the\\s+)?(?:\\d{1,2}(?:st|nd|rd|th)?\\s+" + MONTH + "\\b|" + MONTH + "\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|" + NUMW + "\\s+(?:days?|weeks?|months?)|next (?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|end of (?:the |this |next )?(?:week|month|" + MONTH + ")|(?:diwali|holi|christmas|new year|eid))", "gi"), title: () => "Deadline", value: (m) => cap(clean(m)) },
  // Budget
  { field: "budget", re: /(?:₹|\brs\.?|\binr|\$|\busd)\s?\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|lac|l)?\b|\b\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|lac|rupees|rs|inr|dollars|usd)\b/gi, title: () => "Budget", value: (m) => clean(m) },
  // Content
  { field: "content", re: /\b(?:i|we|i'll|we'll|client) (?:will |can |shall )?(?:provide|send|give|share|supply|write)[a-z ,]{0,30}?(?:content|text|photos?|images?|pictures|logo|copy|product details|menu)(?:,? (?:and )?(?:the )?(?:content|text|photos?|images?|pictures|logo|copy|product details|menu))*\b/gi, title: () => "Content from client", value: (m) => cap(clean(m)) },
  { field: "content", re: /\b(?:you|u) (?:will |should |can |need to )?(?:write|create|handle|prepare|arrange)[a-z ,]{0,20}?(?:content|text|copy|photos?|images?)\b/gi, title: () => "Content by builder", value: (m) => cap(clean(m)) },
  { field: "content", re: /\b(?:content|text|photos?|images?|logo)(?: is| are)? (?:ready|already (?:there|available)|available|provided)\b/gi, title: () => "Content status", value: (m) => cap(clean(m)) },
  // Design
  { field: "design", re: /\b(?:(?:red|blue|green|black|white|yellow|orange|purple|pink|brown|grey|gray|gold|golden|maroon|navy)(?:,? (?:and )?(?:red|blue|green|black|white|yellow|orange|purple|pink|brown|grey|gray|gold|golden|maroon|navy))*) (?:theme|colou?rs?|colou?r scheme)\b|\b(?:brand (?:colou?rs?|guidelines|kit)|our logo|existing logo|figma (?:file|design)s?|reference (?:site|website|design)s?)\b/gi, title: () => "Design input", value: (m) => cap(clean(m)) },
  // Done criteria
  { field: "doneCriteria", re: /\b(?:\d+|one|two|three) (?:rounds? of )?revisions?\b|\b(?:done|complete|completed|finished|accepted|signed off) (?:when|once|after|if)\b[^.!?\n]{0,60}|\bsign[- ]?off\b[^.!?\n]{0,40}|\bacceptance criteria\b[^.!?\n]{0,60}/gi, title: () => "Done criteria", value: (m) => cap(clean(m)) },
  // Hosting
  { field: "hosting", re: /\b(?:hosting|domain(?: name)?|server|deploy(?:ment|ed)?|publish(?:ed)? on|maintenance|support for \d+ (?:days|weeks|months))\b[^.!?\n]{0,30}/gi, title: () => "Hosting / launch", value: (m) => cap(clean(m)) },
  // Audience
  { field: "audience", re: /\b(?:for|used by|target(?:ed)? (?:at|to)?) (?:our |my )?(?:customers|clients|students|teachers|parents|patients|doctors|employees|staff|users|kids|children|shoppers|farmers|vendors|sellers|buyers|members)\b/gi, title: () => "Target users", value: (m) => cap(clean(m)) },
];

let counter = 0;
const nextId = (p: string) => `${p}${++counter}`;

export function detectProjectType(text: string): { type: ProjectType; quote?: string } {
  const tests: [ProjectType, RegExp][] = [
    ["mobileApp", /\b(?:android|ios|iphone|mobile app|mobile application|flutter|app for|an app|play ?store|app ?store)\b/i],
    ["website", /\b(?:website|web ?site|landing page|webpage|online store|e-?commerce|portal|web app)\b/i],
    ["design", /\b(?:logo|branding|brand identity|brochure|poster|flyer|banner|social media posts?|visiting cards?|business cards?|packaging)\b/i],
  ];
  for (const [type, re] of tests) {
    const m = re.exec(text);
    if (m) return { type, quote: m[0] };
  }
  return { type: "software" };
}

export function extractRules(text: string): ReviewItem[] {
  counter = 0;
  const items: ReviewItem[] = [];
  const taken: { start: number; end: number; field: FieldId }[] = [];

  for (const d of DETECTORS) {
    d.re.lastIndex = 0;
    for (const m of text.matchAll(d.re)) {
      let raw = m[0].replace(/[\s,;:-]+$/, "");
      let start = m.index ?? 0;
      const art = /^(?:a|an|one|the) /i.exec(raw);
      if (art && d.field === "deliverables") { start += art[0].length; raw = raw.slice(art[0].length); }
      if (raw.trim().length < 2) continue;
      if (d.notAfter && d.notAfter.test(text.slice(Math.max(0, start - 40), start))) continue;
      const end = start + raw.length;
      // skip if inside an existing span of the same field
      if (taken.some((t) => t.field === d.field && start < t.end && t.start < end)) continue;
      // "app" inside "web app" etc.: skip deliverables already covered
      taken.push({ start, end, field: d.field });
      items.push({
        id: nextId("r"),
        status: "confirmed",
        field: d.field,
        title: d.title(raw),
        value: d.value ? d.value(raw) : raw,
        quote: text.slice(start, end),
        start,
        end,
        source: "rules",
      });
    }
  }

  // Vague terms -> Unclear
  for (const v of VAGUE_TERMS) {
    const re = new RegExp(v.pattern.source, "gi");
    for (const m of text.matchAll(re)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (items.some((i) => i.status === "unclear" && i.start! < end && start < i.end!)) continue;
      items.push({
        id: nextId("v"),
        status: "unclear",
        field: v.field,
        title: `Vague term: "${m[0]}"`,
        quote: text.slice(start, end),
        start,
        end,
        reason: v.reason,
        question: v.question,
        readings: v.readings,
        source: "rules",
      });
    }
  }

  // A confirmed deadline that is only a vague word is not a deadline.
  return items;
}
