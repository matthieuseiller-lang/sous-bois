import asyncio, sys
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
async def main():
    async with async_playwright() as p:
        # Emporter une zone, puis couper tout le réseau
        b = await p.chromium.launch(); c = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='fr-FR', timezone_id='Europe/Paris')
        await c.route('**/*', faux.router); pg = await c.new_page(); err=[]; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(2500)
        print('service worker actif :', await pg.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)"))
        print('fichiers gardés :', await pg.evaluate("caches.keys().then(l=>caches.open(l.find(k=>k.startsWith('sous-bois-v')))).then(c=>c.keys()).then(k=>k.length)"))
        await pg.click('#b-couches'); await pg.click('[data-emporter]'); await pg.wait_for_function("/enregistrée|incomplète|grande/.test(document.querySelector('#annonce').textContent)", timeout=90000)
        print('annonce :', await pg.inner_text('#annonce'), '| tuiles :', await pg.evaluate("caches.open('sous-bois-zones').then(c=>c.keys()).then(k=>k.length)"))
        await pg.click('#feuille .fermer'); await c.unroute('**/*'); await c.route('**/*', lambda r: r.abort()); await c.set_offline(True)
        await pg.reload(); await pg.wait_for_timeout(3500)
        n = await pg.evaluate("[...document.querySelectorAll('.leaflet-tile-pane img, #carte .leaflet-tile')].filter(t=>t.complete&&t.naturalWidth).length"); z = await pg.evaluate("document.querySelectorAll('.zones canvas, canvas.leaflet-tile-loaded').length")
        print('hors ligne, tuiles IGN affichées :', n, '| tuiles de zones :', z, '| espèce :', (await pg.inner_text('#espece')).split('\n')[0])
        await pg.mouse.click(195,430); await pg.wait_for_timeout(4000); t = await pg.inner_text('#feuille'); print('fiche hors ligne :', 'L’endroit' in t, 'Pas de réseau pour' in t, '| réponse :', (await pg.inner_text('.reponse')).replace(chr(10),' / ')); await pg.screenshot(path=OUT+'/40-hors-ligne.png'); print('erreurs', err); await b.close()
        # Sombre
        b,c,pg = await ouvrir(p, sombre=True); await pg.goto(URL); await pg.wait_for_timeout(900); await pg.click('#accueil button'); await pg.wait_for_timeout(900); await pg.mouse.click(195,430); await pg.wait_for_timeout(2200); await pg.screenshot(path=OUT+'/41-sombre-lieu.png')
        for h,f in [('especes','42-sombre-especes'),('fiche-trompette','43-sombre-fiche'),('alertes','44-sombre-alertes')]: await pg.evaluate(f"location.hash='#{h}'"); await pg.wait_for_timeout(1300); await pg.screenshot(path=OUT+f'/{f}.png')
        print('sombre', pg.erreurs); await b.close()
        # Grand écran
        b,c,pg = await ouvrir(p, large=True); await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(900); await pg.mouse.click(560,400); await pg.wait_for_timeout(2200); await pg.screenshot(path=OUT+'/45-large-carte.png'); await pg.click('#onglets a[href="#especes"]'); await pg.wait_for_timeout(1300); await pg.screenshot(path=OUT+'/46-large-especes.png'); print('large', pg.erreurs); await b.close()
        # Petit écran : rien ne déborde
        b = await p.chromium.launch(); c = await b.new_context(viewport={'width':340,'height':660}, is_mobile=True, has_touch=True, locale='fr-FR', service_workers='block'); await c.route('**/*', faux.router); pg = await c.new_page(); await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(800); await pg.mouse.click(150,300); await pg.wait_for_timeout(2200)
        deb="(()=>{const r=[];const l=innerWidth+1;document.querySelectorAll('#feuille *,#page *,#onglets *,#espece *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&b.right>l&&!e.closest('.bande,.filtres,svg,.leaflet-container'))r.push((e.className||e.tagName)+' '+Math.round(b.right))});return r.slice(0,6)})()"
        print('340 px, lieu :', await pg.evaluate(deb)); await pg.screenshot(path=OUT+'/47-petit.png')
        for h in ['especes','fiche-morille-conique','alertes','carnet','infos']: await pg.evaluate(f"location.hash='#{h}'"); await pg.wait_for_timeout(700); print('340 px,',h,':', await pg.evaluate(deb))
        await b.close()
asyncio.run(main())
