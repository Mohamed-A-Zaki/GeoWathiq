#!/usr/bin/env python3
"""sdd_check.py: deterministic checks for a spec-driven-development project.

Reads the SDD/ folder and answers, without an LLM reading every file:
  status   dashboard: per step counts, gate, current step
  lint     structure and rule compliance of every record
  links    every relative link and #anchor resolves
  sync     stale / dangling / uncovered references between steps
  check    lint + links + sync (exit code 1 when there are errors)
  linkify  turn bare IDs (PRD-001, TDR-002, DB-003, DS-004, ARCH-005, TASK-006)
           into clickable relative links, and add the anchors they need
  index    regenerate the project map in SDD/README.md
  impact   ID  -> everything that references ID
  facts    numeric lines from the specs, for the semantic consistency audit
  feature  FEAT-NNN [--set Stage]  feature detail; --set moves its stage if the gate holds
  parallel which Ready tasks can run at the same time (dependencies + Touches overlap)
  claim    TASK-NNN --thread NAME  mark a task as taken by a thread (refuses overlaps)
  release  TASK-NNN  clear the thread of a task
  tracker  desired GitHub issues (epics, features, tasks) as a plan; --json for the full plan
  tracker-diff FILE  compare the plan with `gh issue list --json ...` output; prints the actions to run
  labels   the label scheme (name, color, description) to create on GitHub
  set-issue ID N     record the GitHub issue number of a record (header + README Issue column); --clear removes it

Usage: python3 sdd_check.py <command> [--root <project-root>] [--json] [ID]
Only the Python 3 standard library is used.
"""
import sys, os, re, json, argparse, datetime, signal
from collections import defaultdict, OrderedDict

SDD = "SDD"
ID_RE = re.compile(r"\b(PRD|TDR|TASK|DB|DS|ARCH|FEAT|EPIC)-(\d{3})\b")
FENCE_RE = re.compile(r"^(\s*)(```+|~~~+)")
LINK_RE = re.compile(r"(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
ANCHOR_TAG_RE = re.compile(r"<a\s+(?:id|name)=\"([^\"]+)\"\s*>\s*</a>", re.I)
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

DECISION_STATUS = {"approved", "not approved", "blocked", "deferred", "deprecated", "superseded", "rejected"}
TASK_STATUS = {"ready", "not approved", "blocked", "in progress", "done", "superseded", "cancelled"}
FEAT_STATUS = {"planned later", "specifying", "designing", "planning", "building", "done", "cancelled", "superseded"}
EPIC_STATUS = {"planned later", "active", "done", "cancelled", "superseded"}
CLOSED_STATES = ("done", "cancelled", "superseded")
FEAT_RANK = {"planned later": 0, "specifying": 1, "designing": 2, "planning": 3, "building": 4, "done": 5}
TASK_KINDS = {"build", "fix", "refactor"}
FEAT_SECTIONS = ["Summary", "In scope", "Out of scope"]

STEPS = [
    (1, "PRDs", "prds/README.md", "PRD"),
    (2, "TDRs", "tdrs/README.md", "TDR"),
    (3, "Database Design", "DATABASE.md", "DB"),
    (4, "Design System", "design-system/README.md", "DS"),
    (5, "Architecture", "ARCHITECTURE.md", "ARCH"),
    (6, "Tasks", "tasks/README.md", "TASK"),
]
PRD_SECTIONS = ["Context", "Options offered and your choice", "Decision", "Consequences", "Acceptance criteria"]
TDR_SECTIONS = ["Context", "Options offered and your choice", "Decision", "Options considered", "Consequences", "Verification", "Revisit when"]
TASK_SECTIONS = ["What", "Why", "How", "Acceptance criteria", "Blockers", "Open questions", "Planning decisions", "Spec changes"]
OPEN_STATES = ("not approved",)


# ---------------------------------------------------------------- helpers
class Report:
    def __init__(self):
        self.items = []  # (severity, rule, location, message)

    def add(self, sev, rule, loc, msg):
        self.items.append((sev, rule, loc, msg))

    def errors(self):
        return [i for i in self.items if i[0] == "error"]

    def warns(self):
        return [i for i in self.items if i[0] == "warn"]


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def md_files(sdd):
    out = []
    for dp, dn, fn in os.walk(sdd):
        dn[:] = [d for d in dn if not d.startswith(".")]
        for f in fn:
            if f.endswith(".md"):
                out.append(os.path.join(dp, f))
    return sorted(out)


def rel(sdd, path):
    return os.path.relpath(path, sdd).replace(os.sep, "/")


def fkey(path):
    """Normalize a path so dict keys match whether it was built with '/' or os.sep."""
    return os.path.normpath(path)


def mask_code(lines):
    """Return list of (line, in_code) where fenced code lines are flagged."""
    out, fence = [], None
    for ln in lines:
        m = FENCE_RE.match(ln)
        if fence:
            out.append((ln, True))
            if m and m.group(2)[0] == fence[0] and len(m.group(2)) >= len(fence):
                fence = None
            continue
        if m:
            fence = m.group(2)
            out.append((ln, True))
            continue
        out.append((ln, False))
    return out


def clean_cell(c):
    c = ANCHOR_TAG_RE.sub("", c)
    c = LINK_RE.sub(lambda m: m.group(1), c)
    c = c.replace("**", "").replace("`", "")
    return c.strip()


def split_row(line):
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip() for c in s.split("|")]


def parse_tables(lines):
    """Yield (header_cells_clean, rows[(lineno, raw_cells)]) for each markdown table outside code."""
    tables, i, n = [], 0, len(lines)
    masked = mask_code(lines)
    while i < n:
        ln, in_code = masked[i]
        if (not in_code and ln.strip().startswith("|") and i + 1 < n and not masked[i + 1][1]
                and re.match(r"^\s*\|?\s*:?-{3,}", masked[i + 1][0])):
            header = [clean_cell(c) for c in split_row(ln)]
            rows, j = [], i + 2
            while j < n and masked[j][0].strip().startswith("|") and not masked[j][1]:
                rows.append((j + 1, split_row(masked[j][0])))
                j += 1
            tables.append((header, rows))
            i = j
        else:
            i += 1
    return tables


def sections(lines):
    """Map '## Heading' -> (start_idx, end_idx) over lines (content only)."""
    heads = []
    for idx, (ln, in_code) in enumerate(mask_code(lines)):
        if not in_code:
            m = re.match(r"^##\s+(.+?)\s*$", ln)
            if m:
                heads.append((idx, m.group(1).strip()))
    res = OrderedDict()
    for k, (idx, name) in enumerate(heads):
        end = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
        res[name] = (idx + 1, end)
    return res


def field(lines, name):
    pat = re.compile(r"^\s*-\s*\*\*" + re.escape(name) + r":\*\*\s*(.*)$", re.I)
    for ln in lines[:25]:
        m = pat.match(ln)
        if m:
            return m.group(1).strip()
    return None


def norm_status(raw):
    """Return (base, superseded_by_id or None)."""
    s = clean_cell(raw or "").strip()
    low = s.lower()
    if low.startswith("superseded"):
        m = ID_RE.search(s)
        return "superseded", (m.group(0) if m else None)
    return re.sub(r"\s+", " ", low), None


def ids_in(text):
    return [m.group(0) for m in ID_RE.finditer(text or "")]


def slugify(h):
    h = re.sub(r"<[^>]+>", "", h)
    h = LINK_RE.sub(lambda m: m.group(1), h)
    h = h.strip().lower()
    h = re.sub(r"[^\w\- ]", "", h, flags=re.U)
    return re.sub(r"\s", "-", h)


def anchors_of(path, cache={}):
    if path in cache:
        return cache[path]
    anchors = set()
    if os.path.isfile(path):
        text = read(path)
        for ln, in_code in mask_code(text.split("\n")):
            if in_code:
                continue
            m = re.match(r"^#{1,6}\s+(.+?)\s*#*\s*$", ln)
            if m:
                anchors.add(slugify(m.group(1)))
            for a in ANCHOR_TAG_RE.finditer(ln):
                anchors.add(a.group(1))
    cache[path] = anchors
    return anchors


# ---------------------------------------------------------------- registry
class Item:
    def __init__(self, id, kind, path, anchor, status, sup_by, date, related, summary="", source="", line=0, raw_status=""):
        self.id, self.kind, self.path, self.anchor = id, kind, path, anchor
        self.status, self.sup_by, self.date = status, sup_by, date
        self.related, self.summary, self.source, self.line = related, summary, source, line
        self.raw_status = raw_status
        self.paused = False
        self.feature = None      # FEAT id for PRD / TASK, or None
        self.feature_raw = None
        self.kind_field = None   # Build | Fix | Refactor for TASK
        self.touches = ""
        self.thread = None
        self.depends = []
        self.epic = None
        self.epic_raw = None
        self.issue = None
        self.issue_raw = None


def find_log_tables(lines):
    """Decision-log tables: header has ID and Status columns."""
    res = []
    for header, rows in parse_tables(lines):
        low = [h.lower() for h in header]
        if "id" in low and "status" in low:
            res.append((header, rows))
    return res


