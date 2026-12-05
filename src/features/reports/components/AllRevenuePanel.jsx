import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Button,Modal,Table,Tag} from 'antd';
import {pythonTask} from '../../backend/pythonClient.mjs';
import ServiceRevenue from './ServiceRevenue.jsx';
import ServiceBarChart from './ServiceBarChart.jsx';
import {money,departmentKey} from '../../../../shared/domain/departmentConstants.mjs';

export default function AllRevenuePanel({rows,catalog=[],config={},frozenValue=null,precomputed=null}){
 const [retry,setRetry]=useState(0),[response,setResponse]=useState(null),[failure,setFailure]=useState(null);
 const [drillGroup,setDrillGroup]=useState(null);
 const source=frozenValue?.sourceRows||rows,settings=frozenValue?.configuration||config;
 const useFrozen=Boolean(frozenValue);
 const usePrecomputed=Boolean(!frozenValue&&precomputed&&retry===0);
 const key=useMemo(()=>JSON.stringify({rows:source,config:settings}),[source,settings]);
 useEffect(()=>{
  if(useFrozen||usePrecomputed)return;
  let active=true;setFailure(null);
  pythonTask('department-revenue',JSON.parse(key))
   .then(value=>{if(active)setResponse({key,value});})
   .catch(e=>{if(active)setFailure({key,message:e.message});});
  return()=>{active=false;};
 },[key,retry,useFrozen,usePrecomputed]);
 const value=useFrozen?frozenValue:usePrecomputed?precomputed:(response?.key===key?response.value:null);
 const departments=value?.byPerforming||[];
 const openDepartment=department=>setDrillGroup({title:department.label,rows:source.filter(r=>r.status==='HOANTHANH'&&+r.in_snapshot===1&&departmentKey(r.performing_dept)===department.key)});
 return <div className="revenue-sections">
  <section className="panel" aria-label="Doanh thu theo khoa">
   {value?.error?<Alert type="error" message={value.error}/>:!value?<div className="mutedbox">{failure?.key===key?<>{failure.message} <Button onClick={()=>setRetry(n=>n+1)}>Thử lại</Button></>:'Đang tổng hợp doanh thu…'}</div>:<>
    <ServiceBarChart title="Phân bổ doanh thu giữa các khoa" description="Bấm vào cột hoặc tên khoa để xem dữ liệu nguồn." unit="VND" rows={departments.map(row=>({key:row.key,label:row.label,value:row.knownRevenue,missingRecords:row.missingRecords,missingQty:row.missingQty}))} onSelect={row=>openDepartment(departments.find(d=>d.key===row.key))}/>
    <Table rowKey="key" size="small" dataSource={departments} pagination={{pageSize:12,showSizeChanger:true}} scroll={{x:750}} columns={[
     {title:'Khoa thực hiện',dataIndex:'label',render:(label,row)=><Button type="link" className="text-action" onClick={()=>openDepartment(row)}>{label}</Button>},
     {title:'Dòng dịch vụ',dataIndex:'records',render:money},
     {title:'Số lượng thực hiện',dataIndex:'qty',render:money},
     {title:'Doanh thu đủ giá · VND',dataIndex:'knownRevenue',render:v=><b>{money(v)}</b>},
     {title:'Dòng thiếu giá',dataIndex:'missingRecords',render:money}
    ]}/>
   </>}
  </section>
  {value&&!value.error&&<section className="panel" aria-label="Doanh thu theo dịch vụ" style={{marginTop:16}}>
   <ServiceRevenue showChart catalog={catalog} value={value.revenue} showHeading={false}/>
  </section>}
  <Modal title={drillGroup?`Chi tiết dữ liệu nguồn: ${drillGroup.title}`:''} open={!!drillGroup} onCancel={()=>setDrillGroup(null)} footer={null} width={1000}>
   <Table rowKey="order_id" size="small" dataSource={drillGroup?.rows||[]} pagination={{pageSize:8}} scroll={{x:950}} columns={[
    {title:'Mã BN',dataIndex:'patient_id',width:120},
    {title:'Họ tên',dataIndex:'patient_name',width:170},
    {title:'Dịch vụ / Chỉ định',dataIndex:'service_name',width:230},
    {title:'Khoa CĐ → TH',width:140,render:(_,r)=>`${r.ordering_dept} → ${r.performing_dept}`},
    {title:'SL',dataIndex:'completed_qty',width:60},
    {title:'Trước giảm nguồn · VND',dataIndex:'completed_gross_vnd',width:140,render:money},
    {title:'Sau giảm nguồn · VND',dataIndex:'completed_net_vnd',width:140,render:v=>v==null?<Tag color="gold">Chưa biết</Tag>:money(v)}
   ]}/>
  </Modal>
 </div>;
}
