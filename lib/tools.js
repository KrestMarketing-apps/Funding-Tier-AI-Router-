// The tool directory. One list, one place to edit.
//
// This is what fills the toolkit header for everyone, filtered by role before
// it ever leaves the server — an agent's browser never receives the admin
// entries, so the menu is not a map of what to go guessing at.
//
// TO ADD A TOOL: add a row here, and add a matching rule in middleware.ts.
// The two are deliberately separate: this list decides what people SEE, and
// middleware decides what they can REACH. A tool missing from this file is
// still protected; a tool missing from middleware is still locked by the
// default-deny rule. Neither omission can open anything up.
//
// TWO SECTIONS, NOT MORE. Every tool belongs to exactly one audience, and the
// section names match the roles: "Agents" and "Admins". The old "Daily work"
// split cut across that — it grouped by when you use a thing rather than who
// may use it, so the menu said one thing and the gate said another. If a new
// tool does not obviously belong to one of these two, that is a sign the tool
// needs a decision about who it is for, not that the menu needs a third group.

/**
 * role:     "agent" — everyone signed in. "admin" — admins only.
 * section:  "Agents" or "Admins". Order within a section is the order shown.
 * href:     path on ai.fundingtier.com, or a full URL for anything external.
 * blurb:    one line, shown on the hub page and under the link in the menu.
 */
