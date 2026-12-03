import React,{useState} from 'react';
import {Alert,Button,Drawer,Space,Table,Tag,message} from 'antd';
import ColumnMapping from './ColumnMapping.jsx';
import {downloadSheetsWorkbook} from '../export/templateExport.mjs';
const labels={patient_id:'Mã BN',visit_id:'Mã lượt',service_code:'Mã DV',ordering_dept:'Khoa chỉ định',performing_dept:'Khoa thực hiện',ordered_at:'Ngày chỉ định',quantity:'Số lượng',completed_qty:'Số lượng hoàn thành',unit_price_vnd:'Đơn giá',status:'Trạng thái',price_mode:'Chế độ giá',discount_known:'Đã biết giảm giá',in_snapshot:'Trong snapshot'};
export default function ReferenceTables({tables=[],preview=false,onMap,disabled,embedded=false}){
 const [selected,setSelected]=useState(null);
 const Heading=embedded?'h3':'h2';
 if(!tables.length)return null;
 async function download(table,template=false){
  try{
   // A blank schema is deliberate: reference totals must never become service transactions.
   const columns=template?Object.keys(labels):table.columns;
   const mainRows=template?[columns]:[columns,...table.rows.map(r=>columns.map(c=>r?.[c]??null))];
   const sheets=[{name:template?'CANONICAL':'BANG_NGUON',rows:mainRows}];
   if(template)sheets.push({name:'HUONG_DAN',rows:[['Trường','Nội dung'],...Object.entries(labels),['Lưu ý','Điền từ dữ liệu nguồn đã xác nhận. Không sao chép số tổng thành dòng dịch vụ; không cần mã chỉ định.']]});
   await downloadSheetsWorkbook({fileName:template?'MAU_BO_SUNG_DICH_VU.xlsx':'BANG_'+table.sheet.replace(/[^\p{L}\p{N}_-]/gu,'_')+'.xlsx',sheets});
  }catch(e){message.error(e.message);}
 }
 return <section className={embedded?'reference-tables':'panel'} style={{marginTop:16,...(embedded?{borderTop:'1px solid var(--rose-border)',paddingTop:16}:{})}}><div className="panel-head"><Heading>{preview?'Bảng đã nhận diện · xem trước':'Bảng tham chiếu đã lưu'}</Heading><Tag>{tables.length} bảng</Tag></div><p className="subtle">{embedded?'Các bảng tham chiếu dùng để đối chiếu, chưa cộng vào doanh thu.':'Nhận diện cấu trúc local để tách bảng tổng hợp, KPI, mapping và tài chính còn thiếu liên kết. AI phân loại khoa chỉ áp dụng cho dòng dịch vụ có đủ căn cứ; các bảng dưới đây chưa cộng doanh thu.'}</p>
  <Table size="small" rowKey={t=>t.hash+t.file+t.sheet} dataSource={tables} pagination={{pageSize:5}} scroll={{x:720}} columns={[{title:'File / sheet',render:(_,t)=><>{t.file}<div className="subtle">{t.sheet} · tiêu đề dòng {t.headerRow}</div></>},{title:'Nhận diện',dataIndex:'label'},{title:'Dòng',render:(_,t)=>t.rows.length},{title:'Xử lý',render:(_,t)=><Button onClick={()=>setSelected(t)}>Xem bảng / cột thiếu</Button>}]}/>
  <Drawer title={selected?.sheet||'Bảng nguồn'} open={!!selected} onClose={()=>setSelected(null)} width="min(1100px, 100vw)" destroyOnClose>{selected&&<>{preview&&onMap&&<ColumnMapping key={selected.hash+selected.sheet} table={selected} disabled={disabled} onApply={profile=>{setSelected(null);onMap(profile)}}/>}<Alert showIcon type={selected.category==='FINANCIAL_PENDING'?'warning':'info'} message={selected.label} description={selected.reason}/>{selected.category==='FINANCIAL_PENDING'&&<p>Cần bổ sung/đối chiếu: {selected.missing.map(k=>labels[k]||k).join(', ')}. Không tự ghép theo mã gần giống hoặc tên bệnh nhân.</p>}<Space wrap style={{margin:'16px 0'}}><Button onClick={()=>download(selected)}>Xuất nguyên bảng</Button>{selected.category==='FINANCIAL_PENDING'&&<Button onClick={()=>download(selected,true)}>Tải mẫu bổ sung dịch vụ</Button>}</Space><Table size="small" rowKey={(_,i)=>String(selected.sourceRows[i])} dataSource={selected.rows} pagination={{pageSize:10}} scroll={{x:Math.max(700,selected.columns.length*180)}} columns={[{title:'Dòng nguồn',width:100,render:(_,r,i)=>selected.sourceRows[selected.rows.indexOf(r)]},...selected.columns.map(h=>({title:h,dataIndex:h,width:180,render:v=>v==null?'—':String(v)}))]}/></>}</Drawer>
 </section>;
}
