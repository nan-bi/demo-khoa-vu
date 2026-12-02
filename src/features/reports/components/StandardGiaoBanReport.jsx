import React,{useMemo,useState} from 'react';
import {Alert,Button,Input,InputNumber,Modal,Select,Space,Table,Tag,Tabs,message} from 'antd';
import {FilePptOutlined,FileExcelOutlined,PrinterOutlined,EditOutlined} from '@ant-design/icons';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import {DEFAULT_TARGET,DEFAULT_BASELINE,DEFAULT_OPS,computeStandardGiaoBan} from '../domain/standardGiaoBanModel.mjs';
import {exportStandardGiaoBanPptx} from '../export/meetingExport.mjs';
import {exportStandardGiaoBanExcel} from '../export/templateExport.mjs';

export default function StandardGiaoBanReport({rows=[],periodAgg,overviewPerfSummary,rangeLabel,deptKpiRecords=[]}){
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
  const nextYearObj={...prevYearObj,...patch,userEdited:true};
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

 const computed=useMemo(
  ()=>computeStandardGiaoBan({rows,periodAgg,ops,activeYear,rangeLabel,deptKpiRecords}),
  [rows,periodAgg,ops,activeYear,rangeLabel,deptKpiRecords]
 );

 async function handleExportPptx(){
  try{
   await exportStandardGiaoBanPptx({computed,ops,activeYear,rangeLabel,periodAgg});
   message.success('Đã xuất file PowerPoint Báo cáo giao ban chuẩn (22 slide).');
  }catch(e){
   message.error('Lỗi xuất PowerPoint: '+e.message);
  }
 }

 async function handleExportExcel(){
  try{
   await exportStandardGiaoBanExcel({computed,rangeLabel,periodAgg,overviewPerfSummary});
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
    if(pendingExportType==='xlsx')await handleExportExcel();
    else if(pendingExportType==='print')setTimeout(()=>window.print(),250);
    else await handleExportPptx();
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
