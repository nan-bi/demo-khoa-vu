import React,{useRef,useState} from 'react';
import {Alert,Button,Space,Steps,Table,Tag} from 'antd';
import ReferenceTables from './ReferenceTables.jsx';
import LocalFilePicker from '../../components/LocalFilePicker.jsx';
import {prepareReportImport} from './prepareImport.mjs';
export default function ReportImportPanel({state,catalog,canEdit,frozen,onCommit,onTemplate}){
 const [files,setFiles]=useState([]),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[columnMappings,setColumnMappings]=useState([]);const running=useRef(false);
 const stale=preview&&preview.baseRevision!==state.revision;
 const locked=!canEdit||frozen;
 const reason=busy?'Đang xử lý dữ liệu. Vui lòng chờ hoàn tất.':frozen?'Nguồn đang có báo cáo đã chốt. Mở lại kỳ làm việc tại Báo cáo giao ban trước khi nhập thêm.':'Tài khoản cần quyền nhập / đối soát để chọn và nhập file.';
 async function inspect(mappings=columnMappings){if(running.current||locked||!files.length)return;running.current=true;setBusy(true);setError('');setPreview(null);try{setPreview(await prepareReportImport(files,state,catalog,mappings));}catch(e){setError(e.message)}finally{running.current=false;setBusy(false)}}
 async function commit(){if(running.current||locked||!preview||stale)return;running.current=true;setBusy(true);try{if(await onCommit(preview)){setFiles([]);setPreview(null);setColumnMappings([])}}catch(e){setError(e.message)}finally{running.current=false;setBusy(false)}}
 return <section className="panel report-import-panel"><div className="panel-head"><div><h2>Nhập file Excel / CSV hoặc Ảnh bảng số liệu (OCR Local)</h2><div className="subtle">Đọc chuẩn 100% số liệu có cấu trúc bằng bộ đọc Excel & OCR local (không cần GPU, không dùng AI sinh số)</div></div><Tag color="cyan">Excel / CSV / OCR Local</Tag></div>
  <Steps size="small" current={preview?1:0} items={[{title:'Chọn file / ảnh'},{title:'Xem trước'},{title:'Nhập & đối soát'}]}/>
  <LocalFilePicker allowFolder accept=".xlsx,.xls,.csv,.png,.jpg,.jpeg,.bmp,.webp" maxCount={100} files={files} disabled={locked||busy} reason={reason} onChange={next=>{setFiles(next);setPreview(null);setColumnMappings([]);setError('')}}/>
  <Space wrap style={{marginTop:16}}><Button type="primary" loading={busy} disabled={locked||!files.length} onClick={()=>inspect()}>Kiểm tra & xem trước</Button><Button onClick={onTemplate}>Tải mẫu tham khảo</Button></Space>
  {error&&<Alert style={{marginTop:16}} type="error" message="Chưa nhập file" description={error}/>}
  {preview&&<div style={{marginTop:20}}><ReferenceTables tables={preview.referenceTables||[]} preview disabled={locked||busy} onMap={profile=>{const next=[...columnMappings.filter(p=>p.file!==profile.file||p.sheet!==profile.sheet),profile];setColumnMappings(next);inspect(next)}}/>
   <div className="mutedbox"><b>{preview.readCount} dòng dịch vụ đã đọc · {preview.rows.length} dòng dịch vụ sẽ thêm · {(preview.referenceTables||[]).reduce((n,t)=>n+t.rows.length,0)} dòng bảng tham chiếu</b><div>Phân loại: {preview.classification.included} dòng Khoa Vú chỉ định · {preview.classification.excluded} dòng ngoài phạm vi · {preview.classification.pending} dòng chờ xác nhận · {preview.duplicateCount} dòng trùng đã bỏ.</div></div>
   {!!preview.skippedSheets?.length&&<><h3>Sheet chưa nhập</h3><Table rowKey={(_,i)=>i} size="small" dataSource={preview.skippedSheets} pagination={{pageSize:5}} columns={[{title:"File",dataIndex:"file"},{title:"Sheet",dataIndex:"sheet"},{title:"Lý do chưa nhập",dataIndex:"reason"}]}/></>}
   <Table style={{marginTop:12}} size="small" rowKey={r=>r.hash+r.file} dataSource={[...preview.files,...preview.skippedFiles.map(f=>({...f,skipped:true}))]} pagination={false} scroll={{x:550}} columns={[{title:'File đã chọn',dataIndex:'file'},{title:'Sheet',render:(_,f)=>[f.sheet,...(f.referenceTables||[]).map(t=>t.sheet)].filter(Boolean).join(', ')},{title:'Dòng',render:(_,f)=>`${f.count} dịch vụ · ${(f.referenceTables||[]).reduce((n,t)=>n+t.rows.length,0)} tham chiếu`},{title:'Trạng thái',render:(_,f)=><Tag color={f.skipped?'default':'cyan'}>{f.skipped?'Bỏ file trùng':'Sẵn sàng nhập'}</Tag>}]}/>
   <h3 style={{margin:'18px 0 10px'}}>Xem trước dòng dữ liệu</h3><Table size="small" rowKey={(_,i)=>i} dataSource={preview.rows.slice(0,5)} pagination={false} scroll={{x:750}} columns={[{title:'Mã BN / lượt',render:(_,r)=><>{r.patient_id}<div className="subtle">{r.visit_id}</div></>},{title:'Dịch vụ',dataIndex:'service_code'},{title:'Trạng thái',dataIndex:'status'},{title:'Nguồn',render:(_,r)=>`${r.source_file} · ${r.source_sheet} · dòng ${r.source_row}`}]} locale={{emptyText:'Không có dòng mới để nhập.'}}/>
   <Button style={{marginTop:16}} type="primary" loading={busy} disabled={locked||stale||!preview.files.length} onClick={commit}>Xác nhận lưu dữ liệu đã phân loại</Button>
  </div>}
 </section>;
}
