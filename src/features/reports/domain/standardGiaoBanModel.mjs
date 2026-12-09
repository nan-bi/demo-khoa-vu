import {resolveDeptCode as resolveDept,isRealDataset,resolveRealDeptLabel} from '../../../../shared/domain/departmentConstants.mjs';
import legacyLabels from '../../../../shared/config/legacyDomainLabels.json' with {type:'json'};

export const DEFAULT_TARGET=768990641;
export const DEFAULT_BASELINE=585951547;

function norm(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[-_]/g,' ').toLowerCase().trim();
}

export function parseDoctorCounts(str,totalQty=0){
 const parts=String(str||'').split(/[,;\n/&]+/).map(x=>x.normalize('NFC').trim().replace(/\s+/g,' ')).filter(Boolean);
 if(parts.length===1&&!parts[0].includes(':'))return {[parts[0]]:totalQty};
 const out={};
 let assigned=0;
 for(const part of parts){
  const idx=part.lastIndexOf(':');
  if(idx<=0)continue;
  const count=Number(part.slice(idx+1));
  if(!Number.isFinite(count)||count<0)continue;
  const name=part.slice(0,idx).trim();
  out[name]=(out[name]||0)+count;
  assigned+=count;
 }
 if(assigned>totalQty)return {'Chưa phân bổ':totalQty};
 if(assigned<totalQty)out['Chưa phân bổ']=totalQty-assigned;
 return out;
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
 workDays:{Một:5,Hai:4,Ba:4,Bốn:5.5,Năm:1,'Chuyên khoa khác':0},
 dutyRows:[
  {key:'1',date:'18/11/2026',shift:'Ngày/đêm',doctor:'BS Ba',nurse:'Mười Ba - Mười Hai'},
  {key:'2',date:'19/11/2026',shift:'Ngày/đêm',doctor:'BS Sáu / BS Hai',nurse:'ĐD Mười Bốn - Mười Ba'}
 ],
 followUpPatients:[
  {key:'1',slide:13,info:'Họ tên – tuổi | PID:',diagnosis:'Theo dõi / Phẫu thuật'},
  {key:'2',slide:14,info:'Họ tên – tuổi | PID:',diagnosis:'Theo dõi / Phẫu thuật'},
  {key:'3',slide:15,info:'Họ tên – tuổi | PID:',diagnosis:'Theo dõi / Phẫu thuật'},
  {key:'4',slide:16,info:'Họ tên – tuổi | PID:',diagnosis:'Chẩn đoán: –'}
 ],
 incident:'Không ghi nhận sự cố chuyên môn trong kỳ.',
 trainingRows:[
  {key:'1',date:'16/12/2026',topic:'Siêu âm hòa hình trong siêu âm vú',speaker:'BS Bảy',attendees:'Toàn khoa'}
 ],
 weeklySchedule:[
  {key:'1',location:'Khu vực Một',doctor:'Bs Hai: T2->T7 | Bs Một: T2->T7 | Bs Bốn: T2->T7 | Bs Ba: T2->T6 | Bs Năm: T7 (cả ngày)',nurse:'ĐD. Mười Hai',admin:'Ngồi quầy: HC.Hai Mươi Hai/ Hai Mươi Ba'},
  {key:'2',location:'Khu vực Hai',doctor:'Siêu âm: Bs.Tám | Siêu âm bổ sung: Bs.Sáu | RD1 all: Bs.Chín | Đọc MRI+SA 3D+RD2 all: Bs.Mười | Can thiệp: Bs.Sáu',nurse:'ĐGBĐ/lấy máu/đặt vein: KTV Mười Lăm | PHCN: ĐD Mười Ba | XQ, MRI: KTV.Mười Bảy/Mười Tám | Phụ can thiệp: ĐD Mười Chín/Mười Bốn',admin:'HC. Hai Mươi Bốn / Partime mới'},
  {key:'3',location:'Khu vực Ba',doctor:'Siêu âm + RD2 khu vực Ba: Bs.Partime',nurse:'XQ, MRI: KTV Hai Mươi',admin:'HC. Một'},
  {key:'4',location:'Khu vực Bốn',doctor:'Bs. Partime',nurse:'Điều phối chung: Hai Mươi Một',admin:'HC. Mười Sáu'}
 ],
 lunchDuty:[
  {key:'1',dept:'BS CĐHA',t2:'Sáu',t3:'Mười Một',t4:'Mười',t5:'Tám',t6:'Chín'},
  {key:'2',dept:'BS LS',t2:'Bốn',t3:'Ba',t4:'Một',t5:'Hai',t6:'Bốn'},
  {key:'3',dept:'ĐD/KTV',t2:'Mười Hai/Mười Bảy',t3:'Mười Ba/Mười Tám',t4:'Hai Mươi Một/Mười Bảy',t5:'Mười Bốn/Mười Tám',t6:'Mười Chín/Mười Bảy'},
  {key:'4',dept:'Hành Chính',t2:'Hai Mươi Ba',t3:'Mười Sáu',t4:'Hai Mươi Hai',t5:'Hai Mươi Bốn',t6:'Hai Mươi Ba'}
 ],
 sktqSchedule:'KHU VỰC MỘT: Thứ 2 → Thứ 6 (–) | Thứ 7 (–) | Chủ nhật (–)\nKHU VỰC HAI: Thứ 2 → Thứ 7 (–) | Chủ nhật (–)',
 todoNotes:'– Rà soát tiến độ chỉ tiêu doanh thu tuần và tỷ lệ UpSale cận lâm sàng.\n– Theo dõi sát danh sách bệnh nhân sau can thiệp / sinh thiết và trả kết quả giải phẫu bệnh.'
};

