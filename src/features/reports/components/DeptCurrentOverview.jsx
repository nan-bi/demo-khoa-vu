import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Button,Drawer,Spin,Table} from 'antd';
import {pythonTask} from '../../backend/pythonClient.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import ServiceBarChart from './ServiceBarChart.jsx';

const amount=value=>value==null?'Chưa có dữ liệu':money(value);

export default function DeptCurrentOverview({rows,records,catalog,dateRange}){
 const key=useMemo(()=>JSON.stringify({rows,records,catalog,dateRange}),[rows,records,catalog,dateRange]);
 const [result,setResult]=useState(null),[metric,setMetric]=useState('gross'),[selected,setSelected]=useState(null);
 useEffect(()=>{
  let active=true;
  setSelected(null);
  pythonTask('dept-current-overview',JSON.parse(key))
   .then(value=>{if(active)setResult({key,value});})
   .catch(error=>{if(active)setResult({key,error:error.message});});
  return()=>{active=false;};
 },[key]);
 const current=result?.key===key?result:null;
 if(current?.error)return <Alert type="error" message="Chưa tổng hợp được dữ liệu Phần 2" description={current.error}/>;
 if(!current)return <Spin tip="Đang đọc số liệu trong kỳ…"><div style={{minHeight:120}}/></Spin>;
 const data=current.value;
 const chartRows=data.chart.map(row=>({...row,label:row.name,subLabel:data.hasServiceDetails?row.key:`${data.periodCount} kỳ trong khoảng đang xem`,value:data.hasServiceDetails&&metric==='qty'?row.qty:row.gross}));
 const columns=[
  {title:data.hasServiceDetails?'Dịch vụ đã hoàn thành':'Nguồn doanh thu',dataIndex:'name',render:(name,row)=><Button type="link" className="text-action" onClick={()=>setSelected(row.key)}>{name}</Button>},
  ...(data.hasServiceDetails?[{title:'Số lượng hoàn thành',dataIndex:'qty',align:'right',render:amount}]:[]),
  {title:data.hasServiceDetails?'Doanh thu trước giảm · VND':'Doanh thu · VND',dataIndex:'gross',align:'right',render:amount},
  ...(data.hasServiceDetails?[{title:'Doanh thu sau giảm đã biết · VND',dataIndex:'net',align:'right',render:amount}]:[])
 ];
 return <div className="dept-current-overview">
  <div className="metrics" style={{marginTop:16}}>
   <div className="metric"><div className="metric-top">Dịch vụ đã hoàn thành</div><div className="metric-value">{amount(data.completedQty)}{data.completedQty!=null&&<span>đơn vị</span>}</div><div className="metric-note">{data.hasServiceDetails?`${data.completedRecords} dòng dịch vụ hoàn thành`:'File tổng hợp nguồn thu chưa có số lượng dịch vụ'}</div></div>
   <div className="metric"><div className="metric-top">Tổng doanh thu trong kỳ</div><div className="metric-value">{amount(data.totalRevenue)}{data.totalRevenue!=null&&<span>VND</span>}</div><div className="metric-note">{dateRange[0]} → {dateRange[1]}</div></div>
   <div className="metric"><div className="metric-top">Doanh thu sau giảm đã biết</div><div className="metric-value">{amount(data.netRevenue)}{data.netRevenue!=null&&<span>VND</span>}</div>{data.missingNet>0&&<div className="metric-note">{data.missingNet} dòng chưa có số tiền sau giảm</div>}</div>
   <div className="metric"><div className="metric-top">Dữ liệu trong kỳ đang xem</div><div className="metric-value">{money(data.sourceRecords)}<span>dòng nguồn</span></div><div className="metric-note">{data.periodCount} kỳ tổng hợp</div></div>
  </div>
  <section className="panel" style={{marginTop:16}}>
   {data.hasServiceDetails&&<div className="toolbar"><select className="data-filter-select" aria-label="Chỉ tiêu so sánh dịch vụ Phần 2" value={metric} onChange={event=>setMetric(event.target.value)}><option value="gross">Doanh thu · VND</option><option value="qty">Số lượng đã hoàn thành</option></select></div>}
   <ServiceBarChart title={data.hasServiceDetails?'So sánh các dịch vụ trong kỳ':'So sánh các nguồn doanh thu trong kỳ'} description="Bấm vào cột để xem dữ liệu cấu thành." rows={chartRows} unit={data.hasServiceDetails&&metric==='qty'?'đơn vị':'VND'} onSelect={row=>setSelected(row.key)}/>
  </section>
  <section className="panel" style={{marginTop:16}}>
   <div className="panel-head"><h2>{data.hasServiceDetails?'Dịch vụ đã hoàn thành trong kỳ':'Bảng doanh thu trong kỳ'}</h2></div>
   {data.issueCount>0&&<Alert type="warning" message={`${data.issueCount} dòng cần đối soát trước khi tính doanh thu`}/>}
   <Table rowKey="key" columns={columns} dataSource={data.table} pagination={{pageSize:10}} scroll={{x:800}}/>
  </section>
  <Drawer title={data.table.find(row=>row.key===selected)?.name||'Chi tiết dữ liệu'} open={!!selected} onClose={()=>setSelected(null)} width="min(1000px, 96vw)">
   <Table rowKey={(_,index)=>index} dataSource={data.details[selected]||[]} pagination={{pageSize:10}} scroll={{x:850}} columns={[
    {title:'Kỳ / ngày',dataIndex:'period'}, {title:'Dịch vụ / nguồn thu',dataIndex:'name'},
    {title:'Số lượng',dataIndex:'qty',render:amount}, {title:'Doanh thu · VND',dataIndex:'gross',render:amount},
    {title:'File nguồn',dataIndex:'source'}, {title:'Sheet',dataIndex:'sheet'}
   ]}/>
  </Drawer>
 </div>;
}
