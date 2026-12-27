import asyncio, sys, json, io, math, datetime as dt
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from essai import *
from PIL import Image
ok=0
def verif(c, m):
    global ok
    if not c: raise AssertionError(m)
    ok+=1; print('  ok', m)
def gpx(jour):
    t0=dt.datetime.fromisoformat(jour+'T08:12:00+00:00'); p=[]
    for i in range(240): p.append(f'<trkpt lat="{45.32+.012*math.sin(i/38):.6f}" lon="{5.78+.016*i/240+.004*math.cos(i/15):.6f}"><ele>{980+190*math.sin(i/76):.1f}</ele><time>{(t0+dt.timedelta(seconds=45*i)).isoformat().replace("+00:00","Z")}</time></trkpt>')
    return '<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Forêt des &lt;Coulmes&gt; &amp; col</name><trkseg>'+''.join(p)+'</trkseg></trk></gpx>'
async def main():
    async with async_playwright() as p:
        b,c,pg = await ouvrir(p, accept_downloads=True)
        await pg.goto(URL); await pg.click('#accueil button'); await pg.wait_for_timeout(1200)
        print('Carte et lieu')
        verif('Chanterelle en tube' in await pg.inner_text('#espece'), 'espèce de saison proposée au départ')
        await pg.mouse.click(195,430); await pg.wait_for_selector('.reponse:not([data-e=attente])'); await pg.wait_for_selector('.autres'); t=await pg.inner_text('#feuille'); verif('Pluie des 26' not in t and 'Position' not in t,'les mesures exactes restent rangées'); await pg.click('#feuille .plus summary')
        t=await pg.inner_text('#feuille'); verif('Saint-Pierre-de-Chartreuse' in t and '45,3' in t, 'commune et coordonnées')
        for m in ['L’endroit','Arbres','Altitude','Sol','Versant','Le moment','Saison','Pluie','Température','Autres champignons ici','Soleil direct','Sous-sol','Trouvailles connues à 5\u00a0km','La pluie, jour par jour']: verif(m in t, 'bloc '+m)
        verif('Lecture' not in t and 'réessayer' not in t, 'tout est lu')
        await pg.click('.autres button >> nth=0'); await pg.wait_for_timeout(250); verif(await pg.locator('#feuille .plus[open]').count()==1 and await pg.locator('.reponse').count()==1,'autre espèce au même endroit, le détail reste ouvert'); await pg.evaluate("document.querySelector('#espece').click();document.querySelector('[data-espece=chanterelle-tube]').click()"); await pg.mouse.click(195,430); await pg.wait_for_selector('.reponse:not([data-e=attente])')
        await pg.click('[data-action=garder-coin]'); await pg.wait_for_selector('#coin-nom'); await pg.fill('#coin-nom','Le grand <b>épicéa</b>'); await pg.select_option('#coin-espece','cepe-bordeaux'); await pg.fill('#coin-note','Derrière la barrière'); await pg.press('#coin-note','Tab'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'/20-coin.png'); await pg.click('#feuille .fermer')
        verif(await pg.locator('.coin').count()==1, 'coin affiché sur la carte')
        print('Calques, recherche, choix')
        await pg.click('#b-couches'); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+'/21-calques.png')
        await pg.click('[data-calque=foret]'); await pg.click('[data-calque=historique]'); await pg.wait_for_timeout(1200); verif(await pg.locator('.leaflet-historique-pane path').count()>=1, 'relevés historiques affichés')
        await pg.click('[data-fond=photo]'); await pg.click('[data-fond=plan]'); await pg.click('[data-calque=foret]'); await pg.click('[data-calque=historique]'); await pg.click('#feuille .fermer')
        await pg.click('#b-recherche'); await pg.fill('#recherche','col de porte'); await pg.wait_for_selector('.resultats button'); r=await pg.inner_text('#resultats'); verif('Col de Porte' in r and '<i>' in r, 'recherche, texte échappé'); await pg.screenshot(path=OUT+'/22-recherche.png'); await pg.click('.resultats button'); await pg.wait_for_timeout(500)
        await pg.click('#espece'); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+'/23-choix.png'); await pg.click('[data-espece=cepe-bordeaux]'); await pg.wait_for_timeout(600); verif('Cèpe de Bordeaux' in await pg.inner_text('#espece'), 'changement d’espèce')
        print('Carnet : import GPX')
        await pg.click('#onglets a[href="#carnet"]'); jour=(dt.date.today()-dt.timedelta(days=20)).isoformat()
        await pg.set_input_files('#fichier-gpx',{'name':'sortie.gpx','mimeType':'application/gpx+xml','buffer':gpx(jour).encode()}); await pg.wait_for_selector('.mesures'); await pg.wait_for_timeout(900)
        t=await pg.inner_text('#page'); verif(await pg.input_value('#s-titre')=='Forêt des <Coulmes> & col','titre lu dans le GPX'); verif(await pg.input_value('#s-jour')==jour,'date lue dans le GPX'); verif('distance' in t and 'de montée' in t and 'Les semaines d’avant' in t, 'mesures et météo')
        await pg.select_option('#t-espece','girolle'); await pg.fill('#t-quantite','une vingtaine'); await pg.click('#f-trouvaille button'); await pg.wait_for_timeout(500); verif('une vingtaine' in await pg.inner_text('.trouvailles'),'trouvaille ajoutée')
        await pg.click('[data-placer="0"]'); await pg.wait_for_timeout(300); bx=await pg.locator('#mini-carte').bounding_box(); await pg.mouse.click(bx['x']+190,bx['y']+130); await pg.wait_for_timeout(900); verif(await pg.locator('#mini-carte .coin').count()==1,'trouvaille placée sur la carte')
        im=io.BytesIO(); Image.effect_noise((2400,1800),60).convert('RGB').save(im,'JPEG'); await pg.set_input_files('#s-photos',[{'name':'a.jpg','mimeType':'image/jpeg','buffer':im.getvalue()}]*2); await pg.wait_for_function("document.querySelectorAll('.album img').length===2",timeout=15000); verif(True,'deux photos ajoutées et réduites')
        await pg.fill('#s-note','Sol encore sec sous les hêtres.'); await pg.wait_for_timeout(700); await pg.evaluate("document.querySelector('#page').scrollTop=0"); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/24-sortie.png'); await pg.evaluate("document.querySelector('#page').scrollTop=620"); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+'/25-sortie-bas.png')
        await pg.click('[data-photo] >> nth=0'); await pg.wait_for_selector('.visionneuse[open]'); await pg.click('[data-f]')
        async with pg.expect_download() as d: await pg.evaluate("document.querySelector('[data-partager]').click()")
        f=await (await d.value).path(); s=open(f,encoding='utf8').read(); verif(s.count('<trkpt')==240 and 'Coulmes&gt; &amp; col' in s and '<wpt' in s,'GPX réexporté avec la trouvaille')
        print('Rechargement'); await pg.reload(); await pg.wait_for_timeout(1500); verif('Sol encore sec' in await pg.input_value('#s-note'),'tout est retrouvé après rechargement')
        await pg.evaluate("location.hash='#carnet'"); await pg.wait_for_timeout(500); await pg.screenshot(path=OUT+'/26-carnet.png'); verif('épicéa' in await pg.inner_text('#page') and await pg.locator('#page b b').count()==0,'coin listé, texte échappé')
        async with pg.expect_download() as d: await pg.click('[data-exporter]')
        sauvegarde=open(await (await d.value).path(),encoding='utf8').read(); j=json.loads(sauvegarde); verif(len(j['sorties'])==1 and len(j['photos'])==2 and len(j['coins'])==1,'carnet exporté avec photos')
        print('Sortie en direct'); await pg.click('[data-demarrer]'); await pg.wait_for_timeout(1200); verif('départ' in (await pg.inner_text('#en-cours')).lower(),'sortie démarrée')
        for k in range(1,7): await c.set_geolocation({'latitude':45.3352+k*.0006,'longitude':5.7913+k*.0004,'accuracy':8}); await pg.wait_for_timeout(260)
        await pg.click('[data-trouve]'); await pg.click('[data-trouvaille=trompette]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/27-direct.png'); t=await pg.inner_text('#en-cours'); verif('direction sud' in t,'direction du point de départ : '+t.split('\n')[1])
        await pg.click('[data-terminer]'); await pg.wait_for_timeout(200); await pg.click('[data-terminer]'); await pg.wait_for_selector('.trouvailles li'); verif('Trompette' in await pg.inner_text('.trouvailles'),'sortie enregistrée avec sa trouvaille')
        await pg.click('[data-supprimer]'); await pg.click('[data-supprimer]'); await pg.wait_for_timeout(500); verif(await pg.locator('.sorties a[href^="#sortie"]').count()==1,'suppression en deux temps')
        print('Alertes'); await pg.click('#onglets a[href="#alertes"]'); await pg.wait_for_timeout(900); await pg.screenshot(path=OUT+'/28-alertes.png'); t=await pg.inner_text('#page'); verif('Rien de nouveau' in t and 'lieu gardé secret' in t and await pg.locator('.releves li').count()==6,'les six dernières trouvailles'); await pg.click('[data-tout]'); t=await pg.inner_text('#page'); verif('<b>Allevard</b>' in t and await pg.locator('.releves li').count()==8,'puis toutes, texte échappé'); await pg.click('#annee summary'); await pg.wait_for_selector('.histo'); verif('Le meilleur mois' in await pg.inner_text('#vague'),'l’année en un coup d’œil')
        faux.CFG['extra']=5000; await pg.click('#onglets a[href="#carte"]'); await pg.reload(); await pg.wait_for_timeout(1800); n=await pg.inner_text('.badge'); verif(n!='' and int(n)>=3,'pastille : '+n+' nouveaux'); await pg.screenshot(path=OUT+'/29-pastille.png')
        await pg.click('#onglets a[href="#alertes"]'); await pg.wait_for_timeout(700); verif('nouvelles trouvailles' in await pg.inner_text('.reponse') and await pg.locator('.releves li').first.get_attribute('class')=='neuf' and await pg.locator('.releves .neuf').count()==int(n),'nouvelles trouvailles en tête'); await pg.screenshot(path=OUT+'/30-nouveaux.png')
        await pg.click('#onglets a[href="#carte"]'); await pg.wait_for_timeout(300); verif(await pg.locator('.badge').is_hidden(),'pastille effacée après lecture'); faux.CFG['extra']=0
        await pg.click('#onglets a[href="#alertes"]'); await pg.click('.reglages summary'); await pg.click('[data-rayon="25"]'); await pg.wait_for_timeout(700); verif('25\u00a0km' in await pg.inner_text('.reponse small'),'rayon modifié'); await pg.click('[data-filtre=girolle]'); await pg.wait_for_timeout(700); t=await pg.inner_text('.releves'); verif('Girolle' in t and 'Cèpe' not in t,'filtre par espèce')
        print('Import du carnet sur un autre téléphone'); b2,c2,p2=await ouvrir(p); await p2.goto(URL+'#carnet'); await p2.click('#accueil button'); await p2.set_input_files('#fichier-carnet',{'name':'c.json','mimeType':'application/json','buffer':sauvegarde.encode()}); await p2.wait_for_selector('.sorties a'); verif('Coulmes' in await p2.inner_text('#page'),'carnet importé'); verif(p2.erreurs==[],'aucune erreur'); await b2.close()
        print('Pannes'); faux.CFG['panne']={'api.open-meteo.com','geo.api.gouv.fr','geoservices.brgm.fr'}; await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('sb:')).forEach(k=>localStorage.removeItem(k));location.hash='#carte'"); await pg.reload(); await pg.wait_for_timeout(1500); await pg.mouse.click(195,430); await pg.wait_for_timeout(5200); t=await pg.inner_text('#feuille'); verif('Lieu choisi' in t and 'Pas de réponse pour' in t and 'L’endroit' in t and 'Inconnu' in t and 'Un instant' not in t,'une réponse même si la météo, la commune et la géologie manquent'); await pg.screenshot(path=OUT+'/31-panne.png'); faux.CFG['panne']=set()
        reels=[e for e in pg.erreurs if 'ERR_FAILED' not in e and 'Failed to load' not in e]; verif(reels==[],'aucune erreur de code '+str(reels)); print(ok,'vérifications'); await b.close()
asyncio.run(main())
