import {isBackend} from '../backend/client.mjs';
import {pythonTask} from '../backend/pythonClient.mjs';
import FinanceReview from './FinanceReview.jsx';
import ServiceRevenue from './ServiceRevenue.jsx';
import PerformingQuickBar,{HoverPreviewContent,summarizePerformingGroup} from './PerformingQuickBar.jsx';
import React,{useMemo,useState,useEffect} from 'react';
import {Button,Drawer,Input,InputNumber,Modal,Popover,Select,Space,Table,Tag,Tabs,message} from 'antd';
import {money} from './core.mjs';
import {revenueScope,resolveDept} from '../intelligence/revenueAI.mjs';
import {DEPARTMENT_NAMES,departmentKey} from './departmentRevenue.mjs';
import {BILLING_TYPES,SERVICE_KINDS,DEFAULT_SERVICE_KINDS,serviceCalculation,billingType,selectRevenueRows} from './serviceCalculation.mjs';

const options=Object.entries(BILLING_TYPES).filter(([value])=>value!=='RETAIL').map(([value,label])=>({value,label}));

export default function ServiceCalculation({completed,allRows,catalog,config,canEdit,onSave,onEditRow,history=[],refreshVersion=0}){
 const [dept,setDept]=useState('ORDERING_ALL'),[editing,setEditing]=useState(false),[draft,setDraft]=useState(null),[reason,setReason]=useState(''),[query,setQuery]=useState(''),[details,setDetails]=useState(null),[busy,setBusy]=useState(false),[configTab,setConfigTab]=useState('rates');
 const pending=useMemo(()=>revenueScope(completed,config).pending.length,[completed,config]);

 const performingDepts=useMemo(()=>{
  const seen=new Map();
  for(const r of completed){
   if(r.status!=='HOANTHANH'||+r.in_snapshot!==1)continue;
   const code=resolveDept(r.performing_dept)||r.performing_dept;
   if(code&&!seen.has(code)){
    seen.set(code,{value:code,label:`Khoa thực hiện: ${DEPARTMENT_NAMES[departmentKey(code)]||code}`});
   }
  }
  return [...seen.values()];
 },[completed]);

 const extraOptions=useMemo(()=>[
  {label:'Theo luồng chỉ định & thực hiện',options:[
   {value:'VU_INTERNAL',label:'Vú chỉ định · Vú thực hiện'},
   {value:'VU_OUTBOUND',label:'Vú chỉ định · Khoa khác thực hiện'},
   {value:'VU_INBOUND',label:'Khoa khác chỉ định · Vú thực hiện'},
   {value:'EXTERNAL_UNRELATED',label:'Khoa khác chỉ định · Khoa khác thực hiện'},
   {value:'ORDERING_VU',label:'Khoa Vú chỉ định (gồm cả Vú & khoa khác làm)'},
   {value:'ORDERING_OTHER',label:'Khoa khác chỉ định'}
  ]},
  ...(performingDepts.length?[{label:'Xem riêng từng khoa thực hiện',options:performingDepts}]:[])
 ],[performingDepts]);

 const inputKey=useMemo(()=>JSON.stringify({rows:completed,config:config||{},department:dept}),[completed,config,dept]);
 const [retry,setRetry]=useState(0);
 const [pythonResult,setPythonResult]=useState(null),[pythonError,setPythonError]=useState(null);
 useEffect(()=>{if(!isBackend())return;let active=true;setPythonError(null);
  pythonTask('calculation',JSON.parse(inputKey)).then(value=>{if(active)setPythonResult({inputKey,value});}).catch(error=>{if(active)setPythonError({inputKey,message:error.message});});
  return ()=>{active=false;};
 },[inputKey,retry,refreshVersion]);
 const localResult=useMemo(()=>isBackend()?null:serviceCalculation(completed,config,dept),[completed,config,dept]);
 const result=isBackend()?(pythonResult?.inputKey===inputKey?pythonResult.value:null):localResult;

 const performingComparison=useMemo(()=>{
  const validRows=selectRevenueRows(completed,config,'ORDERING_ALL');
  const vuRows=validRows.filter(r=>resolveDept(r.performing_dept)==='VU');
  const otherRows=validRows.filter(r=>resolveDept(r.performing_dept)!=='VU');
  const otherByDept=new Map();
  for(const r of otherRows){
   const k=DEPARTMENT_NAMES[departmentKey(r.performing_dept)]||r.performing_dept||'Khoa khác';
   if(!otherByDept.has(k))otherByDept.set(k,{dept:k,code:resolveDept(r.performing_dept)||r.performing_dept,qty:0,gross:0,net:0,services:new Set(),rows:[]});
   const item=otherByDept.get(k);
   item.qty+=Number(r.completed_qty||0);
   item.gross+=Number(r.completed_gross_vnd||0);
   if(r.completed_net_vnd!=null)item.net+=Number(r.completed_net_vnd||0);
   item.services.add(r.service_name||r.service_code);
   item.rows.push(r);
  }
  return {
   all:summarizePerformingGroup(validRows),
   vu:summarizePerformingGroup(vuRows),
   other:summarizePerformingGroup(otherRows),
   otherDepts:[...otherByDept.values()].sort((a,b)=>b.gross-a.gross)
  };
 },[completed,config]);

 const allClinicalGroups=useMemo(()=>{
  const groupByCode=new Map(catalog.map(c=>[c.code,c.group]));
  const rows=selectRevenueRows(completed,config,dept);
  const groups=new Map();
  for(const row of rows){
   const g=groupByCode.get(row.service_code)||row.group||'Chỉ định khác';
   if(!groups.has(g))groups.set(g,[]);
   groups.get(g).push(row);
  }
  const sumBucket=rs=>({
   rows:rs,
   qty:rs.reduce((s,r)=>s+Number(r.completed_qty||0),0),
   gross:rs.reduce((s,r)=>s+Number(r.completed_gross_vnd||0),0),
   net:rs.filter(r=>r.completed_net_vnd!=null).reduce((s,r)=>s+Number(r.completed_net_vnd||0),0)
  });
  return [...groups.entries()].map(([g,rs])=>{
   const buckets=Object.fromEntries(Object.keys(BILLING_TYPES).map(type=>[type,sumBucket(rs.filter(r=>billingType(r,config)===type))]));
   const vuRows=rs.filter(r=>resolveDept(r.performing_dept)==='VU');
   const otherRows=rs.filter(r=>resolveDept(r.performing_dept)!=='VU');
   const perfDepts=[...new Set(rs.map(r=>DEPARTMENT_NAMES[departmentKey(r.performing_dept)]||r.performing_dept))].join(', ');
   return {
    kind:g,
    label:g,
    ...sumBucket(rs),
    hoverSummary:summarizePerformingGroup(rs),
    vuQty:vuRows.reduce((s,r)=>s+Number(r.completed_qty||0),0),
    vuRows,
    otherQty:otherRows.reduce((s,r)=>s+Number(r.completed_qty||0),0),
    otherRows,
    perfDepts,
    serviceCount:new Set(rs.map(r=>r.service_code)).size,
    buckets
   };
  }).sort((a,b)=>b.gross-a.gross||b.qty-a.qty);
 },[completed,catalog,config,dept]);

 const packages=[...new Set(allRows.map(r=>r.package_id).filter(Boolean))].sort();
 const open=()=>{setDraft(structuredClone(config||{packageTypes:{},serviceKinds:DEFAULT_SERVICE_KINDS}));setReason('');setQuery('');setConfigTab('rates');setEditing(true)};
 const cell=(f,type)=><Button type="link" size="small" onClick={()=>setDetails({title:f.label+' · '+BILLING_TYPES[type],rows:f.buckets[type].rows})}>{money(f.buckets[type].qty)}</Button>;
 const cols=[
  {
   title:'Nhóm dịch vụ / Chỉ định',
   dataIndex:'label',
   fixed:'left',
   width:230,
   render:(v,f)=>{
    const inner=<><b>{v}</b><div className="subtle">{f.serviceCount?`${f.serviceCount} mã DV · ${f.perfDepts}`:''}</div></>;
    if(f.hoverSummary){
     return (
      <Popover trigger={['hover']} placement="right" content={<HoverPreviewContent title={`Nhóm: ${v}`} summary={f.hoverSummary} showDepts/>}>
       <Button type="link" className="text-action" style={{textAlign:'left',padding:0,height:'auto'}} onClick={()=>setDetails({title:v,rows:f.rows})}>{inner}</Button>
      </Popover>
     );
    }
    return inner;
   }
  },
  {title:'Tổng SL thực hiện',width:125,render:(_,f)=><b>{money(f.qty)}</b>},
  {title:'Khoa Vú làm',width:115,render:(_,f)=>f.vuQty!=null?<Button type="link" size="small" disabled={!f.vuQty} onClick={()=>setDetails({title:`${f.label} · Khoa Vú thực hiện`,rows:f.vuRows})}>{money(f.vuQty)}</Button>:'—'},
  {title:'Khoa khác làm',width:120,render:(_,f)=>f.otherQty!=null?<Button type="link" size="small" disabled={!f.otherQty} onClick={()=>setDetails({title:`${f.label} · Khoa khác thực hiện (${f.perfDepts})`,rows:f.otherRows})}>{money(f.otherQty)}</Button>:'—'},
  {title:'Doanh thu trước giảm · VND',width:165,render:(_,f)=><b>{money(f.gross)}</b>},
  {title:'Doanh thu sau giảm · VND',width:165,render:(_,f)=><b>{money(f.net)}</b>},
  {title:'CK/lẻ & Ngoài gói',width:135,render:(_,f)=>cell(f,'RETAIL')},
  ...['SKTQ','SLUT1','SLUT2','OTHER','UNKNOWN'].map(type=>({title:BILLING_TYPES[type],width:120,render:(_,f)=>cell(f,type)}))
 ];
 async function save(){setBusy(true);try{if(await onSave(draft,reason)){setEditing(false);message.success('Đã lưu phân loại gói và cách tính.')}}finally{setBusy(false)}}
 const calculationHeader=<div className="panel-head"><div><h2>Tính toán doanh thu & Chọn xem Khoa Vú hay Khoa khác thực hiện những gì</h2><div className="subtle">Bấm vào ô bên phải để chọn xem <b>Tất cả</b>, <b>Khoa Vú</b> hay <b>Khoa khác</b> (trỏ chuột vào từng mục để xem nhanh doanh thu & dịch vụ).</div></div><Space wrap><PerformingQuickBar rows={selectRevenueRows(completed,config,'ORDERING_ALL')} value={dept} onChange={setDept} allValue="ORDERING_ALL"/><Button onClick={()=>{setPythonResult(null);setRetry(n=>n+1);}}>Tính lại giá × số lượng</Button><Button onClick={open}>Cấu hình gói & dịch vụ</Button></Space></div>;
 if(!result)return <section className="panel" style={{marginTop:18}}>{calculationHeader}<div className="mutedbox">{pythonError?.inputKey===inputKey?<>{pythonError.message} <Button size="small" onClick={()=>setRetry(n=>n+1)}>Thử lại</Button></>:'Đang tính dữ liệu dịch vụ…'}</div></section>;
 return <section className="panel" style={{marginTop:18}}>
  {calculationHeader}
  <FinanceReview rows={completed} config={config} department={dept}/>
  <Tabs style={{marginTop:12}} items={[
   {key:'allGroups',label:`Tất cả nhóm dịch vụ & chỉ định (${allClinicalGroups.length} nhóm)`,children:<Table rowKey="kind" size="small" pagination={{pageSize:15,showSizeChanger:true}} dataSource={allClinicalGroups} columns={cols} scroll={{x:1480}}/>},
   {key:'otherDeptsDetail',label:`Chi tiết từng khoa khác thực hiện (${performingComparison.otherDepts.length} khoa)`,children:<Table rowKey="code" size="small" pagination={{pageSize:12}} dataSource={performingComparison.otherDepts} scroll={{x:1000}} columns={[
    {title:'Khoa thực hiện',dataIndex:'dept',width:220,render:(v,r)=><Button type="link" onClick={()=>setDept(r.code)}><b>{v}</b></Button>},
    {title:'Số lượng hoàn thành',dataIndex:'qty',width:140,render:money},
    {title:'Doanh thu trước giảm · VND',dataIndex:'gross',width:180,render:v=><b>{money(v)}</b>},
    {title:'Doanh thu sau giảm · VND',dataIndex:'net',width:180,render:money},
    {title:'Các dịch vụ & chỉ định đã thực hiện',render:(_,r)=>[...r.services].join(', ')},
    {title:'Dòng nguồn',width:130,render:(_,r)=><Button size="small" onClick={()=>setDetails({title:`Dịch vụ thực hiện tại ${r.dept}`,rows:r.rows})}>Xem {r.rows.length} dòng</Button>}
   ]}/>},
   {key:'comboFamilies',label:'Bóc tách riêng 4 nhóm Khám / Siêu âm / XQ 2D–3D',children:<><Table rowKey="kind" size="small" pagination={false} dataSource={result.families} columns={cols.filter(c=>!['Khoa Vú làm','Khoa khác làm'].includes(c.title))} scroll={{x:1250}}/><div className="mutedbox">{result.families.map(f=><div key={f.kind}><b>{f.label}:</b> {money(f.qty)} tổng = <b>{money(f.buckets.RETAIL.qty)} CK/lẻ ngoài gói</b> + {money(f.buckets.SKTQ.qty)} SKTQ + {money(f.buckets.SLUT1.qty)} SLUT 1 + {money(f.buckets.SLUT2.qty)} SLUT 2 + {money(f.buckets.OTHER.qty)} gói khác.</div>)}</div></>}
  ]}/>
  <ServiceRevenue showChart catalog={catalog} value={result.revenue} onConfigure={open}/>
  <Tabs items={[{key:'prices',label:'Giá riêng theo từng dịch vụ & chỉ định',children:<Table rowKey="key" size="small" dataSource={result.prices} scroll={{x:1200}} pagination={{pageSize:8}} columns={[{title:'Dịch vụ',dataIndex:'name',width:220},{title:'Phần giá',width:140,render:(_,r)=>BILLING_TYPES[r.type]},{title:'SL',dataIndex:'qty',width:80},{title:'Đơn giá nguồn · VND',width:190,render:(_,r)=>r.prices.map(money).join(' / ')},{title:'Phân bổ/đơn vị · VND',width:170,render:(_,r)=>r.unitAllocations.length?r.unitAllocations.map(money).join(' / '):'—'},{title:'Trước giảm · VND',dataIndex:'gross',render:money,width:160},{title:'Phân bổ gói đã có · VND',width:180,render:(_,r)=>r.packageRows?<>{money(r.allocation)}{r.missingAllocation>0&&<Tag color="gold">Thiếu {r.missingAllocation}</Tag>}</>:'—'},{title:'Sau giảm đã biết · VND',width:180,render:(_,r)=><>{money(r.net)}{r.missing>0&&<Tag color="gold">Thiếu {r.missing}</Tag>}</>}]}/>},{key:'checks',label:`Kiểm tra cấu phần gói (${result.warnings.length})`,children:<Table rowKey="key" dataSource={result.warnings} pagination={{pageSize:5}} columns={[{title:'Mã gói',dataIndex:'package_id'},{title:'Mã lượt',dataIndex:'visit_id'},{title:'Loại',render:(_,r)=>BILLING_TYPES[r.type]},{title:'Chưa thấy trong phạm vi',render:(_,r)=>r.missing.join(', ')}]}/>},{key:'history',label:`Lịch sử quy tắc (${history.length})`,children:<Table rowKey="time" dataSource={history} pagination={{pageSize:5}} columns={[{title:'Thời gian',dataIndex:'time'},{title:'Người sửa',dataIndex:'actor'},{title:'Lý do',dataIndex:'reason'},{title:'Trước / sau',render:(_,r)=><Button onClick={()=>Modal.info({title:'Quy tắc trước / sau',width:700,content:<pre style={{maxHeight:400,overflow:'auto'}}>{JSON.stringify({before:r.before,after:r.after},null,2)}</pre>})}>Xem quy tắc</Button>}]}/>} ]}/>
  <Modal title="Cấu hình bóc tách dịch vụ" open={editing} width={850} onCancel={()=>setEditing(false)} onOk={save} confirmLoading={busy} okText="Lưu quy tắc" okButtonProps={{disabled:!canEdit||reason.trim().length<8}}>
   {draft&&<><Input style={{marginTop:12}} aria-label="Tìm mã gói hoặc dịch vụ" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm mã gói hoặc dịch vụ"/><Tabs activeKey={configTab} onChange={setConfigTab} items={[{key:'rates',label:'Đơn giá theo nhóm',children:<Table rowKey="code" size="small" scroll={{x:1050}} dataSource={catalog.filter(r=>(r.code+' '+r.name).toLowerCase().includes(query.toLowerCase()))} pagination={{pageSize:6}} columns={[{title:'Dịch vụ',dataIndex:'name',width:240},...['RETAIL','SKTQ','SLUT1','SLUT2','OTHER'].map(type=>({title:BILLING_TYPES[type]+' · VND/đơn vị',width:190,render:(_,r)=>type==='SLUT1'&&['XR2','XR3'].includes((draft.serviceKinds||DEFAULT_SERVICE_KINDS)[r.code])?'Không thuộc SLUT 1':<InputNumber aria-label={'Đơn giá '+r.code+' '+type} disabled={!canEdit} min={0} max={Number.MAX_SAFE_INTEGER} precision={0} placeholder="Theo nguồn" style={{width:'100%'}} value={draft.rates?.[r.code]?.[type]??null} onChange={value=>setDraft(d=>({...d,rates:{...d.rates,[r.code]:{...d.rates?.[r.code],[type]:value}}}))}/>}))]}/>},{key:'packages',label:`Mã gói (${packages.length})`,children:<Table rowKey="id" size="small" dataSource={packages.filter(id=>id.toLowerCase().includes(query.toLowerCase())).map(id=>({id}))} pagination={{pageSize:6}} columns={[{title:'Mã gói trong nguồn',dataIndex:'id'},{title:'Phân loại',render:(_,r)=><Select aria-label={'Loại gói '+r.id} disabled={!canEdit} style={{width:170}} value={draft.packageTypes?.[r.id]||'UNKNOWN'} options={options} onChange={value=>setDraft(d=>({...d,packageTypes:{...d.packageTypes,[r.id]:value}}))}/>} ]}/>},{key:'services',label:'Ánh xạ dịch vụ',children:<Table rowKey="code" size="small" dataSource={catalog.filter(r=>(r.code+' '+r.name).toLowerCase().includes(query.toLowerCase()))} pagination={{pageSize:6}} columns={[{title:'Mã',dataIndex:'code',width:120},{title:'Dịch vụ',dataIndex:'name'},{title:'Thuộc phép tính',render:(_,r)=><Select aria-label={'Phép tính '+r.code} disabled={!canEdit} style={{width:170}} value={(draft.serviceKinds||DEFAULT_SERVICE_KINDS)[r.code]||'OTHER'} options={Object.entries(SERVICE_KINDS).map(([value,label])=>({value,label}))} onChange={value=>setDraft(d=>({...d,serviceKinds:{...(d.serviceKinds||DEFAULT_SERVICE_KINDS),[r.code]:value}}))}/>} ]}/>} ]}/><Input.TextArea aria-label="Lý do đổi quy tắc" disabled={!canEdit} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Lý do thay đổi quy tắc (ít nhất 8 ký tự)"/></>}
  </Modal>
  <Drawer title={details?.title} width={850} open={!!details} onClose={()=>setDetails(null)}><Table rowKey="order_id" size="small" dataSource={details?.rows||[]} scroll={{x:1100}} columns={[{title:'Chỉnh sửa',render:(_,r)=><Button onClick={()=>{setDetails(null);onEditRow(r)}}>Sửa dữ liệu</Button>},{title:'Bệnh nhân',dataIndex:'patient_id'},{title:'Mã lượt',dataIndex:'visit_id'},{title:'Dịch vụ / Chỉ định',dataIndex:'service_name'},{title:'Mã gói',dataIndex:'package_id'},{title:'SL',dataIndex:'completed_qty'},{title:'Khoa chỉ định',dataIndex:'ordering_dept'},{title:'Khoa thực hiện',dataIndex:'performing_dept'},{title:'Nguồn',render:(_,r)=>`${r.source_file} · ${r.source_row}`} ]}/></Drawer>
 </section>;
}
