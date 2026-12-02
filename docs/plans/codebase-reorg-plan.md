# Plan to reorganize the VinMec Khoa Vu codebase

This plan breaks the reorganization of `VinMec-KhoaVu-Local-v8` into nine small GitHub Issues and PRs. Each PR makes one verifiable change, ends with passing unit, live, and performance checks, and does not touch files outside its scope. Domain vocabulary lives in [GLOSSARY.md](../../GLOSSARY.md), and the two structural decisions live in [ADR 0001](../adr/0001-python-single-source-of-truth-behind-node-gateway.md) and [ADR 0002](../adr/0002-monorepo-with-browser-local-vu-voice-storage.md).

## Landing order and dependency graph

Land the issues in this order. Parallel branches from `ISSUE-01` touch disjoint files so they can run concurrently without merge conflicts.

1. `ISSUE-01` Lock `.gitignore` and commit current WIP baseline (foundation on `main`).
2. `ISSUE-02` Delete orphaned UI features, dead code, legacy tests, and superseded docs (depends on `ISSUE-01`, review-gated).
3. `ISSUE-04` Remove legacy `backend/speech-store.mjs` and `/api/speech/*` endpoints (depends on `ISSUE-01`).
4. `ISSUE-05` Organize `scripts/` into role subfolders, trim root `.cmd` launchers, and add Python tests to `package.json` (depends on `ISSUE-01`).
5. `ISSUE-03` Extract slim `baseCatalog.json`, move demo JSONs to `tests/fixtures/`, enable `emptyOutDir: true`, and remove stale `SHA256SUMS.txt` plus tracked MP4 (depends on `ISSUE-02`).
6. `ISSUE-06` Unify the Python subprocess bridge and break the `backend <-> src` and `reports <-> intelligence` dependency cycles (depends on `ISSUE-02`, `ISSUE-03`, `ISSUE-04`, `ISSUE-05`).
7. `ISSUE-07` Group `src/features/reports/` by layer and extract export logic out of `StandardGiaoBanReport.jsx` (depends on `ISSUE-06`).
8. `ISSUE-08` Converge calculation, price memory, and revenue scope in `backend/python/` and remove duplicated JS engines (depends on `ISSUE-07`, review-gated).
9. `ISSUE-09` Move `StandardGiaoBanReport` Excel and PowerPoint export to `backend/python/` and remove `xlsx` and `pptxgenjs` from the frontend bundle (depends on `ISSUE-07`, `ISSUE-08`, review-gated).

```text
ISSUE-01 (foundation: .gitignore + WIP commit + trunk baseline)
  ├── ISSUE-02 (delete dead features/tests/docs) ──▶ ISSUE-03 (slim catalog + emptyOutDir + asset hygiene)
  ├── ISSUE-04 (remove backend speech-store) ─────────────────────────────────────────────┐
  └── ISSUE-05 (reorganize scripts/ + .cmd + test:python) ────────────────────────────────┤
                                                                                          ▼
                                                     ISSUE-06 (single Python bridge + clean shared boundary)
                                                                                          │
                                                                                          ▼
                                                     ISSUE-07 (split reports/ + StandardGiaoBanReport.jsx)
                                                                                          │
                                                                                          ▼
                                                     ISSUE-08 (Python SSOT + drop duplicated JS engines)
                                                                                          │
                                                                                          ▼
                                                     ISSUE-09 (Python Giao Ban export + drop xlsx/pptxgenjs)
```

---

## ISSUE-01 Lock `.gitignore` and commit current WIP baseline

- [x] **Depends on.** Clean inspection of current `git status` on `main`.
- [x] **Review gate.** No (hygiene and baseline capture only).
- [x] **Files.**
  - Edit `.gitignore` to ignore `speech data/` and `.agent/`.
  - Fix `prepare_import` re-import count regression in `backend/python/ingestion.py` (`fallback_all_rows = has_new_service_rows and not new_sheets`) so `test_reimport_old_file_adds_only_new_reference_tables` passes.
  - Stage and commit all 12 modified WIP files: `backend/python/ingestion.py`, `backend/python/ocr_table.py`, `backend/python/workspace_rules.py`, `src/features/intelligence/ingestion.mjs`, `src/features/reports/ReportImportPanel.jsx`, `src/features/reports/StandardGiaoBanReport.jsx`, `src/features/reports/commitImport.mjs`, `src/features/reports/fixedSheetServices.json`, `src/features/reports/operationalState.mjs`, `src/features/reports/prepareImport.mjs`, `src/features/reports/reportStore.mjs`, `src/main.jsx`.
  - Stage and commit all 8 untracked WIP code and test files (`src/features/reports/DeptGrowthDashboard.jsx`, `src/features/reports/dualStream.mjs`, `src/features/reports/serviceCalculationMemory.json`, `src/features/reports/serviceCalculationMemory.mjs`, `tests/calculationMemory.test.mjs`, `tests/dualStreamDataKhoa.test.mjs`, `tests/rawNumbersNoFormulas.test.mjs`, `tests/twoPartitionsAndDelete.test.mjs`) plus `GLOSSARY.md`, `docs/adr/*.md`, and `docs/plans/codebase-reorg-plan.md`.
- [x] **Change.** Block raw voice recordings in `speech data/` and local `.agent/` rules from Git tracking, fix the `prepare_import` re-import count regression, verify Node and Python suites, and record trunk baseline measurements for later PRs.
- [x] **Result.** `git status --short` on `main` is clean, `speech data/` (32.84 MB) cannot be committed by `git add .`, and trunk baseline numbers are recorded below.

