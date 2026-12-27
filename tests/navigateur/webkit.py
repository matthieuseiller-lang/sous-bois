# Passe l'app dans WebKit, le moteur de Safari (WebKitGTK), avec les faux services.
import os, sys, time, json, io, math, datetime as dt, tempfile
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.common.action_chains import ActionChains
from selenium.webdriver.support.ui import WebDriverWait
URL=os.environ.get('SB_URL','http://localhost:8771/'); OUT=__import__('os').path.join(__import__('tempfile').gettempdir(),'sous-bois-vues'); ok=0; rate=0
def verif(c,m):
    global ok,rate
    if c: ok+=1; print('  ok',m)
    else: rate+=1; print('  RATÉ',m)
o=Options(); o.binary_location='/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation')
d=webdriver.WebKitGTK(options=o,service=Service('/usr/bin/WebKitWebDriver')); d.set_script_timeout(40)
js=d.execute_script; S=lambda q: d.find_element(By.CSS_SELECTOR,q); attendre=lambda f,t=12: WebDriverWait(d,t,.1).until(lambda _: f())
def clic(q): js("document.querySelector(arguments[0]).click()",q)
os.makedirs(OUT,exist_ok=True)
try:
    d.set_window_size(430,900); d.get(URL); print(js('return navigator.userAgent')); print('fenêtre',js('return innerWidth+" x "+innerHeight'))
    js("window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push('promesse : '+(e.reason?.message||e.reason)))")
    attendre(lambda: js("return !!document.querySelector('#accueil[open]')")); verif(True,'démarrage'); clic('#accueil button'); time.sleep(2.5)
    verif(js("return document.querySelectorAll('.leaflet-tile-loaded').length")>8,'carte affichée'); verif(js("return [...document.querySelectorAll('canvas.leaflet-tile')].filter(c=>{const d=c.getContext('2d').getImageData(0,0,256,256).data;for(let i=3;i<d.length;i+=4)if(d[i])return true}).length")>2,'zones favorables peintes'); d.save_screenshot(OUT+'/60-webkit-carte.png')
    c=S('#carte'); ActionChains(d).move_to_element_with_offset(c,0,-40).click().perform(); attendre(lambda: js("return !!document.querySelector('.reponse:not([data-e=attente])')")); time.sleep(.6); d.save_screenshot(OUT+'/61-webkit-lieu.png'); clic('#feuille .plus summary'); time.sleep(.2); t=js("return document.querySelector('#feuille').innerText"); verif(all(m in t for m in ['L’endroit','Arbres','Altitude','Soleil direct','La pluie, jour par jour','Saint-Pierre-de-Chartreuse']),'fiche d’un lieu complète'); d.save_screenshot(OUT+'/61-webkit-details.png')
    clic('[data-action=garder-coin]'); attendre(lambda: js("return !!document.querySelector('#coin-note')")); S('#coin-note').click(); S('#coin-note').send_keys('Sous le gros sapin'); clic('#feuille .fermer'); time.sleep(.7)
    lire="const f=arguments[arguments.length-1];const r=indexedDB.open('sousbois');r.onsuccess=()=>{const q=r.result.transaction(arguments[0]).objectStore(arguments[0]).getAll();q.onsuccess=()=>{r.result.close();f(q.result.map(o=>({...o,grande:o.grande?.size??o.grande?.byteLength,mini:0})))}}"
    verif(d.execute_async_script(lire,'coins')[0]['note']=='Sous le gros sapin','note d’un coin gardée en fermant la feuille')
    ActionChains(d).move_to_element_with_offset(c,-60,-150).double_click().perform(); time.sleep(.9); verif(js("return document.querySelector('#feuille').hidden"),'double appui : pas de fiche ouverte')
    clic('#espece'); time.sleep(.3); d.save_screenshot(OUT+'/62-webkit-choix.png'); clic('[data-espece=girolle]'); time.sleep(.8); verif('Girolle' in js("return document.querySelector('#espece').innerText"),'changement d’espèce')
    for h in ['especes','fiche-morille-commune','alertes','infos']: js(f"location.hash='#{h}'"); time.sleep(1.3); d.save_screenshot(OUT+f'/63-webkit-{h}.png'); verif(len(S('#page').text)>300,'page '+h)
    js("location.hash='#carnet'"); time.sleep(.5); p0=dt.datetime(2026,10,12,8,12); pts=''.join(f'<trkpt lat="{45.32+.012*math.sin(i/38):.6f}" lon="{5.78+.016*i/240:.6f}"><ele>{980+190*math.sin(i/76):.1f}</ele><time>{(p0+dt.timedelta(seconds=45*i)).isoformat()}Z</time></trkpt>' for i in range(240))
    g=tempfile.NamedTemporaryFile('w',suffix='.gpx',delete=False); g.write('<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Tour du col</name><trkseg>'+pts+'</trkseg></trk></gpx>'); g.close()
    js("document.querySelector('#fichier-gpx').hidden=false"); S('#fichier-gpx').send_keys(g.name); attendre(lambda: js("return !!document.querySelector('.mesures')")); time.sleep(1); t=S('#page').text; verif(js("return document.querySelector('#s-titre').value")=='Tour du col' and 'distance' in t and 'Les semaines d’avant' in t,'trace GPX importée, avec sa météo')
    from PIL import Image; im=tempfile.NamedTemporaryFile(suffix='.jpg',delete=False); Image.effect_noise((2400,1800),60).convert('RGB').save(im.name,'JPEG'); js("document.querySelector('#s-photos').hidden=false"); S('#s-photos').send_keys(im.name); attendre(lambda: js("return [...document.querySelectorAll('.album img')].filter(i=>i.naturalWidth).length")==1,20); ph=d.execute_async_script(lire,'photos'); verif(ph[0]['grande']>50000,f"photo réduite et gardée ({ph[0]['grande']//1000} ko)")
    S('#s-note').send_keys('Sol encore sec.'); time.sleep(.8); d.save_screenshot(OUT+'/64-webkit-sortie.png'); d.refresh(); js("window.__e=[]"); time.sleep(2); verif(js("return document.querySelector('#s-note')?.value")=='Sol encore sec.' and js("return document.querySelectorAll('.album img').length")==1,'sortie retrouvée après rechargement')
    js("location.hash='#controle'"); attendre(lambda: js("return /Tout marche|souci/.test(document.querySelector('#bilan')?.textContent||'')"),40); print('   ',S('#bilan').text); print('    ',js("return [...document.querySelectorAll('.controle li')].map(e=>e.innerText.replace(/\\n/g,' ')).join(' | ')")); d.save_screenshot(OUT+'/65-webkit-controle.png'); verif(js("return document.querySelectorAll('.controle [data-ok=false]').length")==0,'page de contrôle : tout répond')
    print('service worker :',d.execute_async_script("const f=arguments[0];navigator.serviceWorker?navigator.serviceWorker.ready.then(r=>f(!!r.active)):f('absent')")); e=js('return window.__e'); verif(not e,'aucune erreur de code '+str(e))
finally:
    print(ok,'réussies,',rate,'ratées'); d.quit()
