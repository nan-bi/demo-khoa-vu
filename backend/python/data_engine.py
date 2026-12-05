"""Private JSON subprocess protocol for dashboard data operations.

The parent supplies stdin and reads stdout. No HTTP server, network calls,
patient logging, shell execution or uploaded-file persistence occur here.
"""
import base64
import json
import sys
import time
from pathlib import Path

# -I intentionally removes CWD/user site-packages. Add only our trusted code
# directory, not any uploaded path or source spreadsheet directory.
sys.path.insert(0, str(Path(__file__).resolve().parent))


def dispatch(action, payload):
    if action == 'append-supplemental-service':
        from supplemental_service import append_service
        return append_service(payload['state'], payload['entry'], payload['catalog'], payload['expectedRevision'])
    if action == 'calculation-breakdown':
        from calculation_breakdown import breakdown
        return breakdown(payload.get('rows') or [])
    if action == 'dept-current-overview':
        from dept_current_overview import current_overview
        return current_overview(payload)
    if action == 'doctor-breakdown':
        from doctor_breakdown import doctor_breakdown
        return doctor_breakdown(payload.get('entries') or [])
    if action == 'department-revenue':
        from department_revenue import department_revenue
        from dashboard_view import filter_rows_by_perf
        rows = filter_rows_by_perf(payload['rows'], payload.get('filter')) if payload.get('filter') else payload['rows']
        return department_revenue(rows, payload.get('config'))
    if action == 'all-revenue-snapshot':
        from department_revenue import all_revenue_snapshot
        return all_revenue_snapshot(payload['rows'], payload.get('config'))
    if action == 'select-rows':
        from classification import selected_rows
        return selected_rows(payload['rows'], payload.get('config'), payload.get('department', 'VU'))
    if action == 'normalize-date':
        from data_rules import normalize_date
        return normalize_date(payload.get('value'))
    if action == 'identity-profile':
        from patient_identity import identity_profile
        return identity_profile(payload['row'])
    if action == 'patient-group-key':
        from patient_identity import patient_group_key
        return patient_group_key(payload['row'])
    if action == 'validate-learning':
        from classification import validate_learning
        validate_learning(payload.get('examples'))
        return {'valid': True}
    if action == 'predict-revenue':
        from classification import train_model, predict
        model = train_model(payload.get('examples'))
        return predict(payload['row'], model)
    if action == 'train-model':
        from classification import train_model
        m = train_model(payload.get('examples'))
        return {
            'version': m['version'],
            'documents': dict(m['documents']),
            'totals': m['totals'],
            'vocabulary': sorted(m['vocabulary']),
            'examples': m['examples'],
            'trainingCount': m['trainingCount'],
            'reviewedCount': m['reviewedCount'],
        }
    if action == 'finance-review':
        from finance_review import finance_review
        return finance_review(payload['rows'], payload.get('config'), payload.get('department', 'ORDERING_VU'))
    if action == 'finance-routes':
        from classification import finance_routes
        return finance_routes(payload['rows'], payload.get('config'))
    if action == 'service-suggestions':
        from service_learning import service_suggestions
        return service_suggestions(payload['catalog'], payload.get('config') or {}, payload['rows'])
    if action == 'identity-review':
        from patient_identity import identity_review
        return identity_review(payload['rows'])
    if action == 'price-memory':
        from price_memory import build_known_service_memory
        return build_known_service_memory(payload.get('state'), payload.get('catalog'))
    if action == 'overview':
        from dashboard_view import overview_bundle
        return overview_bundle(payload)
    if action == 'calculation-view':
        from dashboard_view import calculation_view
        return calculation_view(payload)
    if action == 'calculation-status':
        from dashboard_view import calculation_status
        state = payload.get('state') or {}
        if 'checked' in payload and 'stats' in payload:
            return calculation_status(state, payload['checked'], payload['stats'], payload.get('config'))
        from classification import breast_aggregate
        from data_rules import validate
        catalog = payload.get('catalog') or []
        config = payload.get('config') or state.get('serviceCalculation') or {}
        checked = validate(state.get('rows') or [], catalog, suspected_duplicates=True)
        stats = breast_aggregate(checked['valid'], catalog, payload['from'], payload['toExclusive'], config)
        return calculation_status(state, checked, stats, config)
    if action == 'revenue':
        from revenue_engine import calculate
        from classification import validate_config
        validate_config(payload.get('config') or {})
        return calculate(payload['rows'], payload.get('config'))
    if action in ['calculation', 'scope', 'aggregate', 'config', 'snapshot', 'breast-aggregate']:
        from classification import service_calculation, revenue_scope, breast_aggregate, validate_config, revenue_snapshot
        from data_rules import aggregate as data_aggregate
        config = payload.get('config') or {}
        if action == 'config':
            from service_catalog import extend_catalog
            validate_config(config, extend_catalog(payload.get('catalog') or [], config) if payload.get('catalog') is not None else None)
            return {'valid': True}
        if action == 'scope':
            return revenue_scope(payload['rows'], config)
        if action == 'breast-aggregate':
            return breast_aggregate(payload['rows'], payload['catalog'], payload['from'], payload['toExclusive'], config)
        if action == 'aggregate':
            return data_aggregate(payload['rows'], payload['catalog'], payload['from'], payload['toExclusive'])
        if action == 'snapshot':
            return revenue_snapshot(payload['rows'], config, payload.get('department', 'ORDERING_VU'))
        return service_calculation(payload['rows'], config, payload.get('department', 'ORDERING_VU'))
    if action == 'validate':
        from data_rules import validate
        return validate(payload['rows'], payload['catalog'], payload.get('suspectedDuplicates', False))
    if action == 'edit':
        from data_rules import edited_row
        return edited_row(payload['before'], payload['patch'], payload['catalog'])
    if action == 'apply-edit':
        from dashboard_view import apply_data_edit
        return apply_data_edit(payload)
    if action == 'transition':
        from workspace_rules import transition
        return transition(payload['current'], payload['state'], payload['user'], payload['catalog'], payload['expectedRevision'], payload.get('operation'))
    if action == 'evaluate-quality':
        from quality_check import evaluate_quality, parse_standards_file
        standards = payload['standards'] if 'standards' in payload else parse_standards_file(payload.get('name', ''), payload.get('content', ''))
        return evaluate_quality(payload['rows'], standards, payload.get('config'), payload.get('blockedCount', 0))
    if action == 'ingest':
        from ingestion import ingest_file
        return ingest_file(payload)
    if action == 'ocr-table':
        from ocr_table import ingest_ocr_payload
        return ingest_ocr_payload(payload)
    if action == 'prepare-import':
        from ingestion import prepare_import
        return prepare_import(payload['loaded'], payload['state'], payload['catalog'], payload.get('targetStream'))
    if action in ['template-model', 'template-workbook']:
        from reporting import template_report, template_workbook, sheets_workbook, giao_ban_workbook
        if action == 'template-model':
            return template_report(payload)
        if payload.get('mode') == 'giao-ban':
            meta, content = giao_ban_workbook(payload)
            return dict(**meta, content=base64.b64encode(content).decode('ascii'))
        if payload.get('mode') == 'sheets':
            meta, content = sheets_workbook(payload)
            return dict(**meta, content=base64.b64encode(content).decode('ascii'))
        report, content = template_workbook(payload)
        return dict(report=report, content=base64.b64encode(content).decode('ascii'))
    if action in ['meeting-model', 'meeting-presentation']:
        from presentation import meeting_slides, presentation, giao_ban_presentation
        if action == 'meeting-model':
            return meeting_slides(payload)
        if payload.get('mode') == 'giao-ban':
            meta, content = giao_ban_presentation(payload)
            return dict(**meta, content=base64.b64encode(content).decode('ascii'))
        return dict(content=base64.b64encode(presentation(payload)).decode('ascii'))
    raise ValueError('Tác vụ Python không được hỗ trợ.')