def load(root):
    sdd = os.path.join(root, SDD)
    reg, rep = OrderedDict(), Report()
    files = {}
    if not os.path.isdir(sdd):
        return sdd, reg, rep, files

    def put(item, loc):
        if item.id in reg:
            rep.add("error", "duplicate-id", loc, f"{item.id} is defined more than once (also in {reg[item.id].path})")
        else:
            reg[item.id] = item

    for folder, kind, pat in (("epics", "EPIC", r"^EPIC-(\d{3})-.+\.md$"), ("features", "FEAT", r"^FEAT-(\d{3})-.+\.md$"), ("prds", "PRD", r"^PRD-(\d{3})-.+\.md$"), ("tdrs", "TDR", r"^TDR-(\d{3})-.+\.md$"), ("tasks", "TASK", r"^TASK-(\d{3})-.+\.md$")):
        d = os.path.join(sdd, folder)
        if not os.path.isdir(d):
            continue
        for f in sorted(os.listdir(d)):
            p = os.path.join(d, f)
            m = re.match(pat, f)
            if not (os.path.isfile(p) and f.endswith(".md")) or f == "README.md":
                continue
            if not m:
                rep.add("error", "filename", f"{folder}/{f}", f"file name must match {kind}-NNN-slug.md (lowercase kebab-case)")
                continue
            lines = read(p).split("\n")
            id_ = f"{kind}-{m.group(1)}"
            st, sup = norm_status(field(lines, "Status") or "")
            h1 = next((l for l in lines if l.startswith("# ")), "")
            files[fkey(p)] = lines
            it = Item(id_, kind, f"{folder}/{f}", None, st, sup, field(lines, "Date"),
                      ids_in(field(lines, "Related") or "") or ids_in(field(lines, "Sources") or ""),
                      summary=re.sub(r"^#\s+\S+:\s*", "", h1).strip(), line=1, raw_status=field(lines, "Status") or "")
            txt = "\n".join(lines).lower()
            it.paused = "not asked yet" in txt
            fv = field(lines, "Feature")
            it.feature_raw = fv
            if fv:
                fm = ID_RE.search(fv)
                it.feature = fm.group(0) if fm and fm.group(1) == "FEAT" else None
            kf = field(lines, "Kind")
            it.kind_field = (kf or "").split()[0].lower() if kf else None
            it.touches = (field(lines, "Touches") or "").strip()
            tv = (field(lines, "Thread") or "").strip()
            it.thread = None if tv.lower() in ("", "none") else tv
            it.depends = ids_in(field(lines, "Depends on") or "")
            ev = field(lines, "Epic")
            it.epic_raw = ev
            if ev:
                em = ID_RE.search(ev)
                it.epic = em.group(0) if em and em.group(1) == "EPIC" else None
            iv = field(lines, "Issue")
            it.issue_raw = iv
            if iv:
                im = re.search(r"#(\d+)", iv)
                it.issue = int(im.group(1)) if im else None
            if kind == "FEAT":
                it.related = it.depends
            put(it, it.path)

    for relp, kind in (("DATABASE.md", "DB"), ("design-system/README.md", "DS"), ("ARCHITECTURE.md", "ARCH")):
        p = os.path.join(sdd, relp)
        if not os.path.isfile(p):
            continue
        lines = read(p).split("\n")
        files[fkey(p)] = lines
        for header, rows in find_log_tables(lines):
            low = [h.lower() for h in header]
            ci, cs = low.index("id"), low.index("status")
            cdate = low.index("date") if "date" in low else None
            crel = low.index("related") if "related" in low else None
            csrc = low.index("source") if "source" in low else None
            csum = 1 if len(header) > 1 else None
            copt = next((k for k, h in enumerate(low) if h.startswith("options")), None)
            for ln_no, cells in rows:
                if len(cells) <= max(ci, cs):
                    continue
                m = ID_RE.search(clean_cell(cells[ci]))
                if not m or m.group(1) != kind:
                    continue
                st, sup = norm_status(cells[cs])
                it = Item(m.group(0), kind, relp, m.group(0).lower(), st, sup,
                          clean_cell(cells[cdate]) if cdate is not None and cdate < len(cells) else None,
                          ids_in(clean_cell(cells[crel])) if crel is not None and crel < len(cells) else [],
                          summary=clean_cell(cells[csum]) if csum is not None and csum < len(cells) else "",
                          source=clean_cell(cells[csrc]) if csrc is not None and csrc < len(cells) else "",
                          line=ln_no, raw_status=clean_cell(cells[cs]))
                row_txt = " ".join(cells).lower()
                it.paused = "not asked yet" in row_txt
                it.options = clean_cell(cells[copt]) if copt is not None and copt < len(cells) else ""
                put(it, f"{relp}:{ln_no}")
    for p in md_files(sdd):
        if fkey(p) not in files:
            files[fkey(p)] = read(p).split("\n")
    return sdd, reg, rep, files


# ---------------------------------------------------------------- lint
def check_options_table(lines, secs, loc, status, rep, who):
    if "Options offered and your choice" not in secs:
        return
    a, b = secs["Options offered and your choice"]
    block = lines[a:b]
    tbls = parse_tables(block)
    for header, rows in tbls:
        has_nd = False
        for _, cells in rows:
            opt = clean_cell(cells[1]) if len(cells) > 1 else ""
            if "not decided yet" in opt.lower():
                has_nd = True
                chosen = len(cells) >= 4 and "✅" in cells[-1]
                if chosen and status == "approved":
                    rep.add("error", "approved-with-not-decided", loc, f"{who} is Approved but the chosen option is 'Not decided yet'")
                if not chosen and status == "not approved" and any(("✅" in (c[-1] if len(c) >= 4 else "")) for _, c in rows) is False:
                    pass
        if not has_nd:
            rep.add("error", "options-table", loc, f"{who}: options table has no 'Not decided yet' row")
    txt = "\n".join(block)
    m = re.search(r"\*\*Outcome:\*\*\s*(.*)", txt)
    if m:
        out = m.group(1).strip().lower()
        if status == "approved" and not out.startswith("approved"):
            rep.add("error", "outcome-status", loc, f"{who}: Status is Approved but Outcome says '{m.group(1).strip()[:60]}'")
        if status == "not approved" and out.startswith("approved"):
            rep.add("error", "outcome-status", loc, f"{who}: Status is Not approved but Outcome says Approved")


def lint_records(sdd, reg, rep, files):
    for it in reg.values():
        if it.kind in ("PRD", "TDR", "TASK", "FEAT", "EPIC"):
            p = os.path.join(sdd, it.path)
            lines = files[fkey(p)]
            loc = it.path
            vocab = TASK_STATUS if it.kind == "TASK" else FEAT_STATUS if it.kind == "FEAT" else EPIC_STATUS if it.kind == "EPIC" else DECISION_STATUS
            if it.kind == "PRD" and it.status in ("blocked", "deferred", "deprecated"):
                rep.add("error", "status", loc, f"status '{it.raw_status}' is not allowed for a PRD (Approved | Not approved | Superseded | Rejected)")
            elif it.status not in vocab:
                rep.add("error", "status", loc, f"status '{it.raw_status}' is not a valid {it.kind} status")
            if it.date is None or not DATE_RE.match(it.date or ""):
                rep.add("error", "date", loc, f"Date must be YYYY-MM-DD (found '{it.date}')")
            h1 = next((l for l in lines if l.startswith("# ")), "")
            if not re.match(rf"^#\s+{it.id}:\s+\S", h1):
                rep.add("error", "title", loc, f"first heading must be '# {it.id}: <title>'")
            if it.kind in ("EPIC", "FEAT", "TASK") and it.issue_raw is not None:
                if not re.match(r"^\s*(none|\[?#\d+\]?(\(.*\))?)\s*$", it.issue_raw, re.I):
                    rep.add("error", "issue-field", loc, f"Issue must be 'None' or '#N' (found '{it.issue_raw}')")
            if it.status == "superseded" and not it.sup_by:
                rep.add("error", "superseded", loc, "Superseded status must name the replacing ID ('Superseded by X-NNN')")
            if it.sup_by and it.sup_by not in reg:
                rep.add("error", "superseded", loc, f"superseded by {it.sup_by}, which does not exist")
            secs = sections(lines)
            req = PRD_SECTIONS if it.kind == "PRD" else TDR_SECTIONS if it.kind == "TDR" else FEAT_SECTIONS if it.kind in ("FEAT", "EPIC") else TASK_SECTIONS
            names = [s.lower() for s in secs]
            for r in req:
                if r.lower() not in names:
                    rep.add("error", "section", loc, f"missing section '## {r}'")
            order = [names.index(r.lower()) for r in req if r.lower() in names]
            if order != sorted(order):
                rep.add("warn", "section-order", loc, "sections are not in the fixed order")
            if it.kind == "PRD":
                have_feats = any(i.kind == "FEAT" for i in reg.values())
                fv = (it.feature_raw or "").strip()
                if fv and not fv.lower().startswith("none") and not it.feature:
                    rep.add("error", "feature-field", loc, f"Feature must be FEAT-NNN or 'None (project-wide)' (found '{fv}')")
                elif it.feature and it.feature not in reg:
                    rep.add("error", "feature-field", loc, f"Feature {it.feature} does not exist")
                elif not fv and have_feats:
                    rep.add("warn", "feature-field", loc, "PRD has no 'Feature:' field (use FEAT-NNN or 'None (project-wide)')")
            if it.kind in ("PRD", "TDR"):
                check_options_table(lines, secs, loc, it.status, rep, it.id)
                body = "\n".join(lines)
                if it.status == "approved":
                    dec = ""
                    if "Decision" in secs:
                        a, b = secs["Decision"]; dec = "\n".join(lines[a:b])
                    if re.search(r"not decided yet|not asked yet", dec, re.I):
                        rep.add("error", "approved-with-open-decision", loc, f"{it.id} is Approved but its Decision says it is not decided")
                    ac_name = "Acceptance criteria" if it.kind == "PRD" else "Verification"
                    if ac_name in secs:
                        a, b = secs[ac_name]; ac = "\n".join(lines[a:b])
                        if it.kind == "PRD" and not re.search(r"\bGiven\b.*\bWhen\b.*\bThen\b", ac, re.I | re.S):
                            rep.add("warn", "acceptance", loc, "Approved PRD has no Given/When/Then acceptance criterion")
                if it.status == "not approved" and "Decision" in secs:
                    a, b = secs["Decision"]; dec = "\n".join(lines[a:b])
                    if not re.search(r"not decided yet|not asked yet", dec, re.I):
                        rep.add("warn", "pending-text", loc, f"{it.id} is Not approved but its Decision does not say 'Not decided yet' or 'Not asked yet'")
            if it.kind == "TASK":
                lint_task(sdd, it, lines, secs, reg, rep)
        else:
            vocab = DECISION_STATUS
            loc = f"{it.path}:{it.line}"
            if it.status not in vocab:
                rep.add("error", "status", loc, f"{it.id}: status '{it.raw_status}' is not valid")
            if it.date and not DATE_RE.match(it.date):
                rep.add("error", "date", loc, f"{it.id}: Date must be YYYY-MM-DD (found '{it.date}')")
            if it.status == "superseded" and (not it.sup_by or it.sup_by not in reg):
                rep.add("error", "superseded", loc, f"{it.id}: Superseded status must name an existing replacing ID")
            opts = getattr(it, "options", "")
            if it.status == "approved" and opts:
                for seg in re.split(r";", opts):
                    if "not decided yet" in seg.lower() and "✅" in seg:
                        rep.add("error", "approved-with-not-decided", loc, f"{it.id} is Approved but 'Not decided yet' is the chosen option")
            if it.status == "approved" and re.search(r"not asked yet", opts, re.I):
                rep.add("error", "approved-with-open-decision", loc, f"{it.id} is Approved but marked 'Not asked yet'")
    lint_features(reg, rep)
    lint_epics_and_issues(sdd, reg, rep)
    numbering(reg, rep)
    lint_indexes(sdd, reg, rep, files)


