import {buildBriefingTables} from './briefingTables.mjs';
import {effectiveSupplementalInputs} from './supplementalInputs.mjs';
import {buildSourceServiceTables,isPaperProcedure,sourceServiceKind,weeklySourceLabel} from './sourceServiceTables.mjs';
export {isPaperProcedure} from './sourceServiceTables.mjs';

const numeric=value=>value==null||value===''||!Number.isFinite(Number(value))||Number(value)<0?null:Number(value);
const doctorKey=value=>String(value||'').normalize('NFC').replace(/^(?:bác\s*sĩ|bac\s*si|bs)\.?\s*/i,'').trim().toLocaleLowerCase('vi');
const chart=(title,unit,categories,series)=>({title,unit,categories,series});
const table=(title,headers,rows)=>({title,headers,rows});

export function buildPaperBriefingSupplement({rows=[],computed,ops={},rangeLabel='',sourceInputs={}}){
 const base=buildBriefingTables({computed,ops,rangeLabel,sourceInputs});
 const weekly=buildSourceServiceTables(rows,computed);
 const values=sourceInputs.values||{};
 const manual=ops.paperPeriods?.[rangeLabel]||{};
 const effective=effectiveSupplementalInputs(manual,values);
 const conflict=(key,doctor)=>sourceInputs.conflicts?.some(item=>item.key===key&&(!doctor||!item.doctor||doctorKey(item.doctor)===doctorKey(doctor)));
 const summaryRows=rows.some(row=>String(row.patient_id||'').startsWith('SUMMARY-')||String(row.visit_id||'').startsWith('WK-'));
 const visits=base[3].tables[0].rows.map(row=>[row[0],...['visits','revisits'].map((key,index)=>{
  const source=Object.entries(values[key]||{}).find(([name])=>doctorKey(name)===doctorKey(row[0]))?.[1];
  return conflict(key,row[0])?null:source?numeric(source.value):summaryRows?null:row[index+1];
 })]);
 const doctors=new Map(visits.map(row=>[doctorKey(row[0]),row[0]]));
 for(const name of Object.keys(values.workDays||{}))if(!doctors.has(doctorKey(name)))doctors.set(doctorKey(name),name);
 const days=[...doctors.values()].filter(name=>name!=='Chưa phân bổ').map(doctor=>{
  const source=Object.entries(values.workDays||{}).find(([name])=>doctorKey(name)===doctorKey(doctor))?.[1];
  const entered=Object.entries(effective.workDays||{}).find(([name])=>doctorKey(name)===doctorKey(doctor))?.[1];
  return {doctor,value:conflict('workDays',doctor)?null:numeric(source?.value??entered),source,conflict:!!conflict('workDays',doctor)};
 });
 const clinic=weekly.clinical;
 const sourceGroups=new Map();
 for(const row of rows){
  if(!(numeric(row.completed_qty)>0))continue;
  const kind=sourceServiceKind(row);
  if(!kind)continue;
  const qty=numeric(row.completed_qty),source=weeklySourceLabel(row,computed);
  if(source==='SKTQ'&&['us','xq','cem'].includes(kind)){
   const label=String(row.performing_room||'').trim()||'Chưa rõ nơi thực hiện';
   if(!sourceGroups.has(label))sourceGroups.set(label,[label,0,0]);
   sourceGroups.get(label)[kind==='us'?1:2]+=qty;
  }
 }
 const sites=[...sourceGroups.values()];
 const sources=weekly.sources;
 const procedureRows=rows.filter(row=>numeric(row.completed_qty)>0&&isPaperProcedure(row));
 const procedures=new Map();
 for(const row of procedureRows){
  const code=String(row.service_code||'');
  const name=String(row.service_name||code);
  const key=JSON.stringify([code,name]);
  if(!procedures.has(key))procedures.set(key,{code,name,qty:0,gross:0,missing:0,sourceRows:[]});
  const item=procedures.get(key);
  item.qty+=numeric(row.completed_qty);
  const amount=numeric(row.completed_gross_vnd);
  if(amount==null)item.missing++;else item.gross+=amount;
  if(row.source_row!=null)item.sourceRows.push(row.source_row);
 }
 const interventions=[...procedures.values()];
 const pathology=base[1].tables[0].rows.map(([label,value],index)=>{
  if(index===2&&values.br5PlusCount?.value!=null)return ['BI-RADS từ 5 trở lên',conflict('br5PlusCount')?null:numeric(values.br5PlusCount.value)];
  if(index===3&&values.atLeast40Count?.value!=null)return ['Khách X-quang từ 40 tuổi',conflict('atLeast40Count')?null:numeric(values.atLeast40Count.value)];
  const key=['benignCount','br4Count','br5Count','over40Count'][index];
  return [label,conflict(key)?null:numeric(value)];
 });
 const cdha=weekly.imaging;
 return [
  {id:1,title:'Cơ cấu doanh thu',charts:[chart('Bốn nguồn doanh thu, UpSale đã nằm trong ngoại trú','VND',base[0].tables[0].rows.map(row=>row[0]),[{name:'Tiền nguồn trước giảm',values:base[0].tables[0].rows.map(row=>row[1])}])],tables:[],note:'Tổng và các khoản lấy từ kỳ đang chọn. UpSale không cộng thêm lần nữa; tiền trước giảm không phải thực thu.'},
  {id:2,title:'Siêu âm, X-quang và theo dõi chuyên môn',charts:[chart('Chỉ số bệnh lý và độ tuổi','ca / khách theo nguồn',pathology.map(row=>row[0]),[{name:'Số ghi trong nguồn hoặc bổ sung',values:pathology.map(row=>row[1])}]),chart('SKTQ và UpSale theo nơi thực hiện','dịch vụ',sites.map(row=>row[0]),[{name:'Siêu âm',values:sites.map(row=>row[1])},{name:'X-quang',values:sites.map(row=>row[2])}])],tables:[table('SKTQ và UpSale theo nơi thực hiện',['Nơi thực hiện','Siêu âm','X-quang'],sites)],note:'Các chỉ số bệnh lý/tuổi có thể giao nhau, không cộng thành tổng khách. Giữ nguyên ngưỡng trên 40 hoặc từ 40 và BI-RADS 5 hoặc từ 5 theo nguồn.'},
  {id:3,title:'Công việc bác sĩ lâm sàng',charts:[chart('Dịch vụ theo bác sĩ chỉ định','đơn vị dịch vụ',clinic.rows.map(row=>row[0]),[{name:'Tổng dịch vụ chỉ định',values:clinic.rows.map(row=>row.slice(1).reduce((sum,value)=>sum+value,0))}])],tables:[clinic],note:'Tên bác sĩ và các cột dịch vụ lấy từ file của kỳ đang chọn. Chỉ cộng phân bổ có trong nguồn; không tự chia đều hoặc mang danh sách tuần khác sang.'},
  {id:4,title:'Ngày làm việc, lượt khám và tái khám',charts:[chart('Khám và tái khám theo bác sĩ','lượt',visits.map(row=>row[0]),[{name:'Lượt khám',values:visits.map(row=>row[1])},{name:'Tái khám',values:visits.map(row=>row[2])}])],tables:[table('Ngày làm việc theo bác sĩ',['Bác sĩ','Ngày làm việc'],days.map(row=>[row.doctor,row.value]))],days,note:'Tái khám nằm trong lượt khám, không cộng hai cột. Nguồn tổng hợp chưa đọc được số khám/tái khám theo bác sĩ thì giữ chưa có dữ liệu, không suy từ số dịch vụ. Ngày làm việc ưu tiên nguồn, thiếu mới bổ sung riêng kỳ; không lấy lịch mẫu.'},
  {id:5,title:'Cận lâm sàng theo nguồn chỉ định',charts:[chart('Dịch vụ cận lâm sàng theo nguồn','đơn vị dịch vụ',sources.headers.slice(1,-1),sources.rows.map(row=>({name:row[0],values:row.slice(1,-1)})))],tables:[],note:'Mỗi dịch vụ giữ đúng tên từ file trong kỳ; các nguồn là các góc nhìn của cùng dữ liệu. Không cộng thủ thuật có hướng dẫn siêu âm như một dịch vụ siêu âm riêng.'},
  {id:6,title:'Phẫu thuật và can thiệp theo dịch vụ Excel',charts:[chart('Sản lượng dịch vụ phẫu thuật, can thiệp','đơn vị dịch vụ',interventions.map(row=>row.name),[{name:'Số lượng nguồn',values:interventions.map(row=>row.qty)}])],tables:[table('Số lượng và tiền can thiệp từ nguồn',['Mã dịch vụ','Tên dịch vụ','Số lượng','Tiền trước giảm (VND)','Dòng Excel'],interventions.map(row=>[row.code,row.name,row.qty,row.missing?`${row.gross.toLocaleString('vi-VN')} (thiếu ${row.missing} dòng)`:row.gross,row.sourceRows.join(', ')]))],note:'Giữ số lượng và số tiền đã đọc từ Excel, không đặt công thức mới. Không cộng xét nghiệm tế bào/mô bệnh học hoặc PHCN vào can thiệp. Số đơn vị dịch vụ không đồng nhất số ca duy nhất hay thời lượng.'},
  {id:7,title:'Công việc bác sĩ chẩn đoán hình ảnh',charts:[chart('Sản lượng theo bác sĩ chẩn đoán hình ảnh','đơn vị dịch vụ',cdha.rows.map(row=>row[0]),[{name:'Tổng dịch vụ thực hiện',values:cdha.rows.map(row=>row.slice(1).reduce((sum,value)=>sum+value,0))}])],tables:[cdha],note:'Tên bác sĩ và dịch vụ lấy từ file của kỳ đang chọn. Không suy bác sĩ CĐHA từ bác sĩ chỉ định; thiếu phân bổ giữ Chưa phân bổ. Không dùng danh sách tên mẫu.'}
 ];
}
