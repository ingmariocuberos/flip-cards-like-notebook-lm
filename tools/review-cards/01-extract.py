import json,glob,os,csv,sys
rows=[]
for f in sorted(glob.glob('src/data/*/*.json')):
    d=json.load(open(f))
    lang=d.get('language')
    base=os.path.basename(f)
    dirn=os.path.basename(os.path.dirname(f))
    if 'english' in dirn: pair,direction='es-en','es->en'
    else:
        pair='es-de'
        # sektion-*: front es, back de. words layers: check
        direction='es->de'
    for c in d.get('cards',[]):
        rows.append(dict(file=f,dir=dirn,sek=base,cid=c.get('id'),
                         front=c.get('front','').strip(),back=c.get('back','').strip(),
                         pair=pair,direction=direction,page=c.get('sourcePage','')))
w=csv.DictWriter(open(os.environ['CLAUDE_JOB_DIR']+'/tmp/cards.tsv','w',newline=''),
                 fieldnames=list(rows[0].keys()),delimiter='\t')
w.writeheader(); w.writerows(rows)
print('cards:',len(rows))
from collections import Counter
print(Counter(r['pair'] for r in rows))
print(Counter(r['sek'] for r in rows))
