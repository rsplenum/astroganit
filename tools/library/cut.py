"""Turns wikitext or plain text of an old Sanskrit book into numbered verses."""
import html, re
from metre import metre, syllables
DEV = str.maketrans("०१२३४५६७८९", "0123456789")
ORD = "प्रथम द्वितीय तृतीय चतुर्थ पञ्चम षष्ठ सप्तम अष्टम नवम दशम एकादश द्वादश त्रयोदश चतुर्दश पञ्चदश षोडश सप्तदश अष्टादश एकोनविंश विंश एकविंश द्वाविंश त्रयोविंश चतुर्विंश पञ्चविंश षड्विंश सप्तविंश अष्टाविंश".split()
# Chapters 61 to 70 of Parashara were typed in one letter scheme and converted by another: every letter of the two t-rows is one step off.
SHIFT = str.maketrans("तथदधटठढड", "टतडदठथधढ")
def unshift(t): return re.sub(r"त्ऱ्", "\ue000", t).translate(SHIFT).replace("\ue000", "ृ").replace("प्ॐश्च", "पौंश्च")
def clean(t):
    t = html.unescape(html.unescape(t))
    t = re.sub(r"(?s)<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->|<noinclude>.*?</noinclude>|<math>.*?</math>", "", t)
    for _ in range(3): t = re.sub(r"(?s)\{\{(?:center|c|bold|gap|larger|smaller|rh|block center|x-larger|xx-larger|right|left)\s*\|([^{}]*)\}\}", r"\1", t, flags=re.I)
    t = re.sub(r"(?s)\{\{.*?\}\}", "", t); t = re.sub(r"(?s)\{\|.*?\|\}", "", t)
    t = re.sub(r"</?[a-zA-Z][^>]*>", "\n", t); t = re.sub(r"\[https?://\S+\s+([^\]]*)\]", r"\1", t); t = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", t)
    for a in ("'''", "''", "\u200c", "\u200d", "\u200b", "\ufeff", '"', "?", "ऽऽऽ "): t = t.replace(a, "")
    return letters(re.sub(r"(?<=[\u0900-\u097f]):", "ः", t.replace("&nbsp;", " ").replace("\xa0", " ")))
def letters(t):
    """Conversion slips that are never right in Sanskrit, whatever the word."""
    t = t.replace("ृई", "ृ").replace("र्इ", "ई").replace("र्र्", "र्").replace("ॆ", "े").replace("ॊ", "ो").replace("लण्कार", "लङ्कार")
    t = re.sub(r"([क-ह])्र्([क-मलश-ह])", r"\1्र\2", t)
    return re.sub(r"([ािीुूृेैोौ])\1", r"\1", re.sub(r"(?<=[\u0900-\u0965])/(?=[\u0900-\u0965])", "", t))
# The end of a verse: two strokes, its number, two strokes. Editions write the strokes as ॥ or ।। and the number in either digits; one side may have lost a stroke.
N = r"((?:[०-९\d]+(?:\s*[.\-–]+\s*[०-९\d]+)?[ \u0900-\u0903क]{0,2}(?![०-९\d]*\s*/))?(?:\s*[०-९\d]\s*/\s*[०-९\d])?)"
D = r"(?:॥|।\s?।|\|\s?\|)"
END = re.compile(rf"(?:।\s*)?{D}[।॥]?\s*\(?\s*{N}[\s.]*\)?\s*(?:{D}|।|\||$)|(?:।|\|)\s*{N}\s*{D}", re.M)
SKIP = re.compile(r"^(?:॥|।)?\s*(?:अथ|इति|एवं|श्रीमत्).{0,200}(?:ध्यायः?|समाप्त|प्रकरणम्|प्रकरणं|सम्पूर्ण|ध्यायं?|प्रथमः|द्वितीयः|तृतीयः|चतुर्थः|पञ्चमः|षष्ठः)")
def verses(t, chapter=None, keep=False):
    """keep: lines that open with अथ and stand alone above a whole verse are the editor's headings; they go to "head"."""
    out, last = [], 0
    for m in END.finditer(t):
        k = (m[1] or m[2] or "").translate(DEV)
        if not k.strip(): continue
        # A half verse that the editions count as "44 and a half" becomes the next letter of 44.
        half = re.search(r"\d\s*/\s*\d\s*$", k); k = k[:half.start()] if half else k
        raw, num = t[last:m.start()], re.sub(r"[^\d.\-]", "", re.sub(r"[.\-–]+", ".", k)).strip("."); last = m.end()
        if half and not num and out: num = re.match(r"[\d.]+", out[-1]["n"])[0]
        if chapter and "." in num: num = num.split(".")[-1]
        lines = [re.sub(r"\s+", " ", l).strip(" *:;#-_") for l in raw.replace("।।", "।").replace("||", "।").replace("|", "।").split("\n")]
        lines = [l for l in lines if l and not re.match(r"^[=(\[].*[=)\]]$", l) and re.search(r"[\u0900-\u097f]{2}|ॐ", l)]
        while lines and SKIP.search(lines[0]) and (len(lines) != 2 or len(lines[0]) < 40): lines.pop(0)
        head = None
        while keep and len(lines) > 2 and re.match(r"^(?:अथ|[०-९\d]).*", lines[0]) and len(lines[0]) < 70 and (len(lines) % 2 or "।" not in lines[0][:-2]):
            head = lines.pop(0).strip(" ।॥")
        # A heading without a stroke sits alone above its verse.
        while len(lines) > 2 and "।" not in lines[0] and heading(lines): head = lines.pop(0)
        one = " ".join(lines)
        if len(one) < 130 and re.search(r"(?:ध्याय|ध्यया|द्याय|प्रकरणम्|प्रकरणं)\S{0,4}(?: \S{1,12})?[ ।]*$", one) and ("।" not in one[:-3] or one.startswith("इति")): continue
        if lines == ["ॐ"] or not lines: continue
        v = {"n": num, "sa": "\n".join(tidy(l) for l in lines).rstrip(" ।॥")}
        if head and keep: v["head"] = tidy(head)
        out.append(v)
    return out