export const TOOLS = [
  // ---- Agents -----------------------------------------------------------
  {
    id: "inbound-call-handling",
    label: "Inbound Leads / Call Handling (SOP)",
    href: "/agents/answering-inbound-calls",
    section: "Agents",
    role: "agent",
    blurb: "Contact capture, SSN collection, qualification, backend push, soft pull",
    logo: { initials: "IC", color: "#0F9D8A" },
    flagship: true,
  },
  {
    id: "business-and-prospects",
    label: "Our Business & Our Prospects",
    href: "/agents/our-business-and-clients",
    section: "Agents",
    role: "agent",
    blurb: "Who is calling, what they expect and how to set it straight",
  },
  {
    id: "call-scripts",
    label: "Call Flow + Call Scripts",
    href: "/agents/call-scripts",
    section: "Agents",
    role: "agent",
    blurb: "Call flow, scripts and objection handling",
  },
  {
    id: "deal-router",
    label: "Router",
    href: "/",
    section: "Agents",
    role: "agent",
    // The four things the router actually decides, named here because they
    // are sections inside the one page rather than pages of their own.
    blurb: "Rules, creditors, program availability, comparison",
  },
  {
    id: "debt-settlement-enrollment",
    label: "Debt Settlement Enrollment (SOP)",
    href: "/agents/debt-settlement/level-debt/forth/enrollment-process",
    section: "Agents",
    role: "agent",
    blurb: "Forth walkthrough, eligibility rules, compliance email",
    logo: { initials: "LD", color: "#0F9D8A" },
    flagship: true,
  },
  {
    id: "elp-enrollment",
    label: "Debt Resolution Enrollment (SOP)",
    href: "/agents/debt-resolution/elite-legal-practice/enrollment-process",
    section: "Agents",
    role: "agent",
    blurb: "Salesforce walkthrough, Elite Legal Practice, Titan e-signature",
    logo: { initials: "EL", color: "#B08D57" },
    flagship: true,
  },
  {
    id: "keystone-crm-training",
    label: "Keystone CRM Enrollment Training",
    href: "/agents/debt-validation/keystone-crm",
    section: "Agents",
    role: "agent",
    blurb: "New Keystone CRM: videos, SOP and step sheets",
    logo: { initials: "KC", color: "#0F9D8A" },
    flagship: true,
  },
  {
    id: "consumer-shield-enrollment",
    label: "Debt Validation Enrollment (SOP)",
    href: "/agents/debt-validation/consumer-shield/enrollment-process",
    section: "Agents",
    role: "agent",
    // No walkthrough exists yet — see /agents/debt-validation/consumer-shield/enrollment-process
    // for what's still needed before this can be built out like the other two.
    blurb: "Keystone Consumer Services — walkthrough not yet built",
    logo: { initials: "CS", color: "#3D6FE0" },
    flagship: true,
    wip: true,
  },
  {
    id: "tax-resolution-enrollment",
    label: "Tax Resolution Enrollment (SOP)",
    href: "/agents/tax-resolution/milestone-tax/enrollment-process",
    section: "Agents",
    role: "agent",
    // Milestone Tax Solutions. Built from the Sept 2026 Milestone training call
    // transcript, the Phase 1 script and Milestone's IRS fact sheets — no
    // screenshots or clips yet.
    blurb: "Milestone Tax — Phase 1 investigation + Phase 2 resolution",
    logo: { initials: "MT", color: "#7A4FD0" },
    flagship: true,
  },
  {
    id: "commission-bonuses-spiffs",
    label: "Commission, Bonuses & Spiffs",
    // Replaces the old commission-simulator and bonuses entries — both are
    // now one page. /agents/commission-simulator and /agents/bonuses redirect
    // here via vercel.json for anyone with an old link or bookmark.
    // /agent-tools itself is untouched — that's what the GoHighLevel
    // Marketplace custom page points at, separate from this menu entry.
    href: "/agents/commission-bonuses-spiffs",
    section: "Agents",
    role: "agent",
    blurb: "Full payout math for every product, plus every bonus and SPIFF",
  },
  {
    id: "earnings-simulator",
    label: "Earnings Simulator",
    // Served by funding-tier-agent-tools through the /agent-tools rewrite.
    // Hours, qualified calls, close rate and first-payment fallout in; a
    // month of commission and bonuses out, plus what an NSF'd first draft
    // does to the pay date. Reads the same payRules module the tracker uses.
    href: "/agent-tools/earnings-simulator",
    section: "Agents",
    role: "agent",
    blurb: "What you could make: hours, calls and close rate in, commission and bonuses out",
  },
  {
    id: "my-deals-pay",
    label: "My Deals & Pay",
    // Served by the funding-tier-agent-tools project through the existing
    // /agent-tools rewrite and the DELEGATED gate in middleware.ts — no page
    // or rule is needed in this repo. Each closer sees only their own deals.
    href: "/agent-tools/my-pay",
    section: "Agents",
    role: "agent",
    blurb: "Every deal you closed, when you get paid on it, and why",
  },

  // ---- Admins -----------------------------------------------------------
  {
  id: "agent-ops",
  label: "Agent Ops",
  // Served by the funding-tier-profit-engine project and proxied in by the
  // rewrite in vercel.json — there is no page for it in this repo.
  href: "/admins/agent-ops",
  section: "Admins",
  role: "admin",
  blurb: "Attendance, call detail and backend reconciliation per rep",
},
  {
    id: "operating-model",
    label: "Operating Model",
    // Served by the funding-tier-profit-engine project and proxied in by the
    // rewrite in vercel.json — there is no page for it in this repo.
    href: "/admins/operating-model",
    section: "Admins",
    role: "admin",
    blurb: "Headcount, capacity and the shape of the business",
  },
  {
    id: "rep-pay-model",
    label: "Rep Pay Model",
    // Same arrangement as Operating Model directly above: served by the
    // funding-tier-profit-engine project and proxied in by the rewrite in
    // vercel.json — there is no page for it in this repo. Reads its tier and
    // ramp numbers live from that project's Operating Model defaults, so the
    // two never drift apart.
    href: "/admins/rep-pay-model",
    section: "Admins",
    role: "admin",
    blurb: "Draw + tiered commission structure — mechanism, trade-offs, 90-day ramp",
  },
  {
    id: "profit-engine",
    label: "Profit Engine",
    href: "/profit-engine",
    section: "Admins",
    role: "admin",
    blurb: "Cost, margin and profitability model",
  },
  {
    id: "shield-partnership",
    label: "Keystone Partnership",
    // Static page in this repo (admins/shield-partnership.html). The operation,
    // proposed partnership, pricing and payouts, with a Share View that hides
    // the internal tabs (costs, rep pay, scenarios) for use on calls.
    href: "/admins/shield-partnership",
    section: "Admins",
    role: "admin",
    blurb: "How Keystone runs, who does what, pricing and payouts, plus the questions to confirm on the call",
  },
  {
    id: "shield-payouts",
    label: "Keystone Payouts And Simulator",
    // Served by the funding-tier-profit-engine project and proxied in by the
    // /profit-engine rewrite in vercel.json — there is no page for it in this
    // repo. Admin-only: our rep pay, costs and the full scenario model.
    href: "/profit-engine/shield-payouts",
    section: "Admins",
    role: "admin",
    blurb: "What Keystone pays us per file, rep-pay plan, scenarios, charts and buyout vs revenue share",
  },
  {
    id: "shield-simulator",
    label: "Keystone Scenario Simulator (Shareable Link)",
    // Same arrangement. This page needs no login so Adam (Keystone) can open it,
    // change every Keystone term and send back a link. It shows only what Keystone
    // pays us and what we pay Keystone; our rep pay and other costs are not on it.
    href: "/profit-engine/simulator",
    section: "Admins",
    role: "admin",
    blurb: "Public page for Keystone Consumer Services: change any term, share the scenario by link, save as PDF",
  },
  {
    id: "payout-timing",
    label: "Backend Payout System",
    // The clean URL of the file itself. vercel.json also aliases
    // /admins/Backend-Payout-Process to this page, but that rewrite 404s —
    // its destination points at the .html, which cleanUrls has already
    // rewritten away. Link straight at the page and the alias is optional.
    href: "/admins/backend-payout-timing",
    section: "Admins",
    role: "admin",
    blurb: "When backend revenue lands",
  },
  {
    id: "payout-reconciliation",
    label: "Payout Reconciliation",
    href: "/admins/payout-reconciliation",
    section: "Admins",
    role: "admin",
    blurb: "How deals are reconciled and rep payouts authorized",
  },
  {
    id: "state-hiring-map",
    label: "State Hiring Map (1099 Reps)",
    // Static page in this repo. Built from the Nov 2026 50-state review of
    // commission-only 1099 viability (classification test, 2026 minimum wage,
    // written-commission-agreement statutes, debt relief licensing). Data and
    // sources are embedded in the page; re-review quarterly.
    href: "/admins/state-hiring-map",
    section: "Admins",
    role: "admin",
    blurb: "Green / Yellow / Red by state for commission-only 1099 enrollment reps, with min wage and sources",
  },
  {
    id: "billable-payout",
    label: "LCS/ELP — Billable Payout Simulator",
    href: "/admins/legacy-capital-billable-payout-simulator",
    section: "Admins",
    role: "admin",
    blurb: "Billable vs upfront",
  },
  {
    id: "milestone-tax-profit-forecast",
    label: "Milestone Tax — Profit Forecast",
    href: "/admins/milestone-tax-profit-forecast",
    section: "Admins",
    role: "admin",
    blurb: "Tax resolution P1/P2 payouts, 12-month forecast, tier math",
  },
  {
    id: "credit-card-calculator",
    label: "Credit Card Calculator",
    href: "/credit-card-calculator",
    section: "Admins",
    role: "admin",
    blurb: "Payoff modelling — still being built",
    wip: true,
  },
];