def numbering(reg, rep):
    by = defaultdict(list)
    for it in reg.values():
        by[it.kind].append(int(it.id.split("-")[1]))
    for kind, nums in by.items():
        nums.sort()
        missing = [n for n in range(1, nums[-1] + 1) if n not in nums]
        if missing:
            rep.add("warn", "numbering-gap", kind, f"{kind} numbers missing: {', '.join(f'{kind}-{n:03d}' for n in missing[:8])} (numbers are permanent; gaps usually mean a deleted file)")


def lint_task(sdd, it, lines, secs, reg, rep):
    loc = it.path
    dep = field(lines, "Depends on") or ""
    blk = (field(lines, "Blocked by") or "").strip()
    src = field(lines, "Sources") or ""
    for f in ("Feature", "Kind", "Depends on", "Blocked by", "Sources", "Touches", "Thread"):
        if field(lines, f) is None:
            rep.add("error", "field", loc, f"missing header field '{f}'")
    fv = (it.feature_raw or "").strip()
    if fv and not fv.lower().startswith("none") and not it.feature:
        rep.add("error", "feature-field", loc, f"Feature must be FEAT-NNN or 'None (project-wide)' (found '{fv}')")
    elif it.feature and it.feature not in reg:
        rep.add("error", "feature-field", loc, f"Feature {it.feature} does not exist")
    elif it.feature and reg[it.feature].status in ("cancelled", "superseded", "planned later"):
        rep.add("warn", "feature-field", loc, f"{it.id} belongs to {it.feature}, which is {reg[it.feature].raw_status}")
    if it.kind_field is not None and it.kind_field not in TASK_KINDS:
        rep.add("error", "kind", loc, f"Kind must be Build, Fix, or Refactor (found '{it.kind_field}')")
    if it.status == "ready" and it.touches.lower().rstrip(".") in ("",):
        rep.add("error", "ready-gate", loc, f"{it.id} is Ready but 'Touches' is empty (use paths/modules, or 'None')")
    if it.thread and it.status != "in progress":
        rep.add("warn", "thread", loc, f"{it.id} has Thread '{it.thread}' but is {it.raw_status}; release it")
    if it.status == "in progress" and not it.thread:
        rep.add("warn", "thread", loc, f"{it.id} is In progress but has no Thread (claim it)")
    deps = ids_in(dep)
    srcs = ids_in(src)
    sec_txt = {k: "\n".join(lines[a:b]) for k, (a, b) in secs.items()}
    blocked_none = blk.lower().rstrip(".") in ("none", "")
    open_q = sec_txt.get("Open questions", "").strip()
    open_none = re.sub(r"[\s\-\.]", "", open_q).lower() in ("none", "")
    decisions = sec_txt.get("Planning decisions", "")
    nd_chosen = False
    for header, rows in parse_tables(decisions.split("\n")):
        for _, cells in rows:
            if len(cells) >= 4 and "not decided yet" in cells[1].lower() and "✅" in cells[-1]:
                nd_chosen = True
    for d in deps:
        if d not in reg:
            rep.add("error", "depends-on", loc, f"Depends on {d}, which does not exist")
        elif d == it.id:
            rep.add("error", "depends-on", loc, "a task cannot depend on itself")
    for s_ in srcs:
        if s_ not in reg:
            rep.add("error", "sources", loc, f"Sources lists {s_}, which does not exist")
    if it.status == "ready":
        if not blocked_none:
            rep.add("error", "ready-gate", loc, f"{it.id} is Ready but 'Blocked by' is not None")
        if not open_none:
            rep.add("error", "ready-gate", loc, f"{it.id} is Ready but has open questions")
        if nd_chosen:
            rep.add("error", "ready-gate", loc, f"{it.id} is Ready but a planning decision is 'Not decided yet'")
        for s_ in srcs:
            r = reg.get(s_)
            if r and r.status != "approved":
                rep.add("error", "ready-gate", loc, f"{it.id} is Ready but its source {s_} is {r.raw_status or r.status}")
        if re.search(r"not decided yet|blocked:", sec_txt.get("How", ""), re.I):
            rep.add("error", "ready-gate", loc, f"{it.id} is Ready but its How is not planned")
        ac = sec_txt.get("Acceptance criteria", "")
        if not re.search(r"\bGiven\b.*\bWhen\b.*\bThen\b", ac, re.I | re.S):
            rep.add("error", "ready-gate", loc, f"{it.id} is Ready but has no Given/When/Then acceptance criteria")
        for d in deps:
            r = reg.get(d)
            if r and r.status not in ("done", "superseded"):
                rep.add("warn", "ready-dependency", loc, f"{it.id} is Ready but depends on {d} ({r.raw_status}); fine only if the README order allows parallel work")
    if it.status == "blocked" and blocked_none:
        rep.add("error", "blocked-reason", loc, f"{it.id} is Blocked but 'Blocked by' says None")
    if it.status == "not approved" and open_none and not nd_chosen and not it.paused:
        rep.add("warn", "pending-text", loc, f"{it.id} is Not approved but lists no open question")
    if it.status in ("done", "in progress"):
        if "Implementation record" not in secs and it.status == "done":
            rep.add("error", "done-record", loc, f"{it.id} is Done but has no '## Implementation record'")
    if it.status == "done":
        rec = sec_txt.get("Implementation record", "")
        if re.search(r"\|\s*(fail|not run)\b", rec, re.I):
            rep.add("error", "done-record", loc, f"{it.id} is Done but its Implementation record has failed or not-run checks")
    # cycles
    seen, stack = set(), [it.id]
    def walk(t, path):
        for d in ids_in(field(sdd_lines(sdd, reg, t), "Depends on") or "") if t in reg else []:
            if d == it.id:
                rep.add("error", "dependency-cycle", loc, "dependency cycle: " + " -> ".join(path + [d]))
                return
            if d not in seen:
                seen.add(d); walk(d, path + [d])
    walk(it.id, [it.id])


def sdd_lines(sdd, reg, tid):
    return read(os.path.join(sdd, reg[tid].path)).split("\n")


def lint_indexes(sdd, reg, rep, files):
    for folder, kind in (("epics", "EPIC"), ("features", "FEAT"), ("prds", "PRD"), ("tdrs", "TDR"), ("tasks", "TASK")):
        d = os.path.join(sdd, folder)
        if not os.path.isdir(d):
            continue
        rp = os.path.join(d, "README.md")
        if not os.path.isfile(rp):
            if any(i.kind == kind for i in reg.values()):
                rep.add("error", "readme-missing", f"{folder}/README.md", "folder has records but no README.md index")
            continue
        lines = files[fkey(rp)]
        rows = {}
        for header, trs in parse_tables(lines):
            low = [h.lower() for h in header]
            if "status" not in low:
                continue
            cs = low.index("status")
            for ln_no, cells in trs:
                if len(cells) <= cs:
                    continue
                m = ID_RE.search(clean_cell(cells[0])) or ID_RE.search(clean_cell(cells[1] if len(cells) > 1 else ""))
                if m and m.group(1) == kind and m.group(0) not in rows:
                    rows[m.group(0)] = (ln_no, norm_status(cells[cs])[0], clean_cell(cells[cs]))
        for it in [i for i in reg.values() if i.kind == kind]:
            if it.id not in rows:
                rep.add("error", "index-missing", f"{folder}/README.md", f"{it.id} is not in the README index")
            elif rows[it.id][1] != it.status:
                rep.add("error", "index-status", f"{folder}/README.md:{rows[it.id][0]}", f"{it.id}: index says '{rows[it.id][2]}', file says '{it.raw_status}'")
        for rid, (ln_no, _, _) in rows.items():
            if rid not in reg:
                rep.add("error", "index-extra", f"{folder}/README.md:{ln_no}", f"{rid} is in the index but its file does not exist")




def tracker_config(sdd):
    cfg = dict(enabled=False, repo=None, branch="main", subissues="native")
    p = os.path.join(sdd, "tracker.md")
    if not os.path.isfile(p):
        return cfg
    for ln in read(p).split("\n"):
        m = re.match(r"^\s*-\s*\*\*([^:*]+):\*\*\s*(.*)$", ln)
        if not m:
            continue
        k, v = m.group(1).strip().lower(), m.group(2).strip()
        if k == "enabled":
            cfg["enabled"] = v.lower().startswith("y")
        elif k == "repo":
            cfg["repo"] = v.strip("` ") or None
        elif k == "branch":
            cfg["branch"] = v.strip("` ") or "main"
        elif k == "sub-issues":
            cfg["subissues"] = v.split()[0].lower() if v else "native"
    return cfg


def lint_epics_and_issues(sdd, reg, rep):
    for e in [i for i in reg.values() if i.kind == "EPIC"]:
        feats = live([f for f in reg.values() if f.kind == "FEAT" and f.epic == e.id])
        if e.status == "done":
            for f in feats:
                if f.status != "done":
                    rep.add("error", "epic-stage", e.path, f"{e.id} is Done but {f.id} is {f.raw_status}")
        if e.status == "planned later" and any(f.status not in ("planned later",) for f in feats):
            rep.add("warn", "epic-stage", e.path, f"{e.id} is Planned later but has started features; move it to Active")
        if e.status == "active" and not feats:
            rep.add("warn", "epic-stage", e.path, f"{e.id} is Active but has no features")
    cfg = tracker_config(sdd)
    seen = {}
    for it in reg.values():
        if it.kind in ("EPIC", "FEAT", "TASK"):
            if it.issue:
                if it.issue in seen:
                    rep.add("error", "issue-duplicate", it.path, f"{it.id} and {seen[it.issue]} both claim GitHub issue #{it.issue}")
                seen[it.issue] = it.id
            elif cfg["enabled"] and it.status not in ("superseded", "cancelled"):
                rep.add("warn", "issue-missing", it.path, f"{it.id} has no GitHub issue yet (run the tracker sync)")

