# Faux services pour tester l'app sans réseau : mêmes formats que les vrais, relief et forêts inventés.
import io, json, math, re, datetime as dt
from urllib.parse import urlparse, parse_qs, unquote
import numpy as np
from PIL import Image
def h(lat, lon): return 900 + 700*np.sin((lat-45.2)*22)*np.cos((lon-5.7)*17) + 160*np.sin(lat*180+lon*90)
def grille(z,x,y):
    n=2**z; px=(np.arange(256)+.5)/256
    lon=(x+px)/n*360-180; lat=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y+px)/n)))); return np.meshgrid(lon,lat)
def png(a, mode='RGB'): b=io.BytesIO(); Image.fromarray(a.astype('uint8'),mode).save(b,'PNG'); return b.getvalue()
def terrarium(z,x,y):
    lo,la=grille(z,x,y); v=h(la,lo)+32768; r=np.floor(v/256); g=np.floor(v-r*256); b=np.floor((v-np.floor(v))*256); return png(np.dstack([r,g,b]))
COUL=[None,(0x1a,0xe6,0xe6),(0,0xb9,0xa8),(0xff,0x40,0x33),(0,0x93,0x1b),(0,0x4d,0x2e),(0x40,0xff,0x26),(0x99,0x26,0xff)]
def foret_idx(la,lo): v=np.sin(la*95)+np.cos(lo*80)+np.sin(la*40+lo*60); return np.where(v<-.4,0,1+((v+.4)*2.6).astype(int)%7)
def foret(z,x,y):
    lo,la=grille(z,x,y); i=foret_idx(la,lo); a=np.zeros((256,256,4)); 
    for k,c in enumerate(COUL):
        if c: a[i==k]=(*c,255)
    return png(a,'RGBA')
def plan(z,x,y):
    lo,la=grille(z,x,y); i=foret_idx(la,lo); a=np.full((256,256,3),248.); a[i>0]=(214,232,202); v=h(la,lo); pas=100 if z<13 else 50 if z<15 else 20
    c=np.abs((v/pas)%1-.5)>.46; a[c]=(205,180,150); return png(a)
def lithoq(q):
    b=[float(v) for v in q['BBOX'][0].split(',')]; a=np.zeros((256,256,4)); xs=np.linspace(b[0],b[2],256); m=5.85*20037508.34/180; g=np.broadcast_to(xs<m,(256,256)); a[g]=(0x73,0xb3,0xff,255); a[~g]=(0xff,0xbf,0xe8,255); return png(a,'RGBA')
AUJ=dt.date.today()
def meteo_jours(n0,n1): return [(AUJ+dt.timedelta(days=i)).isoformat() for i in range(n0,n1)]
def serie(alt, chaud, pluie, n0=-32, n1=10):
    j=meteo_jours(n0,n1); return {'time':j,'temperature_2m_mean':[round(chaud-alt*.0055+2*math.sin(i/3),1) for i in range(len(j))],'temperature_2m_min':[round(chaud-alt*.0055-4,1)]*len(j),'temperature_2m_max':[round(chaud-alt*.0055+5,1)]*len(j),'precipitation_sum':[round(max(0,pluie*3*math.sin(i*1.3)),1) for i in range(len(j))]}
NOMS=[('Craterellus tubaeformis',16),('Macrolepiota procera',43),('Boletus edulis',43),('Cantharellus cibarius',46),('Hydnum repandum',60),('Morchella esculenta',230),('Boletus edulis',70),('Distantes',210)]
def inat(q, extra=0):
    out=[]
    for k,(n,j) in enumerate(NOMS): out.append({'id':1000+k*7+extra,'taxon':{'name':n},'location':f'{45.2+k*.03:.4f},{5.72+k*.02:.4f}','observed_on':(AUJ-dt.timedelta(days=j)).isoformat(),'positional_accuracy':[12,30,400,None,2600,20,9,15][k],'obscured':k==0,'place_guess':['Isère, FR','Jarrie, France','Roybon','Saint-Martin-d\'Uriage','Vercors','Grenoble','<b>Allevard</b>','Oisans'][k],'quality_grade':'research' if k%3 else 'needs_id','user':{'login':'temoin'+str(k)},'photos':[{'url':'https://inaturalist-open-data.s3.amazonaws.com/photos/1/square.jpg','attribution':'(c) Témoin, some rights reserved (CC BY-NC)'}]})
    ap=int(q.get('id_above',['0'])[0]); out=[o for o in out if o['id']>ap]
    return {'total_results':len(out),'results':out}
