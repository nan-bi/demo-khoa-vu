import React,{useState,useMemo} from 'react';
import {Alert,Button,Select,Space,Table,Tag,Modal} from 'antd';
import ServiceBarChart from './ServiceBarChart.jsx';
import {revenueChartRows,serviceGroupChartRows,serviceGroupLegend} from '../domain/serviceChartData.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import {BILLING_TYPES,SERVICE_KINDS} from '../../../../shared/domain/calculationPayload.mjs';
export default function ServiceRevenue({value,catalog=[],onConfigure,showChart=true}){
 const [chartService,setChartService]=useState(null);
 const [colorBy,setColorBy]=useState('serviceGroup');
 const groupByCode=useMemo(()=>new Map(catalog.map(c=>[c.code,c.group])),[catalog]);
 const deptByCode=useMemo(()=>new Map(catalog.map(c=>[c.code,c.dept])),[catalog]);

 const groupTotals=useMemo(()=>{
  if(!value?.lines?.length)return [];
  const map=new Map();
  for(const line of value.lines){
   const g=groupByCode.get(line.code)||SERVICE_KINDS[line.kind]||'Chỉ định khác';
   if(!map.has(g))map.set(g,{group:g,qty:0,knownRevenue:0,missingQty:0,missingRecords:0,services:new Set()});
   const item=map.get(g);
   item.qty+=Number(line.qty||0);
   item.services.add(line.code);
   if(line.revenue!=null)item.knownRevenue+=Number(line.revenue);
   else{item.missingQty+=Number(line.qty||0);item.missingRecords+=Number(line.recordCount||1);}
  }
  return [...map.values()].sort((a,b)=>b.knownRevenue-a.knownRevenue||b.qty-a.qty);
 },[value?.lines,groupByCode]);

 const chartByGroup=useMemo(()=>serviceGroupChartRows(value?.lines||[],catalog),[value?.lines,catalog]);
 const chartByBilling=useMemo(()=>revenueChartRows(value?.lines||[]),[value?.lines]);
 const activeChartRows=colorBy==='serviceGroup'?chartByGroup:chartByBilling;
 const activeLegend=useMemo(()=>colorBy==='serviceGroup'?serviceGroupLegend(chartByGroup):Object.entries(BILLING_TYPES).filter(([key])=>key!=='UNKNOWN').map(([key,label])=>({key,label})),[colorBy,chartByGroup]);

 const revenueColumns=[
   {title:'Mã & Dịch vụ / Chỉ định',width:260,render:(_,r)=><><b>{r.name}</b><div className="subtle"><span className="mono">{r.code}</span> · {groupByCode.get(r.code)||SERVICE_KINDS[r.kind]}{deptByCode.get(r.code)?` (${deptByCode.get(r.code)})`:''}</div></>},
   {title:'Nhóm chuyên môn',width:170,render:(_,r)=><Tag color="cyan">{groupByCode.get(r.code)||SERVICE_KINDS[r.kind]}</Tag>},
   {title:'Hình thức / Gói',width:150,render:(_,r)=>BILLING_TYPES[r.type]},
   {title:'Đơn giá áp dụng · VND',width:170,render:(_,r)=>r.price==null?'Chưa có giá':money(r.price)},
   {title:'Số lượng thực hiện',dataIndex:'qty',width:140,render:money},
   {title:'Cách tính',width:210,render:(_,r)=>r.price==null?'Chờ đối soát':`${money(r.price)} × ${money(r.qty)}`},
   {title:'Doanh thu · VND',width:170,render:(_,r)=>r.revenue==null?<Tag color="gold">Chưa tính</Tag>:<b>{money(r.revenue)}</b>},
   {title:'Căn cứ đơn giá',dataIndex:'basis',width:200}
  ];
 if(value.error)return <Alert style={{marginTop:18}} type="error" message="Chưa thể tính doanh thu" description={value.error} action={onConfigure&&<Button onClick={onConfigure}>Kiểm tra đơn giá</Button>}/>;
 return <div style={{marginTop:18}}><div className="panel-head"><div><h3>Doanh thu theo tất cả dịch vụ & chỉ định đã thực hiện</h3><div className="subtle">Hiển thị toàn bộ các nhóm chỉ định chuyên khoa (Khám, Siêu âm, X-quang, MRI, Sinh thiết, GPB, Di truyền, Phẫu thuật, Xét nghiệm, Ung bướu...) cùng hình thức lẻ/gói.</div></div><Space wrap><Select aria-label="Chế độ hiển thị biểu đồ" value={colorBy} onChange={setColorBy} style={{width:260}} options={[{value:'serviceGroup',label:'Phân màu theo: Nhóm chỉ định / Dịch vụ'},{value:'billingType',label:'Phân màu theo: Hình thức lẻ / Gói combo'}]}/>{onConfigure&&<Button onClick={onConfigure}>Sửa đơn giá áp dụng</Button>}</Space></div>
  {showChart&&<ServiceBarChart title="Biểu đồ cột doanh thu theo từng dịch vụ & chỉ định" description={colorBy==='serviceGroup'?'Hiển thị đầy đủ các nhóm dịch vụ và chỉ định chuyên khoa · bấm cột để xem chi tiết':'Phân tách theo hình thức lẻ / gói combo · bấm cột để xem chi tiết'} unit="VND" rows={activeChartRows} legend={activeLegend} onSelect={row=>setChartService(row.key)}/>}
  <div className="mutedbox" style={{marginTop:12}}><b>{value.missingRecords?'Doanh thu tính được':'Tổng doanh thu tất cả chỉ định & dịch vụ'}: {money(value.knownRevenue)} VND</b></div>
  <Modal title="Chi tiết doanh thu dịch vụ" open={!!chartService} onCancel={()=>setChartService(null)} footer={null} width={1050}><Table rowKey="key" columns={revenueColumns} dataSource={value.lines.filter(line=>line.code===chartService)} pagination={{pageSize:8}} scroll={{x:1250}}/></Modal>
  <Table rowKey="key" size="small" dataSource={value.lines} pagination={{pageSize:10,showSizeChanger:true}} scroll={{x:1250}} columns={revenueColumns}/>
 </div>;
}
