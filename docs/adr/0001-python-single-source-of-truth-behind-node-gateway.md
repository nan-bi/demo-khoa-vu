# Keep Node.js HTTP gateway and converge all business logic in Python

We decided to keep the Node.js server in `backend/server.mjs` as a thin HTTP, authentication, CSRF, and SQLite gateway while consolidating all business calculation, file ingestion, OCR, and report export logic inside `backend/python/`.

## Considered Options

- **Keep Node.js gateway with Python business engine (chosen).** Preserves the already security-hardened session, `scrypt`, rate-limiter, CSRF, and `node:sqlite` layers while eliminating the seven duplicated JS business modules in `src/`.
- **Rewrite the entire backend in Python.** Requires re-implementing and re-auditing auth, session caps, CSRF, rate limiting, and SQLite locking without clear user benefit.
- **Maintain parallel JS and Python engines.** Already caused logic drift in service calculation memory and requires a dedicated parity endpoint and comparison script.

## Consequences

- Browser-only mode without the local backend is retired; all revenue, ingestion, and export flows require the local `4180` backend.
- Frontend modules in `src/` drop duplicated math and schema logic and communicate with Python only through one Node subprocess bridge.
