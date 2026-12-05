import {backendDatabasePath} from '../../backend/runtime-config.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const seedFile=path.join(root,'tests','fixtures','random-demo-v2.json');
const dbFile=backendDatabasePath(root);
const cacheDir=path.join(root,'.speech-cache');
const dataOnly=process.argv.includes('--data-only');
fs.mkdirSync(cacheDir,{recursive:true});

let rng=0x5eed2026;
const random=()=>{rng=(Math.imul(rng,1664525)+1013904223>>>0);return rng/4294967296};
const pick=a=>a[Math.floor(random()*a.length)];
const pad=(n,width=4)=>String(n).padStart(width,'0');
const iso=(day,hour=8)=>`2026-12-${pad(day,2)}T${pad(hour,2)}:00:00+07:00`;

const catalog=[
 ['RND-A01','Chụp đa tầng thử nghiệm','Nhóm kiểm tra I','ĐVL-01',210000],
 ['RND-A02','Đo tín hiệu sinh học','Nhóm kiểm tra I','ĐVL-02',340000],
 ['RND-A03','Tách mẫu định danh','Nhóm kiểm tra I','ĐVL-03',175000],
 ['RND-B11','Theo dõi động học mô','Nhóm kiểm tra II','ĐVL-11',620000],
 ['RND-B12','Xác minh cấu trúc cắt','Nhóm kiểm tra II','ĐVL-12',480000],
 ['RND-B13','Lập bản đồ vùng quan sát','Nhóm kiểm tra II','ĐVL-13',790000],
 ['RND-C21','Phân tích vật liệu A','Nhóm kiểm tra III','ĐVL-21',950000],
 ['RND-C22','Phân tích vật liệu B','Nhóm kiểm tra III','ĐVL-22',1100000],
 ['RND-C23','Kiểm định phản ứng thời gian','Nhóm kiểm tra III','ĐVL-23',430000],
 ['RND-D31','Hồi phục thông số A','Nhóm kiểm tra IV','ĐVL-31',2600000],
 ['RND-D32','Hồi phục thông số B','Nhóm kiểm tra IV','ĐVL-32',1800000],
 ['RND-D33','Lắp ghép mô phỏng','Nhóm kiểm tra IV','ĐVL-33',3200000],
 ['RND-E41','Xử lý thử nghiệm nhanh','Nhóm kiểm tra V','ĐVL-41',125000],
 ['RND-E42','Xử lý thử nghiệm sâu','Nhóm kiểm tra V','ĐVL-42',1550000],
 ['RND-E43','Đánh giá độ ổn định','Nhóm kiểm tra V','ĐVL-43',885000],
 ['RND-F51','Đối chiếu kết quả ngoài','Nhóm kiểm tra VI','ĐVL-51',540000],
 ['RND-F52','Tổng hợp ngẫu nhiên đa vùng','Nhóm kiểm tra VI','ĐVL-52',760000],
 ['RND-F53','Quan sát lặp thứ nhất','Nhóm kiểm tra VI','ĐVL-53',310000],
 ['RND-G61','Chuẩn hóa đơn vị 1','Nhóm kiểm tra VII','ĐVL-61',990000],
 ['RND-G62','Chuẩn hóa đơn vị 2','Nhóm kiểm tra VII','ĐVL-62',1420000],
 ['RND-G63','Chuẩn hóa đơn vị 3','Nhóm kiểm tra VII','ĐVL-63',670000],
 ['RND-H71','Mô hình chuỗi vô hướng','Nhóm kiểm tra VIII','ĐVL-71',2300000],
 ['RND-H72','Mô hình chuỗi rời rạc','Nhóm kiểm tra VIII','ĐVL-72',2750000],
 ['RND-H73','Mô hình chuỗi hỗn hợp','Nhóm kiểm tra VIII','ĐVL-73',1950000]
];