def live(items):
    return [i for i in items if i.status not in ("superseded", "rejected", "cancelled", "deprecated")]


def feat_members(reg, fid):
    prds = [i for i in reg.values() if i.kind == "PRD" and i.feature == fid]
    ids = {p.id for p in prds}
    design = [i for i in reg.values() if i.kind in ("TDR", "DB", "DS", "ARCH") and ids & set(i.related)]
    tasks = [i for i in reg.values() if i.kind == "TASK" and i.feature == fid]
    return live(prds), live(design), live(tasks)


def feature_problems(reg, f, status):
    """Why a feature cannot be in `status` (list of messages). Gate for every stage."""
    prds, design, tasks = feat_members(reg, f.id)
    rank = FEAT_RANK.get(status)
    probs = []
    if rank is None:
        return probs
    if rank >= 2:
        if not prds:
            probs.append("no PRD references this feature (set 'Feature: " + f.id + "' in its PRDs)")
        probs += [f"{p.id} is {p.raw_status}, must be Approved" for p in prds if p.status != "approved"]
    if rank >= 3:
        probs += [f"{d.id} is {d.raw_status}, must be Approved" for d in design if d.status == "not approved"]
    if rank >= 4:
        if not tasks:
            probs.append("no tasks planned yet")
        probs += [f"{t.id} is {t.raw_status}, must be planned" for t in tasks if t.status == "not approved"]
    if rank == 5:
        probs += [f"{t.id} is {t.raw_status}, not Done" for t in tasks if t.status != "done"]
    return probs


def lint_features(reg, rep):
    feats = [i for i in reg.values() if i.kind == "FEAT"]
    have_epics = any(i.kind == "EPIC" for i in reg.values())
    for f in feats:
        ev = (f.epic_raw or "").strip()
        if ev and not ev.lower().startswith("none") and not f.epic:
            rep.add("error", "epic-field", f.path, f"Epic must be EPIC-NNN or 'None' (found '{ev}')")
        elif f.epic and f.epic not in reg:
            rep.add("error", "epic-field", f.path, f"Epic {f.epic} does not exist")
        elif not ev and have_epics:
            rep.add("warn", "epic-field", f.path, "feature has no 'Epic:' field (use EPIC-NNN or 'None')")
        for d in f.depends:
            if d not in reg or reg[d].kind != "FEAT":
                rep.add("error", "depends-on", f.path, f"Depends on {d}, which is not a feature")
        seen, st = set(), [f.id]
        def walk(x, path):
            for d in (reg[x].depends if x in reg else []):
                if d == f.id:
                    rep.add("error", "dependency-cycle", f.path, "feature dependency cycle: " + " -> ".join(path + [d])); return
                if d not in seen:
                    seen.add(d); walk(d, path + [d])
        walk(f.id, [f.id])
        for msg in feature_problems(reg, f, f.status):
            rep.add("error", "feature-stage", f.path, f"{f.id} is {f.raw_status} but {msg}")
        prds, design, tasks = feat_members(reg, f.id)
        if f.status == "planned later" and (prds or tasks):
            rep.add("warn", "feature-stage", f.path, f"{f.id} is Planned later but already has PRDs or tasks; move it to Specifying")
        if FEAT_RANK.get(f.status, 0) >= 4:
            for d in f.depends:
                if d in reg and FEAT_RANK.get(reg[d].status, 0) < 3:
                    rep.add("warn", "feature-dependency", f.path, f"{f.id} is {f.raw_status} but depends on {d} ({reg[d].raw_status})")

# ---------------------------------------------------------------- links
def iter_text_links(lines):
    for idx, (ln, in_code) in enumerate(mask_code(lines)):
        if in_code:
            continue
        stripped = re.sub(r"`[^`]*`", lambda m: " " * len(m.group(0)), ln)
        for m in LINK_RE.finditer(stripped):
            yield idx + 1, m.group(1), m.group(2)


def check_links(sdd, files, rep):
    for p, lines in files.items():
        loc0 = rel(sdd, p)
        for ln_no, text, target in iter_text_links(lines):
            if re.match(r"^(https?:|mailto:|tel:)", target):
                continue
            path_part, _, frag = target.partition("#")
            tp = p if path_part == "" else os.path.normpath(os.path.join(os.path.dirname(p), path_part))
            if not os.path.exists(tp):
                rep.add("error", "broken-link", f"{loc0}:{ln_no}", f"link target not found: {target}")
                continue
            if os.path.isdir(tp):
                rep.add("warn", "dir-link", f"{loc0}:{ln_no}", f"link points to a folder; link its README.md instead: {target}")
                continue
            if frag and tp.endswith(".md") and frag not in anchors_of(tp):
                rep.add("error", "broken-anchor", f"{loc0}:{ln_no}", f"anchor #{frag} not found in {rel(sdd, tp)}")


# ---------------------------------------------------------------- sync
def check_sync(sdd, reg, rep, files):
    sup = {i.id: i for i in reg.values() if i.status == "superseded"}
    # dangling + stale mentions per file
    for p, lines in files.items():
        loc0 = rel(sdd, p)
        own = None
        for it in reg.values():
            if fkey(os.path.join(sdd, it.path)) == fkey(p) and it.kind in ("PRD", "TDR", "TASK", "FEAT", "EPIC"):
                own = it.id
        seen_stale = set()
        for idx, (ln, in_code) in enumerate(mask_code(lines)):
            if in_code:
                continue
            for m in ID_RE.finditer(ln):
                i = m.group(0)
                if i == own:
                    continue
                if i not in reg:
                    rep.add("error", "dangling-id", f"{loc0}:{idx+1}", f"{i} is mentioned but does not exist")
                elif i in sup and (loc0, i) not in seen_stale:
                    me = reg.get(own) if own else None
                    if me and me.status == "superseded":
                        continue
                    if re.search(r"supersed", ln, re.I):
                        continue
                    seen_stale.add((loc0, i))
                    rep.add("warn", "stale-reference", f"{loc0}:{idx+1}", f"references {i}, which is superseded by {sup[i].sup_by}")
    # a superseding record should point back
    for it in sup.values():
        new = reg.get(it.sup_by)
        if new and it.id not in new.related and it.kind in ("PRD", "TDR"):
            rep.add("warn", "supersede-backlink", new.path, f"{new.id} supersedes {it.id} but its Related field does not list {it.id}")
    # newer upstream than dependent
    def d(x):
        try:
            return datetime.date.fromisoformat(x)
        except Exception:
            return None
    for it in reg.values():
        mine = d(it.date)
        for r in it.related:
            up = reg.get(r)
            if not up or not mine:
                continue
            theirs = d(up.date)
            order = {"EPIC": 0, "FEAT": 0, "PRD": 1, "TDR": 2, "DB": 3, "DS": 4, "ARCH": 5, "TASK": 6}
            if theirs and theirs > mine and order[up.kind] < order[it.kind]:
                rep.add("warn", "newer-upstream", it.path, f"{it.id} ({it.date}) may be stale: {r} changed on {up.date}")
    # coverage
    refs = defaultdict(set)
    for it in reg.values():
        for r in it.related:
            refs[r].add(it.id)
    for p, lines in files.items():
        txt = "\n".join(l for l, c in mask_code(lines) if not c)
        for i in set(ids_in(txt)):
            for it in reg.values():
                if fkey(os.path.join(sdd, it.path)) == fkey(p):
                    if i != it.id:
                        refs[i].add(it.id)
    have_tasks = any(i.kind == "TASK" for i in reg.values())
    for it in reg.values():
        if it.status != "approved" or it.kind in ("TASK", "FEAT", "EPIC"):
            continue
        users = refs.get(it.id, set())
        if it.kind == "PRD" and not any(u.split("-")[0] in ("TDR", "DB", "DS", "ARCH", "TASK") for u in users):
            rep.add("warn", "uncovered-prd", it.path, f"{it.id} is not referenced by any TDR, DB, DS, ARCH or TASK yet")
        if have_tasks and not any(u.startswith("TASK-") for u in users):
            rep.add("warn", "uncovered-by-tasks", it.path, f"{it.id} is not referenced by any task (cover it or list it out of scope in tasks/README.md)")


# ---------------------------------------------------------------- status
def step_stats(reg, rep, files, sdd):
    res = []
    errs = rep.errors()
    for n, name, out, kind in STEPS:
        items = [i for i in reg.values() if i.kind == kind]
        exists = os.path.exists(os.path.join(sdd, out)) or bool(items)
        c = defaultdict(int)
        for i in items:
            c[i.status] += 1
        paused = sum(1 for i in items if i.paused)
        folder = out.split("/")[0]
        step_err = [e for e in errs if e[2].startswith(folder) or e[2].startswith(out.split("/")[0])]
        if kind == "TASK":
            pending = c["not approved"] + c["blocked"]
        else:
            pending = c["not approved"]
        if not exists:
            state, gate = "Not started", "-"
        else:
            ok = pending == 0 and not step_err and len(items) > 0
            state = "Gate passed" if ok else "In progress"
            gate = "passed" if ok else f"open ({pending} pending{', ' + str(len(step_err)) + ' errors' if step_err else ''})"
        res.append(dict(step=n, name=name, output=out, kind=kind, total=len(items), approved=c["approved"], ready=c["ready"],
                        not_approved=c["not approved"], blocked=c["blocked"], superseded=c["superseded"], rejected=c["rejected"],
                        in_progress=c["in progress"], done=c["done"], paused=paused, state=state, gate=gate, errors=len(step_err)))
    return res


