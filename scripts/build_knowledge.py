#!/usr/bin/env python3
"""
Build the AI Assistant's knowledge, split by who may see it.

    python3 scripts/build_knowledge.py

Writes (never served as static files — /api is functions only):
    api/_knowledge/agent.json      what every signed-in user may see
    api/_knowledge/admin.json      admins + owner only
    api/_knowledge/owner.json      owner only
    api/_knowledge/creditors.json  creditor / debt-type lookup index (agent-safe)

THE RULE THAT MATTERS: agents never see what a servicing partner pays Funding
Tier (payout models, revenue rates, capture rates, service-fee base, software
fees) or anything else proprietary. Those are filtered HERE, before the
assistant ever loads them, so no prompt can talk the model into revealing them.

Run it after any partner-rule change (see CHANGELOG.md), then commit the output.
Needs: node (to read the backend modules) and openpyxl (for partner sheets).
"""
import glob
import html
import json
import os
import re
import subprocess
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "api", "_knowledge")
CHUNK = 1400

# Text that must never reach the agent tier, wherever it turns up.
AGENT_BLOCK = re.compile(
    r"funding tier earns|funding tier gets paid|pays funding tier \d|companyPayout|payout model|capture ?rate|"
    r"service fee base|billable payout|residual model|accelerated model|company revenue|projected revenue",
    re.I,
)


def chunks_of(text, size=CHUNK):
    text = re.sub(r"[ \t]+", " ", text).strip()
    if len(text) <= size:
        return [text] if text else []
    out, cur = [], ""
    for para in re.split(r"\n+", text):
        if len(cur) + len(para) + 1 > size and cur:
            out.append(cur.strip())
            cur = ""
        while len(para) > size:
            out.append(para[:size])
            para = para[size:]
        cur += para + "\n"
    if cur.strip():
        out.append(cur.strip())
    return out


