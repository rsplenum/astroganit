"""Builds library/*.json: the old Sanskrit books cut into numbered verses.
Usage: python3 build.py <pages.jsonl> [book ...]   Each line of the input is [page title, wikitext] of Sanskrit Wikisource.
Corrections live beside this file, so that a rebuild keeps them: fix/<book>.json (see README.md here), titles.json (chapter titles)."""
import json, pathlib, re, sys
from cut import clean, name, num, ordinal, unshift, untitle, verses
from metre import metre
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parents[1] / "library"
CC = "Sanskrit Wikisource, CC BY-SA 4.0"; WIKI = "https://sa.wikisource.org/wiki/"
TITLES = json.loads((HERE / "titles.json").read_text()) if (HERE / "titles.json").exists() else {}
def key(n): return [int(x) for x in re.findall(r"\d+", n)] + [n]
def fix(b, chapters):
    f = HERE / "fix" / f"{b['id']}.json"; fx = json.loads(f.read_text()) if f.exists() else {}
    ch = {c["n"]: c for c in chapters if c["verses"]}
    for c in ch.values():
        seen = {}
        for v in c["verses"]: name(v, seen)
    # 1. what is not a verse, 2. numbers, then lines run together, 3. readings, 4. verses the source lost, 5. whole chapters.
    for d in fx.get("drop", []):
        c, n = d.split(".", 1); lo, _, hi = n.partition("-"); vs = ch[int(c)]["verses"]
        gone = [v for v in vs if (v["n"] == lo if not hi else int(lo) <= key(v["n"])[0] <= int(hi))]
        if not gone: raise SystemExit(f"{b['id']}: nothing to drop at {d}")
        ch[int(c)]["verses"] = [v for v in vs if v not in gone]
    for a, z in fx.get("rename", {}).items(): next(v for v in ch[int(a.split(".")[0])]["verses"] if v["n"] == a.split(".", 1)[1] and "was" not in v).update(n=z, was=a)
    for a, parts in fx.get("split", {}).items():
        c, n = a.split(".", 1); vs = ch[int(c)]["verses"]; i = next(i for i, v in enumerate(vs) if v["n"] == n); ls = vs[i]["sa"].split("\n"); new = []
        for m, k in parts: new.append({"n": m, "sa": "\n".join(ls[:k]).rstrip(" ।")}); ls = ls[k:]
        if ls: raise SystemExit(f"{b['id']}: {a} has lines left over")
        vs[i:i + 1] = new
    for a, t in fx.get("text", {}).items():
        v = next(v for v in ch[int(a.split(".")[0])]["verses"] if v["n"] == a.split(".", 1)[1]); v.update({"sa": t} if isinstance(t, str) else t)
    for a, t in fx.get("put", {}).items():
        c, n = a.split(".", 1); vs = ch[int(c)]["verses"]
        if any(v["n"] == n for v in vs): raise SystemExit(f"{b['id']}: {a} is already there")
        vs.append({"n": n, **({"sa": t} if isinstance(t, str) else t)})
        if all(re.fullmatch(r"\d+[a-z]?", v["n"]) for v in vs): vs.sort(key=lambda v: key(v["n"]))
    for c in fx.get("chapters", []): ch[c["n"]] = c
    # 6. slips of the typist, put right verse by verse against printed books; 7. a verse that fits no metre still holds a slip.
    f = HERE / "fix" / f"{b['id']}.slips.json"; slips = json.loads(f.read_text()) if f.exists() else {}
    for c in ch.values():
        for v in c["verses"]:
            untitle(v); t = slips.pop(f"{c['n']}.{v['n']}", None)
            v["sa"] = marks(t or v["sa"])
            if b.get("verse", True) and not v.get("prose") and not metre(v["sa"]): v["unsure"] = True
    if slips: raise SystemExit(f"{b['id']}: slips for verses that are not there: {list(slips)[:9]}")
    for c in ch.values():
        for v in c["verses"]: v.pop("was", None)
    return [ch[n] for n in sorted(ch)]
def marks(s):
    """Modern marks the typists added: commas, hyphens inside words, dots under letters, stray full stops."""
    s = s.replace("\u093c", "").replace("\u00ad", "").replace("द्ऱ६इ", "दृ").replace("०स्", "ः स्")
    s = re.sub(r",(?=अ)अ", "ऽ", s); s = re.sub(r"\s*[-–—]+\s*(?=\n)", "-", s); s = re.sub(r"[,;.!'’]|(?<=\S)[-–—](?=\S)(?!\n)", "", s)
    s = re.sub(r"\s+(?=[\u0901-\u0903\u093e-\u094d])", "", s).replace("ँय", "ंय").replace("ँव", "ंव").replace("[", "").replace("]", "")
    return re.sub(r"[^\S\n]+", " ", s).replace(" \n", "\n").strip()
def gaps(b):
    """Every place where the count does not simply go up by one."""
    out = []
    for c in b["chapters"]:
        prev = 0
        for v in c["verses"]:
            a, *_, z = [int(x) for x in re.findall(r"\d+", v["n"])] * 2
            if a != prev + 1 or not v["n"].isdigit(): out.append(f"{c['n']}.{prev}>{v['n']}")
            prev = [int(x) for x in re.findall(r"\d+", v["n"])][-1]
    return out
def write(b, chapters):
    chapters = fix(b, chapters); T = TITLES.get(b["id"], {})
    for c in chapters:
        sa, en = T.get(str(c["n"]), [c.get("title"), c.get("en")]); vs = c.pop("verses")
        c["title"] = (sa or c.get("title") or "").strip(" ।॥") or None; c["en"] = en; c["verses"] = vs
    b.pop("verse", None); b["chapters"] = chapters
    (OUT / f"{b['id']}.json").write_text(json.dumps(b, ensure_ascii=False, indent=0) + "\n")
    g = gaps(b); print(b["id"], len(chapters), "chapters", sum(len(c["verses"]) for c in chapters), "verses;", sum("unsure" in v for c in chapters for v in c["verses"]), "unsure; breaks:", len(g), g[:40])
def main():
    P = dict(json.loads(l) for l in open(sys.argv[1]) if l.strip()); want = sys.argv[2:]
    import books
    for id, make in books.BOOKS.items():
        if not want or id in want: write(*make(P))
if __name__ == "__main__": main()