/**
 * Backend Support — one chat link per backend, shown as a collapsible
 * sub-group inside Admins.
 *
 * hours: { tz, schedule: [{ days: [0-6, Sun=0], windows: [["HH:MM","HH:MM"]] }] }
 * The toolkit shows the days/hours and colours the row green while the backend
 * is inside a window (in that backend's own time zone) and red otherwise.
 */
export const SUPPORT = [
  {
    id: "support-level-debt",
    label: "Level Debt",
    href: "https://app.slack.com/client/T0AM7A8UKU2/C0AMBM9EBNV",
    logo: { initials: "LD", color: "#0F9D8A" },
    blurb: "Slack",
    // Same hours as src/config/backends/levelDebt/support.js.
    hours: {
      tz: "America/Los_Angeles",
      schedule: [
        { days: [1, 2, 3, 4, 5], windows: [["06:00", "18:30"]] },
        { days: [6], windows: [["08:00", "16:30"]] },
      ],
    },
  },
  {
    id: "support-elp",
    label: "Elite Legal Practice Support",
    href: "https://teams.microsoft.com/l/channel/19%3ASE93Yw0ZMFs_-Zv1fzl6403VvLuRhi62NmZUQTN6rlE1%40thread.tacv2/Funding%20Tier%20x%20LCS?groupId=32e20068-54b0-47cb-93ee-475fa78602e3&tenantId=407986d0-5c0a-4322-bea0-be5783fe1d6e",
    logo: { initials: "EL", color: "#B08D57" },
    blurb: "Microsoft Teams",
    // The LCS/ELP support reference used to sit in the Admins list as well,
    // which meant two doors onto the same page. It belongs here — on the
    // backend it documents — so the row carries the chat link and the
    // reference page side by side instead.
    page: { href: "/legacy-support", label: "Reference", title: "LCS/ELP — Support reference" },
    // Affiliate Support Team hours from /legacy-support (8:00–4:30 Pacific,
    // lunch 12:00–12:30, closed weekends).
    hours: {
      tz: "America/Los_Angeles",
      schedule: [
        { days: [1, 2, 3, 4, 5], windows: [["08:00", "12:00"], ["12:30", "16:30"]] },
      ],
    },
  },
  {
    // Separate line from the support chat above: this is the live transfer
    // line closers hard-transfer to for the Welcome Call, and its hours are
    // wider than the support team's. Source: ELP Welcome Call Script
    // 11.23.26 (Mon-Fri 7-7, Sat 8:30-5 Pacific, no Sunday).
    id: "support-elp-transfer",
    label: "ELP Welcome Call Transfer",
    href: "tel:+18665567450",
    logo: { initials: "EL", color: "#B08D57" },
    blurb: "866-556-7450, press 1",
    hours: {
      tz: "America/Los_Angeles",
      schedule: [
        { days: [1, 2, 3, 4, 5], windows: [["07:00", "19:00"]] },
        { days: [6], windows: [["08:30", "17:00"]] },
      ],
    },
  },
  {
    id: "support-consumer-shield",
    label: "Keystone Consumer Services",
    href: "https://teams.live.com/l/invite/FBA2mu0C9EQERh1bQ",
    logo: { initials: "CS", color: "#3D6FE0" },
    blurb: "Microsoft Teams",
    // Same hours as src/config/backends/consumerShield/support.js (Eastern).
    hours: {
      tz: "America/New_York",
      schedule: [
        { days: [1, 2, 3, 4, 5], windows: [["09:00", "19:00"]] },
        { days: [6], windows: [["10:00", "14:00"]] },
      ],
    },
  },
];

