# La réponse donnée pour un lieu dans treize situations, un 10 octobre : la bonne, la moyenne, la mauvaise, et toutes les pannes.
import asyncio, sys, re
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
from PIL import Image
CAS = """[
 ['oui','girolle',{alt:900,for:'hetre',ro:'granite',expo:20,pente:12,pluie:4.2,t:15}],
 ['moyen moment','cepe-bordeaux',{alt:1200,for:'sapinepicea',ro:'granite',expo:20,pente:12,pluie:1.9,t:9.9}],
 ['moyen coin','cepe-bordeaux',{alt:1200,for:'feuillus',ro:'calcaire',expo:200,pente:22,pluie:3.6,t:13}],
 ['attendre froid','cepe-ete',{alt:700,for:'chenes',ro:'granite',expo:180,pente:8,pluie:3.6,t:6}],
 ['non arbres','cepe-bordeaux',{alt:1200,for:'peuplier',ro:'granite',expo:20,pente:12,pluie:3.6,t:13}],
 ['non altitude','girolle',{alt:1980,for:'conif',ro:'granite',expo:20,pente:12,pluie:3.6,t:13}],
 ['truffe','truffe-bourgogne',{alt:600,for:'chenes',ro:'calcaire',expo:180,pente:6,pluie:3,t:13}],
 ['neige','cepe-bordeaux',{alt:1200,for:'sapinepicea',ro:'granite',expo:20,pente:12,pluie:3.6,t:13,neige:.24}],
 ['sans météo','cepe-bordeaux',{alt:1200,for:'sapinepicea',ro:'granite',expo:20,pente:12,sans:'meteo'}],
 ['lecture','cepe-bordeaux',{alt:1200,for:'sapinepicea',ro:'granite',expo:20,pente:12,sans:'encore'}],
 ['tout début','cepe-bordeaux',{vide:1}],
 ['sans forêt','cepe-bordeaux',{alt:1200,panne:1}],
 ['étranger','cepe-bordeaux',{alt:1200,for:'hors',ro:'inconnue',expo:20,pente:12,pluie:3.6,t:13,dehors:1}]
]"""
async def main():
    async with async_playwright() as p:
        b,c,pg = await ouvrir(p, sombre='sombre' in sys.argv); await pg.clock.install(time='2026-10-10T10:00:00'); await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(700)
        res = await pg.evaluate("""async cas=>{const L=await import('./js/lieu.js'),O=await import('./js/outils.js');const f=document.querySelector('#feuille'),k=f.querySelector('.contenu');window.__cas=[];
          for(const [nom,esp,o] of cas){O.etat.espece=esp;const jours=[],t=[],pl=[];for(let i=-32;i<=9;i++){const d=new Date(2026,9,10+i);jours.push(O.jourLocal(d));t.push((o.t??0)+Math.sin(i)*1.5);pl.push(i%3===0?(o.pluie??0)*3:0)}
            const met=o.sans==='meteo'?false:o.sans==='encore'?null:{jours,t,p:pl,aujourdhui:32,neige:o.neige||0};
            const l=o.vide?{lat:45.3,lon:5.8,commune:null,relief:null,foret:null,roche:null,soleil:null,meteo:null,deja:null,manque:[]}:{lat:45.3,lon:5.8,commune:o.dehors?false:{nom:'Chamrousse',departement:'Isère'},relief:{altitude:o.alt,pente:o.pente||5,exposition:o.expo||0},foret:o.panne?false:{peuplement:o.for,lisiere:false},roche:o.ro||null,soleil:{aujourdhui:340,octobre:420,reliefCompris:true},meteo:met,deja:{girolle:4,'cepe-bordeaux':9},manque:o.panne?['la forêt']:o.sans==='meteo'?['la météo']:[]};
            window.__cas.push([nom,L.rendre(l)])}
          return window.__cas.map(c=>{const d=document.createElement('div');d.innerHTML=c[1];return c[0].padEnd(16)+' | '+d.querySelector('.reponse .mot').textContent+' | '+d.querySelector('.reponse p:last-child').textContent+' | '+(d.querySelector('.suite')?.textContent||'')+' | '+[...d.querySelectorAll('.autres li')].map(x=>x.innerText.replace(/\\n/g,' ')).join(', ')})}""", await pg.evaluate(CAS))
        attendu=['On y va','À tenter','À tenter','Pas maintenant','Pas ici','Pas ici','On y va','Pas maintenant','À tenter','Un instant…','Un instant…','On ne sait pas','Hors de France']
        for r,titre in zip(res,attendu): assert r.split(' | ')[1]==titre, r+' : attendu '+titre
        print('\n'.join(re.sub(r'\s+',' ',r) for r in res)); print(len(res),'situations conformes'); ims=[]
        await pg.evaluate("document.querySelector('#feuille').hidden=false;document.querySelector('#feuille').style.maxHeight='none';document.querySelector('#feuille').style.animation='none'"); await pg.set_viewport_size({'width':390,'height':1500})
        for i in range(len(res)):
            await pg.evaluate("i=>{document.querySelector('#feuille .contenu').innerHTML=window.__cas[i][1]}", i); await pg.wait_for_timeout(120); el=pg.locator('#feuille'); f=f'{OUT}/etat-{i}.png'; await el.screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
        for nom, lot in (('etats-1',ims[:4]),('etats-2',ims[4:8]),('etats-3',ims[8:])):
            pl=Image.new('RGB',(sum(i.width for i in lot)+20*(len(lot)-1),max(i.height for i in lot)),'#777'); x=0
            for i in lot: pl.paste(i,(x,0)); x+=i.width+20
            pl.resize((pl.width//2,pl.height//2)).save(f'{OUT}/{nom}.png')
        print(pg.erreurs); await b.close()
asyncio.run(main())
