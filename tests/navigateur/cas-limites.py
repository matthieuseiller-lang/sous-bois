# Cas limites que le parcours normal ne couvre pas : gestes rapides, réseau lent, services muets, frontière, mémoire du téléphone en panne.
import asyncio, sys, json, datetime as dt
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
from urllib.parse import urlparse, parse_qs
ok=0
BILAN=os.environ.get('SB_BILAN')
def verif(c, m):
    global ok
    if not c:
        if BILAN: print('  RATÉ', m); return
        raise AssertionError(m)
    ok+=1; print('  ok', m)
async def base(pg, table): return await pg.evaluate("""t=>new Promise(o=>{const r=indexedDB.open('sousbois');r.onsuccess=()=>{const q=r.result.transaction(t).objectStore(t).getAll();q.onsuccess=()=>{r.result.close();o(q.result)}}})""", table)
def intercepter(avant):
    async def r(route):
        u=urlparse(route.request.url); q=parse_qs(u.query, keep_blank_values=True)
        if await avant(route,u,q): return
        await faux.router(route)
    return r
async def js(route,o): await route.fulfill(status=200,body=json.dumps(o),headers={'access-control-allow-origin':'*','content-type':'application/json'})
async def neuf(p, avant=None, hash='', **kw):
    b,c,pg=await ouvrir(p, **kw)
    if avant: await c.unroute('**/*'); await c.route('**/*', intercepter(avant))
    await pg.goto(URL+hash); await pg.click('#accueil button'); return b,c,pg
def propres(pg): return [e for e in pg.erreurs if 'ERR_FAILED' not in e and 'Failed to load' not in e]

async def partie0(p):
    print('Gestes sur la carte'); b,c,pg=await neuf(p); await pg.wait_for_timeout(900)
    z=lambda: pg.evaluate("JSON.parse(localStorage.sousbois).vue?.z ?? 12")
    await pg.mouse.dblclick(195,430); await pg.wait_for_timeout(900); verif(await pg.locator('#feuille').is_hidden() and await z()==13,'double appui : la carte zoome, aucune fiche ne s’ouvre'); verif(await pg.locator('.point').count()==0,'et le repère disparaît')
    await pg.mouse.click(195,430); await pg.wait_for_selector('.raisons'); verif(True,'appui simple : la fiche s’ouvre')
    await pg.mouse.dblclick(200,250); await pg.wait_for_timeout(700); verif('Saint-Pierre' in await pg.inner_text('#feuille') and await pg.locator('.point').count()==1,'double appui, fiche ouverte : elle reste en place'); 
    for e in ['girolle','trompette','cepe-ete','coulemelle','pied-mouton','chanterelle-jaune','girolle']: await pg.evaluate(f"document.querySelector('#espece').click();document.querySelector('[data-espece=\"{e}\"]').click()")
    som="[...document.querySelectorAll('.zones canvas, canvas.leaflet-tile')].map(c=>{const d=c.getContext('2d').getImageData(0,0,256,256).data;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i];return s}).sort((a,b)=>a-b).join()"
    await pg.wait_for_timeout(2500); a=await pg.evaluate(som); await pg.evaluate("document.querySelector('#espece').click();document.querySelector('[data-espece=\"cepe-bronze\"]').click()"); await pg.wait_for_timeout(1500); autre=await pg.evaluate(som); await pg.evaluate("document.querySelector('#espece').click();document.querySelector('[data-espece=\"girolle\"]').click()"); await pg.wait_for_timeout(1500); d=await pg.evaluate(som)
    verif(a==d and a!=autre and a.count(',')>5,'sept changements d’espèce d’affilée : les zones sont celles de la dernière')
    print('Coins'); await pg.mouse.click(120,330); await pg.wait_for_selector('.raisons'); await pg.click('[data-action=garder-coin]'); await pg.wait_for_selector('#coin-note'); await pg.click('#coin-note'); await pg.keyboard.type('Sous le gros sapin'); await pg.evaluate("document.querySelector('#feuille .fermer').click()"); await pg.wait_for_timeout(600)
    verif((await base(pg,'coins'))[0]['note']=='Sous le gros sapin','note gardée même en fermant sans quitter le champ')
    await pg.evaluate("location.hash='#carnet'"); await pg.wait_for_timeout(300); await pg.click('a[href^=\"#coin-\"]'); await pg.wait_for_selector('#coin-note'); await pg.click('#coin-note'); await pg.keyboard.press('End'); await pg.keyboard.type(', à droite'); await pg.evaluate("location.hash='#especes'"); await pg.wait_for_timeout(600); verif((await base(pg,'coins'))[0]['note']=='Sous le gros sapin, à droite','note gardée en changeant de page')
    print('Navigation'); await pg.wait_for_timeout(700); haut=lambda: pg.evaluate("document.querySelector('#page').scrollTop"); await pg.evaluate("document.querySelector('#page').scrollTop=600"); await pg.wait_for_timeout(200); avant=await haut(); await pg.evaluate("document.querySelector('a[href=\"#fiche-coulemelle\"]').click()"); await pg.wait_for_timeout(500); y0=await haut(); await pg.go_back(); await pg.wait_for_timeout(700); y=await haut(); verif(y0==0 and avant>500 and abs(y-avant)<3,f'retour à la liste au même endroit ({avant:.0f} puis {y:.0f} px)')
    await pg.evaluate("location.hash='#carnet'"); await pg.wait_for_timeout(200); await pg.click('a[href=\"#infos\"]'); await pg.wait_for_timeout(200); await pg.click('[data-retour]'); await pg.wait_for_timeout(200); verif(await pg.evaluate('location.hash')=='#carnet','« Avant de partir » ramène d’où l’on vient'); verif(propres(pg)==[],'aucune erreur '+str(propres(pg))); await b.close()
