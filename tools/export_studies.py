#!/usr/bin/env python3
"""Export the Sola Scriptura studies as Wise Man lesson content.

    python3 tools/export_studies.py <out folder> [<sola.scriptura folder>] [--html]

The default source is ../sola.scriptura (next to this project). Writes:
    <out>/studies.json            the list of studies and their documents
    <out>/studies/<n>/<i>.md      each document's cleaned Markdown
    <out>/studies/<n>/<i>.quiz.json  quizzes, tests and the final exam found in the
                                  document, each question paired with its answer
                                  key (Zero to Hero packs), for scored quizzes
    <out>/studies/<n>/<i>.html    with --html: the same document as HTML (the Mac
                                  app shows these; rendered with Python-Markdown
                                  like the public sites)

The rules for what may be shown (no prompt.md files, pasted prompts, tool
logs, third-party sermon transcripts or skill files; local file paths cut to
file names) are read from sola.scriptura/tools/build.py, the same rules used
for the public sola.scriptura.N sites, so there is one list to keep. Scripture
and study text are otherwise copied exactly as written. Nothing in
sola.scriptura is changed.
"""
import datetime
import glob
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
HTML = "--html" in sys.argv
OUT = os.path.abspath(ARGS[0]) if ARGS else os.path.join(HERE, "..", "content")
SRC = os.path.abspath(ARGS[1]) if len(ARGS) > 1 else os.path.normpath(os.path.join(HERE, "..", "..", "sola.scriptura"))
BUILD = os.path.join(SRC, "tools", "build.py")

if not os.path.isfile(BUILD):
    sys.exit(f"export_studies: {BUILD} not found")

# Load only the rules and helpers from build.py (everything before it starts building pages).
code = open(BUILD, encoding="utf-8").read()
cut = code.index("MD = markdown.Markdown(")
rules = {"__name__": "sola_rules", "__file__": BUILD}
saved_argv = sys.argv
sys.argv = ["build.py", SRC, OUT]
exec(compile(code[:cut], BUILD, "exec"), rules)
sys.argv = saved_argv
EXCLUDE, clean, doc_title, pretty_name, natkey = (
    rules["EXCLUDE"], rules["clean"], rules["doc_title"], rules["pretty_name"], rules["natkey"])

if HTML:
    import markdown
    MD = markdown.Markdown(extensions=["extra", "sane_lists", "toc"])

HEAD = re.compile(r"^(#{1,4})\s+(.*?)\s*#*\s*$")
ASSESS = re.compile(r"^(quiz \d+|test \d+|final exam)\b", re.I)
KEY = re.compile(r"^key(?:\s+to|\s*:)\s+(?:the\s+)?(quiz \d+|test \d+|final exam)\b", re.I)
QNUM = re.compile(r"^\s{0,3}(?:\*\*)?(\d+)\.(?:\*\*)?\s+(.+?)\s*$")
OPTION = re.compile(r"^\s*([A-Da-d][.)]|\([a-dA-D]\))\s+\S")
ROW = re.compile(r"^\|\s*(\d+)\s*\|(.*)\|\s*$")


def plain(t):
    return re.sub(r"[*_`]+", "", t).strip()


LEVEL = re.compile(r"^#{1,3}\s+Level\s+([0-6])\.\s+(.+?)\s*$")


def parse_levels(body):
    """The pack's Level 0 to 6 sections: number, name and the web anchor of the heading."""
    out = {}
    for l in body.split("\n"):
        m = LEVEL.match(l)
        if m and int(m.group(1)) not in out:
            head = plain(l.lstrip("#").strip())
            out[int(m.group(1))] = {"n": int(m.group(1)), "name": plain(m.group(2)),
                                    "slug": re.sub(r"[^a-z0-9]+", "-", head.lower()).strip("-")}
    return [out[k] for k in sorted(out)] if len(out) >= 4 else []


