# BriefReady

Paste a client's project request. BriefReady returns an editable draft brief that separates what the client **confirmed** from what is **unclear** or **missing**, quotes the client's exact words for every point, and suggests a short, prioritised list of questions to send back.

Built for CodeAstra India 2026 (problem statement: *BriefReady Project Brief Review*).

- **Live demo:** _add your Vercel link_
- **Repository:** _add your GitHub link_

## The core promise

> Nothing the client did not say is ever shown as a fact.

1. Every Confirmed or Unclear point carries a quote from the request.
2. Code (not the AI) checks that each quote appears in the request, ignoring only letter case and extra spaces. A quote that is not found is removed.
3. The brief and checklist are built **only** from Confirmed points. Every other field says **To be confirmed**.
4. Anything the user types is marked **Added by you**, never "From client".

## Features (Round 2)

- Paste one request; the original is shown beside the review with confirmed phrases (green) and vague phrases (amber) highlighted
- Click a phrase to jump to its point, or a point to see its phrase
- Labels: **Confirmed** (quote), **Unclear** (quote + why + question), **Missing** (decision not settled + question)
- Vague-term detection: "modern", "simple", "ASAP", "quickly", "like Amazon", "etc", "budget thoda kam", "jaldi" and more
- "Two readings" for each vague term, clearly marked as an illustration, not a fact
- Project-type checklists (website, mobile app, design/branding, general software) to find Missing decisions
- Editable brief, editable deliverables checklist (tick, edit, add, remove), editable questions
- Copy brief, copy checklist, copy questions, **copy as WhatsApp message**
- Summary bar: counts, quotes verified (x/y), AI quotes rejected, project type, mode
- Works without AI: if no key is set or the AI call fails, a rules-only review still runs, with a visible notice
- Privacy: nothing stored; phone numbers and emails masked before the AI call; input limit 5,000 characters; rate limit 20 requests/min per IP
- Hinglish-friendly, responsive layout, keyboard accessible, labels are text not colour alone

## Architecture

```
Browser (Next.js / React page)
   │  POST /api/analyze { request }
   ▼
API route (Next.js, Node runtime)
   ├─ 1. Rules engine (lib/rules.ts)         deterministic extraction + vague-term list
   ├─ 2. Gemini 2.5 Flash (lib/llm.ts)       optional, strict JSON schema, temperature 0, PII masked
   ├─ 3. Quote validator (lib/text.ts)       every quote must be in the request, else dropped
   ├─ 4. Checklist (lib/checklists.ts)       required decisions per project type → Missing
   └─ 5. Brief / checklist / questions      built from Confirmed only (lib/analyze.ts)
```

### Main technical decisions

| Decision | Why |
|---|---|
| One Next.js app (UI + API route) | One repo, one deploy, fewer moving parts in a 72-hour build |
| Rules + AI, not AI alone | AI reads context well but can invent; rules are consistent and catch what is absent |
| Validator in plain code | The "no invented facts" promise is enforced by code, not by trusting the model |
| AI "confirmed" quote that is only a vague word is downgraded to Unclear | "modern" can never become a confirmed requirement |
| Rules-only fallback | The app keeps working if the AI is down, slow or not configured |
| No database | Requests are never stored |

## Run locally

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY (optional)
npm run dev                  # http://localhost:3000
npm test                     # test suite
```

## Deploy (Vercel)

1. Push this folder to a public GitHub repository.
2. On vercel.com → Add New → Project → import the repo (framework: Next.js, no settings to change).
3. Add the environment variable `GEMINI_API_KEY` (free key from Google AI Studio). Deploy.

## Testing

`npm test` runs 20 hand-written sample requests (English and Hinglish; websites, apps, design, software) plus guard tests with a fake AI that invents quotes.

| Measure | Result |
|---|---|
| Quotes verified verbatim | 106/106 (100%) |
| Expected vague terms caught | 25/25 |
| Expected Missing decisions flagged | 47/47 |
| AI guard: invented quotes rejected, vague "confirmed" downgraded, fallback on AI failure | pass |
| Assertions | 326/326 |

The samples and their expected labels were written by the developer while building the rules, so these numbers show the rules behave as designed. They are not an independent accuracy benchmark; that is improvement 1 for Round 3.

## Known limitations

- Rules are English/Hinglish keyword patterns; unusual phrasing may be missed in rules-only mode.
- Deadline phrases like "next week" are accepted as stated, not converted into dates.
- Missing decisions depend on detecting the project type; very unusual projects fall back to a general checklist.

## Disclosure

- AI model in the product: Google Gemini 2.5 Flash (via the Gemini API), only when `GEMINI_API_KEY` is set.
- Libraries: Next.js, React, TypeScript, tsx (tests). No templates or UI kits.
- This project was built with AI coding assistance (Claude by Anthropic), as allowed by the event rules.
