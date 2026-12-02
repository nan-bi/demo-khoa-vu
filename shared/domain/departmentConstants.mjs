export const ROUTES=['VU_INTERNAL','VU_OUTBOUND','VU_INBOUND','EXTERNAL_UNRELATED'];
export const AI_VERSION='VU-REVENUE-NB-1';
export const CONFIDENCE_THRESHOLD=0.75;
export const ROUTE_NAMES={
 VU_INTERNAL:'A · Vú chỉ định / Vú làm',
 VU_OUTBOUND:'B · Vú chỉ định / khoa khác làm',
 VU_INBOUND:'C · Khoa khác chỉ định / Vú làm',
 EXTERNAL_UNRELATED:'D · Ngoài phạm vi'
};
export const ROUTE_LABELS={
 VU_INTERNAL:'Vú chỉ định · Vú thực hiện',
 VU_OUTBOUND:'Vú chỉ định · khoa khác thực hiện',
 VU_INBOUND:'Khoa khác chỉ định · Vú thực hiện',
 EXTERNAL_UNRELATED:'Khoa khác chỉ định · khoa khác thực hiện'
};
export const SCOPE_ROUTE_LABELS={
 INTERNAL:ROUTE_LABELS.VU_INTERNAL,
 OUTBOUND:ROUTE_LABELS.VU_OUTBOUND,
 INBOUND:ROUTE_LABELS.VU_INBOUND,
 EXTERNAL:'Ngoài phạm vi Khoa Vú',
 UNKNOWN:'Chưa rõ khoa · cần đối soát'
};
export const DEPARTMENT_NAMES={
 VU:'Khoa Vú',
 CDHA:'Chẩn đoán hình ảnh',
 KSKTQ:'Sức khỏe tổng quát',
 GPB:'Giải phẫu bệnh',
 XETNGHIEM:'Xét nghiệm',
 GAYME:'Gây mê hồi sức',
 UNGBUOU:'Ung bướu',
 NOI:'Nội khoa'
};
const DEPT_CODES=new Set(['VU','CDHA','KSKTQ','NOITRU','GPB','DITRUYEN','NGOAI','TAOHINH','UNGBUOU','XATRI','YHHN','XETNGHIEM','GAYME','GIAMNHE','DINHDUONG','PHCN','TAMLY','HTSS','SAN','NOI']);
const DEPT_ALIASES={'KHOA-VU':'VU','KHOA-CDHA':'CDHA','KHOA-SKTQ':'KSKTQ','SKTQ':'KSKTQ','KHOA-GMHS':'GAYME','GMHS':'GAYME','KHOA-UNGBUOU':'UNGBUOU'};
const DEPT_TEXT_NAMES={'KHOA VU':'VU','CHUYEN KHOA VU':'VU','KHOA CHAN DOAN HINH ANH':'CDHA','TRUNG TAM CHAN DOAN HINH ANH':'CDHA','KHOA XET NGHIEM':'XETNGHIEM','TRUNG TAM XET NGHIEM':'XETNGHIEM','KHOA SUC KHOE TONG QUAT':'KSKTQ','SUC KHOE TONG QUAT':'KSKTQ','KHOA UNG BUOU':'UNGBUOU'};
export const normalizeDeptText=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toUpperCase().trim().replace(/\s+/g,' ');
export function resolveDeptCode(value){
 if(typeof value==='string'){
  const upper=value.trim().toUpperCase();
  const mapped=DEPT_ALIASES[upper]||upper;
  if(DEPT_CODES.has(mapped))return mapped;
 }
 return DEPT_TEXT_NAMES[normalizeDeptText(value)]||null;
}
export const departmentKey=value=>resolveDeptCode(value)||normalizeDeptText(value);
export const money=n=>new Intl.NumberFormat('vi-VN').format(n??0);
