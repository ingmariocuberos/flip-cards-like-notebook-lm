#!/usr/bin/env python3
"""Corrige las glosas españolas de las capas -words del alemán que se tradujeron
pasando por el INGLÉS del verbo alemán en vez de por el alemán.
La glosa nueva sale de cómo traduce el propio libro ese verbo en sus Sektionen."""
import json,glob,sys
FIX={
 'helfen':'ayudar','regnen':'llover','aufstehen':'levantarse','vergessen':'olvidar',
 'mitkommen':'venirse / acompañar','einkaufen':'hacer la compra','funktionieren':'funcionar',
 'bestellen':'pedir','kosten':'costar','heißen':'llamarse','schneien':'nevar',
 'vorbeikommen':'pasarse (por un sitio)','hoffen':'esperar','vierteln':'dividir en cuartos',
 'erinnern':'acordarse','mitbringen':'traer (consigo)','gefallen':'gustar',
 'verpassen':'perder (un transporte, una cita)','parken':'aparcar','mitnehmen':'llevarse (consigo)',
 'putzen':'limpiar','weggehen':'salir / irse','beeilen':'darse prisa','dauern':'durar',
 'melden':'avisar / ponerse en contacto','kümmern':'ocuparse / cuidar','unternehmen':'emprender',
 'lieben':'querer / amar','versuchen':'intentar','spazieren':'pasear','aufpassen':'cuidar',
 'mitmachen':'participar','stimmen':'ser correcto / cuadrar','anschauen':'mirar / ver',
 'buchen':'reservar','interessieren':'interesarse / gustar','gucken':'ver / mirar',
 'duschen':'ducharse','fehlen':'faltar','anprobieren':'probarse','einstellen':'contratar',
 'anstrengen':'esforzarse','reichen':'bastar / ser suficiente','merken':'darse cuenta',
 'hageln':'granizar','verletzen':'herir / lesionar','danken':'agradecer',
 'freihalten':'dejar libre','verbieten':'prohibir','stressen':'estresar',
 'wiedersehen':'volver a ver','festnehmen':'detener','nachschauen':'consultar / mirar',
 'probieren':'probar','angeln':'pescar','üben':'practicar / ensayar',
 'freinehmen':'tomarse (tiempo) libre','hingehen':'ir (allí)','anbieten':'ofrecer',
 'aufwachen':'despertarse','nachkommen':'venirse luego','hinschauen':'mirar (hacia allí)',
 'schauen':'mirar','überlassen':'dejar (algo a alguien)','verfahren':'perderse (conduciendo)',
 'wehtun':'hacer daño','hassen':'odiar','unterstützen':'apoyar','besuchen':'visitar',
 'leiten':'dirigir','gleichen':'parecerse','hinsetzen':'sentarse','herkommen':'venir (aquí)',
 'verdanken':'deber (algo a alguien)','vermissen':'echar de menos','bügeln':'planchar',
 'packen':'hacer las maletas','feuern':'despedir','weiterleiten':'reenviar / transferir',
 'aufregen':'alterarse / ponerse nervioso','trainieren':'entrenar','konzentrieren':'concentrarse',
 'basieren':'basarse','beruhigen':'calmarse','vertrauen':'confiar',
 'auschecken':'hacer el registro de salida','klemmen':'atascarse','vermerken':'anotar',
 'wecken':'despertar (a alguien)','aufwecken':'despertar (a alguien)','verlangen':'pedir / exigir',
 'beachten':'tener en cuenta','befinden':'encontrarse / estar situado','einigen':'ponerse de acuerdo',
 'reinigen':'limpiar','aufbewahren':'guardar','eröffnen':'inaugurar / abrir','lehnen':'apoyarse',
 'nachgucken':'mirar / comprobar','nachsehen':'comprobar / ir a ver','wachen':'vigilar',
 'enden':'terminar','kleckern':'mancharse','reinschauen':'asomarse','umschauen':'mirar alrededor',
 'umsehen':'mirar alrededor','vorbeischauen':'pasarse (a ver)','enthalten':'incluir / contener',
 'hinterfragen':'cuestionar','übersehen':'pasar por alto','grillen':'hacer a la parrilla',
 'korrigieren':'corregir','küssen':'besar','picknicken':'hacer un picnic',
 'erschrecken':'asustarse','klingen':'sonar','anstehen':'hacer cola','tosen':'rugir / bramar',
 'bieten':'ofrecer','leichtfallen':'resultar fácil','festhalten':'sujetar / agarrar',
 'blinken':'poner el intermitente','schmatzen':'comer haciendo ruido','erfahren':'enterarse',
 'anbelangen':'concernir','betreffen':'concernir / afectar','faxen':'enviar un fax',
 'sinken':'hundirse','versprechen':'prometer','mitbekommen':'enterarse / darse cuenta',
 'stürmen':'haber tormenta','wegbleiben':'no aparecer','vorstellen':'imaginarse',
 'begrüßen':'saludar / dar la bienvenida','zusammenziehen':'contraer','stillen':'amamantar',
 'klingeln':'sonar / llamar al timbre',
}
# verbos cuya glosa española ya era correcta: no se tocan (se dejan tal cual)
KEEP_IF_OK=True
import re
VERB=re.compile(r'(ar|er|ir|arse|erse|irse)$')
def isverb(es):
    for h in [p.strip() for p in re.split(r'/|,',es)]:
        w=h.split()
        if not w: continue
        c=w[0].lower().strip('¡!¿?()')
        if len(c)>3 and VERB.search(c): return True
        if c in ('ir','ser','dar','ver','oír','haber','hacer','reír','freír'): return True
    return False
dry='--apply' not in sys.argv
changed=0; files=0
for f in sorted(glob.glob('src/data/willkommen-vaughan-*-words/*.json')):
    d=json.load(open(f)); sek=d['sektionId']; hit=False
    for c in d['cards']:
        if sek=='mix': es_key,de='back','front'
        else: es_key,de='front','back'
        g=c[de].strip().replace('sich ','')
        if g not in FIX: continue
        if isverb(c[es_key].strip()): continue     # ya estaba bien
        new=FIX[g]
        if c[es_key]!=new:
            if not dry: c[es_key]=new
            changed+=1; hit=True
    if hit:
        files+=1
        if not dry:
            open(f,"w").write(json.dumps(d,ensure_ascii=False,indent=2)+"\n")
print(('[dry-run] ' if dry else '[aplicado] ')+f'tarjetas: {changed}  ficheros: {files}')
