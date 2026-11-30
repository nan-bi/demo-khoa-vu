import AllRevenuePanel from './features/reports/AllRevenuePanel.jsx';
import StandardGiaoBanReport from './features/reports/StandardGiaoBanReport.jsx';
import {allRevenueSnapshot,departmentRevenue,DEPARTMENT_NAMES,departmentKey} from './features/reports/departmentRevenue.mjs';
import {resolveDept} from './features/intelligence/revenueAI.mjs';
import {identityReview} from './shared/patientIdentity.mjs';
import {commitImportState} from './features/reports/commitImport.mjs';
import {buildImportStages,sourceIdOfRow,stageIdForImportedPreview} from './features/reports/importStages.mjs';
import {extendCatalog} from './features/reports/serviceCatalog.mjs';
import SpeechDashboard from './features/speech/SpeechDashboard.jsx';
import {dashboardTheme} from './styles/theme.mjs';
import RevenueAI from './features/reports/RevenueAI.jsx';
import {breastAggregate} from './features/reports/breastRevenue.mjs';
import BackendGate from './features/backend/BackendGate.jsx';
import {isBackend,backendUser,backendRole,logout,loadWorkspace} from './features/backend/client.mjs';
import React,{useState,useMemo,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ConfigProvider,Button,Table,Tag,Select,Input,Space,Alert,Drawer,Modal,Form,message,Tooltip,Empty,Tabs} from 'antd';
import {DatabaseOutlined,AppstoreOutlined,CloudUploadOutlined,BarChartOutlined,FileTextOutlined,HistoryOutlined,SettingOutlined,ArrowRightOutlined,DownloadOutlined,ExperimentOutlined,CheckCircleOutlined,MenuOutlined,TeamOutlined,MedicineBoxOutlined,DollarOutlined,SearchOutlined,LockOutlined} from '@ant-design/icons';
import * as XLSX from 'xlsx';
import seed from './data/random-demo-v2.json';
import baseSeed from './data/seed.json';
import {emptyWorkspace,initialDateRange} from './features/reports/operationalState.mjs';
import {REPORT_KEY,readReport,initializeReport,saveReport} from './features/reports/reportStore.mjs';
import {createBackupPayload,parseBackupPayload,applyBackupToWorkspace} from './features/reports/workspaceBackup.mjs';
import ReportImportPanel from './features/reports/ReportImportPanel.jsx';
import viVN from 'antd/locale/vi_VN';
import {validate,aggregate,money} from './features/reports/core.mjs';
import './styles/global.css';
import DateControls from './components/DateControls.jsx';
import AccountMenu from './components/AccountMenu.jsx';
import ReferenceTables from './features/reports/ReferenceTables.jsx';
import DataWorkspace from './features/dataWorkspace/DataWorkspace.jsx';
import {saveDataEdit} from './features/dataWorkspace/dataModel.mjs';
import CalculationStatus from './features/reports/CalculationStatus.jsx';
import ServiceCalculation from './features/reports/ServiceCalculation.jsx';
import {saveCalculationConfig,serviceRevenueSnapshot,BILLING_TYPES} from './features/reports/serviceCalculation.mjs';
import ServiceRevenue from './features/reports/ServiceRevenue.jsx';
import ServiceBarChart from './features/reports/ServiceBarChart.jsx';
import PerformingQuickBar from './features/reports/PerformingQuickBar.jsx';
import {revenueChartRows,serviceGroupChartRows,serviceGroupLegend} from './features/reports/serviceChartData.mjs';
import {PendingRules,FinanceRoutes} from './features/reports/ReportScope.jsx';
import {meetingPresentation} from './features/reports/meetingExport.mjs';
import {templateWorkbook} from './features/reports/templateExport.mjs';

const mergedCatalogRows=[...seed.DANH_MUC_DV,...baseSeed.DANH_MUC_DV.filter(r=>!seed.DANH_MUC_DV.some(x=>x['Mã dịch vụ mô phỏng']===r['Mã dịch vụ mô phỏng']))];
const baseCatalog=mergedCatalogRows.map(r=>({code:r['Mã dịch vụ mô phỏng'],name:r['Tên đơn vị dịch vụ mô phỏng'],group:r['Nhóm'],dept:r['Khoa thực hiện mô phỏng'],price:r['Giá SIM-P2 (VND)']}));
const KEY=REPORT_KEY;
const blankReport=emptyWorkspace;
const initial=()=>{try{return {state:readReport()||blankReport(),error:null}}catch(e){return {state:blankReport(),error:e.message}}};
const pageDescriptions={
 overview:'Toàn bộ chỉ tiêu, biểu đồ cột doanh thu, dịch vụ thực hiện bởi Khoa Vú / khoa khác và kho dữ liệu tập trung tại một nơi.',
 detail:'Nhập dữ liệu, đối soát và theo dõi doanh thu cập nhật trong cùng một trang.',
 report:'Lập bản nháp, duyệt và xuất báo cáo theo kỳ đã chọn.',
 history:'Xem các thao tác đã ghi nhận trong kho làm việc.',
 rules:'Tra cứu danh mục dịch vụ và cấu hình quy tắc tính.',
 speech:'Ghi lời đọc, kiểm tra bản chép và lưu kết quả siêu âm.'
};
const pages=[['overview','Tổng quan',AppstoreOutlined],['detail','Chi tiết số liệu',BarChartOutlined],['report','Báo cáo giao ban',FileTextOutlined],['history','Lịch sử thao tác',HistoryOutlined],['rules','Quy tắc & danh mục',SettingOutlined],['speech','Đọc kết quả siêu âm',MedicineBoxOutlined]];
const statusNames={draft:'Bản nháp',submitted:'Chờ duyệt',approved:'Đã duyệt'};