CFG={'chaud':14.5,'pluie':1.2,'neige':0.0,'extra':0,'panne':set()}
async def router(route):
    u=urlparse(route.request.url); q=parse_qs(u.query, keep_blank_values=True); hote=u.hostname; H={'access-control-allow-origin':'*'}
    async def rep(b,t): await route.fulfill(status=200,body=b,headers={**H,'content-type':t})
    async def js(o): await rep(json.dumps(o),'application/json')
    if hote in ('localhost','127.0.0.1'): return await route.continue_()
    if hote in CFG['panne'] or 'tout' in CFG['panne']: return await route.abort()
    if hote=='data.geopf.fr':
        if 'wmts' in u.path:
            z,x,y=(int(q[k][0]) for k in('TILEMATRIX','TILECOL','TILEROW')); c=q['LAYER'][0]
            return await rep(foret(z,x,y) if 'FOREST' in c else plan(z,x,y),'image/png')
        if 'altimetrie' in u.path: lo=[float(v) for v in q['lon'][0].split('|')]; la=[float(v) for v in q['lat'][0].split('|')]; return await js({'elevations':[round(float(h(a,o)),2) for a,o in zip(la,lo)]})
        if 'geocodage' in u.path: return await js({'features':[{'geometry':{'coordinates':[5.767,45.2897]},'properties':{'name':['Col de Porte'],'city':['Sarcenas'],'postcode':['38700'],'category':['col','détail orographique']}},{'geometry':{'coordinates':[5.7,45.1]},'properties':{'name':'Rue du Col <i>','city':'Grenoble','postcode':'38000','type':'street'}}]})
    if hote=='s3.amazonaws.com': z,x,y=(int(v) for v in re.findall(r'terrarium/(\d+)/(\d+)/(\d+)',u.path)[0]); return await rep(terrarium(z,x,y),'image/png')
    if hote=='geoservices.brgm.fr': return await rep(lithoq(q),'image/png')
    if hote=='geo.api.gouv.fr': return await js([{'nom':'Saint-Pierre-de-Chartreuse','departement':{'nom':'Isère'}}])
    if hote=='api.open-meteo.com':
        if 'start_date' in q: d=serie(900,CFG['chaud'],CFG['pluie'],-26,1); return await js({'daily':d})
        el=[float(v) for v in q['elevation'][0].split(',')]
        o=[{'elevation':e,'daily':serie(e,CFG['chaud'],CFG['pluie']),'current':{'temperature_2m':7.1,'snow_depth':CFG['neige']}} for e in el]; return await js(o if len(o)>1 else o[0])
    if hote=='archive-api.open-meteo.com': return await js({'daily':serie(900,CFG['chaud'],CFG['pluie'],-26,1)})
    if hote=='api.inaturalist.org':
        if 'histogram' in u.path: d=AUJ.replace(day=1); return await js({'results':{'month':{(d-dt.timedelta(days=30*k)).replace(day=1).isoformat():v for k,v in enumerate([1,7,12,9,4,1])}}})
        return await js(inat(q,CFG['extra']))
    if hote=='api.gbif.org':
        if 'facet' in q: return await js({'count':29,'results':[],'facets':[{'counts':[{'name':'2554716','count':11},{'name':'8871787','count':5},{'name':'5954958','count':4}]}]})
        return await js({'count':3,'results':[{'decimalLatitude':45.33,'decimalLongitude':5.79,'coordinateUncertaintyInMeters':2821,'year':2013,'month':9,'species':'Boletus edulis'}]*3})
    if 'inaturalist' in hote: return await rep(plan(12,2113,1466),'image/png')
    await route.abort()
