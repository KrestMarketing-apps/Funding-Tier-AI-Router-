# Partner Rules Changelog

Every change to a backend partner rule (Level Debt, Elite Legal Practice / Legacy Capital Services, Shield Services) gets an entry here.
Newest first. Each entry says who sent the change, what moved (old → new), where it was changed, and where the original lives.

- **Source of truth for state lists, minimums and fees:** `lib/program-pricing.js` (`FT_PRICING`). Change it there first.
- **Originals (emails + attachments):** `partner-rules/sources/<partner>/` — not deployed to the site (see `.vercelignore`).
- **To undo a change:** revert its commit (`git revert <sha>`) — Vercel redeploys the previous rules.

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

### State Coverage Map — attorney-model states now visible on the Level Debt view
- **Fix:** attorney-model (red) states were rendering green because of a color-scale bug. They now keep the green "serviced" fill with **red diagonal stripes and a red outline** (`applyAttorneyHatch` in `index.html`). Legend updated to "Red Stripes / Attorney Model".