TITLE = re.compile(r"^(?:इति|अथ|तत्र|आश्रय).*(?:विचारः?|फलम्?|फलानि|वर्गः|निरू?ु?पणम्?|विचाराः|वर्गाः?|वर्गश्चा|ग्रहाः|योगाः?|योगौ)\s*।?$")
def untitle(v):
    """Headings the editor set above a verse, several lines at times."""
    ls = v["sa"].split("\n"); head = []
    while len(ls) > 2 and len(ls[0]) < 50 and (TITLE.search(ls[0]) or head and len(syllables(ls[0])) < 14 and len(syllables(ls[0])) < 0.75 * len(syllables(ls[1]))): head.append(ls.pop(0).strip(" ।"))
    if head: v["sa"] = "\n".join(ls); v["head"] = head[-1]
def heading(lines):
    """Is the first line a heading? It is, when it is much shorter than the line after it, or when only the rest scans."""
    a, b = len(syllables(lines[0])), len(syllables(lines[1]))
    if re.search(r"ध्यायः?$", lines[0]) and a < 14: return True
    if abs(a - b) <= 2: return False
    if a <= 14 and a < 0.75 * b: return True
    return not metre("".join(lines)) and bool(metre("".join(lines[1:])))
def tidy(l):
    l = re.sub(r"\s*([।॥])", r" \1", re.sub(r"[\"“”*^_=~`\\]", "", l)); l = re.sub(r"[।॥]\s*[।॥]", "।", l)
    return re.sub(r"\s+", " ", l).strip(" ॥,;:")
INI = dict(zip("अआइईउऊऋएऐओऔ", ["", "ा", "ि", "ी", "ु", "ू", "ृ", "े", "ै", "ो", "ौ"]))
def join(t):
    """Words the typists kept apart where Sanskrit writes them together: a closed consonant, or the nasal dot, before a vowel."""
    t = t.replace("+अ", "ऽ").replace("+", "").replace("*", "")
    t = re.sub(r"([ोे]) ऽ", r"\1ऽ", t); t = re.sub(r"ोअ", "ोऽ", t)
    t = re.sub(r"ं[ \t]+([अआइईउऊऋएऐओऔ])", lambda m: "म" + INI[m[1]], t)
    return re.sub(r"्[ \t]*([अआइईउऊऋएऐओऔ])", lambda m: INI[m[1]], re.sub(r"([क-ह]्)[ \t]+(?=[क-ह])", r"\1", t))
def once(vs):
    """A page that holds the same text twice gives each verse once."""
    seen, out = set(), []
    for v in vs:
        k = (v["n"], re.sub(r"[^\u0900-\u0963]", "", v["sa"]))
        if k not in seen: seen.add(k); out.append(v)
    return out
def num(s):
    m = re.search(r"([०-९\d]+)", s)
    return int(m[1].translate(DEV)) if m else None
def ordinal(s):
    """The number a chapter's own name carries, never a number word inside its subject."""
    s = re.split(r"[(\-–]", s)[0].replace("ंच", "ञ्च").replace("षष्ट", "षष्ठ")
    best = [(len(o), i + 1) for i, o in enumerate(ORD) if re.search(rf"(?:^|[\s/]){o}", s)]
    return max(best)[1] if best else num(s)
def name(v, seen):
    """Ids within a chapter: a number met again gets b, c, ..."""
    k = v["n"] or "0"; seen[k] = seen.get(k, 0) + 1
    v["n"] = k if seen[k] == 1 else f"{k}{chr(96 + seen[k])}"
