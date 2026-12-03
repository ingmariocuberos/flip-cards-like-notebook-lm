import csv,os,re
from collections import defaultdict
T=os.environ['CLAUDE_JOB_DIR']+'/tmp'
rows=list(csv.DictReader(open(T+'/cards.tsv'),delimiter='\t'))
def inscope(r):
    if 'english' in r['dir']: return True
    if r['sek'].startswith('sektion'): return '-g' not in (r['cid'] or '')
    return True
rows=[r for r in rows if inscope(r)]
# spelled-out numbers both languages -> digits
SP={'cero':0,'un':1,'uno':1,'una':1,'dos':2,'tres':3,'cuatro':4,'cinco':5,'seis':6,'siete':7,'ocho':8,'nueve':9,'diez':10,'once':11,'doce':12,'trece':13,'catorce':14,'quince':15,'dieciseis':16,'dieciséis':16,'diecisiete':17,'dieciocho':18,'diecinueve':19,'veinte':20,'treinta':30,'cuarenta':40,'cincuenta':50,'sesenta':60,'setenta':70,'ochenta':80,'noventa':90,'cien':100,'ciento':100,'mil':1000,'millon':1000000,'millón':1000000}
EN={'zero':0,'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'ten':10,'eleven':11,'twelve':12,'thirteen':13,'fourteen':14,'fifteen':15,'sixteen':16,'seventeen':17,'eighteen':18,'nineteen':19,'twenty':20,'thirty':30,'forty':40,'fifty':50,'sixty':60,'seventy':70,'eighty':80,'ninety':90,'hundred':100,'thousand':1000,'million':1000000}
DE={'null':0,'eins':1,'ein':1,'eine':1,'zwei':2,'drei':3,'vier':4,'fuenf':5,'fünf':5,'sechs':6,'sieben':7,'acht':8,'neun':9,'zehn':10,'elf':11,'zwoelf':12,'zwölf':13,'dreizehn':13,'vierzehn':14,'fuenfzehn':15,'fünfzehn':15,'sechzehn':16,'siebzehn':17,'achtzehn':18,'neunzehn':19,'zwanzig':20,'dreissig':30,'dreißig':30,'vierzig':40,'fuenfzig':50,'fünfzig':50,'sechzig':60,'siebzig':70,'achtzig':80,'neunzig':90,'hundert':100,'tausend':1000,'million':1000000}
def nums(t,tab):
    s=set(int(x) for x in re.findall(r'\d+',t))
    for w in re.findall(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñÄÖÜäöüß]+",t.lower()):
        if w in tab: s.add(tab[w])
    return s
out=[]
for r in rows:
    es,fw = (r['front'],r['back'])
    if r['sek']=='mix.json': es,fw=r['back'],r['front']
    tab = EN if 'english' in r['dir'] else DE
    a,b=nums(es,SP),nums(fw,tab)
    if not a and not b: continue
    if a!=b and (a-b or b-a):
        # ignore pure 1/'un' article noise and 12-hour clock
        d=(a-b)|(b-a)
        if d<= {1}: continue
        out.append((sorted(a),sorted(b),r,es,fw))
print('number mismatches:',len(out))
for a,b,r,es,fw in out[:60]:
    print(f"{r['file'].replace('src/data/','')} {r['cid']} {a} vs {b}")
    print(f"   ES: {es[:105]}")
    print(f"   FW: {fw[:105]}")
