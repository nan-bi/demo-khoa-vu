import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Spin,Table} from 'antd';
import {pythonTask} from '../../backend/pythonClient.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';

const amount=value=>value==null?'—':money(value);

export default function CalculationBreakdown({rows=[]}){
 const key=useMemo(()=>JSON.stringify(rows),[rows]);
 const [result,setResult]=useState(null);
 useEffect(()=>{
  let active=true;
  pythonTask('calculation-breakdown',{rows:JSON.parse(key)})
   .then(value=>{if(active)setResult({key,value});})
   .catch(error=>{if(active)setResult({key,error:error.message});});
  return()=>{active=false;};
 },[key]);
 const current=result?.key===key?result:null;
 if(current?.error)return <Alert type="error" message="Chưa mở được cách tính" description={current.error}/>;
 if(!current)return <Spin tip="Đang đối chiếu các khoản cộng…"><div style={{minHeight:100}}/></Spin>;
 const data=current.value;
 if(!data.records)return null;
 const hasPrice=data.services.some(service=>service.lines.some(line=>line.price!=null));
 const netColumns=data.net==null?[]:[{title:'Sau giảm đã biết · VND',dataIndex:'net',align:'right',width:170,render:amount}];
 const detailColumns=[
  {title:'Nguồn',width:200,render:(_,line)=><>{line.source}<div className="subtle">{line.sheet}{line.sourceRow!=null?` · dòng ${line.sourceRow}`:''}</div></>},
  ...(data.qty==null?[]:[{title:'SL',dataIndex:'qty',width:75,render:amount}]),
  ...(hasPrice?[{title:'Đơn giá · VND',dataIndex:'price',width:140,render:amount}]:[]),
  {title:'Cách tính trước giảm / thành tiền nguồn',dataIndex:'formula',width:370},
  ...netColumns,
  ...(data.net==null?[]:[{title:'Cách tính sau giảm / gói',dataIndex:'netFormula',width:300}])
 ];
 return <section className="calculation-breakdown" aria-label="Cách tính tổng dịch vụ">
  <div className="dw-metrics">
   {data.qty!=null&&<div><span>Tổng số lượng hoàn thành</span><b>{money(data.qty)}</b></div>}
   <div><span>Tổng thành tiền trước giảm / từ nguồn</span><b>{money(data.gross)} <small>VND</small></b></div>
   {data.net!=null&&<div><span>Tổng sau giảm đã biết</span><b>{money(data.net)} <small>VND</small></b>{data.missingNet>0&&<small>{data.missingNet} dòng chưa có tiền sau giảm</small>}</div>}
   <div><span>Dữ liệu cấu thành</span><b>{data.services.length} <small>{data.aggregateSourcesOnly?'khoản nguồn':'mã dịch vụ'} · {data.records} dòng</small></b></div>
  </div>
  <details className="calculation-equation"><summary>Phép cộng ra tổng {money(data.gross)} VND</summary><p>{data.services.map(service=>money(service.gross)).join(' + ')} = <strong>{money(data.gross)} VND</strong></p></details>
  {data.qty!=null&&<details className="calculation-equation"><summary>Cách cộng số lượng: {money(data.qty)} đơn vị</summary><p>{data.services.filter(service=>service.qty!=null).map(service=>money(service.qty)).join(' + ')} = <strong>{money(data.qty)} đơn vị</strong></p></details>}
  {data.net!=null&&<details className="calculation-equation"><summary>Cách cộng tiền sau giảm đã biết: {money(data.net)} VND</summary><p>{data.services.filter(service=>service.net!=null).map(service=>money(service.net)).join(' + ')} = <strong>{money(data.net)} VND</strong></p></details>}
  <Table rowKey="code" size="small" dataSource={data.services} pagination={{pageSize:10,hideOnSinglePage:true}} scroll={{x:950}} columns={[
   {title:'Dịch vụ / khoản thu',width:250,render:(_,service)=><><b>{service.name}</b><div className="subtle">{service.code} · {service.lines.length} dòng</div></>},
   ...(data.qty==null?[]:[{title:'Tổng SL',dataIndex:'qty',width:90,align:'right',render:amount}]),
   {title:'Cách tính tổng dịch vụ',dataIndex:'formula',width:380},
   {title:'Thành tiền · VND',dataIndex:'gross',width:170,align:'right',render:amount},
   ...netColumns
  ]} expandable={{expandedRowRender:service=><Table rowKey="key" size="small" dataSource={service.lines} columns={detailColumns} pagination={false} scroll={{x:data.net==null?800:1200}}/>,expandRowByClick:true}}/>
 </section>;
}
