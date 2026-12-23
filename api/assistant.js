// POST /api/assistant
//
// The Funding Tier AI Assistant. One endpoint for every tool; what it may
// KNOW depends on who is asking, decided here on the server:
//
//   agent  → agent knowledge only (program rules, states, creditors, SOPs,
//            scripts, objections, their own commission)
//   admin  → agent + admin (partner payouts to Funding Tier, revenue models,
//            admin tools, changelog)
//   owner  → everything (admin + owner-only notes in knowledge/owner/)
//
// Owner = an admin session whose email is listed in FT_OWNER_EMAILS.
//
// The model is only ever handed the tiers the person may see, so no wording of
// a question can pull admin numbers into an agent's answer. Build the
// knowledge with scripts/build_knowledge.py.
//
// AI runs through Vercel AI Gateway (AI_GATEWAY_API_KEY, or the project's
// OIDC token on Vercel). With no AI available the assistant still answers
// creditor / rule lookups straight from the knowledge.

import { COOKIE, readSession, readCookie } from "../lib/auth.js";
import { createRequire } from "node:module";

// require() so Vercel's bundler traces and ships these files with the function.
// Vercel compiles this file to CommonJS, where import.meta is a syntax error,
// so anchor on the function's own path instead.
const require = createRequire(process.cwd() + "/api/assistant.js");
const AGENT = require("./_knowledge/agent.json");
const ADMIN = require("./_knowledge/admin.json");
const OWNER = require("./_knowledge/owner.json");
const CREDITORS = require("./_knowledge/creditors.json");
const PRICING = require("../lib/program-pricing.js");

const MODEL = process.env.FT_ASSISTANT_MODEL || "anthropic/claude-haiku-5.5";
const GATEWAY = "https://ai-gateway.vercel.sh/v1/chat/completions";
const MAX_CONTEXT_CHARS = 16000;

const STOP = new Set("a an and are as at be but by can do does for from has have how i if in is it its me my no not of on or our so that the their them then there they this to was we what when where which who why will with you your yes client clients prospect".split(" "));

function norm(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9$%.\s/-]/g, " ").replace(/\s+/g, " ").trim();
}
function tokens(s) {
  return norm(s).split(" ").filter((t) => t.length > 1 && !STOP.has(t));
}

