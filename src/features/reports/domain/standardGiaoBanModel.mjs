import {resolveDeptCode as resolveDept} from '../../../../shared/domain/departmentConstants.mjs';

export const DEFAULT_TARGET=768990641;
export const DEFAULT_BASELINE=585951547;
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
 if(k==='na'||k.includes('ngoc anh'))return 'Ngọc Anh';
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

export const DEFAULT_OPS={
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

export function computeStandardGiaoBan({rows=[],periodAgg,ops=DEFAULT_OPS,activeYear='2026',rangeLabel='',deptKpiRecords=[]}){
 const currentYearTarget=ops.yearTargets?.[activeYear]?.target??ops.target??DEFAULT_TARGET;
 const currentYearBaseline=ops.yearTargets?.[activeYear]?.baseline??ops.baseline??DEFAULT_BASELINE;
 const periodOverride=ops.revenueOverrides?.[rangeLabel]||{};

 let rawOutpatient=0,rawKsktq=0,rawInpatient=0,rawOtherDept=0;
 for(const r of rows){
  const g=Number(r.completed_gross_vnd||0);
  const c=String(r.service_code||'');
  if(c==='NOI-TRU-VU'||c==='DK-NOI-TRU')rawInpatient+=g;
  else if(c.startsWith('KSKTQ-')||c==='DK-SKTQ'||r.ordering_dept==='KSKTQ')rawKsktq+=g;
  else if(c.startsWith('CK-KHAC-')||c==='DK-CK-KHAC')rawOtherDept+=g;
  else rawOutpatient+=g;
 }
 const rawTotal=Number(periodAgg?.gross||0)||(rawOutpatient+rawKsktq+rawInpatient+rawOtherDept);
 const outpatientGross=periodOverride.outpatientGross??rawOutpatient;
 const ksktqGross=periodOverride.ksktqGross??rawKsktq;
 const inpatientGross=periodOverride.inpatientGross??rawInpatient;
 const otherDeptGross=periodOverride.otherDeptGross??rawOtherDept;
 const sumFour=outpatientGross+ksktqGross+inpatientGross+otherDeptGross;
 const totalGross=periodOverride.totalGross!=null?Number(periodOverride.totalGross):(periodOverride.outpatientGross!=null||periodOverride.ksktqGross!=null||periodOverride.inpatientGross!=null||periodOverride.otherDeptGross!=null?sumFour:rawTotal);
 const matchedFileKpi=deptKpiRecords.find(k=>Math.abs(Number(k.totalRevenue||0)-rawTotal)<5)||deptKpiRecords.at(-1)||null;
 const target=Number((ops.yearTargets?.[activeYear]?.userEdited?currentYearTarget:null)??matchedFileKpi?.target??currentYearTarget??DEFAULT_TARGET);
 const baseline=Number((ops.yearTargets?.[activeYear]?.userEdited?currentYearBaseline:null)??matchedFileKpi?.baseline6m??currentYearBaseline??DEFAULT_BASELINE);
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
  const isUpsaleRow=text.includes('upsale');
  const isKsktqRow=code.startsWith('KSKTQ-')||resolveDept(r.ordering_dept)==='KSKTQ'||r.price_mode==='TRONGGOI';
  const isOtherDeptRow=code.startsWith('CK-KHAC-');
  const srcBucket=isOtherDeptRow?'CK Khác':(isUpsaleRow||isKsktqRow)?'SKTQ':resolveDept(r.ordering_dept)==='VU'?'PK Vú':'CK Khác';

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

  if(code.startsWith('SL.08.')||text.includes('slut')){
   for(const [doc,cnt] of Object.entries(clinMap))clinMatrix[matchClinDoc(doc)].slut+=cnt;
  }

  const isUs=code.startsWith('FA.04.')||text.includes('sieu am')||text.includes('vi mach')||text.includes('dhm')||text.includes('dan hoi mo');
  const isXq=code.startsWith('FA.05.')||text.includes('xquang')||text.includes('x quang')||text.includes('tomosynthesis')||text.includes('nhu anh')||text.includes('cem');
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
}