/**
 * Back to the CRM. Kept here rather than hard-coded into the header so the
 * white-label domain and sub-account live in one place.
 */
export const CRM = {
  label: "Krest Marketing App",
  href: `https://app.krestmarketing.com/v2/location/${
    process.env.GHL_LOCATION_ID || ""
  }/dashboard`,
};

/**
 * Section order, admin-first.
 *
 * An admin opening the menu is nearly always after an admin tool — the agent
 * tools are the ones they use least. Agents never see the Admins group at all,
 * so for them this ordering is invisible and the list simply starts at Agents.
 */
const SECTION_ORDER = ["Admins", "Agents"];

/** Everything this role may see. Admins see agent tools too. */
export function toolsFor(role) {
  return TOOLS.filter((t) => (role === "admin" ? true : t.role === "agent"));
}

/** Sections in SECTION_ORDER, each with its visible tools in list order. */
export function sectionsFor(role) {
  const visible = toolsFor(role);
  const out = [];
  for (const name of SECTION_ORDER) {
    const tools = visible.filter((t) => t.section === name);
    if (tools.length) out.push({ name, tools });
  }
  // Anything with an unrecognised section still gets shown rather than
  // silently dropped — a typo in a new row should be visible, not invisible.
  const known = new Set(SECTION_ORDER);
  for (const tool of visible) {
    if (known.has(tool.section)) continue;
    let section = out.find((s) => s.name === tool.section);
    if (!section) out.push((section = { name: tool.section, tools: [] }));
    section.tools.push(tool);
  }
  return out;
}
