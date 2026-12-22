"""Eski ve yeni sitenin içerik karşılaştırması: metin, bağlantı, görsel, alt metin, başlık, SEO etiketleri, JSON-LD, dosyalar."""
import os,re,json,sys
from html.parser import HTMLParser
A,B=sys.argv[1],sys.argv[2]
VOID={'img','br','meta','link','source','hr','input','path'}
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.t=[];s.links=[];s.imgs=[];s.meta=[];s.heads=[];s.ld='';s.skip=0;s.h=None;s.isld=0;s.labels=[];s.ids=[]
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in('style',) or (t=='script'): s.skip=1; s.isld=a.get('type')=='application/ld+json'
        if t=='a': s.links.append((a.get('href'),a.get('rel'),a.get('hreflang'),'download' in a,a.get('data-track')))
        if t=='img': s.imgs.append((re.sub(r'-\d+(?=\.\w+$)','',a.get('src','')) if not a.get('src','').startswith('data:') else 'data',a.get('alt')))
        if t=='meta' and (a.get('name') or a.get('property')): s.meta.append((a.get('name') or a.get('property'),a.get('content')))
        if t=='link' and a.get('rel') in('canonical','alternate','manifest','icon','apple-touch-icon'): s.meta.append(('link:'+a['rel']+(a.get('hreflang') or ''),a.get('href')))
        if t=='html': s.meta.append(('lang',a.get('lang')))
        if a.get('aria-label') and t!='svg': s.labels.append(a['aria-label'])
        if a.get('id'): s.ids.append(a['id'])
        if t in('h1','h2','h3'): s.h=[t,'']
    def handle_endtag(s,t):
        if t in('style','script'): s.skip=0;s.isld=0
        if s.h and t==s.h[0]: s.heads.append((t,' '.join(s.h[1].split()))); s.h=None
    def handle_data(s,d):
        if s.isld: s.ld+=d
        if s.skip: return
        s.t.append(d)
        if s.h: s.h[1]+=d
N=lambda x:re.sub(r'22 Aralık 2026|21 Aralık 2026(?=\s*$)','<GÜN>',x)
D=lambda x:re.sub(r'2026-12-2[12]','<GÜN>',x)
def words(t): return re.sub(r'\b2[12] Aralık 2026\b','<GÜN>',' '.join(' '.join(t).split())).split()
def files(r):
    o=[]
    for d,_,f in os.walk(r):
        if '/.git' in d+'/' and '.github' not in d: continue
        o+=[os.path.relpath(os.path.join(d,x),r) for x in f]
    return set(o)
fa,fb=files(A),files(B); bad=0
print('Eski dosyalardan yenide bulunmayan:',sorted(fa-fb) or 'yok')
pg=sorted(f for f in fa if f.endswith('.html')); tot=dict(kelime=0,baglanti=0,gorsel=0,baslik=0,meta=0)
from collections import Counter
for f in pg:
    a,b=P(),P(); a.feed(open(f'{A}/{f}').read()); b.feed(open(f'{B}/{f}').read())
    wa,wb=words(a.t),words(b.t); iss=[]
    if sorted(wa)!=sorted(wb): iss.append(('METİN',list((Counter(wa)-Counter(wb)).items())[:8],list((Counter(wb)-Counter(wa)).items())[:8]))
    elif wa!=wb: iss.append(('metin aynı, yalnızca sıra farklı',))
    if Counter(a.links)!=Counter(b.links): iss.append(('BAĞLANTI',Counter(a.links)-Counter(b.links),Counter(b.links)-Counter(a.links)))
    if a.heads!=b.heads: iss.append(('BAŞLIK',[x for x in a.heads if x not in b.heads],[x for x in b.heads if x not in a.heads]))
    m=lambda q:[(k,D(v or '')) for k,v in q.meta if k not in('theme-color','viewport')]
    if m(a)!=m(b): iss.append(('SEO',set(m(a))^set(m(b))))
    if D(a.ld)!=D(b.ld): iss.append(('JSON-LD',))
    if not set(a.labels)<=set(b.labels): iss.append(('ARIA',set(a.labels)-set(b.labels)))
    if not set(a.ids)<=set(b.ids): iss.append(('ID',set(a.ids)-set(b.ids)))
    cont=lambda q:Counter(x for x in q.imgs if x[1])
    lost,add=cont(a)-cont(b),cont(b)-cont(a)
    lost={k:v for k,v in lost.items() if not any(z[1]==k[1] for z in b.imgs)}
    if lost: iss.append(('GÖRSEL KAYBI',lost))
    add={k:v for k,v in add.items() if not any(z[1]==k[1] for z in a.imgs)}
    if add: iss.append(('ek görsel (sitede zaten olan)',add))
    tot['kelime']+=len(wa);tot['baglanti']+=len(a.links);tot['gorsel']+=len(a.imgs);tot['baslik']+=len(a.heads);tot['meta']+=len(a.meta)
    hard=[i for i in iss if i[0].isupper()]; bad+=len(hard)
    if iss: print(f,*iss,sep='\n    ')
for f in ['robots.txt','sitemap.xml','llms.txt','feed.xml','CNAME','BingSiteAuth.xml','googlec0a0c6d519c14623.html','basin-odasi/biyografi.txt','.nojekyll']:
    x,y=(open(f'{r}/{f}').read() for r in(A,B)); x,y=[re.sub(r'<lastBuildDate>.*?</lastBuildDate>','',D(z)) for z in(x,y)]
    print(f'{f}:','aynı' if x==y else 'FARKLI'); bad+=x!=y
for d in ['content','assets/img']:
    c=[f for f in fa if f.startswith(d) and open(f'{A}/{f}','rb').read()!=open(f'{B}/{f}','rb').read()]; print(d,'değişen özgün dosya:',c or 'yok'); bad+=len(c)
print(f'{len(pg)} HTML dosyası karşılaştırıldı:',tot); print('SONUÇ:','KAYIP/DEĞİŞİKLİK YOK' if not bad else f'{bad} SORUN')
