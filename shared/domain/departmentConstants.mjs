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
