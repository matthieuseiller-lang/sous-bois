# La comparaison est-elle juste ? Trouvailles au hasard : environ 50 sur 100. Trouvailles placées dans les zones orange : nettement plus.
import asyncio, sys, json, random
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
from urllib.parse import urlparse
random.seed(4)
def obs(pts): return {'total_results':len(pts),'results':[{'id':5000+i,'taxon':{'name':n},'location':f'{a:.5f},{o:.5f}','observed_on':'2026-10-03','positional_accuracy':10,'obscured':False,'quality_grade':'research','user':{'login':'x'},'photos':[]} for i,(a,o,n) in enumerate(pts)]}
async def main():
    async with async_playwright() as p:
        b,c,pg = await ouvrir(p); etat={'pts':[]}
        async def r(route):
            if urlparse(route.request.url).hostname=='api.inaturalist.org': return await route.fulfill(status=200,body=json.dumps(obs(etat['pts'])),headers={'access-control-allow-origin':'*','content-type':'application/json'})
            await faux.router(route)
        await c.unroute('**/*'); await c.route('**/*',r); await pg.goto(URL); await pg.click('#accueil button')
        tous=[(45.2+.12*random.random(),5.6+.2*random.random(),n) for n in ('Boletus edulis','Craterellus tubaeformis','Hydnum repandum') for _ in range(130)]
        etat['pts']=tous; f="import('./js/controle.js').then(m=>m.comparer()).then(r=>r.total)"
        t=await pg.evaluate(f); print('au hasard :', round(t['n']), 'trouvailles,', round(100*t['gagne']/t['n']), 'sur 100, orange', round(100*t['orange']/t['n']), '% contre', round(100*t['voisins']/t['n']), '%'); assert 43<100*t['gagne']/t['n']<57
        notes=await pg.evaluate("""async pts=>{const B=await import('./js/biotope.js'),S=await import('./js/sources.js'),E=await import('./js/especes.js');const o=[];for(const [a,l,n] of pts){const e=E.especeDepuisNom(n),r=await S.lireRelief(a,l),f=await S.lireForet(a,l),g=await S.lireRoche(a,l);o.push(B.noterLieu(e,{altitude:r.altitude,pente:r.pente,exposition:r.exposition,peuplement:f.peuplement,lisiere:f.lisiere,roche:g},9).total)}return o}""",tous)
        etat['pts']=[x for x,n in zip(tous,notes) if n>=.5]; t=await pg.evaluate(f); print('dans les bonnes zones :', round(t['n']), 'trouvailles,', round(100*t['gagne']/t['n']), 'sur 100, orange', round(100*t['orange']/t['n']), '% contre', round(100*t['voisins']/t['n']), '%'); assert t['gagne']/t['n']>.6 and t['orange']/t['n']>.9; print(pg.erreurs); await b.close()
asyncio.run(main())
