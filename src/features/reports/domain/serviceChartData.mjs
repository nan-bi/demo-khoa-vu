import {SERVICE_KINDS,sumMoney,sumQuantity} from '../../../../shared/domain/calculationPayload.mjs';

export function isInpatientAggregate(line){
 return ['NOI-TRU-VU','DK-NOI-TRU'].includes(line.code||line.service_code);
}

// Aggregate the existing calculated lines, never recompute price or package allocations.
export function revenueChartRows(lines=[]){
 const services=new Map();
 for(const line of lines){
  if(isInpatientAggregate(line))continue;
  if(!services.has(line.code))services.set(line.code,{key:line.code,label:line.name,kind:line.kind||'OTHER',lines:[]});
  services.get(line.code).lines.push(line);
 }
 return [...services.values()].map(service=>{
  const known=service.lines.filter(line=>line.revenue!=null),missing=service.lines.filter(line=>line.revenue==null);
  const types=[...new Set(known.map(line=>line.type))];
  return {...service,value:known.length?sumMoney(known.map(line=>line.revenue)):null,
   segments:types.map(type=>({key:type,value:sumMoney(known.filter(line=>line.type===type).map(line=>line.revenue))})),
   missingQty:sumQuantity(missing.map(line=>line.qty)),missingRecords:missing.reduce((n,line)=>n+line.recordCount,0)};
 }).sort((a,b)=>(b.value??-1)-(a.value??-1)||a.label.localeCompare(b.label,'vi'));
}

// Color segments by clinical service group / indication (Khám, Siêu âm, X-quang, MRI, Sinh thiết, GPB, Phẫu thuật, Xét nghiệm...)
export function serviceGroupChartRows(lines=[],catalog=[]){
 const groupByCode=new Map(catalog.map(c=>[c.code,c.group]));
 const deptByCode=new Map(catalog.map(c=>[c.code,c.dept]));
 const services=new Map();
 for(const line of lines){
  if(isInpatientAggregate(line))continue;
  const groupName=groupByCode.get(line.code)||SERVICE_KINDS[line.kind]||'Chỉ định chuyên khoa khác';
  const deptName=deptByCode.get(line.code)||'';
  if(!services.has(line.code))services.set(line.code,{key:line.code,label:line.name,groupName,subLabel:`${line.code} · ${groupName}${deptName?` (${deptName})`:''}`,lines:[]});
  services.get(line.code).lines.push(line);
 }
 return [...services.values()].map(service=>{
  const known=service.lines.filter(line=>line.revenue!=null),missing=service.lines.filter(line=>line.revenue==null);
  const total=known.length?sumMoney(known.map(line=>line.revenue)):null;
  return {...service,value:total,
   segments:total!=null?[{key:service.groupName,value:total}]:[],
   missingQty:sumQuantity(missing.map(line=>line.qty)),missingRecords:missing.reduce((n,line)=>n+line.recordCount,0)};
 }).sort((a,b)=>(b.value??-1)-(a.value??-1)||a.label.localeCompare(b.label,'vi'));
}

export function serviceGroupLegend(chartRows=[]){
 const seen=new Set();
 const legend=[];
 for(const r of chartRows){
  if(r.groupName&&!seen.has(r.groupName)){
   seen.add(r.groupName);
   legend.push({key:r.groupName,label:r.groupName});
  }
 }
 return legend;
}