### GitHub Issue template for ISSUE-01

- **Title.** `chore(repo): ignore raw speech data and commit WIP baseline`
- **Labels.** `chore`, `hygiene`, `priority:high`
- **Body.**
  > Goal: Establish a clean Git baseline before any structural refactor and block `speech data/` (104 real voice files) from accidental commit.
  >
  > Scope: Update `.gitignore` for `speech data/` and `.agent/`, run Node and Python suites, commit the 12 modified and 8 new WIP code/test files (plus planning docs), and record trunk build/test metrics.
  >
  > Out of scope: Do not rename, move, or delete any source files in this issue.

### Verification

- [x] **Unit.** `npm test` (`297/297` pass), `.\.speech-venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py"` (`92/92` pass), and `git diff --check` (exit `0`).
- [x] **Live.** Verified running backend `http://127.0.0.1:4180/api/health` returned HTTP `200` with `{"service":"vinmec-internal-backend","status":"ok","version":1,"setupRequired":false}`.
- [x] **Perf.** Recorded trunk baseline from 1 run after final edit: `npm test` `43.36s` (`44.09s` wall), Python `unittest` `2.45s` (`3.36s` wall), `npm run build` `19.43s` (`20.85s` wall), `dist/` total `281,100,262` bytes (~268.08 MiB), `dist/assets/main-CxkX4WWE.js` `1,709.00 kB` (`193.86 kB` gzip).

---

## ISSUE-02 Delete orphaned UI features, dead code, legacy tests, and superseded docs

- [x] **Depends on.** `ISSUE-01`.
- [x] **Review gate.** Yes (confirmed with repository owner before deleting `patients`, `journeys`, `RoutingWorkspace`, and `model/train_baseline.py`).
- [x] **Files.**
  - Edit `src/main.jsx` (remove the two leftover `page==='patients'` checks).
  - Delete unmounted feature folders: `src/features/patients/` (5 files), `src/features/journeys/` (3 files), `src/features/access/roomAccess.mjs`, `src/features/attachments/attachmentStore.mjs`.
  - Delete unmounted `src/features/intelligence/` files: `AuditCopilot.jsx`, `AuditNotes.jsx`, `MasterPanel.jsx`, `RoutingWorkspace.jsx`, `auditCopilot.mjs`, `dataset.mjs`, `executiveExport.mjs`, `importSchema.mjs`, `masterReport.mjs`, `revenueExport.mjs`, `reviewStore.mjs`, `routing.css`. Keep `ingestion.mjs`, `revenueAI.mjs`, `routing.mjs`, and `tat.mjs`.
  - Delete unreferenced `reports` and `speech` files: `src/features/reports/ServiceTrendChart.jsx`, `src/features/reports/serviceTrendData.mjs`, `src/features/reports/importRows.mjs`, `src/features/reports/installServiceDemo.mjs`, `src/features/speech/legacy-storage.mjs`.
  - Delete `model/` (5 files) and legacy tests: `tests/auditCopilot.test.mjs`, `tests/auditFlow.test.mjs`, `tests/closedLoop.test.mjs`, `tests/executiveExport.test.mjs`, `tests/masterReport.test.mjs`, `tests/patientFlow.test.mjs`, `tests/revenueExport.test.mjs`, `tests/roomAccess.test.mjs`, `tests/serviceTrendData.test.mjs`, `tests/test_model_baseline.py`. Inspect `tests/auditStorage.test.mjs` and remove only `patientFlow`/`flowIntegrity` tests while keeping `reportStore` assertions. (Also dropped deleted legacy imports from `tests/auditReports.test.mjs`, `tests/routing.test.mjs`, and `tests/serviceCalculation.test.mjs` while keeping active coverage.)
  - Delete superseded Oct 30 to Oct 31 docs: `docs/01-CAI-DAT-LOCAL.md` through `docs/13-XUAT-THEO-MAU-DATA-KHOAVU.md` (13 files).
- [x] **Change.** Remove all UI subtrees, helpers, tests, and early prototype docs that have no path from `index.html`, `speech.html`, or `speech-training.html`.
- [x] **Result.** Every remaining module in `src/features/` is reachable from a real entrypoint or shared backend helper, reducing dead maintenance surface before refactoring.

### GitHub Issue template for ISSUE-02

- **Title.** `refactor(cleanup): remove orphaned patients, journeys, old intelligence UI, and superseded docs`
- **Labels.** `cleanup`, `subtraction`
- **Body.**
  > Goal: Subtract dead and unmounted features (`patients`, `journeys`, `access`, `attachments`, old `intelligence` workspace, `model/`) before restructuring active modules.
  >
  > Scope: Remove the 20+ unreachable source files, 10 legacy test files (preserving `reportStore` coverage from `auditStorage.test.mjs`), 2 leftover `page==='patients'` checks in `src/main.jsx`, and `docs/01` through `docs/13`.
  >
  > Out of scope: Keep `intelligence/{ingestion,revenueAI,routing,tat}.mjs`, `scripts/`, and `package.json` edits for `ISSUE-05` and `ISSUE-06`.

### Verification