def cmd_status(root, as_json):
    sdd, reg, rep, files = load(root)
    if not os.path.isdir(sdd):
        print("No SDD/ folder yet. Nothing started: begin with step 1 (PRDs).")
        return 0
    lint_records(sdd, reg, rep, files)
    check_links(sdd, files, rep)
    check_sync(sdd, reg, rep, files)
    st = step_stats(reg, rep, files, sdd)
    cur = next((s for s in st if s["state"] != "Gate passed"), None)
    # step 7 info
    tasks = [i for i in reg.values() if i.kind == "TASK"]
    ready = [t.id for t in tasks if t.status == "ready"]
    if as_json:
        print(json.dumps(dict(steps=st, features=feature_rows(reg), current=cur["step"] if cur else 7, ready_tasks=ready,
                              errors=len(rep.errors()), warnings=len(rep.warns())), ensure_ascii=False, indent=1))
        return 0
    print("Step                 Output                       Items  Appr  NotAppr  Blocked  Paused  State")
    for s in st:
        extra = ""
        if s["kind"] == "TASK" and s["total"]:
            extra = f"  (ready {s['ready']}, in progress {s['in_progress']}, done {s['done']})"
        print(f"{s['step']} {s['name']:<18} {s['output']:<28} {s['total']:>5} {s['approved']:>5} {s['not_approved']:>8} {s['blocked']:>8} {s['paused']:>7}  {s['state']} / gate {s['gate']}{extra}")
    if cur:
        print(f"Current step: {cur['step']} ({cur['name']}), {cur['state']}")
    else:
        print("Steps 1-6 passed their gates. Step 7 (implementation): " + (f"ready tasks: {', '.join(ready)}" if ready else "no Ready task"))
    ers = [i for i in reg.values() if i.kind == "EPIC" and i.status != "superseded"]
    if ers:
        print("\nEpic       Status         Features done/total")
        for e in ers:
            fs = live([f for f in reg.values() if f.kind == "FEAT" and f.epic == e.id])
            print(f"{e.id:<10} {e.raw_status:<14} {sum(1 for f in fs if f.status == 'done')}/{len(fs)}  [{e.summary[:40]}]")
    fr = feature_rows(reg)
    if fr:
        print("\nFeature    Status         PRDs  DesignPend  Tasks done/total (ready)  Next")
        for r in fr:
            print(f"{r['id']:<10} {r['status']:<14} {r['prds_ok']}/{r['prds']:<3}  {r['design_pending']:<10}  {r['done']}/{r['tasks']} ({r['ready']} ready){'':<10} {r['next']}  [{r['name'][:30]}]")
    cfg = tracker_config(sdd)
    if cfg["enabled"]:
        recs = [i for i in reg.values() if i.kind in ("EPIC", "FEAT", "TASK") and i.status not in ("superseded", "cancelled")]
        print(f"GitHub tracker: {cfg['repo']}, {sum(1 for i in recs if i.issue)}/{len(recs)} records linked to issues")
    print(f"Findings: {len(rep.errors())} errors, {len(rep.warns())} warnings (run: check)")
    return 0



# ---------------------------------------------------------------- features, parallel work
STAGE_NAME = {"planned later": "Planned later", "specifying": "Specifying", "designing": "Designing", "planning": "Planning",
              "building": "Building", "done": "Done", "cancelled": "Cancelled"}


def next_hint(reg, f):
    prds, design, tasks = feat_members(reg, f.id)
    st = f.status
    if st == "planned later":
        return "start specifying (write its PRDs)"
    if st == "specifying":
        if not prds:
            return "write its PRDs"
        pend = [p.id for p in prds if p.status != "approved"]
        return ("approve " + ", ".join(pend[:3])) if pend else "ready for Designing"
    if st == "designing":
        pend = [d.id for d in design if d.status == "not approved"]
        return ("resolve " + ", ".join(pend[:3])) if pend else "ready for Planning (run TDR/DB/DS/ARCH skills first if the feature needs new decisions)"
    if st == "planning":
        if not tasks:
            return "plan its tasks"
        pend = [t.id for t in tasks if t.status == "not approved"]
        return ("approve " + ", ".join(pend[:3])) if pend else "ready for Building"
    if st == "building":
        ready = [t.id for t in tasks if t.status == "ready"]
        if ready:
            return "implement " + ready[0]
        return "ready for Done" if tasks and all(t.status in ("done",) for t in tasks) else "unblock or finish remaining tasks"
    return "-"


def feature_rows(reg):
    rows = []
    for f in [i for i in reg.values() if i.kind == "FEAT" and i.status != "superseded"]:
        prds, design, tasks = feat_members(reg, f.id)
        c = defaultdict(int)
        for t in tasks:
            c[t.status] += 1
        rows.append(dict(id=f.id, name=f.summary, status=f.raw_status, prds=len(prds), prds_ok=sum(1 for p in prds if p.status == "approved"),
                         design=len(design), design_pending=sum(1 for d in design if d.status == "not approved"),
                         tasks=len(tasks), done=c["done"], ready=c["ready"], in_progress=c["in progress"],
                         waiting=c["blocked"] + c["not approved"], next=next_hint(reg, f)))
    return rows


def set_header(path, name, value):
    lines = read(path).split("\n")
    pat = re.compile(r"^(\s*-\s*\*\*" + re.escape(name) + r":\*\*)\s*.*$", re.I)
    for i in range(min(25, len(lines))):
        if pat.match(lines[i]):
            lines[i] = pat.sub(lambda m: m.group(1) + " " + value, lines[i])
            write(path, "\n".join(lines))
            return True
    return False


def cmd_feature(root, fid, set_to):
    sdd, reg, rep, files = load(root)
    f = reg.get(fid)
    if not f or f.kind != "FEAT":
        print(f"{fid} is not a feature"); return 1
    prds, design, tasks = feat_members(reg, fid)
    if set_to:
        key = set_to.strip().lower()
        if key not in FEAT_STATUS or key == "superseded":
            print("stage must be one of: " + ", ".join(STAGE_NAME.values())); return 2
        probs = feature_problems(reg, f, key)
        if probs:
            print(f"cannot move {fid} to {STAGE_NAME[key]}:")
            for m in probs:
                print("  - " + m)
            return 1
        if not set_header(os.path.join(sdd, f.path), "Status", STAGE_NAME[key]):
            print("Status line not found"); return 1
        print(f"{fid}: {f.raw_status} -> {STAGE_NAME[key]}")
        return 0
    print(f"{fid} [{f.raw_status}] {f.summary}   depends on: {', '.join(f.depends) or 'none'}")
    print("PRDs:   " + (", ".join(f"{p.id} ({p.raw_status})" for p in prds) or "none"))
    print("Design: " + (", ".join(f"{d.id} ({d.raw_status})" for d in design) or "none related"))
    print("Tasks:  " + (", ".join(f"{t.id} ({t.raw_status}{', ' + t.thread if t.thread else ''})" for t in tasks) or "none"))
    print("Next:   " + next_hint(reg, f))
    order = ["specifying", "designing", "planning", "building", "done"]
    cur = FEAT_RANK.get(f.status, 0)
    for k in order:
        if FEAT_RANK[k] > cur:
            probs = feature_problems(reg, f, k)
            print(f"Can move to {STAGE_NAME[k]}: " + ("yes" if not probs else "no (" + "; ".join(probs[:3]) + ")"))
            break
    return 0


def norm_touch(txt):
    out = []
    for x in re.split(r"[;,]", txt or ""):
        x = x.strip().strip("`").strip().rstrip("/")
        if x and x.lower() not in ("none", "n/a"):
            out.append(x)
    return out


def touches_overlap(a, b):
    A, B = norm_touch(a), norm_touch(b)
    return any(x == y or x.startswith(y + "/") or y.startswith(x + "/") for x in A for y in B)


def cmd_parallel(root):
    sdd, reg, rep, files = load(root)
    tasks = [i for i in reg.values() if i.kind == "TASK"]
    if not tasks:
        print("No tasks."); return 0
    done_ok = lambda d: d in reg and reg[d].status in ("done", "superseded")
    inprog = [t for t in tasks if t.status == "in progress" or (t.thread and t.status == "ready")]  # running or claimed
    ready = [t for t in tasks if t.status == "ready" and not t.thread]
    print("Running or claimed: " + ("; ".join(f"{t.id} thread={t.thread or '-'} touches={t.touches or '-'}" for t in inprog) or "none"))
    startable, waiting, clash = [], [], []
    for t in ready:
        unmet = [d for d in t.depends if not done_ok(d)]
        if unmet:
            waiting.append((t, unmet)); continue
        other = [o for o in inprog if touches_overlap(t.touches, o.touches)]
        if other:
            clash.append((t, other)); continue
        startable.append(t)
    batch = []
    for t in sorted(startable, key=lambda x: x.id):
        if not any(touches_overlap(t.touches, b.touches) for b in batch):
            batch.append(t)
    print(f"Startable now ({len(startable)}): " + (", ".join(t.id for t in startable) or "none"))
    for t, o in clash:
        print(f"  {t.id} overlaps an in-progress task: {', '.join(x.id for x in o)}")
    for t, u in waiting:
        print(f"  {t.id} waits for: {', '.join(u)}")
    print("Suggested parallel batch (no overlapping Touches, dependencies done): " + (", ".join(t.id for t in batch) or "none"))
    return 0


def cmd_claim(root, tid, thread, force, release=False):
    sdd, reg, rep, files = load(root)
    t = reg.get(tid)
    if not t or t.kind != "TASK":
        print(f"{tid} is not a task"); return 1
    path = os.path.join(sdd, t.path)
    if release:
        set_header(path, "Thread", "None"); print(f"{tid}: released"); return 0
    if not thread:
        print("--thread NAME is required"); return 2
    if t.status not in ("ready", "in progress"):
        print(f"{tid} is {t.raw_status}; only Ready or In progress tasks can be claimed"); return 1
    if t.thread and t.thread != thread:
        print(f"{tid} is already claimed by thread '{t.thread}' (release it first if that thread is gone)"); return 1
    clashes = [o for o in reg.values() if o.kind == "TASK" and o.id != tid and (o.status == "in progress" or o.thread) and o.thread != thread
               and touches_overlap(t.touches, o.touches)]
    if clashes and not force:
        print(f"{tid} overlaps work in progress or claimed: " + ", ".join(f"{o.id} ({o.thread or '-'})" for o in clashes) + "  (use --force to override)")
        return 1
    set_header(path, "Thread", thread)
    print(f"{tid}: claimed by {thread}")
    return 0


