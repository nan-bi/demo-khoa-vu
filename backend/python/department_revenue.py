"""All departments, orthogonal revenue views; no double-counting across axes."""
from copy import deepcopy
from classification import revenue_scope, resolve_dept, normalize_dept, validate_config, ROUTES, BILLING_NAMES
from revenue_engine import applied_rate, billing_type, calculate, gross_amount, safe, scaled_quantity, SCALE, sum_quantity
NAMES={'VU':'Khoa Vú','CDHA':'Chẩn đoán hình ảnh','KSKTQ':'Sức khỏe tổng quát','GPB':'Giải phẫu bệnh','XETNGHIEM':'Xét nghiệm','GAYME':'Gây mê hồi sức','UNGBUOU':'Ung bướu','NOI':'Nội khoa'}
LABELS={'VU_INTERNAL':'Vú chỉ định · Vú thực hiện','VU_OUTBOUND':'Vú chỉ định · khoa khác thực hiện','VU_INBOUND':'Khoa khác chỉ định · Vú thực hiện','EXTERNAL_UNRELATED':'Khoa khác chỉ định · khoa khác thực hiện'}
def _from_scaled(total):
    s=safe(total)
    return s//SCALE if s%SCALE==0 else s/SCALE
def department_revenue(rows,config=None,_scope=None):
    config=config or {};validate_config(config)
    completed=[r for r in rows if r.get('status')=='HOANTHANH' and str(r.get('in_snapshot')) in ['1','1.0']]
    if _scope is not None:
        comp_ids={id(r) for r in completed}
        scope={'records':[rec for rec in _scope['records'] if id(rec['row']) in comp_ids],
               'pending':[rec for rec in _scope['pending'] if id(rec['row']) in comp_ids]}
    else:
        scope=revenue_scope(completed,config)
    accepted=[r['row'] for r in scope['records'] if not r['pending']]
    row_metrics={}
    for row in accepted:
        grp=billing_type(row,config)
        price,_=applied_rate(row,grp,config)
        sq=scaled_quantity(row['completed_qty'])
        amt=gross_amount(row['completed_qty'],price) if price is not None else None
        row_metrics[id(row)]=(grp,sq,amt)
    def summary(key,label,own):
        sq_sum=0;rev_sum=0;miss_rec=0;miss_sq=0
        for r in own:
            _,sq,amt=row_metrics[id(r)]
            sq_sum+=sq
            if amt is not None:rev_sum+=amt
            else:miss_rec+=1;miss_sq+=sq
        return dict(key=key,label=label,records=len(own),qty=_from_scaled(sq_sum),knownRevenue=safe(rev_sum),missingRecords=miss_rec,missingQty=_from_scaled(miss_sq))
    def departments(field):
        groups={}
        for row in accepted:groups.setdefault(resolve_dept(row.get(field)) or normalize_dept(row.get(field)),[]).append(row)
        return [summary(key,NAMES.get(key,str(own[0][field])),own) for key,own in groups.items()]
    return dict(version='ALL-DEPT-1',revenue=calculate(accepted,config),byOrdering=departments('ordering_dept'),byPerforming=departments('performing_dept'),byRoute=[summary(key,LABELS[key],[r['row'] for r in scope['records'] if r['label']==key and not r['pending']]) for key in ROUTES],byBilling=[summary(key,label,[r for r in accepted if row_metrics[id(r)][0]==key]) for key,label in BILLING_NAMES.items()],records=len(accepted),pendingRecords=len(scope['pending']),pendingQty=sum_quantity(r['row']['completed_qty'] for r in scope['pending']))
def all_revenue_snapshot(rows,config=None):
    return dict(department_revenue(rows,config),sourceRows=deepcopy(rows),configuration=deepcopy(config or {}))