const departments=['ĐON-VI-X','ĐON-VI-Y','ĐON-VI-Z','ĐON-VI-Q','CHUA-XAC-DINH'];
const doctors=['NV-THU-NGHIEM-01','NV-THU-NGHIEM-02','NV-THU-NGHIEM-03','NV-THU-NGHIEM-04','NV-THU-NGHIEM-05'];
const sourceFiles=['NGUON_MAU_MOI_01.xlsx','NGUON_MAU_MOI_02.xlsx','NGUON_MAU_MOI_03.xlsx','NGUON_MAU_MOI_04.xlsx'];
const hashForFile=name=>crypto.createHash('sha256').update(`random-demo-v2:${name}:20261130`).digest('hex');

const danhMuc=catalog.map(([code,name,group,dept,price])=>({
 'Mã dịch vụ mô phỏng':code,
 'Tên đơn vị dịch vụ mô phỏng':name,
 'Nhóm':group,
 'Khoa thực hiện mô phỏng':dept,
 'Giá SIM-P1 (VND)':price,
 'Giá SIM-P2 (VND)':price,
 'Bằng chứng phạm vi':'Tệp dữ liệu ngẫu nhiên độc lập phục vụ kiểm thử giao diện',
 'Nguồn công bố':'Không áp dụng',
 'Dữ liệu giả':1
}));

const rows=[];
for(let i=1;i<=1200;i++){
 const n=pad(i),[code,name,group,performingDept,basePrice]=catalog[Math.floor(random()*catalog.length)];
 const serviceId=pad(1+Math.floor(random()*180),3);
 const patientId=`RANDOM-P-${n}`;
 const visitId=`RANDOM-V-${n}`;
 const day=1+Math.floor(random()*28);
 const hour=7+Math.floor(random()*10);
 const sourceFile=sourceFiles[Math.floor(random()*sourceFiles.length)];
 const statusRoll=random();
 const status=statusRoll<0.68?'HOANTHANH':statusRoll<0.82?'CHODUYET':statusRoll<0.91?'CHOTHUCHIEN':'HUY';
 const quantity=status==='HOANTHANH'?1+Math.floor(random()*3):1;
 const completedQty=status==='HOANTHANH'?quantity:0;
 const price=Math.round((basePrice*(0.75+random()*0.5))/1000)*1000;
 const gross=status==='HOANTHANH'?completedQty*price:0;
 const discountKnown=status==='HOANTHANH'?random()<0.82?1:0:0;
 const discount=discountKnown?Math.floor(gross*(random()<0.7?random()*0.18:0)):0;
 const net=status==='HOANTHANH'&&discountKnown?gross-discount:null;
 const orderingDept=random()<0.12?'CHUA-XAC-DINH':pick(departments.slice(0,4));
 const row={
  order_id:`RND-${pad(1+Math.floor(random()*999999),6)}-${n}`,
  patient_id:patientId,
  visit_id:visitId,
  patient_name:`MẪU NGƯỜI ${serviceId}`,
  patient_dob:`${pad(1950+Math.floor(random()*55),4)}-${pad(1+Math.floor(random()*12),2)}-${pad(1+Math.floor(random()*28),2)}`,
  patient_age:18+Math.floor(random()*70),
  service_code:code,
  service_name:name,
  quantity,
  completed_qty:completedQty,
  ordered_at:iso(day,hour),
  completed_at:status==='HOANTHANH'?iso(day,Math.min(18,hour+1+Math.floor(random()*4))):null,
  status,
  unit_price_vnd:price,
  gross_order_vnd:quantity*price,
  net_order_vnd:null,
  completed_gross_vnd:gross,
  completed_net_vnd:net,
  discount_known:discountKnown,
  discount_vnd:discountKnown?discount:null,
  price_mode:random()<0.78?'MUALE':'THEMNGOAIGOI',
  package_id:null,
  package_allocation_vnd:null,
  ordering_dept:orderingDept,
  performing_dept:performingDept,
  performing_room:`PHONG-${pad(1+Math.floor(random()*12),2)}`,
  clinical_doctor:pick(doctors),
  encounter_type:pick(['NGOAI GIO','TRONG GIO','THEO DOT','GIAO DIEN']),
  birads:null,
  in_snapshot:status==='HOANTHANH'?1:0,
  is_synthetic:1,
  source_file:sourceFile,
  source_sheet:'BANG_MAU_DOI_LAP',
  source_row:i+1,
  source_record_key:`RND-DEMO-V2-${n}`,
  source_batch:'random-demo-v2-20261130',
  source_system:'RANDOM_SYNTHETIC_GENERATOR',
  source_file_hash:hashForFile(sourceFile),
  group
 };
 rows.push(row);
}

