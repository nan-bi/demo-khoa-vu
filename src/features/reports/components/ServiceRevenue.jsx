import React,{useState,useMemo} from 'react';
import {Alert,Button,Table,Tag,Modal} from 'antd';
import ServiceBarChart from './ServiceBarChart.jsx';
import {serviceGroupChartRows,serviceGroupLegend,isInpatientAggregate} from '../domain/serviceChartData.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import {BILLING_TYPES,SERVICE_KINDS} from '../../../../shared/domain/calculationPayload.mjs';
export default function ServiceRevenue({value,catalog=[],onConfigure,showChart=true,showHeading=true}){
 const [chartService,setChartService]=useState(null);
 const groupByCode=useMemo(()=>new Map(catalog.map(c=>[c.code,c.group])),[catalog]);
 const deptByCode=useMemo(()=>new Map(catalog.map(c=>[c.code,c.dept])),[catalog]);

 const chartRows=useMemo(()=>serviceGroupChartRows(value?.lines||[],catalog),[value?.lines,catalog]);
 const legend=useMemo(()=>serviceGroupLegend(chartRows),[chartRows]);

 const revenueColumns=[
   {title:'Mã & Dịch vụ / Chỉ định',width:260,render:(_,r)=><><b>{r.name}</b><div className="subtle"><span className="mono">{r.code}</span> · {groupByCode.get(r.code)||SERVICE_KINDS[r.kind]}{deptByCode.get(r.code)?` (${deptByCode.get(r.code)})`:''}</div></>},
   {title:'Nhóm chuyên môn',width:170,render:(_,r)=><Tag color="cyan">{groupByCode.get(r.code)||SERVICE_KINDS[r.kind]}</Tag>},
   {title:'Hình thức / Gói',width:150,render:(_,r)=>BILLING_TYPES[r.type]},
   {title:'Đơn giá áp dụng · VND',width:170,render:(_,r)=>r.price==null?'Chưa có giá':money(r.price)},
   {title:'Số lượng thực hiện',dataIndex:'qty',width:140,render:money},
   {title:'Cách tính',width:210,render:(_,r)=>isInpatientAggregate(r)?(r.code==='NOI-TRU-VU'?'Tổng nội trú − Dược − VTTH':'Khoản tổng hợp từ nguồn'):r.price==null?'Chờ đối soát':`${money(r.price)} × ${money(r.qty)}`},
   {title:'Doanh thu · VND',width:170,render:(_,r)=>r.revenue==null?<Tag color="gold">Chưa tính</Tag>:<b>{money(r.revenue)}</b>},
   {title:'Căn cứ đơn giá',dataIndex:'basis',width:200}
  ];
 if(value.error)return <Alert style={{marginTop:18}} type="error" message="Chưa thể tính doanh thu" description={value.error} action={onConfigure&&<Button onClick={onConfigure}>Kiểm tra đơn giá</Button>}/>;
 return <div style={{marginTop:18}}>
  {showHeading&&<div className="panel-head"><h3>Doanh thu dịch vụ & chỉ định</h3>{onConfigure&&<Button onClick={onConfigure}>Sửa đơn giá áp dụng</Button>}</div>}
  {showChart&&<ServiceBarChart title="Phân bổ doanh thu giữa các dịch vụ" description="Bấm vào cột để xem chi tiết." unit="VND" rows={chartRows} legend={legend} onSelect={row=>setChartService(row.key)}/>}
  <div className="mutedbox" style={{marginTop:12}}><b>{value.missingRecords?'Doanh thu tính được':'Tổng doanh thu tất cả chỉ định & dịch vụ'}: {money(value.knownRevenue)} VND</b></div>
  <Modal title="Chi tiết doanh thu dịch vụ" open={!!chartService} onCancel={()=>setChartService(null)} footer={null} width={1050}><Table rowKey="key" columns={revenueColumns} dataSource={value.lines.filter(line=>line.code===chartService)} pagination={{pageSize:8}} scroll={{x:1250}}/></Modal>
  <Table rowKey="key" size="small" dataSource={value.lines} pagination={{pageSize:10,showSizeChanger:true}} scroll={{x:1250}} columns={revenueColumns}/>
 </div>;
}