# ---------------------------------------------------------------- GitHub tracker plan
import hashlib
TYPE_LABEL = {"EPIC": "epic", "FEAT": "feature", "TASK": "task"}
MANAGED = ("sdd", "type:", "kind:", "status:", "stage:")
KIND_ORDER = {"EPIC": 0, "FEAT": 1, "TASK": 2}


def slug(x):
    return re.sub(r"[^a-z0-9]+", "-", (x or "").lower()).strip("-")


def blob_url(cfg, relpath, anchor=None):
    if not cfg.get("repo"):
        return None
    u = f"https://github.com/{cfg['repo']}/blob/{cfg['branch']}/SDD/{relpath}"
    return u + ("#" + anchor if anchor else "")


def section_text(lines, secs, name, limit=1400):
    if name not in secs:
        return ""
    a, b = secs[name]
    txt = "\n".join(lines[a:b]).strip()
    txt = ANCHOR_TAG_RE.sub("", txt)
    txt = LINK_RE.sub(lambda m: m.group(1), txt)
    return txt[:limit] + (" ..." if len(txt) > limit else "")


def link_ids_text(txt, reg, cfg):
    if not cfg.get("repo"):
        return txt
    def sub(m):
        i = m.group(0)
        it = reg.get(i)
        if not it:
            return i
        u = blob_url(cfg, it.path, it.anchor)
        return f"[{i}]({u})" if u else i
    out = []
    for ln in txt.split("\n"):
        parts = re.split(r"(`[^`]*`|\[[^\]]*\]\([^)]*\))", ln)
        out.append("".join(p if (p.startswith("`") or p.startswith("[")) else ID_RE.sub(sub, p) for p in parts))
    return "\n".join(out)


def build_entry(sdd, it, reg, files, cfg):
    lines = files[fkey(os.path.join(sdd, it.path))]
    secs = sections(lines)
    labels = {"sdd", "type:" + TYPE_LABEL[it.kind]}
    if it.kind == "TASK":
        labels |= {"kind:" + (it.kind_field or "build"), "status:" + slug(it.status)}
    else:
        labels.add("stage:" + slug(it.status))
    state = "closed" if it.status in CLOSED_STATES else "open"
    reason = ("completed" if it.status == "done" else "not planned") if state == "closed" else None
    pid = it.feature if it.kind == "TASK" else it.epic if it.kind == "FEAT" else None
    if pid and pid not in reg:
        pid = None
    parent_issue = reg[pid].issue if pid else None
    parts = []
    if it.kind == "TASK":
        meta = [f"**Feature:** {it.feature or 'None'}" + (f" (#{parent_issue})" if parent_issue else ""),
                f"**Kind:** {(it.kind_field or 'build').capitalize()}", f"**Status:** {it.raw_status}"]
        if it.touches:
            meta.append(f"**Touches:** {it.touches}")
        src = field(lines, "Sources")
        if src and src.strip().lower() != "none":
            meta.append(f"**Sources:** {clean_cell(src)}")
        blk = (field(lines, "Blocked by") or "").strip()
        if blk and blk.lower().rstrip(".") != "none":
            meta.append(f"**Blocked by:** {clean_cell(blk)}")
        parts.append("  \n".join(meta))
        what = section_text(lines, secs, "What")
        if what:
            parts.append("### What\n" + what)
        why = section_text(lines, secs, "Why", 900)
        if why:
            parts.append("### Why\n" + why)
        ac = section_text(lines, secs, "Acceptance criteria", 2500)
        if ac:
            box = "x" if it.status == "done" else " "
            acl = [("- [%s] " % box + l.lstrip()[2:]) if l.lstrip().startswith("- ") else l for l in ac.split("\n")]
            parts.append("### Acceptance criteria\n" + "\n".join(acl))
    else:
        meta = [f"**Status:** {it.raw_status}"]
        if it.kind == "FEAT":
            meta.append(f"**Epic:** {it.epic or 'None'}" + (f" (#{parent_issue})" if parent_issue else ""))
            if it.depends:
                meta.append("**Depends on:** " + ", ".join(it.depends))
        parts.append("  \n".join(meta))
        for sec in ("Summary", "In scope", "Out of scope"):
            t = section_text(lines, secs, sec)
            if t:
                parts.append(f"### {sec}\n" + t)
        if it.kind == "FEAT":
            prds, design, tasks = feat_members(reg, it.id)
            parts.append(f"### Progress\nPRDs: {', '.join(p.id for p in prds) or 'none yet'}  \nTasks: {sum(1 for t in tasks if t.status == 'done')}/{len(tasks)} done")
        else:
            fs = [f for f in reg.values() if f.kind == "FEAT" and f.epic == it.id and f.status != "superseded"]
            parts.append("### Features\n" + ("\n".join(f"- {f.id} ({f.raw_status})" for f in fs) or "none yet"))
    u = blob_url(cfg, it.path, it.anchor)
    parts.append(f"Record: [{'SDD/' + it.path}]({u})" if u else f"Record: `SDD/{it.path}`")
    content = link_ids_text("\n\n".join(parts), reg, cfg)
    title = f"[{it.id}] {it.summary}".strip()
    h = hashlib.sha1("\n".join([title, ",".join(sorted(labels)), state, content]).encode("utf-8")).hexdigest()[:12]
    body = f"<!-- sdd:id={it.id} hash={h} -->\n\n{content}\n"
    return dict(id=it.id, kind=it.kind, title=title, labels=sorted(labels), state=state, reason=reason, parent=pid,
                parent_issue=parent_issue, issue=it.issue, hash=h, body=body, record=it.path)


def tracker_plan(sdd, reg, files, cfg):
    plan = [build_entry(sdd, it, reg, files, cfg) for it in reg.values() if it.kind in ("EPIC", "FEAT", "TASK")]
    plan.sort(key=lambda e: (KIND_ORDER[e["kind"]], e["id"]))
    return plan


def cmd_tracker(root, as_json):
    sdd, reg, rep, files = load(root)
    cfg = tracker_config(sdd)
    plan = tracker_plan(sdd, reg, files, cfg)
    if as_json:
        print(json.dumps(dict(config=cfg, plan=plan), ensure_ascii=False, indent=1)); return 0
    linked = sum(1 for e in plan if e["issue"])
    print(f"Tracker: {'enabled' if cfg['enabled'] else 'not enabled'}; repo={cfg['repo'] or '-'}; {linked}/{len(plan)} records linked to issues")
    for e in plan:
        print(f"{e['id']:<9} {'#' + str(e['issue']) if e['issue'] else '-':<6} {e['state']:<6} parent={e['parent'] or '-':<9} {e['title'][:60]}")
    return 0


LABELS = [
    ("sdd", "6A737D", "Managed by the SDD framework"), ("sdd:ignore", "EDEDED", "Not part of the SDD plan; skip in intake"),
    ("type:epic", "5319E7", "Epic"), ("type:feature", "1D76DB", "Feature"), ("type:task", "0E8A16", "Task"),
    ("kind:build", "C5DEF5", "Build task"), ("kind:fix", "D93F0B", "Fix task"), ("kind:refactor", "FBCA04", "Refactor task"),
    ("status:ready", "0E8A16", "Task is Ready"), ("status:in-progress", "FBCA04", "Task is In progress"), ("status:blocked", "B60205", "Task is Blocked"),
    ("status:not-approved", "E4E669", "Task is waiting for decisions"), ("status:done", "6F42C1", "Task is Done"),
    ("status:superseded", "CCCCCC", "Task superseded"), ("status:cancelled", "CCCCCC", "Task cancelled"),
    ("stage:planned-later", "EDEDED", "Planned later"), ("stage:specifying", "C5DEF5", "Specifying"), ("stage:designing", "BFD4F2", "Designing"),
    ("stage:planning", "D4C5F9", "Planning"), ("stage:building", "FBCA04", "Building"), ("stage:active", "1D76DB", "Epic is active"),
    ("stage:done", "0E8A16", "Done"), ("stage:cancelled", "CCCCCC", "Cancelled"), ("stage:superseded", "CCCCCC", "Superseded"),
    ("origin:bug", "D73A4A", "Came from a bug report"), ("origin:review", "7057FF", "Came from a code review"),
    ("origin:test", "F9D0C4", "Came from a failing test or CI"), ("origin:refactor", "FEF2C0", "Came from a refactor need"),
]


def cmd_labels():
    for n, c, d in LABELS:
        print(f"{n}\t{c}\t{d}")
    return 0


def parse_marker(body):
    m = re.search(r"<!--\s*sdd:id=(\S+)\s+hash=(\w+)\s*-->", body or "")
    return (m.group(1), m.group(2)) if m else (None, None)


