export const REVENUE_FIELDS=['service_code','service_name','price_mode','package_id','status','in_snapshot','completed_qty','unit_price_vnd','package_allocation_vnd','source_kind'];
export const revenuePayloadRows=rows=>rows.map(row=>Object.fromEntries(REVENUE_FIELDS.map(key=>[key,row[key]??null])));

export const numeric=v=>(typeof v==='number'&&Number.isFinite(v))||(typeof v==='string'&&/^-?\d+(?:\.\d{1,6})?$/.test(v));
export const integer=v=>numeric(v)&&Number.isSafeInteger(+v);
export function scaledQuantity(v){
 if(!numeric(v)||Math.abs(+v)>1e9)throw Error('Số lượng không hợp lệ hoặc vượt giới hạn.');
 const s=String(v);if(!/^-?\d+(?:\.\d{1,6})?$/.test(s))throw Error('Số lượng hỗ trợ tối đa 6 chữ số thập phân.');
 const negative=s.startsWith('-'),[whole,fraction='']=s.replace('-','').split('.');
 return (BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0')))*(negative?-1n:1n);
}
export function safeNumber(n){const value=Number(n);if(!Number.isSafeInteger(value))throw Error('Tổng vượt giới hạn số nguyên an toàn; không được phát hành báo cáo.');return value;}
export function grossAmount(qty,price){
 if(!integer(price)||+price<0)throw Error('Đơn giá phải là số nguyên VND an toàn.');
 const q=scaledQuantity(qty);if(q<0n)throw Error('Số lượng không được âm.');
 return safeNumber((q*BigInt(price)+500000n)/1000000n);
}
export const sumMoney=values=>safeNumber(values.reduce((s,v)=>{if(!integer(v))throw Error('Giá trị tiền không hợp lệ.');return s+BigInt(v)},0n));
export const sumQuantity=values=>{const total=values.reduce((s,v)=>s+scaledQuantity(v),0n);return safeNumber(total)/1000000;};

export const BILLING_TYPES={SKTQ:'Gói SKTQ',SLUT1:'Combo SLUT 1',SLUT2:'Combo SLUT 2',OTHER:'Gói khác',UNKNOWN:'Chờ phân loại',RETAIL:'CK/lẻ ngoài gói'};
export const SERVICE_KINDS={EXAM:'Khám',US:'Siêu âm vú',XR2:'X-quang vú 2D',XR3:'X-quang vú 3D',OTHER:'Dịch vụ khác'};
export const DEFAULT_SERVICE_KINDS=Object.fromEntries([['SYN-DV001','EXAM'],['SYN-DV002','EXAM'],['SYN-DV005','XR2'],['SYN-DV006','XR3'],...['008','009','010','011'].map(id=>['SYN-DV'+id,'US'])]);
export const serviceKind=(row,config={})=>(config.serviceKinds||DEFAULT_SERVICE_KINDS)[row.service_code]||'OTHER';
export function billingType(row,config={}){
 if(row.price_mode==='THEMNGOAIGOI')return 'RETAIL';
 if(row.price_mode==='MUALE'&&!row.package_id)return 'RETAIL';
 if(row.price_mode!=='TRONGGOI'||!row.package_id)return 'UNKNOWN';
 const type=config.packageTypes?.[row.package_id];
 if(!['SKTQ','SLUT1','SLUT2','OTHER'].includes(type))return 'UNKNOWN';
 if(type==='SLUT1'&&!['EXAM','US'].includes(serviceKind(row,config)))return 'UNKNOWN';
 return type;
}
export function validateRates(rates={},catalog=null){
 if(!rates||typeof rates!=='object'||Array.isArray(rates))throw Error('Bảng đơn giá không hợp lệ.');
 for(const [code,types] of Object.entries(rates)){
  if(catalog&&!catalog.some(c=>c.code===code))throw Error('Mã dịch vụ trong bảng giá chưa có trong danh mục.');
  if(!types||typeof types!=='object'||Array.isArray(types))throw Error('Nhóm đơn giá không hợp lệ.');
  for(const [type,value] of Object.entries(types))if(type==='UNKNOWN'||!Object.hasOwn(BILLING_TYPES,type)||(value!=null&&(!integer(value)||+value<0)))throw Error('Đơn giá phải là số nguyên VND không âm; để trống nếu dùng giá nguồn.');
 }
}
export function appliedRate(row,type,config={}){
 if(type==='UNKNOWN')return {price:null,basis:'Chờ phân loại gói'};
 if(row.source_kind==='SUPPLEMENTAL'){grossAmount(1,row.unit_price_vnd);return {price:+row.unit_price_vnd,basis:'Đơn giá bổ sung xác nhận'};}
 const configured=config.rates?.[row.service_code]?.[type];
 if(configured!=null){if(!integer(configured)||+configured<0)throw Error('Đơn giá cấu hình không hợp lệ.');return {price:+configured,basis:'Đơn giá cấu hình'};}
 if(type==='RETAIL')return integer(row.unit_price_vnd)?{price:+row.unit_price_vnd,basis:'Đơn giá nguồn'}:{price:null,basis:'Thiếu đơn giá'};
 if(row.package_allocation_vnd==null||!integer(row.package_allocation_vnd))return {price:null,basis:'Thiếu giá/phân bổ gói'};
 const quantity=scaledQuantity(row.completed_qty),amount=BigInt(row.package_allocation_vnd)*1000000n;
 if(quantity<=0n||amount%quantity!==0n)return {price:null,basis:'Phân bổ chưa xác định được đơn giá nguyên VND'};
 return {price:safeNumber(amount/quantity),basis:'Phân bổ nguồn / số lượng'};
}
export function revenueCalculation(rows,config={}){
 const groups=new Map();
 for(const row of rows){if(row.status!=='HOANTHANH'||+row.in_snapshot!==1)continue;const kind=serviceKind(row,config);
  const type=billingType(row,config),rate=appliedRate(row,type,config),key=JSON.stringify([row.service_code,type,rate.price,rate.basis]);
  if(!groups.has(key))groups.set(key,{key,code:row.service_code,name:row.service_name,kind,type,price:rate.price,basis:rate.basis,quantities:[],amounts:[],recordCount:0});
  const group=groups.get(key);group.quantities.push(row.completed_qty);if(rate.price!=null)group.amounts.push(grossAmount(row.completed_qty,rate.price));group.recordCount++;
 }
 const lines=[...groups.values()].map(({quantities,amounts,...group})=>{const qty=sumQuantity(quantities);return {...group,qty,revenue:group.price==null?null:sumMoney(amounts)}});
 const totals=Object.entries(SERVICE_KINDS).filter(([kind])=>kind!=='OTHER'||lines.some(r=>r.kind==='OTHER')).map(([kind,label])=>{
  const matched=lines.filter(r=>r.kind===kind);return {kind,label,qty:sumQuantity(matched.map(r=>r.qty)),knownRevenue:sumMoney(matched.filter(r=>r.revenue!=null).map(r=>r.revenue)),missingQty:sumQuantity(matched.filter(r=>r.revenue==null).map(r=>r.qty)),missingRecords:matched.filter(r=>r.revenue==null).reduce((n,r)=>n+r.recordCount,0)};
 });
 return {rulesVersion:'PRICE-QTY-2',lines,totals,knownRevenue:sumMoney(totals.map(r=>r.knownRevenue)),missingQty:sumQuantity(totals.map(r=>r.missingQty)),missingRecords:totals.reduce((n,r)=>n+r.missingRecords,0)};
}