const canonicalFields=[
 'order_id','patient_id','patient_name','patient_dob','patient_age','visit_id','service_code','service_name',
 'quantity','completed_qty','ordered_at','completed_at','status','unit_price_vnd','gross_order_vnd','net_order_vnd',
 'completed_gross_vnd','completed_net_vnd','discount_known','discount_vnd','price_mode','package_id',
 'package_allocation_vnd','ordering_dept','performing_dept','performing_room','clinical_doctor','encounter_type',
 'birads','in_snapshot','is_synthetic','source_file','source_sheet','source_row','source_record_key',
 'source_batch','source_system','source_file_hash','group'
];
const canonical=rows.map(row=>Object.fromEntries(canonicalFields.map(key=>[key,row[key]??null])));

const seed={DANH_MUC_DV:danhMuc,CANONICAL:canonical};
fs.writeFileSync(seedFile,JSON.stringify(seed,null,2)+'\n');

if(dataOnly){
 console.log(JSON.stringify({catalog:catalog.length,rows:canonical.length,seedFile,dataOnly:true},null,2));
}else{
const imports=sourceFiles.map((name,index)=>{
 const part=canonical.filter(r=>r.source_file===name);
 return {name,status:'DA_NHAP',count:part.length,date:'2026-11-30T08:45:57+07:00',sourceFile:name,sourceSheet:'BANG_MAU_DOI_LAP',batch:'random-demo-v2-20261130',synthetic:true,referenceTables:[]};
});
const state={
 version:1,revision:1,rows:canonical,imports,hashes:sourceFiles.map(hashForFile),
 excluded:[],report:null,logs:[{time:'2026-11-30T08:45:57+07:00',action:'Thay bộ dữ liệu bằng dữ liệu ngẫu nhiên demo hoàn toàn mới.',role:'System'}],
 dataEdits:[],calculationHistory:[],serviceCalculation:{rates:{},packageTypes:{},serviceKinds:{},routingExamples:[]}
};

if(fs.existsSync(dbFile)){
 const backup=path.join(cacheDir,'clinic-before-random-demo-v2-20261130.sqlite');
 if(!fs.existsSync(backup)){
  const db=new DatabaseSync(dbFile);
  db.prepare('VACUUM INTO ?').run(backup);
  db.close();
 }
}
const db=new DatabaseSync(dbFile);
db.prepare(`INSERT INTO workspace(id,revision,payload,updated_at) VALUES(1,1,?,?)
 ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload,updated_at=excluded.updated_at`)
 .run(JSON.stringify(state),'2026-11-30T08:45:57+07:00');
db.prepare('DELETE FROM snapshots').run();
db.prepare(`UPDATE review_state SET revision=1,payload=? WHERE id=1`)
 .run('{"version":1,"revision":1,"items":{}}');
db.close();

console.log(JSON.stringify({catalog:catalog.length,rows:canonical.length,sourceFiles:sourceFiles.length,seedFile,dbFile,backup:fs.existsSync(path.join(cacheDir,'clinic-before-random-demo-v2-20261130.sqlite'))?path.join(cacheDir,'clinic-before-random-demo-v2-20261130.sqlite'):null},null,2));
}
