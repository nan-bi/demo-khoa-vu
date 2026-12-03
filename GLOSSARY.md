# VinMec Khoa Vu Workspace

This glossary defines the canonical domain terms used across the Khoa Vu revenue dashboard and the Vu Voice ultrasound dictation tool. Technical details and medical abbreviations already cataloged for external readers live in [deliverables/GLOSSARY.md](deliverables/GLOSSARY.md).

## Language

### Doanh thu Khoa Vu

**Service Record**:
A single patient service line imported from hospital spreadsheets, CSV exports, or OCR tables that carries ordering department, performing department, quantity, and price fields.
_Avoid_: Canonical row, raw line, record item

**Department Summary Sheet**:
A pre-aggregated monthly or weekly spreadsheet summarizing total clinic revenue by doctor or group rather than individual service lines.
_Avoid_: Dept KPI stream, summary sheet, sheet tong hop

**Service Catalog**:
The reference list of breast clinic medical services with canonical codes, names, service groups, and reference prices.
_Avoid_: DANH_MUC_DV, fixed sheet services, additional services

**Service Calculation Memory**:
The persisted set of per-service pricing rules, quantity derivation rules, and learned unit prices applied when an imported **Service Record** or **Weekly Sheet** omits formulas or unit prices; services absent from a sheet evaluate to zero, while newly added well-formed services are priced and added automatically.
_Avoid_: Price memory, learned services, tariff memory

**Source File Version**:
A single uploaded spreadsheet or CSV file treated as a self-contained dataset version that is never merged into or cross-contaminated by other uploaded files.
_Avoid_: Batch upload, merged pool, combined source

**Weekly Sheet**:
An individual worksheet within a multi-sheet workbook representing one reporting week, evaluated on its own without accumulating totals from sibling weekly worksheets, and compared side by side to identify the active working week.
_Avoid_: Stage tab, sub-file, sheet le

**Monthly Roll-Up**:
The monthly revenue view formed by summing non-overlapping **Weekly Sheet** periods within a selected calendar month, pausing for clinician or staff selection whenever two worksheets claim the same week.
_Avoid_: Auto-sum all sheets, gop thang tu dong

**Duplicate Service Quarantine**:
The review state holding duplicate or suspected-duplicate **Service Record** entries within the same **Source File Version** or **Weekly Sheet** so clinicians or staff inspect and select valid lines rather than allowing automatic double-counting.
_Avoid_: Silent dedupe, auto-merge, cong trung

**Ordering Scope**:
The revenue boundary rule that counts services ordered by Khoa Vu regardless of which hospital department performs them.
_Avoid_: ORDERING_VU, breast scope, routing scope

**Revenue Reconciliation**:
The verification step where staff compare calculated **Service Record** amounts against hospital net settled amounts and confirm discrepancies with a reason.
_Avoid_: Finance review, audit check, doi soat

**Workspace Snapshot**:
An immutable, revision-numbered dataset checkpoint saved at weekly or monthly cut-off for official **Giao Ban** reporting.
_Avoid_: Chot so, frozen state, backup copy

**Giao Ban**:
The weekly Tuesday department briefing where confirmed **Workspace Snapshot** metrics are exported as a standardized slide deck and workbook.
_Avoid_: Weekly meeting report, standard report

### Vu Voice

**Ultrasound Case**:
A single breast ultrasound dictation session recorded by a clinician with patient identifiers, clinical findings, and completion state.
_Avoid_: Speech record, ca kham, voice session

**Dictation Draft**:
An in-progress **Ultrasound Case** transcript held locally while the clinician is still speaking or editing before marking the case complete.
_Avoid_: Temp text, pending speech, nhap ghi am

**Raw Transcript**:
The unedited text produced directly by the local speech recognition engine before medical normalization.
_Avoid_: Raw text, ASR output, ban chep tho

**Normalized Transcript**:
The clinical text produced after removing conversational filler words and normalizing breast ultrasound terminology while preserving clinical negations.
_Avoid_: Postprocessed text, cleaned text, ban chuan hoa

**Clinician Dictionary**:
The curated vocabulary of breast ultrasound anatomical terms, measurements, and clinician corrections used to normalize a **Raw Transcript**.
_Avoid_: Doctor dictionary, word list, tu dien bac si

**Browser Case Store**:
The device-local browser storage on the unified clinic dashboard origin that holds every **Dictation Draft** and completed **Ultrasound Case** so patient audio and transcripts never leave the clinic workstation.
_Avoid_: IndexedDB store, speech DB, kho trinh duyet

**Voice Dictation Mode**:
The clinician-selectable speech capture mode inside Vu Voice: either privacy-guarded cloud speech recognition and read-back that strips patient identifiers for standard office PCs without GPUs, or fully offline workstation transcription.
_Avoid_: STT toggle, engine switch, che do thu am
