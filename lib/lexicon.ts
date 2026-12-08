import type { FieldId } from "./types";

/**
 * Fixed list of vague terms. Deterministic, so the same request always
 * gets the same flags. The AI may add context-specific ones on top.
 * `readings` are two plausible interpretations, shown as illustrations only.
 */
export interface VagueTerm {
  pattern: RegExp;
  field: FieldId;
  reason: string;
  question: string;
  readings: [string, string];
}

const D = "design", F = "features", T = "deadline", B = "budget", P = "pages";

export const VAGUE_TERMS: VagueTerm[] = [
  // Design / look
  { pattern: /\bmodern\b/i, field: D, reason: "\"Modern\" means different things to different people.", question: "Could you share 2-3 websites or apps whose look you like?", readings: ["Minimal, lots of white space, one accent colour", "Bold gradients, animations and large images"] },
  { pattern: /\b(clean|minimal(istic)?)\b/i, field: D, reason: "A style word with no reference or brand rules.", question: "Do you have brand colours, fonts or reference designs we should follow?", readings: ["Plain layout with few colours", "A specific brand style the client has in mind"] },
  { pattern: /\b(professional|premium|classy|elegant|stylish|sleek|attractive|beautiful|eye[- ]catching|unique|catchy)\b(?! (services?|team))/i, field: D, reason: "A taste word that cannot be checked when the work is delivered.", question: "What would make the design feel right to you? Please share examples you like and dislike.", readings: ["Corporate look with muted colours", "Luxury look with dark theme and gold accents"] },
  { pattern: /\b(simple|basic)\b/i, field: F, reason: "\"Simple\" can describe the design, the features or the budget.", question: "When you say simple, do you mean a few pages, few features, or a plain design?", readings: ["A 1-3 page site with no login", "A full site with a minimal look"] },
  { pattern: /\b(user[- ]friendly|easy to use|easy to navigate|intuitive)\b/i, field: F, reason: "No measurable standard is given.", question: "Who are the main users, and what is the one task they must complete easily?", readings: ["Large buttons and few steps for older users", "Fast keyboard-driven flow for power users"] },
  { pattern: /\b(responsive)\b/i, field: P, reason: "Responsive is clear in principle, but target devices are not named.", question: "Which devices matter most: phones, tablets, desktops?", readings: ["Mobile-first, desktop secondary", "Desktop-first, works on phones"] },
  // Time
  { pattern: /\b(asap|a\.s\.a\.p|as soon as possible)\b/i, field: T, reason: "No date is given, so the deadline cannot be planned.", question: "What is the latest date this must be live, and is anything driving that date?", readings: ["Within 3-5 days", "Within this month"] },
  { pattern: /\b(quickly|quick|urgent(ly)?|soon|jaldi|jaldi se|right away|immediately)\b/i, field: T, reason: "A speed word, not a date.", question: "By what exact date do you need it?", readings: ["About 1 week", "About 6 weeks"] },
  // Budget
  { pattern: /\b(low budget|tight budget|budget (thoda |bahut )?kam|kam budget|cheap|affordable|reasonable (price|cost|budget)|budget[- ]friendly|minimal cost)\b/i, field: B, reason: "Budget is mentioned but no amount is given.", question: "What budget range do you have in mind for this project?", readings: ["Under ₹10,000", "₹30,000-50,000"] },
  // Scope
  { pattern: /\b(like|similar to|same as) (amazon|flipkart|zomato|swiggy|uber|ola|instagram|facebook|airbnb|netflix|myntra|meesho|paytm|whatsapp|youtube)\b/i, field: F, reason: "Comparing to a large platform hides hundreds of features.", question: "Which 3-5 features of that platform do you actually need in the first version?", readings: ["Just a product list and cart", "Full marketplace with sellers, payments and tracking"] },
  { pattern: /\b(etc\.?|and so on|and all|and more|and other stuff|all (the )?features|standard features|necessary features|all required features)\b/i, field: F, reason: "Open-ended list: the full scope is not stated.", question: "Could you list every feature you expect, so nothing is left out?", readings: ["Only the items already named", "Many more features the client assumes"] },
  { pattern: /\b(few|some|couple of|multiple) (pages|screens)\b/i, field: P, reason: "Page count is not specific.", question: "How many pages or screens do you need, and what are they called?", readings: ["3 pages", "8-10 pages"] },
  { pattern: /\b(fast|scalable|secure|high[- ]quality|best|good|nice|proper|complete|full[- ]fledged|world[- ]class|seo[- ]friendly)\b/i, field: F, reason: "A quality word with no measurable target.", question: "How will you judge this as done well? Is there a number or test we should meet?", readings: ["Works for 100 users a day", "Works for 100,000 users a day"] },
];
