import {businessDate,sumQuantity} from '../../shared/dataRules.mjs';
import {resolveDeptCode} from '../../../shared/domain/departmentConstants.mjs';
import {weekBounds,formatViDate,sourceIdOfRow} from '../reports/ingestion/importStages.mjs';
import {isInpatientAggregate} from '../reports/domain/serviceChartData.mjs';

export function activityWeek(row){
 const weekly=String(row.patient_id||'').startsWith('SUMMARY-')&&String(row.visit_id||'').startsWith('WK-');
 const day=weekly?businessDate(row.ordered_at)||businessDate(row.completed_at):businessDate(row.completed_at);
 return day?weekBounds(day).weekStart:null;
}

export function weeklyActivity(rows=[]){
 const completed=rows.filter(row=>row.status==='HOANTHANH'&&Number(row.in_snapshot)===1&&!isInpatientAggregate(row));
 const weeks=new Map();
 let missingWeek=0;
 for(const row of completed){
  const start=activityWeek(row);
  if(!start){missingWeek++;continue;}
  if(!weeks.has(start)){
   const end=weekBounds(start).weekEnd;
   weeks.set(start,{name:start,label:`${formatViDate(start)} – ${formatViDate(end)}`,rows:[]});
  }
  weeks.get(start).rows.push(row);
 }
 const services=[];
 const totals=[...weeks.values()].sort((a,b)=>a.name.localeCompare(b.name)).map(week=>{
  const map=new Map();
  for(const row of week.rows){
   const code=row.service_code||'',name=row.service_name||code||'Chưa có tên dịch vụ';
   const key=code||name;
   if(!map.has(key))map.set(key,{code,name,rows:[]});
   map.get(key).rows.push(row);
  }
  for(const service of map.values())services.push({key:JSON.stringify([week.name,service.code||service.name]),week:week.name,weekLabel:week.label,code:service.code,name:service.name,qty:sumQuantity(service.rows.map(row=>row.completed_qty)),ordered:sumQuantity(service.rows.filter(row=>resolveDeptCode(row.ordering_dept)==='VU').map(row=>row.completed_qty)),performed:sumQuantity(service.rows.filter(row=>resolveDeptCode(row.performing_dept)==='VU').map(row=>row.completed_qty))});
  return {name:week.name,label:week.label,qty:sumQuantity(week.rows.map(row=>row.completed_qty)),records:week.rows.length};
 });
 return {totals,services,qty:sumQuantity(totals.map(week=>week.qty)),missingWeek};
}

export function weeklyComparison(rows=[],preferredSourceIds=[]){
 const preferred=new Set(preferredSourceIds),candidates=new Map();
 for(const row of rows){
  if(row.status!=='HOANTHANH'||Number(row.in_snapshot)!==1||isInpatientAggregate(row))continue;
  if(!String(row.patient_id||'').startsWith('SUMMARY-')||!String(row.visit_id||'').startsWith('WK-'))continue;
  const week=activityWeek(row);
  if(!week)continue;
  if(!candidates.has(week))candidates.set(week,new Set());
  candidates.get(week).add(sourceIdOfRow(row));
 }
 const allowed=new Map(),overlaps=[];
 for(const [week,sources] of candidates){
  const selected=[...sources].filter(source=>preferred.has(source));
  if(sources.size===1)allowed.set(week,[...sources][0]);
  else if(selected.length===1)allowed.set(week,selected[0]);
  else{allowed.set(week,null);overlaps.push(week);}
 }
 const selectedRows=rows.filter(row=>{
  const week=activityWeek(row),summary=String(row.patient_id||'').startsWith('SUMMARY-')&&String(row.visit_id||'').startsWith('WK-');
  return !summary||!allowed.has(week)||allowed.get(week)===sourceIdOfRow(row);
 });
 const generated=code=>/^DV-[A-F0-9]{8}$/.test(code||'');
 const serviceName=row=>String(row.service_name||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('vi');
 const knownCodes=new Map();
 for(const row of selectedRows){
  if(!row.service_code||generated(row.service_code)||!serviceName(row))continue;
  if(!knownCodes.has(serviceName(row)))knownCodes.set(serviceName(row),new Set());
  knownCodes.get(serviceName(row)).add(row.service_code);
 }
 const aligned=selectedRows.map(row=>{
  const codes=knownCodes.get(serviceName(row));
  const code=generated(row.service_code)&&codes?.size===1?[...codes][0]:row.service_code;
  return code===row.service_code?row:{...row,service_code:code};
 });
 return {...weeklyActivity(aligned),overlaps,rows:selectedRows};
}
