import {parseDoctorCounts} from './standardGiaoBanModel.mjs';
import {resolveDeptCode} from '../../../../shared/domain/departmentConstants.mjs';

const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const number=value=>value==null||value===''||!Number.isFinite(Number(value))?null:Number(value);
const procedureCodes=new Set(['FA.07.0059','E39.0195','FA.06.0162','E39.0203','E39.0194','GM.0201','E03.0348','E39.0204','E30.0422','E39.0177','E39.0196','E39.0197','FA.06.0151','FA.06.0152','E39.0198','E39.0214']);
const excluded=name=>/xet nghiem|mo benh hoc|te bao hoc|giai phau benh|nhuom|hoa mo mien dich|phuc hoi chuc nang|parafin/.test(name);

export function isPaperProcedure(row){
 const name=norm(row.service_name);
 if(excluded(name))return false;
 return /can thiep|phau thuat|thu thuat/.test(norm(row.group))||procedureCodes.has(String(row.service_code||'').trim())||/\b(?:vae|vabb|fna|cnb|cas)\b|phau thuat|tieu phau|choc hut|sinh thiet|tiem xo|hut.*(?:ap xe|abces|dich tu|mau tu)|dinh vi.*(?:kim|clip|marker)/.test(name);
}

export function sourceServiceKind(row){
 const name=norm(row.service_name),code=String(row.service_code||'');
 if(isPaperProcedure(row))return 'interv';
 if(excluded(name))return null;
 if(code.startsWith('FA.04.')||/sieu am|\babus\b/.test(name))return 'us';
 if(code.startsWith('FA.05.')||/x.quang|xquang|tomosynthesis|nhu anh|\bcem\b/.test(name))return /\bcem\b/.test(name)?'cem':'xq';
 if(['FA.01.0013','FA.01.0066'].includes(code)||/cong huong tu|\bmri\b/.test(name))return 'mri';
 if(/kham|tai kham/.test(name)||norm(row.group)==='kham vu')return 'exam';
 if(row.imaging_doctor||/chan doan hinh anh|can lam sang|cdha/.test(norm(row.group)))return 'imaging';
 return null;
}

export function weeklySourceLabel(row,computed){
 const code=String(row.service_code||'');
 if(code.startsWith('KSKTQ-')||resolveDeptCode(row.ordering_dept)==='KSKTQ'||norm(row.service_name).includes('upsale'))return 'SKTQ';
 if(code.startsWith('CK-KHAC-'))return 'CK Khác';
 const dept=resolveDeptCode(row.ordering_dept);
 return dept==='VU'?computed.vuSourceLabel:dept?'CK Khác':'Chưa rõ nguồn';
}

function increment(matrix,identity,key,qty){
 if(!matrix.has(identity))matrix.set(identity,new Map());
 const counts=matrix.get(identity);
 counts.set(key,(counts.get(key)||0)+qty);
}

function matrixTable(title,firstColumn,matrix,services,total=false){
 const columns=[...services.values()];
 const names=columns.map(item=>item.name);
 const headers=columns.map(item=>names.filter(name=>name===item.name).length>1&&item.code?`${item.name} (${item.code})`:item.name);
 return {title,headers:[firstColumn,...headers,...(total?['Tổng']:[])],rows:[...matrix].map(([identity,counts])=>{
  const values=columns.map(item=>counts.get(item.key)||0);
  return [identity,...values,...(total?[values.reduce((sum,value)=>sum+value,0)]:[])];
 })};
}

