import {pythonTask} from '../backend/pythonClient.mjs';
import {businessDate,sumMoney,sumQuantity} from '../../shared/dataRules.mjs';
export const FIELD_LABELS={patient_name:'Họ tên người bệnh',patient_dob:'Ngày sinh đầy đủ',patient_age:'Tuổi tại ngày chỉ định',order_id:'Khóa dòng nội bộ',patient_id:'Mã bệnh nhân',visit_id:'Mã lượt',service_code:'Mã dịch vụ',service_name:'Tên dịch vụ',ordered_at:'Ngày chỉ định',completed_at:'Ngày hoàn thành',result_returned_at:'Thời điểm trả kết quả',status:'Trạng thái',quantity:'SL chỉ định',completed_qty:'SL hoàn thành',unit_price_vnd:'Đơn giá VND',gross_order_vnd:'Trước giảm chỉ định VND',net_order_vnd:'Sau giảm chỉ định VND',completed_gross_vnd:'Trước giảm hoàn thành VND',completed_net_vnd:'Sau giảm/phân bổ VND',discount_known:'Đã biết giảm giá',discount_vnd:'Giảm giá VND',price_mode:'Cơ chế giá',package_id:'Mã gói',package_allocation_vnd:'Phân bổ gói VND',ordering_dept:'Khoa chỉ định',performing_dept:'Khoa thực hiện',performing_room:'Phòng thực hiện',imaging_doctor:'Bác sĩ CĐHA',clinical_doctor:'Bác sĩ lâm sàng',performing_doctor_name:'Bác sĩ thực hiện',ordering_doctor_name:'Bác sĩ chỉ định',source_file:'File nguồn',source_sheet:'Sheet nguồn',source_row:'Dòng nguồn',source_file_hash:'SHA-256 file gốc',drug_cost_vnd:'Dược VND',material_cost_vnd:'VTTH VND',in_snapshot:'Trong kỳ chốt',birads:'BI-RADS từ nguồn',encounter_type:'Loại lượt',location:'Địa điểm',revision:'Phiên bản dòng'};
export const NUMERIC_FIELDS=['patient_age','quantity','completed_qty','unit_price_vnd','discount_known','discount_vnd','package_allocation_vnd','in_snapshot','drug_cost_vnd','material_cost_vnd','birads'];
export const EDIT_FIELDS=['patient_name','patient_dob','patient_age','service_code','service_name','ordered_at','completed_at','status','quantity','completed_qty','unit_price_vnd','discount_known','discount_vnd','price_mode','package_id','package_allocation_vnd','ordering_dept','performing_dept','performing_room','imaging_doctor','clinical_doctor','ordering_doctor_name','performing_doctor_name','drug_cost_vnd','material_cost_vnd','in_snapshot','encounter_type','location','result_returned_at','birads'];
export const sourceKey=r=>JSON.stringify([r.source_file||'Nguồn hiện tại',r.source_sheet||'CANONICAL']);
export async function editedRow(before,patch,catalog){
 return pythonTask('edit',{before,patch,catalog});
}
export async function saveDataEdit(state,{index,patch,reason,expectedRevision,actor='Nhập / đối soát'},catalog){
 return pythonTask('apply-edit',{state,index,patch,reason,expectedRevision,actor,catalog});
}
export function dataView(rows,{source='all',group='all',status='all',search='',from,toExclusive,basis='completed_at'}={},catalog=[]){
 const groups=new Map(catalog.map(c=>[c.code,c.group])),needle=search.trim().toLocaleLowerCase('vi');
 return rows.map((row,index)=>({row,index})).filter(({row})=>{
  if(source!=='all'&&sourceKey(row)!==source||group!=='all'&&groups.get(row.service_code)!==group||status!=='all'&&row.status!==status)return false;
  if(basis!=='all'){const day=businessDate(row[basis]);if(!day||day<from||day>=toExclusive)return false;}
  return !needle||Object.values(row).some(v=>v!=null&&String(v).toLocaleLowerCase('vi').includes(needle));
 });
}
export function chartDetails(entries,focus,catalog){
 const groups=new Map(catalog.map(c=>[c.code,c.group]));
 return entries.filter(({row})=>{
  if(row.status!=='HOANTHANH'||+row.in_snapshot!==1||focus.metric==='net'&&row.completed_net_vnd==null)return false;
  if(focus.kind==='day'&&String(row.patient_id||'').startsWith('SUMMARY-')&&String(row.visit_id||'').startsWith('WK-'))return false;
  const name=focus.kind==='day'?businessDate(row.completed_at):focus.kind==='group'?groups.get(row.service_code):row.clinical_doctor||row.ordering_doctor_name||row.ordering_doctor_id;
  return (name||'Chưa có thông tin')===focus.value;
 });
}
export function chartSummary(rows,catalog){
 const groups=new Map(catalog.map(c=>[c.code,c.group])),completed=rows.filter(r=>r.status==='HOANTHANH'&&+r.in_snapshot===1);
 const series=key=>{const map=new Map();for(const r of completed){const name=key(r)||'Chưa có thông tin';if(!map.has(name))map.set(name,[]);map.get(name).push(r);}return [...map].map(([name,rs])=>({name,qty:sumQuantity(rs.map(r=>r.completed_qty)),gross:sumMoney(rs.map(r=>r.completed_gross_vnd)),net:sumMoney(rs.filter(r=>r.completed_net_vnd!=null).map(r=>r.completed_net_vnd)),missing:rs.filter(r=>r.completed_net_vnd==null).length}));};
 return {qty:sumQuantity(completed.map(r=>r.completed_qty)),gross:sumMoney(completed.map(r=>r.completed_gross_vnd)),net:sumMoney(completed.filter(r=>r.completed_net_vnd!=null).map(r=>r.completed_net_vnd)),missing:completed.filter(r=>r.completed_net_vnd==null).length,days:series(r=>businessDate(r.completed_at)).sort((a,b)=>a.name.localeCompare(b.name)),groups:series(r=>groups.get(r.service_code)),doctors:series(r=>r.clinical_doctor||r.ordering_doctor_name||r.ordering_doctor_id),performed:completed.length};
}
