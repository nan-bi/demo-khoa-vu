import React,{useMemo,useState} from 'react';
import {Alert,Button,Input,InputNumber,Modal,Select,Space,Table,Tag,Tabs,message} from 'antd';
import {DownloadOutlined,FilePptOutlined,FileExcelOutlined,PrinterOutlined,CheckCircleOutlined,EditOutlined} from '@ant-design/icons';
import PptxGenJS from 'pptxgenjs';
import * as XLSX from 'xlsx';
import {money} from './core.mjs';
import {safeExcelCell,safeFileSlug} from './exportSanitizer.mjs';
import {resolveDept} from '../intelligence/revenueAI.mjs';

const DEFAULT_TARGET=768990641;
const DEFAULT_BASELINE=585951547;
const CLIN_DOCTORS=['Tiềm','Trang','Nghĩa','Thanh','Hoa','CK Khác'];
const CDHA_DOCTORS=['Tuấn','Ngọc Anh','Tôn','Thảo','Huệ','Thúy','Ngọc','Hồng','Linh','Hà'];

function norm(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
}

function parseDoctorCounts(str,totalQty=0){
 if(!str)return {};
 const parts=String(str).split(',').map(x=>x.trim()).filter(Boolean);
 if(!parts.length)return {};
 const out={};
 let hasExplicit=false;
 for(const p of parts){
  const idx=p.lastIndexOf(':');
  if(idx>0&&!Number.isNaN(Number(p.slice(idx+1)))){
   out[p.slice(0,idx).trim()]=(out[p.slice(0,idx).trim()]||0)+Number(p.slice(idx+1));
   hasExplicit=true;
  }else{
   out[p]=(out[p]||0);
  }
 }
 if(!hasExplicit&&parts.length>0&&totalQty>0){
  const share=Math.round((totalQty/parts.length)*10)/10;
  for(const p of parts)out[p]=share;
 }
 return out;
}

function matchClinDoc(rawName){
 const k=norm(rawName);
 if(k.includes('tiem'))return 'Tiềm';
 if(k.includes('trang'))return 'Trang';
 if(k.includes('nghia'))return 'Nghĩa';
 if(k.includes('thanh'))return 'Thanh';
 if(k.includes('hoa'))return 'Hoa';
 return 'CK Khác';
}

function matchCdhaDoc(rawName){
 const k=norm(rawName);
 if(k.includes('tuan'))return 'Tuấn';
 if(k === 'na' || k.includes('ngoc anh'))return 'Ngọc Anh';
 if(k.includes('ton'))return 'Tôn';
 if(k.includes('thao'))return 'Thảo';
 if(k.includes('hue'))return 'Huệ';
 if(k.includes('thuy'))return 'Thúy';
 if(k.includes('ngoc'))return 'Ngọc';
 if(k.includes('hong'))return 'Hồng';
 if(k.includes('linh'))return 'Linh';
 if(k.includes('ha'))return 'Hà';
 return null;
}

const DEFAULT_OPS={
 selectedYear:'2026',
 yearTargets:{
  '2024':{target:650000000,baseline:520000000},
  '2025':{target:720000000,baseline:560000000},
  '2026':{target:DEFAULT_TARGET,baseline:DEFAULT_BASELINE},
  '2027':{target:850000000,baseline:650000000}
 },
 target:DEFAULT_TARGET,
 baseline:DEFAULT_BASELINE,
 benignCount:215,
 br4Count:24,
 br5Count:0,
 over40Count:49,
 specialtyConsultCount:21,
 workDays:{Trang:5,Tiềm:4,Nghĩa:4,Thanh:5.5,Hoa:1,'Chuyên khoa khác':0},
 dutyRows:[
  {key:'1',date:'18/11/2026',shift:'Ngày/đêm',doctor:'BS Nghĩa',nurse:'Hà B - Diễm'},
  {key:'2',date:'19/11/2026',shift:'Ngày/đêm',doctor:'BS Thảo / BS Tiềm',nurse:'ĐD Hoàng - Hà B'}
 ],
 followUpPatients:[
  {key:'1',slide:13,info:'Họ tên – tuổi | PID:',diagnosis:'Theo dõi / Phẫu thuật'},
  {key:'2',slide:14,info:'Họ tên – tuổi | PID:',diagnosis:'Theo dõi / Phẫu thuật'},
  {key:'3',slide:15,info:'Họ tên – tuổi | PID:',diagnosis:'Theo dõi / Phẫu thuật'},
  {key:'4',slide:16,info:'Họ tên – tuổi | PID:',diagnosis:'Chẩn đoán: –'}
 ],
 incident:'Không ghi nhận sự cố chuyên môn trong kỳ.',
 trainingRows:[
  {key:'1',date:'16/12/2026',topic:'Siêu âm hòa hình trong siêu âm vú',speaker:'BS Ngọc',attendees:'Toàn khoa'}
 ],
 weeklySchedule:[
  {key:'1',location:'TẦNG 3 TT VÚ · Lâm sàng',doctor:'Bs Tiềm: T2->T7 | Bs Trang: T2->T7 | Bs Thanh: T2->T7 | Bs Nghĩa: T2->T6 | Bs Hoa: T7 (cả ngày)',nurse:'ĐD. Diễm',admin:'Ngồi quầy: HC.Nguyệt/ Huyền'},
  {key:'2',location:'TẦNG 3 TT VÚ · CĐHA',doctor:'P.3032 (SA): Bs.Thúy | P.3034 (SA): Bs.Thảo | RD1 all: Bs.Huệ | Đọc MRI+SA 3D+RD2 all: Bs.Tôn | Can thiệp: Bs.Thảo',nurse:'ĐGBĐ/lấy máu/đặt vein: KTV Như | PHCN: ĐD Hà B | XQ, MRI: KTV.Hiền/Phương | Phụ can thiệp: ĐD An/Hoàng',admin:'HC. Chi / Partime mới'},
  {key:'3',location:'PK 7 TẦNG',doctor:'Siêu âm + RD2 7 tầng: Bs.Partime',nurse:'XQ, MRI: KTV Trà',admin:'HC. Trang'},
  {key:'4',location:'TẦNG 4 SKTQ & Điều phối',doctor:'Bs. Partime',nurse:'Điều phối chung: Hà A',admin:'HC. Hiền Anh'}
 ],
 lunchDuty:[
  {key:'1',dept:'BS CĐHA',t2:'Thảo',t3:'Tuấn',t4:'Tôn',t5:'Thúy',t6:'Huệ'},
  {key:'2',dept:'BS LS',t2:'Thanh',t3:'Nghĩa',t4:'Trang',t5:'Tiềm',t6:'Thanh'},
  {key:'3',dept:'ĐD/KTV',t2:'Diễm/Hiền',t3:'Hà B/Phương',t4:'Hà A/Hiền',t5:'Hoàng/Phương',t6:'An/Hiền'},
  {key:'4',dept:'Hành Chính',t2:'Huyền',t3:'Hiền Anh',t4:'Nguyệt',t5:'Chi',t6:'Huyền'}
 ],
 sktqSchedule:'PHÒNG KHÁM QUỐC TẾ: Thứ 2 → Thứ 6 (–) | Thứ 7 (–) | Chủ nhật (–)\nTẦNG 4 – TRUNG TÂM KSK 1: Thứ 2 → Thứ 7 (–) | Chủ nhật (–)',
 todoNotes:'– Rà soát tiến độ chỉ tiêu doanh thu tuần và tỷ lệ UpSale cận lâm sàng.\n– Theo dõi sát danh sách bệnh nhân sau can thiệp / sinh thiết và trả kết quả giải phẫu bệnh.'
};

