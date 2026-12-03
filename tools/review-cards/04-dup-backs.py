import csv,os,re,unicodedata
from collections import defaultdict
T=os.environ['CLAUDE_JOB_DIR']+'/tmp'
rows=list(csv.DictReader(open(T+'/cards.tsv'),delimiter='\t'))
def inscope(r):
    if 'english' in r['dir']: return True
    if r['sek'].startswith('sektion'): return '-g' not in (r['cid'] or '')
    return True
rows=[r for r in rows if inscope(r)]
W=re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñÄÖÜäöüß']+")
def nw(t): return [w for w in W.findall(t) if len(w)>3]
def norm(t):
    t=unicodedata.normalize('NFD',t.lower())
    t=''.join(c for c in t if unicodedata.category(c)!='Mn')
    return ' '.join(re.findall(r"[a-z']+",t))
ENF=[r for r in rows if 'english' in r['dir']]
# direction: english front=es back=en ; german sektion front=es back=de ; mix front=de back=es
print('--- duplicate BACK with dissimilar FRONT (same file) ---')
hits=0
for grp in ('file',):
    byf=defaultdict(list)
    for r in rows: byf[r['file']].append(r)
    for f,lst in byf.items():
        d=defaultdict(list)
        for r in lst:
            if len(nw(r['back']))>=4: d[norm(r['back'])].append(r)
        for k,v in d.items():
            if len(v)<2: continue
            for i in range(len(v)):
                for j in range(i+1,len(v)):
                    a,b=set(norm(v[i]['front']).split()),set(norm(v[j]['front']).split())
                    if not a or not b: continue
                    jac=len(a&b)/len(a|b)
                    if jac<0.34:
                        hits+=1
                        print(f"{f.replace('src/data/','')} {v[i]['cid']}/{v[j]['cid']} jac={jac:.2f}")
                        print(f"   A front: {v[i]['front'][:105]}")
                        print(f"   B front: {v[j]['front'][:105]}")
                        print(f"   same back: {v[i]['back'][:105]}")
print('total:',hits)
