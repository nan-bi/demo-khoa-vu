import AllRevenuePanel from './features/reports/components/AllRevenuePanel.jsx';
import StandardGiaoBanReport from './features/reports/components/StandardGiaoBanReport.jsx';
import {commitImportState,removeUploadedFile} from './features/reports/ingestion/commitImport.mjs';
import {buildImportStages,sourceIdOfRow,stageIdForImportedPreview} from './features/reports/ingestion/importStages.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';
import SpeechDashboard from './features/speech/SpeechDashboard.jsx';
import {dashboardTheme} from './styles/theme.mjs';
import RevenueAI from './features/reports/components/RevenueAI.jsx';
import BackendGate from './features/backend/BackendGate.jsx';
import {isBackend,backendUser,backendRole,logout,loadWorkspace} from './features/backend/client.mjs';
import {pythonTask} from './features/backend/pythonClient.mjs';
import React,{useState,useMemo,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ConfigProvider,Button,Table,Tag,Select,Input,Space,Alert,Drawer,Modal,Form,message,Tooltip,Empty,Tabs,Spin} from 'antd';
import {DatabaseOutlined,AppstoreOutlined,CloudUploadOutlined,BarChartOutlined,FileTextOutlined,HistoryOutlined,SettingOutlined,ArrowRightOutlined,DownloadOutlined,ExperimentOutlined,CheckCircleOutlined,MenuOutlined,TeamOutlined,MedicineBoxOutlined,DollarOutlined,SearchOutlined,LockOutlined,DeleteOutlined} from '@ant-design/icons';
import baseCatalogData from '../shared/data/baseCatalog.json';
import CALCULATION_MEMORY_SPEC from '../shared/data/serviceCalculationMemory.json';
import {emptyWorkspace,initialDateRange} from '../shared/domain/operationalState.mjs';
import {money} from '../shared/domain/departmentConstants.mjs';
import {BILLING_TYPES} from '../shared/domain/calculationPayload.mjs';
import {REPORT_KEY,readReport,initializeReport,saveReport} from './features/reports/storage/reportStore.mjs';
import {createBackupPayload,parseBackupPayload,applyBackupToWorkspace} from './features/reports/storage/workspaceBackup.mjs';
import ReportImportPanel from './features/reports/components/ReportImportPanel.jsx';
import viVN from 'antd/locale/vi_VN';
import './styles/global.css';
import DateControls from './components/DateControls.jsx';
import AccountMenu from './components/AccountMenu.jsx';
import ReferenceTables from './features/reports/components/ReferenceTables.jsx';
import DataWorkspace from './features/dataWorkspace/DataWorkspace.jsx';
import {saveDataEdit} from './features/dataWorkspace/dataModel.mjs';
import CalculationStatus from './features/reports/components/CalculationStatus.jsx';
import ServiceCalculation from './features/reports/components/ServiceCalculation.jsx';
import ServiceRevenue from './features/reports/components/ServiceRevenue.jsx';
import ServiceBarChart from './features/reports/components/ServiceBarChart.jsx';
import PerformingQuickBar from './features/reports/components/PerformingQuickBar.jsx';
import {revenueChartRows,serviceGroupChartRows,serviceGroupLegend} from './features/reports/domain/serviceChartData.mjs';
import {PendingRules,FinanceRoutes} from './features/reports/components/ReportScope.jsx';
import {meetingPresentation} from './features/reports/export/meetingExport.mjs';
import {templateWorkbook,downloadSheetsWorkbook} from './features/reports/export/templateExport.mjs';
import {partitionWorkspaceStreams,STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY,STREAM_META,streamOfRow,streamOfImportFile} from './features/reports/domain/dualStream.mjs';
import DeptGrowthDashboard from './features/reports/components/DeptGrowthDashboard.jsx';

const baseCatalog=baseCatalogData.DANH_MUC_DV.map(r=>({code:r['Mã dịch vụ mô phỏng'],name:r['Tên đơn vị dịch vụ mô phỏng'],group:r['Nhóm'],dept:r['Khoa thực hiện mô phỏng'],price:r['Giá SIM-P2 (VND)']}));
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
const EMPTY_OVERVIEW={
 result:{valid:[],issues:[],duplicates:[]},
 identityWarnings:[],
 periodAgg:{table:[],completed:[],ordered:[],qty:0,gross:0,net:0,missing:0,patients:0,visits:0,late:0},
 stats:{table:[],completed:[],ordered:[],qty:0,gross:0,net:0,missing:0,patients:0,visits:0,late:0,revenueScope:'ORDERING_VU',scopeLabel:'Khoa Vú chỉ định · bao gồm khoa khác thực hiện',classification:{included:0,excluded:0,pending:0}},
 deptOverview:null,
 liveRevenue:{knownRevenue:0,missingRecords:0,lines:[],totals:[]},
 overviewAgg:{table:[],completed:[],ordered:[],qty:0,gross:0,net:0,missing:0,patients:0,visits:0,late:0},
 allLiveRevenue:{knownRevenue:0,missingRecords:0,lines:[],totals:[]},
 overviewPerfSummary:{all:{qty:0,gross:0,net:0,records:0},vu:{qty:0,gross:0,net:0,records:0},other:{qty:0,gross:0,net:0,records:0}},
 perfSummaries:null,
 financeRoutes:[],
 calculationStatus:null,
 scopedValidOrderIds:[]
};

