"use client";

import { useMemo, useRef, useState } from "react";
import type { AnalysisResult, ReviewItem, Status } from "@/lib/types";
import { PROJECT_TYPE_LABELS } from "@/lib/checklists";

const SAMPLES: { label: string; text: string }[] = [
  { label: "Problem statement example", text: "Build a modern website quickly" },
  { label: "Bakery (Hinglish)", text: "Hi, need a website for my bakery with online ordering. Should look modern. Need it ASAP, launching before 15 Jan. Bhai, budget thoda kam hai, please adjust." },
  { label: "Gym app", text: "We want an Android and iOS app for our gym like Instagram, with login, payments and push notifications. Budget is Rs 80,000. I will provide the logo and photos. Deadline in 6 weeks. Should be user friendly." },
  { label: "Logo + cards", text: "Need a logo and visiting cards for my CA firm. Something professional and clean, blue and white colours. 2 rounds of revisions. Can you share by next week?" },
];

const STATUS_LABEL: Record<Status, string> = { confirmed: "Confirmed", unclear: "Unclear", missing: "Missing" };
type Tab = "review" | "brief" | "checklist" | "questions";

interface BriefRow { label: string; value: string; original: string; confirmed: boolean; quotes: string[] }
interface CheckRow { text: string; done: boolean; confirmed: boolean; quote?: string; added?: boolean }

