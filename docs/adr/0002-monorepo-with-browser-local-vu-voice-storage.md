# Unify Dashboard and Vu Voice on one local page with browser-only speech storage

We decided to keep the Khoa Một Dashboard and Vu Voice inside one repository and mount Vu Voice directly inside the Dashboard's ultrasound dictation view on `http://127.0.0.1:4180/`, while storing Vu Voice cases solely in browser IndexedDB without backend SQLite persistence.

## Considered Options

- **Single local page (`127.0.0.1:4180`) with native React mount and browser-only speech storage (chosen).** Eliminates the cross-origin `4173` iframe and second static server during normal operation, gives clinicians one unified local URL for revenue reporting and ultrasound dictation, proxies optional local PhoWhisper (`4181`) through `:4180/speech-api/*`, and keeps unverified patient transcripts isolated in browser IndexedDB.
- **Keep a separate `127.0.0.1:4173` server embedded via iframe.** Forces two ports, cross-origin `postMessage` coordination, nested scrollbars, and broken dictation views whenever only `:4180` is started.
- **Split Vu Voice into a separate repository or persist transcripts in backend SQLite.** Doubles launcher/build maintenance or re-introduces unverified patient transcript storage on the server.

## Consequences

- `backend/server.mjs` enables `Permissions-Policy: microphone=(self)` on `127.0.0.1:4180` and proxies authenticated `/speech-api/*` requests to local PhoWhisper (`4181`) when available, while Cloud Voice-Only mode works out of the box on GPU-free office PCs.
- Vu Voice cases live in browser IndexedDB under origin `http://127.0.0.1:4180` (with standalone `speech.html` retained for offline shell tests) until an explicit hospital EMR integration is approved.
