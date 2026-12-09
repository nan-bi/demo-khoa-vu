import departmentLabels from '../data/departmentLabels.json' with {type:'json'};
import legacyLabels from '../config/legacyDomainLabels.json' with {type:'json'};
export const ROUTES=['VU_INTERNAL','VU_OUTBOUND','VU_INBOUND','EXTERNAL_UNRELATED'];
export const AI_VERSION='VU-REVENUE-NB-1';
export const CONFIDENCE_THRESHOLD=0.75;
export const ROUTE_NAMES={
 VU_INTERNAL:'A · Khoa Một chỉ định / Khoa Một làm',
 VU_OUTBOUND:'B · Khoa Một chỉ định / khoa khác làm',
 VU_INBOUND:'C · Khoa khác chỉ định / Khoa Một làm',
 EXTERNAL_UNRELATED:'D · Ngoài phạm vi'
};
export const ROUTE_LABELS={
 VU_INTERNAL:'Khoa Một chỉ định · Khoa Một thực hiện',
 VU_OUTBOUND:'Khoa Một chỉ định · khoa khác thực hiện',
 VU_INBOUND:'Khoa khác chỉ định · Khoa Một thực hiện',
 EXTERNAL_UNRELATED:'Khoa khác chỉ định · khoa khác thực hiện'
};
export const SCOPE_ROUTE_LABELS={
 INTERNAL:ROUTE_LABELS.VU_INTERNAL,
 OUTBOUND:ROUTE_LABELS.VU_OUTBOUND,
 INBOUND:ROUTE_LABELS.VU_INBOUND,
 EXTERNAL:'Ngoài phạm vi Khoa Một',
 UNKNOWN:'Chưa rõ khoa · cần đối soát'
};
export const REAL_DEPARTMENT_NAMES={
 VU:'Khoa Vú',CDHA:'Khoa Chẩn đoán hình ảnh',KSKTQ:'Khoa Khám sức khỏe tổng quát',
 NOITRU:'Khoa Nội trú',GPB:'Khoa Giải phẫu bệnh',DITRUYEN:'Khoa Di truyền',
 NGOAI:'Khoa Ngoại',TAOHINH:'Khoa Tạo hình',UNGBUOU:'Khoa Ung bướu',
 XATRI:'Khoa Xạ trị',YHHN:'Khoa Y học hạt nhân',XETNGHIEM:'Khoa Xét nghiệm',
 GAYME:'Khoa Gây mê hồi sức',GIAMNHE:'Khoa Chăm sóc giảm nhẹ',DINHDUONG:'Khoa Dinh dưỡng',
 PHCN:'Khoa Phục hồi chức năng',TAMLY:'Khoa Tâm lý',HTSS:'Khoa Hỗ trợ sinh sản',
 SAN:'Khoa Sản',NOI:'Khoa Nội'
};
const SIMULATED_LABEL_VALUES=new Set(Object.values(departmentLabels.labels));
export const isSyntheticRow=row=>{
 if(!row||typeof row!=='object')return false;
 if(Number(row.is_synthetic)===1)return true;
 const code=String(row.service_code||'');
 const oid=String(row.order_id||'');
 return code.startsWith('SYN-')||code.startsWith('RND-')||oid.startsWith('SYN-')||oid.startsWith('SIM-')||oid.startsWith('ORD-SIM');
};
export const isSourcedRealRow=row=>Boolean(row&&typeof row==='object'&&!isSyntheticRow(row)&&(row.source_file||String(row.order_id||'').startsWith('LOCAL-WK-')||String(row.order_id||'').startsWith('LOCAL-DK-')||row.his_order_id));
export const isRealDataset=rows=>Array.isArray(rows)&&rows.some(isSourcedRealRow);
export function resolveRealDeptLabel(key,rows=[],field='performing_dept'){
 const real=isRealDataset(rows);
 for(const r of rows){
  if(isSyntheticRow(r))continue;
  const raw=String(r?.[field]||'').trim();
  if(!raw||SIMULATED_LABEL_VALUES.has(raw))continue;
  if(departmentKey(raw)===key&&(raw.length>key.length+2||raw.includes(' '))&&!/^KHOA\s+(MOT|HAI|BA|BON|NAM|SAU|BAY|TAM|CHIN|MUOI)$/i.test(normalizeDeptText(raw))){
   return raw;
  }
 }
 if(real&&REAL_DEPARTMENT_NAMES[key])return REAL_DEPARTMENT_NAMES[key];
 return DEPARTMENT_NAMES[key]||key;
}
export const DEPARTMENT_NAMES=departmentLabels.labels;
const DEPT_CODES=new Set(['VU','CDHA','KSKTQ','NOITRU','GPB','DITRUYEN','NGOAI','TAOHINH','UNGBUOU','XATRI','YHHN','XETNGHIEM','GAYME','GIAMNHE','DINHDUONG','PHCN','TAMLY','HTSS','SAN','NOI']);
const DEPT_ALIASES={'KHOA-VU':'VU','KHOA-CDHA':'CDHA','KHOA-SKTQ':'KSKTQ','SKTQ':'KSKTQ','KHOA-GMHS':'GAYME','GMHS':'GAYME','KHOA-UNGBUOU':'UNGBUOU'};
const DEPT_TEXT_NAMES=departmentLabels.names;
export const normalizeDeptText=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toUpperCase().trim().replace(/\s+/g,' ');
export function resolveDeptCode(value){
 if(typeof value==='string'){
  const upper=value.trim().toUpperCase();
  const mapped=DEPT_ALIASES[upper]||upper;
  if(DEPT_CODES.has(mapped))return mapped;
 }
 const normalized=normalizeDeptText(value);
 return DEPT_TEXT_NAMES[normalized]||legacyLabels.departmentNames[normalized]||null;
}
export const departmentKey=value=>resolveDeptCode(value)||normalizeDeptText(value);
export const money=n=>new Intl.NumberFormat('vi-VN').format(n??0);
