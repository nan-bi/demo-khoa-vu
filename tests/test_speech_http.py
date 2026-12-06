import io
import sys
import unittest
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'eval'))
from speech_http import SpeechClient, RejectRedirects


class SpeechTransportTests(unittest.TestCase):
    def settings(self, **values):
        return dict(CLINIC_EVAL_COOKIE='clinic_session=synthetic', CLINIC_EVAL_CSRF='synthetic-csrf', **values)

    def test_credentials_and_loopback_origin_are_required(self):
        for environment in ({}, self.settings(CLINIC_EVAL_ORIGIN='https://outside.invalid'), self.settings(CLINIC_EVAL_ORIGIN='http://user:password@localhost:4180')):
            with self.assertRaises(ValueError):
                SpeechClient(environment)

    def test_local_request_includes_session_and_csrf_without_printing_them(self):
        calls = []

        class Opener:
            def open(self, request, timeout):
                calls.append(request)
                return io.BytesIO(b'{"ready":true}')

        client = SpeechClient(self.settings())
        client.opener = Opener()
        self.assertEqual(client.request('/transcribe', b'synthetic-audio'), {'ready': True})
        self.assertEqual(calls[0].full_url, 'http://127.0.0.1:4180/speech-api/transcribe')
        self.assertEqual(calls[0].get_header('X-csrf-token'), 'synthetic-csrf')
        with self.assertRaises(ValueError):
            client.request('https://outside.invalid/transcribe', b'synthetic-audio')
        self.assertEqual(len(calls), 1)

    def test_redirects_never_forward_audio_or_credentials(self):
        with self.assertRaises(urllib.error.HTTPError):
            RejectRedirects().redirect_request(type('Request', (), {'full_url': 'http://127.0.0.1:4180/speech-api/transcribe'})(), None, 307, '', {}, 'https://outside.invalid')
