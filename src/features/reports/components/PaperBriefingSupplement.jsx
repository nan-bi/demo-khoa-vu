import React from 'react';
import {Alert,Empty,InputNumber,Table} from 'antd';
import {buildPaperBriefingSupplement} from '../domain/paperBriefingSupplement.mjs';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import './briefingTables.css';

function SheetTable({title,headers,rows,unit}){
 if(!rows.length)return null;
 return <section className="paper-sheet" aria-label={title}>
  <div className="paper-sheet-head"><h4>{title}</h4>{unit&&<span>Đơn vị: {unit}</span>}</div>
  <Table bordered size="small" pagination={false} scroll={{x:Math.max(540,280+(headers.length-1)*160)}} rowKey="key" dataSource={rows.map((values,index)=>({key:index,values}))} columns={headers.map((title,index)=>({
   title,key:index,width:index===0?280:/^(?:tên )?dịch vụ$/i.test(title)?320:160,fixed:index===0?'left':undefined,
   align:index>0&&rows.every(row=>row[index]==null||typeof row[index]==='number')?'right':'left',
   render:(_,record)=><span className={typeof record.values[index]==='number'?'tabular-cell':undefined}>{record.values[index]==null?'Chưa có dữ liệu':typeof record.values[index]==='number'?money(record.values[index]):record.values[index]}</span>
  }))}/>
 </section>;
}

function ComparisonTable({data}){
 const indices=data.categories.map((_,index)=>index).filter(index=>data.series.some(series=>series.values[index]!=null&&Number.isFinite(Number(series.values[index]))));
 if(!indices.length)return null;
 return <SheetTable title={data.title} unit={data.unit} headers={['Nội dung',...data.series.map(series=>series.name)]} rows={indices.map(index=>[data.categories[index],...data.series.map(series=>series.values[index])])}/>;
}

export default function PaperBriefingSupplement({rows,computed,ops,rangeLabel,sourceInputs,updateOps}){
 const sections=buildPaperBriefingSupplement({rows,computed,ops,rangeLabel,sourceInputs});
 const manual=ops.paperPeriods?.[rangeLabel]||{};
 const updateDay=(doctor,value)=>updateOps({paperPeriods:{...(ops.paperPeriods||{}),[rangeLabel]:{...manual,workDays:{...(manual.workDays||{}),[doctor]:value}}}});
 return <section className="paper-supplement" aria-label="Bổ sung giao ban theo ghi chú">
  <div className="panel-head"><h2>Biểu đồ và bảng bổ sung theo ghi chú giao ban</h2></div>
  <div className="paper-giao-ban">{sections.map(section=><section className="paper-slide" id={`paper-supplement-${section.id}`} key={section.id}>
   <header><div><span>BỔ SUNG MỤC {section.id} / 7</span><h3>{section.title}</h3></div></header>
   {section.id===2&&sourceInputs?.conflicts?.some(item=>['benignCount','br4Count','br5Count','br5PlusCount','over40Count','atLeast40Count'].includes(item.key))&&<Alert type="warning" showIcon message="Chỉ số chuyên môn có số liệu nguồn chưa thống nhất; phần xung đột chưa được vẽ."/>}
   {section.charts.filter(data=>!section.tables.some(table=>JSON.stringify(table.rows)===JSON.stringify(data.categories.map((category,index)=>[category,...data.series.map(series=>series.values[index])])))).map(data=><ComparisonTable data={data} key={data.title}/>)}
   {section.tables.map(table=><SheetTable {...table} key={table.title}/>)}
   {section.id===4&&section.days.length>0&&<details className="paper-inputs-disclosure"><summary>Ngày làm việc trong kỳ</summary><div className="paper-inputs">{section.days.map(row=>row.conflict?<Alert type="warning" key={row.doctor} message={`Ngày làm việc của ${row.doctor} chưa thống nhất trong nguồn.`}/>:<label key={row.doctor}>Ngày làm việc · {row.doctor}<InputNumber aria-label={`Ngày làm việc · ${row.doctor}`} min={0} step={0.5} value={row.value} readOnly={row.source?.value!=null} onChange={row.source?.value!=null?undefined:value=>updateDay(row.doctor,value)}/></label>)}</div></details>}
   {section.charts.every(data=>!data.categories.length||data.series.every(series=>series.values.every(value=>value==null)))&&section.tables.every(table=>!table.rows.length)&&<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có dữ liệu trong kỳ"/>}
   <p className="paper-supplement-note">{section.note}</p>
  </section>)}</div>
 </section>;
}
