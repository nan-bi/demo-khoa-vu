import React from 'react';
import {Alert,Table} from 'antd';
import SupplementalInput from './SupplementalInput.jsx';
import {buildBriefingTables} from '../domain/briefingTables.mjs';
import {withSourceServiceTables} from '../domain/sourceServiceTables.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import './briefingTables.css';

function Chart({data}){
 const max=Math.max(0,...data.series.flatMap(s=>s.values));
 return <div className="paper-chart" aria-label={data.title}>
  <h4>{data.title} <span>({data.unit})</span></h4>
  <div className="paper-legend">{data.series.map((s,i)=><span key={s.name}><i className={`paper-color-${i}`}/>{s.name}</span>)}</div>
  {!data.categories.length?<p>Chưa có dịch vụ trong kỳ.</p>:data.categories.map((category,index)=><div className="paper-chart-group" key={`${category}-${index}`}>
   <b>{category}</b><div>{data.series.map((s,i)=><div className="paper-chart-line" key={s.name}>
    <span className="paper-track"><i className={`paper-color-${i}`} style={{width:`${max?(s.values[index]??0)/max*100:0}%`}}/></span>
    <span aria-label={`${category}, ${s.name}: ${s.values[index]==null?'Chưa nhập':money(s.values[index])} ${data.unit}`}>{s.values[index]==null?'Chưa nhập':money(s.values[index])}</span>
   </div>)}</div>
  </div>)}
 </div>;
}

export default function BriefingTables({computed,ops,updateOps,rangeLabel,activeYear,sourceInputs={},onAddService,sourceTables}){
 const original=buildBriefingTables({computed,ops,rangeLabel,activeYear,sourceInputs});
 const slides=sourceTables?withSourceServiceTables(original,sourceTables):original;
 const manual=ops.paperPeriods?.[rangeLabel]||{};
 const updateManual=patch=>updateOps({paperPeriods:{...(ops.paperPeriods||{}),[rangeLabel]:{...manual,...patch}}});
 const input=(key,label,moneyFormat=false)=><SupplementalInput key={key} label={label} source={sourceInputs.values?.[key]} value={manual[key]} decision={manual.decisions?.[key]} onDecision={value=>updateManual({decisions:{...(manual.decisions||{}),[key]:value}})} onChange={value=>updateManual({[key]:value})} moneyFormat={moneyFormat} onAddService={onAddService} conflict={sourceInputs.conflicts?.some(item=>item.key===key)}/>;
 return <div className="paper-giao-ban">
  {!!computed.revenueDifference&&<Alert type="error" showIcon message={`Tổng doanh thu lệch ${money(computed.revenueDifference)} VND so với bốn nguồn.`} description="Cần đối soát tổng và các khoản thành phần tại Báo cáo giao ban."/>}
  {!!computed.missingRevenueRecords&&<Alert type="warning" showIcon message={`${computed.missingRevenueRecords} dòng chưa có số tiền hợp lệ.`} description="Các khoản hiện tại là phần có số tiền nguồn, chưa phải tổng doanh thu đầy đủ."/>}
  {!!computed.unclassifiedRevenueRecords&&<Alert type="warning" showIcon message={`${computed.unclassifiedRevenueRecords} dòng chưa xác định được nguồn doanh thu.`} description="Giữ riêng để đối soát, không tự gán vào ngoại trú hoặc chuyên khoa khác."/>}
  {slides.map(slide=><section className="paper-slide" id={`giao-ban-table-${slide.id}`} key={slide.id} aria-labelledby={`paper-title-${slide.id}`}>
   <header><span>BẢNG {slide.id} / 7</span><h3 id={`paper-title-${slide.id}`}>{slide.title}</h3></header>
   {!!slide.metrics.length&&<div className="paper-metrics">{slide.metrics.map(m=><div key={m.label}><span>{m.label}</span><b>{m.value==null?'Chưa có dữ liệu':typeof m.value==='number'?money(m.value):m.value} <small>{m.unit}</small></b></div>)}</div>}
   {slide.id===1&&<div className="paper-inputs">{[['comparisonTarget','Chỉ tiêu áp dụng cho kỳ (VND)'],['comparisonBaseline','Doanh thu tham chiếu (VND)']].map(([key,label])=>input(key,label,true))}</div>}
   {slide.id===2&&<div className="paper-inputs">{[['benignCount','Bệnh lý siêu âm'],['br4Count','BI-RADS 4'],sourceInputs.values?.br5Count==null&&sourceInputs.values?.br5PlusCount!=null?['br5PlusCount','BI-RADS từ 5 trở lên']:['br5Count','BI-RADS 5'],sourceInputs.values?.over40Count==null&&sourceInputs.values?.atLeast40Count!=null?['atLeast40Count','Khách X-quang từ 40 tuổi']:['over40Count','Khách X-quang trên 40 tuổi']].map(([key,label])=>input(key,label))}</div>}
   {slide.charts.map(chart=><Chart data={chart} key={chart.title}/>)}
   <div className={slide.tables.length>1?'paper-tables':'paper-table'}>{slide.tables.map(table=><section key={table.title}><h4>{table.title}</h4><Table size="small" pagination={false} scroll={{x:'max-content'}} rowKey="key"
    dataSource={table.displayRows.map((row,i)=>({key:i,values:row}))}
    columns={table.headers.map((title,index)=>({title,key:index,render:(_,record)=>record.values[index]}))}/></section>)}</div>
  </section>)}
 </div>;
}