export default function Home() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [tab, setTab] = useState<Tab>("review");
  const [active, setActive] = useState<string | null>(null);
  const [brief, setBrief] = useState<BriefRow[]>([]);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [questions, setQuestions] = useState("");
  const [copied, setCopied] = useState("");
  const originalRef = useRef<HTMLDivElement>(null);

  async function run() {
    setError("");
    if (input.trim().length < 5) { setError("Please paste a project request first."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ request: input }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      const r = data as AnalysisResult;
      setResult(r);
      setTab("review");
      setActive(null);
      setBrief(r.brief.map((b) => ({ label: b.label, value: b.value, original: b.value, confirmed: b.confirmed, quotes: b.quotes })));
      setChecks(r.checklist.map((c) => ({ text: c.text, done: false, confirmed: c.confirmed, quote: c.quote })));
      setQuestions(r.questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setInput(""); setResult(null); setError(""); setActive(null);
  }

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      setError("Copy failed. Please select the text and copy it manually.");
    }
  }

  function focusItem(it: ReviewItem) {
    setActive(it.id);
    if (it.start !== undefined) {
      const el = document.getElementById(`hl-${it.id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  const briefText = useMemo(() => {
    if (!result) return "";
    const lines = [`PROJECT BRIEF (draft) - ${PROJECT_TYPE_LABELS[result.projectType]}`, ""];
    brief.forEach((b) => {
      const tag = b.value !== b.original ? " [added by you]" : b.confirmed ? "" : "";
      lines.push(`${b.label}: ${b.value}${tag}`);
    });
    lines.push("", "Only details stated by the client are filled in. Everything else is marked To be confirmed.");
    return lines.join("\n");
  }, [brief, result]);

  const checklistText = useMemo(() => checks.map((c) => `[${c.done ? "x" : " "}] ${c.text}`).join("\n"), [checks]);
  const whatsappText = useMemo(() => `Hi! Thanks for sharing the project details. Before I start, a few quick questions so we are on the same page:\n\n${questions}\n\nThank you!`, [questions]);

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <h1>BriefReady</h1>
          <p className="tag">Paste a client request. See what is <b className="t-c">confirmed</b>, what is <b className="t-u">unclear</b> and what is <b className="t-m">missing</b>, with every point tied to the client&apos;s own words.</p>
        </div>
      </header>

      <section className="card input" aria-label="Project request">
        <label htmlFor="req" className="lbl">Project request (from chat or email)</label>
        <textarea id="req" value={input} onChange={(e) => setInput(e.target.value)} maxLength={5000} rows={5}
          placeholder='e.g. "Build a modern website quickly"' />
        <div className="row">
          <div className="samples">
            <span className="muted">Try:</span>
            {SAMPLES.map((s) => (
              <button key={s.label} className="chip" onClick={() => { setInput(s.text); setResult(null); }}>{s.label}</button>
            ))}
          </div>
          <div className="actions">
            <span className="muted small">{input.length}/5000</span>
            <button className="ghost" onClick={reset}>Clear</button>
            <button className="primary" onClick={run} disabled={loading}>{loading ? "Reviewing..." : "Review request"}</button>
          </div>
        </div>
        <p className="privacy">Privacy: requests are not stored. Phone numbers and emails are masked before the AI step. Please do not paste confidential data.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {result && (
        <>
          <section className="stats" aria-label="Summary">
            <span className="pill confirmed">{result.stats.confirmed} Confirmed</span>
            <span className="pill unclear">{result.stats.unclear} Unclear</span>
            <span className="pill missing">{result.stats.missing} Missing</span>
            <span className="stat">Quotes verified: <b>{result.stats.quotesVerified}/{result.stats.quotesChecked}</b></span>
            {result.stats.aiQuotesRejected > 0 && <span className="stat">AI quotes rejected: <b>{result.stats.aiQuotesRejected}</b></span>}
            <span className="stat">Type: <b>{PROJECT_TYPE_LABELS[result.projectType]}</b></span>
            <span className={`stat mode ${result.mode === "ai+rules" ? "on" : "off"}`}>{result.mode === "ai+rules" ? "AI + rules" : "Rules only"}</span>
          </section>
          {result.notice && <p className="notice">{result.notice}</p>}

          <div className="grid">
            <section className="card original" aria-label="Original request">
              <h2>Original request</h2>
              <div ref={originalRef} className="orig"><Highlighted text={result.request} items={result.items} active={active} onPick={(id) => { setActive(id); setTab("review"); document.getElementById(`it-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }} /></div>
              <p className="legend"><span className="sw c" /> confirmed phrase <span className="sw u" /> vague phrase. Click a phrase or a point to link them.</p>
            </section>

            <section className="card out" aria-label="Review">
              <nav className="tabs" role="tablist">
                {(["review", "brief", "checklist", "questions"] as Tab[]).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
                    {t === "review" ? "Review" : t === "brief" ? "Brief" : t === "checklist" ? "Checklist" : `Questions (${result.questions.length})`}
                  </button>
                ))}
              </nav>

              {tab === "review" && (
                <ul className="items">
                  {result.items.map((it) => (
                    <li key={it.id} id={`it-${it.id}`} className={`item ${it.status} ${active === it.id ? "active" : ""}`} onClick={() => focusItem(it)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && focusItem(it)}>
                      <div className="ih">
                        <span className={`pill ${it.status}`}>{STATUS_LABEL[it.status]}</span>
                        <b>{it.status === "confirmed" ? `${it.title}: ${it.value}` : it.title}</b>
                        {it.source === "ai" && <span className="src">AI, verified</span>}
                      </div>
                      {it.quote && <p className="quote">Client wrote: &ldquo;{it.quote}&rdquo;</p>}
                      {it.reason && <p className="reason">{it.reason}</p>}
                      {it.readings && (
                        <div className="readings">
                          <span className="ill">Two possible readings (illustration only, not a fact):</span>
                          <span>A: {it.readings[0]}</span><span>B: {it.readings[1]}</span>
                        </div>
                      )}
                      {it.question && it.status !== "confirmed" && <p className="ask">Ask: {it.question}</p>}
                    </li>
                  ))}
                </ul>
              )}

              {tab === "brief" && (
                <div>
                  <div className="toolbar"><span className="muted small">Built only from Confirmed points. Edit any field; your edits are marked &ldquo;Added by you&rdquo;.</span>
                    <button className="primary sm" onClick={() => copy("brief", briefText)}>{copied === "brief" ? "Copied" : "Copy brief"}</button></div>
                  <div className="brief">
                    {brief.map((b, i) => {
                      const edited = b.value !== b.original;
                      const state = edited ? "added" : b.confirmed ? "confirmed" : "tbc";
                      return (
                        <div key={b.label} className="bf">
                          <label htmlFor={`bf-${i}`}>{b.label}
                            <span className={`badge ${state}`}>{edited ? "Added by you" : b.confirmed ? "From client (quoted)" : "To be confirmed"}</span>
                          </label>
                          <input id={`bf-${i}`} value={b.value} onChange={(e) => setBrief((prev) => prev.map((p, j) => (j === i ? { ...p, value: e.target.value } : p)))} />
                          {b.confirmed && !edited && <span className="qsmall">&ldquo;{b.quotes.join("”, “")}&rdquo;</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === "checklist" && (
                <div>
                  <div className="toolbar"><span className="muted small">Deliverables checklist. Unresolved items stay To be confirmed.</span>
                    <button className="primary sm" onClick={() => copy("check", checklistText)}>{copied === "check" ? "Copied" : "Copy checklist"}</button></div>
                  <ul className="checks">
                    {checks.map((c, i) => (
                      <li key={i} className={c.confirmed ? "" : "tbc"}>
                        <input type="checkbox" aria-label="done" checked={c.done} onChange={(e) => setChecks((p) => p.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))} />
                        <input className="ct" value={c.text} onChange={(e) => setChecks((p) => p.map((x, j) => (j === i ? { ...x, text: e.target.value, added: true } : x)))} />
                        {c.added && <span className="badge added">Added by you</span>}
                        <button className="x" aria-label="Remove item" onClick={() => setChecks((p) => p.filter((_, j) => j !== i))}>×</button>
                      </li>
                    ))}
                  </ul>
                  <button className="ghost sm" onClick={() => setChecks((p) => [...p, { text: "New item", done: false, confirmed: false, added: true }])}>+ Add item</button>
                </div>
              )}

              {tab === "questions" && (
                <div>
                  <div className="toolbar"><span className="muted small">Ordered by how much each one blocks the work. Edit freely before sending.</span>
                    <span className="btns">
                      <button className="ghost sm" onClick={() => copy("q", questions)}>{copied === "q" ? "Copied" : "Copy"}</button>
                      <button className="primary sm" onClick={() => copy("wa", whatsappText)}>{copied === "wa" ? "Copied" : "Copy as WhatsApp message"}</button>
                    </span></div>
                  <textarea className="qs" value={questions} onChange={(e) => setQuestions(e.target.value)} rows={Math.max(8, result.questions.length + 2)} aria-label="Client questions" />
                  <ul className="whys">
                    {result.questions.map((q, i) => <li key={i}><b>{i + 1}.</b> {q.why}</li>)}
                  </ul>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <footer className="foot">BriefReady drafts a brief for you to check. It never fills in details the client did not state. AI: Google Gemini (when configured), with every quote verified by code.</footer>
    </main>
  );
}

function Highlighted({ text, items, active, onPick }: { text: string; items: ReviewItem[]; active: string | null; onPick: (id: string) => void }) {
  // Non-overlapping spans: unclear first (short, specific), then confirmed.
  const spans: ReviewItem[] = [];
  const quoted = items.filter((i) => i.start !== undefined && i.end !== undefined);
  for (const it of [...quoted.filter((i) => i.status === "unclear"), ...quoted.filter((i) => i.status === "confirmed")]) {
    if (!spans.some((s) => s.start! < it.end! && it.start! < s.end!)) spans.push(it);
  }
  spans.sort((a, b) => a.start! - b.start!);
  const parts: React.ReactNode[] = [];
  let pos = 0;
  spans.forEach((s) => {
    if (s.start! > pos) parts.push(text.slice(pos, s.start));
    parts.push(
      <mark key={s.id} id={`hl-${s.id}`} className={`${s.status} ${active === s.id ? "active" : ""}`} onClick={() => onPick(s.id)} title={s.title}>
        {text.slice(s.start, s.end)}
      </mark>
    );
    pos = s.end!;
  });
  if (pos < text.length) parts.push(text.slice(pos));
  return <>{parts}</>;
}
