import React,{useMemo} from 'react';
import {Popover,Select,Tag} from 'antd';
import {money,DEPARTMENT_NAMES,departmentKey,resolveDeptCode} from '../../../../shared/domain/departmentConstants.mjs';

export function summarizePerformingGroup(rows=[]){
 const byService=new Map();
 const byDept=new Map();
 let totalQty=0,totalGross=0,totalNet=0;
 for(const r of rows){
  if(r.status!=='HOANTHANH'||+r.in_snapshot!==1)continue;
  const qty=Number(r.completed_qty||0);
  const gross=Number(r.completed_gross_vnd||0);
  const net=r.completed_net_vnd!=null?Number(r.completed_net_vnd):0;
  totalQty+=qty;
  totalGross+=gross;
  totalNet+=net;
  const sKey=r.service_code||r.service_name||'DV';
  if(!byService.has(sKey)){
   byService.set(sKey,{
    code:r.service_code,
    name:r.service_name||r.service_code,
    group:r.group||'',
    dept:DEPARTMENT_NAMES[departmentKey(r.performing_dept)]||r.performing_dept||'',
    qty:0,
    gross:0,
    net:0,
    rows:[]
   });
  }
  const sItem=byService.get(sKey);
  sItem.qty+=qty;
  sItem.gross+=gross;
  sItem.net+=net;
  sItem.rows.push(r);

  const dName=DEPARTMENT_NAMES[departmentKey(r.performing_dept)]||r.performing_dept||'Khoa khác';
  if(!byDept.has(dName))byDept.set(dName,{name:dName,qty:0,gross:0,net:0});
  const dItem=byDept.get(dName);
  dItem.qty+=qty;
  dItem.gross+=gross;
  dItem.net+=net;
 }
 return {
  qty:totalQty,
  gross:totalGross,
  net:totalNet,
  records:rows.length,
  services:[...byService.values()].sort((a,b)=>b.gross-a.gross||b.qty-a.qty),
  departments:[...byDept.values()].sort((a,b)=>b.gross-a.gross||b.qty-a.qty)
 };
}

export function HoverPreviewContent({title,summary,showDepts=false}){
 return (
  <div style={{width:450,maxWidth:'90vw'}}>
   <div style={{borderBottom:'1px solid #f0dfe6',paddingBottom:8,marginBottom:8}}>
    <div style={{fontWeight:700,color:'#74445b',fontSize:14}}>{title}</div>
    <div style={{display:'flex',justifyContent:'space-between',marginTop:6,fontSize:13}}>
     <span>Số lượng đã làm: <b>{money(summary.qty)} ĐV</b> ({money(summary.services.length)} dịch vụ)</span>
     <span>Doanh thu: <b style={{color:'#74445b'}}>{money(summary.gross)} VND</b></span>
    </div>
    <div className="subtle" style={{fontSize:12}}>Doanh thu sau giảm đã biết: <b>{money(summary.net)} VND</b></div>
   </div>
   {showDepts&&summary.departments.length>1&&(
    <div style={{marginBottom:8}}>
     <div className="subtle" style={{fontSize:11,marginBottom:4}}><b>Phân theo khoa thực hiện:</b></div>
     <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
      {summary.departments.map(d=>(
       <Tag key={d.name} color="purple" style={{margin:0}}>
        {d.name}: {money(d.qty)} ĐV · {money(d.gross)} ₫
       </Tag>
      ))}
     </div>
    </div>
   )}
   <div className="subtle" style={{fontSize:11,marginBottom:4}}><b>Các dịch vụ & doanh thu đã thực hiện:</b></div>
   <div style={{maxHeight:260,overflowY:'auto',paddingRight:4}}>
    {!summary.services.length?<div className="subtle">Chưa có dịch vụ hoàn thành trong kỳ.</div>:summary.services.map(s=>(
     <div key={s.code||s.name} style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',padding:'4px 0',borderBottom:'1px dashed #f5ebf0',fontSize:12,gap:8}}>
      <span style={{flex:1}}>
       <b>{s.name}</b> <span className="subtle">({s.code}{showDepts&&s.dept?` · ${s.dept}`:''})</span>
      </span>
      <span style={{whiteSpace:'nowrap'}}>
       <b>{money(s.qty)} ĐV</b> · <b style={{color:'#74445b'}}>{money(s.gross)} ₫</b>
      </span>
     </div>
    ))}
   </div>
  </div>
 );
}