async def partie1(p):
    print('Hors de France'); 
    async def etranger(route,u,q):
        if u.hostname=='geo.api.gouv.fr': await js(route,[]); return True
    b,c,pg=await neuf(p,etranger); await pg.wait_for_timeout(700); await pg.mouse.click(195,430); await pg.wait_for_selector('.reponse[data-e=inconnu]'); await pg.wait_for_timeout(500); t=await pg.inner_text('#feuille'); verif('Hors de France' in t and 'Pas ici' not in t and 'Lecture du lieu' not in t and 'L’endroit' not in t,'pas de réponse inventée'); await pg.screenshot(path=OUT+'/50-etranger.png'); verif(propres(pg)==[],'aucune erreur'); await b.close()
async def partie2(p):
    print('Services muets')
    async def sans(route,u,q):
        if u.hostname in('data.geopf.fr','s3.amazonaws.com'): await route.abort(); return True
    b,c,pg=await neuf(p,sans); await pg.wait_for_timeout(500); await pg.mouse.click(195,430); await pg.wait_for_function("/On ne sait pas/.test(document.querySelector('#feuille').innerText)",timeout=9000); t=await pg.inner_text('#feuille'); verif('Un instant' not in t and 'réessayer' in t,'sans cartes, la fiche le dit au lieu d’attendre'); await b.close()
    async def pendu(route,u,q):
        if u.hostname=='data.geopf.fr' and 'wmts' in u.path and 'FOREST' in q['LAYER'][0]: await asyncio.sleep(60); return True
    b,c,pg=await neuf(p,pendu); await pg.wait_for_timeout(500); await pg.mouse.click(195,430); t0=asyncio.get_event_loop().time(); await pg.wait_for_function("/On ne sait pas/.test(document.querySelector('#feuille').innerText)",timeout=40000); verif(True,f'service qui ne répond jamais : abandon après {asyncio.get_event_loop().time()-t0:.0f} s'); await b.close()
