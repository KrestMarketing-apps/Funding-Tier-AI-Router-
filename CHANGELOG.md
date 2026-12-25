# Partner Rules Changelog

Every change to a backend partner rule (Level Debt, Elite Legal Practice / Legacy Capital Services, Shield Services) gets an entry here.
Newest first. Each entry says who sent the change, what moved (old → new), where it was changed, and where the original lives.

- **Source of truth for state lists, minimums and fees:** `lib/program-pricing.js` (`FT_PRICING`). Change it there first.
- **Originals (emails + attachments):** `partner-rules/sources/<partner>/` — not deployed to the site (see `.vercelignore`).
- **To undo a change:** revert its commit (`git revert <sha>`) — Vercel redeploys the previous rules.

---

## 2026-12-23

### Keystone push and prep tags
- **Source:** Nathan, Dec 23, 2026.
- **What moved:** `push to consumer shield` → `push to keystone`; `Shield Services-Consumer Shield-Genie Prep-*` → `keystone-genie prep-*`. Old tags still work.
- **Where:** five published "Keystone - ... (forwards)" workflows in app.krestmarketing.com add the old tag, so the existing automations are unchanged. `api/agents/genie-prep-send.js`, Inbound Call Handling SOP, Enrollment SOP and call scripts now use the new tags. Tag `enrolled-keystone` created; no automation uses it.
- **Open:** the push automation still posts to the previous CRM webhook (useclientconnect.com). Needs the Keystone CRM webhook URL and key.

### Shield Services / Consumer Shield is now Keystone Consumer Services
- **Source:** Nathan, Dec 23, 2026.
- **Change:** Company name is now Keystone Consumer Services (same program and process, new CRM). Client customer service is 866-488-0132 and support@keystoneconsumer.com. The 888 number and Shield website are retired. No Keystone website yet; company lookup is National Litigation Law Group (NLLG) and the BBB link in its footer. Internal program key `CONSUMER SHIELD`, file paths, CRM tag names and signed document names are unchanged. Entries below keep the names used at the time.
- **Updated:** rep-facing pages, SOPs, call scripts, router, support panel, Genie prep page, admin pages, assistant knowledge (rebuilt), GHL email templates.

## 2026-12-21

### Shield Services — second payment on $20,000+ files, and $450 rep commission
- **Source:** Adam Robles (Shield Services) call, Dec 21, 2026 (verbal, not yet in writing); Nathan (Dec 21) confirmed both.
- **Change:** A Shield file buyout on $20,000+ of debt now needs two cleared client payments (was: after payment 1). Debt Validation commission is $450 per first paid file on every program (was $150 to $600 by program), for files enrolled from Dec 21, 2026; earlier files keep the old schedule.
- **Updated:** `admins/payout-reconciliation.html`, `agents/commission-bonuses-spiffs.html`, assistant knowledge (rebuilt)

## 2026-12-17

### Get Support panel — scroll fix and Affiliate Support vs Customer Service split
- **Source:** Nathan (Dec 17, 2026): top and bottom of the panel were cut off, Level Debt logo not visible, and affiliate support and customer service were easy to confuse. Shield Services customer support hours: Mon-Fri 9:00 AM - 5:00 PM Eastern.
- **Change:** Panel now scrolls (a stray `overflow:visible` was overriding the scroll) with a pinned title bar; logos enlarged. Every partner's lines are grouped into **Transfer & Welcome Call Lines**, **Affiliate Support** (for our agents) and **Customer Service** (for enrolled clients). Shield Services Customer Service now shows Mon-Fri 9-5 ET (phone number still needed). Level Debt Customer Service shows "Not on file" until we get the number. Shield header label changed from "Support hours" to "Transfer window" (the 9-7 ET window that drives the Open pill is unchanged; confirm it with Shield).
- **Updated:** `index.html` (`SUPP_HOURS`, `renderClocks`, support panel CSS)
- **Follow-up (same day):** each provider is now a collapsible accordion (collapsed by default, open state survives the 1-second refresh). The separate ELP "Affiliate Support" link box was folded into ELP's Affiliate Support group as "ELP Affiliate Support Page".

---

## 2026-12-16

- Debt Resolution Program (ELP) prospect PDF and plan page now follow the legal-reviewed layout from Legacy Capital Services: revised How It Works / What You Get wording, Fees And Costs and Next Steps boxes, letters first on page 2, revised 9-row payments table, ELP-specific disclosures. Numbers and prospect details stay dynamic.
- Removed from the Debt Resolution version only (not in the reviewed PDF): savings figures, credit-runway section, accounts-reviewed list.
- Plan page redesigned (headline, payment bars, numbered steps); wording unchanged.
- Added the "DRAFT FOR LEGAL REVIEW" banner (page and every PDF page). Turn it off by setting `ELP_LEGAL_APPROVED = true` in `agents/prospect-program-content.js` once the ELP compliance attorney signs off.

