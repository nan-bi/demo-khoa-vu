import json
import os
import urllib.error
import urllib.parse
import urllib.request


class RejectRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        raise urllib.error.HTTPError(request.full_url, code, 'Speech redirects are forbidden', headers, response)


class SpeechClient:
    def __init__(self, environment=None):
        environment = os.environ if environment is None else environment
        self.origin = environment.get('CLINIC_EVAL_ORIGIN', 'http://127.0.0.1:4180')
        base = urllib.parse.urlsplit(self.origin)
        if base.scheme != 'http' or base.hostname not in ('127.0.0.1', 'localhost', '::1') or base.username or base.password or base.path not in ('', '/') or base.query or base.fragment:
            raise ValueError('Evaluation requires a loopback HTTP origin.')
        self.origin = self.origin.rstrip('/')
        self.cookie = environment.get('CLINIC_EVAL_COOKIE', '')
        self.csrf = environment.get('CLINIC_EVAL_CSRF', '')
        if not self.cookie or not self.csrf or '\r' in self.cookie + self.csrf or '\n' in self.cookie + self.csrf:
            raise ValueError('Set CLINIC_EVAL_COOKIE and CLINIC_EVAL_CSRF for an authorized local test session.')
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), RejectRedirects())

    def request(self, route, data=None):
        if route not in ('/health', '/transcribe'):
            raise ValueError('Unsupported speech evaluation route.')
        headers = {'Origin': self.origin, 'Cookie': self.cookie, 'X-CSRF-Token': self.csrf}
        if data is not None:
            headers['Content-Type'] = 'audio/wav'
        request = urllib.request.Request(self.origin + '/speech-api' + route, data=data, headers=headers)
        with self.opener.open(request, timeout=120) as response:
            return json.load(response)
