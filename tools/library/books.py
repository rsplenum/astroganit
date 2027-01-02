"""Where each book stands in the source, and how it is divided."""
import re
from build import CC, WIKI
from cut import DEV, clean, join, num, once, ordinal, unshift, verses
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
DIG = str.maketrans("0123456789", "०१२३४५६७८९")
def second(x):
    """Varaha Mihira's Samhita and the Surya Siddhanta come with the other edition's readings in square brackets, [k. ...] or (B ...)."""
    return re.sub(r"\[[^\]\n]{0,80}\]|\(छेच्केद्\)|\(B[^()\n]*\)|\(क्[^()\n]*\)", "", x)
def numbered(P, pre, last, title=None, mend=lambda n, x: x, **k):
    """Pages अध्यायः १ ... whose verses carry chapter.verse; the chapter's name stands in its first line."""
    ch = []
    for n in range(1, last + 1):
        p = f"{pre}/अध्यायः {str(n).translate(DIG)}"
        if p not in P: continue
        x = mend(n, clean(P[p])); m = re.search(r"(?m)^\s*[०-९]+\s+(\S+(?: \S+)?)\s*(?:।।)?\s*$", x); t = (m[1] if m else None)
        x = re.sub(r"(?m)^(?=.*\S)(?:\s*)[०-९]+\s+\S+(?: \S+)?\s*(?:।।)?\s*$", "", x, count=1) if m else x
        x = re.sub(r"(?m)(?<![।\s])[ \t]*\t([०-९]+\.[०-९]+[ \t]*।।)", r" ।।\t\1", x)
        vs = verses(join(second(x)), True, **k)
        for v in vs: v["n"] = re.sub(r"^0+(?=\d)", "", v["n"])
        ch.append(dict(n=n, title=t, verses=vs))
    return ch
KERN = {"note": "in H. Kern's print only"}
def samhita(P):
    """Four places where H. Kern's print has more; his verses take the letter of the verse they follow. The prose of chapter 2 has its own count: 1p, 2p, ..."""
    extra = {}
    def mend(n, x):
        if n == 85: x = x.replace("८५.५१च्द्", "८५.५१")
        if n == 52: x = re.sub(r"(?s)५२\.६० ।।(?=\s*\[)\s*\[.*?\](?: ।\s*क्\.[^\n]*)?", "", x, count=1)
        if n == 38:
            i = x.index("३८ रजोलक्षणं"); j = x.index("३८ निर्घातलक्षणाध्यायः"); extra[38] = x[x.index("\n", i):j].replace("]", ""); x = x[:i] + x[j:]
        if n == 32:
            i = x.index("३२.२३ ।।") + len("३२.२३ ।।"); j = x.index("]", x.index("फलं निगाद्यम्")); j = x.index("३२.२६ ।।", j) + len("३२.२६ ।।"); extra[32] = x[i:j].replace("]", ""); x = x[:i] + "\n" + x[j:]
        x = re.sub(r"(?<=\S)\([०-९]+\)", "", x).replace("८५.१२अब्", "").replace("[क्ऽस्त्र्. वारिणो]", "")
        if n == 26: x = x.replace("]\t", "\t").replace("।।]", "।।").replace(" ।]", " ।")
        x = x.replace("९५.ॠ", "९५.९००").replace("[क्.ओमित्स्फ़्रों", "").replace("[क्.ओमित्स्फ्रों", "")
        # other verses of Kern's stand in square brackets: 800 marks them until they get their letter
        m = str(n).translate(DIG)
        x = re.sub(r"\[क्\.[^\n\]]*?(?:इन्सेर्तेद्)[^\n]*\n((?:[^\n\]]*\n)+?[^\n\]]*?)(?:।।)?\s*\]\s*क्\.[^\n]*", lambda k: re.sub(r"क्\.[^\n।]*।।", "", k[1]) + f" ।।\t{m}.८०० ।।", x)
        x = re.sub(r"[ \t]*\[क्\.[^\n\]]*\n\s*([^\n\]]*?)(?:।।|।)?\s*\]\s*क्\.[^\n]*", lambda k: f"\n{k[1]} ।।\t{m}.८०० ।।", x)
        if n == 2: x = re.sub(r"<[^>\n]*>|(?m:^)[^\n]*(?:विष्णुगुप्तेन|महर्षिणा)[^\n]*$", "", x)
        return x
    ch = numbered(P, "बृहत्संहिता", 107, mend=mend)
    for c in ch:
        last = "0"; k = 0
        for v in c["verses"]:
            if v["n"] == "800": v.update(n=f"{last}b", **KERN)
            elif v["n"].startswith("900"): v.update(n=f"{last}.{int(v['n'][3:])}", note="how names are found from a chart; not in every print")
            else: last = v["n"]
        if c["n"] == 2:
            vs, p = [], 0
            for v in verses(join(second(re.sub(r"\t२\.१७\.१ ।।\s*", " ", mend(2, clean(P["बृहत्संहिता/अध्यायः २"]))).replace("२.१७.२", "२.१७"))), True)[0:]:
                if "\n" not in v["sa"].replace("सांवत्सरसूत्राध्यायः\n", ""): p += 1; v["n"] = f"{p}p"; v["prose"] = True; v["sa"] = v["sa"].split("\n")[-1]
                n = v["n"].lstrip("0"); vs.append({**v, "n": n} if n != "800" else {**v, "n": next(w["n"] for w in reversed(vs) if w["n"].isdigit()) + "b", **KERN})
            c["verses"] = vs
        if c["n"] in extra:
            at, new = {32: "23", 38: "5"}[c["n"]], verses(join(second(extra[c["n"]])), True)
            i = next(i for i, v in enumerate(c["verses"]) if v["n"] == at) + 1
            c["verses"][i:i] = [dict(n=f"{at}{chr(98 + j)}", sa=v["sa"], **KERN) for j, v in enumerate(new)]
    return meta("samhita", "Brihat Samhita", "बृहत्संहिता", "Varahamihira"), ch
