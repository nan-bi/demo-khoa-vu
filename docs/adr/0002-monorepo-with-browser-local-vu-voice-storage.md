# Keep Dashboard and Vu Voice in one repository with browser-only speech storage

We decided to keep the Khoa Vu Dashboard and Vu Voice inside one repository under shared startup scripts while removing `backend/speech-store.mjs` and storing Vu Voice cases solely in browser IndexedDB.

## Considered Options

- **One repository with separated directories and browser-only speech storage (chosen).** Keeps one launcher (`CHAY-DASHBOARD-SPEECH.cmd`), one build pipeline, and integrated testing while isolating unverified patient speech transcripts on the clinic browser.
- **Split Vu Voice into a separate repository.** Doubles dependency management, launcher scripts, and cross-origin bridge maintenance for a small local team.
- **Persist Vu Voice cases in backend SQLite.** Re-introduces patient transcript storage on the server and maintains unused `/api/speech/*` endpoints after the UI already moved to IndexedDB.

## Consequences

- Removing `backend/speech-store.mjs` and `/api/speech/*` cuts all imports from `backend/` into `src/features/speech/`.
- Vu Voice cases remain tied to the workstation browser profile and origin `127.0.0.1:4173` until an explicit hospital EMR integration is approved.