def cmd_tracker_diff(root, path, as_json):
    sdd, reg, rep, files = load(root)
    cfg = tracker_config(sdd)
    plan = tracker_plan(sdd, reg, files, cfg)
    with open(path, encoding="utf-8") as f:
        issues = json.load(f)
    by_num = {int(i["number"]): i for i in issues}
    by_marker = {}
    for i in issues:
        mid, _ = parse_marker(i.get("body"))
        if mid:
            by_marker[mid] = i
    acts, used = [], set()
    for e in plan:
        iss = by_num.get(e["issue"]) if e["issue"] else None
        if not iss:
            iss = by_marker.get(e["id"])
            if iss and not e["issue"]:
                acts.append(dict(action="LINK", id=e["id"], issue=iss["number"], detail="found by marker"))
        if not iss:
            if e["issue"]:
                acts.append(dict(action="MISSING", id=e["id"], issue=e["issue"], detail=f"#{e['issue']} is not in the issue list (deleted or transferred?)"))
            else:
                acts.append(dict(action="CREATE", id=e["id"], title=e["title"], labels=e["labels"], parent=e["parent"], parent_issue=e["parent_issue"], state=e["state"], order=KIND_ORDER[e["kind"]]))
            continue
        used.add(int(iss["number"]))
        gl = {(l["name"] if isinstance(l, dict) else l) for l in iss.get("labels", [])}
        gl_managed = {l for l in gl if l == "sdd" or l.startswith(MANAGED[1:])}
        want = set(e["labels"])
        why = []
        _, ghash = parse_marker(iss.get("body"))
        if ghash != e["hash"]:
            why.append("body")
        if iss.get("title") != e["title"]:
            why.append("title")
        add, rem = sorted(want - gl_managed), sorted(gl_managed - want)
        if add or rem:
            why.append("labels")
        gstate = str(iss.get("state", "")).lower()
        if e["state"] == "closed" and gstate == "open":
            why.append("close")
        elif e["state"] == "open" and gstate == "closed":
            acts.append(dict(action="DRIFT", id=e["id"], issue=iss["number"], detail=f"closed on GitHub, but the record is {reg[e['id']].raw_status}; decide: reopen the issue or update the record"))
        if why:
            acts.append(dict(action="UPDATE", id=e["id"], issue=iss["number"], what=why, labels_add=add, labels_remove=rem, state=e["state"], reason=e["reason"]))
        if "parent" in iss and e["parent_issue"]:
            cur = iss["parent"]
            curn = cur.get("number") if isinstance(cur, dict) else None
            if curn != e["parent_issue"]:
                acts.append(dict(action="PARENT", id=e["id"], issue=iss["number"], parent_issue=e["parent_issue"], detail=f"current parent: {('#' + str(curn)) if curn else 'none'}"))
    linked_nums = {e["issue"] for e in plan if e["issue"]}
    for i in issues:
        n = int(i["number"])
        mid, _ = parse_marker(i.get("body"))
        if mid and mid not in reg:
            acts.append(dict(action="ORPHAN", issue=n, detail=f"marker {mid} has no SDD record"))
        elif not mid and n not in linked_nums and str(i.get("state", "")).lower() == "open" \
                and "sdd:ignore" not in {(l["name"] if isinstance(l, dict) else l) for l in i.get("labels", [])}:
            acts.append(dict(action="IMPORT", issue=n, title=i.get("title"), detail="no SDD record: triage it (bug, change, add, review)"))
    acts.sort(key=lambda a: (a.get("order", 9), a["action"] != "CREATE"))
    if as_json:
        print(json.dumps(acts, ensure_ascii=False, indent=1)); return 0
    if not acts:
        print("In sync: no actions."); return 0
    for a in acts:
        if a["action"] == "CREATE":
            print(f"CREATE  {a['id']}  {a['title'][:60]}  labels={','.join(a['labels'])}  parent={('#' + str(a['parent_issue'])) if a['parent_issue'] else (a['parent'] or '-')}  state={a['state']}")
        elif a["action"] == "UPDATE":
            extra = ""
            if "labels" in a["what"]:
                extra = f" (+{','.join(a['labels_add']) or '-'} -{','.join(a['labels_remove']) or '-'})"
            print(f"UPDATE  {a['id']} #{a['issue']}: {', '.join(a['what'])}{extra}")
        elif a["action"] == "PARENT":
            print(f"PARENT  {a['id']} #{a['issue']}: set parent #{a['parent_issue']} ({a['detail']})")
        elif a["action"] in ("LINK", "MISSING", "DRIFT"):
            print(f"{a['action']:<7} {a['id']} #{a['issue']}: {a['detail']}")
        else:
            print(f"{a['action']:<7} #{a['issue']}: {a.get('title', '')} {a['detail']}")
    return 0


def update_readme_issue(sdd, it, cell):
    folder = {"EPIC": "epics", "FEAT": "features", "TASK": "tasks"}.get(it.kind)
    p = os.path.join(sdd, folder or "", "README.md")
    if not folder or not os.path.isfile(p):
        return False
    lines = read(p).split("\n")
    for i in range(len(lines) - 1):
        if not (lines[i].strip().startswith("|") and re.match(r"^\s*\|?\s*:?-{3,}", lines[i + 1])):
            continue
        header = split_row(lines[i])
        low = [clean_cell(h).lower() for h in header]
        if "status" not in low or low[0] not in ("id", "#"):
            continue
        j = i + 2
        rows = []
        while j < len(lines) and lines[j].strip().startswith("|"):
            rows.append(j); j += 1
        if "issue" not in low:
            header.append("Issue"); low.append("issue")
            for r in rows:
                lines[r] = "| " + " | ".join(split_row(lines[r]) + [""]) + " |"
        ci = low.index("issue")
        lines[i] = "| " + " | ".join(header) + " |"
        lines[i + 1] = "|" + "|".join(["---"] * len(header)) + "|"
        done = False
        for r in rows:
            cells = split_row(lines[r])
            while len(cells) < len(header):
                cells.append("")
            if it.id in clean_cell(cells[0]) or (len(cells) > 1 and it.id in clean_cell(cells[1])):
                cells[ci] = cell
                done = True
            lines[r] = "| " + " | ".join(cells) + " |"
        write(p, "\n".join(lines))
        return done
    return False


def cmd_set_issue(root, id_, num, clear):
    sdd, reg, rep, files = load(root)
    it = reg.get(id_)
    if not it or it.kind not in ("EPIC", "FEAT", "TASK"):
        print(f"{id_} is not an epic, feature, or task"); return 1
    cfg = tracker_config(sdd)
    if clear:
        value, cell = "None", ""
    else:
        if not num or not str(num).lstrip("#").isdigit():
            print("usage: set-issue ID N"); return 2
        n = int(str(num).lstrip("#"))
        url = f"https://github.com/{cfg['repo']}/issues/{n}" if cfg.get("repo") else None
        value = f"[#{n}]({url})" if url else f"#{n}"
        cell = value
        for o in reg.values():
            if o.id != id_ and o.issue == n and o.kind in ("EPIC", "FEAT", "TASK"):
                print(f"#{n} is already recorded for {o.id}"); return 1
    path = os.path.join(sdd, it.path)
    lines = read(path).split("\n")
    if not set_header(path, "Issue", value):
        lines = read(path).split("\n")
        h1 = next((k for k, l in enumerate(lines) if l.startswith("# ")), 0)
        last = h1
        for k in range(h1 + 1, min(len(lines), h1 + 25)):
            if re.match(r"^\s*-\s*\*\*[^*]+:\*\*", lines[k]):
                last = k
            elif lines[k].strip() == "" and last > h1:
                break
        lines.insert(last + 1, f"- **Issue:** {value}")
        write(path, "\n".join(lines))
    update_readme_issue(sdd, it, cell)
    print(f"{id_}: Issue = {value}")
    return 0

# ---------------------------------------------------------------- linkify
def target_for(reg, sdd, from_path, i):
    it = reg[i]
    tp = os.path.join(sdd, it.path)
    r = os.path.relpath(tp, os.path.dirname(from_path)).replace(os.sep, "/")
    if it.anchor:
        r = ("" if os.path.abspath(tp) == os.path.abspath(from_path) else r) + "#" + it.anchor
    return r


def ensure_anchors(sdd, reg):
    changed = []
    for relp in ("DATABASE.md", "design-system/README.md", "ARCHITECTURE.md"):
        p = os.path.join(sdd, relp)
        if not os.path.isfile(p):
            continue
        text = read(p)
        lines = text.split("\n")
        new = list(lines)
        for header, rows in find_log_tables(lines):
            low = [h.lower() for h in header]
            ci = low.index("id")
            for ln_no, cells in rows:
                if len(cells) <= ci:
                    continue
                m = ID_RE.search(clean_cell(cells[ci]))
                if not m or ANCHOR_TAG_RE.search(cells[ci]):
                    continue
                cells2 = list(cells)
                cells2[ci] = f'<a id="{m.group(0).lower()}"></a>{cells[ci]}'
                new[ln_no - 1] = "| " + " | ".join(cells2) + " |"
        if new != lines:
            write(p, "\n".join(new))
            changed.append(relp)
    return changed


FILE_MENTIONS = {"DATABASE.md": "DATABASE.md", "ARCHITECTURE.md": "ARCHITECTURE.md", "prds/": "prds/README.md", "tdrs/": "tdrs/README.md",
                 "tasks/": "tasks/README.md", "design-system/": "design-system/README.md", "features/": "features/README.md", "epics/": "epics/README.md"}


def linkify_text(text, path, sdd, reg, fm):
    """Turn bare IDs and known file mentions into relative links. Skips code, headings, existing links."""
    own = None
    for it in reg.values():
        if it.kind in ("PRD", "TDR", "TASK", "FEAT", "EPIC") and os.path.abspath(os.path.join(sdd, it.path)) == os.path.abspath(path):
            own = it.id
    count = 0

    def process(ln):
        nonlocal count
        pieces, pos = [], 0
        for tm in re.finditer(r"(`[^`]*`)|(\[[^\]]*\]\([^)]*\))|(<[^>]+>)", ln):
            pieces.append((ln[pos:tm.start()], False))
            tok = tm.group(0)
            if tm.group(1):  # inline code naming a known file or folder
                inner = tok[1:-1]
                if inner in fm and os.path.exists(os.path.join(sdd, fm[inner])) \
                        and os.path.abspath(os.path.join(sdd, fm[inner])) != os.path.abspath(path):
                    r = os.path.relpath(os.path.join(sdd, fm[inner]), os.path.dirname(path)).replace(os.sep, "/")
                    tok = f"[{tok}]({r})"
                    count += 1
            pieces.append((tok, True))
            pos = tm.end()
        pieces.append((ln[pos:], False))

        def sub(mm):
            nonlocal count
            i = mm.group(0)
            if i not in reg or i == own:
                return i
            count += 1
            return f"[{i}]({target_for(reg, sdd, path, i)})"

        return "".join(seg if prot else ID_RE.sub(sub, seg) for seg, prot in pieces)

    out, fence = [], None
    for ln in text.split("\n"):
        m = FENCE_RE.match(ln)
        if fence:
            out.append(ln)
            if m and m.group(2)[0] == fence[0] and len(m.group(2)) >= len(fence):
                fence = None
            continue
        if m:
            fence = m.group(2)
            out.append(ln)
            continue
        if re.match(r"^#{1,6}\s", ln):
            out.append(ln)
            continue
        dm = re.match(r"^(\s*\|\s*<a\s[^>]*>\s*</a>[^|]*\|)(.*)$", ln)
        if dm:  # decision-log row: leave the ID cell (it carries the anchor) untouched
            out.append(dm.group(1) + process(dm.group(2)))
        else:
            out.append(process(ln))
    return "\n".join(out), count