## 2026-12-14

### Legacy Capital Services / ELP — "Negotiations Only" review checkboxes on the Enrollment Summary
- **Source:** Sarah Mitz, "Legacy Capital Services - ELP Affiliate Updates | Negotiation Cases" (Affiliate Updates | December 2026) -> `partner-rules/sources/legacy-capital/2026-12-14_Sarah-Mitz_Negotiations-Only-review.md`
- **Change:** New optional step on the ELP Enrollment Summary. Affiliates check the box beside each enrolled creditor that may need a negotiations-only review, then Save Enrollment; the system auto-creates a case for ELP to review. Checking a box does not classify the debt (the firm decides). Unchecked = enrollment proceeds normally, no case. Not required on every enrollment; does not override eligibility rules; disclosures and expectation-setting still apply. No pricing, fee, state or eligibility change.
- **Updated:**
  - `agents/debt-resolution/elite-legal-practice/enrollment-process/index.html` — new step "Negotiations Only — Flag Accounts for ELP Review" with screenshot (`img/negotiations-only-summary.png`) after the Enrollment Summary step; Save Enrollment step now points to it; "cannot say" rule added to the Compliance Script tab (do not tell a client a flagged account is negotiations only); automatic case added to the case-note templates table; final checklist item added
  - `api/_knowledge/*.json` — rebuilt with `scripts/build_knowledge.py` so the AI Assistant answers from the new step
- **Compliance note:** ELP affiliates still may not describe the program as debt negotiation or settlement; the box only asks the firm to review.

---

## 2026-12-10

### Shield Services / Consumer Shield — AI Genie script updated to 17 questions (Key Stone Consumer Services)
- **Source:** "Key Stone Consumer 17 question Genie updated 12.7.26" → `partner-rules/sources/shield-services/2026-12-07_Key-Stone-Consumer-17-question-Genie.docx`
- **Change:** Genie now asks **17** questions (was 16). New **Q17** (YES): at the end of the term, any unresolved enrolled debts are referred to an independent law firm at no added cost, with the legal review paid by the company. **Q7** reworded to "Are you aware this program could potentially have an adverse effect on your credit?" **Q1 and Q5** now say "Key Stone Consumer Services". Agent says "[First Last], Key Stone." Success line is "Welcome to Key Stone Consumer Services!" Billing reminder names "Key Stone Consumer Services".
- **Updated:**
  - `genie-prep/genie-data.json` — 17 questions, Q1/Q5/Q7 wording, new Q17 (English + Spanish)
  - `genie-prep/index.html` — client prep sheet (English + Spanish): 17 questions, Key Stone name, billing reminder, welcome line
  - `agents/debt-validation/consumer-shield/enrollment-process/index.html` — Step 6: counts, agent name line, billing row, welcome line
  - `agents/call-scripts/index.html` — Genie call summary line
  - `api/agents/genie-prep-send.js` — comment only (question count)
- **Also added (SOP):** (1) Step 2 + Step 5: Shield Services bug — the SSN the API pushes does not reach the documents. Agents paste the full SSN into the Tags field as a backup, then hand-type it in the SSN box as `xxx-xx-####` (real last 4), and confirm it shows on the documents. (2) Step 5 section E: send the Genie prep sheet to the client while they sign the documents, so they are prepared before the call.
- **Open questions:** (1) Spanish Q1/Q5/Q7/Q17 are our translation — confirm the Spanish Genie was updated to the 17-question Key Stone script. (2) The billing line in the source reads "either Key Stone Consumer Services'" with only one name — confirm the exact name(s) shown on the client's bank statement. (3) GHL tags and workflow names stay "Shield Services-Consumer Shield-Genie Prep-…"; the text/email templates inside those workflows still say "16 questions" / "Shield Services" and need the same edit in app.krestmarketing.com.

---

## 2026-12-03

