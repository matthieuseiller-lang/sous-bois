import http.server, functools
class H(http.server.SimpleHTTPRequestHandler):
    def send_head(s):
        del s.headers['If-Modified-Since']; return super().send_head()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8775),functools.partial(H,directory='/tmp/site')).serve_forever()
