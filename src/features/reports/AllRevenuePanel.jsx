import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Button,Modal,Popover,Table,Tabs,Tag} from 'antd';
import {departmentRevenue,departmentKey,DEPARTMENT_NAMES} from './departmentRevenue.mjs';
import {resolveDept} from '../intelligence/revenueAI.mjs';
import {isBackend} from '../backend/client.mjs';
import {pythonTask} from '../backend/pythonClient.mjs';
import ServiceRevenue from './ServiceRevenue.jsx';
import PerformingQuickBar,{HoverPreviewContent,summarizePerformingGroup} from './PerformingQuickBar.jsx';
import {money} from './core.mjs';

export default function AllRevenuePanel({rows,catalog=[],config={},frozenValue=null,externalFilter,onExternalFilterChange}){
 const [internalFilter,setInternalFilter]=useState('ALL');
 const filter=externalFilter!==undefined?externalFilter:internalFilter;
 const setFilter=v=>{setInternalFilter(v);if(onExternalFilterChange)onExternalFilterChange(v);};

 const [retry,setRetry]=useState(0),[response,setResponse]=useState(null),[failure,setFailure]=useState(null);
 const [drillGroup,setDrillGroup]=useState(null);
 const source=frozenValue?.sourceRows||rows,settings=frozenValue?.configuration||config;
 const selected=useMemo(()=>{
  if(filter==='PERFORMING_VU')return source.filter(r=>resolveDept(r.performing_dept)==='VU');
  if(filter==='PERFORMING_OTHER')return source.filter(r=>resolveDept(r.performing_dept)!=='VU');
  return source;
 },[source,filter]);

 const key=useMemo(()=>JSON.stringify({rows:selected,config:settings}),[selected,settings]);
 const local=useMemo(()=>{try{return !isBackend()?departmentRevenue(selected,settings):null;}catch(e){return {error:e.message};}},[selected,settings]);
 useEffect(()=>{if(!isBackend()||(frozenValue&&filter==='ALL'))return;let active=true;setFailure(null);pythonTask('department-revenue',JSON.parse(key)).then(value=>{if(active)setResponse({key,value});}).catch(e=>{if(active)setFailure({key,message:e.message});});return()=>{active=false;};},[key,retry,frozenValue,filter]);
 const value=frozenValue&&filter==='ALL'?frozenValue:isBackend()?(response?.key===key?response.value:null):local;
 const full=useMemo(()=>{try{return frozenValue||departmentRevenue(source,settings);}catch(e){return {error:e.message,byOrdering:[],byPerforming:[]};}},[source,settings,frozenValue]);

 // Individual services performed in the current selection (Tất cả / Khoa Vú / Khoa khác)
 const byPerformedServices=useMemo(()=>{
  const groupByCode=new Map(catalog.map(c=>[c.code,c.group]));
  const completedRows=selected.filter(r=>r.status==='HOANTHANH'&&+r.in_snapshot===1);
  const map=new Map();
  for(const r of completedRows){
   const code=r.service_code||r.service_name||'DV';
   const deptLabel=DEPARTMENT_NAMES[departmentKey(r.performing_dept)]||r.performing_dept||'';
   const groupLabel=groupByCode.get(r.service_code)||r.group||'Chuyên khoa';
   if(!map.has(code)){
    map.set(code,{
     key:code,
     code:r.service_code,
     label:r.service_name||r.service_code,
     group:groupLabel,
     dept:deptLabel,
     records:0,
     qty:0,
     knownRevenue:0,
     netRevenue:0,
     missingRecords:0,
     rows:[]
    });
   }
   const item=map.get(code);
   item.records+=1;
   item.qty+=Number(r.completed_qty||0);
   item.knownRevenue+=Number(r.completed_gross_vnd||0);
   if(r.completed_net_vnd!=null)item.netRevenue+=Number(r.completed_net_vnd);
   else item.missingRecords+=1;
   item.rows.push(r);
  }
  return [...map.values()].sort((a,b)=>b.knownRevenue-a.knownRevenue||b.qty-a.qty);
 },[selected,catalog]);

 const byServiceGroup=useMemo(()=>{
  const groupByCode=new Map(catalog.map(c=>[c.code,c.group]));
  const deptByCode=new Map(catalog.map(c=>[c.code,c.dept]));
  const map=new Map();
  for(const line of value?.revenue?.lines||[]){
   const g=groupByCode.get(line.code)||'Nhóm chỉ định khác';
   const d=DEPARTMENT_NAMES[departmentKey(deptByCode.get(line.code))]||deptByCode.get(line.code)||'';
   if(!map.has(g))map.set(g,{key:g,label:g,dept:d,records:0,qty:0,knownRevenue:0,missingRecords:0,codes:new Set()});
   const item=map.get(g);
   item.records+=Number(line.recordCount||0);
   item.qty+=Number(line.qty||0);
   item.codes.add(line.code);
   if(line.revenue!=null)item.knownRevenue+=Number(line.revenue);
   else item.missingRecords+=Number(line.recordCount||0);
  }
  return [...map.values()].map(item=>{
   const matchingRows=selected.filter(r=>r.status==='HOANTHANH'&&+r.in_snapshot===1&&item.codes.has(r.service_code));
   return {...item,rows:matchingRows,hoverSummary:summarizePerformingGroup(matchingRows)};
  }).sort((a,b)=>b.knownRevenue-a.knownRevenue||b.qty-a.qty);
 },[value?.revenue?.lines,catalog,selected]);

 const serviceListCols=[
  {title:'Mã DV',dataIndex:'code',width:120,render:v=><span className="mono">{v}</span>},
  {title:'Tên dịch vụ & Chỉ định đã thực hiện',dataIndex:'label',width:290,render:(v,r)=><Button type="link" className="text-action" style={{textAlign:'left',padding:0,height:'auto'}} onClick={()=>setDrillGroup({title:`${v} (${r.code})`,rows:r.rows})}><b>{v}</b></Button>},
  {title:'Nhóm chuyên môn',dataIndex:'group',width:180,render:v=><Tag color="cyan">{v}</Tag>},
  {title:'Khoa thực hiện',dataIndex:'dept',width:170},
  {title:'Số lượt / dòng',dataIndex:'records',width:120,render:money},
  {title:'Số lượng đã làm',dataIndex:'qty',width:130,render:v=><b>{money(v)}</b>},
  {title:'Doanh thu trước giảm · VND',dataIndex:'knownRevenue',width:180,render:v=><b>{money(v)}</b>},
  {title:'Doanh thu sau giảm · VND',dataIndex:'netRevenue',width:180,render:money}
 ];

 const cols=[
  {
   title:'Khoa / Nhóm chỉ định',
   dataIndex:'label',
   width:280,
   render:(v,r)=>{
    const content=<><b>{v}</b>{r.dept&&<div className="subtle">Thực hiện chính: {r.dept}</div>}</>;
    if(r.hoverSummary){
     return (
      <Popover trigger={['hover']} placement="right" content={<HoverPreviewContent title={`Nhóm: ${v}`} summary={r.hoverSummary} showDepts/>}>
       <Button type="link" className="text-action" style={{textAlign:'left',padding:0,height:'auto'}} onClick={()=>setDrillGroup({title:v,rows:r.rows})}>{content}</Button>
      </Popover>
     );
    }
    return content;
   }
  },
  {title:'Dòng chỉ định',dataIndex:'records',render:money},
  {title:'Số lượng thực hiện',dataIndex:'qty',render:money},
  {title:'Doanh thu · VND',dataIndex:'knownRevenue',render:v=><b>{money(v)}</b>},
  {title:'Dòng thiếu giá',dataIndex:'missingRecords',render:money}
 ];

 const filterTitle=filter==='PERFORMING_VU'?'Khoa Vú thực hiện':filter==='PERFORMING_OTHER'?'Khoa khác thực hiện':'Tất cả các khoa thực hiện';

 return <section className="panel">
  <div className="panel-head">
   <div>
    <h2>Doanh thu & Chọn xem Khoa Vú hay Khoa khác thực hiện những gì</h2>
    <div className="subtle">Bấm vào ô chọn bên phải để chọn xem <b>Tất cả</b>, <b>Khoa Vú</b> hay <b>Khoa khác</b>. Đang hiển thị: <b>{filterTitle} ({byPerformedServices.length} dịch vụ · {money(byPerformedServices.reduce((s,r)=>s+r.qty,0))} đơn vị · {money(byPerformedServices.reduce((s,r)=>s+r.knownRevenue,0))} VND)</b>.</div>
   </div>
   <PerformingQuickBar rows={source} value={filter} onChange={setFilter} allValue="ALL"/>
  </div>
  {full.error||value?.error?<Alert type="error" message={full.error||value.error}/>:!value?<div className="mutedbox">{failure?.key===key?<>{failure.message} <Button size="small" onClick={()=>setRetry(n=>n+1)}>Thử lại</Button></>:'Đang tổng hợp doanh thu các khoa…'}</div>:<>
   <Tabs items={[
    {key:'byPerformedServices',label:`Danh sách dịch vụ đã thực hiện (${byPerformedServices.length} dịch vụ)`,children:<Table rowKey="key" size="small" columns={serviceListCols} dataSource={byPerformedServices} pagination={{pageSize:12,showSizeChanger:true,showTotal:n=>`${n} dịch vụ`}} scroll={{x:1150}}/>},
    ...[['byServiceGroup',`Theo nhóm chuyên khoa (${byServiceGroup.length} nhóm)`],['byPerforming','Theo khoa thực hiện'],['byOrdering','Theo khoa chỉ định'],['byRoute','Luồng liên khoa'],['byBilling','Theo hình thức lẻ / gói combo']].map(([tabKey,label])=>({key:tabKey,label,children:<Table rowKey="key" size="small" columns={cols} dataSource={tabKey==='byServiceGroup'?byServiceGroup:value[tabKey]} pagination={{pageSize:12,showSizeChanger:true}} scroll={{x:850}}/>}))
   ]}/>
   <ServiceRevenue showChart catalog={catalog} value={value.revenue}/>
  </>}
  <Modal title={drillGroup?`Chi tiết các dòng chỉ định: ${drillGroup.title}`:''} open={!!drillGroup} onCancel={()=>setDrillGroup(null)} footer={null} width={1000}>
   <Table rowKey="order_id" size="small" dataSource={drillGroup?.rows||[]} pagination={{pageSize:8}} scroll={{x:950}} columns={[
    {title:'Mã BN',dataIndex:'patient_id',width:120},
    {title:'Họ tên',dataIndex:'patient_name',width:170},
    {title:'Dịch vụ / Chỉ định',dataIndex:'service_name',width:230},
    {title:'Khoa CĐ → TH',width:140,render:(_,r)=>`${r.ordering_dept} → ${r.performing_dept}`},
    {title:'SL',dataIndex:'completed_qty',width:60},
    {title:'Trước giảm · VND',dataIndex:'completed_gross_vnd',width:140,render:money},
    {title:'Sau giảm · VND',dataIndex:'completed_net_vnd',width:140,render:v=>v==null?<Tag color="gold">Chưa biết</Tag>:money(v)}
   ]}/>
  </Modal>
 </section>;
}