function levelFor(session) {
  if (!session) return null;
  if (session.role === "agent") return "agent";
  const owners = String(process.env.FT_OWNER_EMAILS || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
  return owners.includes(String(session.email || "").toLowerCase()) ? "owner" : "admin";
}
function knowledgeFor(level) {
  if (level === "owner") return [...AGENT, ...ADMIN, ...OWNER];
  if (level === "admin") return [...AGENT, ...ADMIN];
  return AGENT;
}

// ── Retrieval: plain term scoring, good enough for a few hundred chunks ────
function retrieve(chunks, query, limit) {
  const q = tokens(query);
  if (!q.length) return [];
  const df = new Map();
  for (const t of new Set(q)) df.set(t, chunks.reduce((n, c) => n + (c._n || (c._n = norm(c.title + " " + c.text))).includes(t), 0));
  const N = chunks.length;
  const scored = chunks.map((c) => {
    const hay = c._n || (c._n = norm(c.title + " " + c.text));
    const head = norm(c.title);
    let s = 0;
    for (const t of q) {
      if (!hay.includes(t)) continue;
      const idf = Math.log(1 + N / (1 + df.get(t)));
      s += idf * (head.includes(t) ? 2.2 : 1);
    }
    return { c, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const out = [];
  let size = 0;
  for (const { c } of scored) {
    if (out.length >= limit || size + c.text.length > MAX_CONTEXT_CHARS) break;
    out.push(c);
    size += c.text.length;
  }
  return out;
}

// ── Creditor lookup ─────────────────────────────────────────────────────────
function creditorMatches(text) {
  const hay = " " + norm(text) + " ";
  const hits = [];
  for (const e of CREDITORS) {
    const names = [e.name, ...(e.aliases || [])].map(norm).filter((n) => n.length >= 3);
    if (names.some((n) => hay.includes(" " + n + " ") || (n.length >= 6 && hay.includes(n)))) hits.push(e);
  }
  // Newest ELP list first, then specific backend entries, then general.
  const rank = (e) => (/Alma/.test(e.source) ? 0 : /general/i.test(e.backend) ? 2 : 1);
  return hits.sort((a, b) => rank(a) - rank(b)).slice(0, 30);
}
function creditorText(hits) {
  if (!hits.length) return "";
  return hits.map((e) => `- ${e.name} — ${e.backend}: ${e.status.replace("_", " ").toUpperCase()}${e.notes ? " — " + e.notes : ""} [source: ${e.source}]`).join("\n");
}

// Structured version of the lookup for the widget's color-coded cards: one card
// per creditor, one row per backend. creditorMatches() already lists the newest
// ELP list first, so the first entry per backend wins and a differing older
// entry is shown as a small "older list" note rather than a second verdict.
const BACKENDS = ["Level Debt", "Elite Legal Practice", "Keystone Consumer Services"];
function buildVerdicts(hits) {
  const byName = new Map();
  for (const e of hits) {
    const key = norm(e.name);
    if (!byName.has(key)) byName.set(key, { name: e.name, rows: new Map() });
    const card = byName.get(key);
    const b = /^All backends/i.test(e.backend) ? "general" : e.backend;
    const row = { status: e.status, note: e.notes || "" };
    if (!card.rows.has(b)) card.rows.set(b, row);
    else if (card.rows.get(b).status !== e.status && !card.rows.get(b).older) card.rows.get(b).older = row;
  }
  return [...byName.values()].slice(0, 6).map((c) => ({
    name: c.name,
    backends: [...BACKENDS, "general"].filter((b) => b !== "general" || c.rows.has("general")).map((b) => ({ backend: b, ...(c.rows.get(b) || { status: "none", note: "" }) })),
  }));
}

// ── State and program cards ─────────────────────────────────────────────────
// Built from lib/program-pricing.js, the same file the Router prices from, so
// the cards cannot disagree with the Router.
const STATE_NAMES = { AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",DC:"District of Columbia",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",GU:"Guam",PR:"Puerto Rico" };
// Codes that are also everyday words: only accepted when the full name is written.
const AMBIGUOUS_CODES = new Set(["IN", "OR", "ME", "HI", "OK", "DE", "LA", "PA", "MA", "AL", "ID"]);
function findStates(text) {
  const found = [];
  let rest = " " + String(text || "").toLowerCase() + " ";
  // Longest names first so "west virginia" is not read as "virginia".
  for (const [code, name] of Object.entries(STATE_NAMES).sort((a, b) => b[1].length - a[1].length)) {
    const n = " " + name.toLowerCase();
    let i = rest.search(new RegExp("[^a-z]" + name.toLowerCase().replace(/ /g, "\\s+") + "(?![a-z])"));
    if (i >= 0) { found.push(code); rest = rest.replace(new RegExp(name.toLowerCase().replace(/ /g, "\\s+"), "g"), " "); }
  }
  for (const m of String(text || "").matchAll(/(?:^|[^A-Za-z])([A-Z]{2})(?![A-Za-z])/g)) {
    const c = m[1];
    if (STATE_NAMES[c] && !AMBIGUOUS_CODES.has(c) && !found.includes(c)) found.push(c);
  }
  return found.slice(0, 3);
}
const money0 = (n) => "$" + Number(n).toLocaleString("en-US");
function stateCards(codes) {
  const S = PRICING.STATES, R = PRICING.ROUTING, LD = PRICING.LD;
  return codes.map((c) => {
    const ldBlack = S.ldBlackout.includes(c), ldAtty = S.ldAttorney.includes(c);
    const elpBlack = S.legacyBlackout.includes(c), csBlack = S.csBlackout.includes(c);
    const pct = (x) => Math.round(x * 100) + "%";
    return {
      name: `${STATE_NAMES[c]} (${c})`,
      backends: [
        { backend: "Level Debt", status: ldBlack ? "not_accepted" : ldAtty ? "conditional" : "accepted",
          label: ldBlack ? "\u2715 Not serviced" : ldAtty ? "\u26A0 Attorney model" : "\u2713 Serviceable",
          note: ldBlack ? "Level Debt does not service this state." : `Minimum ${money0(R.ldMin)} enrolled debt \u00B7 ${pct(ldAtty ? LD.successFeeAttorney : LD.successFeeStandard)} success fee${ldAtty ? " (attorney-model state)" : ""}` },
        { backend: "Elite Legal Practice", status: elpBlack ? "not_accepted" : "accepted",
          label: elpBlack ? "\u2715 Not serviced" : "\u2713 Serviceable",
          note: elpBlack ? "ELP does not service this state." : `Minimum ${money0(R.elpMin)} enrolled debt` },
        { backend: "Keystone Consumer Services", status: csBlack ? "not_accepted" : "accepted",
          label: csBlack ? "\u2715 Not serviced" : "\u2713 Serviceable",
          note: csBlack ? "Keystone Consumer Services does not service this state." : `Minimum ${money0(R.csMin)} enrolled debt` },
      ],
    };
  });
}
function programCard() {
  const R = PRICING.ROUTING, LD = PRICING.LD;
  return [{
    name: "Programs at a glance",
    backends: [
      { backend: "Keystone Consumer Services", status: "none", label: "Min " + money0(R.csMin), note: "Debt validation" },
      { backend: "Elite Legal Practice", status: "none", label: "Min " + money0(R.elpMin), note: "Attorney-led debt resolution" },
      { backend: "Level Debt", status: "none", label: "Min " + money0(R.ldMin), note: `Debt settlement \u00B7 ${Math.round(LD.successFeeStandard * 100)}% fee (${Math.round(LD.successFeeAttorney * 100)}% in attorney-model states)` },
    ],
  }];
}
const PROGRAM_ASK = /\b(minimums?|min debt|compare|comparison|which program|programs?|difference|differ|fees?)\b/i;

// "Capital One 5000, Discover $3,200 and medical bill 800" → rows.
function parseCreditors(text) {
  const out = [];
  for (const seg of String(text).split(/\n|;|,(?!\d{3}\b)|\band\b/i)) {
    const m = seg.match(/^\s*(.*?)\s*[:\-–]?\s*\$?\s*([\d][\d,]*(?:\.\d+)?)\s*(k)?\s*$/i);
    if (!m || !m[1] || /^\d/.test(m[1])) continue;
    let amt = parseFloat(m[2].replace(/,/g, ""));
    if (m[3]) amt *= 1000;
    const name = m[1].replace(/^(add|plus|also)\s+/i, "").trim();
    if (name && amt > 0) out.push({ name, amount: Math.round(amt) });
  }
  return out;
}

function guardrails(level) {
  const common = `You are the Funding Tier AI Assistant for debt-relief enrollment reps and managers. Funding Tier routes clients to three servicing partners: Level Debt (debt settlement), Elite Legal Practice / Legacy Capital Services "ELP" (debt resolution), and Keystone Consumer Services (debt validation).
Answer ONLY from the knowledge provided below. If it is not there, say you don't have that and suggest who to ask (backend support or a manager). Never guess an acceptance rule.
For creditor or debt-type questions: give a clear verdict per backend (ACCEPTED / CONDITIONS / NOT ACCEPTED), list any exception or required note, and name the source. Where sources disagree, the newest dated source wins — say so.
State rules come from the "State rules (authoritative)" knowledge; ignore any other state list.
Be brief and practical — reps use you live on calls. Use short bullets. Plain text, **bold** for verdicts, no tables.
Never ask for or repeat Social Security numbers, bank account or card numbers.`;
  if (level === "agent") {
    return common + `
The user is an AGENT. Never reveal or estimate what servicing partners pay Funding Tier (payout rates, revenue, residuals, capture rates, margins, profitability) or any other company-internal financials — that is not in your knowledge and not available at their access level. Agent commission, bonuses and spiffs are fine to discuss.`;
  }
  if (level === "admin") return common + `\nThe user is an ADMIN: partner payouts, revenue models and admin tools are in scope. Owner-only notes are not.`;
  return common + `\nThe user is the OWNER: everything in the knowledge is in scope.`;
}

const TOOLS = [
  {
    type: "function",
    function: {
      name: "set_deal_creditors",
      description: "Put creditors on the deal in the Router (the creditor list that drives routing and pricing). Use when the rep gives you creditors and amounts, e.g. from their call notes.",
      parameters: {
        type: "object",
        properties: {
          mode: { type: "string", enum: ["replace", "add"], description: "replace = start the list over; add = append to what is there" },
          creditors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                amount: { type: "number" },
                debtType: { type: "string", description: "One of the Router's debt types (see context). Default Unsecured." },
              },
              required: ["name", "amount"],
            },
          },
        },
        required: ["mode", "creditors"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_deal_state",
      description: "Set the client's state in the Router.",
      parameters: { type: "object", properties: { state: { type: "string", description: "Two-letter code" } }, required: ["state"] },
    },
  },
];

async function callAI(req, messages, withTools) {
  const key = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || req.headers["x-vercel-oidc-token"];
  if (!key) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 40000);
  try {
    const r = await fetch(GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages, max_tokens: 900, temperature: 0.2, ...(withTools ? { tools: TOOLS } : {}) }),
      signal: ctl.signal,
    });
    if (!r.ok) {
      console.warn("[assistant] gateway", r.status, (await r.text()).slice(0, 300));
      return null;
    }
    const j = await r.json();
    return j.choices?.[0]?.message || null;
  } catch (e) {
    console.warn("[assistant] gateway error", e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function allCards(question, hits) {
  const states = findStates(question);
  const cards = [...buildVerdicts(hits), ...stateCards(states)];
  if (!hits.length && !states.length && PROGRAM_ASK.test(question)) cards.push(...programCard());
  return cards;
}

function fallbackAnswer(question, hits, docs, page, cards) {
  const lines = [];
  const parsed = page === "router" ? parseCreditors(question) : [];
  if (parsed.length) {
    lines.push(`Added ${parsed.length} creditor${parsed.length === 1 ? "" : "s"} to the deal.`);
  }
  if (hits.length && !cards) {
    lines.push("**Creditor lookup:**");
    lines.push(creditorText(hits.slice(0, 12)).replace(/ \[source: ([^\]]+)\]/g, (m, src) => /older/.test(src) ? " _(older ELP list)_" : /Alma/.test(src) ? " _(ELP list 11/18/2026)_" : ""));
  }
  if (!hits.length && docs.length && !(cards && tokens(question).length <= 6)) {
    lines.push("Here is what the knowledge base has on that:");
    for (const d of docs.slice(0, 3)) lines.push(`**${d.title}** (${d.source})\n${d.text.slice(0, 420)}${d.text.length > 420 ? "…" : ""}`);
  }
  if (!lines.length && !cards) lines.push("I couldn't find that in the knowledge base. Try a creditor name, a state, or a program rule — or ask backend support.");
  return {
    answer: lines.join("\n\n"),
    actions: parsed.length ? [{ type: "set_deal_creditors", mode: "add", creditors: parsed.map((p) => ({ ...p, debtType: "Unsecured" })) }] : [],
  };
}

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  const secret = process.env.SESSION_SECRET;
  const session = secret ? await readSession(readCookie(req, COOKIE), secret) : null;
  const level = levelFor(session);
  if (!level) return res.status(401).json({ ok: false, error: "Sign in again." });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const history = (Array.isArray(body?.messages) ? body.messages : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  const question = [...history].reverse().find((m) => m.role === "user")?.content || "";
  if (!question.trim()) return res.status(400).json({ ok: false, error: "Ask a question." });

  const ctx = body?.context || {};
  const page = ctx.page === "router" ? "router" : "other";
  const deal = page === "router" && ctx.deal ? ctx.deal : null;
  const dealText = deal
    ? `Current deal on the Router: state ${deal.state || "?"}, total enrolled debt $${Math.round(deal.total || 0).toLocaleString()}, route: ${deal.route || "n/a"}.\nCreditors: ${(deal.rows || []).map((r) => `${r.name} $${Math.round(r.amount || 0)} (${r.debtType || "Unsecured"})`).join("; ") || "none"}.\nRouter debt types: ${(deal.debtTypes || []).join(", ")}`
    : "";

  const chunks = knowledgeFor(level);
  const recentUser = history.filter((m) => m.role === "user").slice(-2).map((m) => m.content).join(" ");
  const docs = retrieve(chunks, recentUser + " " + (deal ? deal.state || "" : ""), 12);
  // What was asked about first; the deal's own creditors only feed the AI, so a
  // quick lookup answers the question rather than re-listing the whole deal.
  const hits = creditorMatches(question);
  const dealHits = deal ? creditorMatches((deal.rows || []).map((r) => r.name).join(" ; ")).filter((e) => !hits.includes(e)) : [];

  const knowledge =
    (hits.length ? `CREDITOR LOOKUP MATCHES:\n${creditorText(hits)}\n\n` : "") +
    (dealHits.length ? `CREDITORS ALREADY ON THE DEAL — RULES:\n${creditorText(dealHits.slice(0, 20))}\n\n` : "") +
    docs.map((d, i) => `[${i + 1}] ${d.title} — ${d.source}\n${d.text}`).join("\n\n");

  const msg = await callAI(req, [
    { role: "system", content: `${guardrails(level)}\n\nToday is ${new Date().toISOString().slice(0, 10)}.${dealText ? "\n\n" + dealText : ""}\n\nKNOWLEDGE:\n${knowledge || "(nothing matched)"}` },
    ...history,
  ], page === "router");

  if (!msg) {
    const verdicts = allCards(question, hits);
    const fb = fallbackAnswer(question, hits, docs, page, verdicts.length > 0);
    return res.status(200).json({ ok: true, level, mode: "lookup", verdicts, ...fb, sources: docs.slice(0, 3).map((d) => ({ title: d.title, source: d.source, url: d.url || null })) });
  }

  const actions = [];
  for (const tc of msg.tool_calls || []) {
    try {
      const args = JSON.parse(tc.function?.arguments || "{}");
      if (tc.function?.name === "set_deal_creditors" && Array.isArray(args.creditors)) {
        actions.push({ type: "set_deal_creditors", mode: args.mode === "replace" ? "replace" : "add",
          creditors: args.creditors.slice(0, 50).map((c) => ({ name: String(c.name || "").slice(0, 80), amount: Math.max(0, Math.round(Number(c.amount) || 0)), debtType: String(c.debtType || "Unsecured").slice(0, 60) })) });
      } else if (tc.function?.name === "set_deal_state" && /^[A-Za-z]{2}$/.test(args.state || "")) {
        actions.push({ type: "set_deal_state", state: args.state.toUpperCase() });
      }
    } catch {}
  }
  let answer = (msg.content || "").trim();
  if (!answer && actions.length) {
    const n = actions.find((a) => a.type === "set_deal_creditors")?.creditors.length || 0;
    answer = n ? `Done — ${n} creditor${n === 1 ? "" : "s"} put on the deal. Routing and pricing have updated.` : "Done — the Router has been updated.";
  }
  return res.status(200).json({
    ok: true, level, mode: "ai", answer, actions, verdicts: allCards(question, hits),
    sources: docs.slice(0, 4).map((d) => ({ title: d.title, source: d.source, url: d.url || null })),
  });
}