- [x] **Unit.** `npm test` `228/228` passed (`37.03s` Node runner / `37.53s` wall), Python `unittest` `87/87` passed (`4.23s`), `npm run build` passed (`3111 modules`, `18.14s`) with 0 missing-import errors.
- [x] **Live.** Verified via Brave headless Playwright against isolated `backend/server.mjs` (`:4180`) + `scripts/serve-dist.mjs` (`:4173`): signed in and loaded all 6 views (`overview`, `detail`, `report`, `history`, `rules`, `speech`) plus `/speech.html` and `/speech-training.html` with 0 JS/page errors and 0 failed requests after login.
- [x] **Perf.** `dist/assets/main-aLZtbf0y.js` = `1,708.91 kB` (`193.82 kB` gzip) vs `ISSUE-01` `1,709.00 kB` (`193.86 kB` gzip); standalone `npm test` `37.53s` vs `ISSUE-01` `43.36s` (strictly smaller and faster).

---

## ISSUE-03 Slim frontend catalog, enable `emptyOutDir`, and remove stale artifacts

- [x] **Depends on.** `ISSUE-02` (both touch `src/main.jsx`).
- [x] **Review gate.** No.
- [x] **Files.**
  - Create `shared/data/baseCatalog.json` containing the 111 `DANH_MUC_DV` rows (`24` from `random-demo-v2.json` + `87` from `seed.json`) and canonical header key list (`35` keys filtered from `random-demo-v2.json`'s `39` `CANONICAL` keys).
  - Edit `src/main.jsx` and `backend/server.mjs` to read `shared/data/baseCatalog.json` instead of loading 4.8 MB demo JSONs at runtime.
  - Move `src/data/random-demo-v2.json`, `src/data/seed.json`, and `src/data/service-demo.json` into `tests/fixtures/` and update test/script import paths (`scripts/audit.mjs`, `scripts/generate-service-demo.mjs`, `scripts/export-random-demo-v2-xlsx.mjs`, `backend/manage.mjs` if referenced, and affected tests — `29` files updated).
  - Edit `vite.config.js` to remove `emptyOutDir: false` (restoring default `true`).
  - Delete stale `SHA256SUMS.txt` and remove binary `docs/demo-video/DEMO_DASHBOARD_KHOA_VU.mp4` (8.58 MB) from Git tracking (added `docs/demo-video/*.mp4` to `.gitignore`).
- [x] **Change.** Stop bundling 3,900 unused `CANONICAL` demo rows into the frontend, stop accumulating stale Vite chunks in `dist/`, and drop two stale repo-bloat artifacts.
- [x] **Result.** `dist/` dropped from `269.71 MB` (`252` files) to `4.37 MB` (`18` files), and `main-*.js` dropped from `1,709.00 kB` (`193.86 kB` gzip; `3.35 MB` stale) to `352.76 kB` (`91.66 kB` gzip).

### GitHub Issue template for ISSUE-03

- **Title.** `perf(build): extract slim baseCatalog.json, enable emptyOutDir, and remove stale assets`
- **Labels.** `performance`, `build`, `hygiene`
- **Body.**
  > Goal: Shrink the production bundle and `dist/` folder by separating the 111-item runtime catalog from 5 MB of test fixtures and restoring `emptyOutDir: true`.
  >
  > Scope: Create `shared/data/baseCatalog.json`, move `src/data/*.json` to `tests/fixtures/`, update `src/main.jsx`, `backend/server.mjs`, and test/script fixture paths, restore `emptyOutDir: true` in `vite.config.js`, and remove `SHA256SUMS.txt` and `docs/demo-video/DEMO_DASHBOARD_KHOA_VU.mp4`.
  >
  > Out of scope: Do not reorganize `scripts/` folders or change revenue math.

### Verification

- [x] **Unit.** `npm test` `228/228` passed, Python `unittest` `87/87` (`2.665s`) passed, `npm run audit` passed (`rows: 2700`, `comparisonCount: 182`, `maxRelativeErrorPercent: 0`); verified `extendCatalog` matches the exact `111` base services as trunk.
- [x] **Live.** `npm run build` succeeded (`12.10s`, `3110` modules), started `node backend/server.mjs` (isolated temp DB), logged into the dashboard via Brave headless Playwright, downloaded `BIEU_MAU_NHAP_KHOAVU.xlsx` (`CANONICAL` sheet, exact `35` canonical headers matching `baseCatalog.json`, `0` data rows), verified 5 dashboard tabs and `111 mã toàn danh mục` (`0` page errors).
- [x] **Perf.** Measured `dist/` = `4.37 MB` (`18` files, down from `269.71 MB` / `252` files) and `dist/assets/main-Drv4QYbX.js` = `352.76 kB` (`91.66 kB` gzip, down from `1,709.00 kB` / `193.86 kB` gzip baseline and `3.35 MB` stale chunk).

---

## ISSUE-04 Remove legacy `backend/speech-store.mjs` and `/api/speech/*` endpoints

- [x] **Depends on.** `ISSUE-01` (runs in parallel with `ISSUE-02` and `ISSUE-05`).
- [x] **Review gate.** No.
- [x] **Files.**
  - Delete `backend/speech-store.mjs`.
  - Edit `backend/server.mjs` to remove `openSpeechStore`, `speechStore` initialization, and `/api/speech/*` route handling.
  - Edit `scripts/serve-dist.mjs` to remove the `/speech-data/*` proxy to port `4180`.
  - Edit `speech-data/README.md` or remove `speech-data/` tracked placeholder if no runtime script uses it; keep `speech-data/*.sqlite*` gitignored.
  - Inspect and update `tests/backend.test.mjs` and `tests/speech.test.mjs` if any test hits `/api/speech/*`.
- [x] **Change.** Cut the unused server-side SQLite speech store so Vu Voice uses `Browser Case Store` (IndexedDB) exclusively per [ADR 0002](../adr/0002-monorepo-with-browser-local-vu-voice-storage.md).
- [x] **Result.** `backend/` has zero imports from `src/features/speech/`, and port `4180` no longer opens `speech-data/ca-speech.sqlite`.

### GitHub Issue template for ISSUE-04

- **Title.** `refactor(speech): remove obsolete backend/speech-store.mjs and /api/speech routes`
- **Labels.** `cleanup`, `speech`, `backend`
- **Body.**
  > Goal: Align code with ADR 0002 by removing the unused server-side speech SQLite store and `/api/speech/*` routes after Vu Voice migrated to IndexedDB.
  >
  > Scope: Delete `backend/speech-store.mjs`, remove `/api/speech/*` from `backend/server.mjs`, remove `/speech-data/*` proxy from `scripts/serve-dist.mjs`, and update affected tests.
  >
  > Out of scope: Do not modify `src/features/speech/` IndexedDB storage (`browser-storage.mjs`) or `scripts/speech-server.py`.

### Verification

- [x] **Unit.** Run `npm test` and confirm zero imports from `backend/` into `src/features/speech/`. (`228/228` passed, `0` failed, `0` skipped; Python `unittest` `87/87` passed; `git grep "features/speech" backend/` returns 0 matches.)
- [x] **Live.** Launch `node scripts/start-dashboard-speech.mjs`, open `http://127.0.0.1:4173/speech.html`, create and save a synthetic dictation draft, reload the page, and confirm the draft persists in IndexedDB without calling port `4180`. (Brave headless Playwright: `vu-voice-results` IndexedDB persisted & restored `SYNTH-0401`, `0` calls to `:4180` or `/speech-data/*`, `/speech-data/results` returns `404`.)
- [x] **Perf.** Measure `node backend/server.mjs` cold startup time to `/api/health` 200 OK against `ISSUE-01` baseline; fail if startup becomes slower or opens `ca-speech.sqlite`. (Cold start median `515.83 ms` across 3 runs [`509.46`, `515.83`, `538.94 ms`]; `/api/speech/results` returns `404`; `ca-speech.sqlite` untouched and no `.speech.sqlite` opened.)

---

## ISSUE-05 Organize `scripts/` by role, trim root `.cmd` launchers, and add `test:python`

- [x] **Depends on.** `ISSUE-01` (runs in parallel with `ISSUE-02` and `ISSUE-04`).
- [x] **Review gate.** No.
- [x] **Files.**
  - Reorganize `scripts/` into 4 subdirectories:
    - `scripts/runtime/`: `start-dashboard-speech.mjs`, `start-speech.mjs`, `serve-dist.mjs`, `speech-server.py`, `speech_config.py`, `speech_postprocess.py`, `speech-models.json`, `speech-profile.mjs`, `speechOffline.mjs`.
    - `scripts/eval/`: `audit.mjs`, `audit-revenue.mjs`, `benchmark-speech.py`, `check-speech-api.mjs`, `check-speech-stream.mjs`, `compare-phowhisper.py`, `compare-python-revenue.mjs`, `evaluate-speech-stress.py`, `evaluate-ultrasound-speech.py`, `report-ultrasound-evaluation.py`, `measure-python-share.py`.
    - `scripts/generators/`: `demo-video-server.mjs`, `demo-video-voice.py`, `demo-video-compose.py`, `demo-video-verify.py`, `generate-speech-stress.py`, `speech-test-cases.py`, `speech-test-requirements.txt`, `generate-revenue-ai-demo.mjs`, `generate-service-demo.mjs`, `export-random-demo-v2-xlsx.mjs`, `prepare-project-budget.py`, `replace-random-demo.mjs`.
    - `scripts/setup/`: `setup-speech.py`, `speech-requirements.txt`, `finetune-phowhisper.py`, `prepare-speech-training.mjs`, `validate-speech-training.py`.
  - Delete 4 dead or unreferenced scripts: `scripts/speech-ultrasound-cases.py`, `scripts/generate-full-service-test-xlsx.mjs`, `scripts/generate-journeys.mjs`, `scripts/export-training-demo.mjs`.
  - Delete 4 redundant `.cmd` files: `CHAY-BACKEND.cmd`, `CHAY-SPEECH.cmd`, `CHAY-DEMO.cmd`, `CHAY-SO-SANH-PYTHON.cmd`. Keep 6 canonical `.cmd` files and update paths inside `CHAY-DASHBOARD-SPEECH.cmd` and `CAI-DAT-SPEECH.cmd`.
  - Edit `package.json`, `vite.config.js` (`speechOffline.mjs` import path), and affected `tests/*.mjs` / `tests/*.py` (`start`, `audit`, `speechOffline` path; add `test:python` and `test:all`; remove `generate:journeys`).
- [x] **Change.** Replace the flat 41-file `scripts/` folder and 10 overlapping `.cmd` launchers with 4 clear role folders, 6 canonical `.cmd` files, and unified `npm run test:all`.
- [x] **Result.** Runtime launchers, eval tools, dataset generators, and setup scripts live in separate folders, and one command runs both Node and Python test suites.

### GitHub Issue template for ISSUE-05

- **Title.** `chore(scripts): organize scripts/ into runtime, eval, generators, and setup; trim .cmd launchers`
- **Labels.** `chore`, `structure`
- **Body.**
  > Goal: Make `scripts/` and root `.cmd` files self-explanatory by separating production runtime scripts from evals, generators, and setup scripts, and expose Python tests in `package.json`.
  >
  > Scope: Split `scripts/` into `runtime/`, `eval/`, `generators/`, `setup/`, remove 4 unreferenced scripts and 4 redundant `.cmd` launchers, update `vite.config.js`, `package.json`, and tests, and add `test:python` plus `test:all`.
  >
  > Out of scope: Do not alter runtime behavior inside `speech-server.py` or `serve-dist.mjs`.

### Verification

- [x] **Unit.** Run `npm run test:all` (Node + Python suites) and `npm run build`; all pass with 0 import-path errors.
- [x] **Live.** Run `CHAY-DASHBOARD-SPEECH.cmd` (or `node scripts/runtime/start-dashboard-speech.mjs`), verify `http://127.0.0.1:4180/api/health` and `http://127.0.0.1:4173/speech.html` return HTTP `200`, and verify `npm run audit` succeeds.
- [x] **Perf.** Measure `npm run test:all` total execution time as the unified suite baseline; fail if Python or Node suite hangs or leaves stray processes on ports `4173`/`4180`/`4181`.

---

## ISSUE-06 Unify the Python subprocess bridge and break cross-layer dependency cycles

- [x] **Depends on.** `ISSUE-02`, `ISSUE-03`, `ISSUE-04`, `ISSUE-05`.
- [x] **Review gate.** No.
- [x] **Files.**
  - Create `shared/domain/` for neutral JS definitions used by both `backend/` and `src/`: `serviceCatalog.mjs`, `operationalState.mjs`, `calculationPayload.mjs`, `departmentConstants.mjs` (consolidating `ROUTES`, `ROUTE_LABELS`, `DEPARTMENT_NAMES` currently duplicated in 3 files), and move `fixedSheetServices.json` to `shared/data/fixedSheetServices.json`.
  - Edit `backend/python-data.mjs` to absorb `compareRevenue()` from `backend/python-revenue.mjs` and route `/api/calculation/compare` through `data_engine.py`; delete `backend/python-revenue.mjs`.
  - Edit `backend/server.mjs` and `backend/python/ingestion.py` to import/read from `shared/` instead of `src/`.
  - Move the 4 remaining active `src/features/intelligence/` files (`revenueAI.mjs`, `routing.mjs`, `tat.mjs`, `ingestion.mjs`) into `src/features/reports/` and remove the empty `src/features/intelligence/` folder.
  - Edit `src/features/backend/pythonClient.mjs` so browser code never uses dynamic path hacks to import `backend/python-data.mjs` directly (move Node test runner helper into `tests/helpers/pythonRunner.mjs`).
  - Update imports across `src/` and `tests/`, and add `scripts/eval/check-dependencies.mjs` + `tests/dependencyBoundaries.test.mjs`.
- [x] **Change.** Eliminate circular feature dependencies (`reports <-> intelligence` and `backend <-> src`) and consolidate the two Python subprocess bridges into one.
- [x] **Result.** Dependencies become strictly acyclic (`src/` -> `shared/` <- `backend/`), one Python bridge manages concurrency/env/timeouts, and `src/features/intelligence/` is retired cleanly.

### GitHub Issue template for ISSUE-06

- **Title.** `refactor(architecture): unify Python bridge and break backend <-> src and reports <-> intelligence cycles`
- **Labels.** `architecture`, `refactor`
- **Body.**
  > Goal: Enforce a one-way dependency graph (`src/` -> `shared/` <- `backend/`) and consolidate `backend/python-data.mjs` + `backend/python-revenue.mjs` into one Python bridge.
  >
  > Scope: Extract shared catalog/state/department constants to `shared/domain/`, merge `python-revenue.mjs` into `python-data.mjs`, move active `intelligence/` modules into `reports/`, and remove browser-to-backend direct file imports in `pythonClient.mjs`.
  >
  > Out of scope: Do not delete JS calculation functions or split `StandardGiaoBanReport.jsx` yet (handled in `ISSUE-07` and `ISSUE-08`).

### Verification

- [x] **Unit.** Run `npm run test:all` (`229/229` Node in `33.96s` + `87/87` Python in `2.255s`, total `38.15s`), `npm run build` (`12.16s`, `dist/assets/main-DWJeYEEG.js` `352.49 kB`), and `node scripts/eval/check-dependencies.mjs` (`{"ok":true,"violations":[]}`).
- [x] **Live.** Start `node scripts/runtime/start-dashboard-speech.mjs` (isolated temp `VINMEC_DB`), upload a synthetic `.xlsx` file in the dashboard import panel via headless Brave (`200` on `/api/data/ingest` + `/api/data/prepare-import`, `0` page errors), and run `/api/calculation/compare` (`200`, `match: true` on `1200` rows).
- [x] **Perf.** Measure `/api/data/prepare-import` latency on the 1,200-row V2 workbook (`433.45 ms` HTTP median, `174.555 ms` Python compute median across 5 runs).

---

## ISSUE-07 Group `src/features/reports/` by layer and split `StandardGiaoBanReport.jsx`

- [x] **Depends on.** `ISSUE-06`.
- [x] **Review gate.** No.
- [x] **Files.**
  - Reorganize `src/features/reports/` into 5 subdirectories (keeping `shared/data/fixedSheetServices.json` and `shared/domain/operationalState.mjs` in `shared/` from `ISSUE-06`):
    - `domain/`: `core.mjs`, `breastRevenue.mjs`, `departmentRevenue.mjs`, `dualStream.mjs`, `serviceCalculation.mjs`, `serviceCalculationMemory.mjs`, `serviceCalculationMemory.json`, `reportScope.mjs`, `calculationStatus.mjs`, `serviceChartData.mjs`, `revenueAI.mjs`, `routing.mjs`, `tat.mjs`, `standardGiaoBanModel.mjs`.
    - `ingestion/`: `ingestion.mjs`, `prepareImport.mjs`, `commitImport.mjs`, `importStages.mjs`.
    - `storage/`: `reportStore.mjs`, `workspaceIdb.mjs`, `workspaceBackup.mjs`.
    - `export/`: `templateExport.mjs`, `meetingExport.mjs`, `exportSanitizer.mjs`, `standardGiaoBanExport.mjs` (extracted from `StandardGiaoBanReport.jsx`).
    - `components/`: all `.jsx` UI components (`AllRevenuePanel.jsx`, `DeptGrowthDashboard.jsx`, `StandardGiaoBanReport.jsx`, `ServiceCalculation.jsx`, `ServiceRevenue.jsx`, `ServiceBarChart.jsx`, `PerformingQuickBar.jsx`, `CalculationStatus.jsx`, `ReportScope.jsx`, `ReportImportPanel.jsx`, `ColumnMapping.jsx`, `ReferenceTables.jsx`, `RevenueAI.jsx`, `IdentityReview.jsx`, `FinanceReview.jsx`, `QualityCheck.jsx`, `ServiceCatalogReview.jsx`).
  - Edit `src/main.jsx`, `src/features/dataWorkspace/`, `scripts/eval/`, and `tests/*.test.mjs` imports to point to the new subfolders.
- [x] **Change.** Separate UI components, Excel/PPTX export, storage, ingestion, and domain modules inside `src/features/reports/` and split the 1,017-line `StandardGiaoBanReport.jsx` monolith so pure KPI/matrix calculation lives in `domain/standardGiaoBanModel.mjs` and pure PPTX/Excel export logic lives in `export/standardGiaoBanExport.mjs` (lazy-loaded on export).
- [x] **Result.** Every subfolder in `src/features/reports/` holds one clear responsibility and `StandardGiaoBanReport.jsx` becomes a thin presentation component ready for Python export migration in `ISSUE-09`.

### GitHub Issue template for ISSUE-07

- **Title.** `refactor(reports): group src/features/reports/ by layer and split StandardGiaoBanReport.jsx`
- **Labels.** `refactor`, `frontend`
- **Body.**
  > Goal: Break up the oversized `src/features/reports/` directory and extract pure export functions out of the 1,017-line `StandardGiaoBanReport.jsx`.
  >
  > Scope: Move files into `domain/`, `ingestion/`, `storage/`, `export/`, and `components/`, create `export/standardGiaoBanExport.mjs`, and update imports across `src/` and `tests/`.
  >
  > Out of scope: Do not change export slide layout or remove JS calculation functions (`ISSUE-08` and `ISSUE-09`).

### Verification

- [x] **Unit.** Run `node scripts/eval/check-dependencies.mjs` (`ok: true`), `npm run test:all` (Node `230/230`, Python `87/87`), `npm run audit` (`passed: true`), and `npm run build`; all pass with `0` broken imports across `141` JS/JSX/MJS files.
- [x] **Live.** Open the Giao Ban report tab in the live dashboard (`:4180`, isolated temp `VINMEC_DB`), export both Excel (`BAO_CAO_GIAO_BAN_KHOA_VU_02_12_2026.xlsx`, `6` non-empty sheets) and PowerPoint (`BAO_CAO_GIAO_BAN_KHOA_VU_02_12_2026.pptx`, `21` XML slides covering numbered sections `1..22` with Slides 7 & 8 combined on slide 7 per original layout) using the UI buttons in headless Brave (`0` page errors).
- [x] **Perf.** Measure `vite build` duration (`11.74s` vs `12.16s` in `ISSUE-06`) and `dist/assets/main-*.js` size (`342.71 kB` / `88.57 kB` gzip vs `352.49 kB` / `91.53 kB` gzip in `ISSUE-06`, `-9.78 kB` via lazy `standardGiaoBanExport` chunk).

---

## ISSUE-08 Converge calculation, price memory, and revenue scope in `backend/python/`

- [x] **Depends on.** `ISSUE-07`.
- [x] **Review gate.** Yes (retires client-side browser-only compute fallback per ADR 0001; changes UI data flow to backend Python calls).
- [x] **Files.**
  - Split `backend/python/ingestion.py` (1,503 lines) into focused Python modules under 400 lines each: `excel_formula.py` (`211` lines), `datakhoa_stream.py` (`202` lines), `weekly_sections.py` (`268` lines), `weekly_sheet.py` (`294` lines), `price_memory.py` (`313` lines), and `ingestion.py` (`393` lines).
  - Unify `price_memory.py` with `shared/data/serviceCalculationMemory.json` and `learnedServices` so Python is the single authoritative price-memory resolver.
  - Move `pending_rules.json` and `serviceCalculationMemory.json` into `shared/data/pendingRules.json` and `shared/data/serviceCalculationMemory.json`.
  - Edit `src/main.jsx`, `BackendGate.jsx`, `DataWorkspace`, and `src/features/reports/` components (`AllRevenuePanel.jsx`, `ServiceCalculation.jsx`, `ServiceRevenue.jsx`, `ReportScope.jsx`, `RevenueAI.jsx`, `IdentityReview.jsx`, `CalculationStatus.jsx`, `PerformingQuickBar.jsx`) to consume Python endpoint responses (`/api/data/overview`, `/api/data/calculation-view`, `/api/data/revenue`, `/api/data/scope`, `/api/data/department-revenue`, `/api/data/price-memory`, `/api/data/apply-edit`) instead of executing parallel JS math.
  - Delete duplicated JS engine implementations in `src/features/reports/domain/` (`core.mjs`, `breastRevenue.mjs`, `departmentRevenue.mjs`, `serviceCalculation.mjs`, `revenueAI.mjs`, `routing.mjs`, `tat.mjs`, `reportScope.mjs`, `calculationStatus.mjs`, `serviceCalculationMemory.mjs`) and `src/shared/patientIdentity.mjs`, and update tests/eval scripts to exercise Python endpoints / `data_engine.py`.
- [x] **Change.** Make `backend/python/` the single source of truth for all calculation, ingestion, price memory, classification, and scope logic per [ADR 0001](../adr/0001-python-single-source-of-truth-behind-node-gateway.md), removing the duplicated JS copies.
- [x] **Result.** Zero duplicated business logic between JS and Python (`main-*.js` reduced from `342.71 kB` to `293.01 kB`, `-49.70 kB`), unified price memory across `learnedServices` and `state`, and modular Python ingestion under 400 lines per file.

### GitHub Issue template for ISSUE-08

- **Title.** `refactor(domain): make backend/python/ the single source of truth and remove duplicated JS engines`
- **Labels.** `architecture`, `python`, `breaking-change`
- **Body.**
  > Goal: Implement ADR 0001 by moving all live dashboard calculation/scope calls to `backend/python/`, unifying `price_memory` (`learnedServices` + `state`), splitting `ingestion.py` (1,503 lines), and deleting the 7 duplicated JS business engines.
  >
  > Scope: Modularize `backend/python/ingestion.py`, unify price-memory logic, switch `src/main.jsx` and report panels to Python `/api/data/*` responses, and delete duplicated JS engines.
  >
  > Out of scope: Do not move `StandardGiaoBanReport` 22-slide export to Python yet (`ISSUE-09`).

### Verification

- [x] **Unit.** Run `npm run test:all` (Node `228/228` in `56.73s` + Python `90/90` in `2.868s` including `tests/test_price_memory_and_views.py`), `npm run audit` (`passed: true`, `2,700` rows, `182` comparisons, `0%` error), `node scripts/eval/audit-revenue.mjs` (`104` checks, `passed: true`, `maxAbsoluteError: 0`), and `check-dependencies.mjs` (`ok: true`, `0` violations); 0 drift between UI displayed totals and Python `data_engine.py` output.
- [x] **Live.** Verified via Brave headless Playwright on isolated SQLite workspace (`1,200`-row V2 dataset): imported price-free `price-free-weekly.xlsx` (`Dịch vụ` + `Số lượng` only), confirmed `VU_QA_LEARNED` (`2,500,000` VND × `3` = `7,500,000` VND) backfilled via Python `price_memory.py` in preview, SQLite persistence (`1,201` rows), and Overview/Detail/Report/Rules tabs with `0` `pageErrors` and `0` HTTP 4xx/5xx/429 across all authenticated `/api/*` calls.
- [x] **Perf.** Measured on `1,200` rows (`/api/data/overview` HTTP median `432.55 ms` / p95 `448.19 ms`, Python compute median `159.256 ms` < `1,000 ms`; `/api/data/revenue` p95 `256.92 ms` / compute `32.108 ms`; `/api/data/prepare-import` median `522.97 ms` / p95 `582.46 ms`, compute `206.202 ms`) and `3,900` rows (`/api/data/overview` 1-week Python compute median `716.413 ms` / p95 `867.776 ms` < `1,000 ms`, HTTP median `1,382.46 ms` due to subprocess JSON transport; `/api/data/revenue` p95 `489.66 ms` / compute `64.430 ms`; `/api/data/prepare-import` p95 `490.54 ms` / compute `83.888 ms`).

---

## ISSUE-09 Migrate Giao Ban export to `backend/python/` and remove frontend `xlsx` and `pptxgenjs`

- [x] **Depends on.** `ISSUE-07`, `ISSUE-08`.
- [x] **Review gate.** Yes (operator must visually inspect the 22-slide PPTX and multi-sheet Excel generated by Python against the current `StandardGiaoBanReport` output).
- [x] **Files.**
  - Extend `backend/python/presentation.py` and `backend/python/reporting.py` to generate the exact 22-slide Giao Ban PPTX and companion Excel workbook currently built by `standardGiaoBanExport.mjs` (plus generic `sheets_workbook` and `parse_standards_file` in `quality_check.py` for remaining browser `.xlsx` helpers).
  - Edit `src/features/reports/components/StandardGiaoBanReport.jsx`, `src/main.jsx`, `src/features/dataWorkspace/DataWorkspace.jsx`, `src/features/reports/components/{QualityCheck,ReferenceTables}.jsx`, and `src/features/reports/export/` to download the generated `.pptx`/`.xlsx` from `/api/data/meeting-presentation` and `/api/data/template-workbook`.
  - Delete `src/features/reports/export/standardGiaoBanExport.mjs`.
  - Edit `package.json` and `vite.config.js` to remove `xlsx`, `pptxgenjs`, `jszip` from frontend runtime dependencies and drop the `powerpoint`/`excel` manual chunks from the frontend bundle.
- [x] **Change.** Complete Python convergence by moving the last client-side spreadsheet/presentation generator to `backend/python/` and dropping ~2.2 MB of heavy export libraries (`xlsx`, `pptxgenjs`, `jszip`) from the browser bundle.
- [x] **Result.** All Excel and PowerPoint generation runs in Python (`openpyxl`, `python-pptx`), and the frontend ships only React, Ant Design, and thin API clients.

### GitHub Issue template for ISSUE-09

- **Title.** `refactor(export): move StandardGiaoBanReport export to Python and remove frontend xlsx/pptxgenjs`
- **Labels.** `architecture`, `python`, `performance`
- **Body.**
  > Goal: Finish moving all document generation to `backend/python/` and drop `xlsx`, `pptxgenjs`, and `jszip` from the frontend bundle.
  >
  > Scope: Implement the 22-slide Giao Ban export in `backend/python/presentation.py` and `reporting.py`, switch `StandardGiaoBanReport.jsx` to `/api/data/*` downloads, remove `standardGiaoBanExport.mjs`, and uninstall frontend `xlsx`/`pptxgenjs`/`jszip`.
  >
  > Out of scope: Do not change the slide structure or medical/financial KPI formulas.

### Verification

- [x] **Unit.** Ran `npm run test:all` (Node `228/228` + Python `93/93` in `3.132s` including `tests/test_giao_ban_export.py`), `npm run audit` (`passed: true`, `2,700` rows, `182` comparisons, `0%` error), `node scripts/eval/audit-revenue.mjs` (`104` checks, `passed: true`), `check-dependencies.mjs` (`ok: true`, `0` violations, enforcing `0` `xlsx`/`pptxgenjs`/`jszip` imports in `src/`), and `npm run build` (`3,093` modules in `13.96s`); verified Python export tests validate `21` XML slides covering sections `1..22`, all `6` sheet names, formula-injection escaping, and `0` `<f>` formula elements (`rawNumbersNoFormulas`).
- [x] **Live.** Triggered Excel and PowerPoint downloads from the live Giao Ban page via Brave headless Playwright on an isolated SQLite workspace (`BAO_CAO_GIAO_BAN_KHOA_VU_02_12_2026.xlsx`: `7,871` bytes, `6` sheets with `14, 8, 7, 4, 2, 11` non-empty rows matching `ISSUE-07`, `hasFormulas: false`; `BAO_CAO_GIAO_BAN_KHOA_VU_02_12_2026.pptx`: `64,424` bytes, `21` XML slides numbered `1..22`, `13` editable `<a:tbl>` tables, intact Vietnamese UTF-8 `KHOA VÚ VMTC` headers; plus `BANG_DU_LIEU_2026-12-02.xlsx` table export) with `0` `pageErrors` and `0` authenticated HTTP errors.
- [x] **Perf.** Measured `dist/` after `npm run build`: `3,652,853` bytes (`3.48 MB`, `15` files total, `< 8 MB` target, down from `4.37 MB` / `18` files in `ISSUE-03`); `powerpoint` (`373.57 kB`), `excel` (`492.33 kB`), and `standardGiaoBanExport` (`11.39 kB`) JS chunks are completely gone (`-877.29 kB` minified JS removed). Export latency (5 runs): Giao Ban `.xlsx` HTTP median `631.60 ms` (`p95 669.86 ms`, Python compute `205.28 ms`), Giao Ban `.pptx` HTTP median `1,778.15 ms` (`p95 1,892.49 ms`, Python compute `1,321.33 ms`).

---

## Appendix: Manual workspace cleanup outside Git (`d:\AI VIN\VinMec`)

Because the parent folder `d:\AI VIN\VinMec` is not a Git repository and no code in `VinMec-KhoaVu-Local-v8` imports it, handle it manually outside GitHub Issues after `ISSUE-01` lands.

- [ ] Move old snapshots and archives (`backup_DATA_KHOAVU/`, `data_gialap/`, `data_gialap_test_moi/`, `data_hoan_chinh_20261109/`, `data_so_lieu_theo_bao_cao/`, `speech_data_phong_sieu_am/`, `VinMec-KhoaVu-Local-v8.zip`, `VinMec-KhoaVu-Local-v9.zip`, `VINMEC_DATA_DAY_DU_20261109.zip`) into `d:\AI VIN\VinMec\archive\`.
- [ ] Move the 6 standalone root `.py` scripts, `service_weights.json`, `part2_source.txt`, `daotao2710.txt`, and `WORKFLOW.md` into `d:\AI VIN\VinMec\archive\legacy-scripts\`.
- [ ] Move the 9 standalone `.docx`, `.pdf`, and `.pptx` report documents into `d:\AI VIN\VinMec\reports\` (outside the code folder).
- [ ] Delete the empty `d:\AI VIN\VinMec\bao_cao_tiep_nhan\` folder.
- [ ] Keep active workspace config (`AGENTS.md`, `AI-START-HERE.md`, `AI_HANDOFF.md`, `CLAUDE.md`, `GEMINI.md`, `VinMec-AI.code-workspace`, `.github/`, `ai-api-setup/`, `skills-setup/`, `video-setup/`) in `d:\AI VIN\VinMec\`.