def cmd_linkify(root):
    sdd, reg, rep, files = load(root)
    if not os.path.isdir(sdd):
        print("No SDD/ folder."); return 0
    anchors = ensure_anchors(sdd, reg)
    sdd, reg, rep, files = load(root)
    total, touched = 0, []
    for p in md_files(sdd):
        text = read(p)
        # skip generated index block content for linkify of IDs (it only has file links)
        new, c = linkify_text(text, p, sdd, reg, FILE_MENTIONS)
        if new != text:
            write(p, new); touched.append(rel(sdd, p)); total += c
    print(f"linkify: {total} references linked in {len(touched)} files; anchors added in {len(anchors)} files")
    for t in touched:
        print("  " + t)
    return 0


# ---------------------------------------------------------------- impact / facts / index
def cmd_impact(root, target):
    sdd, reg, rep, files = load(root)
    if target not in reg:
        print(f"{target} not found"); return 1
    it = reg[target]
    print(f"{target} [{it.raw_status}] {it.path}  {it.summary}")
    users = defaultdict(list)
    for p, lines in files.items():
        r0 = rel(sdd, p)
        if r0 == it.path and it.kind in ("PRD", "TDR", "TASK", "FEAT", "EPIC"):
            continue
        for idx, (ln, in_code) in enumerate(mask_code(lines)):
            if not in_code and re.search(rf"\b{re.escape(target)}\b", ln):
                if r0 == it.path and ID_RE.search(clean_cell(ln.split('|')[1] if '|' in ln else '')) and target in ln.split('|')[1]:
                    continue
                users[r0].append(idx + 1)
    if not users:
        print("Not referenced anywhere."); return 0
    print("Referenced in:")
    for f in sorted(users):
        owner = next((i for i in reg.values() if i.path == f), None)
        tag = f" ({owner.id}, {owner.raw_status})" if owner else ""
        print(f"  {f}{tag}: lines {', '.join(map(str, users[f][:8]))}")
    return 0


def cmd_facts(root):
    sdd, reg, rep, files = load(root)
    want = {"PRD": ("Decision", "Acceptance criteria"), "TDR": ("Decision", "Verification"), "TASK": ("What", "Acceptance criteria")}
    num = re.compile(r"(?<![\w.-])\d+(?:[.,]\d+)?(?![\w-]*\d{4}-)")
    def strip_noise(s):
        s = ID_RE.sub("", s); s = re.sub(r"\d{4}-\d{2}-\d{2}", "", s); s = LINK_RE.sub(lambda m: m.group(1), s)
        return ANCHOR_TAG_RE.sub("", s)
    for it in reg.values():
        p = os.path.join(sdd, it.path)
        lines = files[fkey(p)]
        if it.kind in want:
            secs = sections(lines)
            for sec in want[it.kind]:
                if sec in secs:
                    a, b = secs[sec]
                    for k in range(a, b):
                        s = strip_noise(lines[k]).strip()
                        if re.search(r"\d", s) and not s.startswith("|---"):
                            print(f"{it.id} {sec[:3]}: {s[:220]}")
        else:
            if it.summary and re.search(r"\d", strip_noise(it.summary)):
                print(f"{it.id}: {strip_noise(it.summary)[:220]}")
    return 0


INDEX_START, INDEX_END = "<!-- sdd:index:start -->", "<!-- sdd:index:end -->"


def cmd_index(root):
    sdd, reg, rep, files = load(root)
    os.makedirs(sdd, exist_ok=True)
    lint_records(sdd, reg, rep, files)
    st = step_stats(reg, rep, files, sdd)
    rows = ["| # | Step | Output | Items | Approved | Not approved | Blocked | Gate |", "|---|---|---|---|---|---|---|---|"]
    for s in st:
        exists = os.path.exists(os.path.join(sdd, s["output"]))
        link = f"[`{s['output']}`]({s['output']})" if exists else f"`{s['output']}` (not created yet)"
        appr = s["approved"] if s["kind"] != "TASK" else f"{s['ready']} ready / {s['done']} done"
        rows.append(f"| {s['step']} | {s['name']} | {link} | {s['total']} | {appr} | {s['not_approved']} | {s['blocked']} | {s['gate']} |")
    rows.append("| 7 | Implementation | code at the project root | - | - | - | - | tracked per task in [`tasks/README.md`](tasks/README.md) |" if os.path.exists(os.path.join(sdd, "tasks/README.md")) else "| 7 | Implementation | code at the project root | - | - | - | - | after tasks exist |")
    ers = [i for i in reg.values() if i.kind == "EPIC" and i.status != "superseded"]
    if ers:
        rows += ["", "| Epic | Status | Features done/total |", "|---|---|---|"]
        for e in ers:
            fs = live([f for f in reg.values() if f.kind == "FEAT" and f.epic == e.id])
            rows.append(f"| {e.id} {e.summary} | {e.raw_status} | {sum(1 for f in fs if f.status == 'done')}/{len(fs)} |")
    fr = feature_rows(reg)
    if fr:
        rows += ["", "| Feature | Status | PRDs | Tasks done/total | Next |", "|---|---|---|---|---|"]
        for r in fr:
            rows.append(f"| {r['id']} {r['name']} | {r['status']} | {r['prds_ok']}/{r['prds']} | {r['done']}/{r['tasks']} | {r['next']} |")
    block = INDEX_START + "\n" + "\n".join(rows) + f"\n\nGenerated by `sdd_check.py index` on {datetime.date.today().isoformat()}. Do not edit between the markers.\n" + INDEX_END
    p = os.path.join(sdd, "README.md")
    if os.path.isfile(p):
        t = read(p)
        if INDEX_START in t and INDEX_END in t:
            a, b = t.index(INDEX_START), t.index(INDEX_END) + len(INDEX_END)
            t = t[:a] + block + t[b:]
        else:
            t = t.rstrip("\n") + "\n\n## Project map\n\n" + block + "\n"
    else:
        t = "# SDD: specs and plan\n\nAll specifications and the task plan for this project. Code lives at the project root.\n\n## Project map\n\n" + block + "\n"
    write(p, t)
    print("index updated: SDD/README.md")
    return 0


# ---------------------------------------------------------------- main
def print_report(rep, as_json):
    order = {"error": 0, "warn": 1}
    items = sorted(rep.items, key=lambda i: (order[i[0]], i[2], i[1]))
    if as_json:
        print(json.dumps([dict(severity=a, rule=b, location=c, message=d) for a, b, c, d in items], ensure_ascii=False, indent=1))
        return
    for sev, rule, loc, msg in items:
        print(f"{sev.upper():5} {rule:<26} {loc}: {msg}")
    print(f"-- {len(rep.errors())} errors, {len(rep.warns())} warnings")


def main():
    ap = argparse.ArgumentParser(description="Deterministic checks for an SDD/ project")
    ap.add_argument("command", choices=["status", "lint", "links", "sync", "check", "linkify", "index", "impact", "facts", "feature", "parallel", "claim", "release", "tracker", "tracker-diff", "set-issue", "labels"])
    ap.add_argument("arg", nargs="?")
    ap.add_argument("--root", default=".")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("arg2", nargs="?")
    ap.add_argument("--clear", action="store_true")
    ap.add_argument("--set", dest="set_to")
    ap.add_argument("--thread")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    root = os.path.abspath(a.root)
    if a.command == "labels":
        return cmd_labels()
    if a.command == "tracker":
        return cmd_tracker(root, a.json)
    if a.command == "tracker-diff":
        if not a.arg:
            print("usage: tracker-diff issues.json   (from: gh issue list --state all --limit 1000 --json number,title,state,labels,body,url,stateReason,parent)"); return 2
        return cmd_tracker_diff(root, a.arg, a.json)
    if a.command == "set-issue":
        if not a.arg:
            print("usage: set-issue ID N   |   set-issue ID --clear"); return 2
        return cmd_set_issue(root, a.arg.upper(), a.arg2, a.clear)
    if a.command == "feature":
        if not a.arg:
            print("usage: feature FEAT-NNN [--set Stage]"); return 2
        return cmd_feature(root, a.arg.upper(), a.set_to)
    if a.command == "parallel":
        return cmd_parallel(root)
    if a.command in ("claim", "release"):
        if not a.arg:
            print(f"usage: {a.command} TASK-NNN" + (" --thread NAME" if a.command == "claim" else "")); return 2
        return cmd_claim(root, a.arg.upper(), a.thread, a.force, release=(a.command == "release"))
    if a.command == "status":
        if a.arg and a.arg.upper().startswith("FEAT-"):
            return cmd_feature(root, a.arg.upper(), None)
        return cmd_status(root, a.json)
    if a.command == "linkify":
        return cmd_linkify(root)
    if a.command == "index":
        return cmd_index(root)
    if a.command == "impact":
        if not a.arg:
            print("usage: impact <ID>"); return 2
        return cmd_impact(root, a.arg.upper())
    if a.command == "facts":
        return cmd_facts(root)
    sdd, reg, rep, files = load(root)
    if not os.path.isdir(sdd):
        print("No SDD/ folder."); return 0
    if a.command in ("lint", "check"):
        lint_records(sdd, reg, rep, files)
    if a.command in ("links", "check"):
        check_links(sdd, files, rep)
    if a.command in ("sync", "check"):
        check_sync(sdd, reg, rep, files)
    print_report(rep, a.json)
    return 1 if rep.errors() else 0


if __name__ == "__main__":
    if hasattr(signal, "SIGPIPE"):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)  # quiet when piped into head
    sys.exit(main())