export default function StandardGiaoBanReport({rows=[],periodAgg,stats,overviewPerfSummary,rangeLabel}){
 const [ops,setOps]=useState(()=>{
  try{
   const saved=localStorage.getItem('VINMEC_KHOAVU_GIAOBAN_OPS_V1');
   if(!saved)return DEFAULT_OPS;
   const parsed=JSON.parse(saved);
   if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return DEFAULT_OPS;
   const {followUpPatients:_dropPhi,...nonPhi}=parsed;
   return {...DEFAULT_OPS,...nonPhi,followUpPatients:DEFAULT_OPS.followUpPatients};
  }catch{return DEFAULT_OPS;}
 });
 const updateOps=patch=>{
  setOps(prev=>{
   const next={...prev,...patch};
   try{
    const {followUpPatients:_dropPhi,...nonPhi}=next;
    localStorage.setItem('VINMEC_KHOAVU_GIAOBAN_OPS_V1',JSON.stringify(nonPhi));
   }catch{}
   return next;
  });
 };

 const detectedYear=useMemo(()=>{
  const m=String(rangeLabel||'').match(/(20\d{2})/);
  return m?m[1]:(ops.selectedYear||'2026');
 },[rangeLabel,ops.selectedYear]);
 const activeYear=ops.selectedYear||detectedYear;
 const currentYearTarget=ops.yearTargets?.[activeYear]?.target??ops.target??DEFAULT_TARGET;
 const currentYearBaseline=ops.yearTargets?.[activeYear]?.baseline??ops.baseline??DEFAULT_BASELINE;
 const updateYearTarget=(year,patch)=>{
  const prevYearObj=ops.yearTargets?.[year]||{target:DEFAULT_TARGET,baseline:DEFAULT_BASELINE};
  const nextYearObj={...prevYearObj,...patch};
  updateOps({
   selectedYear:year,
   target:nextYearObj.target,
   baseline:nextYearObj.baseline,
   yearTargets:{...(ops.yearTargets||{}),[year]:nextYearObj}
  });
 };

 const [pptModalOpen,setPptModalOpen]=useState(false);
 const [pendingExportType,setPendingExportType]=useState('pptx');
 const openExportPrompt=type=>{setPendingExportType(type);setPptModalOpen(true);};
 const currentYearAnnualTarget=ops.yearTargets?.[activeYear]?.annualTarget??Math.round((currentYearTarget||DEFAULT_TARGET)*52);
 const periodOverride=ops.revenueOverrides?.[rangeLabel]||{};
 const setPeriodOverride=patch=>{
  const nextForPeriod={...periodOverride,...patch};
  updateOps({revenueOverrides:{...(ops.revenueOverrides||{}),[rangeLabel]:nextForPeriod}});
 };
 const resetPeriodOverride=()=>{
  const next={...(ops.revenueOverrides||{})};
  delete next[rangeLabel];
  updateOps({revenueOverrides:next});
 };

 const computed=useMemo(()=>{
  let rawOutpatient=0,rawKsktq=0,rawInpatient=0,rawOtherDept=0;
  for(const r of rows){
   const g=Number(r.completed_gross_vnd||0);
   const c=String(r.service_code||'');
   if(c==='NOI-TRU-VU')rawInpatient+=g;
   else if(c.startsWith('KSKTQ-')||r.ordering_dept==='KSKTQ')rawKsktq+=g;
   else if(c.startsWith('CK-KHAC-'))rawOtherDept+=g;
   else rawOutpatient+=g;
  }
  const rawTotal=Number(periodAgg?.gross||0)||(rawOutpatient+rawKsktq+rawInpatient+rawOtherDept);
  const outpatientGross=periodOverride.outpatientGross??rawOutpatient;
  const ksktqGross=periodOverride.ksktqGross??rawKsktq;
  const inpatientGross=periodOverride.inpatientGross??rawInpatient;
  const otherDeptGross=periodOverride.otherDeptGross??rawOtherDept;
  const sumFour=outpatientGross+ksktqGross+inpatientGross+otherDeptGross;
  const totalGross=periodOverride.totalGross!=null?Number(periodOverride.totalGross):(periodOverride.outpatientGross!=null||periodOverride.ksktqGross!=null||periodOverride.inpatientGross!=null||periodOverride.otherDeptGross!=null?sumFour:rawTotal);
  const target=Number(currentYearTarget||DEFAULT_TARGET);
  const baseline=Number(currentYearBaseline||DEFAULT_BASELINE);
  const pctTarget=target>0?Math.round((totalGross/target)*100):0;
  const pctBaseline=baseline>0?Math.round((totalGross/baseline)*100):0;
  const pctTargetExact=target>0?((totalGross/target)*100).toFixed(1):'0.0';
  const pctBaselineExact=baseline>0?((totalGross/baseline)*100).toFixed(1):'0.0';

  let xqTotal=0,usTotal=0,mriTotal=0,intervTotal=0;
  let examNew=0,examRevisit=0;
  let upsaleXq=0,upsaleUs2b=0,upsaleMri=0,upsaleDhmVm=0;

  const clinMatrix=Object.fromEntries(CLIN_DOCTORS.map(d=>[d,{doctor:d,slut:0,mri:0,mriScreen:0,savm:0,saelasto:0,cem:0}]));
  const clinVisits=Object.fromEntries(['Trang','Tiềm','Nghĩa','Thanh','Hoa','Chuyên khoa khác'].map(d=>[d,{doctor:d,days:ops.workDays?.[d]??0,visits:0,revisits:0}]));
  const clsSource={
   'PK Vú':{source:'PK Vú',sa2d1b:0,sa2d2b:0,sa3d:0,sadhm:0,savm:0,xq2d1b:0,xq2d2b:0,xq3d1b:0,xq3d2b:0,cem:0,mri:0,other:0,total:0},
   'CK Khác':{source:'CK Khác',sa2d1b:0,sa2d2b:0,sa3d:0,sadhm:0,savm:0,xq2d1b:0,xq2d2b:0,xq3d1b:0,xq3d2b:0,cem:0,mri:0,other:0,total:0},
   'SKTQ':{source:'SKTQ',sa2d1b:0,sa2d2b:0,sa3d:0,sadhm:0,savm:0,xq2d1b:0,xq2d2b:0,xq3d1b:0,xq3d2b:0,cem:0,mri:0,other:0,total:0}
  };
  const procedures={VAE:0,VABB:0,FNA:0,CNB:0,CAS:0,'Hút Abces':0,'Định vị/Marker':0,'Hút dịch tụ':0,'Tiểu phẫu':0,'Phẫu thuật':0,PHCN:0};
  const cdhaMatrix=Object.fromEntries(CDHA_DOCTORS.map(d=>[d,{doctor:`BS ${d}`,us:0,xq:0,mri:0,interv:0}]));

  for(const r of rows){
   const code=String(r.service_code||'').trim();
   const name=String(r.service_name||'').trim();
   const text=norm(`${code} ${name}`);
   const qty=Number(r.completed_qty||0);
   if(qty<=0)continue;

   const clinMap=parseDoctorCounts(r.clinical_doctor,qty);
   const cdhaMap=parseDoctorCounts(r.imaging_doctor,qty);
   const isUpsaleRow=Number(r.source_row||0)>=100;
   const srcBucket=isUpsaleRow||r.price_mode==='TRONGGOI'?'SKTQ':resolveDept(r.ordering_dept)==='VU'?'PK Vú':'CK Khác';

   // Khám & Tái khám
   if(code==='E45.02.0006'||text.includes('tai kham')){
    examRevisit+=qty;
    for(const [doc,cnt] of Object.entries(clinMap)){
     const m=matchClinDoc(doc);
     const key=m==='CK Khác'?'Chuyên khoa khác':m;
     clinVisits[key].revisits+=cnt;
     clinVisits[key].visits+=cnt;
    }
   }else if(code==='E45.02.0001'||text.includes('kham vu')){
    examNew+=qty;
    for(const [doc,cnt] of Object.entries(clinMap)){
     const m=matchClinDoc(doc);
     const key=m==='CK Khác'?'Chuyên khoa khác':m;
     clinVisits[key].visits+=cnt;
    }
   }

   // SLUT combo
   if(code.startsWith('SL.08.')||text.includes('slut')){
    for(const [doc,cnt] of Object.entries(clinMap))clinMatrix[matchClinDoc(doc)].slut+=cnt;
   }

   // Siêu âm
   const isUs=code.startsWith('FA.04.')||text.includes('sieu am')||text.includes('vi mach')||text.includes('dhm')||text.includes('dan hoi mo');
   // X-quang
   const isXq=code.startsWith('FA.05.')||text.includes('xquang')||text.includes('x quang')||text.includes('tomosynthesis')||text.includes('nhu anh')||text.includes('cem');
   // MRI
   const isMri=code==='FA.01.0013'||code==='FA.01.0066'||text.includes('cong huong tu')||text.includes('mri');

   if(isUs){
    usTotal+=qty;
    if(code==='FA.04.0126'||text.includes('một bên')||text.includes('1 ben')){
     if(text.includes('vi mach')){clsSource[srcBucket].savm+=qty;upsaleDhmVm+=isUpsaleRow?qty:0;}
     else if(text.includes('dan hoi')||text.includes('dhm')){clsSource[srcBucket].sadhm+=qty;upsaleDhmVm+=isUpsaleRow?qty:0;}
     else clsSource[srcBucket].sa2d1b+=qty;
    }else if(code==='FA.04.0084'||text.includes('abus')||text.includes('3d')){
     clsSource[srcBucket].sa3d+=qty;
    }else if(text.includes('vi mach')){
     clsSource[srcBucket].savm+=qty;upsaleDhmVm+=qty;
    }else if(text.includes('dan hoi')||text.includes('dhm')){
     clsSource[srcBucket].sadhm+=qty;upsaleDhmVm+=qty;
    }else{
     clsSource[srcBucket].sa2d2b+=qty;
     if(isUpsaleRow)upsaleUs2b+=qty;
    }
    clsSource[srcBucket].total+=qty;
    if(text.includes('vi mach'))for(const [doc,cnt] of Object.entries(clinMap))clinMatrix[matchClinDoc(doc)].savm+=cnt;
    if(text.includes('dan hoi')||text.includes('dhm'))for(const [doc,cnt] of Object.entries(clinMap))clinMatrix[matchClinDoc(doc)].saelasto+=cnt;
    for(const [doc,cnt] of Object.entries(cdhaMap)){const m=matchCdhaDoc(doc);if(m)cdhaMatrix[m].us+=cnt;}
   }else if(isXq){
    xqTotal+=qty;
    if(isUpsaleRow)upsaleXq+=qty;
    if(text.includes('cem')){
     clsSource[srcBucket].cem+=qty;
     for(const [doc,cnt] of Object.entries(clinMap))clinMatrix[matchClinDoc(doc)].cem+=cnt;
    }else if(code==='FA.05.0097'||(text.includes('3d')&&text.includes('1 ben'))){
     clsSource[srcBucket].xq3d1b+=qty;
    }else if(code==='FA.05.0098'||text.includes('3d')||text.includes('tomosynthesis')){
     clsSource[srcBucket].xq3d2b+=qty;
    }else if(code==='FA.05.0077'||text.includes('1 ben')){
     clsSource[srcBucket].xq2d1b+=qty;
    }else{
     clsSource[srcBucket].xq2d2b+=qty;
    }
    clsSource[srcBucket].total+=qty;
    for(const [doc,cnt] of Object.entries(cdhaMap)){const m=matchCdhaDoc(doc);if(m)cdhaMatrix[m].xq+=cnt;}
   }else if(isMri){
    mriTotal+=qty;
    upsaleMri+=qty;
    clsSource[srcBucket].mri+=qty;
    clsSource[srcBucket].total+=qty;
    const isScreen=code==='FA.01.0066'||text.includes('sang loc');
    for(const [doc,cnt] of Object.entries(clinMap)){
     if(isScreen)clinMatrix[matchClinDoc(doc)].mriScreen+=cnt;
     else clinMatrix[matchClinDoc(doc)].mri+=cnt;
    }
    for(const [doc,cnt] of Object.entries(cdhaMap)){const m=matchCdhaDoc(doc);if(m)cdhaMatrix[m].mri+=cnt;}
   }

   // Phẫu thuật & Can thiệp
   let isInterv=false;
   if(code==='FA.07.0059'||code==='E39.0195'||text.includes('vae')||text.includes('cat u vu lanh tinh')){
    procedures.VAE+=qty;isInterv=true;
   }else if(code==='FA.06.0162'||code==='E39.0203'||text.includes('vabb')||text.includes('hut chan khong')){
    procedures.VABB+=qty;isInterv=true;
   }else if(code==='E39.0194'||code==='GM.0201'||code==='25.1'||code==='25.15'||text.includes('fna')||text.includes('choc hut te bao')||text.includes('choc hut kim nho')){
    procedures.FNA+=qty;isInterv=true;
   }else if(code==='E03.0348'||code==='E39.0204'||code==='E30.0422'||code==='E39.0177'||text.includes('cnb')||text.includes('sinh thiet')){
    procedures.CNB+=qty;isInterv=true;
   }else if(code==='E39.0196'||text.includes('cas')||text.includes('tiem xo')){
    procedures.CAS+=qty;isInterv=true;
   }else if(code==='E39.0197'||text.includes('ap xe')||text.includes('abces')){
    procedures['Hút Abces']+=qty;isInterv=true;
   }else if(code==='FA.06.0151'||code==='FA.06.0152'||code==='E39.0198'||text.includes('dinh vi')||text.includes('maker')||text.includes('clip')){
    procedures['Định vị/Marker']+=qty;isInterv=true;
   }else if(code==='E39.0214'||text.includes('mau tu')||text.includes('dich tu')){
    procedures['Hút dịch tụ']+=qty;isInterv=true;
   }else if(code==='E04.0308'||code==='E04.0140'||text.includes('phuc hoi chuc nang')||text.includes('parafin')){
    procedures.PHCN+=qty;
   }
   if(isInterv){
    intervTotal+=qty;
    for(const [doc,cnt] of Object.entries(cdhaMap)){const m=matchCdhaDoc(doc);if(m)cdhaMatrix[m].interv+=cnt;}
   }
  }

  const clinMatrixRows=[...Object.values(clinMatrix)];
  const clinMatrixTotal={
   doctor:'Tổng',
   slut:clinMatrixRows.reduce((s,r)=>s+r.slut,0),
   mri:clinMatrixRows.reduce((s,r)=>s+r.mri,0),
   mriScreen:clinMatrixRows.reduce((s,r)=>s+r.mriScreen,0),
   savm:clinMatrixRows.reduce((s,r)=>s+r.savm,0),
   saelasto:clinMatrixRows.reduce((s,r)=>s+r.saelasto,0),
   cem:clinMatrixRows.reduce((s,r)=>s+r.cem,0)
  };

  const totalExam=examNew+examRevisit;
  const revisitRate=totalExam>0?((examRevisit/totalExam)*100).toFixed(1):'0.0';
  const totalProcedures=Object.values(procedures).reduce((s,v)=>s+v,0);

  return {
   rawOutpatient,rawKsktq,rawInpatient,rawOtherDept,rawTotal,
   outpatientGross,ksktqGross,inpatientGross,otherDeptGross,
   totalGross,target,baseline,pctTarget,pctBaseline,pctTargetExact,pctBaselineExact,
   xqTotal,usTotal,mriTotal,intervTotal,
   upsaleXq,upsaleUs2b,upsaleMri,upsaleDhmVm,
   clinMatrixRows:[...clinMatrixRows,clinMatrixTotal],
   totalExam,examRevisit,revisitRate,
   clinVisitRows:Object.values(clinVisits),
   clsSourceRows:Object.values(clsSource),
   procedures,totalProcedures,
   cdhaRows:Object.values(cdhaMatrix)
  };
 },[rows,periodAgg,ops]);

 async function exportStandardPptx(){
  try{
   const pptx=new PptxGenJS();
   pptx.layout='LAYOUT_WIDE';
   pptx.author='Khoa Vú VMTC';
   pptx.title=`Giao ban Khoa Vú VMTC · ${rangeLabel}`;
   const WINE='74445B',GOLD='B39960',BG='FAF6F8',TEXT='2A1E24',MUTED='6B5962';

   const addHeader=(slide,num,title,subtitle='')=>{
    slide.background={color:BG};
    slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.33,h:0.85,fill:{color:WINE}});
    slide.addText(`${num}. ${title}`,{x:0.4,y:0.15,w:10.5,h:0.55,fontSize:20,bold:true,color:'FFFFFF',fontFace:'Arial'});
    slide.addText(`Khoa Vú VMTC · ${rangeLabel}`,{x:10.5,y:0.22,w:2.5,h:0.4,fontSize:11,color:'F5E6EC',align:'right',fontFace:'Arial'});
    if(subtitle)slide.addText(subtitle,{x:0.4,y:0.95,w:12.5,h:0.35,fontSize:11,italic:true,color:MUTED,fontFace:'Arial'});
   };

   // Slide 1: Cover
   const s1=pptx.addSlide();
   s1.background={color:WINE};
   s1.addText('BÁO CÁO GIAO BAN 2026',{x:0.8,y:1.8,w:11.7,h:0.8,fontSize:36,bold:true,color:'FFFFFF',fontFace:'Arial'});
   s1.addText('KHOA VÚ VMTC',{x:0.8,y:2.7,w:11.7,h:0.7,fontSize:28,bold:true,color:GOLD,fontFace:'Arial'});
   s1.addText(`Kỳ báo cáo: ${rangeLabel}`,{x:0.8,y:3.6,w:11.7,h:0.5,fontSize:18,color:'F5E6EC',fontFace:'Arial'});

   // Slide 2: Doanh thu & Chỉ tiêu
   const s2=pptx.addSlide();
   addHeader(s2,2,'DOANH THU & CHỈ TIÊU TUẦN','Doanh thu đã xác nhận và tính toán theo công thức chuẩn Excel');
   s2.addTable([
    [{text:'Chỉ tiêu / Hạng mục doanh thu',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Giá trị (VND)',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Tỷ lệ / Thuyết minh',options:{bold:true,fill:WINE,color:'FFFFFF'}}],
    [`Chỉ tiêu tuần (Năm ${activeYear})`,money(computed.target),`${computed.pctTarget}% so với Chỉ tiêu (${computed.pctTargetExact}%)`],
    [`TB tuần 6 tháng đầu năm (${activeYear})`,money(computed.baseline),`${computed.pctBaseline}% so với TB tuần 6T đầu năm (${computed.pctBaselineExact}%)`],
    ['TỔNG DOANH THU THỰC ĐẠT',money(computed.totalGross),`Chênh lệch chỉ tiêu: ${computed.totalGross>=computed.target?'+':''}${money(computed.totalGross-computed.target)} VND`],
    ['1. Ngoại trú PK Vú & UpSale KSKTQ',money(computed.outpatientGross),'Bảng dịch vụ chính + Khác + Chỉ định khác + UpSale'],
    ['2. Gói KSKTQ (Tầng 4 & 7 tầng)',money(computed.ksktqGross),'Siêu âm + X-Quang 2D/3D KSKTQ'],
    ['3. Điều trị Nội trú Khoa Vú',money(computed.inpatientGross),'Tổng doanh thu nội trú sau trừ Dược & VTTH'],
    ['4. Chuyên khoa khác (CK khác)',money(computed.otherDeptGross),'X-Quang 2D/3D, Siêu âm, MRI chuyên khoa khác']
   ],{x:0.5,y:1.4,w:12.3,rowH:0.56,fontSize:13,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 3: Top dịch vụ doanh thu trong kỳ
   const s3=pptx.addSlide();
   addHeader(s3,3,'CƠ CẤU DOANH THU THEO DỊCH VỤ TRONG KỲ');
   const topServices=(periodAgg?.table||[]).filter(r=>r.qty>0).sort((a,b)=>b.gross-a.gross).slice(0,10);
   s3.addTable([
    [{text:'Mã DV',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Tên dịch vụ',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Nhóm',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'SL',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Doanh thu (VND)',options:{bold:true,fill:WINE,color:'FFFFFF'}}],
    ...topServices.map(r=>[r.code,r.name,r.group||'',money(r.qty),money(r.gross)])
   ],{x:0.5,y:1.3,w:12.3,fontSize:11,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 4: Tình hình chung Siêu âm & X-Quang
   const s4=pptx.addSlide();
   addHeader(s4,4,'TÌNH HÌNH CHUNG: SIÊU ÂM & X-QUANG');
   s4.addTable([
    [{text:'Chỉ tiêu',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Số lượng / Chi tiết',options:{bold:true,fill:WINE,color:'FFFFFF'}}],
    ['SỐ LƯỢT X-QUANG',`${money(computed.xqTotal)} lượt`],
    ['SỐ LƯỢT SIÊU ÂM',`${money(computed.usTotal)} lượt`],
    ['Chi tiết Siêu âm',`Bệnh lý: ${ops.benignCount} – BR4: ${ops.br4Count} – BR5: ${ops.br5Count} | > 40 tuổi: ${ops.over40Count}`]
   ],{x:0.5,y:1.5,w:12.3,rowH:0.8,fontSize:15,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 5: UpSale
   const s5=pptx.addSlide();
   addHeader(s5,5,'TÌNH HÌNH UPSALE CẬN LÂM SÀNG');
   const benignPct=computed.usTotal>0?((ops.benignCount/computed.usTotal)*100).toFixed(1):'0.0';
   const consultPct=ops.benignCount>0?((ops.specialtyConsultCount/ops.benignCount)*100).toFixed(1):'0.0';
   s5.addTable([
    [{text:'Hạng mục UpSale',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Số lượng',options:{bold:true,fill:WINE,color:'FFFFFF'}},{text:'Tỷ lệ / Ghi chú',options:{bold:true,fill:WINE,color:'FFFFFF'}}],
    ['Bệnh lý / Tổng Siêu âm',`${ops.benignCount} / ${money(computed.usTotal)}`,`Tỷ lệ: ${benignPct}%`],
    ['Khám chuyên khoa',String(ops.specialtyConsultCount),`Tỷ lệ: ${consultPct}%`],
    ['X-Quang UpSale',money(computed.upsaleXq),'Theo dữ liệu trong kỳ'],
    ['SÂ vú 2 bên UpSale',money(computed.upsaleUs2b),'Theo dữ liệu trong kỳ'],
    ['MRI (Thường + Sàng lọc)',money(computed.upsaleMri),'Theo dữ liệu trong kỳ'],
    ['SÂ ĐHM + Vi mạch',money(computed.upsaleDhmVm),'Theo dữ liệu trong kỳ']
   ],{x:0.5,y:1.4,w:12.3,rowH:0.65,fontSize:13,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 6: Bác sĩ lâm sàng chỉ định chuyên sâu
   const s6=pptx.addSlide();
   addHeader(s6,6,'CHỈ ĐỊNH CHUYÊN SÂU THEO BÁC SĨ LÂM SÀNG');
   s6.addTable([
    ['Bác sĩ lâm sàng','SLUT','MRI','MRI Sàng lọc','SA VM','SA Elasto','CEM'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...computed.clinMatrixRows.map(r=>[r.doctor,money(r.slut),money(r.mri),money(r.mriScreen),money(r.savm),money(r.saelasto),money(r.cem)])
   ],{x:0.5,y:1.4,w:12.3,rowH:0.55,fontSize:12,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 7 & 8: Lượt khám & Tái khám theo Bác sĩ lâm sàng
   const s7=pptx.addSlide();
   addHeader(s7,7,'TỔNG LƯỢT KHÁM & TỶ LỆ TÁI KHÁM',`Tổng lượt khám: ${money(computed.totalExam)} · Tái khám: ${money(computed.examRevisit)} (${computed.revisitRate}%)`);
   s7.addTable([
    ['Bác sĩ lâm sàng','Ngày làm việc','Tổng lượt khám','Tái khám'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...computed.clinVisitRows.map(r=>[r.doctor,String(r.days),money(r.visits),money(r.revisits)])
   ],{x:0.5,y:1.5,w:12.3,rowH:0.6,fontSize:13,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 9: Cận lâm sàng theo nguồn
   const s9=pptx.addSlide();
   addHeader(s9,9,'CẬN LÂM SÀNG THEO NGUỒN (PK VÚ · CK KHÁC · SKTQ)');
   s9.addTable([
    ['Nguồn','SÂ 2D 1B','SÂ 2D 2B','SÂ 3D','SÂ ĐHM','SÂ VM','XQ 2D 1B','XQ 2D 2B','XQ 3D 1B','XQ 3D 2B','CEM','MRI','Tổng'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...computed.clsSourceRows.map(r=>[r.source,money(r.sa2d1b),money(r.sa2d2b),money(r.sa3d),money(r.sadhm),money(r.savm),money(r.xq2d1b),money(r.xq2d2b),money(r.xq3d1b),money(r.xq3d2b),money(r.cem),money(r.mri),money(r.total)])
   ],{x:0.4,y:1.5,w:12.5,rowH:0.7,fontSize:11,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 10: Phẫu thuật Can thiệp
   const s10=pptx.addSlide();
   addHeader(s10,10,'PHẪU THUẬT & THỦ THUẬT CAN THIỆP',`Tổng chỉ định can thiệp: ${money(computed.totalProcedures)}`);
   s10.addTable([
    Object.keys(computed.procedures).map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    Object.values(computed.procedures).map(v=>money(v))
   ],{x:0.4,y:1.8,w:12.5,rowH:0.8,fontSize:11,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 11: Công việc BS CĐHA
   const s11=pptx.addSlide();
   addHeader(s11,11,'CÔNG VIỆC BÁC SĨ CHẨN ĐOÁN HÌNH ẢNH',`Tổng Siêu âm: ${money(computed.usTotal)} · X-Quang: ${money(computed.xqTotal)} · MRI: ${money(computed.mriTotal)} · Can thiệp: ${money(computed.intervTotal)}`);
   s11.addTable([
    ['Bác sĩ CĐHA','Siêu Âm','X-Quang','MRI','Can Thiệp (Chỉ định)'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...computed.cdhaRows.map(r=>[r.doctor,money(r.us),money(r.xq),money(r.mri),money(r.interv)])
   ],{x:0.5,y:1.4,w:12.3,rowH:0.45,fontSize:11,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 12: Trực nội trú
   const s12=pptx.addSlide();
   addHeader(s12,12,'TRỰC NỘI TRÚ');
   s12.addTable([
    ['Ngày trực','Ca trực','Bác sĩ','ĐD / KTV'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...ops.dutyRows.map(r=>[r.date,r.shift,r.doctor,r.nurse])
   ],{x:0.5,y:1.5,w:12.3,rowH:0.7,fontSize:13,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slides 13-16: Bệnh nhân theo dõi / Phẫu thuật
   for(const p of ops.followUpPatients){
    const sp=pptx.addSlide();
    addHeader(sp,p.slide,'BỆNH NHÂN THEO DÕI / PHẪU THUẬT');
    sp.addText(`${p.info}\n\n${p.diagnosis}`,{x:0.6,y:1.6,w:12.1,h:4.5,fontSize:18,color:TEXT,fill:{color:'FFFFFF'},margin:20});
   }

   // Slide 17: Sự cố
   const s17=pptx.addSlide();
   addHeader(s17,17,'SỰ CỐ & AN TOÀN NGƯỜI BỆNH');
   s17.addText(ops.incident||'–',{x:0.6,y:1.6,w:12.1,h:4.5,fontSize:18,color:TEXT,fill:{color:'FFFFFF'},margin:20});

   // Slide 18: Đào tạo
   const s18=pptx.addSlide();
   addHeader(s18,18,'ĐÀO TẠO CHUYÊN MÔN');
   s18.addTable([
    ['Ngày','Tên bài báo cáo','Người báo cáo / Hướng dẫn','Tham gia'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...ops.trainingRows.map(r=>[r.date,r.topic,r.speaker,r.attendees])
   ],{x:0.5,y:1.5,w:12.3,rowH:0.7,fontSize:13,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 19: Lịch làm việc tuần
   const s19=pptx.addSlide();
   addHeader(s19,19,`LỊCH LÀM VIỆC TUẦN (${rangeLabel})`);
   s19.addTable([
    ['Vị trí','Bác sĩ','ĐD / KTV','Hành chính'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...ops.weeklySchedule.map(r=>[r.location,r.doctor,r.nurse,r.admin])
   ],{x:0.4,y:1.4,w:12.5,rowH:1.1,fontSize:11,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 20: Lịch trực trưa
   const s20=pptx.addSlide();
   addHeader(s20,20,'LỊCH TRỰC TRƯA');
   s20.addTable([
    ['Bộ phận','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6'].map(t=>({text:t,options:{bold:true,fill:WINE,color:'FFFFFF'}})),
    ...ops.lunchDuty.map(r=>[r.dept,r.t2,r.t3,r.t4,r.t5,r.t6])
   ],{x:0.5,y:1.5,w:12.3,rowH:0.75,fontSize:13,border:{pt:1,color:'E5D4DC'},fill:'FFFFFF'});

   // Slide 21: Lịch khám SKTQ
   const s21=pptx.addSlide();
   addHeader(s21,21,'LỊCH KHÁM SỨC KHỎE TỔNG QUÁT (SKTQ)');
   s21.addText(ops.sktqSchedule||'–',{x:0.6,y:1.6,w:12.1,h:4.5,fontSize:16,color:TEXT,fill:{color:'FFFFFF'},margin:20});

   // Slide 22: Việc cần làm
   const s22=pptx.addSlide();
   addHeader(s22,22,'VIỆC CẦN LÀM & KẾ HOẠCH TUẦN TỚI');
   s22.addText(ops.todoNotes||'–',{x:0.6,y:1.6,w:12.1,h:4.5,fontSize:16,color:TEXT,fill:{color:'FFFFFF'},margin:20});

   await pptx.writeFile({fileName:`BAO_CAO_GIAO_BAN_KHOA_VU_${safeFileSlug(rangeLabel)}.pptx`});
   message.success('Đã xuất file PowerPoint Báo cáo giao ban chuẩn (22 slide).');
  }catch(e){
   message.error('Lỗi xuất PowerPoint: '+e.message);
  }
 }

 function exportStandardExcel(){
  try{
   const wb=XLSX.utils.book_new();
   const summaryRows=[
    ['BÁO CÁO GIAO BAN KHOA VÚ VMTC',rangeLabel],
    [],
    ['CHỈ TIÊU DOANH THU','GIÁ TRỊ (VND)','SO SÁNH'],
    ['Chỉ tiêu tuần',computed.target,`${computed.pctTarget}%`],
    ['TB tuần 6 tháng đầu năm',computed.baseline,`${computed.pctBaseline}%`],
    ['Doanh thu thực đạt',computed.totalGross,`${periodAgg?.qty||0} dịch vụ`],
    ['Khoa Vú trực tiếp thực hiện',overviewPerfSummary?.vu?.gross||0,`${overviewPerfSummary?.vu?.qty||0} dịch vụ`],
    ['Các khoa khác thực hiện',overviewPerfSummary?.other?.gross||0,`${overviewPerfSummary?.other?.qty||0} dịch vụ`],
    [],
    ['TÌNH HÌNH CHUNG','SỐ LƯỢNG'],
    ['Tổng lượt X-Quang',computed.xqTotal],
    ['Tổng lượt Siêu âm',computed.usTotal],
    ['Tổng lượt MRI',computed.mriTotal],
    ['Tổng lượt Khám',computed.totalExam],
    ['Trong đó Tái khám',`${computed.examRevisit} (${computed.revisitRate}%)`],
    ['Tổng thủ thuật Can thiệp',computed.totalProcedures]
   ];
   const sanitizeRows=arr=>arr.map(obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,safeExcelCell(v)])));
   XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(summaryRows.map(r=>r.map(safeExcelCell))),'1_TONG_QUAN_DOANH_THU');
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sanitizeRows(computed.clinMatrixRows)),'2_BS_LAM_SANG_CHI_DINH');
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sanitizeRows(computed.clinVisitRows)),'3_LUOT_KHAM_BS_LS');
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sanitizeRows(computed.clsSourceRows)),'4_CAN_LAM_SANG_NGUON');
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sanitizeRows([computed.procedures])),'5_PHAU_THUAT_CAN_THIEP');
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sanitizeRows(computed.cdhaRows)),'6_CONG_VIEC_BS_CDHA');
   XLSX.writeFile(wb,`BAO_CAO_GIAO_BAN_KHOA_VU_${safeFileSlug(rangeLabel)}.xlsx`);
   message.success('Đã xuất file Excel Báo cáo giao ban chuẩn.');
  }catch(e){
   message.error('Lỗi xuất Excel: '+e.message);
  }
 }

 const benignPct=computed.usTotal>0?((ops.benignCount/computed.usTotal)*100).toFixed(1):'0.0';
 const consultPct=ops.benignCount>0?((ops.specialtyConsultCount/ops.benignCount)*100).toFixed(1):'0.0';

 return <section className="panel" style={{marginTop:16}}>
  <div className="panel-head">
   <div>
    <div className="eyebrow">MẪU GIAO BAN CHUẨN CỐ ĐỊNH · KHOA VÚ VMTC (22 SLIDE)</div>
    <h2>Giao ban Khoa Vú VMTC · Kỳ {rangeLabel}</h2>
    <div className="subtle">Toàn bộ số liệu doanh thu, siêu âm, X-quang, MRI, can thiệp và công việc bác sĩ được tự động tính từ phần Tổng quan và Chi tiết số liệu của kỳ đang chọn.</div>
   </div>
   <Space wrap>
    <Button type="primary" icon={<FilePptOutlined/>} onClick={()=>openExportPrompt('pptx')}>Xuất PowerPoint Giao Ban Chuẩn (22 Slide)</Button>
    <Button icon={<FileExcelOutlined/>} onClick={()=>openExportPrompt('xlsx')}>Xuất Excel Giao Ban</Button>
    <Button icon={<PrinterOutlined/>} onClick={()=>openExportPrompt('print')}>In / Lưu PDF</Button>
   </Space>
  </div>

  {/* Slide 1-3: Doanh thu & Chỉ tiêu theo năm */}
  <div className="mutedbox" style={{marginTop:12,display:'flex',flexWrap:'wrap',gap:16,alignItems:'center',justifyContent:'space-between'}}>
   <div>
    <b>Cấu hình Chỉ tiêu theo Giai đoạn Năm ({activeYear}) & Công thức 4 nguồn doanh thu chuẩn Excel</b>
    <div className="subtle">Tổng doanh thu = Ngoại trú PK Vú & UpSale ({money(computed.outpatientGross)} đ) + KSKTQ Tầng 4&7 ({money(computed.ksktqGross)} đ) + Nội trú ({money(computed.inpatientGross)} đ) + CK khác ({money(computed.otherDeptGross)} đ).</div>
   </div>
   <Space wrap>
    <span>Năm chỉ tiêu:</span>
    <Select
     size="small"
     style={{width:110}}
     value={activeYear}
     onChange={y=>updateYearTarget(y,{})}
     options={['2024','2025','2026','2027','2028'].map(y=>({value:y,label:`Năm ${y}`}))}
    />
    <Button size="small" icon={<EditOutlined/>} onClick={()=>setPptModalOpen(true)}>Chỉnh sửa / Xác nhận doanh thu</Button>
   </Space>
  </div>
  <div className="dw-metrics" style={{marginTop:12}}>
   <div>
    <span>Slide 2 · Tổng Doanh thu thực đạt ({rangeLabel})</span>
    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:4}}>
     <InputNumber
      style={{width:185,fontWeight:700}}
      value={computed.totalGross}
      formatter={v=>money(v)}
      parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>setPeriodOverride({totalGross:v??0})}
     />
     <Button size="small" type="link" onClick={resetPeriodOverride}>Theo Excel ({money(computed.rawTotal)})</Button>
    </div>
    <div className="subtle">Đạt <b>{computed.pctTarget}%</b> Chỉ tiêu · <b>{computed.pctBaseline}%</b> TB 6T đầu năm</div>
   </div>
   <div>
    <span>Chỉ tiêu tuần năm {activeYear} (VND)</span>
    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:4}}>
     <InputNumber style={{width:170}} value={currentYearTarget} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))} onChange={v=>updateYearTarget(activeYear,{target:v||DEFAULT_TARGET})}/>
     <Tag color={computed.pctTarget>=100?'green':'gold'}>{computed.pctTarget}% Chỉ tiêu ({computed.pctTargetExact}%)</Tag>
    </div>
   </div>
   <div>
    <span>TB tuần 6T đầu năm {activeYear} (VND)</span>
    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:4}}>
     <InputNumber style={{width:170}} value={currentYearBaseline} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))} onChange={v=>updateYearTarget(activeYear,{baseline:v||DEFAULT_BASELINE})}/>
     <Tag color={computed.pctBaseline>=100?'cyan':'default'}>{computed.pctBaseline}% TB 6T đầu năm ({computed.pctBaselineExact}%)</Tag>
    </div>
   </div>
   <div>
    <span>Slide 4 · Tình hình chung Cận lâm sàng</span>
    <b>SÂ: {money(computed.usTotal)} · XQ: {money(computed.xqTotal)}</b>
    <div className="subtle">MRI: {money(computed.mriTotal)} · Can thiệp: {money(computed.totalProcedures)} · Khám: {money(computed.totalExam)}</div>
   </div>
  </div>

  <div className="mutedbox" style={{marginTop:12}}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
    <b>Nhập / Chỉnh sửa trực tiếp 4 khoản doanh thu thành phần (tự động cộng lên Tổng Doanh thu thực đạt ở trên):</b>
    <Button size="small" onClick={resetPeriodOverride}>Khôi phục số gốc từ Excel ({money(computed.rawTotal)} VND)</Button>
   </div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(210px, 1fr))',gap:12}}>
    <div>
     <div className="subtle">1. Ngoại trú PK Vú & UpSale (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.outpatientGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({outpatientGross:val,totalGross:val+computed.ksktqGross+computed.inpatientGross+computed.otherDeptGross});}}/>
    </div>
    <div>
     <div className="subtle">2. Gói KSKTQ Tầng 4 & 7 tầng (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.ksktqGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({ksktqGross:val,totalGross:computed.outpatientGross+val+computed.inpatientGross+computed.otherDeptGross});}}/>
    </div>
    <div>
     <div className="subtle">3. Điều trị Nội trú Khoa Vú (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.inpatientGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({inpatientGross:val,totalGross:computed.outpatientGross+computed.ksktqGross+val+computed.otherDeptGross});}}/>
    </div>
    <div>
     <div className="subtle">4. Chuyên khoa khác - CK khác (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.otherDeptGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({otherDeptGross:val,totalGross:computed.outpatientGross+computed.ksktqGross+computed.inpatientGross+val});}}/>
    </div>
   </div>
  </div>

  <Modal
   title={`Nhập Chỉ tiêu Năm ${activeYear} & Xác nhận Doanh thu trước khi xuất Báo cáo Giao ban (${rangeLabel})`}
   open={pptModalOpen}
   onCancel={()=>setPptModalOpen(false)}
   width={740}
   okText={pendingExportType==='xlsx'?'Tính toán & Xuất file Excel (.xlsx)':pendingExportType==='print'?'Tính toán & In / Lưu PDF':'Tính toán & Xuất PowerPoint (22 Slide .pptx)'}
   cancelText="Đóng"
   onOk={async()=>{
    setPptModalOpen(false);
    if(pendingExportType==='xlsx')exportStandardExcel();
    else if(pendingExportType==='print')setTimeout(()=>window.print(),250);
    else await exportStandardPptx();
   }}
  >
   <Alert
    type="warning"
    showIcon
    style={{marginBottom:14}}
    message={`Chỉ tiêu năm ${activeYear} là bao nhiêu?`}
    description="Hãy điền Chỉ tiêu năm (hoặc Chỉ tiêu tuần của năm) và kiểm tra lại Doanh thu thực đạt bên dưới. Hệ thống sẽ tự động tính toán lại toàn bộ tỷ lệ % đạt chỉ tiêu rồi xuất báo cáo giao ban."
   />
   <div className="mutedbox" style={{marginBottom:14,border:'2px solid #74445b',background:'#fdf8fa'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10,flexWrap:'wrap',gap:8}}>
     <b style={{fontSize:14,color:'#74445b'}}>BƯỚC 1 · ĐIỀN CHỈ TIÊU NĂM {activeYear}</b>
     <Space>
      <span>Chọn năm:</span>
      <Select
       size="small"
       style={{width:110}}
       value={activeYear}
       onChange={y=>updateYearTarget(y,{})}
       options={['2024','2025','2026','2027','2028'].map(y=>({value:y,label:`Năm ${y}`}))}
      />
     </Space>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
     <div>
      <div style={{fontWeight:600,fontSize:12,marginBottom:4}}>Chỉ tiêu cả Năm {activeYear} (VND/năm)</div>
      <InputNumber
       size="large"
       style={{width:'100%',fontWeight:700}}
       value={currentYearAnnualTarget}
       formatter={v=>money(v)}
       parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
       onChange={v=>{
        const annual=Number(v||0);
        const weekly=annual>0?Math.round(annual/52):DEFAULT_TARGET;
        updateYearTarget(activeYear,{annualTarget:annual,target:weekly});
       }}
      />
      <div className="subtle" style={{fontSize:11}}>Tự động chia 52 tuần ra chỉ tiêu tuần</div>
     </div>
     <div>
      <div style={{fontWeight:600,fontSize:12,marginBottom:4}}>Chỉ tiêu Tuần áp dụng (VND/tuần)</div>
      <InputNumber
       size="large"
       style={{width:'100%',fontWeight:700}}
       value={currentYearTarget}
       formatter={v=>money(v)}
       parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
       onChange={v=>{
        const weekly=Number(v||DEFAULT_TARGET);
        updateYearTarget(activeYear,{target:weekly,annualTarget:Math.round(weekly*52)});
       }}
      />
      <div className="subtle" style={{fontSize:11}}>Có thể nhập trực tiếp chỉ tiêu tuần</div>
     </div>
     <div>
      <div style={{fontWeight:600,fontSize:12,marginBottom:4}}>TB tuần 6T đầu năm {activeYear} (VND)</div>
      <InputNumber
       size="large"
       style={{width:'100%'}}
       value={currentYearBaseline}
       formatter={v=>money(v)}
       parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
       onChange={v=>updateYearTarget(activeYear,{baseline:v||DEFAULT_BASELINE})}
      />
      <div className="subtle" style={{fontSize:11}}>Mốc so sánh 6 tháng đầu năm</div>
     </div>
    </div>
   </div>

   <div style={{marginBottom:8}}><b style={{fontSize:13,color:'#74445b'}}>BƯỚC 2 · KIỂM TRA & XÁC NHẬN DOANH THU THỰC ĐẠT TRONG KỲ ({rangeLabel})</b></div>
   <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
    <div>
     <div className="subtle">1. Ngoại trú PK Vú & UpSale (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.outpatientGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({outpatientGross:val,totalGross:val+computed.ksktqGross+computed.inpatientGross+computed.otherDeptGross});}}/>
    </div>
    <div>
     <div className="subtle">2. Gói KSKTQ Tầng 4 & 7 tầng (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.ksktqGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({ksktqGross:val,totalGross:computed.outpatientGross+val+computed.inpatientGross+computed.otherDeptGross});}}/>
    </div>
    <div>
     <div className="subtle">3. Điều trị Nội trú Khoa Vú (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.inpatientGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({inpatientGross:val,totalGross:computed.outpatientGross+computed.ksktqGross+val+computed.otherDeptGross});}}/>
    </div>
    <div>
     <div className="subtle">4. Chuyên khoa khác - CK khác (VND)</div>
     <InputNumber style={{width:'100%'}} value={computed.otherDeptGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>{const val=v??0;setPeriodOverride({otherDeptGross:val,totalGross:computed.outpatientGross+computed.ksktqGross+computed.inpatientGross+val});}}/>
    </div>
    <div style={{gridColumn:'1 / -1'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <b>TỔNG DOANH THU THỰC ĐẠT XÁC NHẬN CUỐI CÙNG (VND)</b>
      <Button size="small" type="link" onClick={resetPeriodOverride}>Khôi phục số gốc từ Excel ({money(computed.rawTotal)} VND)</Button>
     </div>
     <InputNumber size="large" style={{width:'100%',fontWeight:700}} value={computed.totalGross} formatter={v=>money(v)} parser={v=>Number(String(v||0).replace(/[^\d]/g,''))}
      onChange={v=>setPeriodOverride({totalGross:v??0})}/>
    </div>
   </div>
   <div className="mutedbox" style={{marginTop:14}}>
    <b>BƯỚC 3 · KẾT QUẢ TÍNH TOÁN CHỈ SỐ SAU KHI ĐIỀN CHỈ TIÊU & DOANH THU:</b>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:8}}>
     <div>• Tỷ lệ đạt so với Chỉ tiêu tuần: <Tag color={computed.pctTarget>=100?'green':'gold'}><b>{computed.pctTarget}%</b> ({computed.pctTargetExact}%)</Tag></div>
     <div>• Tỷ lệ so với TB tuần 6T đầu năm: <Tag color="cyan"><b>{computed.pctBaseline}%</b> ({computed.pctBaselineExact}%)</Tag></div>
     <div>• Chênh lệch so với Chỉ tiêu: <b>{computed.totalGross>=computed.target?'+':''}{money(computed.totalGross-computed.target)} VND</b></div>
     <div>• Chênh lệch so với TB 6T đầu năm: <b>{computed.totalGross>=computed.baseline?'+':''}{money(computed.totalGross-computed.baseline)} VND</b></div>
    </div>
   </div>
  </Modal>

  <Tabs
   style={{marginTop:16}}
   items={[
    {
     key:'clinical',
     label:'Slide 4–8: Tình hình chung, UpSale & Bác sĩ Lâm sàng',
     children:<div style={{display:'grid',gap:16}}>
      <div className="mutedbox">
       <b>Slide 4 & 5 · Tình hình chung Siêu âm, X-Quang & UpSale</b>
       <div style={{display:'flex',flexWrap:'wrap',gap:16,marginTop:10,alignItems:'center'}}>
        <span>Số lượt X-Quang: <b>{money(computed.xqTotal)}</b></span>
        <span>Số lượt Siêu âm: <b>{money(computed.usTotal)}</b></span>
        <span>Bệnh lý: <InputNumber size="small" style={{width:80}} value={ops.benignCount} onChange={v=>updateOps({benignCount:v||0})}/> ({benignPct}%)</span>
        <span>BR4: <InputNumber size="small" style={{width:70}} value={ops.br4Count} onChange={v=>updateOps({br4Count:v||0})}/></span>
        <span>BR5: <InputNumber size="small" style={{width:70}} value={ops.br5Count} onChange={v=>updateOps({br5Count:v||0})}/></span>
        <span>{'>'} 40 tuổi: <InputNumber size="small" style={{width:70}} value={ops.over40Count} onChange={v=>updateOps({over40Count:v||0})}/></span>
        <span>Khám CK từ UpSale: <InputNumber size="small" style={{width:70}} value={ops.specialtyConsultCount} onChange={v=>updateOps({specialtyConsultCount:v||0})}/> ({consultPct}%)</span>
       </div>
       <div style={{display:'flex',flexWrap:'wrap',gap:16,marginTop:8}}>
        <Tag color="purple">UpSale X-Quang: {money(computed.upsaleXq)}</Tag>
        <Tag color="purple">UpSale SÂ vú 2 bên: {money(computed.upsaleUs2b)}</Tag>
        <Tag color="purple">MRI: {money(computed.upsaleMri)}</Tag>
        <Tag color="purple">SÂ ĐHM + Vi mạch: {money(computed.upsaleDhmVm)}</Tag>
       </div>
      </div>

      <div>
       <h3>Slide 6 · Chỉ định chuyên sâu theo Bác sĩ lâm sàng</h3>
       <Table
        size="small"
        rowKey="doctor"
        pagination={false}
        dataSource={computed.clinMatrixRows}
        columns={[
         {title:'Bác sĩ lâm sàng',dataIndex:'doctor',render:v=><b>{v}</b>},
         {title:'SLUT',dataIndex:'slut',align:'right',render:money},
         {title:'MRI',dataIndex:'mri',align:'right',render:money},
         {title:'MRI Sàng lọc',dataIndex:'mriScreen',align:'right',render:money},
         {title:'SA VM',dataIndex:'savm',align:'right',render:money},
         {title:'SA Elasto (ĐHM)',dataIndex:'saelasto',align:'right',render:money},
         {title:'CEM',dataIndex:'cem',align:'right',render:money}
        ]}
       />
      </div>

      <div>
       <h3>Slide 7 & 8 · Tổng lượt khám ({money(computed.totalExam)}) · Tái khám ({money(computed.examRevisit)} · Tỷ lệ {computed.revisitRate}%)</h3>
       <Table
        size="small"
        rowKey="doctor"
        pagination={false}
        dataSource={computed.clinVisitRows}
        columns={[
         {title:'Bác sĩ lâm sàng',dataIndex:'doctor',render:v=><b>{v}</b>},
         {title:'Ngày làm việc',dataIndex:'days',width:150,render:(v,r)=><InputNumber size="small" step={0.5} value={v} onChange={val=>updateOps({workDays:{...(ops.workDays||{}),[r.doctor]:val||0}})}/>},
         {title:'Lượt khám',dataIndex:'visits',align:'right',render:money},
         {title:'Tái khám',dataIndex:'revisits',align:'right',render:money}
        ]}
       />
      </div>
     </div>
    },
    {
     key:'paraclinical',
     label:'Slide 9–11: Cận lâm sàng, Phẫu thuật Can thiệp & BS CĐHA',
     children:<div style={{display:'grid',gap:16}}>
      <div>
       <h3>Slide 9 · Cận lâm sàng theo nguồn (PK Vú · CK Khác · SKTQ)</h3>
       <Table
        size="small"
        rowKey="source"
        pagination={false}
        scroll={{x:900}}
        dataSource={computed.clsSourceRows}
        columns={[
         {title:'Nguồn',dataIndex:'source',render:v=><b>{v}</b>},
         {title:'SÂ 2D 1B',dataIndex:'sa2d1b',align:'right',render:money},
         {title:'SÂ 2D 2B',dataIndex:'sa2d2b',align:'right',render:money},
         {title:'SÂ 3D',dataIndex:'sa3d',align:'right',render:money},
         {title:'SÂ ĐHM',dataIndex:'sadhm',align:'right',render:money},
         {title:'SÂ VM',dataIndex:'savm',align:'right',render:money},
         {title:'XQ 2D 1B',dataIndex:'xq2d1b',align:'right',render:money},
         {title:'XQ 2D 2B',dataIndex:'xq2d2b',align:'right',render:money},
         {title:'XQ 3D 1B',dataIndex:'xq3d1b',align:'right',render:money},
         {title:'XQ 3D 2B',dataIndex:'xq3d2b',align:'right',render:money},
         {title:'CEM',dataIndex:'cem',align:'right',render:money},
         {title:'MRI',dataIndex:'mri',align:'right',render:money},
         {title:'Tổng cộng',dataIndex:'total',align:'right',render:v=><b>{money(v)}</b>}
        ]}
       />
      </div>

      <div>
       <h3>Slide 10 · Phẫu Thuật & Thủ Thuật Can Thiệp (Tổng chỉ định: {money(computed.totalProcedures)})</h3>
       <Table
        size="small"
        rowKey="key"
        pagination={false}
        scroll={{x:900}}
        dataSource={[{key:'row',...computed.procedures,total:computed.totalProcedures}]}
        columns={[
         ...Object.keys(computed.procedures).map(k=>({title:k,dataIndex:k,align:'right',render:money})),
         {title:'Tổng chỉ định',dataIndex:'total',align:'right',render:v=><b>{money(v)}</b>}
        ]}
       />
      </div>

      <div>
       <h3>Slide 11 · Công việc Bác sĩ Chẩn đoán hình ảnh (SÂ: {money(computed.usTotal)} · XQ: {money(computed.xqTotal)} · MRI: {money(computed.mriTotal)} · Can thiệp: {money(computed.intervTotal)})</h3>
       <Table
        size="small"
        rowKey="doctor"
        pagination={false}
        dataSource={computed.cdhaRows}
        columns={[
         {title:'Bác sĩ CĐHA',dataIndex:'doctor',render:v=><b>{v}</b>},
         {title:'Siêu Âm',dataIndex:'us',align:'right',render:money},
         {title:'X-Quang',dataIndex:'xq',align:'right',render:money},
         {title:'MRI',dataIndex:'mri',align:'right',render:money},
         {title:'Can Thiệp (Chỉ định)',dataIndex:'interv',align:'right',render:money}
        ]}
       />
      </div>
     </div>
    },
    {
     key:'operations',
     label:'Slide 12–22: Trực, Bệnh nhân theo dõi, Đào tạo & Lịch làm việc tuần',
     children:<div style={{display:'grid',gap:16}}>
      <div>
       <h3>Slide 12 · Trực nội trú</h3>
       <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={ops.dutyRows}
        columns={[
         {title:'Ngày trực',dataIndex:'date',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.dutyRows];next[i]={...r,date:e.target.value};updateOps({dutyRows:next});}}/>},
         {title:'Ca trực',dataIndex:'shift',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.dutyRows];next[i]={...r,shift:e.target.value};updateOps({dutyRows:next});}}/>},
         {title:'Bác sĩ',dataIndex:'doctor',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.dutyRows];next[i]={...r,doctor:e.target.value};updateOps({dutyRows:next});}}/>},
         {title:'ĐD / KTV',dataIndex:'nurse',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.dutyRows];next[i]={...r,nurse:e.target.value};updateOps({dutyRows:next});}}/>}
        ]}
       />
      </div>

      <div>
       <h3>Slide 13–17 · Bệnh nhân Theo dõi / Phẫu thuật & Sự cố</h3>
       <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={ops.followUpPatients}
        columns={[
         {title:'Slide',dataIndex:'slide',width:80,render:v=>`Slide ${v}`},
         {title:'Họ tên – Tuổi | PID',dataIndex:'info',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.followUpPatients];next[i]={...r,info:e.target.value};updateOps({followUpPatients:next});}}/>},
         {title:'Chẩn đoán / Hướng xử trí',dataIndex:'diagnosis',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.followUpPatients];next[i]={...r,diagnosis:e.target.value};updateOps({followUpPatients:next});}}/>}
        ]}
       />
       <div style={{marginTop:10}}>
        <div className="subtle">Slide 17 · Sự cố trong tuần:</div>
        <Input.TextArea rows={2} value={ops.incident} onChange={e=>updateOps({incident:e.target.value})}/>
       </div>
      </div>

      <div>
       <h3>Slide 18 · Đào tạo</h3>
       <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={ops.trainingRows}
        columns={[
         {title:'Ngày',dataIndex:'date',width:140,render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.trainingRows];next[i]={...r,date:e.target.value};updateOps({trainingRows:next});}}/>},
         {title:'Tên bài',dataIndex:'topic',render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.trainingRows];next[i]={...r,topic:e.target.value};updateOps({trainingRows:next});}}/>},
         {title:'Người báo cáo / Hướng dẫn',dataIndex:'speaker',width:200,render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.trainingRows];next[i]={...r,speaker:e.target.value};updateOps({trainingRows:next});}}/>},
         {title:'Tham gia',dataIndex:'attendees',width:160,render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.trainingRows];next[i]={...r,attendees:e.target.value};updateOps({trainingRows:next});}}/>}
        ]}
       />
      </div>

      <div>
       <h3>Slide 19 · Lịch làm việc tuần</h3>
       <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={ops.weeklySchedule}
        columns={[
         {title:'Vị trí',dataIndex:'location',width:180,render:v=><b>{v}</b>},
         {title:'Bác sĩ',dataIndex:'doctor',render:(v,r,i)=><Input.TextArea rows={2} value={v} onChange={e=>{const next=[...ops.weeklySchedule];next[i]={...r,doctor:e.target.value};updateOps({weeklySchedule:next});}}/>},
         {title:'ĐD / KTV',dataIndex:'nurse',render:(v,r,i)=><Input.TextArea rows={2} value={v} onChange={e=>{const next=[...ops.weeklySchedule];next[i]={...r,nurse:e.target.value};updateOps({weeklySchedule:next});}}/>},
         {title:'Hành chính',dataIndex:'admin',width:220,render:(v,r,i)=><Input.TextArea rows={2} value={v} onChange={e=>{const next=[...ops.weeklySchedule];next[i]={...r,admin:e.target.value};updateOps({weeklySchedule:next});}}/>}
        ]}
       />
      </div>

      <div>
       <h3>Slide 20 · Lịch trực trưa</h3>
       <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={ops.lunchDuty}
        columns={[
         {title:'Bộ phận',dataIndex:'dept',width:140,render:v=><b>{v}</b>},
         ...['t2','t3','t4','t5','t6'].map((col,idx)=>({
          title:`Thứ ${idx+2}`,
          dataIndex:col,
          render:(v,r,i)=><Input size="small" value={v} onChange={e=>{const next=[...ops.lunchDuty];next[i]={...r,[col]:e.target.value};updateOps({lunchDuty:next});}}/>
         }))
        ]}
       />
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
       <div>
        <h3>Slide 21 · Lịch khám SKTQ</h3>
        <Input.TextArea rows={3} value={ops.sktqSchedule} onChange={e=>updateOps({sktqSchedule:e.target.value})}/>
       </div>
       <div>
        <h3>Slide 22 · Việc cần làm tuần tới</h3>
        <Input.TextArea rows={3} value={ops.todoNotes} onChange={e=>updateOps({todoNotes:e.target.value})}/>
       </div>
      </div>
     </div>
    }
   ]}
  />
 </section>;
}