def parse_quizzes(body):
    """Quizzes, tests and the final exam, with answers from the matching answer key.
    Text is kept exactly as written (Markdown inline marks included)."""
    lines = body.split("\n")
    blocks = []  # (kind, name, title, level, start, end)
    heads = [(k, len(m.group(1)), m.group(2)) for k, l in enumerate(lines) for m in [HEAD.match(l)] if m]
    for j, (k, lvl, text) in enumerate(heads):
        t = plain(text)
        km, am = KEY.match(t), ASSESS.match(t)
        if not (km or am):
            continue
        end = next((k2 for k2, l2, _ in heads[j + 1:] if l2 <= lvl), len(lines))
        if km:
            blocks.append(("key", km.group(1).lower(), t, lvl, k + 1, end))
        else:
            blocks.append(("q", am.group(1).lower(), t, lvl, k + 1, end))
    keys = {}
    for kind, name, _, _, a, b in blocks:
        if kind != "key" or name in keys:
            continue
        ans = {}
        for l in lines[a:b]:
            m = ROW.match(l.strip())
            if m:
                cells = [c.strip() for c in m.group(2).split("|") if c.strip()]
                ans.setdefault(int(m.group(1)), " — ".join(cells).replace("<br>", " "))
                continue
            m = QNUM.match(l)
            if m:
                ans.setdefault(int(m.group(1)), m.group(2).strip())
        keys[name] = ans
    out, seen = [], set()
    for kind, name, title, _, a, b in blocks:
        if kind != "q" or name in seen:
            continue
        items, cur, nums = [], None, set()
        for l in lines[a:b]:
            r = ROW.match(l.strip())
            m = QNUM.match(l)
            if r or m:
                n_ = int((r or m).group(1))
                if n_ in nums:  # a second list numbered from 1 (essays, teach-back): not scored
                    cur = None
                    continue
                nums.add(n_)
                if r:
                    cells = [c.strip() for c in r.group(2).split("|") if c.strip()]
                    q = " ".join(cells).replace("<br>", "\n")
                    # answer choices set apart by runs of spaces go on their own lines
                    q = re.sub(r"[ \t]{3,}(?=[A-Da-d][.)]\s)", "\n", q)
                else:
                    q = m.group(2).strip()
                cur = {"n": n_, "q": q}
                items.append(cur)
            elif cur and OPTION.match(l):
                cur["q"] += "\n" + l.strip()
            elif HEAD.match(l):
                cur = None
        if not items:
            continue
        seen.add(name)
        key = keys.get(name, {})
        for it in items:
            it["a"] = key.get(it["n"], "")
        out.append({"id": name.replace(" ", "-"), "title": title, "items": items,
                    "keyed": sum(1 for it in items if it["a"])})
    return out


studies_dir = os.path.join(OUT, "studies")
shutil.rmtree(studies_dir, ignore_errors=True)
os.makedirs(studies_dir, exist_ok=True)

studies, skipped = [], []
folders = sorted([d for d in os.listdir(SRC) if d.isdigit() and os.path.isdir(os.path.join(SRC, d))], key=int)
for f in folders:
    n = int(f)
    paths = []
    for p in glob.glob(os.path.join(SRC, f, "**", "*.md"), recursive=True):
        rel = os.path.relpath(p, SRC)
        if os.path.basename(p).lower() == "prompt.md" or rel in EXCLUDE or os.path.getsize(p) == 0:
            continue
        paths.append(rel)
    paths.sort(key=lambda r: (r.count("/"), natkey(r)))
    docs = []
    for rel in paths:
        raw = open(os.path.join(SRC, rel), encoding="utf-8", errors="replace").read()
        body = clean(rel, raw)
        if len(body) < 20:
            continue
        i = len(docs) + 1
        d = os.path.join(studies_dir, str(n))
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, f"{i}.md"), "w", encoding="utf-8").write(body + "\n")
        if HTML:
            MD.reset()
            open(os.path.join(d, f"{i}.html"), "w", encoding="utf-8").write(MD.convert(body))
        inner = os.path.relpath(rel, f)
        quizzes = parse_quizzes(body)
        if quizzes:
            json.dump(quizzes, open(os.path.join(d, f"{i}.quiz.json"), "w", encoding="utf-8"), ensure_ascii=False)
        docs.append({
            "i": i,
            "file": inner,
            "group": os.path.dirname(inner),
            "title": doc_title(body, pretty_name(rel)),
            "words": len(re.findall(r"\S+", body)),
            "levels": parse_levels(body) if quizzes else [],
            "quizzes": [{"id": q["id"], "title": q["title"], "count": len(q["items"]), "keyed": q["keyed"]} for q in quizzes],
        })
    if not docs:
        skipped.append(n)
        continue
    studies.append({"n": n, "title": docs[0]["title"], "docs": docs})

json.dump({
    "source": "Projects/sola.scriptura",
    "exported": datetime.date.today().isoformat(),
    "studies": studies,
    "skipped_no_content": skipped,
}, open(os.path.join(OUT, "studies.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"export_studies: {len(studies)} studies, {sum(len(s['docs']) for s in studies)} documents -> {OUT} (skipped {skipped})")
