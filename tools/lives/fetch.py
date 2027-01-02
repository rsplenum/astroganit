import urllib.request, urllib.parse, time, os, sys
OUT=sys.argv[1]
G={'politician':'Q82955','physicist':'Q169470','mathematician':'Q170790','chemist':'Q593644','biologist':'Q864503','physician':'Q39631','engineer':'Q81096','economist':'Q188094','historian':'Q201788','writer':'Q36180','poet':'Q49757','journalist':'Q1930187','actor':'Q33999','singer':'Q177220','composer':'Q36834','painter':'Q1028181','dancer':'Q5716684','officer':'Q189290','footballer':'Q937857','cricketer':'Q12299841','tennis':'Q10833314','boxer':'Q11338576','chess':'Q10873124','lawyer':'Q40348','judge':'Q16533','business':'Q43845','entrepreneur':'Q131524','theologian':'Q1234713','priest':'Q250867','astronomer':'Q11063','astronaut':'Q11631','astrologer':'Q155647','musician':'Q639669','philosopher':'Q4964182','filmdirector':'Q2526255','architect':'Q42973','athletics':'Q11513337','teacher':'Q37226','professor':'Q1622272'}
SL=[(1850,1880),(1880,1900),(1900,1915),(1915,1930),(1930,1940),(1940,1950),(1950,1960),(1960,1970),(1970,1980),(1980,1990),(1990,2008)]
def ask(q):
    r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q}).encode(),headers={'Accept':'text/csv','User-Agent':'astro-library-reader/1.0'})
    with urllib.request.urlopen(r,timeout=75) as f: return f.read().decode()
def get(name,cond,a,b,depth=0):
    fn=f'{OUT}/{name}-{a}-{b}.csv'
    if os.path.exists(fn): return
    q=f'SELECT ?p ?b WHERE {{ {cond} ?p p:P569/psv:P569 ?v . ?v wikibase:timePrecision 11 ; wikibase:timeValue ?b . FILTER(?b >= "{a}-01-01T00:00:00Z"^^xsd:dateTime && ?b < "{b}-01-01T00:00:00Z"^^xsd:dateTime) }}'
    for k in range(3):
        try:
            t=ask(q)
            if 'TimeoutException' in t[-3000:] or not t.startswith('p,b'): raise Exception('timeout in body')
            open(fn,'w').write(t.replace('http://www.wikidata.org/entity/','').replace('T00:00:00Z','')); print(name,a,b,t.count('\n'),flush=True); time.sleep(1); return
        except Exception as e:
            print('!',name,a,b,str(e)[:80],flush=True); time.sleep(8*(k+1))
            if ('timeout' in str(e).lower() or '500' in str(e) or '504' in str(e)) and b-a>1: break
    if b-a>1 and depth<5:
        m=(a+b)//2; get(name,cond,a,m,depth+1); get(name,cond,m,b,depth+1)
for n,q in G.items():
    for a,b in SL: get(n,f'?p wdt:P106 wd:{q} .',a,b)
for a,b in SL: get('india',f'?p wdt:P27 wd:Q668 .',a,b)
print('done')