/**
 * Clean clickable dropdown selector with 3 clear choices:
 * - Tất cả (shows all performed services across all departments)
 * - Khoa Một (shows all services performed by Khoa Một)
 * - Khoa khác (shows all services performed by other departments)
 * Hovering over each option in the dropdown menu shows a preview of its revenue & services,
 * and clicking an option selects it and updates the entire view immediately.
 */
export default function PerformingQuickBar({rows=[],summariesData=null,value='ALL',onChange,allValue='ALL',style={}}){
 const summaries=useMemo(()=>{
  if(summariesData){
   return new Map([
    [allValue,summariesData[allValue]||summariesData.ALL||summariesData.ORDERING_ALL],
    ['ALL',summariesData.ALL||summariesData[allValue]],
    ['ORDERING_ALL',summariesData.ORDERING_ALL||summariesData[allValue]],
    ['PERFORMING_VU',summariesData.PERFORMING_VU],
    ['PERFORMING_OTHER',summariesData.PERFORMING_OTHER]
   ].filter(([,v])=>Boolean(v)));
  }
  const completed=rows.filter(r=>r.status==='HOANTHANH'&&+r.in_snapshot===1);
  const vuRows=completed.filter(r=>resolveDeptCode(r.performing_dept)==='VU');
  const otherRows=completed.filter(r=>resolveDeptCode(r.performing_dept)!=='VU');
  return new Map([
   [allValue,{title:'Tất cả dịch vụ đã thực hiện (Khoa Một & Khoa khác)',summary:summarizePerformingGroup(completed),showDepts:true}],
   ['ALL',{title:'Tất cả dịch vụ đã thực hiện (Khoa Một & Khoa khác)',summary:summarizePerformingGroup(completed),showDepts:true}],
   ['ORDERING_ALL',{title:'Tất cả dịch vụ đã thực hiện (Khoa Một & Khoa khác)',summary:summarizePerformingGroup(completed),showDepts:true}],
   ['PERFORMING_VU',{title:'Các dịch vụ Khoa Một thực hiện',summary:summarizePerformingGroup(vuRows),showDepts:false}],
   ['PERFORMING_OTHER',{title:'Các dịch vụ Khoa khác thực hiện',summary:summarizePerformingGroup(otherRows),showDepts:true}]
  ]);
 },[rows,summariesData,allValue]);

 const allS=summaries.get(allValue)?.summary||{qty:0,gross:0,services:[]};
 const vuS=summaries.get('PERFORMING_VU')?.summary||{qty:0,gross:0,services:[]};
 const otherS=summaries.get('PERFORMING_OTHER')?.summary||{qty:0,gross:0,services:[]};

 const normalizedValue=[allValue,'PERFORMING_VU','PERFORMING_OTHER'].includes(value)?value:allValue;

 const options=[
  {value:allValue,label:`Tất cả (${money(allS.services.length)} DV · ${money(allS.qty)} ĐV · ${money(allS.gross)} ₫)`},
  {value:'PERFORMING_VU',label:`Khoa Một (${money(vuS.services.length)} DV · ${money(vuS.qty)} ĐV · ${money(vuS.gross)} ₫)`},
  {value:'PERFORMING_OTHER',label:`Khoa khác (${money(otherS.services.length)} DV · ${money(otherS.qty)} ĐV · ${money(otherS.gross)} ₫)`}
 ];

 return (
  <Select
   aria-label="Chọn xem Tất cả, Khoa Một hay Khoa khác thực hiện"
   style={{minWidth:340,...style}}
   value={normalizedValue}
   options={options}
   onChange={onChange}
   optionRender={ori=>{
    const info=summaries.get(ori.data.value);
    if(!info)return ori.label;
    return (
     <Popover
      trigger={['hover']}
      placement="right"
      mouseEnterDelay={0.08}
      content={<HoverPreviewContent title={info.title} summary={info.summary} showDepts={info.showDepts}/>}
     >
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',width:'100%',padding:'4px 0'}}>
       <span><b>{ori.label}</b></span>
      </div>
     </Popover>
    );
   }}
  />
 );
}
