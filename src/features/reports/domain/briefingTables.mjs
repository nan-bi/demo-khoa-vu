import {effectiveSupplementalInputs} from './supplementalInputs.mjs';
const number=value=>value==null||value===''?null:Number(value);
const display=value=>value==null?'Chưa có dữ liệu':typeof value==='number'?new Intl.NumberFormat('vi-VN').format(value):String(value);
const chart=(title,unit,categories,series)=>({title,unit,categories,series});
const table=(title,headers,rows)=>({title,headers,rows});
const doctorKeys=['slut','mri','mriScreen','savm','saelasto','cem'];
const doctorLabels=['SLUT','MRI','MRI sàng lọc','SA vi mạch','SA đàn hồi mô','CEM'];
export function buildBriefingTables({computed:c,ops={},rangeLabel='',activeYear='2026',sourceInputs={}}){
 const manual=effectiveSupplementalInputs(ops.paperPeriods?.[rangeLabel]||{},sourceInputs.values);
 const target=number(manual.comparisonTarget),baseline=number(manual.comparisonBaseline);
 const pctTarget=target>0?((c.totalGross/target)*100).toFixed(1):null;
 const pctBaseline=baseline>0?((c.totalGross/baseline)*100).toFixed(1):null;
 const clinical=(c.clinMatrixRows||[]).filter(r=>r.doctor!=='Tổng');
 const normalizeDoctor=name=>String(name).replace(/^(?:bác\s*sĩ|bs)\.?\s*/i,'').trim().normalize('NFC').toLocaleLowerCase('vi');
 const doctors=new Map((c.clinVisitRows||[]).map(row=>[normalizeDoctor(row.doctor),row]));
 for(const key of ['visits','revisits'])for(const name of Object.keys(sourceInputs.values?.[key]||{}))if(!doctors.has(normalizeDoctor(name)))doctors.set(normalizeDoctor(name),{doctor:name,visits:null,revisits:null});
 const evidence=(key,doctor)=>Object.entries(sourceInputs.values?.[key]||{}).find(([name])=>normalizeDoctor(name)===normalizeDoctor(doctor))?.[1]?.value;
 const visits=[...doctors.values()].map(r=>({...r,visits:evidence('visits',r.doctor)??r.visits,revisits:evidence('revisits',r.doctor)??r.revisits}));
 const unassigned=visits.find(row=>row.doctor==='Chưa phân bổ');
 if(unassigned&&Object.keys(sourceInputs.values?.visits||{}).length){
  for(const [field,total] of [['visits',c.totalExam],['revisits',c.examRevisit]]){
   const assigned=visits.filter(row=>row!==unassigned);
   unassigned[field]=assigned.every(row=>row[field]!=null)?Math.max(0,total-assigned.reduce((sum,row)=>sum+row[field],0)):null;
  }
 }
 const visibleVisits=visits.filter(row=>row.doctor!=='Chưa phân bổ'||row.visits!==0||row.revisits!==0);
 const sources=c.clsSourceRows||[];
 const imaging=c.imagingServiceRows||[];
 const revenue=(value,missing)=>missing?`${display(value)} (thiếu ${missing} dòng)` : value;
 const procs=Object.entries(c.procedures||{}).filter(([key])=>key!=='PHCN');
 const benign=number(manual.benignCount),over40=number(manual.over40Count);
 const br4=number(manual.br4Count),br5=number(manual.br5Count);
 const vuOutpatientLabel=c.isRealSource?`Ngoại trú ${c.vuSourceLabel||'Khoa Vú'} và UpSale`:'Ngoại trú Khu vực Một và UpSale';
 const revenueRows=[[vuOutpatientLabel,c.outpatientGross],['SKTQ',c.ksktqGross],['Chuyên khoa khác',c.otherDeptGross],['Nội trú',c.inpatientGross]];
 const base={rangeLabel,activeYear};
 return [
  {...base,id:1,title:'Doanh thu tổng và so sánh chỉ tiêu',
   metrics:[['Tổng doanh thu',c.totalGross,'VND'],['Đạt chỉ tiêu',pctTarget,'%'],['So với doanh thu tham chiếu',pctBaseline,'%']],
   charts:[chart('Doanh thu và hai mốc so sánh','VND',['Thực đạt','Chỉ tiêu cùng kỳ','Doanh thu tham chiếu'],[{name:'Doanh thu',values:[c.totalGross,target,baseline]}])],
   tables:[table('Bốn nguồn doanh thu',['Nguồn','VND'],revenueRows),table('Ngoại trú theo số tiền nguồn',['Khoản','VND'],Object.entries(c.outpatientDetails||{})),table('SKTQ theo nơi thực hiện',['Địa điểm','VND'],Object.entries(c.ksktqSites||{}))],
   note:'Tổng = ngoại trú gồm UpSale + SKTQ + chuyên khoa khác + nội trú. Các bảng chi tiết thuộc số tiền nguồn; khi điều chỉnh nguồn, cần đối soát lại chi tiết. Nội trú chưa đủ dữ liệu chi phí không được ghi là đã trừ giường, dược và vật tư.'},
  {...base,id:2,title:'Tổng siêu âm và X-quang',
   metrics:[['Siêu âm',c.usTotal,'dịch vụ hoàn thành'],['X-quang',c.xqTotal,'dịch vụ hoàn thành']],
   charts:[chart('Số dịch vụ hoàn thành trong kỳ','dịch vụ',['Siêu âm','X-quang'],[{name:'Đã hoàn thành',values:[c.usTotal,c.xqTotal]}])],
   tables:[table('Theo dõi bệnh lý và tuổi',['Chỉ số','Số lượng'],[['Bệnh lý siêu âm',benign],['BI-RADS 4',br4],sourceInputs.values?.br5Count==null&&sourceInputs.values?.br5PlusCount!=null?['BI-RADS từ 5 trở lên',number(manual.br5PlusCount)]:['BI-RADS 5',br5],sourceInputs.values?.over40Count==null&&sourceInputs.values?.atLeast40Count!=null?['Khách X-quang từ 40 tuổi',number(manual.atLeast40Count)]:['Khách X-quang trên 40 tuổi',over40]])],
   note:'Các chỉ số bệnh lý và tuổi được nhập xác nhận riêng cho kỳ đang chọn; để trống nghĩa là chưa có dữ liệu. Số dịch vụ không tự trở thành số khách duy nhất.'},
  {...base,id:3,title:'Công việc bác sĩ lâm sàng: chỉ định chuyên sâu',
   metrics:[],
   charts:[],
   tables:[table('Theo bác sĩ',['Bác sĩ',...doctorLabels],clinical.map(r=>[r.doctor,...doctorKeys.map(k=>r[k])]))],
   note:'SLUT, MRI, MRI sàng lọc, siêu âm vi mạch, đàn hồi mô và CEM. Nguồn hiện tại chỉ có dịch vụ hoàn thành; không dùng nhãn tổng chỉ định chưa thực hiện. Không chia đều khi một dòng có nhiều bác sĩ nhưng thiếu số phân bổ.'},
  {...base,id:4,title:'Lượt khám và tái khám theo bác sĩ',
   metrics:[],
   charts:[],
   tables:[table('Chi tiết theo bác sĩ',['Bác sĩ','Lượt khám','Tái khám'],visibleVisits.map(r=>[r.doctor,r.visits,r.revisits]))],
   note:'Tái khám là phần nằm trong tổng lượt khám. Ưu tiên số ghi rõ trong file; không gộp tên bác sĩ hoặc tự chia số chưa phân bổ.'},
  {...base,id:5,title:'Cận lâm sàng theo nguồn',metrics:[],
   charts:[],
   tables:[table('Chi tiết kỹ thuật',['Nguồn','SA 1B','SA 2B','SA 3D','ĐHM','VM','XQ 2D 1B','XQ 2D 2B','XQ 3D 1B','XQ 3D 2B','CEM','MRI','Tổng'],sources.map(r=>[r.source,...['sa2d1b','sa2d2b','sa3d','sadhm','savm','xq2d1b','xq2d2b','xq3d1b','xq3d2b','cem','mri','total'].map(k=>r[k])]))],
   note:'Theo dõi siêu âm, X-quang, CEM và MRI theo cùng kỳ. UpSale từ SKTQ thuộc nguồn khách SKTQ ở bảng số lượng và thuộc ngoại trú ở bảng doanh thu, không cộng hai bảng với nhau.'},
  {...base,id:6,title:'Phẫu thuật và can thiệp',
   metrics:[['Can thiệp hoàn thành',c.intervTotal,'dịch vụ'],['Phục hồi chức năng',c.procedures?.PHCN||0,'dịch vụ']],
   charts:[],
   tables:[table('Loại can thiệp',['Loại','Số dịch vụ'],procs)],
   note:'Hệ thống tự cộng số dịch vụ từ nguồn khi dữ liệu kỳ thay đổi. PHCN được trình bày riêng, không cộng vào tổng can thiệp. Chưa có dữ liệu thời lượng/công thức thời lượng thì không tự điền.'},
  {...base,id:7,title:'Dịch vụ chẩn đoán hình ảnh và can thiệp',metrics:[],
   charts:[],
   tables:[table('Sản lượng và doanh thu theo dịch vụ',['Mã dịch vụ','Dịch vụ','Số lượng hoàn thành','Doanh thu nguồn trước giảm (VND)','Sau giảm đã biết (VND)'],[...imaging.map(r=>[r.code,r.name,r.qty,revenue(r.gross,r.missingGross),revenue(r.net,r.missingNet)]),['','Tổng',imaging.reduce((sum,r)=>sum+r.qty,0),revenue(imaging.reduce((sum,r)=>sum+r.gross,0),imaging.reduce((sum,r)=>sum+r.missingGross,0)),revenue(imaging.reduce((sum,r)=>sum+r.net,0),imaging.reduce((sum,r)=>sum+r.missingNet,0))]])],
   note:'Số lượng và tiền lấy từ từng dòng nguồn hoàn thành. Chỉ cộng một lần mỗi dịch vụ; tiền sau giảm còn thiếu không được suy thành thực thu.'}
 ].map(slide=>({...slide,metrics:slide.metrics.map(([label,value,unit])=>({label,value,unit})),tables:slide.tables.map(t=>({...t,displayRows:t.rows.map(row=>row.map(display))}))}));
}
