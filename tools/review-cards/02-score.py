import csv,os,re,unicodedata,json
from collections import Counter,defaultdict
T=os.environ['CLAUDE_JOB_DIR']+'/tmp'
rows=list(csv.DictReader(open(T+'/cards.tsv'),delimiter='\t'))
def inscope(r):
    if 'english' in r['dir']: return True
    if r['sek'].startswith('sektion'): return '-g' not in (r['cid'] or '')
    return True
rows=[r for r in rows if inscope(r)]
for r in rows:
    if r['sek']=='mix.json': r['es'],r['fw']=r['back'],r['front']
    else: r['es'],r['fw']=r['front'],r['back']
W=re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñÄÖÜäöüß']+")
def strip(t):
    t=unicodedata.normalize('NFD',t.lower())
    return ''.join(c for c in t if unicodedata.category(c)!='Mn')
def toks(t): return [strip(w) for w in W.findall(t)]
ES_STOP=set('el la los las un una unos unas de del que no es son esta estan y en con por para yo tu ella nosotros ellos muy mas pero como cuando hay se lo su mi te me al si o le les nos os ya ha he han has todo toda eso esto ese esa este esta aqui alli hace hacer tener tiene'.split())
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
        if n>=2 and 2*n/(ce+cnt_fw[(k,f)])>=0.08: lex[(k,s)].add(f)
def cognate(s,f):
    if s==f: return True
    n=4 if min(len(s),len(f))<6 else 5
    return s[:n]==f[:n]
def partner(k,s,pf):
    if lex.get((k,s),set()) & pf: return True
    return any(cognate(s,f) for f in pf)
def match(r):
    pe=ct(r['es'],ES_STOP); pf=ct(r['fw'],FW_STOP); k=r['pair']
    if not pe or not pf: return None,len(pe),len(pf)
    rev=set()
    for s in pe: rev|=lex.get((k,s),set())
    hit=sum(1 for s in pe if partner(k,s,pf))
    hitf=sum(1 for f in pf if f in rev or any(cognate(s,f) for s in pe))
    return min(hit/len(pe),hitf/len(pf)),len(pe),len(pf)
w=csv.writer(open(T+'/scored2.tsv','w',newline=''),delimiter='\t')
w.writerow(['score','nes','nfw','file','cid','page','es','fw'])
n=0;z=0
for r in rows:
    s,ne,nf=match(r)
    if s is None: continue
    w.writerow([round(s,3),ne,nf,r['file'],r['cid'],r['page'],r['es'],r['fw']]);n+=1
    if s==0: z+=1
print('scored:',n,'zero:',z)