function App(){
 const speechFrame=useRef(null);
 const [boot]=useState(initial),[reportReady,setReportReady]=useState(false),[reportError,setReportError]=useState(boot.error);
 const [state,setState]=useState(boot.state),[page,setPage]=useState('overview'),[role]=useState(backendRole),[search,setSearch]=useState(''),[group,setGroup]=useState('all'),[trace,setTrace]=useState(null),[editing,setEditing]=useState(null),[form]=Form.useForm(),[dateRange,setDateRange]=useState(()=>initialDateRange(boot.state.rows?.length?boot.state.rows:(boot.state.deptSummary?.rows||[])));
 const [activeServiceFileKey,setActiveServiceFileKey]=useState(null);
 const [activeDeptFileKey,setActiveDeptFileKey]=useState(null);
 const streams=useMemo(()=>partitionWorkspaceStreams(state,{activeServiceFileKey,activeDeptFileKey}),[state,activeServiceFileKey,activeDeptFileKey]);
 const [activeStream,setActiveStream]=useState(()=>boot.state.rows.length?STREAM_SERVICE_DETAIL:(boot.state.deptSummary?.rows?.length?STREAM_DEPT_SUMMARY:STREAM_SERVICE_DETAIL));
 const stages=useMemo(()=>activeStream===STREAM_DEPT_SUMMARY?streams.deptStages:streams.serviceStages,[activeStream,streams]);
 const [activeStageId,setActiveStageId]=useState(()=>buildImportStages(boot.state.rows,boot.state.excluded)[0]?.id||null);
 const activeStage=useMemo(()=>stages.find(s=>s.id===activeStageId)||stages[0]||null,[stages,activeStageId]);
 function selectStage(stageId,stageList=stages){
  setActiveStageId(stageId);
  const found=stageList.find(s=>s.id===stageId);
  if(found?.from&&found?.to)setDateRange([found.from,found.to]);
 }
 function switchStream(nextStream){
  setActiveStream(nextStream);
  if(nextStream===STREAM_DEPT_SUMMARY){
   if(streams.deptKpiRecords.length){const last=streams.deptKpiRecords.at(-1);setDateRange([last.from,last.to]);}
   else if(streams.deptStages[0]?.from&&streams.deptStages[0]?.to)setDateRange([streams.deptStages[0].from,streams.deptStages[0].to]);
  }else if(streams.serviceStages[0]?.from&&streams.serviceStages[0]?.to){
   selectStage(streams.serviceStages[0].id,streams.serviceStages);
  }
 }
 function selectPartitionFile(stream,fileKey){
  if(stream===STREAM_DEPT_SUMMARY){
   setActiveDeptFileKey(fileKey);
   const nextP=partitionWorkspaceStreams(state,{activeServiceFileKey,activeDeptFileKey:fileKey});
   if(nextP.deptKpiRecords.length){const last=nextP.deptKpiRecords.at(-1);setDateRange([last.from,last.to]);}
   else if(nextP.deptStages[0])selectStage(nextP.deptStages[0].id,nextP.deptStages);
  }else{
   setActiveServiceFileKey(fileKey);
   const nextP=partitionWorkspaceStreams(state,{activeServiceFileKey:fileKey,activeDeptFileKey});
   if(nextP.serviceStages[0])selectStage(nextP.serviceStages[0].id,nextP.serviceStages);
   else if(nextP.chosenServiceFile?.from&&nextP.chosenServiceFile?.to)setDateRange([nextP.chosenServiceFile.from,nextP.chosenServiceFile.to]);
  }
 }
 const catalog=useMemo(()=>extendCatalog(baseCatalog,state.serviceCalculation),[state.serviceCalculation]);
 const [mobileMenu,setMobileMenu]=useState(false);
 const [detailTab,setDetailTab]=useState('calculation'),[importOpen,setImportOpen]=useState(false);
 const [overviewChartMode,setOverviewChartMode]=useState('serviceGroup');
 const [overviewPerfFilter,setOverviewPerfFilter]=useState('ALL');
 const [calculationRefresh,setCalculationRefresh]=useState(0);
 const [memorizedServices,setMemorizedServices]=useState([]);
 const backupInput=useRef(null);

 function exportBackup(){try{const payload=createBackupPayload(state),url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`KHOAVU_BACKUP_${new Date().toISOString().slice(0,10)}.khoavu.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);const p2Rows=state.deptSummary?.rows?.length||0;message.success(`Đã xuất bản sao lưu toàn bộ (Phần 1: ${state.rows.length} dòng · Phần 2: ${p2Rows} dòng).`);}catch(e){message.error(e.message);}}
 async function importBackup(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;try{const parsed=parseBackupPayload(await file.text());const saved=await write(s=>applyBackupToWorkspace(s,parsed.workspace),`Khôi phục kho dữ liệu từ bản sao lưu (Phần 1: ${parsed.workspace.rows.length} dòng · Phần 2: ${parsed.workspace.deptSummary?.rows?.length||0} dòng).`);if(saved){setActiveServiceFileKey(null);setActiveDeptFileKey(null);const p=partitionWorkspaceStreams(parsed.workspace);if(p.serviceStages[0]){setActiveStream(STREAM_SERVICE_DETAIL);selectStage(p.serviceStages[0].id,p.serviceStages);}else if(p.deptKpiRecords.length){setActiveStream(STREAM_DEPT_SUMMARY);const last=p.deptKpiRecords.at(-1);setDateRange([last.from,last.to]);}message.success(`Đã khôi phục kho dữ liệu 2 phân vùng riêng biệt; sẵn sàng dùng ngay.`);}}catch(err){message.error(err.message);}}
 async function refreshCalculations(){const next=isBackend()?await loadWorkspace():readReport();if(!next)throw Error('Không đọc được kho dữ liệu.');setState(next);setCalculationRefresh(n=>n+1);}
 useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[page]);
 const showDate=['overview','detail','report'].includes(page);

 const [templateBusy,setTemplateBusy]=useState(false),[dataEditRequest,setDataEditRequest]=useState(null);
 const week=dateRange[0];
 const end=useMemo(()=>{let d=new Date(dateRange[1]+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)},[dateRange]);
 const stageRows=useMemo(()=>activeStream===STREAM_DEPT_SUMMARY?streams.deptSummaryRows:streams.serviceRows,[activeStream,streams]);
 const activeSourceSet=useMemo(()=>stageRows.length?new Set(stageRows.map(sourceIdOfRow)):null,[stageRows]);

 const overviewKey=useMemo(()=>JSON.stringify({
  rows:stageRows,
  config:state.serviceCalculation||{},
  from:week,
  toExclusive:end,
  perfFilter:overviewPerfFilter,
  stateSummary:{rows:stageRows,excluded:state.excluded,imports:state.imports,serviceCalculation:state.serviceCalculation||{}},
  refresh:calculationRefresh
 }),[stageRows,state.serviceCalculation,state.excluded,state.imports,week,end,overviewPerfFilter,calculationRefresh]);

 const [overviewState,setOverviewState]=useState(null);
 const [overviewError,setOverviewError]=useState('');
 useEffect(()=>{
  if(!reportReady)return;
  let active=true;setOverviewError('');
  pythonTask('overview',JSON.parse(overviewKey))
   .then(value=>{if(active)setOverviewState({key:overviewKey,value});})
   .catch(err=>{if(active)setOverviewError(err.message);});
  return ()=>{active=false;};
 },[overviewKey,reportReady]);

 useEffect(()=>{
  if(!reportReady||page!=='rules')return;
  let active=true;
  pythonTask('price-memory',{state:{rows:state.rows,serviceCalculation:state.serviceCalculation}})
   .then(list=>{if(active)setMemorizedServices(list);})
   .catch(()=>{});
  return ()=>{active=false;};
 },[reportReady,page,state.rows,state.serviceCalculation,calculationRefresh]);

 const overview=(overviewState?.key===overviewKey?overviewState.value:overviewState?.value)||EMPTY_OVERVIEW;
 const overviewPending=reportReady&&overviewState?.key!==overviewKey&&!overviewError;
 const result=overview.result;
 const identityWarnings=overview.identityWarnings;
 const periodAgg=overview.periodAgg;
 const calculationRows=periodAgg.completed;
 const stats=overview.stats;
 const deptOverview=overview.deptOverview;
 const liveRevenue=overview.liveRevenue;
 const overviewAgg=overview.overviewAgg;
 const allLiveRevenue=overview.allLiveRevenue;
 const overviewPerfSummary=overview.overviewPerfSummary;

 useEffect(()=>{
  if(boot.error)return;
  initializeReport(boot.state).then(s=>{setState(s);const bootEmpty=!boot.state.rows.length&&!(boot.state.deptSummary?.rows?.length);if(bootEmpty&&(s.rows.length||(s.deptSummary?.rows?.length||0)>0)){const targetStream=s.rows.length?STREAM_SERVICE_DETAIL:STREAM_DEPT_SUMMARY;setActiveStream(targetStream);const p=partitionWorkspaceStreams(s);if(targetStream===STREAM_DEPT_SUMMARY&&p.deptKpiRecords.length){const last=p.deptKpiRecords.at(-1);setDateRange([last.from,last.to]);}else{const nextStages=targetStream===STREAM_DEPT_SUMMARY?p.deptStages:p.serviceStages;if(nextStages[0])selectStage(nextStages[0].id,nextStages);else if(s.rows.length)setDateRange(initialDateRange(s.rows));}}setReportReady(true);}).catch(e=>setReportError(e.message));
  const sync=e=>{if(e.key!==KEY&&e.key!==null)return;try{const raw=localStorage.getItem(KEY);if(raw===null)throw Error('Dữ liệu báo cáo đã bị xóa ở tab khác.');const s=readReport();if(s)setState(s);else initializeReport(boot.state).then(setState).catch(()=>{});}catch(error){setReportError(error.message);setReportReady(false);}};
  window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);
 },[]);

 const write=async(fn,action)=>{try{
  if(!reportReady||reportError)throw Error(reportError||'Chưa sẵn sàng lưu báo cáo.');
  const next=await saveReport(state.revision,async s=>{const n=await fn(s);if(action)n.logs.unshift({time:new Date().toLocaleString('vi-VN'),action,role});return n;});setState(next);return true;
 }catch(e){message.error(e.message);return false;}};

 async function saveCalculationConfigViaPython(nextConfig,reason,actionLabel){
  try{
   if(role!=='Nhập / đối soát'||state.report)throw Error('Chỉ được sửa quy tắc khi có quyền nhập và nguồn chưa chốt.');
   if(typeof reason!=='string'||reason.trim().length<8)throw Error('Ghi lý do ít nhất 8 ký tự.');
   await pythonTask('config',{config:nextConfig});
   return write(s=>{
    s.calculationHistory??=[];
    s.calculationHistory.unshift({time:new Date().toISOString(),actor:role,reason:reason.trim(),before:s.serviceCalculation||null,after:structuredClone(nextConfig)});
    s.serviceCalculation=structuredClone(nextConfig);
    return s;
   },actionLabel);
  }catch(e){message.error(e.message);return false;}
 }

 const mayLeave=async()=>{if(page!=='speech')return true;const ok=await speechFrame.current?.canLeave();if(!ok)message.warning('Hãy dừng ghi âm, chờ lưu nháp hoặc lưu xác nhận kết quả trước khi chuyển trang.');return !!ok;};
 const go=async p=>{const target=p==='data'?'overview':['import','reconcile','classification'].includes(p)?'detail':p;const tab=['reconcile','classification'].includes(p)?'reconcile':'calculation';if(target!==page&&!await mayLeave())return;setMobileMenu(false);if(p==='import')setImportOpen(true);else if(target==='detail')setDetailTab(tab);if(target===page)return;setPage(target);setSearch('');setGroup('all')};
 const frozen=!!state.report; const duplicateCount=result.duplicates.length+(state.skippedDuplicates||0);
 const canEdit=role==='Nhập / đối soát'&&reportReady&&!reportError;
 const canReview=role==='Người duyệt'||(isBackend()&&backendUser()?.role==='admin');
 const navigation=<nav aria-label="Điều hướng Khoa Vú">{pages.map(([id,name,Icon])=><button type="button" key={id} className={'navbutton '+(page===id?'active':'')} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon aria-hidden="true"/><span>{name}</span>{id==='detail'&&result.issues.length>0&&<Tag color="gold">{result.issues.length}</Tag>}</button>)}</nav>;

 async function downloadTemplate(){try{await downloadSheetsWorkbook({fileName:'BIEU_MAU_NHAP_KHOAVU.xlsx',sheets:[{name:'CANONICAL',rows:[baseCatalogData.canonicalHeaders]}]});}catch(e){message.error(e.message);}}
 async function exportTemplate(final=false,archived=null){if(templateBusy)return;setTemplateBusy(true);try{const r=archived||state.report;if(final&&r?.status!=='approved')throw Error('Cần báo cáo đã duyệt trước khi xuất bản cuối.');const rows=final?r.stats.completed:filtered.flatMap(s=>s.rows);const serviceRevenue=final?r.serviceRevenue:await pythonTask('snapshot',{rows,config:state.serviceCalculation||{},department:'ORDERING_VU'});const result=await templateWorkbook({rows,catalog,detail:!final,serviceRevenue,allRevenue:final?r.allRevenue:undefined,meta:{from:final?r.week:week,toExclusive:final?r.end:end,id:final?r.id:null,status:final?'ĐÃ DUYỆT':'Chi tiết theo bộ lọc hiện tại',scope:final?(r.stats.scopeLabel||'Snapshot cũ · phạm vi giữ nguyên khi chốt'):'Khoa Vú chỉ định · bao gồm khoa khác thực hiện',filter:final?'Tất cả dịch vụ trong snapshot':`Nhóm: ${group}; tìm kiếm: ${search||'không'}`}});const url=URL.createObjectURL(new Blob([result.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=`${final?'DATA_KHOAVU':'CHI_TIET_KHOAVU'}_${final?r.week:week}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);if(final)await write(s=>s,`Xuất báo cáo theo mẫu DATA_KHOAVU ${r.id} v${r.version}`);}catch(e){message.error(e.message)}finally{setTemplateBusy(false)}}
 async function exportPpt(r){if(templateBusy)return;setTemplateBusy(true);try{const deck=await meetingPresentation(r);await deck.writeFile({fileName:`GIAO_BAN_KHOAVU_${r.week}_${r.id}.pptx`});await write(s=>s,`Xuất PowerPoint từ bản chốt ${r.id} v${r.version}`);}catch(e){message.error(e.message)}finally{setTemplateBusy(false)}}

 async function commitImport(preview,options={}){
  if(!canEdit||frozen||state.revision!==preview.baseRevision){message.error('Dữ liệu hoặc quyền đã thay đổi. Hãy kiểm tra file lại.');return false;}
  const actionNote=(options?.replaceOldFiles?'Thay thế file cũ & nhập ':'Nhập ')+preview.files.length+' file từ máy: '+preview.rows.length+' dòng mới, '+preview.duplicateCount+' dòng trùng bỏ qua.';
  let committedNext=null;
  const saved=await write(s=>{const nextS=commitImportState(s,preview,undefined,options);committedNext=nextS;return nextS;},actionNote);
  if(saved){
   const s1File=(preview.files||[]).find(f=>streamOfImportFile(f)===STREAM_SERVICE_DETAIL);
   const s2File=(preview.files||[]).find(f=>streamOfImportFile(f)===STREAM_DEPT_SUMMARY);
   const importedStream=s2File&&!s1File?STREAM_DEPT_SUMMARY:(preview.rows.length?streamOfRow(preview.rows.at(-1)):activeStream);
   const nextS1Key=s1File?.hash||s1File?.file||activeServiceFileKey;
   const nextS2Key=s2File?.hash||s2File?.file||activeDeptFileKey;
   if(s1File)setActiveServiceFileKey(nextS1Key);
   if(s2File)setActiveDeptFileKey(nextS2Key);
   setActiveStream(importedStream);
   if(committedNext){
    const p=partitionWorkspaceStreams(committedNext,{activeServiceFileKey:nextS1Key,activeDeptFileKey:nextS2Key});
    if(importedStream===STREAM_DEPT_SUMMARY){
     if(p.deptKpiRecords.length){const lastRec=p.deptKpiRecords.at(-1);setDateRange([lastRec.from,lastRec.to]);}
     else if(p.deptStages[0])selectStage(p.deptStages[0].id,p.deptStages);
    }else{
     const nextId=stageIdForImportedPreview(preview,p.serviceRows)||p.serviceStages[0]?.id;
     if(nextId)selectStage(nextId,p.serviceStages);
    }
   }
   setCalculationRefresh(n=>n+1);
   message.success(preview.rows.length?`Đã lưu riêng vào ${importedStream===STREAM_DEPT_SUMMARY?'Phần 2 (Quản trị datakhoa)':'Phần 1 (Chi tiết Dịch vụ)'} — không cộng dồn với file khác!`:'Đã lưu bảng tham chiếu.');
   if(preview.rows.length||preview.files.length){setImportOpen(false);window.scrollTo({top:0,behavior:'smooth'});}
  }
  return saved;
 }
 function deleteUploadedFile(partition,fileGroup){
  if(!canEdit||frozen){
   message.warning(frozen?'Báo cáo đang ở trạng thái chốt khóa. Hãy bỏ bản nháp hoặc mở kỳ mới trước khi xoá file cũ.':'Tài khoản cần quyền Nhập / đối soát để xoá file.');
   return;
  }
  Modal.confirm({
   title:`Xoá file cũ đã đẩy: "${fileGroup.fileName}"?`,
   content:`Toàn bộ dữ liệu của file "${fileGroup.fileName}" trong ${partition===STREAM_DEPT_SUMMARY?'Phần 2 (Kho Quản trị datakhoa)':'Phần 1 (Kho Chi tiết Dịch vụ)'} sẽ được xoá sạch. Phân vùng còn lại và các file khác hoàn toàn giữ nguyên.`,
   okText:'Xoá file này',
   okButtonProps:{danger:true},
   cancelText:'Giữ lại',
   onOk:async()=>{
    let nextSnap=null;
    const saved=await write(s=>{
     const nextS=removeUploadedFile(s,{partition,hash:fileGroup.hash,fileName:fileGroup.fileName});
     nextSnap=nextS;
     return nextS;
    },`Xoá file cũ "${fileGroup.fileName}" khỏi ${partition===STREAM_DEPT_SUMMARY?'Phần 2 (datakhoa)':'Phần 1 (Chi tiết DV)'}.`);
    if(saved){
     const nextS1Key=partition===STREAM_SERVICE_DETAIL&&activeServiceFileKey===fileGroup.key?null:activeServiceFileKey;
     const nextS2Key=partition===STREAM_DEPT_SUMMARY&&activeDeptFileKey===fileGroup.key?null:activeDeptFileKey;
     setActiveServiceFileKey(nextS1Key);
     setActiveDeptFileKey(nextS2Key);
     if(nextSnap){
      const p=partitionWorkspaceStreams(nextSnap,{activeServiceFileKey:nextS1Key,activeDeptFileKey:nextS2Key});
      if(partition===STREAM_SERVICE_DETAIL&&p.serviceFileGroups.length===0&&p.deptFileGroups.length>0){
       setActiveStream(STREAM_DEPT_SUMMARY);
       if(p.deptKpiRecords.length){const last=p.deptKpiRecords.at(-1);setDateRange([last.from,last.to]);}
      }else if(partition===STREAM_DEPT_SUMMARY&&p.deptFileGroups.length===0&&p.serviceFileGroups.length>0){
       setActiveStream(STREAM_SERVICE_DETAIL);
       if(p.serviceStages[0])selectStage(p.serviceStages[0].id,p.serviceStages);
      }else if(partition===STREAM_SERVICE_DETAIL&&p.serviceStages[0]){
       selectStage(p.serviceStages[0].id,p.serviceStages);
      }else if(partition===STREAM_DEPT_SUMMARY&&p.deptKpiRecords.length){
       const last=p.deptKpiRecords.at(-1);setDateRange([last.from,last.to]);
      }
     }
     setCalculationRefresh(n=>n+1);
     message.success(`Đã xoá file "${fileGroup.fileName}". Bạn có thể đẩy file mới bất kỳ lúc nào.`);
    }
   }
  });
 }
 async function snapshot(){
  if(stats.classification.pending)return message.warning('Còn dòng chưa xác định khoa trong kỳ. Xác nhận tại mục Đối soát quy tắc khoa hoặc loại dòng kèm lý do trước khi chốt.');
  if(result.issues.length)return message.warning('Cần xử lý hết lỗi chặn trước khi chốt dữ liệu.');
  const saved=await write(s=>{
   if(s.report)throw Error('Đã có snapshot; không ghi đè bản đã chốt.');
   s.report={id:'SN-'+Date.now().toString(36).toUpperCase(),version:1,rulesVersion:'SIM-2',timezone:'Asia/Ho_Chi_Minh',sourceRevision:state.revision,excludedCount:state.excluded.length,week,end,createdAt:new Date().toLocaleString('vi-VN'),status:'draft',creator:role,stats:structuredClone(stats),allRevenue:deptOverview?structuredClone({...deptOverview,sourceRows:calculationRows,configuration:s.serviceCalculation||{}}):undefined,serviceRevenue:structuredClone(liveRevenue),narrative:'',ack:false};
   return s;
  },'Chốt snapshot và tạo báo cáo nháp; số liệu được cố định.');
  if(saved)go('report');
 }
 function narrative(){const r=state.report;if(!r)return;const m=r.stats;write(s=>{s.report.narrative=`Trong kỳ ${r.week} đến trước ${r.end}, bộ dữ liệu ghi nhận ${m.qty} đơn vị dịch vụ hoàn thành, giá trị trước giảm ${money(m.gross)} VND. Giá trị sau giảm đã xác định là ${money(m.net)} VND${m.missing?`, còn ${m.missing} dòng chưa đủ dữ liệu giảm giá hoặc phân bổ gói`:''}. Có ${m.late} dòng hoàn thành đến sau mốc chốt. Số liệu tính từ các bản ghi đã đối soát, theo ngày hoàn thành tại Asia/Ho_Chi_Minh.`;return s},`Tạo nhận xét theo mẫu xác định cho ${r.id}; không gọi API AI.`);}

 const filtered=stats.table.filter(r=>(group==='all'||r.group===group)&&(!search||(r.name+' '+r.code).toLowerCase().includes(search.toLowerCase())));
 const allPeriodServices=useMemo(()=>overviewAgg.table.filter(r=>(group==='all'||r.group===group)&&(!search||(r.name+' '+r.code).toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>b.gross-a.gross||b.qty-a.qty),[overviewAgg.table,group,search]);
 const serviceCols=[{title:'Mã dịch vụ',dataIndex:'code',width:125,render:x=><span className="mono">{x}</span>},{title:'Dịch vụ',dataIndex:'name',width:260,render:(x,r)=><><Button type="link" className="text-action" onClick={()=>setTrace(r)}>{x}</Button><div className="subtle" style={{fontSize:10}}>{r.group}{r.dept?` · ${r.dept}`:''}</div></>},{title:'Số lượng thực hiện',dataIndex:'qty',align:'right',width:120,render:money},{title:'Doanh thu trước giảm · VND',dataIndex:'gross',align:'right',width:170,render:money},{title:'Doanh thu sau giảm · VND',dataIndex:'net',align:'right',width:170,render:money},{title:'Trạng thái',width:125,render:(_,r)=>r.missing?<Tag color="gold">Thiếu {r.missing} dòng</Tag>:<span className="subtle">{r.qty?'Đầy đủ':'Không phát sinh'}</span>}];
 const rangeLabel=dateRange[0]===dateRange[1]?week.split('-').reverse().join('/'):`${week.split('-').reverse().join('/')} – ${dateRange[1].split('-').reverse().join('/')}`;
 const report=state.report;

 return <ConfigProvider locale={viVN} theme={dashboardTheme}><a className="skip-link" href="#page-content">Đến nội dung chính</a><div className="shell"><aside className="sidebar"><div className="brand"><div className="brandmark">✚</div><div><strong>vinmec<span style={{color:'#b39960'}}>.</span></strong><small>Dashboard Khoa Vú</small></div></div><div className="navlabel">KHÔNG GIAN KHOA VÚ</div>{navigation}<div className="sidefoot"><ExperimentOutlined style={{color:'#74445b'}}/><strong>Dashboard nội bộ</strong>Theo dõi dữ liệu và báo cáo.<br/>Lưu tập trung trên máy chủ nội bộ (Python local).<br/><Button type="link" className="text-action" onClick={()=>Modal.info({title:'Hướng dẫn sử dụng',content:<ol><li>Chọn ngày hoặc khoảng ngày trên lịch.</li><li>Xem toàn bộ biểu đồ cột doanh thu, phân bổ dịch vụ theo khoa và bảng kho dữ liệu ngay tại trang Tổng quan.</li><li>Chọn Nhập dữ liệu để nạp thêm file/thư mục Excel hoặc sao lưu/khôi phục file .khoavu.json.</li><li>Vào Chi tiết số liệu để bóc tách gói combo, cấu hình giá hoặc đối soát.</li><li>Vào Báo cáo giao ban để chốt snapshot, duyệt và xuất Excel/PowerPoint.</li></ol>})}>Hướng dẫn thao tác ↗</Button></div></aside><main className="main"><header className="topbar"><div className="topbar-location"><Button className="mobile-menu-button" aria-label="Mở menu điều hướng" icon={<MenuOutlined/>} onClick={()=>setMobileMenu(true)}/><div className="breadcrumb">Khoa Vú <span>/</span> <b>{pages.find(p=>p[0]===page)?.[1]}</b></div></div><div className="profile"><AccountMenu username={backendUser()?.username||'Khoa Vú'} canLogout={isBackend()} onLogout={async()=>{if(await mayLeave())await logout();}}/></div></header><div className="content" id="page-content" tabIndex={-1}>{reportError&&<Alert type="error" message="Đã khóa ghi báo cáo để bảo toàn dữ liệu" description={reportError}/>}{overviewError&&<Alert type="error" message="Chưa tính được số liệu Python" description={overviewError} action={<Button size="small" onClick={()=>setCalculationRefresh(n=>n+1)}>Thử lại</Button>} style={{marginBottom:16}}/>}<div className="heading"><div><div className="eyebrow">{page==='speech'?'GHI KẾT QUẢ / KHOA VÚ':'BÁO CÁO VẬN HÀNH / KHOA VÚ'}</div><h1>{pages.find(p=>p[0]===page)?.[1]}</h1><div className="subtle">{pageDescriptions[page]}</div></div>{showDate&&<DateControls range={page==='report'&&state.report?[state.report.week,new Date(new Date(state.report.end+'T00:00:00Z').getTime()-86400000).toISOString().slice(0,10)]:dateRange} onChange={setDateRange} disabled={page==='report'&&!!state.report}/>}</div>
 {['overview','detail','report'].includes(page)&&(()=>{
  const activeFileGroups=activeStream===STREAM_DEPT_SUMMARY?streams.deptFileGroups:streams.serviceFileGroups;
  const activeFileGroup=activeStream===STREAM_DEPT_SUMMARY?streams.chosenDeptFile:streams.chosenServiceFile;
  return <section className="panel" style={{marginBottom:16,padding:'14px 16px',background:'#fbf9fb',border:'1px solid #e6d8e0'}} aria-label="Phân vùng lưu trữ 2 phần độc lập">
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10}}>
    <div>
     <b style={{color:'#74445b'}}>2 Kho Lưu Trữ Độc Lập · Tách Biệt Tuyệt Đối (Không Xung Đột · Không Cộng Dồn Tích Tiểu Thành Đại):</b>
     <div className="subtle" style={{fontSize:12,marginTop:2}}>{STREAM_META[activeStream].formulaSummary}</div>
    </div>
    <Space wrap>
     <Button
      type={activeStream===STREAM_SERVICE_DETAIL?'primary':'default'}
      onClick={()=>switchStream(STREAM_SERVICE_DETAIL)}
     >
      Phần 1 · Kho Chi tiết Dịch vụ ({streams.serviceFileGroups.length} file · đang tính {money(streams.serviceRows.length)} dòng)
     </Button>
     <Button
      type={activeStream===STREAM_DEPT_SUMMARY?'primary':'default'}
      onClick={()=>switchStream(STREAM_DEPT_SUMMARY)}
     >
      Phần 2 · Kho Quản trị datakhoa ({streams.deptFileGroups.length} file · đang tính {streams.deptKpiRecords.length} kỳ)
     </Button>
    </Space>
   </div>
   <div style={{marginTop:10,paddingTop:10,borderTop:'1px dashed #e2d1da',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10}}>
    <Space wrap align="center">
     <span style={{fontSize:12,fontWeight:600,color:'#4a3540'}}>
      File đang tính trên Dashboard ({activeStream===STREAM_DEPT_SUMMARY?'Phần 2':'Phần 1'} — chỉ tính riêng 1 file, không gộp file khác):
     </span>
     {activeFileGroups.length>0?(
      <Select
       aria-label="Chọn 1 file nguồn để xem riêng biệt"
       style={{minWidth:290}}
       value={activeFileGroup?.key}
       onChange={val=>selectPartitionFile(activeStream,val)}
       options={activeFileGroups.map(fg=>({
        value:fg.key,
        label:`${fg.fileName} (${money(fg.rowCount)} dòng${fg.from?` · ${fg.from} → ${fg.to}`:''})`
       }))}
      />
     ):(
      <Tag color="default">Chưa có file nào trong {activeStream===STREAM_DEPT_SUMMARY?'Phần 2 (datakhoa)':'Phần 1 (Chi tiết DV)'}</Tag>
     )}
    </Space>
    <Space wrap>
     {activeFileGroup&&(
      <Button
       danger
       size="small"
       icon={<DeleteOutlined/>}
       disabled={!canEdit||frozen}
       onClick={()=>deleteUploadedFile(activeStream,activeFileGroup)}
      >
       Xoá file cũ đang chọn ({activeFileGroup.fileName})
      </Button>
     )}
     <Button
      type="primary"
      ghost
      size="small"
      icon={<CloudUploadOutlined/>}
      onClick={()=>go('import')}
     >
      Đẩy file mới (Tự nhận diện hướng)
     </Button>
    </Space>
   </div>
  </section>;
 })()}
 {['overview','report'].includes(page)&&<div className="workflow">{[['import','Nhập dữ liệu','Excel / CSV / Sao lưu'],['detail','Chi tiết & Bóc tách','Combo · Giá · Đối soát'],['rules','Quy tắc & Danh mục',`${catalog.length} dịch vụ`],['report','Báo cáo giao ban',report?statusNames[report.status]:'Chốt & Xuất file']].map(([p,l,s],i)=><button type="button" className="step" key={i} onClick={()=>go(p)}><span className="stepnum">{i+1}</span><span>{l}<small>{s}</small></span></button>)}</div>}
 <div className={'page-body page-'+page}>
 {page==='detail'&&<><section className="panel detail-live-summary" aria-label="Số liệu cập nhật theo kỳ" aria-live="polite"><div className="panel-head"><div><h2>Số liệu & doanh thu trong kỳ</h2><div className="subtle">{rangeLabel} · Tự cập nhật sau khi lưu nhập liệu, đối soát hoặc thay đổi giá/gói.</div></div><Button type="primary" size="small" icon={<CloudUploadOutlined/>} onClick={()=>go('import')}>Nhập dữ liệu</Button></div><div className="dw-metrics"><div><span>Dịch vụ hoàn thành hợp lệ</span><b>{money(stats.qty)}</b></div><div><span>Doanh thu Khoa Vú · VND</span><b>{liveRevenue.error?'Chưa tính được':money(liveRevenue.knownRevenue)}</b></div><div><span>Dòng lỗi cần đối soát · toàn nguồn</span><b>{money(result.issues.length)}</b></div><div><span>Dòng chờ xác nhận khoa · trong kỳ</span><b>{money(stats.classification.pending)}</b></div></div></section><details className="panel disclosure-panel"><summary>Kiểm tra nguồn & cập nhật số liệu</summary><CalculationStatus state={state} checked={result} stats={stats} statusData={overview.calculationStatus} page={page} onGo={go} onUseRange={setDateRange} onRefresh={refreshCalculations}/></details></>}
 {page==='detail'&&<Tabs className="detail-tabs" activeKey={detailTab} onChange={setDetailTab} items={[
  {key:'calculation',label:'Tính toán & doanh thu',children:<><ServiceCalculation refreshVersion={calculationRefresh} completed={calculationRows} allRows={result.valid} catalog={catalog} config={state.serviceCalculation} history={state.calculationHistory} onEditRow={row=>{setDataEditRequest({id:row.order_id,time:Date.now()});setPage('overview')}} canEdit={canEdit&&!state.report} onSave={(config,reason)=>saveCalculationConfigViaPython(config,reason,'Đổi quy tắc bóc tách dịch vụ: '+reason)}/><FinanceRoutes config={state.serviceCalculation} rows={stats.completed} routes={overview.financeRoutes} onTrace={setTrace}/></>},
  {key:'reconcile',label:<span>Đối soát dữ liệu {result.issues.length>0&&<Tag color="gold">{result.issues.length}</Tag>}</span>,children:<div className="detail-reconciliation"><details className="panel disclosure-panel" open={stats.classification.pending>0||identityWarnings.length>0||undefined}><summary>Định danh, ghi chú & phân loại AI{stats.classification.pending>0&&<Tag color="gold">{stats.classification.pending} dòng chờ trong kỳ</Tag>}</summary><RevenueAI sourceRows={state.rows.filter((_,i)=>!state.excluded.includes(i))} catalog={catalog} blockedCount={result.issues.length} rows={result.valid} config={state.serviceCalculation} canEdit={canEdit&&!frozen} onSave={(config,reason)=>saveCalculationConfigViaPython(config,reason,'Xác nhận nhãn AI doanh thu: '+reason)}/></details><div className="panel" style={{marginTop:20}}><div className="panel-head"><h2>Ngoại lệ cần xác nhận ({result.issues.length})</h2><Tag>{duplicateCount} dòng trùng đã bỏ</Tag></div><Table rowKey="key" scroll={{x:850}} columns={[{title:'Dòng / nguồn',render:(_,r)=><><span className="mono">Dòng {r.row.source_row}</span><div className="subtle">{r.row.source_file} · dòng {r.row.source_row}</div></>},{title:'Nội dung',render:(_,r)=>r.reasons.map(x=><div key={x}><Tag color="red">{x}</Tag></div>)},{title:'Thao tác',width:230,render:(_,r)=><Space><Button size="small" disabled={!canEdit||frozen} onClick={()=>{setEditing(r);form.resetFields()}}>Xem & xử lý</Button></Space>}]} dataSource={result.issues} locale={{emptyText:<Empty description="Không có lỗi chặn."/>}} pagination={{pageSize:8}}/></div><section className="panel" style={{marginTop:20}}><div className="panel-head"><h2>Dữ liệu thiếu giảm giá trong kỳ ({stats.missing})</h2></div><Table rowKey="order_id" dataSource={stats.completed.filter(r=>r.completed_net_vnd==null)} locale={{emptyText:<Empty description="Không có dòng thiếu giá trị sau giảm trong kỳ."/>}} columns={[{title:'Nguồn',render:(_,r)=>`${r.source_file} · dòng ${r.source_row}`},{title:'Dịch vụ',dataIndex:'service_name'},{title:'Trạng thái',render:()=> <Tag color="gold">Chưa biết giảm giá / phân bổ</Tag>},{title:'Xử lý',render:()=> 'Giữ trống phần sau giảm; ghi nhận trong báo cáo'}]} pagination={{pageSize:6}} scroll={{x:750}}/><div className="toolbar" style={{marginTop:24,marginBottom:0}}><div className="subtle">Chốt sẽ cố định số liệu cho đúng phiên bản báo cáo.</div><Button type="primary" disabled={!canEdit||result.issues.length>0||stats.classification.pending>0||frozen} onClick={snapshot} icon={<LockOutlined/>}>Chốt dữ liệu & tạo bản nháp</Button></div></section></div>},
  {key:'source',label:'Bảng dịch vụ & nguồn',children:<section className="panel"><div className="toolbar"><Space wrap><Input aria-label="Tìm dịch vụ" prefix={<SearchOutlined/>} placeholder="Tìm tên hoặc mã dịch vụ" value={search} onChange={e=>setSearch(e.target.value)} style={{width:260}}/><Select aria-label="Nhóm dịch vụ" style={{width:215}} value={group} onChange={setGroup} options={[{value:'all',label:'Tất cả nhóm dịch vụ'},...Array.from(new Set(catalog.map(r=>r.group))).map(value=>({value,label:value}))]}/></Space><Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportTemplate(false)}>Xuất chi tiết theo mẫu Excel</Button></div><Table rowKey="code" columns={serviceCols} dataSource={filtered} pagination={{pageSize:10,showSizeChanger:true,showTotal:n=>`${n} dịch vụ`}} scroll={{x:1000}} summary={()=> <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={2}><b>Tổng theo bộ lọc</b></Table.Summary.Cell><Table.Summary.Cell index={2} align="right"><b>{money(filtered.reduce((s,r)=>s+r.qty,0))}</b></Table.Summary.Cell><Table.Summary.Cell index={3} align="right"><b>{money(filtered.reduce((s,r)=>s+r.gross,0))}</b></Table.Summary.Cell><Table.Summary.Cell index={4} align="right"><b>{money(filtered.reduce((s,r)=>s+r.net,0))}</b></Table.Summary.Cell><Table.Summary.Cell index={5}>VND</Table.Summary.Cell></Table.Summary.Row>}/></section>}
 ]}/>}

 {page==='speech'&&<SpeechDashboard ref={speechFrame}/>}

 {page==='overview'&&activeStream===STREAM_DEPT_SUMMARY&&<DeptGrowthDashboard records={streams.deptKpiRecords} dateRange={dateRange} onSelectPeriod={setDateRange} onUpload={()=>go('import')}/>}
 {page==='overview'&&activeStream===STREAM_SERVICE_DETAIL&&<Spin spinning={overviewPending} tip="Đang đồng bộ số liệu Python…">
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
     <PerformingQuickBar rows={calculationRows} summariesData={overview.perfSummaries} value={overviewPerfFilter} onChange={setOverviewPerfFilter} allValue="ALL"/>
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
   <AllRevenuePanel rows={calculationRows} catalog={catalog} config={state.serviceCalculation} precomputed={deptOverview} perfSummaries={overview.perfSummaries} externalFilter={overviewPerfFilter} onExternalFilterChange={setOverviewPerfFilter}/>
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

  <ReferenceTables tables={state.imports.filter(f=>!streams.chosenServiceFile||(f.hash||f.file||f.name)===streams.chosenServiceFile.key).flatMap(f=>f.referenceTables||[])}/>
  <DataWorkspace
   editRequest={dataEditRequest}
   state={state}
   catalog={catalog}
   canEdit={canEdit}
   dateRange={dateRange}
   activeSourceIds={activeSourceSet?[...activeSourceSet]:null}
   validOrderIds={result.valid.map(r=>r.order_id)}
   scopedOrderIds={overview.scopedValidOrderIds}
   onGo={go}
   onSave={payload=>write(s=>saveDataEdit(s,{...payload,actor:role},catalog),'Sửa dữ liệu '+state.rows[payload.index]?.order_id+': '+payload.reason)}
  />
 </Spin>}

 {page==='report'&&<StandardGiaoBanReport rows={calculationRows} periodAgg={periodAgg} stats={stats} overviewPerfSummary={overviewPerfSummary} rangeLabel={rangeLabel} deptKpiRecords={activeStream===STREAM_DEPT_SUMMARY?streams.deptKpiRecords:[]}/>}
 {page==='report'&&<AllRevenuePanel rows={calculationRows} catalog={catalog} config={state.serviceCalculation} frozenValue={report?.allRevenue} precomputed={!report?.allRevenue?deptOverview:null} perfSummaries={overview.perfSummaries}/>}
 {page==='report'&&report?.serviceRevenue&&<section className="panel"><h2>Doanh thu dịch vụ tại thời điểm chốt</h2><ServiceRevenue showChart catalog={catalog} value={report.serviceRevenue}/></section>}
 {page==='report'&&(!report?<section className="panel empty-state"><FileTextOutlined style={{fontSize:40,color:'#bc8099'}}/><h2 style={{margin:'20px 0 10px'}}>Tạo báo cáo giao ban</h2><p className="subtle">Chốt dữ liệu hợp lệ cho kỳ {rangeLabel}.</p><Button type="primary" disabled={!canEdit||result.issues.length>0||stats.classification.pending>0} onClick={snapshot}>Chốt dữ liệu & tạo bản nháp</Button></section>:<><div className="toolbar report-actions"><Space wrap><Tag color={report.status==='approved'?'green':'gold'}>{statusNames[report.status]}</Tag><span className="subtle">{report.id} · Phiên bản {report.version}</span></Space><Space wrap>{report.status==='draft'&&<><Button disabled={!canEdit} onClick={narrative}>Tạo nhận xét theo mẫu</Button><Button type="primary" disabled={!canEdit||!report.narrative} onClick={()=>{write(s=>{s.report.status='submitted';return s},`Gửi duyệt ${report.id} v${report.version}`)}}>Gửi duyệt</Button><Button disabled={!canEdit} onClick={()=>Modal.confirm({title:'Bỏ bản nháp để thay đổi dữ liệu?',okText:'Bỏ bản nháp',cancelText:'Giữ lại',onOk:()=>write(s=>{s.report=null;return s},'Bỏ bản nháp; mở lại dữ liệu để đối soát.')})}>Bỏ bản nháp</Button></>}{report.status==='submitted'&&canReview&&<><Button onClick={()=>write(s=>{s.report.status='draft';s.report.version++;return s},'Trả lại bản nháp để điều chỉnh nhận xét.')}>Trả lại chỉnh sửa</Button><Button type="primary" onClick={()=>Modal.confirm({title:'Duyệt báo cáo nội bộ',content:`Duyệt báo cáo ${report.id}, phiên bản ${report.version}.`,okText:'Xác nhận duyệt',cancelText:'Đóng',onOk:()=>write(s=>{s.report.status='approved';s.report.approvedAt=new Date().toLocaleString('vi-VN');return s},`Người duyệt xác nhận ${report.id} v${report.version}.`)})}>Duyệt báo cáo</Button></>}{report.status==='approved'&&<><Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportTemplate(true)}>Xuất Excel theo mẫu DATA_KHOAVU</Button><Button icon={<DownloadOutlined/>} loading={templateBusy} onClick={()=>exportPpt(report)}>Xuất PowerPoint giao ban</Button><Button onClick={()=>window.print()}>In / Lưu PDF</Button><Button disabled={!canEdit} onClick={()=>Modal.confirm({title:'Mở kỳ làm việc mới?',content:'Lưu bản đã duyệt vào lịch sử và mở lại nguồn để nhập thêm.',okText:'Mở kỳ mới',cancelText:'Ở lại',onOk:()=>write(s=>{if(s.report?.status!=='approved')throw Error('Báo cáo không còn ở trạng thái đã duyệt.');s.archivedReports??=[];s.archivedReports.push(s.report);s.report=null;return s},'Lưu báo cáo đã duyệt vào lịch sử và mở kỳ làm việc mới.')})}>Mở kỳ làm việc mới</Button></>}</Space></div><article className="reportpaper"><div className="eyebrow">KHOA VÚ / BÁO CÁO NỘI BỘ</div><h2>Báo cáo giao ban</h2><div className="subtle">Kỳ {report.week} → trước {report.end} · Chốt lúc {report.createdAt}</div><div className="metrics">{[['Sản lượng hoàn thành',report.stats.qty,'đơn vị'],['Trước giảm',money(report.stats.gross),'VND'],['Sau giảm đã biết',money(report.stats.net),'VND'],['Dòng thiếu sau giảm',report.stats.missing,'dòng']].map(([n,v,u])=><div key={n}><div className="subtle">{n}</div><h2 style={{fontSize:21}}>{v} <small style={{fontSize:10}}>{u}</small></h2></div>)}</div><h3 style={{margin:'24px 0 10px'}}>Nhận xét kỳ báo cáo</h3><Tag bordered={false} color="cyan">Nhận xét theo mẫu · người lập kiểm tra và bổ sung</Tag>{report.status==='draft'&&canEdit?<Input.TextArea aria-label="Nhận xét báo cáo" className="narrative" key={`${report.id}-${report.version}-${report.narrative}`} defaultValue={report.narrative} placeholder="Bấm Tạo nhận xét theo mẫu, sau đó kiểm tra và chỉnh sửa." onBlur={e=>{const value=e.target.value;if(value!==report.narrative)write(s=>{if(s.report.status!=='draft')throw Error('Bản báo cáo không còn là nháp.');s.report.narrative=value;return s})}}/>:<p style={{lineHeight:2,fontSize:12,whiteSpace:'pre-wrap'}}>{report.narrative||'Chưa có nhận xét.'}</p>}<h3 style={{margin:'24px 0 12px'}}>Bảng dịch vụ có phát sinh</h3><Table rowKey="code" columns={serviceCols.filter(c=>c.title!=='Trạng thái').map(c=>c.dataIndex==='name'?{...c,render:x=>x}:c)} dataSource={report.stats.table.filter(r=>r.qty)} pagination={false} size="small" scroll={{x:800}}/><div className="mutedbox">Nguồn: kho dữ liệu và các file đã nhập. Snapshot cố định tại thời điểm tạo.{report.approvedAt&&<div>Đã duyệt lúc {report.approvedAt}.</div>}</div></article></>)}
 {page==='history'&&<section className="panel">{(state.archivedReports||[]).map(r=><div className="mutedbox" key={r.id}><b>Báo cáo đã lưu: {r.id}</b><div>{r.week} → trước {r.end} · {r.stats.qty} đơn vị · {money(r.stats.gross)} VND trước giảm</div><Button style={{marginTop:8}} loading={templateBusy} onClick={()=>exportTemplate(true,r)}>Xuất Excel báo cáo đã lưu</Button><Button style={{marginLeft:8}} loading={templateBusy} onClick={()=>exportPpt(r)}>Xuất PowerPoint đã lưu</Button></div>)}<div className="panel-head"><h2>Nhật ký thao tác</h2><Tag>{isBackend()?'Lưu trên máy chủ nội bộ':'Lưu trên trình duyệt'}</Tag></div>{!state.logs.length&&<Empty description="Chưa có thao tác được ghi nhận."/>}{state.logs.map((l,i)=><div key={i} className="audit"><HistoryOutlined style={{color:'#74445b',marginTop:4}}/><div>{l.action}<small>{l.time}{l.role?' · '+l.role:''}</small></div></div>)}</section>}
 {page==='rules'&&<><PendingRules/><section className="panel"><div className="panel-head"><div><h2>Bộ nhớ cách tính cố định & tự học theo từng loại dịch vụ ({CALCULATION_MEMORY_SPEC.families.length} nhóm · {memorizedServices.length} mã đã nhớ)</h2><div className="subtle">Khi tải lên file Excel, CSV hoặc ảnh OCR bị thiếu đơn giá / xóa sạch công thức, hệ thống tự động tra bộ nhớ này để tính chính xác Số lượng & Thành tiền. Mọi dịch vụ mới có giá ở lần nhập trước đều được tự động ghi nhớ cho các lần sau.</div></div><Button onClick={()=>go('detail')}>Mở cấu hình giá & gói</Button></div><Table rowKey="id" size="small" pagination={false} scroll={{x:900}} dataSource={CALCULATION_MEMORY_SPEC.families} columns={[{title:'Loại dịch vụ / Nhóm bảng',dataIndex:'title',width:250,render:x=><b>{x}</b>},{title:'Khoa CĐ → TH',width:120,render:(_,r)=><Tag color="purple">{r.orderingDept} → {r.performingDept}</Tag>},{title:'Quy tắc tự tính Số lượng (khi trống / xóa hàm)',dataIndex:'quantityRule',width:320},{title:'Quy tắc tự tính Thành tiền (khi thiếu giá / xóa hàm)',dataIndex:'amountRule',width:320}]}/></section><section className="panel" style={{marginTop:20}}><div className="panel-head"><h2>Quy tắc kiểm soát & đối soát nền tảng</h2></div>{[['Sản lượng hoàn thành','Tổng completed_qty, chỉ HOANTHANH; lọc completed_at và in_snapshot = 1. Số lượng = 0 tường minh giữ nguyên bằng 0.'],['Lượt có chỉ định / bệnh nhân','Đếm mã lượt và PID khác nhau trong kỳ. Liên kết hồ sơ phải khớp tên có dấu, tuổi và ngày sinh.'],['Giá trị trước giảm','Đối chiếu completed_qty × unit_price_vnd; tiền VND nguyên, làm tròn nửa lên. Bỏ qua mọi dòng Tổng/SUM trong Excel để chống lệch công thức.'],['Sau giảm đã biết','Chỉ cộng completed_net_vnd có giá trị.'],['Chống trùng','File trùng SHA-256 không được nạp lại. Mỗi tuần tách riêng theo giai đoạn, không cộng dồn chồng chéo.'],['Tự học đơn giá dịch vụ mới','Dịch vụ mới xuất hiện lần đầu kèm đơn giá sẽ được lưu vào bộ nhớ để tự động áp giá ở các kỳ sau khi file không ghi đơn giá.']].map(([n,d])=><div className="rule" key={n}><b>{n}</b>{d}</div>)}</section><section className="panel" style={{marginTop:20}}><h2 style={{marginBottom:18}}>Kho đơn giá dịch vụ đã ghi nhớ ({memorizedServices.length} dịch vụ thực tế & tự học · {catalog.length} mã toàn danh mục)</h2><Table rowKey="code" dataSource={memorizedServices} columns={[{title:'Mã dịch vụ',dataIndex:'code',width:140,render:x=><span className="mono">{x}</span>},{title:'Tên dịch vụ đã nhớ',dataIndex:'name'},{title:'Nhóm',dataIndex:'group',width:150},{title:'Khoa TH',dataIndex:'dept',width:110},{title:'Đơn giá ghi nhớ · VND',dataIndex:'price',align:'right',width:170,render:v=>v>0?<b>{money(v)}</b>:<span className="subtle">Theo ca thực tế</span>}]} pagination={{pageSize:15,showSizeChanger:true}} scroll={{x:780}}/></section></>}
 </div><footer className="footer"><span>Khoa Vú · Dashboard báo cáo giao ban</span><span>Dashboard nội bộ · Lưu dữ liệu trên máy · {showDate?rangeLabel:'Khoa Vú'}</span></footer></div></main></div>
 <Drawer title="Nhập dữ liệu & Sao lưu (2 Kho Lưu Trữ Độc Lập)" width="min(920px, 96vw)" open={importOpen} onClose={()=>setImportOpen(false)} forceRender className="detail-import-drawer"><><input ref={backupInput} type="file" accept=".json,.khoavu.json" style={{display:'none'}} onChange={importBackup}/><div className="mutedbox" style={{marginBottom:12}}><Space wrap><span><b>Phần 1 (Chi tiết DV):</b> {streams.serviceFileGroups.length} file ({money(streams.allServiceRowsCount)} dòng) · <b>Phần 2 (Quản trị datakhoa):</b> {streams.deptFileGroups.length} file ({money(streams.allDeptRowsCount)} dòng nguồn / {streams.deptKpiRecords.length} kỳ đang chọn).</span><Button size="small" icon={<DownloadOutlined/>} onClick={exportBackup}>Sao lưu (.khoavu.json)</Button><Button size="small" icon={<CloudUploadOutlined/>} disabled={!canEdit||frozen} onClick={()=>backupInput.current?.click()}>Khôi phục bản sao lưu</Button></Space></div><ReportImportPanel state={state} catalog={catalog} canEdit={canEdit} frozen={frozen} onCommit={commitImport} onTemplate={downloadTemplate} serviceFiles={streams.serviceFileGroups} deptFiles={streams.deptFileGroups} onDeleteFile={deleteUploadedFile}/><details className="panel disclosure-panel"><summary>Lịch sử các file đã đẩy ({(state.imports?.length||0)+(state.deptSummary?.imports?.length||0)} bản ghi · cho phép xoá file cũ)</summary><Table rowKey={(r,i)=>`${r._partition}-${r.hash||r.name||i}-${i}`} columns={[{title:'Nguồn / tên file',render:(_,r)=><b>{r.file||r.name}</b>},{title:'Kho lưu trữ',render:(_,r)=>r._partition===STREAM_DEPT_SUMMARY?<Tag color="blue">Phần 2 · Quản trị datakhoa</Tag>:<Tag color="purple">Phần 1 · Chi tiết dịch vụ</Tag>},{title:'Số dòng',render:(_,r)=>`${money(r.count||0)} dòng · ${money((r.referenceTables||[]).reduce((n,t)=>n+t.rows.length,0))} tham chiếu`},{title:'Thời điểm',dataIndex:'date'},{title:'Trạng thái',render:(_,r)=>r.status==='CHUA_NHAP'?<Tooltip title={r.reason}><Tag color="gold">Chưa nhập</Tag></Tooltip>:<Tag color="cyan">Đang lưu riêng</Tag>},{title:'Thao tác',width:110,render:(_,r)=>r.hash||r.file||r.name?<Button danger size="small" icon={<DeleteOutlined/>} disabled={!canEdit||frozen} onClick={()=>deleteUploadedFile(r._partition,{key:r.hash||r.file||r.name,hash:r.hash||null,fileName:r.file||r.name})}>Xoá file</Button>:null}]} dataSource={[...(state.imports||[]).map(r=>({...r,_partition:streamOfImportFile(r)})),...(state.deptSummary?.imports||[]).map(r=>({...r,_partition:STREAM_DEPT_SUMMARY}))]} pagination={{pageSize:6}} scroll={{x:780}}/></details><details className="panel disclosure-panel"><summary>Bảng tham chiếu đã lưu (cả 2 Phần)</summary><ReferenceTables tables={[...(state.imports||[]),...(state.deptSummary?.imports||[])].flatMap(f=>f.referenceTables||[])}/></details></></Drawer>
 <Drawer title="Điều hướng Khoa Vú" placement="left" width={300} open={mobileMenu} onClose={()=>setMobileMenu(false)} className="mobile-navigation">{navigation}</Drawer>
 <Drawer title={trace?.name||'Truy nguồn số liệu'} width={860} open={!!trace} onClose={()=>setTrace(null)}><Table rowKey="order_id" dataSource={trace?.rows||[]} scroll={{x:1000}} pagination={{pageSize:10}} columns={[{title:'DÒNG / LƯỢT',width:170,render:(_,r)=><><span className="mono">Dòng {r.source_row}</span><div className="subtle">{r.visit_id}</div></>},{title:'Nguồn',width:190,render:(_,r)=><>{r.source_file}<div className="subtle">Dòng {r.source_row}</div></>},{title:'KHOA CĐ / TH',width:140,render:(_,r)=>`${r.ordering_dept} → ${r.performing_dept}`},{title:'HOÀN THÀNH',dataIndex:'completed_at',width:130,render:x=>x?.slice(0,10)||'—'},{title:'SL',dataIndex:'completed_qty',width:60},{title:'TRƯỚC GIẢM',dataIndex:'completed_gross_vnd',width:120,render:money},{title:'SAU GIẢM',dataIndex:'completed_net_vnd',width:130,render:x=>x==null?<Tag color="gold">Chưa biết</Tag>:money(x)}]}/></Drawer>
 <Modal title="Xử lý ngoại lệ" open={!!editing} onCancel={()=>setEditing(null)} okText="Loại dòng khỏi tổng hợp" okButtonProps={{danger:true}} onOk={async()=>{const v=await form.validateFields();const target=editing.row;const index=state.rows.indexOf(target);if(!canEdit||frozen||index<0)return message.error('Không còn quyền sửa hoặc dòng nguồn đã thay đổi.');const saved=await write(s=>{s.excluded.push(index);return s},`Loại ${target.order_id}, nguồn ${target.source_file} dòng ${target.source_row}. Lý do: ${v.reason}`);if(saved){setEditing(null);message.success('Đã loại dòng lỗi; giữ lại trong lịch sử nguồn.')}}}><Alert type="error" message={editing?.reasons.join('; ')} style={{marginBottom:18}}/><div className="subtle">{editing?.row.order_id} · {editing?.row.service_code}</div><Form form={form} layout="vertical" style={{marginTop:16}}><Form.Item name="reason" label="Lý do loại dòng" rules={[{required:true,message:'Cần ghi lý do xử lý.'},{min:8,message:'Ghi lý do tối thiểu 8 ký tự.'}]}><Input.TextArea rows={3} placeholder="Ghi rõ căn cứ loại dòng khỏi báo cáo."/></Form.Item></Form></Modal>
 </ConfigProvider>;
}
createRoot(document.getElementById('root')).render(<ConfigProvider locale={viVN} theme={dashboardTheme}><BackendGate><App/></BackendGate></ConfigProvider>);
