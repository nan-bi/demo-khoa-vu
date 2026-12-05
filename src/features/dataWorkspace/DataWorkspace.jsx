import React,{useMemo,useState,useEffect} from 'react';
import {Alert,Button,Descriptions,Drawer,Empty,Form,Input,InputNumber,Select,Space,Table,Tabs,Tag,message} from 'antd';
import {DatabaseOutlined,EditOutlined,DownloadOutlined,SearchOutlined,BarChartOutlined} from '@ant-design/icons';
import {money} from '../../../shared/domain/departmentConstants.mjs';
import {pythonTask} from '../backend/pythonClient.mjs';
import {downloadSheetsWorkbook} from '../reports/export/templateExport.mjs';
import {FIELD_LABELS,EDIT_FIELDS,NUMERIC_FIELDS,sourceKey,editedRow,dataView,chartSummary,chartDetails} from './dataModel.mjs';
import {sourceIdOfRow} from '../reports/ingestion/importStages.mjs';
import {isInpatientAggregate} from '../reports/domain/serviceChartData.mjs';
import ReferenceTables from '../reports/components/ReferenceTables.jsx';
import './workspace.css';
import {weeklyComparison,activityWeek} from './weeklyActivity.mjs';
const defaults=['patient_id','service_code','service_name','completed_at','completed_qty','unit_price_vnd','completed_gross_vnd','completed_net_vnd','status','ordering_dept','performing_dept','clinical_doctor','source_file','source_row'];
const statuses={HOANTHANH:'Hoàn thành',HUY:'Đã hủy',CHODUYET:'Chờ duyệt',CHOTHUCHIEN:'Chờ thực hiện'};
const empty=v=>v==null||v===''?null:v;
const groupsOfFields=[['Định danh người bệnh',['patient_name','patient_dob','patient_age']],['Dịch vụ & thời gian',['service_code','service_name','ordered_at','completed_at','status','quantity','completed_qty','result_returned_at','birads']],['Tài chính',['unit_price_vnd','discount_known','discount_vnd','price_mode','package_id','package_allocation_vnd','drug_cost_vnd','material_cost_vnd','in_snapshot']],['Khoa/phòng & bác sĩ',['ordering_dept','performing_dept','performing_room','imaging_doctor','clinical_doctor','ordering_doctor_name','performing_doctor_name','encounter_type','location']]];
function Bars({items,metric,onPick}){
 const sorted=[...items].sort((a,b)=>b[metric]-a[metric]),max=Math.max(...sorted.map(r=>r[metric]),1);
 return !sorted.length?<Empty description="Chưa có dịch vụ hoàn thành phù hợp."/>:<div className="dw-bars">{sorted.map(r=><button type="button" key={r.name} className="dw-bar-row" onClick={()=>onPick(r.name)} title={`Mở các dòng: ${r.name}`}><span>{r.name}</span><span className="dw-bar-track"><i style={{width:Math.max(1,r[metric]/max*100)+'%'}}/></span><b>{money(r[metric])}</b></button>)}</div>;
}
function WeeklyChart({items,onPick}){
 const width=Math.max(720,items.length*170),height=255,max=Math.max(...items.map(row=>row.qty),1),slot=(width-100)/Math.max(items.length,1);
 if(!items.length)return <Empty description="Chưa có dữ liệu theo tuần."/>;
 return <div className="dw-chart-scroll"><svg role="img" aria-label="Biểu đồ sản lượng theo tuần, chọn cột để xem dòng dữ liệu" viewBox={`0 0 ${width} ${height}`} style={{width,minWidth:'100%',height}}>{[0,.5,1].map(t=><g key={t}><line x1="80" x2={width-10} y1={190-t*155} y2={190-t*155} stroke="#fcebf2"/><text x="72" y={194-t*155} textAnchor="end" fontSize="11">{money(t*max)}</text></g>)}{items.map((row,index)=>{const h=row.qty/max*155,x=85+index*slot;return <g key={row.name} role="button" tabIndex="0" aria-label={`Tuần ${row.label}: ${money(row.qty)} dịch vụ, xem dữ liệu`} onClick={()=>onPick(row.name)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(row.name)}}} style={{cursor:'pointer'}}><title>{`${row.label}: ${money(row.qty)} dịch vụ`}</title><rect x={x} y={190-h} width={slot*.65} height={Math.max(h,2)} fill="#74445b" rx="3"/><text x={x+slot*.325} y={Math.max(20,180-h)} textAnchor="middle" fontSize="12">{money(row.qty)}</text><text x={x+slot*.325} y="215" textAnchor="middle" fontSize="11">{row.label}</text></g>})}</svg></div>;
}
export default function DataWorkspace({state,catalog,canEdit,dateRange,referenceTables=[],activeSourceIds=null,validOrderIds=null,scopedOrderIds=null,onSave,onGo,editRequest,comparisonRows=null,comparisonFileName='File đang chọn'}){
 const [source,setSource]=useState('all'),[group,setGroup]=useState('all'),[status,setStatus]=useState('all'),[search,setSearch]=useState(''),[basis,setBasis]=useState('completed_at'),[tab,setTab]=useState('charts'),[columns,setColumns]=useState(defaults),[focus,setFocus]=useState(null),[selected,setSelected]=useState(null),[saving,setSaving]=useState(false),[editError,setEditError]=useState(''),[previewState,setPreviewState]=useState(null),[form]=Form.useForm();
 const metric='gross';
 const toExclusive=new Date(Date.parse(dateRange[1]+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const activeSourceSet=useMemo(()=>activeSourceIds?new Set(activeSourceIds):null,[activeSourceIds]);
 useEffect(()=>{setSource('all');setFocus(null);},[activeSourceIds]);
 const stageRows=useMemo(()=>activeSourceSet?state.rows.filter(r=>activeSourceSet.has(sourceIdOfRow(r))):state.rows,[state.rows,activeSourceSet]);
 const sources=useMemo(()=>{const map=new Map();for(const r of stageRows){const key=sourceKey(r);if(!map.has(key))map.set(key,{key,file:r.source_file||'Nguồn hiện tại',sheet:r.source_sheet||'CANONICAL',count:0});map.get(key).count++;}return [...map.values()].sort((a,b)=>a.file.localeCompare(b.file));},[stageRows]);
 const allFields=useMemo(()=>[...new Set(stageRows.flatMap(r=>Object.keys(r).filter(k=>k!=='his_order_id')))],[stageRows]);
 const visible=useMemo(()=>dataView(state.rows,{source,group,status,search,basis,from:dateRange[0],toExclusive},catalog).filter(e=>!activeSourceSet||activeSourceSet.has(sourceIdOfRow(e.row))),[state.rows,source,group,status,search,basis,dateRange,catalog,activeSourceSet]);
 const [fallbackIds,setFallbackIds]=useState(null);
 useEffect(()=>{
  if(validOrderIds&&scopedOrderIds)return;
  let active=true;
  const activeRows=state.rows.filter((_,i)=>!state.excluded.includes(i));
  Promise.all([pythonTask('validate',{rows:activeRows,suspectedDuplicates:true}),pythonTask('scope',{rows:activeRows,config:state.serviceCalculation||{}})])
   .then(([v,sc])=>{if(active)setFallbackIds({valid:new Set(v.valid.map(r=>r.order_id)),scoped:new Set(sc.included.map(r=>r.order_id))});})
   .catch(()=>{});
  return ()=>{active=false;};
 },[validOrderIds,scopedOrderIds,state.rows,state.excluded,state.serviceCalculation]);

 const validIdSet=useMemo(()=>validOrderIds?new Set(validOrderIds):(fallbackIds?.valid||new Set()),[validOrderIds,fallbackIds]);
 const scopedIdSet=useMemo(()=>scopedOrderIds?new Set(scopedOrderIds):(fallbackIds?.scoped||new Set()),[scopedOrderIds,fallbackIds]);
 const summary=useMemo(()=>chartSummary(visible.filter(e=>validIdSet.has(e.row.order_id)&&scopedIdSet.has(e.row.order_id)).map(e=>e.row),catalog),[visible,validIdSet,scopedIdSet,catalog]);
 const chartEntries=useMemo(()=>visible.filter(e=>validIdSet.has(e.row.order_id)&&scopedIdSet.has(e.row.order_id)&&!isInpatientAggregate(e.row)),[visible,validIdSet,scopedIdSet]);
 const serviceCharts=useMemo(()=>chartSummary(chartEntries.map(e=>e.row),catalog),[chartEntries,catalog]);
 const weeklyEntries=useMemo(()=>visible.filter(entry=>validIdSet.has(entry.row.order_id)&&!isInpatientAggregate(entry.row)),[visible,validIdSet]);
 const comparisonKey=useMemo(()=>comparisonRows?JSON.stringify({rows:comparisonRows,catalog,suspectedDuplicates:true}):null,[comparisonRows,catalog]);
 const [comparisonState,setComparisonState]=useState(null);
 useEffect(()=>{
  if(!comparisonKey)return;
  let active=true;
  pythonTask('validate',JSON.parse(comparisonKey)).then(value=>{if(active)setComparisonState({key:comparisonKey,value});}).catch(error=>{if(active)setComparisonState({key:comparisonKey,error:error.message});});
  return()=>{active=false;};
 },[comparisonKey]);
 const checkedComparison=comparisonState?.key===comparisonKey?comparisonState:null;
 const comparisonPending=!!comparisonKey&&!checkedComparison;
 const activity=useMemo(()=>weeklyComparison(comparisonRows?(checkedComparison?.value?.valid||[]):weeklyEntries.map(entry=>entry.row),activeSourceIds||[]),[comparisonRows,checkedComparison,weeklyEntries,activeSourceIds]);
 const comparisonValidIds=useMemo(()=>new Set(checkedComparison?.value?.valid.map(row=>row.order_id)||[]),[checkedComparison]);
 const tableRows=focus?.kind==='comparison-week'?state.rows.map((row,index)=>({row,index})).filter(entry=>focus.orderIds.includes(entry.row.order_id)):focus?chartDetails(chartEntries,focus,catalog):visible;
 const displayValue=(entry,key)=>entry.row[key];
 const blocked=visible.filter(e=>!validIdSet.has(e.row.order_id)).length;
 const pick=(kind,value)=>{setFocus({kind,value,metric});setTab('table')};
 const pickComparison=week=>{
  const orderIds=activity.rows.filter(row=>row.status==='HOANTHANH'&&Number(row.in_snapshot)===1&&!isInpatientAggregate(row)&&activityWeek(row)===week).map(row=>row.order_id);
  setFocus({kind:'comparison-week',value:activity.totals.find(item=>item.name===week)?.label||week,orderIds});setTab('table');
 };
 useEffect(()=>{setFocus(null);},[comparisonKey]);
 const changeFilter=fn=>v=>{fn(v);setFocus(null)};
 const openRow=e=>{setSelected({index:e.index,row:structuredClone(e.row),revision:state.revision});setEditError('');setPreviewState(null);form.resetFields();form.setFieldsValue(Object.fromEntries(EDIT_FIELDS.map(k=>[k,e.row[k]??null])));};
 useEffect(()=>{if(editRequest){const index=state.rows.findIndex(r=>r.order_id===editRequest.id);if(index>=0)openRow({index,row:state.rows[index]});}},[editRequest]);
 const values=Form.useWatch([],form);
 const patch=useMemo(()=>selected&&values?Object.fromEntries(EDIT_FIELDS.filter(k=>empty(values[k])!==empty(selected.row[k])).map(k=>[k,values[k]])):{},[values,selected]);
 const patchKey=useMemo(()=>selected?JSON.stringify({index:selected.index,patch}):'',[selected,patch]);

 useEffect(()=>{
  if(!selected||!Object.keys(patch).length){setPreviewState(null);return;}
  let active=true;
  const timer=setTimeout(()=>{
   editedRow(selected.row,patch,catalog)
    .then(preview=>{if(active)setPreviewState({key:patchKey,preview,error:''});})
    .catch(err=>{if(active)setPreviewState({key:patchKey,preview:null,error:err.message});});
  },120);
  return ()=>{active=false;clearTimeout(timer);};
 },[patchKey,selected,catalog]);

 const preview=previewState?.key===patchKey?previewState.preview:selected?.row;
 const previewError=previewState?.key===patchKey?previewState.error:'';

 async function save(){if(saving||!selected)return;setEditError('');try{const v=await form.validateFields();if(!canEdit||state.report)throw Error('Nguồn hoặc quyền đã thay đổi; chưa lưu.');setSaving(true);if(await onSave({index:selected.index,patch,reason:v.reason,expectedRevision:selected.revision})){setSelected(null);message.success('Đã lưu. Bảng, biểu đồ và báo cáo dùng dữ liệu mới.');}else setEditError('Chưa lưu được. Nguồn có thể đã thay đổi hoặc dữ liệu không hợp lệ.');}catch(e){setEditError(e.message||'Kiểm tra các trường bắt buộc.')}finally{setSaving(false)}}
 async function download(){try{await downloadSheetsWorkbook({fileName:'BANG_DU_LIEU_'+dateRange[0]+'.xlsx',sheets:[{name:'DU_LIEU_DANG_XEM',rows:[columns,...tableRows.map(entry=>columns.map(k=>displayValue(entry,k)??null))]}]});}catch(e){message.error(e.message);}}
 const tableCols=[...columns.map(key=>({key,title:(FIELD_LABELS[key]||key)+(focus?.kind==='doctor'&&['completed_qty','completed_gross_vnd','completed_net_vnd'].includes(key)?' · Phần bác sĩ':''),dataIndex:['row',key],width:key.includes('name')||key.includes('hash')?260:170,ellipsis:true,sorter:(a,b)=>{const x=displayValue(a,key),y=displayValue(b,key);return typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),'vi')},render:(_,entry)=>{const value=displayValue(entry,key);return value==null||value===''?<span className="subtle">—</span>:typeof value==='number'?money(value):String(value);}})),{key:'action',title:'Chi tiết / sửa',width:140,fixed:'right',render:(_,e)=><Button size="small" icon={<EditOutlined/>} onClick={()=>openRow(e)}>Mở dòng</Button>}];
 const fieldInput=key=>key==='service_code'?<Select showSearch optionFilterProp="label" options={catalog.map(c=>({value:c.code,label:c.code+' · '+c.name}))}/>:key==='status'?<Select options={Object.entries(statuses).map(([value,label])=>({value,label}))}/>:key==='price_mode'?<Select options={[{value:'MUALE',label:'Mua lẻ'},{value:'THEMNGOAIGOI',label:'Ngoài gói'},{value:'TRONGGOI',label:'Trong gói'}]}/>:['discount_known','in_snapshot'].includes(key)?<Select options={[{value:0,label:'0 · Không'},{value:1,label:'1 · Có'}]}/>:NUMERIC_FIELDS.includes(key)?<InputNumber style={{width:'100%'}} precision={['quantity','completed_qty'].includes(key)?6:0}/>:<Input placeholder={key.endsWith('_at')?'YYYY-MM-DD hoặc ISO có múi giờ':undefined} maxLength={1000}/>;
 return <div className="data-workspace">
  <section className="panel" style={{marginTop:18}}><div className="dw-filters"><Input aria-label="Tìm trong kho dữ liệu" prefix={<SearchOutlined/>} placeholder="Tìm người bệnh, dịch vụ, bác sĩ…" value={search} onChange={e=>{setSearch(e.target.value);setFocus(null)}}/><select className="data-filter-select" aria-label="Nhóm dịch vụ trong kho" value={group} onChange={e=>changeFilter(setGroup)(e.target.value)}><option value="all">Tất cả nhóm</option>{[...new Set(catalog.map(c=>c.group))].map(value=><option key={value} value={value}>{value}</option>)}</select><select className="data-filter-select" aria-label="Trạng thái trong kho" value={status} onChange={e=>changeFilter(setStatus)(e.target.value)}><option value="all">Tất cả trạng thái</option>{Object.entries(statuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><select className="data-filter-select" aria-label="Mốc ngày trong kho" value={basis} onChange={e=>changeFilter(setBasis)(e.target.value)}><option value="completed_at">Theo ngày hoàn thành</option><option value="ordered_at">Theo ngày chỉ định</option><option value="all">Toàn bộ ngày trong nguồn</option></select></div><div className="subtle">{basis==='all'?'Đang xem toàn bộ ngày trong nguồn.':`Kỳ ${dateRange[0]} đến ${dateRange[1]}.`} {visible.length} dòng theo bộ lọc{blocked>0?` · ${blocked} dòng cách ly`:''}.</div>
   <div className="dw-metrics">{[['Đơn vị hoàn thành',summary.qty,'đơn vị'],['Doanh thu trước giảm',summary.gross,'VND'],['Doanh thu sau giảm đã biết',summary.net,'VND'],['Dòng chờ biết giảm giá',summary.missing,'dòng']].map(([label,value,unit])=><div key={label}><span>{label}</span><b>{money(value)} <small>{unit}</small></b></div>)}</div>
   <Tabs activeKey={tab} onChange={setTab} items={[
    {key:'charts',label:'Biểu đồ cột & phân tích',children:<><div className="toolbar"><h3><BarChartOutlined/> Sản lượng theo tuần và dịch vụ tổng theo tuần</h3></div>{comparisonRows&&<div className="subtle">So sánh toàn bộ các tuần trong {comparisonFileName}.</div>}{comparisonPending&&<div role="status">Đang kiểm tra số liệu các tuần…</div>}{checkedComparison?.error&&<Alert type="error" message={checkedComparison.error}/>}{checkedComparison?.value?.issues?.length>0&&<Alert type="warning" message={`${checkedComparison.value.issues.length} dòng cần đối soát, chưa tính vào so sánh tuần.`}/>}{activity.overlaps.length>0&&<Alert type="warning" message={`${activity.overlaps.length} tuần có nhiều bản tổng hợp; chọn đúng sheet tuần ở phía trên để so sánh, tránh cộng đôi.`}/>}{activity.missingWeek>0&&<Alert type="warning" message={`${activity.missingWeek} dòng chưa có căn cứ xác định tuần.`}/>}<div className="dw-chart-panel"><h3>Sản lượng theo tuần · số lượng dịch vụ</h3><WeeklyChart items={activity.totals} onPick={week=>pickComparison(week)}/></div><div className="dw-chart-panel"><h3>Dịch vụ tổng theo tuần</h3><Table rowKey="key" size="small" pagination={{defaultPageSize:15,showSizeChanger:true}} scroll={{x:850}} dataSource={activity.services} columns={[{title:'Tuần',dataIndex:'weekLabel',width:200},{title:'Mã dịch vụ',dataIndex:'code'},{title:'Dịch vụ',dataIndex:'name'},{title:'Tổng số lượng hoàn thành',dataIndex:'qty',render:money},{title:'Khoa Một chỉ định',dataIndex:'ordered',render:money},{title:'Khoa Một thực hiện',dataIndex:'performed',render:money}]} summary={()=>activity.services.length?<Table.Summary.Row><Table.Summary.Cell index={0} colSpan={3}><b>Tổng trong phạm vi đang xem</b></Table.Summary.Cell><Table.Summary.Cell index={3}><b>{money(activity.qty)}</b></Table.Summary.Cell><Table.Summary.Cell index={4}>{money(activity.services.reduce((sum,row)=>sum+row.ordered,0))}</Table.Summary.Cell><Table.Summary.Cell index={5}>{money(activity.services.reduce((sum,row)=>sum+row.performed,0))}</Table.Summary.Cell></Table.Summary.Row>:null}/></div><div className="dw-chart-panel"><h3>Theo nhóm dịch vụ · doanh thu nguồn trước giảm (VND)</h3><Bars items={serviceCharts.groups} metric={metric} onPick={name=>pick('group',name)}/></div></>},
    {key:'table',label:`Bảng dữ liệu (${tableRows.length})`,children:<><div className="toolbar"><Select mode="multiple" maxTagCount={2} aria-label="Các cột hiển thị" placeholder="Chọn các cột cần xem" style={{width:360,maxWidth:'100%',flex:'1 1 240px'}} value={columns} onChange={setColumns} options={allFields.map(value=>({value,label:FIELD_LABELS[value]||value}))}/><Button icon={<DownloadOutlined/>} disabled={!columns.length||!tableRows.length} onClick={download}>Xuất bảng đang xem</Button></div>{focus&&<Tag closable onClose={()=>setFocus(null)} color="cyan">Chi tiết từ biểu đồ: {focus.value}</Tag>}<Table rowKey="index" size="small" columns={tableCols} dataSource={tableRows} pagination={{defaultPageSize:15,showSizeChanger:true,showTotal:n=>`${n} dòng`}} scroll={{x:'max-content'}} rowClassName={e=>(validIdSet.has(e.row.order_id)||focus?.kind==='comparison-week'&&comparisonValidIds.has(e.row.order_id))?'':'dw-invalid'} locale={{emptyText:<Empty description="Không có dòng theo bộ lọc. Thử Toàn bộ ngày trong nguồn hoặc chọn nguồn khác."/>}}/></>},
    {key:'edits',label:`Lịch sử sửa (${(state.dataEdits||[]).length})`,children:<Table rowKey="id" dataSource={(state.dataEdits||[]).filter(e=>source==='all'||sourceKey({source_file:e.source_file,source_sheet:e.source_sheet})===source)} pagination={{pageSize:8}} scroll={{x:850}} columns={[{title:'Chỉ định / nguồn',width:220,render:(_,e)=><><b>{e.order_id}</b><div className="subtle">{e.source_file} · {e.source_sheet} · dòng {e.source_row}</div></>},{title:'Thời gian / người sửa',width:200,render:(_,e)=><>{new Date(e.time).toLocaleString('vi-VN')}<div>{e.actor}</div></>},{title:'Lý do',dataIndex:'reason',width:220},{title:'Trước → sau',render:(_,e)=>e.changes.map(c=><div key={c.field}><b>{FIELD_LABELS[c.field]||c.field}:</b> {String(c.before??'trống')} → {String(c.after??'trống')}</div>)}]} locale={{emptyText:'Chưa có chỉnh sửa trong nguồn này.'}}/>}
   ]}/>
  </section>
  <section className="panel" style={{marginTop:18}}><div className="panel-head"><div><h3><DatabaseOutlined/> Kho dữ liệu, bảng nguồn & biểu đồ phân tích</h3></div><Space wrap><Tag>{sources.length} bảng · {money(stageRows.length)} dòng</Tag><Button size="small" onClick={()=>onGo('import')}>Thêm nguồn</Button></Space></div><div className="dw-sources">{sources.length!==1&&<button type="button" className={source==='all'?'selected':''} onClick={()=>{setSource('all');setFocus(null)}}><DatabaseOutlined/><b>Nguồn đang xem</b><span>{money(stageRows.length)} dòng</span></button>}{sources.map(s=><button type="button" className={source===s.key||sources.length===1?'selected':''} key={s.key} onClick={()=>{setSource(s.key);setFocus(null)}}><DatabaseOutlined/><b>{s.file}</b><span>{s.sheet} · {money(s.count)} dòng</span></button>)}</div><ReferenceTables embedded tables={referenceTables}/></section>
  <Drawer width={850} open={!!selected} onClose={()=>!saving&&setSelected(null)} title="Chi tiết dòng · chỉnh sửa dữ liệu đã lưu" forceRender extra={<Button type="primary" loading={saving} disabled={!canEdit||!!state.report||!!previewError||!Object.keys(patch).length} onClick={save}>Lưu thay đổi</Button>}>
   {selected&&<><Descriptions bordered size="small" column={1} items={['patient_id','visit_id','source_file','source_sheet','source_row','source_file_hash'].map(k=>({key:k,label:FIELD_LABELS[k]||k,children:String(selected.row[k]??'Chưa có metadata')}))}/></>}
   <Form form={form} layout="vertical" disabled={!canEdit||!!state.report||saving}><Tabs items={groupsOfFields.map(([label,fields])=>({key:label,label,forceRender:true,children:<div className="dw-edit-fields">{fields.map(key=><Form.Item key={key} name={key} label={FIELD_LABELS[key]||key}>{fieldInput(key)}</Form.Item>)}</div>}))}/><Form.Item name="reason" label="Lý do chỉnh sửa (bắt buộc)" rules={[{required:true,min:8,whitespace:true,message:'Ghi lý do tối thiểu 8 ký tự.'}]}><Input.TextArea rows={2} maxLength={1000}/></Form.Item></Form>
   {preview&&<div className="mutedbox"><b>Thành tiền tính lại khi thay đổi số lượng/giá/giảm giá</b><div>Hoàn thành trước giảm: {preview.completed_gross_vnd==null?'Chưa có':money(preview.completed_gross_vnd)+' VND'} · Sau giảm/phân bổ: {preview.completed_net_vnd==null?'Chưa xác định':money(preview.completed_net_vnd)+' VND'}</div></div>}
   {(editError||previewError)&&<Alert style={{marginTop:14}} type="error" message={editError||previewError}/>}
  </Drawer>
 </div>;
}
