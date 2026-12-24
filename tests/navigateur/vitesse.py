# Mesure des blocages (tâches de plus de 50 ms) avec un processeur ralenti 4 fois, proche d'un téléphone milieu de gamme.
import asyncio, sys
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
OBS="""window.__t=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__t.push(Math.round(e.duration)))).observe({type:'longtask',buffered:true});"""
async def main(ralenti=4):
    async with async_playwright() as p:
        b,c,pg = await ouvrir(p); await pg.add_init_script(OBS)
        cdp = await c.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate',{'rate':ralenti})
        async def bloc(nom, action, attente=1800):
            await pg.evaluate("window.__t.length=0"); await action(); await pg.wait_for_timeout(attente); t=await pg.evaluate("window.__t"); print(f"{nom:<38} pire blocage {max(t,default=0):>5} ms   total {sum(t):>5} ms   ({len(t)})")
        await pg.goto(URL); await pg.wait_for_selector('#accueil[open]'); print('affichage prêt en', await pg.evaluate("Math.round(performance.now())"), 'ms'); await pg.wait_for_timeout(2500); t=await pg.evaluate("window.__t"); print(f"{'démarrage':<38} pire blocage {max(t,default=0):>5} ms   total {sum(t):>5} ms   ({len(t)})")
        await pg.click('#accueil button')
        async def glisser():
            for k in range(3):
                await pg.mouse.move(200,560); await pg.mouse.down()
                for i in range(12): await pg.mouse.move(200-i*9,560-i*22); await pg.wait_for_timeout(16)
                await pg.mouse.up(); await pg.wait_for_timeout(250)
        await bloc('déplacer la carte', glisser, 2500)
        async def espece(i): await pg.click('#espece'); await pg.click(f'[data-espece="{i}"]')
        await bloc('changer d’espèce', lambda: espece('girolle'))
        await bloc('changer encore', lambda: espece('cepe-bordeaux'))
        async def zoom(): await pg.evaluate("document.querySelector('#carte').dispatchEvent(new WheelEvent('wheel',{deltaY:-240,clientX:195,clientY:420,bubbles:true,cancelable:true}))")
        await bloc('zoomer', zoom, 2500)
        await bloc('toucher un lieu', lambda: pg.mouse.click(195,430), 3000)
        await bloc('fermer la feuille', lambda: pg.click('#feuille .fermer'), 500)
        for h in ['especes','fiche-truffe-noire','alertes','carnet','carte']: await bloc('page '+h, lambda h=h: pg.click(f'#onglets a[href="#{h}"]') if '-' not in h else pg.evaluate(f"location.hash='#{h}'"), 1300)
        print('erreurs', pg.erreurs); await b.close()
asyncio.run(main())
