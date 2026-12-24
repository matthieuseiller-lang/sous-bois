import asyncio, sys, json
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import faux
from playwright.async_api import async_playwright
OUT=__import__('os').path.join(__import__('tempfile').gettempdir(),'sous-bois-vues')
import os; os.makedirs(OUT,exist_ok=True)
async def ouvrir(p, sombre=False, large=False, **kw):
    b = await p.chromium.launch(args=['--use-gl=swiftshader'])
    c = await b.new_context(viewport={'width':1280,'height':800} if large else {'width':390,'height':844}, device_scale_factor=1 if large else 2, is_mobile=not large, has_touch=not large, color_scheme='dark' if sombre else 'light', locale='fr-FR', timezone_id='Europe/Paris', service_workers='block', geolocation={'latitude':45.3352,'longitude':5.7913,'accuracy':8}, permissions=['geolocation'], **kw)
    await c.route('**/*', faux.router)
    pg = await c.new_page(); pg.erreurs=[]
    pg.on('pageerror', lambda e: pg.erreurs.append('PAGE '+str(e)))
    pg.on('console', lambda m: pg.erreurs.append('CONSOLE '+m.text) if m.type=='error' else None)
    return b, c, pg
URL=os.environ.get('SB_URL','http://localhost:8770/')