def main():
    try:
        raw = sys.stdin.buffer.read(256 * 1024 * 1024 + 1)
        if len(raw) > 256 * 1024 * 1024:
            raise ValueError('Nội dung xử lý Python vượt 256 MB.')
        message = json.loads(raw.decode('utf-8-sig'))
        if not isinstance(message, dict) or not isinstance(message.get('payload'), dict):
            raise ValueError('Cấu trúc tác vụ Python không hợp lệ.')
        started = time.perf_counter()
        value = dispatch(message.get('action'), message['payload'])
        result = dict(ok=True, value=value, computeMs=round((time.perf_counter() - started) * 1000, 3))
    except ImportError:
        result = dict(ok=False, status=503, error='Thiếu thư viện Python. Chạy CAI-DAT-DU-LIEU-PYTHON.cmd trong thư mục v8.')
    except (ValueError, TypeError, KeyError, OverflowError) as error:
        result = dict(ok=False, status=getattr(error, 'status', 400), error=str(error) if isinstance(error, ValueError) else 'Dữ liệu tác vụ Python không hợp lệ.')
    except Exception:
        # Do not print stack traces containing paths or source cell contents.
        result = dict(ok=False, status=500, error='Không xử lý được tác vụ Python. Dữ liệu chưa được lưu.')
    sys.stdout.write(json.dumps(result, ensure_ascii=False, separators=(',', ':'), allow_nan=False))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