export function buildSourceServiceTables(rows=[],computed={}){
 const clinical=new Map(),imaging=new Map(),sources=new Map();
 const clinicalServices=new Map(),imagingServices=new Map(),sourceServices=new Map(),procedures=new Map();
 const revenue=new Map();
 for(const row of rows){
  const qty=number(row.completed_qty),code=String(row.service_code||'').trim(),name=String(row.service_name||code).trim();
  if(!(qty>0)||!name||/^(?:DK-|NOI-TRU)/.test(code))continue;
  const kind=sourceServiceKind(row),key=JSON.stringify([code,name]),service={key,code,name};
  const technical=kind!=null&&kind!=='exam';
  const clinician=row.clinical_doctor||row.ordering_doctor_name;
  if(kind!=='exam'&&(technical||clinician)){
   clinicalServices.set(key,service);
   for(const [doctor,count] of Object.entries(parseDoctorCounts(clinician,qty)))increment(clinical,doctor,key,count);
  }
  if(technical){
   imagingServices.set(key,service);
   if(!revenue.has(key))revenue.set(key,{...service,qty:0,gross:0,net:0,missingGross:0,missingNet:0,knownNet:0});
   const item=revenue.get(key);
   item.qty+=qty;
   for(const [field,missing] of [['gross','missingGross'],['net','missingNet']]){
    const amount=number(row[`completed_${field}_vnd`]);
    if(amount==null)item[missing]++;else{item[field]+=amount;if(field==='net')item.knownNet++;}
   }
   for(const [doctor,count] of Object.entries(parseDoctorCounts(row.imaging_doctor,qty)))increment(imaging,doctor,key,count);
   if(kind!=='interv'){
    sourceServices.set(key,service);
    increment(sources,weeklySourceLabel(row,computed),key,qty);
   }
  }
  if(kind==='interv'){
   if(!procedures.has(key))procedures.set(key,{...service,qty:0,gross:0,missing:0});
   const item=procedures.get(key),amount=number(row.completed_gross_vnd);
   item.qty+=qty;
   if(amount==null)item.missing++;else item.gross+=amount;
  }
 }
 const procedureRows=[...procedures.values()];
 const revenueRows=[...revenue.values()];
 const includeNet=revenueRows.some(item=>item.knownNet>0);
 const amount=(value,missing)=>missing?`${value.toLocaleString('vi-VN')} (thiếu ${missing} dòng)`:value;
 const revenueValues=item=>[item.code,item.name,item.qty,amount(item.gross,item.missingGross),...(includeNet?[amount(item.net,item.missingNet)]:[])];
 const total=revenueRows.reduce((sum,item)=>({code:'',name:'Tổng',qty:sum.qty+item.qty,gross:sum.gross+item.gross,net:sum.net+item.net,missingGross:sum.missingGross+item.missingGross,missingNet:sum.missingNet+item.missingNet}),{qty:0,gross:0,net:0,missingGross:0,missingNet:0});
 return {
  clinical:matrixTable('Theo bác sĩ và dịch vụ trong file','Bác sĩ',clinical,clinicalServices),
  sources:matrixTable('Dịch vụ cận lâm sàng trong file theo nguồn','Nguồn',sources,sourceServices,true),
  imaging:matrixTable('Bác sĩ và dịch vụ thực hiện','Bác sĩ',imaging,imagingServices),
  procedures:{title:'Dịch vụ phẫu thuật và can thiệp trong file',headers:['Dịch vụ','Số lượng','Tiền trước giảm (VND)'],rows:procedureRows.map(item=>[item.name,item.qty,item.missing?`${item.gross.toLocaleString('vi-VN')} (thiếu ${item.missing} dòng)`:item.gross])},
  serviceRevenue:{title:'Sản lượng và doanh thu theo dịch vụ',headers:['Mã dịch vụ','Dịch vụ','Số lượng hoàn thành','Doanh thu nguồn trước giảm (VND)',...(includeNet?['Sau giảm đã biết (VND)']:[])],rows:revenueRows.length?[...revenueRows.map(revenueValues),revenueValues(total)]:[]},
  interventionQty:procedureRows.reduce((sum,item)=>sum+item.qty,0)
 };
}

export function withSourceServiceTables(slides,weekly){
 const replacements={3:weekly.clinical,5:weekly.sources,6:weekly.procedures,7:weekly.serviceRevenue};
 return slides.map(slide=>{
  const table=replacements[slide.id];
  if(!table)return slide;
  const metrics=slide.id===6?[
   ...(weekly.interventionQty>0?[{label:'Can thiệp hoàn thành',value:weekly.interventionQty,unit:'đơn vị dịch vụ'}]:[]),
   ...slide.metrics.filter(item=>item.label==='Phục hồi chức năng'&&item.value>0)
  ]:slide.metrics;
  return {...slide,sourceDriven:true,metrics,tables:[{...table,displayRows:table.rows.map(row=>row.map(value=>value==null?'Chưa có dữ liệu':typeof value==='number'?value.toLocaleString('vi-VN'):String(value)))}]};
 });
}
