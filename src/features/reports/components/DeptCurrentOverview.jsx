import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Button,Drawer,Spin,Table} from 'antd';
import {pythonTask} from '../../backend/pythonClient.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import ServiceBarChart from './ServiceBarChart.jsx';
import CalculationBreakdown from './CalculationBreakdown.jsx';

const amount=value=>value==null?'—':money(value);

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
 const chartRows=data.chart.map(row=>({...row,label:row.name,subLabel:data.hasServiceDetails?row.key:null,value:data.hasServiceDetails&&metric==='qty'?row.qty:row.gross}));
 const columns=[
  {title:data.hasServiceDetails?'Dịch vụ đã hoàn thành':'Nguồn doanh thu',dataIndex:'name',render:(name,row)=><Button type="link" className="text-action" onClick={()=>setSelected(row.key)}>{name}</Button>},
  ...(data.hasServiceDetails?[{title:'Số lượng hoàn thành',dataIndex:'qty',align:'right',render:amount}]:[]),
  {title:data.hasServiceDetails?'Doanh thu trước giảm · VND':'Doanh thu · VND',dataIndex:'gross',align:'right',render:amount},
  ...(data.table.some(row=>row.net!=null)?[{title:'Doanh thu sau giảm đã biết · VND',dataIndex:'net',align:'right',render:amount}]:[])
 ];
 const metrics=[
  data.completedQty!=null?{label:'Dịch vụ đã hoàn thành',value:data.completedQty,unit:'đơn vị',note:`${data.completedRecords} dòng hoàn thành`}:null,
  data.totalRevenue!=null?{label:'Tổng doanh thu trong kỳ',value:data.totalRevenue,unit:'VND',note:`${dateRange[0]} → ${dateRange[1]}`}:null,
  data.netRevenue!=null?{label:'Doanh thu sau giảm đã biết',value:data.netRevenue,unit:'VND',note:data.missingNet?`${data.missingNet} dòng chưa có số tiền sau giảm`:null}:null,
  data.sourceRecords>0||data.periodCount>0?{label:'Dữ liệu trong kỳ',value:data.sourceRecords||data.periodCount,unit:data.sourceRecords?'dòng nguồn':'kỳ',note:data.periodCount?`${data.periodCount} kỳ tổng hợp`:null}:null
 ].filter(Boolean);
 const selectedRows=selected==='__TOTAL__'?data.table.flatMap(row=>data.details[row.key]||[]):data.details[selected]||[];
 if(!metrics.length&&!chartRows.length&&!data.table.length&&!data.issueCount)return null;
 return <div className="dept-current-overview">
  {!!metrics.length&&<div className="metrics" data-count={metrics.length} style={{'--metric-count':metrics.length}}>
   {metrics.map(item=><button type="button" className="metric" key={item.label} onClick={()=>setSelected('__TOTAL__')}><div className="metric-top">{item.label}</div><div className="metric-value">{money(item.value)}<span>{item.unit}</span></div>{item.note&&<div className="metric-note">{item.note}</div>}<small className="metric-drill-hint">Xem cách tính</small></button>)}
  </div>}
  {!!chartRows.length&&<section className="panel">
   {data.hasServiceDetails&&<div className="toolbar"><select className="data-filter-select" aria-label="Chỉ tiêu so sánh dịch vụ Phần 2" value={metric} onChange={event=>setMetric(event.target.value)}><option value="gross">Doanh thu · VND</option><option value="qty">Số lượng đã hoàn thành</option></select></div>}
   <ServiceBarChart title={data.hasServiceDetails?'So sánh các dịch vụ trong kỳ':'So sánh các nguồn doanh thu trong kỳ'} description="Bấm vào cột để xem dữ liệu cấu thành." rows={chartRows} unit={data.hasServiceDetails&&metric==='qty'?'đơn vị':'VND'} onSelect={row=>setSelected(row.key)}/>
  </section>}
  {(data.table.length>0||data.issueCount>0)&&<section className="panel">
   <div className="panel-head"><h2>{data.hasServiceDetails?'Dịch vụ đã hoàn thành trong kỳ':'Bảng doanh thu trong kỳ'}</h2></div>
   {data.issueCount>0&&<Alert type="warning" message={`${data.issueCount} dòng cần đối soát trước khi tính doanh thu`}/>}
   {!!data.table.length&&<Table rowKey="key" columns={columns} dataSource={data.table} pagination={{pageSize:10,hideOnSinglePage:true}} tableLayout="fixed" scroll={data.hasServiceDetails?{x:760}:undefined}/>}
  </section>}
  <Drawer title={selected==='__TOTAL__'?'Cách tính tổng trong kỳ':data.table.find(row=>row.key===selected)?.name||'Chi tiết dữ liệu'} open={!!selected} onClose={()=>setSelected(null)} width="min(1180px, 96vw)">
   {selected&&<CalculationBreakdown rows={selectedRows.map(row=>row.calculationRow).filter(Boolean)}/>}
   <Table rowKey={(_,index)=>index} dataSource={selectedRows} pagination={{pageSize:10,hideOnSinglePage:true}} scroll={{x:850}} columns={[
    {title:'Kỳ / ngày',dataIndex:'period'}, {title:'Dịch vụ / nguồn thu',dataIndex:'name'},
    ...(selectedRows.some(row=>row.qty!=null)?[{title:'Số lượng',dataIndex:'qty',render:amount}]:[]), {title:'Doanh thu · VND',dataIndex:'gross',render:amount},
    ...(selectedRows.some(row=>row.source)?[{title:'File nguồn',dataIndex:'source'}]:[]), ...(selectedRows.some(row=>row.sheet)?[{title:'Sheet',dataIndex:'sheet'}]:[])
   ]}/>
  </Drawer>
 </div>;
}
