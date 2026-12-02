import React,{useEffect,useMemo,useState} from 'react';
import {Button,Drawer,Input,Select,Table,Tag,message} from 'antd';
import {DEFAULT_SERVICE_KINDS} from '../../../../shared/domain/calculationPayload.mjs';
import {pythonTask} from '../../backend/pythonClient.mjs';
export default function IdentityReview({rows,config={},canEdit,onSave}){
 const key=useMemo(()=>JSON.stringify({rows:rows||[]}),[rows]);
 const [resp,setResp]=useState(null);
 useEffect(()=>{
  let active=true;
  if(!rows?.length){setResp({key,value:[]});return;}
  pythonTask('identity-review',JSON.parse(key)).then(value=>{if(active)setResp({key,value});}).catch(()=>{});
  return ()=>{active=false;};
 },[key,rows?.length]);
 const notes=resp?.key===key?resp.value:[];
 const [draft,setDraft]=useState({}),[busy,setBusy]=useState(false),[view,setView]=useState(null);
 async function save(item){setBusy(true);try{const entry={key:item.key,note:draft[item.key]?.note??'',status:draft[item.key]?.status||'OPEN'};const others=(config.identityNotes||[]).filter(n=>n.key!==item.key);if(await onSave({packageTypes:{},serviceKinds:DEFAULT_SERVICE_KINDS,...config,identityNotes:[...others,entry]},'Đối soát định danh: '+entry.note)){setDraft(d=>{const next={...d};delete next[item.key];return next});message.success('Đã lưu ghi chú. Các dòng dịch vụ vẫn giữ riêng.');}}catch(e){message.error(e.message)}finally{setBusy(false)}}
 if(!notes.length)return null;
 return <section className="panel"><h3>Định danh & lưu ý cho nhân viên ({notes.length} nhóm PID)</h3>
 <Table rowKey="key" size="small" dataSource={notes} pagination={{pageSize:5}} scroll={{x:1100}} columns={[{title:'PID / số dòng',render:(_,n)=><>{n.patient_id}<div>{n.count} dòng</div><Tag color={n.status==='CONFLICT'?'red':'gold'}>{n.status==='CONFLICT'?'Thông tin khác nhau':'Thiếu căn cứ'}</Tag></>},{title:'Thông tin cần đối chiếu',width:330,render:(_,n)=><>{n.message}{n.profiles.slice(0,5).map(p=><div key={p}>{p}</div>)}<Button size="small" onClick={()=>setView(n)}>Xem các dòng nguồn</Button></>},{title:'Take note / xử lý',width:380,render:(_,n)=>{const saved=config.identityNotes?.find(x=>x.key===n.key),value=draft[n.key]||saved||{note:'',status:'OPEN'};return <><Input.TextArea aria-label={'Ghi chú PID '+n.patient_id} disabled={!canEdit} rows={2} maxLength={2000} placeholder="Ghi căn cứ kiểm tra, không tự ghép hồ sơ" value={value.note} onChange={e=>setDraft(d=>({...d,[n.key]:{...value,note:e.target.value}}))}/><Select aria-label={'Trạng thái PID '+n.patient_id} disabled={!canEdit} value={value.status} style={{width:180,marginTop:8}} options={[{value:'OPEN',label:'Cần kiểm tra'},{value:'REVIEWED',label:'Đã xem xét · giữ riêng'}]} onChange={status=>setDraft(d=>({...d,[n.key]:{...value,status}}))}/><Button loading={busy} disabled={!canEdit||!draft[n.key]||value.note.trim().length<8} onClick={()=>save(n)}>Lưu ghi chú</Button>{saved&&<div className="subtle">Đã lưu: {saved.note}</div>}</>}}]}/>
 <Drawer title={'Nguồn định danh · '+(view?.patient_id||'')} width={1000} open={!!view} onClose={()=>setView(null)}><Table rowKey="index" dataSource={(view?.rowIndices||[]).map(index=>({index,...rows[index]}))} scroll={{x:1100}} columns={['patient_id','patient_name','patient_dob','patient_age','visit_id','service_name','ordered_at','source_file','source_row'].map(key=>({title:({patient_id:'PID',patient_name:'Họ tên',patient_dob:'Ngày sinh',patient_age:'Tuổi',visit_id:'Mã lượt',service_name:'Dịch vụ',ordered_at:'Ngày chỉ định',source_file:'File',source_row:'Dòng'})[key],dataIndex:key}))}/></Drawer></section>;
}