def ssiddhanta(P):
    """Other readings and the same numbers written in figures stand in round brackets: notes, not text."""
    return meta("ssiddhanta", "Surya Siddhanta", "सूर्यसिद्धान्तः", "not named"), numbered(P, "सूर्यसिद्धान्तः", 14, mend=lambda n, x: re.sub(r"\([^()\n]*\)|छेच्केद्", "", x))
def tail(x):
    """The verse's number ends its last line, with no stroke."""
    return re.sub(r"(?m)[ ।]*([०-९\d]+)[ ।॥]*$", r" ॥\1॥", x)
def counted(x):
    """A bare number at the end of a line closes a verse only when it is the next one; any other is a figure the editor set beside its word. One number left out: two verses."""
    out, buf, want = [], [], 1
    def put(n, ls):
        k = len(ls); ls = [l.strip(" ।") for l in ls]
        out.append(dict(n=str(n), sa="\n".join(l + (" ।" if i == k // 2 - 1 and k in (2, 4) or k == 6 and i in (1, 3) else "") for i, l in enumerate(ls))))
    for l in x.split("\n"):
        l = l.strip(" :\t"); m = re.match(r"(.*?)\s*([०-९\d]+)[ ।॥]*$", l)
        if not l or not re.search(r"[\u0904-\u0939]", l) or not buf and len(l) < 40 and re.match(r"अथ.*(?:प्रकरणम्|वर्णनम्)", l): continue
        if not m: buf.append(l); continue
        k = int(m[2].translate(DEV)); buf.append(m[1])
        if want is None or k == want: put(k, buf); buf = []; want = k + 1
        elif k == want + 1 and len(buf) % 2 == 0: h = len(buf) // 2; put(want, buf[:h]); put(k, buf[h:]); buf = []; want = k + 1
        elif k > want and k - want < 4 and len(buf) in (2, 4): put(k, buf); buf = []; want = k + 1
    return out
POISON = """खरामतोऽन्त्यादितिवह्निपित्र्यभे खवेदतः के रदतश्च सार्पभे
खबाणतोऽश्वे धृतितोऽर्यमाम्बुपे कृतेर्भगत्वाष्ट्रभविश्वजीवभे ४९
मनोर्द्विदैवानिलसौम्यशाक्रभे कुपक्षतः शैवकरेऽष्टितोऽजभे
युगाश्वितो बुध्न्यभतोययाम्यभे खचन्द्रतो मित्रभवासवश्रुतौ ५०
मूलेऽङ्गबाणाद्विषनाडिकाः कृता वर्ज्याः शुभेऽथो विषनाडिका ध्रुवाः
निघ्ना भभोगेन खतर्कभाजिताः स्पष्टा भवेयुर्विषनाडिकास्तथा ५१"""
def mchintamani(P):
    x = clean(P["मुहूर्त्तचिन्तामणिः"]).replace("Þ", "ध्न्").replace("ॐऽ", "ोंऽ"); x = re.sub(r"(?m)^:?\s*अथ\S* ?\S*प्रकरणम् *$|^:?अथ ग्रन्थकारवंशवर्णनम् *$", "", x)
    # Numbers in figures broke four verses into pieces; one number is missing and two are misprinted.
    i, j = x.index(":खरामतो ३०"), x.index("विषनाडिकास्तथा ५१"); x = x[:i] + POISON + x[j + len("विषनाडिकास्तथा ५१"):]
    i, j = x.index(":लग्नाद्भावाः क्रमाद्देह"), x.index("व्ययाः ५५"); x = x[:i] + ":लग्नाद्भावाः क्रमाद्देहकोशधानुष्कवाहनम्\n:मन्त्रोऽरिर्मार्ग आयुश्च हृद्व्यापारागमव्ययाः ५५" + x[j + len("व्ययाः ५५"):]
    x = x.replace("व्रजंस्तथा ५३", "व्रजंस्तथा ५२").replace("हृत्प्रियं वा ६२", "हृत्प्रियं वा ९२"); x = re.sub(r"खषड्[\s०-९:]*हृता[ ०-९]*", "खषड्हृता", x); parts = re.split(r"(?m)^={2,3}\s*([^=]+?)\s*={2,3}\s*$", x); ch = []
    for i in range(1, len(parts), 2):
        v = counted(re.sub(r"(?m)^;.*$", "", (parts[0] if i == 1 else "") + parts[i + 1]))
        if v: ch.append(dict(n=len(ch) + 1, title=re.sub(r"\s*[०-९\d]+$", "", parts[i]), verses=v))
    return meta("mchintamani", "Muhurta Chintamani", "मुहूर्तचिन्तामणिः", "Rama Daivajna", page="मुहूर्त्तचिन्तामणिः"), ch
LAB = re.compile(r"(?:योगयात्रा-|विप)([०-९\d.]+)\s*([a-zअ-ह्]*)(?:\[[^\]]*\])?\s*/\.?\s*(.*)")
def labelled(x):
    """Every line carries its own verse number in front."""
    ch = {}; order = []
    for l in clean(x).split("\n"):
        m = LAB.match(l.strip())
        if not m: continue
        k = m[1].translate(DEV).strip("."); c, n = (k.split(".") + [None])[:2] if "." in k else ("1", k)
        if (c, n) not in ch: ch[c, n] = []; order.append((c, n))
        t = re.sub(r"\s*Kअने.*|\[[^\]]*$|ढ्ड़्.*|[A-Za-z<>/*()]+[०-९]*|--", "", second(m[3]))
        ch[c, n].append(re.sub(r"\s*[।॥]+", " ।", join(t)).strip())
    out = {}
    for c, n in order:
        ls = ch[c, n]; out.setdefault(int(c), []).append(dict(n=n, sa="\n".join(l if l.endswith("।") else l for l in ls).rstrip(" ।")))
    return [dict(n=c, title=None, verses=v) for c, v in out.items()]
def vivaha(P): return meta("vivaha", "Vivaha Patala", "विवाहपटलम्", "Varahamihira"), labelled(P["विवाहपटलम्"])
def yogayatra(P):
    x = P["योगयात्रा"]; t = [s.strip() for s in re.findall(r"(?m)^==+\s*([^=]+?)\s*==+\s*$", x)]; ch = labelled(x)
    for c in ch: c["title"] = t[c["n"] - 1] if len(t) == len(ch) else None
    return meta("yogayatra", "Yoga Yatra", "योगयात्रा", "Varahamihira"), ch
def vedanga(P):
    a = verses(join(re.sub(r"(?m)[॥।]+\s*([०-९]+)[ ॥।]*$", r"॥\1॥", clean(P["ऋग्वेदवेदाङ्गज्योतिषम्"]))), True)
    x = clean(P["वेदाङ्गज्योतिषम्"]); return meta("vedanga", "Vedanga Jyotisha", "वेदाङ्गज्योतिषम्", "Lagadha", page="ऋग्वेदवेदाङ्गज्योतिषम्"), [dict(n=1, title="आर्चज्यौतिषम्", verses=a)]
def krishi(P):
    vs = {}
    for l in clean(P["कृषिपराशरम्"]).split("\n"):
        m = re.match(r"(.*?)[\s।॥]*\(([०-९\d]+)\.([०-९\d]+)\)\s*$", l)
        if m: vs.setdefault(m[2].translate(DEV), []).append(m[1].strip(" ।॥"))
    return meta("krishi", "Krishi Parashara", "कृषिपराशरः", "Parashara", page="कृषिपराशरम्"), [dict(n=1, title="कृषिपराशरः", verses=[half(n, ls) for n, ls in vs.items()])]
def half(n, ls):
    h = ls.pop(0) if len(ls) > 2 and (ls[0].startswith("अथ") or "पराशर" in ls[0] and len(ls[0]) < 25) else None
    v = dict(n=n, sa=join("\n".join(l + (" ।" if i % 2 == 0 and i < len(ls) - 1 else "") for i, l in enumerate(ls))))
    return {**v, "head": h} if h else v
BOOKS = dict(bphs=bphs, bj=bj, phala=phala, dvallabha=dvallabha, jparijata=jparijata, saravali=saravali, lj=lj, laghup=laghup, samhita=samhita, ssiddhanta=ssiddhanta, mchintamani=mchintamani, vivaha=vivaha, yogayatra=yogayatra, vedanga=vedanga, krishi=krishi)
