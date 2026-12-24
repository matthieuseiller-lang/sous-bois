# Un téléphone qui a déjà l'ancienne version : la nouvelle arrive, et le carnet (photos comprises) est toujours là.
import asyncio, sys, os, io, subprocess, time
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
from PIL import Image
import re
NUM=re.search(r"sous-bois-v(\d+)",open(sys.argv[1]+'/sw.js').read())[1]; ANNONCE=int(NUM)>=5 # avant la v5, l'annonce pouvait être ratée quand la mise à jour allait trop vite
async def main():
    ancienne, nouvelle = sys.argv[1], sys.argv[2]; os.path.islink('/tmp/site') and os.unlink('/tmp/site'); os.symlink(ancienne,'/tmp/site'); s=subprocess.Popen([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'serveur_site.py')]); time.sleep(1)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris'); await c.route('**/*',faux.router); pg=await c.new_page(); err=[]; pg.on('pageerror',lambda e: err.append(str(e))); U='http://localhost:8775/'; v="caches.keys().then(k=>k.filter(x=>x.startsWith('sous-bois-v')).join())"
            await pg.goto(U); await pg.click('#accueil button'); await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_timeout(1200); print('avant :',await pg.evaluate(v))
            await pg.evaluate("location.hash='#carnet'"); await pg.click('[data-ajouter]'); await pg.wait_for_selector('#s-photos',state='attached'); im=io.BytesIO(); Image.new('RGB',(900,600),(40,120,60)).save(im,'JPEG'); await pg.set_input_files('#s-photos',{'name':'a.jpg','mimeType':'image/jpeg','buffer':im.getvalue()}); await pg.wait_for_function("document.querySelectorAll('.album img').length===1"); await pg.fill('#s-note','Notée avec l’ancienne version'); await pg.wait_for_timeout(700)
            os.unlink('/tmp/site'); os.symlink(nouvelle,'/tmp/site'); await pg.reload(); 
            for _ in range(60):
                if await pg.evaluate(v)!='sous-bois-v'+NUM: break
                await pg.wait_for_timeout(200)
            await pg.wait_for_timeout(600); print('annonce :',repr(await pg.inner_text('#annonce'))); assert not ANNONCE or 'Nouvelle version' in await pg.inner_text('#annonce')
            if ANNONCE: await pg.click('#annonce button')
            else: await pg.reload()
            await pg.wait_for_timeout(2000); print('après :',await pg.evaluate(v))
            await pg.wait_for_function("[...document.querySelectorAll('.album img')].filter(i=>i.naturalWidth).length===1",timeout=8000); print('note :',await pg.input_value('#s-note'),'| photo affichée | erreurs',err); assert await pg.input_value('#s-note')=='Notée avec l’ancienne version' and not err
            await pg.evaluate("location.hash='#infos'"); await pg.wait_for_timeout(400); assert '01 45 42 59 59' in (await pg.inner_text('#page')).replace('\u00a0',' '); print('nouvelle page « Avant de partir » servie'); await b.close()
    finally: s.kill()
asyncio.run(main())