export function computeStandardGiaoBan({rows=[],periodAgg,ops=DEFAULT_OPS,activeYear='2026',rangeLabel='',deptKpiRecords=[]}){
 const isRealSource=isRealDataset(rows);
 const vuSourceLabel=isRealSource?resolveRealDeptLabel('VU',rows,'ordering_dept'):'Khu vực Một';
 const currentYearTarget=ops.yearTargets?.[activeYear]?.target??ops.target??DEFAULT_TARGET;
 const currentYearBaseline=ops.yearTargets?.[activeYear]?.baseline??ops.baseline??DEFAULT_BASELINE;
 const periodOverride=ops.revenueOverrides?.[rangeLabel]||{};

 let rawOutpatient=0,rawKsktq=0,rawInpatient=0,rawOtherDept=0,rawUnclassified=0,missingRevenueRecords=0,unclassifiedRevenueRecords=0;
 const outpatientDetails={'Chỉ định dịch vụ vú':0,'Chỉ định khác':0,'Xét nghiệm máu':0,'UpSale từ SKTQ':0};
 const ksktqSites=isRealSource?{}:{'Khu vực Một':0,'Khu vực Hai':0,'Chưa rõ địa điểm':0};
 for(const r of rows){
  if(r.completed_gross_vnd==null||r.completed_gross_vnd===''){missingRevenueRecords++;continue;}
  const g=Number(r.completed_gross_vnd);
  const c=String(r.service_code||'');
  const text=norm(`${c} ${r.service_name||''}`);
  if(!Number.isFinite(g)){missingRevenueRecords++;continue;}
  if(c==='NOI-TRU-VU'||c==='DK-NOI-TRU')rawInpatient+=g;
  else if(text.includes('upsale')){rawOutpatient+=g;outpatientDetails['UpSale từ SKTQ']+=g;}
  else if(c.startsWith('KSKTQ-')||c==='DK-SKTQ'||resolveDept(r.ordering_dept)==='KSKTQ'){
   rawKsktq+=g;
   if(isRealSource){
    const rawSite=String(r.performing_room||'').trim();
    const key=(rawSite&&!/^Khu vực (Một|Hai)$/i.test(rawSite))?rawSite:'Chưa rõ địa điểm';
    ksktqSites[key]=(ksktqSites[key]||0)+g;
   }else{
    const site=norm(r.performing_room);
    const key=site.includes('khu vuc mot')?'Khu vực Một':site.includes('khu vuc hai')?'Khu vực Hai':Object.entries(legacyLabels.sites).find(([label])=>site.includes(label))?.[1]||'Chưa rõ địa điểm';
    ksktqSites[key]+=g;
   }
  }
  else if(c.startsWith('CK-KHAC-')||c==='DK-CK-KHAC'||(resolveDept(r.ordering_dept)&&resolveDept(r.ordering_dept)!=='VU'))rawOtherDept+=g;
  else if(!resolveDept(r.ordering_dept)&&!['DK-NGOAI-TRU','DK-UPSALE'].includes(c)){rawUnclassified+=g;unclassifiedRevenueRecords++;}
  else{
   rawOutpatient+=g;
   const key=/xet nghiem.*mau|xn mau/.test(text)?'Xét nghiệm máu':/sieu am|x.quang|mri|cong huong tu|kham.*vu/.test(text)?'Chỉ định dịch vụ vú':'Chỉ định khác';
   outpatientDetails[key]+=g;
  }
 }
 const rawTotal=Number(periodAgg?.gross??(rawOutpatient+rawKsktq+rawInpatient+rawOtherDept+rawUnclassified));
 const outpatientGross=periodOverride.outpatientGross??rawOutpatient;
 const ksktqGross=periodOverride.ksktqGross??rawKsktq;
 const inpatientGross=periodOverride.inpatientGross??rawInpatient;
 const otherDeptGross=periodOverride.otherDeptGross??rawOtherDept;
 const sumFour=outpatientGross+ksktqGross+inpatientGross+otherDeptGross;
 const totalGross=periodOverride.totalGross!=null?Number(periodOverride.totalGross):(periodOverride.outpatientGross!=null||periodOverride.ksktqGross!=null||periodOverride.inpatientGross!=null||periodOverride.otherDeptGross!=null?sumFour:rawTotal);
 const matchedFileKpi=deptKpiRecords.find(k=>Math.abs(Number(k.totalRevenue||0)-rawTotal)<5)||null;
 const target=Number((ops.yearTargets?.[activeYear]?.userEdited?currentYearTarget:null)??matchedFileKpi?.target??currentYearTarget??DEFAULT_TARGET);
 const baseline=Number((ops.yearTargets?.[activeYear]?.userEdited?currentYearBaseline:null)??matchedFileKpi?.baseline6m??currentYearBaseline??DEFAULT_BASELINE);
 const pctTarget=target>0?Math.round((totalGross/target)*100):0;
 const pctBaseline=baseline>0?Math.round((totalGross/baseline)*100):0;
 const pctTargetExact=target>0?((totalGross/target)*100).toFixed(1):'0.0';
 const pctBaselineExact=baseline>0?((totalGross/baseline)*100).toFixed(1):'0.0';

 let xqTotal=0,usTotal=0,mriTotal=0,intervTotal=0;
 let examNew=0,examRevisit=0;
 let upsaleXq=0,upsaleUs2b=0,upsaleMri=0,upsaleDhmVm=0;

 const clinMatrix={};
 const matchClinDoc=name=>{clinMatrix[name]??={doctor:name,slut:0,mri:0,mriScreen:0,savm:0,saelasto:0,cem:0};return name;};
 const clinVisits={};
 const visitDoc=name=>{clinVisits[name]??={doctor:name,days:ops.workDays?.[name]??0,visits:0,revisits:0};return name;};
 const emptyClsRow=label=>({source:label,sa2d1b:0,sa2d2b:0,sa3d:0,sadhm:0,savm:0,xq2d1b:0,xq2d2b:0,xq3d1b:0,xq3d2b:0,cem:0,mri:0,other:0,total:0});
 const clsSource={
  [vuSourceLabel]:emptyClsRow(vuSourceLabel),
  'CK Khác':emptyClsRow('CK Khác'),
  'SKTQ':emptyClsRow('SKTQ')
 };
 const procedures={VAE:0,VABB:0,FNA:0,CNB:0,CAS:0,'Hút Abces':0,'Định vị/Marker':0,'Hút dịch tụ':0,'Tiểu phẫu':0,'Phẫu thuật':0,PHCN:0};
 const cdhaMatrix={};
 const imagingServices=new Map();
 const matchCdhaDoc=name=>{cdhaMatrix[name]??={doctor:name,us:0,xq:0,mri:0,interv:0};return name;};

 for(const r of rows){
  const code=String(r.service_code||'').trim();
  const name=String(r.service_name||'').trim();
  const text=norm(`${code} ${name}`);
  const qty=Number(r.completed_qty||0);
  if(qty<=0)continue;

 const clinMap=parseDoctorCounts(r.clinical_doctor||r.ordering_doctor_name,qty);
 const visitMap=parseDoctorCounts(r.performing_doctor_name||r.clinical_doctor||r.ordering_doctor_name,qty);
  const cdhaMap=parseDoctorCounts(r.imaging_doctor,qty);
  const isUpsaleRow=text.includes('upsale');
  const isKsktqRow=code.startsWith('KSKTQ-')||resolveDept(r.ordering_dept)==='KSKTQ';
  const isOtherDeptRow=code.startsWith('CK-KHAC-');
  const srcBucket=isOtherDeptRow?'CK Khác':(isUpsaleRow||isKsktqRow)?'SKTQ':resolveDept(r.ordering_dept)==='VU'?vuSourceLabel:resolveDept(r.ordering_dept)?'CK Khác':'Chưa rõ nguồn';
  if(!clsSource[srcBucket])clsSource[srcBucket]=emptyClsRow(srcBucket);

  if(code==='E45.02.0006'||text.includes('tai kham')){
   examRevisit+=qty;
   for(const [doc,cnt] of Object.entries(visitMap)){
    const m=matchClinDoc(doc);
    const key=visitDoc(m);
    clinVisits[key].revisits+=cnt;
    clinVisits[key].visits+=cnt;
   }
  }else if(code==='E45.02.0001'||text.includes('kham vu')||norm(r.group)==='kham vu'||/kham.*chuyen khoa/.test(text)){
   examNew+=qty;
   for(const [doc,cnt] of Object.entries(visitMap)){
    const m=matchClinDoc(doc);
    const key=visitDoc(m);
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
   if(code==='FA.04.0126'||text.includes('mot ben')||text.includes('1 ben')){
    if(text.includes('vi mach')){clsSource[srcBucket].savm+=qty;upsaleDhmVm+=isUpsaleRow?qty:0;}
    else if(text.includes('dan hoi')||text.includes('dhm')){clsSource[srcBucket].sadhm+=qty;upsaleDhmVm+=isUpsaleRow?qty:0;}
    else clsSource[srcBucket].sa2d1b+=qty;
   }else if(code==='FA.04.0084'||text.includes('abus')||text.includes('3d')){
    clsSource[srcBucket].sa3d+=qty;
   }else if(text.includes('vi mach')){
    clsSource[srcBucket].savm+=qty;upsaleDhmVm+=isUpsaleRow?qty:0;
   }else if(text.includes('dan hoi')||text.includes('dhm')){
    clsSource[srcBucket].sadhm+=qty;upsaleDhmVm+=isUpsaleRow?qty:0;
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
   upsaleMri+=isUpsaleRow?qty:0;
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
  }else if(text.includes('tieu phau')){
   procedures['Tiểu phẫu']+=qty;isInterv=true;
  }else if(text.includes('phau thuat')){
   procedures['Phẫu thuật']+=qty;isInterv=true;
  }else if(code==='E04.0308'||code==='E04.0140'||text.includes('phuc hoi chuc nang')||text.includes('parafin')){
   procedures.PHCN+=qty;
  }
  if(isInterv){
   intervTotal+=qty;
   for(const [doc,cnt] of Object.entries(cdhaMap)){const m=matchCdhaDoc(doc);if(m)cdhaMatrix[m].interv+=cnt;}
  }
  if(isUs||isXq||isMri||isInterv){
   const key=code||name;
   if(!imagingServices.has(key))imagingServices.set(key,{code,name,qty:0,gross:0,net:0,missingGross:0,missingNet:0});
   const service=imagingServices.get(key);
   service.qty+=qty;
   for(const [field,source,missing] of [['gross','completed_gross_vnd','missingGross'],['net','completed_net_vnd','missingNet']]){
    if(r[source]==null||r[source]===''||!Number.isFinite(Number(r[source])))service[missing]++;
    else service[field]+=Number(r[source]);
   }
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
  isRealSource,vuSourceLabel,
  rawOutpatient,rawKsktq,rawInpatient,rawOtherDept,rawTotal,outpatientDetails,ksktqSites,missingRevenueRecords,unclassifiedRevenueRecords,rawUnclassified,
  outpatientGross,ksktqGross,inpatientGross,otherDeptGross,
  totalGross,target,baseline,pctTarget,pctBaseline,pctTargetExact,pctBaselineExact,revenueDifference:totalGross-sumFour,
  xqTotal,usTotal,mriTotal,intervTotal,
  upsaleXq,upsaleUs2b,upsaleMri,upsaleDhmVm,
  clinMatrixRows:[...clinMatrixRows,clinMatrixTotal],
  totalExam,examRevisit,revisitRate,
  clinVisitRows:Object.values(clinVisits),
  clsSourceRows:Object.values(clsSource),
  procedures,totalProcedures,
  cdhaRows:Object.values(cdhaMatrix),
  imagingServiceRows:[...imagingServices.values()]
 };
}
