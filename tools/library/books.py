"""Where each book stands in the source, and how it is divided."""
import re
from build import CC, WIKI
from cut import clean, num, once, ordinal, unshift, verses
def pages(P, pre): return [k for k in P if k.startswith(pre)]
def sub(k): return re.sub(r"^.*?\((.*)\).*$|^.*?[-–]\s*(.*)$", lambda m: m[1] or m[2], k.split("/")[-1])
def meta(id, title, sa, author, page=None, **k): return dict(id=id, title=title, sanskrit=sa, author=author, language="Sanskrit", licence=CC, source=WIKI + (page or sa).replace(" ", "_"), **k)
def by_page(P, pre, number, strip=True, **k):
    """One chapter to a page; where a chapter has several pages the fullest is taken."""
    ch = {}
    for p in pages(P, pre):
        n = number(p.split("/")[-1])
        if not n: continue
        x = P[p]; v = once(verses(clean(unshift(x) if "त्ऱ्" in x else x), strip, **k))
        if v and len(v) > len(ch.get(n, (0, []))[1]): ch[n] = (sub(p), v)
    return [dict(n=n, title=ch[n][0], verses=ch[n][1]) for n in sorted(ch)]
def by_heading(x, **k):
    parts = re.split(r"(?m)^={2,3}\s*([^=]+?)\s*={2,3}\s*$", x); ch = []
    for i in range(1, len(parts), 2):
        v = verses(parts[i + 1], True, **k)
        if v: ch.append(dict(n=len(ch) + 1, title=parts[i], verses=v))
    return ch
def bphs(P): return meta("bphs", "Brihat Parashara Hora Shastra", "बृहत्पाराशरहोराशास्त्रम्", "Parashara"), by_page(P, "बृहत्पाराशरहोराशास्त्रम्/", num)
def bj(P): return meta("bj", "Brihat Jataka", "बृहज्जातकम्", "Varahamihira"), by_page(P, "बृहज्जातकम्/", ordinal)
def phala(P): return meta("phala", "Phaladeepika", "फलदीपिका", "Mantreswara"), by_page(P, "फलदीपिका/", ordinal)
def dvallabha(P): return meta("dvallabha", "Daivajna Vallabha", "दैवज्ञवल्लभा", "Varahamihira"), by_page(P, "दैवज्ञवल्लभा/", ordinal)
def jparijata(P):
    names = "राशिशिलाध्यायः ग्रहनामस्वरूपगुणभेदाध्शाशः वियोनिजन्माद्यध्यायः अरिष्टाध्यायः आयुर्दायाध्यायः जातकभङ्गाध्यायः राजयोगाध्यायः द्व्यादिग्रहयोगाध्यायः मान्द्यब्दादिफलाध्यायः अष्टकवर्गाध्यायः प्रथमद्वितीयभावफलाध्यायः तृतीयचतुर्थभावफलाध्यायः पञ्चमषष्ठभावफलाध्यायः सप्तमाष्टमनवमभावफलध्यायः दशमैकादशद्वादशभावफलाध्यायः स्त्रीजातकाध्यायः कालचक्रदशाध्यायः दशापहलाध्यायः".split()
    return meta("jparijata", "Jataka Parijata", "जातकपारिजातः", "Vaidyanatha"), [dict(n=i + 1, title=k, verses=verses(clean(P["जातकपारिजातः/" + k]).replace("ङ्च", "ञ्च").replace("ङ्ज", "ञ्ज"), True, keep=True)) for i, k in enumerate(names)]
def other_readings(x):
    """Saravali's page gives other readings and cross-references in round brackets inside the verse; they are notes, not text."""
    return re.sub(r"(?<=\S)\([^()\n]{1,90}\)|(?m:^)\([^()\n]{1,200}\)(?=\S)| \([^()\n]{1,60}\)(?=[\u0900-\u097f ])", "", x)
def saravali(P): return meta("saravali", "Saravali", "सारावली", "Kalyana Varma"), by_heading(other_readings(clean(P["सारावली"])))
def lj(P): return meta("lj", "Laghu Jataka", "लघुजातकम्", "Varahamihira"), by_heading(clean(P["लघुजातकम्"]))
def laghup(P): return meta("laghup", "Laghu Parashari", "लघुपाराशरी", "after Parashara"), by_page(P, "लघुपाराशरी/", num) or by_heading(clean(P["लघुपाराशरी"]))
BOOKS = dict(bphs=bphs, bj=bj, phala=phala, dvallabha=dvallabha, jparijata=jparijata, saravali=saravali, lj=lj, laghup=laghup)