async def partie2b(p):
    print('Services lents')
    async def brgm(route,u,q):
        if 'brgm' in u.hostname: await asyncio.sleep(9)
    b,c,pg=await neuf(p,brgm); await pg.wait_for_timeout(500); await pg.evaluate("document.querySelector('#espece').click();document.querySelector('[data-espece=cepe-pins]').click()"); await pg.mouse.click(195,430); await pg.wait_for_selector('.reponse:not([data-e=attente])',timeout=7800); t=await pg.inner_text('.reponse'); verif(await pg.locator('.raisons .signe.attente').count()>=1,'sous-sol lent : on répond sans lui après six secondes ('+t.replace(chr(10),' ').strip()+')'); await pg.wait_for_function("!document.querySelector('.raisons .signe.attente')",timeout=9000); verif('Calcaire' in await pg.inner_text('.raisons'),'puis la fiche se complète'); await b.close()
    async def meteo(route,u,q):
        if 'open-meteo' in u.hostname: await asyncio.sleep(60); return True
    b,c,pg=await neuf(p,meteo); await pg.wait_for_timeout(500); await pg.mouse.click(195,430); await pg.wait_for_selector('.reponse:not([data-e=attente])',timeout=7800); verif('la météo ne répond pas' in await pg.inner_text('.reponse'),'météo muette : la réponse porte sur l’endroit'); await b.close()
async def partie3(p):
    print('Alertes'); etat={'vide':True}
    async def vide(route,u,q):
        if u.hostname=='api.inaturalist.org' and 'histogram' not in u.path and 'radius' in q and etat['vide']: await js(route,{'total_results':0,'results':[]}); return True
    b,c,pg=await neuf(p,vide,'#alertes'); await pg.wait_for_timeout(900); verif('Aucune trouvaille' in await pg.inner_text('#page'),'zone vide'); etat['vide']=False; await pg.evaluate("location.hash='#carte'"); await pg.reload(); await pg.wait_for_timeout(1500); verif((await pg.inner_text('.badge')).strip()!='','première trouvaille d’une zone vide : pastille affichée'); await b.close()
    async def lent(route,u,q):
        if u.hostname=='api.inaturalist.org' and 'histogram' not in u.path and q.get('radius')==['50']: await asyncio.sleep(1.6); await js(route,{'total_results':999,'results':[]}); return True
    b,c,pg=await neuf(p,lent,'#alertes'); await pg.click('.reglages summary'); await pg.click('[data-rayon=\"10\"]'); await pg.wait_for_timeout(2600); t=await pg.inner_text('#page'); verif('Aucune trouvaille' not in t and 'Coulemelle' in t,'rayon changé pendant la lecture : la bonne réponse reste affichée'); await b.close()
async def partie4(p):
    print('Sortie : réseau lent pendant la saisie'); vus=[]
    async def tardif(route,u,q):
        if 'open-meteo' in u.hostname and 'start_date' in q:
            fin=q['end_date'][0]; vus.append(fin); await asyncio.sleep(2.2 if len(vus)<2 else .3); d=faux.serie(900,14,1,-26,1); d['precipitation_sum'][-1]=float(fin[-2:]); await js(route,{'daily':d}); return True
        if u.hostname=='geo.api.gouv.fr': await asyncio.sleep(1.5)
    b,c,pg=await neuf(p,tardif,'#carnet'); await pg.click('[data-ajouter]'); await pg.wait_for_selector('#s-titre'); await pg.fill('#s-jour','2026-10-11'); await pg.click('#f-trouvaille button'); await pg.wait_for_timeout(200); await pg.click('[data-placer=\"0\"]'); await pg.wait_for_timeout(500); bx=await pg.locator('#mini-carte').bounding_box(); await pg.mouse.click(bx['x']+150,bx['y']+110); await pg.wait_for_timeout(250)
    await pg.fill('#s-jour','2026-10-23'); await pg.click('#s-note'); await pg.keyboard.type('Je tape pendant que la météo arrive',delay=70); await pg.wait_for_timeout(1500)
    verif(await pg.input_value('#s-note')=='Je tape pendant que la météo arrive' and await pg.evaluate("document.activeElement.id")=='s-note','texte et curseur intacts quand la météo arrive'); t=await pg.inner_text('#s-meteo'); verif('23\u00a0mm' in t or '23 mm' in t,'météo de la bonne date : '+t[:60]); verif(await pg.input_value('#s-titre')=='Saint-Pierre-de-Chartreuse','titre rempli avec la commune'); await b.close()
