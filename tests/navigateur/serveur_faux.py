# Sert l'app avec les adresses des services redirigées vers les faux services, pour les navigateurs où l'on ne peut pas intercepter le réseau (WebKit).
import asyncio, re, sys, mimetypes, pathlib, threading
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); import faux
APP=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else str(pathlib.Path(__file__).resolve().parents[2])); PORT=int(sys.argv[2]) if len(sys.argv)>2 else 8771
HOTES='data.geopf.fr s3.amazonaws.com geoservices.brgm.fr geo.api.gouv.fr api.open-meteo.com archive-api.open-meteo.com api.inaturalist.org api.gbif.org'.split()
class Requete:
    def __init__(s,u): s.url=u
class Route:
    def __init__(s,u): s.request=Requete(u); s.rep=None
    async def fulfill(s,status=200,body=b'',headers=None): s.rep=(status,body if isinstance(body,bytes) else body.encode(),headers or {})
    async def abort(s): s.rep=(503,b'',{})
    async def continue_(s): s.rep=(404,b'',{})
class H(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(s,*a): pass
    def envoyer(s,code,corps,entetes):
        s.send_response(code)
        for k,v in entetes.items(): s.send_header(k,v)
        s.send_header('Content-Length',str(len(corps))); s.end_headers(); s.wfile.write(corps)
    def do_GET(s):
        m=re.match(r'/h/([^/]+)(/.*)',s.path)
        if m: r=Route(f'https://{m[1]}{m[2]}'); asyncio.run(faux.router(r)); c,b,e=r.rep; return s.envoyer(c,b,e)
        f=APP/(s.path.split('?')[0].lstrip('/') or 'index.html')
        if not f.is_file(): return s.envoyer(404,b'',{})
        b=f.read_bytes()
        if f.suffix=='.js' and 'leaflet' not in f.name:
            t=b.decode()
            for h in HOTES: t=t.replace(f'https://{h}',f'http://localhost:{PORT}/h/{h}')
            b=t.encode()
        s.envoyer(200,b,{'Content-Type':{'.js':'text/javascript','.webmanifest':'application/manifest+json'}.get(f.suffix) or mimetypes.guess_type(f.name)[0] or 'application/octet-stream','Cache-Control':'no-store'})
ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
