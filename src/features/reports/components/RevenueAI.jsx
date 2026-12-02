import React,{useEffect,useMemo,useState} from 'react';
import IdentityReview from './IdentityReview.jsx';
import QualityCheck from './QualityCheck.jsx';
import ServiceCatalogReview from './ServiceCatalogReview.jsx';
import {Button,Input,Select,Table,Tag,message} from 'antd';
import {ROUTES,ROUTE_NAMES,AI_VERSION,CONFIDENCE_THRESHOLD} from '../../../../shared/domain/departmentConstants.mjs';
import {DEFAULT_SERVICE_KINDS} from '../../../../shared/domain/calculationPayload.mjs';
import {pythonTask} from '../../backend/pythonClient.mjs';

export default function RevenueAI({rows,config,canEdit,onSave,blockedCount=0,sourceRows=rows,catalog=[]}){
 const [draft,setDraft]=useState({}),[reason,setReason]=useState(''),[busy,setBusy]=useState(false);
 const [scopeResp,setScopeResp]=useState(null),[scopeErr,setScopeErr]=useState('');
 const inputKey=useMemo(()=>JSON.stringify({rows:rows||[],config:config||{}}),[rows,config]);

 useEffect(()=>{
  let active=true;setScopeErr('');
  pythonTask('scope',JSON.parse(inputKey))
   .then(value=>{if(active)setScopeResp({inputKey,value});})
   .catch(e=>{if(active)setScopeErr(e.message);});
  return ()=>{active=false;};
 },[inputKey]);

 const scope=scopeResp?.inputKey===inputKey?scopeResp.value:{records:[],reviewedCount:0,included:[],excluded:[],pending:[],needsReview:[]};
 const groups=useMemo(()=>{
  const map=new Map();
  for(const r of scope.records){
   const key=r.pairKey||JSON.stringify([r.row.ordering_dept??'',r.row.performing_dept??'']);
   if(!map.has(key))map.set(key,{key,...r,count:0});
   map.get(key).count++;
  }
  return [...map.values()].sort((a,b)=>Number(b.pending)-Number(a.pending));
 },[scope]);

 async function save(){
  setBusy(true);
  try{
   const pairs=new Map();
   const normPair=(a,b)=>JSON.stringify([String(a??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toUpperCase().trim().replace(/\s+/g,' '),String(b??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toUpperCase().trim().replace(/\s+/g,' ')]);
   for(const e of config?.routingExamples||[])pairs.set(normPair(e.ordering_dept,e.performing_dept),e);
   for(const r of groups)if(draft[r.key])pairs.set(r.key,{ordering_dept:r.row.ordering_dept,performing_dept:r.row.performing_dept,label:draft[r.key],reason:reason.trim()});
   const next={packageTypes:{},serviceKinds:DEFAULT_SERVICE_KINDS,...config,routingExamples:[...pairs.values()]};
   if(await onSave(next,reason)){setDraft({});setReason('');message.success('Đã lưu nhãn và cập nhật mô hình phân loại local.');}
  }catch(e){message.error(e.message)}finally{setBusy(false)}
 }

 return <section className="panel"><h2>Phân loại phạm vi doanh thu</h2>
 <IdentityReview rows={sourceRows} config={config} canEdit={canEdit} onSave={onSave}/><ServiceCatalogReview rows={sourceRows} catalog={catalog} config={config} canEdit={canEdit} onSave={onSave}/><QualityCheck rows={rows} config={config} blockedCount={blockedCount}/>{scopeErr&&<p className="subtle">{scopeErr}</p>}<p>{ROUTES.map(label=><Tag key={label}>{ROUTE_NAMES[label]}: {scope.records.filter(r=>r.label===label).length}</Tag>)}</p><p><Tag>{AI_VERSION}</Tag> {scope.reviewedCount} cặp khoa đã học · {scope.included.length} dòng thuộc phạm vi · {scope.excluded.length} dòng ngoài phạm vi · {scope.pending.length} dòng chờ phân loại.</p>
 <Table size="small" rowKey="key" dataSource={groups} pagination={{pageSize:6}} scroll={{x:950}} columns={[{title:'Khoa chỉ định',render:(_,r)=>r.row.ordering_dept},{title:'Khoa thực hiện',render:(_,r)=>r.row.performing_dept},{title:'Dòng',dataIndex:'count'},{title:'Phân loại / căn cứ',render:(_,r)=><><Tag color={r.pending?'gold':r.included?'cyan':'default'}>{r.label?ROUTE_NAMES[r.label]:'Chờ đối soát'}</Tag><div>{r.source}</div></>},{title:'So sánh AI vs Nguồn',render:(_,r)=><>{r.pending?<><Tag color={r.score<CONFIDENCE_THRESHOLD?'red':'orange'}>{r.score<CONFIDENCE_THRESHOLD?'Tin cậy thấp':'Cần xác nhận'}</Tag><div>Gợi ý: {ROUTE_NAMES[r.suggestion]}</div><div>Tin cậy model: {(r.score*100).toFixed(1)}%</div></>:<Tag color="green">Khớp căn cứ ({(r.score*100).toFixed(1)}%)</Tag>}</>},{title:'Xác nhận để học',render:(_,r)=><Select aria-label={'Nhãn AI '+r.row.ordering_dept+' '+r.row.performing_dept} allowClear disabled={!canEdit||r.source==='Danh mục khoa chuẩn'} style={{width:230}} placeholder="Chọn sau khi đối chiếu nguồn" value={draft[r.key]} onChange={v=>setDraft(d=>({...d,[r.key]:v}))} options={ROUTES.map(value=>({value,label:ROUTE_NAMES[value]}))}/>}]}/>
 <div className="revenue-confirmation"><Input aria-label="Lý do xác nhận AI" value={reason} disabled={!canEdit} onChange={e=>setReason(e.target.value)} placeholder="Căn cứ xác nhận khoa (ít nhất 8 ký tự)"/><Button loading={busy} disabled={!canEdit||reason.trim().length<8||!Object.values(draft).some(Boolean)} onClick={save}>Lưu nhãn & cập nhật mô hình</Button></div></section>;
}