async def partie5(p):
    print('Mémoire du téléphone en panne'); b,c,pg=await ouvrir(p); await pg.add_init_script("IDBFactory.prototype.open=function(){return {}}"); await pg.goto(URL); await pg.wait_for_selector('#accueil[open]',timeout=5000); verif(True,'l’app démarre même si le carnet ne répond pas'); await b.close()
    b,c,pg=await ouvrir(p); await pg.add_init_script("IDBObjectStore.prototype.put=function(){throw new DOMException('plein','QuotaExceededError')}"); await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(500); await pg.mouse.click(195,430); await pg.wait_for_selector('.raisons'); await pg.click('[data-action=garder-coin]'); await pg.wait_for_timeout(300); verif('refuse d’enregistrer' in await pg.inner_text('#annonce') and await pg.locator('[data-action=garder-coin]').is_enabled(),'mémoire pleine : l’app le dit'); await b.close()
    b,c,pg=await ouvrir(p); await pg.add_init_script("const o=IDBDatabase.prototype.transaction;let n=0;IDBDatabase.prototype.transaction=function(...a){if(++n===6)throw new DOMException('perdue','InvalidStateError');return o.apply(this,a)}"); await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(500)
    for k in range(3): await pg.mouse.click(120+40*k,300+30*k); await pg.wait_for_selector('.raisons'); await pg.click('[data-action=garder-coin]'); await pg.wait_for_selector('#coin-note'); await pg.click('#feuille .fermer'); await pg.wait_for_timeout(200)
    verif(len(await base(pg,'coins'))==3,'connexion coupée puis rouverte : rien n’est perdu'); await b.close()
async def partie6(p):
    print('Sortie en direct'); b,c,pg=await neuf(p,None,'#carnet'); await pg.click('[data-demarrer]'); await pg.wait_for_timeout(400); verif('se verrouille' in await pg.inner_text('#annonce'),'l’app prévient de rester à l’écran')
    for k in range(1,4): await c.set_geolocation({'latitude':45.3352+k*.0006,'longitude':5.7913,'accuracy':8}); await pg.wait_for_timeout(250)
    await pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(300); n=len((await base(pg,'divers'))[0]['trace']); verif(n==4,f'trace enregistrée quand l’app passe en arrière-plan ({n} points)'); await b.close()
async def partie7(p):
    print('Page de contrôle'); b,c,pg=await neuf(p,None,'#infos'); await pg.click('a[href=\"#controle\"]'); await pg.wait_for_function("/Tout marche|souci/.test(document.querySelector('#bilan')?.textContent)",timeout=30000); print('   ',await pg.inner_text('#bilan')); print('    ratés :',await pg.evaluate("[...document.querySelectorAll('.controle [data-ok=false]')].map(e=>e.innerText.replace(/\\n/g,' '))")); await pg.screenshot(path=OUT+'/51-controle.png'); verif(await pg.locator('.controle [data-ok]').count()==15,'quinze points essayés'); await pg.click('[data-comparer]'); await pg.wait_for_function("/Trop peu/.test(document.querySelector('#verite').textContent)",timeout=60000); verif('au moins 30' in await pg.inner_text('#verite'),'quatre trouvailles : trop peu pour juger la carte'); await b.close()
async def main():
    async with async_playwright() as p:
        for f in [partie0,partie1,partie2,partie2b,partie3,partie4,partie5,partie6,partie7]:
            if not BILAN: await f(p); continue
            try: await f(p)
            except Exception as e: print('  ARRÊT', str(e).split('\n')[0][:150])
        print(ok,'vérifications')
asyncio.run(main())