function App(){
 const speechFrame=useRef(null);
 const [boot]=useState(initial),[reportReady,setReportReady]=useState(false),[reportError,setReportError]=useState(boot.error);
 const [state,setState]=useState(boot.state),[page,setPage]=useState('overview'),[role]=useState(backendRole),[search,setSearch]=useState(''),[group,setGroup]=useState('all'),[trace,setTrace]=useState(null),[editing,setEditing]=useState(null),[form]=Form.useForm(),[dateRange,setDateRange]=useState(()=>initialDateRange(boot.state.rows));
 const stages=useMemo(()=>buildImportStages(state.rows,state.excluded),[state.rows,state.excluded]);
 const [activeStageId,setActiveStageId]=useState(()=>buildImportStages(boot.state.rows,boot.state.excluded)[0]?.id||null);
 const activeStage=useMemo(()=>stages.find(s=>s.id===activeStageId)||stages[0]||null,[stages,activeStageId]);
 function selectStage(stageId,stageList=stages){
  setActiveStageId(stageId);
  const found=stageList.find(s=>s.id===stageId);
  if(found?.from&&found?.to)setDateRange([found.from,found.to]);
 }
 const catalog=useMemo(()=>extendCatalog(baseCatalog,state.serviceCalculation),[state.serviceCalculation]);
 const [mobileMenu,setMobileMenu]=useState(false);
 const [detailTab,setDetailTab]=useState('calculation'),[importOpen,setImportOpen]=useState(false);
 const [overviewChartMode,setOverviewChartMode]=useState('serviceGroup');
 const [overviewPerfFilter,setOverviewPerfFilter]=useState('ALL');
 const [calculationRefresh,setCalculationRefresh]=useState(0);
 const backupInput=useRef(null);

 function exportBackup(){try{const payload=createBackupPayload(state),url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`KHOAVU_BACKUP_${new Date().toISOString().slice(0,10)}.khoavu.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message.success(`Đã xuất bản sao lưu toàn bộ (${state.rows.length} dòng, ${state.imports.length} lần nhập).`);}catch(e){message.error(e.message);}}
 async function importBackup(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;try{const parsed=parseBackupPayload(await file.text());const saved=await write(s=>applyBackupToWorkspace(s,parsed.workspace),`Khôi phục kho dữ liệu từ bản sao lưu (${parsed.workspace.rows.length} dòng).`);if(saved){const nextStages=buildImportStages(parsed.workspace.rows,parsed.workspace.excluded);if(nextStages[0])selectStage(nextStages[0].id,nextStages);else if(parsed.workspace.rows.length)setDateRange(initialDateRange(parsed.workspace.rows));message.success(`Đã khôi phục ${parsed.workspace.rows.length} dòng và ${parsed.workspace.imports.length} lần nhập; sẵn sàng dùng ngay.`);}}catch(err){message.error(err.message);}}
 async function refreshCalculations(){const next=isBackend()?await loadWorkspace():readReport();if(!next)throw Error('Không đọc được kho dữ liệu.');setState(next);setCalculationRefresh(n=>n+1);}
 useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[page]);
 const showDate=['overview','detail','report'].includes(page);

 const [templateBusy,setTemplateBusy]=useState(false),[dataEditRequest,setDataEditRequest]=useState(null);
 const week=dateRange[0];
 const end=useMemo(()=>{let d=new Date(dateRange[1]+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)},[dateRange]);
 const activeSourceSet=useMemo(()=>{
  if(!stages.length)return null;
  const byWeek=new Map();
  for(const s of stages){
   const key=s.from||'unknown';
   if(!byWeek.has(key))byWeek.set(key,s);
  }
  return new Set([...byWeek.values()].flatMap(s=>s.sourceIds));
 },[stages]);
 const stageRows=useMemo(()=>state.rows.filter((r,i)=>!state.excluded.includes(i)&&(!activeSourceSet||activeSourceSet.has(sourceIdOfRow(r)))),[state.rows,state.excluded,activeSourceSet]);
 const result=useMemo(()=>validate(stageRows,catalog,{suspectedDuplicates:true}),[stageRows,catalog]);
 const identityWarnings=useMemo(()=>identityReview(stageRows),[stageRows]);
 const periodAgg=useMemo(()=>aggregate(result.valid,catalog,week,end),[result.valid,week,end,catalog]);
 const calculationRows=periodAgg.completed;
 const stats=useMemo(()=>breastAggregate(result.valid,catalog,week,end,state.serviceCalculation),[result.valid,week,end,state.serviceCalculation,catalog]);
 const deptOverview=useMemo(()=>{try{return departmentRevenue(calculationRows,state.serviceCalculation)}catch{return null}},[calculationRows,state.serviceCalculation]);

 useEffect(()=>{
  if(boot.error)return;
  initializeReport(boot.state).then(s=>{setState(s);if(!boot.state.rows.length&&s.rows.length){const nextStages=buildImportStages(s.rows,s.excluded);if(nextStages[0])selectStage(nextStages[0].id,nextStages);else setDateRange(initialDateRange(s.rows));}setReportReady(true);}).catch(e=>setReportError(e.message));
  const sync=e=>{if(e.key!==KEY&&e.key!==null)return;try{const raw=localStorage.getItem(KEY);if(raw===null)throw Error('Dữ liệu báo cáo đã bị xóa ở tab khác.');const s=readReport();if(s)setState(s);else initializeReport(boot.state).then(setState).catch(()=>{});}catch(error){setReportError(error.message);setReportReady(false);}};
  window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);
 },[]);

 const write=async(fn,action)=>{try{
  if(!reportReady||reportError)throw Error(reportError||'Chưa sẵn sàng lưu báo cáo.');
  const next=await saveReport(state.revision,s=>{const n=fn(s);if(action)n.logs.unshift({time:new Date().toLocaleString('vi-VN'),action,role});return n;});setState(next);return true;
 }catch(e){message.error(e.message);return false;}};

 const mayLeave=async()=>{if(page!=='speech')return true;const ok=await speechFrame.current?.canLeave();if(!ok)message.warning('Hãy dừng ghi âm, chờ lưu nháp hoặc lưu xác nhận kết quả trước khi chuyển trang.');return !!ok;};
 const go=async p=>{const target=p==='data'?'overview':['import','reconcile','classification'].includes(p)?'detail':p;const tab=['reconcile','classification'].includes(p)?'reconcile':'calculation';if(target!==page&&!await mayLeave())return;setMobileMenu(false);if(p==='import')setImportOpen(true);else if(target==='detail')setDetailTab(tab);if(target===page)return;setPage(target);setSearch('');setGroup('all')};
 const frozen=!!state.report; const duplicateCount=result.duplicates.length+(state.skippedDuplicates||0);
 const canEdit=role==='Nhập / đối soát'&&reportReady&&!reportError;
 const canReview=role==='Người duyệt'||(isBackend()&&backendUser()?.role==='admin');
 const navigation=<nav aria-label="Điều hướng Khoa Vú">{pages.map(([id,name,Icon])=><button type="button" key={id} className={'navbutton '+(page===id?'active':'')} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon aria-hidden="true"/><span>{name}</span>{id==='detail'&&result.issues.length>0&&<Tag color="gold">{result.issues.length}</Tag>}</button>)}</nav>;

 function downloadTemplate(){const w=XLSX.utils.book_new();const headers=Object.keys(seed.CANONICAL[0]).filter(k=>!['order_id','source_file','source_sheet','source_row'].includes(k));XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet([],{header:headers}),'CANONICAL');XLSX.writeFile(w,'BIEU_MAU_NHAP_KHOAVU.xlsx');}
 async function exportTemplate(final=false,archived=null){if(templateBusy)return;setTemplateBusy(true);try{const r=archived||state.report;if(final&&r?.status!=='approved')throw Error('Cần báo cáo đã duyệt trước khi xuất bản cuối.');const rows=final?r.stats.completed:filtered.flatMap(s=>s.rows);const result=await templateWorkbook({rows,catalog,detail:!final,serviceRevenue:final?r.serviceRevenue:serviceRevenueSnapshot(rows,state.serviceCalculation),allRevenue:final?r.allRevenue:undefined,meta:{from:final?r.week:week,toExclusive:final?r.end:end,id:final?r.id:null,status:final?'ĐÃ DUYỆT':'Chi tiết theo bộ lọc hiện tại',scope:final?(r.stats.scopeLabel||'Snapshot cũ · phạm vi giữ nguyên khi chốt'):'Khoa Vú chỉ định · bao gồm khoa khác thực hiện',filter:final?'Tất cả dịch vụ trong snapshot':`Nhóm: ${group}; tìm kiếm: ${search||'không'}`}});const url=URL.createObjectURL(new Blob([result.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=`${final?'DATA_KHOAVU':'CHI_TIET_KHOAVU'}_${final?r.week:week}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);if(final)await write(s=>s,`Xuất báo cáo theo mẫu DATA_KHOAVU ${r.id} v${r.version}`);}catch(e){message.error(e.message)}finally{setTemplateBusy(false)}}
 async function exportPpt(r){if(templateBusy)return;setTemplateBusy(true);try{const deck=await meetingPresentation(r);await deck.writeFile({fileName:`GIAO_BAN_KHOAVU_${r.week}_${r.id}.pptx`});await write(s=>s,`Xuất PowerPoint từ bản chốt ${r.id} v${r.version}`);}catch(e){message.error(e.message)}finally{setTemplateBusy(false)}}

 async function commitImport(preview){
  if(!canEdit||frozen||state.revision!==preview.baseRevision){message.error('Dữ liệu hoặc quyền đã thay đổi. Hãy kiểm tra file lại.');return false;}
  const saved=await write(s=>commitImportState(s,preview),'Nhập '+preview.files.length+' file từ máy: '+preview.rows.length+' dòng mới, '+preview.duplicateCount+' dòng trùng bỏ qua.');
  if(saved){if(preview.rows.length){const nextRows=[...state.rows,...preview.rows];const nextStages=buildImportStages(nextRows,state.excluded);const nextId=stageIdForImportedPreview(preview,nextRows);if(nextId)selectStage(nextId,nextStages);setCalculationRefresh(n=>n+1);}message.success(preview.rows.length?'Đã lưu và cập nhật số liệu tính toán ngay cho giai đoạn/file vừa nhập.':'Đã lưu bảng tham chiếu.');if(preview.rows.length){setImportOpen(false);window.scrollTo({top:0,behavior:'smooth'});}}return saved;
 }
 async function snapshot(){if(stats.classification.pending)return message.warning('Còn dòng chưa xác định khoa trong kỳ. Xác nhận tại mục Đối soát quy tắc khoa hoặc loại dòng kèm lý do trước khi chốt.');if(result.issues.length)return message.warning('Cần xử lý hết lỗi chặn trước khi chốt dữ liệu.');const saved=await write(s=>{if(s.report)throw Error('Đã có snapshot; không ghi đè bản đã chốt.');s.report={id:'SN-'+Date.now().toString(36).toUpperCase(),version:1,rulesVersion:'SIM-2',timezone:'Asia/Ho_Chi_Minh',sourceRevision:state.revision,excludedCount:state.excluded.length,week,end,createdAt:new Date().toLocaleString('vi-VN'),status:'draft',creator:role,stats:structuredClone(stats),allRevenue:allRevenueSnapshot(calculationRows,s.serviceCalculation),serviceRevenue:serviceRevenueSnapshot(stats.completed,s.serviceCalculation),narrative:'',ack:false};return s},'Chốt snapshot và tạo báo cáo nháp; số liệu được cố định.');if(saved)go('report');}
 function narrative(){const r=state.report;if(!r)return;const m=r.stats;write(s=>{s.report.narrative=`Trong kỳ ${r.week} đến trước ${r.end}, bộ dữ liệu ghi nhận ${m.qty} đơn vị dịch vụ hoàn thành, giá trị trước giảm ${money(m.gross)} VND. Giá trị sau giảm đã xác định là ${money(m.net)} VND${m.missing?`, còn ${m.missing} dòng chưa đủ dữ liệu giảm giá hoặc phân bổ gói`:''}. Có ${m.late} dòng hoàn thành đến sau mốc chốt. Số liệu tính từ các bản ghi đã đối soát, theo ngày hoàn thành tại Asia/Ho_Chi_Minh.`;return s},`Tạo nhận xét theo mẫu xác định cho ${r.id}; không gọi API AI.`);}

 const filtered=stats.table.filter(r=>(group==='all'||r.group===group)&&(!search||(r.name+' '+r.code).toLowerCase().includes(search.toLowerCase())));
 const overviewFilteredRows=useMemo(()=>{
  if(overviewPerfFilter==='ALL')return result.valid;
  if(overviewPerfFilter==='PERFORMING_VU')return result.valid.filter(r=>resolveDept(r.performing_dept)==='VU');
  if(overviewPerfFilter==='PERFORMING_OTHER')return result.valid.filter(r=>resolveDept(r.performing_dept)!=='VU');
  if(overviewPerfFilter==='VU_INTERNAL')return result.valid.filter(r=>resolveDept(r.ordering_dept)==='VU'&&resolveDept(r.performing_dept)==='VU');
  if(overviewPerfFilter==='VU_OUTBOUND')return result.valid.filter(r=>resolveDept(r.ordering_dept)==='VU'&&resolveDept(r.performing_dept)!=='VU');
  if(overviewPerfFilter==='VU_INBOUND')return result.valid.filter(r=>resolveDept(r.ordering_dept)!=='VU'&&resolveDept(r.performing_dept)==='VU');
  if(overviewPerfFilter==='EXTERNAL_UNRELATED')return result.valid.filter(r=>resolveDept(r.ordering_dept)!=='VU'&&resolveDept(r.performing_dept)!=='VU');
  return result.valid.filter(r=>(resolveDept(r.performing_dept)||r.performing_dept)===overviewPerfFilter);
 },[result.valid,overviewPerfFilter]);
 const overviewAgg=useMemo(()=>aggregate(overviewFilteredRows,catalog,week,end),[overviewFilteredRows,catalog,week,end]);
 const allPeriodServices=useMemo(()=>overviewAgg.table.filter(r=>(group==='all'||r.group===group)&&(!search||(r.name+' '+r.code).toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>b.gross-a.gross||b.qty-a.qty),[overviewAgg.table,group,search]);
 const serviceCols=[{title:'Mã dịch vụ',dataIndex:'code',width:125,render:x=><span className="mono">{x}</span>},{title:'Dịch vụ',dataIndex:'name',width:260,render:(x,r)=><><Button type="link" className="text-action" onClick={()=>setTrace(r)}>{x}</Button><div className="subtle" style={{fontSize:10}}>{r.group}{r.dept?` · ${r.dept}`:''}</div></>},{title:'Số lượng thực hiện',dataIndex:'qty',align:'right',width:120,render:money},{title:'Doanh thu trước giảm · VND',dataIndex:'gross',align:'right',width:170,render:money},{title:'Doanh thu sau giảm · VND',dataIndex:'net',align:'right',width:170,render:money},{title:'Trạng thái',width:125,render:(_,r)=>r.missing?<Tag color="gold">Thiếu {r.missing} dòng</Tag>:<span className="subtle">{r.qty?'Đầy đủ':'Không phát sinh'}</span>}];
 const rangeLabel=dateRange[0]===dateRange[1]?week.split('-').reverse().join('/'):`${week.split('-').reverse().join('/')} – ${dateRange[1].split('-').reverse().join('/')}`;
 const liveRevenue=useMemo(()=>{try{return serviceRevenueSnapshot(stats.completed,state.serviceCalculation)}catch(e){return {error:e.message}}},[stats.completed,state.serviceCalculation]);
 const allLiveRevenue=useMemo(()=>{try{return serviceRevenueSnapshot(overviewAgg.completed,state.serviceCalculation,'ALL')}catch(e){return {error:e.message}}},[overviewAgg.completed,state.serviceCalculation]);
 const report=state.report;

 const overviewPerfSummary=useMemo(()=>{
  const vuRows=calculationRows.filter(r=>resolveDept(r.performing_dept)==='VU');
  const otherRows=calculationRows.filter(r=>resolveDept(r.performing_dept)!=='VU');
  const sum=rs=>({
   qty:rs.reduce((s,r)=>s+Number(r.completed_qty||0),0),
   gross:rs.reduce((s,r)=>s+Number(r.completed_gross_vnd||0),0),
   net:rs.filter(r=>r.completed_net_vnd!=null).reduce((s,r)=>s+Number(r.completed_net_vnd||0),0),
   records:rs.length
  });
  return {all:sum(calculationRows),vu:sum(vuRows),other:sum(otherRows)};
 },[calculationRows]);

 const routeByKey=useMemo(()=>{
  const map=new Map((deptOverview?.byRoute||[]).map(r=>[r.key,r]));
  return k=>map.get(k)||{qty:0,knownRevenue:0,records:0};
 },[deptOverview]);

 return <ConfigProvider locale={viVN} theme={dashboardTheme}><a className="skip-link" href="#page-content">Đến nội dung chính</a><div className="shell"><aside className="sidebar"><div className="brand"><div className="brandmark">✚</div><div><strong>vinmec<span style={{color:'#b39960'}}>.</span></strong><small>Dashboard Khoa Vú</small></div></div><div className="navlabel">KHÔNG GIAN KHOA VÚ</div>{navigation}<div className="sidefoot"><ExperimentOutlined style={{color:'#74445b'}}/><strong>Dashboard nội bộ</strong>Theo dõi dữ liệu và báo cáo.<br/>{isBackend()?'Lưu tập trung trên máy chủ nội bộ.':'Lưu riêng trên trình duyệt này.'}<br/><Button type="link" className="text-action" onClick={()=>Modal.info({title:'Hướng dẫn sử dụng',content:<ol><li>Chọn ngày hoặc khoảng ngày trên lịch.</li><li>Xem toàn bộ biểu đồ cột doanh thu, phân bổ dịch vụ theo khoa và bảng kho dữ liệu ngay tại trang Tổng quan.</li><li>Chọn Nhập dữ liệu để nạp thêm file/thư mục Excel hoặc sao lưu/khôi phục file .khoavu.json.</li><li>Vào Chi tiết số liệu để bóc tách gói combo, cấu hình giá hoặc đối soát.</li><li>Vào Báo cáo giao ban để chốt snapshot, duyệt và xuất Excel/PowerPoint.</li></ol>})}>Hướng dẫn thao tác ↗</Button></div></aside><main className="main"><header className="topbar"><div className="topbar-location"><Button className="mobile-menu-button" aria-label="Mở menu điều hướng" icon={<MenuOutlined/>} onClick={()=>setMobileMenu(true)}/><div className="breadcrumb">Khoa Vú <span>/</span> <b>{pages.find(p=>p[0]===page)?.[1]}</b></div></div><div className="profile"><AccountMenu username={backendUser()?.username||'Khoa Vú'} canLogout={isBackend()} onLogout={async()=>{if(await mayLeave())await logout();}}/></div></header><div className="content" id="page-content" tabIndex={-1}>{reportError&&page!=='patients'&&<Alert type="error" message="Đã khóa ghi báo cáo để bảo toàn dữ liệu" description={reportError}/>}<div className="heading"><div><div className="eyebrow">{page==='speech'?'GHI KẾT QUẢ / KHOA VÚ':'BÁO CÁO VẬN HÀNH / KHOA VÚ'}</div><h1>{pages.find(p=>p[0]===page)?.[1]}</h1><div className="subtle">{pageDescriptions[page]}</div></div>{showDate&&<DateControls hint={page==='patients'?'Lọc lượt khám theo ngày tiếp nhận':undefined} range={page==='report'&&state.report?[state.report.week,new Date(new Date(state.report.end+'T00:00:00Z').getTime()-86400000).toISOString().slice(0,10)]:dateRange} onChange={setDateRange} disabled={page==='report'&&!!state.report}/>}</div>
 {['overview','report'].includes(page)&&<div className="workflow">{[['import','Nhập dữ liệu','Excel / CSV / Sao lưu'],['detail','Chi tiết & Bóc tách','Combo · Giá · Đối soát'],['rules','Quy tắc & Danh mục',`${catalog.length} dịch vụ`],['report','Báo cáo giao ban',report?statusNames[report.status]:'Chốt & Xuất file']].map(([p,l,s],i)=><button type="button" className="step" key={i} onClick={()=>go(p)}><span className="stepnum">{i+1}</span><span>{l}<small>{s}</small></span></button>)}</div>}
 <div className={'page-body page-'+page}>
 {page==='detail'&&<><section className="panel detail-live-summary" aria-label="Số liệu cập nhật theo kỳ" aria-live="polite"><div className="panel-head"><div><h2>Số liệu & doanh thu trong kỳ</h2><div className="subtle">{rangeLabel} · Tự cập nhật sau khi lưu nhập liệu, đối soát hoặc thay đổi giá/gói.</div></div><Button type="primary" size="small" icon={<CloudUploadOutlined/>} onClick={()=>go('import')}>Nhập dữ liệu</Button></div><div className="dw-metrics"><div><span>Dịch vụ hoàn thành hợp lệ</span><b>{money(stats.qty)}</b></div><div><span>Doanh thu Khoa Vú · VND</span><b>{liveRevenue.error?'Chưa tính được':money(liveRevenue.knownRevenue)}</b></div><div><span>Dòng lỗi cần đối soát · toàn nguồn</span><b>{money(result.issues.length)}</b></div><div><span>Dòng chờ xác nhận khoa · trong kỳ</span><b>{money(stats.classification.pending)}</b></div></div></section><details className="panel disclosure-panel"><summary>Kiểm tra nguồn & cập nhật số liệu</summary><CalculationStatus state={state} checked={result} stats={stats} page={page} onGo={go} onUseRange={setDateRange} onRefresh={refreshCalculations}/></details></>}
 {page==='detail'&&<Tabs className="detail-tabs" activeKey={detailTab} onChange={setDetailTab} items={[
  {key:'calculation',label:'Tính toán & doanh thu',children:<><ServiceCalculation refreshVersion={calculationRefresh} completed={calculationRows} allRows={result.valid} catalog={catalog} config={state.serviceCalculation} history={state.calculationHistory} onEditRow={row=>{setDataEditRequest({id:row.order_id,time:Date.now()});setPage('overview')}} canEdit={canEdit&&!state.report} onSave={(config,reason)=>write(s=>saveCalculationConfig(s,config,role,reason),'Đổi quy tắc bóc tách dịch vụ: '+reason)}/><FinanceRoutes config={state.serviceCalculation} rows={stats.completed} onTrace={setTrace}/></>},
  {key:'reconcile',label:<span>Đối soát dữ liệu {result.issues.length>0&&<Tag color="gold">{result.issues.length}</Tag>}</span>,children:<div className="detail-reconciliation"><details className="panel disclosure-panel" open={stats.classification.pending>0||identityWarnings.length>0||undefined}><summary>Định danh, ghi chú & phân loại AI{stats.classification.pending>0&&<Tag color="gold">{stats.classification.pending} dòng chờ trong kỳ</Tag>}</summary><RevenueAI sourceRows={state.rows.filter((_,i)=>!state.excluded.includes(i))} catalog={catalog} blockedCount={result.issues.length} rows={result.valid} config={state.serviceCalculation} canEdit={canEdit&&!frozen} onSave={(config,reason)=>write(s=>saveCalculationConfig(s,config,role,reason),'Xác nhận nhãn AI doanh thu: '+reason)}/></details><div className="panel" style={{marginTop:20}}><div className="panel-head"><h2>Ngoại lệ cần xác nhận ({result.issues.length})</h2><Tag>{duplicateCount} dòng trùng đã bỏ</Tag></div><Table rowKey="key" scroll={{x:850}} columns={[{title:'Dòng / nguồn',render:(_,r)=><><span className="mono">Dòng {r.row.source_row}</span><div className="subtle">{r.row.source_file} · dòng {r.row.source_row}</div></>},{title:'Nội dung',render:(_,r)=>r.reasons.map(x=><div key={x}><Tag color="red">{x}</Tag></div>)},{title:'Thao tác',width:230,render:(_,r)=><Space><Button size="small" disabled={!canEdit||frozen} onClick={()=>{setEditing(r);form.resetFields()}}>Xem & xử lý</Button></Space>}]} dataSource={result.issues} locale={{emptyText:<Empty description="Không có lỗi chặn."/>}} pagination={{pageSize:8}}/></div><section className="panel" style={{marginTop:20}}><div className="panel-head"><h2>Dữ liệu thiếu giảm giá trong kỳ ({stats.missing})</h2></div><Table rowKey="order_id" dataSource={stats.completed.filter(r=>r.completed_net_vnd==null)} locale={{emptyText:<Empty description="Không có dòng thiếu giá trị sau giảm trong kỳ."/>}} columns={[{title:'Nguồn',render:(_,r)=>`${r.source_file} · dòng ${r.source_row}`},{title:'Dịch vụ',dataIndex:'service_name'},{title:'Trạng thái',render:()=> <Tag color="gold">Chưa biết giảm giá / phân bổ</Tag>},{title:'Xử lý',render:()=> 'Giữ trống phần sau giảm; ghi nhận trong báo cáo'}]} pagination={{pageSize:6}} scroll={{x:750}}/><div className="toolbar" style={{marginTop:24,marginBottom:0}}><div className="subtle">Chốt sẽ cố định số liệu cho đúng phiên bản báo cáo.</div><Button type="primary" disabled={!canEdit||result.issues.length>0||stats.classification.pending>0||frozen} onClick={snapshot} icon={<LockOutlined/>}>Chốt dữ liệu & tạo bản nháp</Button></div></section></div>},
  {key:'source',label:'Bảng dịch vụ & nguồn',children:<section className="panel"><div className="toolbar"><Space wrap><Input aria-label="Tìm dịch vụ" prefix={<SearchOutlined/>} placeholder="Tìm tên hoặc mã dịch vụ" value={search} onChange={e=>setSearch(e.target.value)} style={{width:260}}/><Select aria-label="Nhóm dịch vụ" style={{width:215}} value={group} onChange={setGroup} options={[{value:'all',label:'Tất cả nhóm dịch vụ'},...Array.from(new Set(catalog.map(r=>r.group))).map(value=>({value,label:value}))]}/></Space><Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportTemplate(false)}>Xuất chi tiết theo mẫu Excel</Button></div><Table rowKey="code" columns={serviceCols} dataSource={filtered} pagination={{pageSize:10,showSizeChanger:true,showTotal:n=>`${n} dịch vụ`}} scroll={{x:1000}} summary={()=> <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={2}><b>Tổng theo bộ lọc</b></Table.Summary.Cell><Table.Summary.Cell index={2} align="right"><b>{money(filtered.reduce((s,r)=>s+r.qty,0))}</b></Table.Summary.Cell><Table.Summary.Cell index={3} align="right"><b>{money(filtered.reduce((s,r)=>s+r.gross,0))}</b></Table.Summary.Cell><Table.Summary.Cell index={4} align="right"><b>{money(filtered.reduce((s,r)=>s+r.net,0))}</b></Table.Summary.Cell><Table.Summary.Cell index={5}>VND</Table.Summary.Cell></Table.Summary.Row>}/></section>}
 ]}/>}

 {page==='speech'&&<SpeechDashboard ref={speechFrame}/>}

 {page==='overview'&&<>
  <div className="metrics">
   {[
    [MedicineBoxOutlined,'Tổng dịch vụ đã làm (Toàn nguồn)',money(periodAgg.qty),'đơn vị',`Khoa Vú chỉ định: ${money(stats.qty)} đơn vị · ${money(periodAgg.visits)} lượt khám`],
    [DollarOutlined,'Tổng doanh thu trước giảm',money(periodAgg.gross),'VND',`Khoa Vú chỉ định: ${money(stats.gross)} VND`],
    [CheckCircleOutlined,'Tổng doanh thu sau giảm',money(periodAgg.net),'VND',`Khoa Vú chỉ định: ${money(stats.net)} VND`],
    [TeamOutlined,'Dữ liệu trong kỳ đang xem',money(periodAgg.completed.length),'dòng',`${rangeLabel} · Tổng kho: ${state.imports.length} nguồn`]
   ].map(([Icon,label,value,unit,note],i)=><button type="button" className="metric" key={label} onClick={()=>{if(i<3)setTrace({name:label,rows:periodAgg.completed});else go('import');}}><div className="metric-top">{label}<Icon className="metric-icon"/></div><div className="metric-value">{value}<span>{unit}</span></div><div className="metric-note">{note}</div></button>)}
  </div>

  <section className="panel" style={{marginTop:16}}>
   <div className="panel-head">
    <div>
     <h2>Phân bổ doanh thu & dịch vụ: Khoa Vú và các Khoa khác ({rangeLabel})</h2>
     <div className="subtle">Chọn Tất cả, Khoa Vú hoặc Khoa khác ở ô lọc (trỏ chuột vào từng mục để xem ngay doanh thu & danh sách dịch vụ).</div>
    </div>
    <Space wrap>
     <PerformingQuickBar rows={calculationRows} value={overviewPerfFilter} onChange={setOverviewPerfFilter} allValue="ALL"/>
     <Button icon={<CloudUploadOutlined/>} type="primary" onClick={()=>go('import')}>Nhập file Excel / CSV</Button>
     <Button icon={<DownloadOutlined/>} onClick={exportBackup}>Sao lưu (.khoavu.json)</Button>
     <Button icon={<CloudUploadOutlined/>} disabled={!canEdit||frozen} onClick={()=>backupInput.current?.click()}>Khôi phục sao lưu</Button>
    </Space>
   </div>
   <div className="dw-metrics">
    <div style={{cursor:'pointer',border:overviewPerfFilter==='ALL'?'2px solid #74445b':undefined}} onClick={()=>setOverviewPerfFilter('ALL')}>
     <span>Tất cả các khoa thực hiện</span>
     <b>{money(overviewPerfSummary.all.gross)} <small>VND</small></b>
     <div className="subtle">{money(overviewPerfSummary.all.qty)} dịch vụ ({money(overviewPerfSummary.all.records)} dòng) · Sau giảm: {money(overviewPerfSummary.all.net)} VND</div>
    </div>
    <div style={{cursor:'pointer',border:overviewPerfFilter==='PERFORMING_VU'?'2px solid #74445b':undefined}} onClick={()=>setOverviewPerfFilter('PERFORMING_VU')}>
     <span>Khoa Vú trực tiếp thực hiện</span>
     <b>{money(overviewPerfSummary.vu.gross)} <small>VND</small></b>
     <div className="subtle">{money(overviewPerfSummary.vu.qty)} dịch vụ ({money(overviewPerfSummary.vu.records)} dòng) · Sau giảm: {money(overviewPerfSummary.vu.net)} VND</div>
    </div>
    <div style={{cursor:'pointer',border:overviewPerfFilter==='PERFORMING_OTHER'?'2px solid #74445b':undefined}} onClick={()=>setOverviewPerfFilter('PERFORMING_OTHER')}>
     <span>Các khoa khác thực hiện</span>
     <b>{money(overviewPerfSummary.other.gross)} <small>VND</small></b>
     <div className="subtle">{money(overviewPerfSummary.other.qty)} dịch vụ ({money(overviewPerfSummary.other.records)} dòng) · Sau giảm: {money(overviewPerfSummary.other.net)} VND</div>
    </div>
   </div>
  </section>

  {!allLiveRevenue.error&&allLiveRevenue.lines?.length>0&&<section className="panel" style={{marginTop:16}}>
   <div style={{display:'flex',justifyContent:'flex-end',marginBottom:8}}>
    <Select
     aria-label="Chế độ phân màu biểu đồ tổng quan"
     value={overviewChartMode}
     onChange={setOverviewChartMode}
     style={{width:280}}
     options={[
      {value:'serviceGroup',label:'Phân màu theo: Nhóm dịch vụ & chỉ định'},
      {value:'billingType',label:'Phân màu theo: Hình thức lẻ / Gói combo'}
     ]}
    />
   </div>
   <ServiceBarChart
    title="Biểu đồ cột doanh thu theo tất cả dịch vụ & chỉ định đã thực hiện"
    description={`Hiển thị toàn bộ các nhóm chỉ định chuyên khoa, cận lâm sàng, phẫu thuật, xét nghiệm và dịch vụ trong kỳ ${rangeLabel} · bấm vào cột để xem các dòng dữ liệu gốc`}
    unit="VND"
    rows={overviewChartMode==='serviceGroup'?serviceGroupChartRows(allLiveRevenue.lines,catalog):revenueChartRows(allLiveRevenue.lines)}
    legend={overviewChartMode==='serviceGroup'?serviceGroupLegend(serviceGroupChartRows(allLiveRevenue.lines,catalog)):Object.entries(BILLING_TYPES).filter(([key])=>key!=='UNKNOWN').map(([key,label])=>({key,label}))}
    onSelect={row=>{const found=overviewAgg.table.find(r=>r.code===row.key);if(found)setTrace(found);}}
   />
  </section>}

  <div style={{marginTop:16}}>
   <AllRevenuePanel rows={calculationRows} catalog={catalog} config={state.serviceCalculation} externalFilter={overviewPerfFilter} onExternalFilterChange={setOverviewPerfFilter}/>
  </div>

  <section className="panel" style={{marginTop:16}}>
   <div className="panel-head">
    <div>
     <h2>Bảng doanh thu & số lượng tất cả dịch vụ trong kỳ ({allPeriodServices.filter(r=>r.qty>0).length}/{catalog.length} dịch vụ có phát sinh)</h2>
     <div className="subtle">Bấm vào tên dịch vụ bất kỳ để xem chi tiết từng lượt bệnh nhân, bác sĩ và file nguồn.</div>
    </div>
    <Space wrap>
     <Input aria-label="Tìm dịch vụ tổng quan" prefix={<SearchOutlined/>} placeholder="Tìm tên hoặc mã dịch vụ…" value={search} onChange={e=>setSearch(e.target.value)} style={{width:240}}/>
     <Select aria-label="Nhóm dịch vụ tổng quan" style={{width:210}} value={group} onChange={setGroup} options={[{value:'all',label:'Tất cả nhóm dịch vụ'},...Array.from(new Set(catalog.map(r=>r.group))).map(value=>({value,label:value}))]}/>
     <Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportTemplate(false)}>Xuất Excel</Button>
    </Space>
   </div>
   <Table
    rowKey="code"
    size="small"
    columns={serviceCols}
    dataSource={allPeriodServices}
    pagination={{pageSize:12,showSizeChanger:true,showTotal:n=>`${n} dịch vụ`}}
    scroll={{x:950}}
    summary={()=><Table.Summary.Row>
     <Table.Summary.Cell index={0} colSpan={2}><b>Tổng cộng theo bộ lọc</b></Table.Summary.Cell>
     <Table.Summary.Cell index={2} align="right"><b>{money(allPeriodServices.reduce((s,r)=>s+r.qty,0))}</b></Table.Summary.Cell>
     <Table.Summary.Cell index={3} align="right"><b>{money(allPeriodServices.reduce((s,r)=>s+r.gross,0))}</b></Table.Summary.Cell>
     <Table.Summary.Cell index={4} align="right"><b>{money(allPeriodServices.reduce((s,r)=>s+r.net,0))}</b></Table.Summary.Cell>
     <Table.Summary.Cell index={5}>VND</Table.Summary.Cell>
    </Table.Summary.Row>}
   />
  </section>

  <ReferenceTables tables={state.imports.flatMap(f=>f.referenceTables||[])}/>
  <DataWorkspace
   editRequest={dataEditRequest}
   state={state}
   catalog={catalog}
   canEdit={canEdit}
   dateRange={dateRange}
   activeSourceIds={activeSourceSet?[...activeSourceSet]:null}
   onGo={go}
   onSave={payload=>write(s=>saveDataEdit(s,{...payload,actor:role},catalog),'Sửa dữ liệu '+state.rows[payload.index]?.order_id+': '+payload.reason)}
  />
 </>}

 {page==='report'&&<StandardGiaoBanReport rows={calculationRows} periodAgg={periodAgg} stats={stats} overviewPerfSummary={overviewPerfSummary} rangeLabel={rangeLabel}/>}
 {page==='report'&&<AllRevenuePanel rows={calculationRows} catalog={catalog} config={state.serviceCalculation} frozenValue={report?.allRevenue}/>}
 {page==='report'&&report?.serviceRevenue&&<section className="panel"><h2>Doanh thu dịch vụ tại thời điểm chốt</h2><ServiceRevenue showChart catalog={catalog} value={report.serviceRevenue}/></section>}
 {page==='report'&&(!report?<section className="panel empty-state"><FileTextOutlined style={{fontSize:40,color:'#bc8099'}}/><h2 style={{margin:'20px 0 10px'}}>Tạo báo cáo giao ban</h2><p className="subtle">Chốt dữ liệu hợp lệ cho kỳ {rangeLabel}.</p><Button type="primary" disabled={!canEdit||result.issues.length>0||stats.classification.pending>0} onClick={snapshot}>Chốt dữ liệu & tạo bản nháp</Button></section>:<><div className="toolbar report-actions"><Space wrap><Tag color={report.status==='approved'?'green':'gold'}>{statusNames[report.status]}</Tag><span className="subtle">{report.id} · Phiên bản {report.version}</span></Space><Space wrap>{report.status==='draft'&&<><Button disabled={!canEdit} onClick={narrative}>Tạo nhận xét theo mẫu</Button><Button type="primary" disabled={!canEdit||!report.narrative} onClick={()=>{write(s=>{s.report.status='submitted';return s},`Gửi duyệt ${report.id} v${report.version}`)}}>Gửi duyệt</Button><Button disabled={!canEdit} onClick={()=>Modal.confirm({title:'Bỏ bản nháp để thay đổi dữ liệu?',okText:'Bỏ bản nháp',cancelText:'Giữ lại',onOk:()=>write(s=>{s.report=null;return s},'Bỏ bản nháp; mở lại dữ liệu để đối soát.')})}>Bỏ bản nháp</Button></>}{report.status==='submitted'&&canReview&&<><Button onClick={()=>write(s=>{s.report.status='draft';s.report.version++;return s},'Trả lại bản nháp để điều chỉnh nhận xét.')}>Trả lại chỉnh sửa</Button><Button type="primary" onClick={()=>Modal.confirm({title:'Duyệt báo cáo nội bộ',content:`Duyệt báo cáo ${report.id}, phiên bản ${report.version}.`,okText:'Xác nhận duyệt',cancelText:'Đóng',onOk:()=>write(s=>{s.report.status='approved';s.report.approvedAt=new Date().toLocaleString('vi-VN');return s},`Người duyệt xác nhận ${report.id} v${report.version}.`)})}>Duyệt báo cáo</Button></>}{report.status==='approved'&&<><Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportTemplate(true)}>Xuất Excel theo mẫu DATA_KHOAVU</Button><Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportPpt(report)}>Xuất PowerPoint giao ban</Button><Button onClick={()=>window.print()}>In / Lưu PDF</Button><Button disabled={!canEdit} onClick={()=>Modal.confirm({title:'Mở kỳ làm việc mới?',content:'Lưu bản đã duyệt vào lịch sử và mở lại nguồn để nhập thêm.',okText:'Mở kỳ mới',cancelText:'Ở lại',onOk:()=>write(s=>{if(s.report?.status!=='approved')throw Error('Báo cáo không còn ở trạng thái đã duyệt.');s.archivedReports??=[];s.archivedReports.push(s.report);s.report=null;return s},'Lưu báo cáo đã duyệt vào lịch sử và mở kỳ làm việc mới.')})}>Mở kỳ làm việc mới</Button></>}</Space></div><article className="reportpaper"><div className="eyebrow">KHOA VÚ / BÁO CÁO NỘI BỘ</div><h2>Báo cáo giao ban</h2><div className="subtle">Kỳ {report.week} → trước {report.end} · Chốt lúc {report.createdAt}</div><div className="metrics">{[['Sản lượng hoàn thành',report.stats.qty,'đơn vị'],['Trước giảm',money(report.stats.gross),'VND'],['Sau giảm đã biết',money(report.stats.net),'VND'],['Dòng thiếu sau giảm',report.stats.missing,'dòng']].map(([n,v,u])=><div key={n}><div className="subtle">{n}</div><h2 style={{fontSize:21}}>{v} <small style={{fontSize:10}}>{u}</small></h2></div>)}</div><h3 style={{margin:'24px 0 10px'}}>Nhận xét kỳ báo cáo</h3><Tag bordered={false} color="cyan">Nhận xét theo mẫu · người lập kiểm tra và bổ sung</Tag>{report.status==='draft'&&canEdit?<Input.TextArea aria-label="Nhận xét báo cáo" className="narrative" key={`${report.id}-${report.version}-${report.narrative}`} defaultValue={report.narrative} placeholder="Bấm Tạo nhận xét theo mẫu, sau đó kiểm tra và chỉnh sửa." onBlur={e=>{const value=e.target.value;if(value!==report.narrative)write(s=>{if(s.report.status!=='draft')throw Error('Bản báo cáo không còn là nháp.');s.report.narrative=value;return s})}}/>:<p style={{lineHeight:2,fontSize:12,whiteSpace:'pre-wrap'}}>{report.narrative||'Chưa có nhận xét.'}</p>}<h3 style={{margin:'24px 0 12px'}}>Bảng dịch vụ có phát sinh</h3><Table rowKey="code" columns={serviceCols.filter(c=>c.title!=='Trạng thái').map(c=>c.dataIndex==='name'?{...c,render:x=>x}:c)} dataSource={report.stats.table.filter(r=>r.qty)} pagination={false} size="small" scroll={{x:800}}/><div className="mutedbox">Nguồn: kho dữ liệu và các file đã nhập. Snapshot cố định tại thời điểm tạo.{report.approvedAt&&<div>Đã duyệt lúc {report.approvedAt}.</div>}</div></article></>)}
 {page==='history'&&<section className="panel">{(state.archivedReports||[]).map(r=><div className="mutedbox" key={r.id}><b>Báo cáo đã lưu: {r.id}</b><div>{r.week} → trước {r.end} · {r.stats.qty} đơn vị · {money(r.stats.gross)} VND trước giảm</div><Button style={{marginTop:8}} loading={templateBusy} onClick={()=>exportTemplate(true,r)}>Xuất Excel báo cáo đã lưu</Button><Button style={{marginLeft:8}} loading={templateBusy} onClick={()=>exportPpt(r)}>Xuất PowerPoint đã lưu</Button></div>)}<div className="panel-head"><h2>Nhật ký thao tác</h2><Tag>{isBackend()?'Lưu trên máy chủ nội bộ':'Lưu trên trình duyệt'}</Tag></div>{!state.logs.length&&<Empty description="Chưa có thao tác được ghi nhận."/>}{state.logs.map((l,i)=><div key={i} className="audit"><HistoryOutlined style={{color:'#74445b',marginTop:4}}/><div>{l.action}<small>{l.time}{l.role?' · '+l.role:''}</small></div></div>)}</section>}
 {page==='rules'&&<><PendingRules/><section className="panel"><div className="panel-head"><h2>Quy tắc tính chỉ tiêu</h2><Button onClick={()=>go('detail')}>Mở cấu hình giá & gói</Button></div>{[['Sản lượng hoàn thành','Tổng completed_qty, chỉ HOANTHANH; lọc completed_at và in_snapshot = 1.'],['Lượt có chỉ định / bệnh nhân','Đếm mã lượt và PID khác nhau trong kỳ. Liên kết hồ sơ phải khớp tên có dấu, tuổi và ngày sinh.'],['Giá trị trước giảm','Đối chiếu completed_qty × unit_price_vnd; tiền VND nguyên, làm tròn nửa lên.'],['Sau giảm đã biết','Chỉ cộng completed_net_vnd có giá trị.'],['Chống trùng','File trùng SHA-256 không được nạp lại. Chỉ loại bản sao giống hệt có cùng khóa dòng.'],['Gói khám','Chỉ cộng phần được phân bổ cho dịch vụ con.']].map(([n,d])=><div className="rule" key={n}><b>{n}</b>{d}</div>)}</section><section className="panel" style={{marginTop:20}}><h2 style={{marginBottom:18}}>Danh mục dịch vụ tham chiếu ({catalog.length} dịch vụ)</h2><Table rowKey="code" dataSource={catalog} columns={[{title:'Mã dịch vụ',dataIndex:'code'},{title:'Dịch vụ',dataIndex:'name'},{title:'Nhóm',dataIndex:'group'},{title:'Khoa thực hiện',dataIndex:'dept'},{title:'Giá tham chiếu · VND',dataIndex:'price',render:money}]} pagination={{pageSize:12}} scroll={{x:750}}/></section></>}
 </div><footer className="footer"><span>Khoa Vú · Dashboard báo cáo giao ban</span><span>Dashboard nội bộ · Lưu dữ liệu trên máy · {showDate?rangeLabel:'Khoa Vú'}</span></footer></div></main></div>
 <Drawer title="Nhập dữ liệu & Sao lưu" width="min(920px, 96vw)" open={importOpen} onClose={()=>setImportOpen(false)} forceRender className="detail-import-drawer"><><input ref={backupInput} type="file" accept=".json,.khoavu.json" style={{display:'none'}} onChange={importBackup}/><div className="mutedbox" style={{marginBottom:12}}><Space wrap><span>Đang lưu <b>{money(state.rows.length)}</b> dòng từ <b>{state.imports.length}</b> lần nhập.</span><Button size="small" icon={<DownloadOutlined/>} onClick={exportBackup}>Sao lưu (.khoavu.json)</Button><Button size="small" icon={<CloudUploadOutlined/>} disabled={!canEdit||frozen} onClick={()=>backupInput.current?.click()}>Khôi phục bản sao lưu</Button></Space></div><ReportImportPanel state={state} catalog={catalog} canEdit={canEdit} frozen={frozen} onCommit={commitImport} onTemplate={downloadTemplate}/><details className="panel disclosure-panel"><summary>Lịch sử tiếp nhận ({state.imports.length} lần nạp)</summary><Table rowKey={(_,i)=>i} columns={[{title:'Nguồn / tên file',dataIndex:'name'},{title:'Số dòng',render:(_,r)=>`${money(r.count)} dịch vụ · ${money((r.referenceTables||[]).reduce((n,t)=>n+t.rows.length,0))} tham chiếu`},{title:'Thời điểm',dataIndex:'date'},{title:'Trạng thái',render:(_,r)=>r.status==='CHUA_NHAP'?<Tooltip title={r.reason}><Tag color="gold">Chưa nhập</Tag></Tooltip>:<Tag color="cyan">Đã đọc & kiểm tra</Tag>}]} dataSource={state.imports} pagination={{pageSize:5}} scroll={{x:650}}/></details><details className="panel disclosure-panel"><summary>Bảng tham chiếu đã lưu</summary><ReferenceTables tables={state.imports.flatMap(f=>f.referenceTables||[])}/></details></></Drawer>
 <Drawer title="Điều hướng Khoa Vú" placement="left" width={300} open={mobileMenu} onClose={()=>setMobileMenu(false)} className="mobile-navigation">{navigation}</Drawer>
 <Drawer title={trace?.name||'Truy nguồn số liệu'} width={860} open={!!trace} onClose={()=>setTrace(null)}><Table rowKey="order_id" dataSource={trace?.rows||[]} scroll={{x:1000}} pagination={{pageSize:10}} columns={[{title:'DÒNG / LƯỢT',width:170,render:(_,r)=><><span className="mono">Dòng {r.source_row}</span><div className="subtle">{r.visit_id}</div></>},{title:'Nguồn',width:190,render:(_,r)=><>{r.source_file}<div className="subtle">Dòng {r.source_row}</div></>},{title:'KHOA CĐ / TH',width:140,render:(_,r)=>`${r.ordering_dept} → ${r.performing_dept}`},{title:'HOÀN THÀNH',dataIndex:'completed_at',width:130,render:x=>x?.slice(0,10)||'—'},{title:'SL',dataIndex:'completed_qty',width:60},{title:'TRƯỚC GIẢM',dataIndex:'completed_gross_vnd',width:120,render:money},{title:'SAU GIẢM',dataIndex:'completed_net_vnd',width:130,render:x=>x==null?<Tag color="gold">Chưa biết</Tag>:money(x)}]}/></Drawer>
 <Modal title="Xử lý ngoại lệ" open={!!editing} onCancel={()=>setEditing(null)} okText="Loại dòng khỏi tổng hợp" okButtonProps={{danger:true}} onOk={async()=>{const v=await form.validateFields();const target=editing.row;const index=state.rows.indexOf(target);if(!canEdit||frozen||index<0)return message.error('Không còn quyền sửa hoặc dòng nguồn đã thay đổi.');const saved=await write(s=>{s.excluded.push(index);return s},`Loại ${target.order_id}, nguồn ${target.source_file} dòng ${target.source_row}. Lý do: ${v.reason}`);if(saved){setEditing(null);message.success('Đã loại dòng lỗi; giữ lại trong lịch sử nguồn.')}}}><Alert type="error" message={editing?.reasons.join('; ')} style={{marginBottom:18}}/><div className="subtle">{editing?.row.order_id} · {editing?.row.service_code}</div><Form form={form} layout="vertical" style={{marginTop:16}}><Form.Item name="reason" label="Lý do loại dòng" rules={[{required:true,message:'Cần ghi lý do xử lý.'},{min:8,message:'Ghi lý do tối thiểu 8 ký tự.'}]}><Input.TextArea rows={3} placeholder="Ghi rõ căn cứ loại dòng khỏi báo cáo."/></Form.Item></Form></Modal>
 </ConfigProvider>;
}
createRoot(document.getElementById('root')).render(<ConfigProvider locale={viVN} theme={dashboardTheme}><BackendGate><App/></BackendGate></ConfigProvider>);
