import csv,os,re,json
from collections import Counter,defaultdict
T=os.environ['CLAUDE_JOB_DIR']+'/tmp'
rows=list(csv.DictReader(open(T+'/cards.tsv'),delimiter='\t'))
# scope: literal translation cards only
def inscope(r):
    if 'english' in r['dir']: return True
    if r['sek'].startswith('sektion'): return '-g' not in (r['cid'] or '')
    return True   # words layers
rows=[r for r in rows if inscope(r)]
print('in-scope cards:',len(rows))

WORD=re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñÄÖÜäöüß']+")
def toks(t): return [w.lower() for w in WORD.findall(t)]
DEMARK=re.compile(r'\b(der|die|das|dem|den|des|ich|du|er|sie|es|wir|ihr|ist|sind|nicht|und|mit|auf|zu|ein|eine|einen|haben|hat|habe|war|wird|kann|muss|sich|dass|aber|auch|noch|schon|sehr|gestern|heute|zum|zur|im|am|beim|vom)\b',re.I)
ESMARK=re.compile(r'\b(el|la|los|las|un|una|de|del|que|no|es|son|está|están|y|en|con|por|para|yo|tú|él|ella|nosotros|ellos|muy|más|pero|como|cuando|hay|tiene|tengo|ayer|hoy|se|lo|su|mi|te|me|al|si)\b',re.I)
ENMARK=re.compile(r"\b(the|a|an|is|are|to|of|and|in|on|for|you|i|he|she|it|we|they|don't|that|this|what|do|does|did|was|were|have|has|will|can|not|with|my|your|be|there)\b",re.I)
for r in rows:
    f,b=r['front'],r['back']
    if r['pair']=='es-en': fs,bs=len(ESMARK.findall(f))-len(ENMARK.findall(f)),len(ESMARK.findall(b))-len(ENMARK.findall(b))
    else: fs,bs=len(ESMARK.findall(f))-len(DEMARK.findall(f)),len(ESMARK.findall(b))-len(DEMARK.findall(b))
    r['esfront']= fs>=bs
maj=defaultdict(Counter)
for r in rows: maj[r['file']][r['esfront']]+=1
for r in rows:
    m=maj[r['file']].most_common(1)[0][0]
    r['esfront']=m
    r['es'],r['fw']=(r['front'],r['back']) if m else (r['back'],r['front'])

ES_STOP=set('el la los las un una unos unas de del que no es son esta estan y en con por para yo tu ella nosotros ellos muy mas pero como cuando hay se lo su mi te me al si o le les nos os ya ha he han has muy todo toda'.split())
FW_STOP=set("the a an is are to of and in on for you i he she it we they that this what do does did was were have has will can not with my your be there der die das dem den des ich du er sie es wir ihr ist sind nicht und mit auf zu ein eine einen haben hat habe war wird kann muss sich dass aber auch noch schon sehr zum zur im am beim vom nach aus bei so man".split())
def ct(t,stop): return set(w for w in toks(t) if len(w)>3 and w not in stop)

cnt_es=Counter(); cnt_fw=Counter(); co=defaultdict(Counter)
for r in rows:
    pe=ct(r['es'],ES_STOP); pf=ct(r['fw'],FW_STOP); k=r['pair']
    for s in pe: cnt_es[(k,s)]+=1
    for f in pf: cnt_fw[(k,f)]+=1
    for s in pe:
        c=co[(k,s)]
        for f in pf: c[f]+=1
lex=defaultdict(set)
for (k,s),c in co.items():
    ce=cnt_es[(k,s)]
    for f,n in c.items():
        if n>=2 and 2*n/(ce+cnt_fw[(k,f)])>=0.10: lex[(k,s)].add(f)
print('lexicon words:',len(lex))

def match(es,fw,pair):
    pe=ct(es,ES_STOP); pf=ct(fw,FW_STOP)
    if not pe or not pf: return None
    rev=set()
    for s in pe: rev|=lex.get((pair,s),set())
    hit=sum(1 for s in pe if lex.get((pair,s),set()) & pf)
    hitf=sum(1 for f in pf if f in rev)
    return min(hit/len(pe),hitf/len(pf))

# group by file preserving order
byfile=defaultdict(list)
for i,r in enumerate(rows): byfile[r['file']].append(r)
res=[]
for f,lst in byfile.items():
    for i,r in enumerate(lst):
        own=match(r['es'],r['fw'],r['pair'])
        if own is None or own>0.34: continue
        best=(own,0)
        for d in range(-6,7):
            if d==0: continue
            j=i+d
            if 0<=j<len(lst):
                m=match(r['es'],lst[j]['fw'],r['pair'])
                if m is not None and m>best[0]: best=(m,d)
        res.append((own,best[0],best[1],r,lst[i+best[1]] if best[1] else None))
res.sort(key=lambda x:(x[0]-x[1]))
w=csv.writer(open(T+'/swaps.tsv','w',newline=''),delimiter='\t')
w.writerow(['own','best','off','file','cid','page','es','fw','better_fw'])
for own,b,off,r,alt in res:
    w.writerow([round(own,3),round(b,3),off,r['file'],r['cid'],r['page'],r['es'],r['fw'],alt['fw'] if alt else ''])
print('low-match cards:',len(res),' with better neighbour:',sum(1 for x in res if x[2]))