### Legacy Capital Services / ELP — Georgia (GA) is now an acceptable state
- **Source:** Alma Fernandez Rojas, "Updated Debt List & Expanded Enrollment Opportunities", 2026-11-18 → `partner-rules/sources/legacy-capital/2026-11-18_Alma_GA-now-acceptable.md` + `2026-11-18_Accept-Debt-List-6.xlsx`
- **Change:** ELP blocked states `ID, ND, GA` → `ID, ND`
- **Updated:**
  - `lib/program-pricing.js` — `STATES.legacyBlackout` (drives the router + State Coverage Map)
  - `src/config/backends/legacy/routing.js` — `blockedStates`
  - `src/config/backends/legacy/knowledgebase.js` — `RESTRICTED_STATES`
  - `agents/legacy-capital-program-calculator.html` — now reads the blocked list from `program-pricing.js` instead of its own copy
  - `agents/commission-bonuses-spiffs.html` — state dropdown, policy text, `LC_BLOCKED`
  - `agents/debt-resolution/elite-legal-practice/enrollment-process/index.html` — ineligible states list
- **Open question for Alma:** the attached list shows two different post-enrollment lawsuit/judgment legal fees — "Debts List" tab: $675 (within first year) / $850 (debt not enrolled); "Included Companies" tab: $650. Site currently uses $675 / $850.

### Level Debt — Texas (TX) moves back to Level Debt servicing (from Pinnacle Legal)
- **Source:** Samy Mangalassery, "Important Update: Texas (TX) Servicing Change", 2026-11-12 → `partner-rules/sources/level-debt/2026-11-12_Samy_TX-servicing-change.md` + linked state list snapshot `2026-12-03_Affiliate-State-List-2026.xlsx`
- **Change:** TX = Level Debt plan account, standard (green) state; docs = "EA - LD Enrollment Document for TX" package
- **Updated:**
  - `lib/program-pricing.js` — no change needed (TX already standard, not in blackout or attorney lists)
  - `agents/debt-settlement/level-debt/forth/enrollment-process/index.html` — TX callout added at the plan-account step

### AI Assistant (every tool) + Router layout
- **AI Assistant** in the shared header on every tool (`toolkit.js` → `api/assistant.js`). Answers creditor / debt-type / state / program / script questions from the knowledge base, by access level:
  - agent → agent knowledge only; admin → + partner payouts, revenue models, admin tools, this changelog; owner → + `knowledge/owner/` (owner = admin email listed in Vercel setting `FT_OWNER_EMAILS`).
  - Partner → Funding Tier payouts are filtered out of the agent tier at build time (`scripts/build_knowledge.py`), not just by prompt.
  - Uses Vercel AI Gateway (`FT_ASSISTANT_MODEL`, default `anthropic/claude-haiku-5.5`); without AI it still answers creditor lookups directly.
  - On the Router it can put creditors on the deal from call notes and set the state.
- **Router:** State, Total Enrolled Debt and the route now sit in the sticky bar; the creditor entry table is replaced by a "Creditors on This Deal" list the assistant builds (manual entry still behind "Edit manually").
- **Milestone Tax agent SOP:** removed "How Funding Tier gets paid" (partner payout terms) from the agent page; moved to admin knowledge (`knowledge/admin/milestone-tax-funding-tier-payout.md`).
- Rebuild the assistant's knowledge after any rule change: `python3 scripts/build_knowledge.py`.

### Shared header — State Coverage, time zone, clock and language on every tool
- `toolkit.js` (the header loaded by every tool, including Agent Ops / Profit Engine / Agent Tools) now carries the strip that used to live only on the Router: **State Coverage** button, time zone picker, live clock, language picker. Time zone is remembered per browser across tools.
- The map is now ONE page, `/state-coverage`, opened in a pop-up from the header. It reads `lib/program-pricing.js`, so a rule change shows everywhere at once. "Use XX in Router" fills the Router's state when you're on it, or opens the Router with `?state=XX` from any other tool.
- `index.html` (Router): its own copy of the map and strip was removed (strip falls back on if the toolkit fails to load); Plotly no longer loads on the Router.
- `middleware.ts`: agents may now load `/lib/program-pricing.js` (was admin-only by default, so agent pages lost their shared rules) and `/state-coverage`.

### State Coverage Map — attorney-model states now visible on the Level Debt view
- **Fix:** attorney-model (red) states were rendering green because of a color-scale bug. They now keep the green "serviced" fill with **red diagonal stripes and a red outline** (`applyAttorneyHatch` in `index.html`). Legend updated to "Red Stripes / Attorney Model".

## 2026-12-24 — Call opening rebuilt around inbound intent
- Source: Nathan recording, Dec 24, 2026.
- Call Scripts: new first-60-seconds opening, debt screen before the credit pull, early trust lines (cost, cancel, fit, risks) on the Qualification tab; same short opening on every program script.
- New page: agents/our-business-and-clients (who calls, what they expect, comparable payment reduction).