class Sections(HTMLParser):
    """HTML → [(heading, text)], skipping scripts, styles, svg and images."""

    SKIP = {"script", "style", "svg", "noscript", "template", "head"}
    HEAD = {"h1", "h2", "h3", "h4"}
    BLOCK = {"p", "li", "div", "tr", "br", "section", "h1", "h2", "h3", "h4", "h5", "td", "th", "blockquote"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.in_head = False
        self.head = "Overview"
        self.buf = []
        self.sections = []
        self.hbuf = []

    def flush(self):
        t = "".join(self.buf)
        t = re.sub(r"\n\s*\n+", "\n", t).strip()
        if len(t) > 40:
            self.sections.append((self.head, t))
        self.buf = []

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        elif tag in self.HEAD and not self.skip:
            self.flush()
            self.in_head = True
            self.hbuf = []
        elif tag in self.BLOCK:
            self.buf.append("\n")

    def handle_endtag(self, tag):
        if tag in self.SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag in self.HEAD and self.in_head:
            self.in_head = False
            h = re.sub(r"\s+", " ", "".join(self.hbuf)).strip()
            if h:
                self.head = h[:120]
        elif tag in ("td", "th"):
            self.buf.append(" | ")

    def handle_data(self, data):
        if self.skip:
            return
        if self.in_head:
            self.hbuf.append(data)
        else:
            self.buf.append(data)


def page_title(raw):
    m = re.search(r"<title>(.*?)</title>", raw, re.S | re.I)
    return html.unescape(m.group(1)).strip() if m else ""


def html_chunks(path, tier):
    raw = open(path, encoding="utf-8").read()
    raw = re.sub(r'src="data:[^"]+"', 'src=""', raw)
    p = Sections()
    p.feed(raw)
    p.flush()
    rel = os.path.relpath(path, ROOT)
    title = page_title(raw) or rel
    url = "/" + re.sub(r"(index)?\.html$", "", rel)
    out = []
    for head, text in p.sections:
        for i, c in enumerate(chunks_of(text)):
            out.append({"tier": tier, "source": title, "url": url, "title": head, "text": c})
    return out


def md_chunks(path, tier):
    raw = open(path, encoding="utf-8").read()
    rel = os.path.relpath(path, ROOT)
    out, head, buf = [], os.path.basename(path), []
    for line in raw.splitlines():
        if line.startswith("#"):
            if buf:
                for c in chunks_of("\n".join(buf)):
                    out.append({"tier": tier, "source": rel, "title": head, "text": c})
            head, buf = line.lstrip("# ").strip(), []
        else:
            buf.append(line)
    if buf:
        for c in chunks_of("\n".join(buf)):
            out.append({"tier": tier, "source": rel, "title": head, "text": c})
    return out


# ── Backend modules (read through node: they are ES modules) ────────────────
DUMP_JS = r"""
const root = process.argv[1];
const base = root + '/src/config/backends/';
const strip = (v) => { const j = JSON.stringify(v, (k, x) => typeof x === 'function' ? undefined : x); return j === undefined ? undefined : JSON.parse(j); };
const out = {};
for (const b of ['levelDebt', 'legacy', 'consumerShield']) {
  out[b] = {};
  for (const f of ['knowledgebase','agentcommission','compliance','objections','qualification','support','revenue']) {
    try { const m = await import(base + b + '/' + f + '.js');
      const o = {}; for (const [k, v] of Object.entries(m)) { if (typeof v === 'function') continue; if (k !== 'default' || Object.keys(m).length === 1) o[k] = strip(v); }
      out[b][f] = o; } catch (e) {}
  }
}
const pricing = (await import(root + '/lib/program-pricing.js')).default || (await import(root + '/lib/program-pricing.js'));
out.pricing = strip(pricing);
console.log(JSON.stringify(out));
"""

NAMES = {"levelDebt": "Level Debt", "legacy": "Elite Legal Practice / Legacy Capital Services", "consumerShield": "Keystone Consumer Services"}

# Admin-only pieces of otherwise agent-safe modules.
ADMIN_KEYS = {
    ("legacy", "knowledgebase", "PAYOUT_MODELS"),
    ("legacy", "knowledgebase", "SERVICE_FEE_BASE"),
    ("legacy", "knowledgebase", "SOFTWARE_FEES"),
    ("legacy", "knowledgebase", "ACTIVE_LEAD_RULES"),  # partner chargebacks against Funding Tier's payout
}


def as_text(v, indent=0):
    pad = "  " * indent
    if isinstance(v, dict):
        lines = []
        for k, x in v.items():
            if isinstance(x, (dict, list)):
                lines.append(f"{pad}{k}:")
                lines.append(as_text(x, indent + 1))
            else:
                lines.append(f"{pad}{k}: {x}")
        return "\n".join(l for l in lines if l.strip())
    if isinstance(v, list):
        return "\n".join(f"{pad}- " + (as_text(x, indent + 1).strip() if isinstance(x, (dict, list)) else str(x)) for x in v)
    return f"{pad}{v}"


def module_chunks(dump):
    out = []
    pr = dump["pricing"]
    st = pr["STATES"]
    authoritative = {
        "levelDebt": {"blackoutStates": st["ldBlackout"], "attorneyModelStates (red / attorney model — serviced, 27% success fee)": st["ldAttorney"]},
        "legacy": {"blockedStates": st["legacyBlackout"]},
        "consumerShield": {"blackoutStates": st["csBlackout"]},
    }
    for b, mods in dump.items():
        if b == "pricing":
            continue
        name = NAMES[b]
        for f, exports in mods.items():
            for k, v in exports.items():
                tier = "admin" if f == "revenue" or (b, f, k) in ADMIN_KEYS else "agent"
                if f == "knowledgebase" and isinstance(v, dict) and "stateRules" in v:
                    v = dict(v)
                    v["stateRules"] = authoritative[b]  # one source of truth for states
                if k == "RESTRICTED_STATES":
                    v = st["legacyBlackout"]
                # Split big objects by their top-level keys so retrieval stays sharp.
                parts = v.items() if isinstance(v, dict) and len(json.dumps(v)) > CHUNK else [(k, v)]
                for sub, sv in parts:
                    text = as_text(sv)
                    for c in chunks_of(text):
                        out.append({"tier": tier, "source": f"{name} — {f}", "title": f"{name}: {sub}", "text": c})

    # Program pricing: the client-facing numbers and agent pay are agent-safe;
    # the Keystone servicing deduction is internal.
    ld, elp = pr["LD"], pr["ELP"]
    out.append({"tier": "agent", "source": "lib/program-pricing.js", "title": "State rules (authoritative, all backends)",
                "text": as_text({"Level Debt blackout (not serviced)": st["ldBlackout"],
                                 "Level Debt red / attorney-model states (serviced, attorney model, 27% success fee)": st["ldAttorney"],
                                 "Level Debt green / standard states": "every other state not listed above (25% success fee)",
                                 "Elite Legal Practice / Legacy Capital blocked states": st["legacyBlackout"],
                                 "Keystone Consumer Services blackout states": st["csBlackout"]})})
    out.append({"tier": "agent", "source": "Nathan, Dec 23, 2026", "title": "Keystone Consumer Services (formerly Shield Services / Consumer Shield): name, customer service, company lookup", "text": "The debt validation partner is now Keystone Consumer Services: same program and process, new name and new CRM. Reps introduce themselves as Keystone Consumer Services and do not use Consumer Shield or Shield Services with clients. Customer service for clients: 866-488-0132 and support@keystoneconsumer.com, answered as Keystone. Do not give out the old 888 number or the old Shield website. There is no Keystone website yet. A client who wants to look the company up can look up the law firm National Litigation Law Group (NLLG) and use the BBB link in that website's footer; that rating belongs to NLLG, not Keystone."})
    out.append({"tier": "agent", "source": "lib/program-pricing.js", "title": "Level Debt program minimums, fees and terms", "text": as_text(ld)})
    out.append({"tier": "agent", "source": "lib/program-pricing.js", "title": "Elite Legal Practice program minimums, fees, terms and agent commission bands", "text": as_text(elp)})
    out.append({"tier": "agent", "source": "lib/program-pricing.js", "title": "Keystone Consumer Services programs by enrolled-debt band (payment, term, agent commission)",
                "text": as_text(pr["CS_PROGS"])})
    out.append({"tier": "agent", "source": "lib/program-pricing.js", "title": "Routing bands by total enrolled debt", "text": as_text(pr["ROUTING"])})
    out.append({"tier": "admin", "source": "lib/program-pricing.js", "title": "Keystone Consumer Services servicing deduction per payment",
                "text": f"Keystone deducts ${pr['CS_SERVICING_FEE_PER_PAYMENT']} from each client payment (already inside the client payment)."})
    return out


# ── Partner sheets ───────────────────────────────────────────────────────────
def elp_sheet(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, data_only=True)
    date = os.path.basename(path)[:10]
    chunks, creditors = [], []
    for ws in wb:
        section, lines = ws.title, []
        for row in ws.iter_rows(values_only=True):
            vals = [str(v).strip() for v in row if v is not None and str(v).strip()]
            if not vals:
                continue
            status = vals[0]
            if status.startswith(("✔", "⚠", "✖", "◔")) and len(vals) >= 2:
                st = "accepted" if status.startswith("✔") else "not_accepted" if status.startswith("✖") else "conditional"
                notes = " — ".join(vals[2:]) if len(vals) > 2 else ""
                lines.append(f"{vals[1]}: {status} {('— ' + notes) if notes else ''}")
                creditors.append({"name": vals[1], "backend": "Elite Legal Practice", "status": st,
                                  "notes": notes, "source": f"ELP Accept Debt List ({ws.title}) — Alma, {date}"})
            else:
                lines.append(" ".join(vals))
        for c in chunks_of("\n".join(lines)):
            chunks.append({"tier": "agent", "source": f"ELP Accept Debt List — {ws.title} (from Alma, {date}; newest ELP list)",
                           "title": f"Elite Legal Practice: {section}", "text": c})
    return chunks, creditors


# ── Creditor index ───────────────────────────────────────────────────────────
def creditor_index(dump, elp_creditors):
    idx = list(elp_creditors)
    for c in json.load(open(os.path.join(ROOT, "lib", "creditors.json"), encoding="utf-8")):
        st = {"yes": "accepted", "no": "not_accepted"}.get(str(c.get("eligible_for_enrollment", "")).lower(), "conditional")
        idx.append({"name": c.get("display_name") or c.get("creditor_group"), "aliases": c.get("search_aliases", []),
                    "backend": "All backends (general classification)", "status": st,
                    "notes": "; ".join(x for x in [c.get("classification"), c.get("routing_category"), c.get("exclude_reason"),
                                                    c.get("routing_notes"), c.get("backend_notes")] if x),
                    "source": "Funding Tier creditor classification (lib/creditors.json)"})
    ld = dump["levelDebt"]["knowledgebase"]["knowledgebase"]
    for n in ld.get("unacceptableCreditors", []):
        idx.append({"name": n, "backend": "Level Debt", "status": "not_accepted", "notes": "", "source": "Level Debt knowledge base"})
    for c in ld.get("conditionalCreditors", []):
        idx.append({"name": c["creditor"], "backend": "Level Debt", "status": "conditional", "notes": c.get("rule", ""), "source": "Level Debt knowledge base"})
    for t in ld.get("acceptedDebtTypes", []):
        idx.append({"name": t, "backend": "Level Debt", "status": "accepted", "notes": "debt type", "source": "Level Debt knowledge base"})
    for t in ld.get("rejectedDebtTypes", []):
        idx.append({"name": t, "backend": "Level Debt", "status": "not_accepted", "notes": "debt type", "source": "Level Debt knowledge base"})
    cs = dump["consumerShield"]["knowledgebase"]["knowledgebase"]
    for c in cs.get("rejectedCreditors", []):
        idx.append({"name": c["name"], "aliases": c.get("aliases", []), "backend": "Keystone Consumer Services", "status": "not_accepted",
                    "notes": c.get("reason", ""), "source": "Keystone Consumer Services knowledge base"})
    for c in cs.get("conditionalCreditors", []):
        idx.append({"name": c["name"], "aliases": c.get("aliases", []), "backend": "Keystone Consumer Services", "status": "conditional",
                    "notes": c.get("rule", ""), "source": "Keystone Consumer Services knowledge base"})
    for t in cs.get("acceptedDebtTypes", []):
        idx.append({"name": t, "backend": "Keystone Consumer Services", "status": "accepted", "notes": "debt type", "source": "Keystone Consumer Services knowledge base"})
    for t in cs.get("rejectedDebtTypes", []):
        idx.append({"name": t, "backend": "Keystone Consumer Services", "status": "not_accepted", "notes": "debt type", "source": "Keystone Consumer Services knowledge base"})
    for t in cs.get("conditionalDebtTypes", []):
        idx.append({"name": t["type"], "backend": "Keystone Consumer Services", "status": "conditional", "notes": t.get("rule", ""), "source": "Keystone Consumer Services knowledge base"})
    lg = dump["legacy"]["knowledgebase"]
    for c in lg.get("COMPANIES_NOT_ACCEPTED", []):
        if "default" in c["company"].lower():
            continue
        idx.append({"name": c["company"], "backend": "Elite Legal Practice", "status": "not_accepted", "notes": c.get("debtType", ""),
                    "source": "ELP lender list (older than the 11/18/2026 Accept Debt List — newer list wins where they differ)"})
    for e in idx:
        e.setdefault("aliases", [])
        e["name"] = str(e["name"]).strip()
    return [e for e in idx if e["name"]]


def main():
    os.makedirs(OUT, exist_ok=True)
    dump = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", DUMP_JS, ROOT],
                                              stderr=subprocess.DEVNULL, text=True))
    chunks = module_chunks(dump)

    for p in sorted(glob.glob(os.path.join(ROOT, "agents", "**", "*.html"), recursive=True)) + [os.path.join(ROOT, "genie-prep", "index.html")]:
        chunks += html_chunks(p, "agent")
    for p in sorted(glob.glob(os.path.join(ROOT, "admins", "*.html"))) + [os.path.join(ROOT, "legacy-support.html")]:
        chunks += html_chunks(p, "admin")

    elp_creds = []
    sheets = sorted(glob.glob(os.path.join(ROOT, "partner-rules", "sources", "legacy-capital", "*Accept-Debt-List*.xlsx")))
    if sheets:
        c, elp_creds = elp_sheet(sheets[-1])  # newest only
        chunks += c

    for tier in ("agent", "admin", "owner"):
        for p in sorted(x for x in glob.glob(os.path.join(ROOT, "knowledge", tier, "*.md")) if not x.endswith("README.md")):
            chunks += md_chunks(p, tier)
    chunks += md_chunks(os.path.join(ROOT, "CHANGELOG.md"), "admin")

    # Belt and braces: anything payout-like that slipped into the agent tier moves up.
    moved = 0
    for c in chunks:
        if c["tier"] == "agent" and AGENT_BLOCK.search(c["text"] + " " + c["title"]):
            c["tier"] = "admin"
            moved += 1

    for tier in ("agent", "admin", "owner"):
        part = [dict(c, id=f"{tier}-{i}") for i, c in enumerate(x for x in chunks if x["tier"] == tier)]
        json.dump(part, open(os.path.join(OUT, f"{tier}.json"), "w", encoding="utf-8"), ensure_ascii=False)
        print(f"{tier}: {len(part)} chunks, {sum(len(c['text']) for c in part):,} chars")
    creds = creditor_index(dump, elp_creds)
    json.dump(creds, open(os.path.join(OUT, "creditors.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"creditors: {len(creds)} entries; {moved} agent chunks moved to admin by the payout filter")


if __name__ == "__main__":
    main()
