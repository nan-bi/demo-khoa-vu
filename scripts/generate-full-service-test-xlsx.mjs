import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';

const root = fileURLToPath(new URL('../', import.meta.url));
const baseSeed = JSON.parse(fs.readFileSync(path.join(root, 'src/data/seed.json'), 'utf8'));
const randomDemo = JSON.parse(fs.readFileSync(path.join(root, 'src/data/random-demo-v2.json'), 'utf8'));
const outFile = path.join(root, 'data_gialap', 'DATA_KIEM_THU_DA_CHUYEN_KHOA_VA_CHI_DINH_MOI.xlsx');

// Merge all 111 services (87 clinical services across 23 specialty groups + 24 V2 simulation services)
const catalogRows = [
  ...baseSeed.DANH_MUC_DV,
  ...randomDemo.DANH_MUC_DV.filter(r => !baseSeed.DANH_MUC_DV.some(x => x['Mã dịch vụ mô phỏng'] === r['Mã dịch vụ mô phỏng']))
];

const catalog = catalogRows.map(r => ({
  code: r['Mã dịch vụ mô phỏng'],
  name: r['Tên đơn vị dịch vụ mô phỏng'],
  group: r['Nhóm'],
  dept: r['Khoa thực hiện mô phỏng'],
  price: Number(r['Giá SIM-P2 (VND)'] || r['Giá SIM-P1 (VND)'] || 500000)
}));

const catalogMap = new Map(catalog.map(c => [c.code, c]));

// Brand-new independent PRNG seed
let rng = 0x98765432;
const rand = () => {
  rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
  return rng / 4294967296;
};
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = arr => arr[Math.floor(rand() * arr.length)];
const pad = (n, w = 4) => String(n).padStart(w, '0');
const isoDate = (month, day, hour, minute = 0) =>
  `2026-${pad(month, 2)}-${pad(day, 2)}T${pad(hour, 2)}:${pad(minute, 2)}:00.000+07:00`;

const lastNames = ['NGUYỄN', 'TRẦN', 'LÊ', 'PHẠM', 'HOÀNG', 'HUỲNH', 'PHAN', 'VŨ', 'VÕ', 'ĐẶNG', 'BÙI', 'ĐỖ', 'HỒ', 'NGÔ', 'DƯƠNG', 'LÝ', 'ĐINH', 'ĐOÀN'];
const midNames = ['THỊ', 'NGỌC', 'MINH', 'THU', 'PHƯƠNG', 'THANH', 'HỒNG', 'KIM', 'KHÁNH', 'MỸ', 'HOÀI', 'BÍCH', 'QUỲNH', 'TUYẾT', 'NHƯ'];
const firstNames = ['ANH', 'LINH', 'HÀ', 'TRANG', 'LAN', 'HƯƠNG', 'THẢO', 'MAI', 'YẾN', 'NHUNG', 'CHÂU', 'VÂN', 'TÂM', 'NGÂN', 'DUNG', 'HIỀN', 'LIÊN', 'NGA'];

const orderingDepts = ['VU', 'CDHA', 'GPB', 'NGOAI', 'UNGBUOU', 'XETNGHIEM', 'GAYME', 'KSKTQ', 'NOI'];
const doctorsByDept = {
  VU: ['BS.CKII Lê Minh Tâm', 'BS.CKI Nguyễn Thu Hà', 'ThS.BS Trần Khánh Linh', 'TS.BS Vũ Hoàng Yến'],
  CDHA: ['BS.CKII Đỗ Quang Thắng', 'ThS.BS Phạm Hoàng Yến', 'BS.CKI Vũ Minh Châu'],
  GPB: ['TS.BS Hoàng Thanh Tùng', 'ThS.BS Ngô Bích Vân'],
  DITRUYEN: ['TS.BS Phan Ngọc Anh'],
  NGOAI: ['TTƯT.BS.CKII Vũ Đức Minh', 'ThS.BS Lê Hoàng Nam'],
  TAOHINH: ['TS.BS Nguyễn Quốc Bảo', 'ThS.BS Đặng Tuấn Kiệt'],
  UNGBUOU: ['TS.BS Trần Minh Quân', 'BS.CKII Phạm Thu Hương'],
  YHHN: ['ThS.BS Đặng Quang Huy'],
  XETNGHIEM: ['ThS.BS Bùi Thanh Thảo', 'BS.CKI Lý Minh Khôi'],
  GAYME: ['BS.CKII Hồ Anh Tuấn'],
  GIAMNHE: ['BS.CKI Dương Mỹ Linh'],
  DINHDUONG: ['ThS.BS Nguyễn Mai Phương'],
  PHCN: ['BS.CKI Trần Văn Khoa'],
  TAMLY: ['ThS Hoàng Thu Trang'],
  HTSS: ['BS.CKII Lê Bích Ngọc']
};
const getDoctor = dept => pick(doctorsByDept[dept] || ['BS.CKI Chuyên Khoa Phối Hợp']);

// Create 600 distinct synthetic patients
const patients = Array.from({ length: 600 }, (_, i) => {
  const id = `BN-CK26-${pad(i + 1, 4)}`;
  const birthYear = randInt(1948, 2004);
  const birthMonth = randInt(1, 12);
  const birthDay = randInt(1, 28);
  return {
    patient_id: id,
    patient_name: `${pick(lastNames)} ${pick(midNames)} ${pick(firstNames)}`,
    patient_dob: `${birthYear}-${pad(birthMonth, 2)}-${pad(birthDay, 2)}`
  };
});

const rows = [];
let orderSeq = 1;
let visitSeq = 1;

function addOrder({
  patient,
  visitId,
  service,
  orderingDept,
  performingDept,
  month = 11,
  day,
  hour,
  status = 'HOANTHANH',
  quantity = 1,
  priceMode = 'MUALE',
  packageId = null,
  packageName = null,
  packageAllocation = null,
  discountFraction = 0,
  discountKnown = 1
}) {
  const orderId = `CD-CK26-${pad(orderSeq++, 5)}`;
  const priceFactor = priceMode === 'TRONGGOI' ? 1 : (0.92 + Math.floor(rand() * 20) * 0.01);
  const unitPrice = Math.round((service.price * priceFactor) / 1000) * 1000;
  const grossOrder = quantity * unitPrice;
  const completedQty = status === 'HOANTHANH' ? quantity : 0;
  const completedGross = status === 'HOANTHANH' ? completedQty * unitPrice : 0;

  let discountVnd = null;
  let completedNet = null;
  let actualDiscountKnown = status === 'HOANTHANH' ? discountKnown : 0;
  let allocationVnd = null;

  if (status === 'HOANTHANH') {
    if (priceMode === 'TRONGGOI') {
      actualDiscountKnown = 1;
      allocationVnd = packageAllocation != null ? packageAllocation : Math.round((completedGross * 0.85) / 1000) * 1000;
      completedNet = allocationVnd;
      discountVnd = Math.max(0, completedGross - completedNet);
    } else if (actualDiscountKnown === 1) {
      discountVnd = Math.floor(completedGross * discountFraction);
      completedNet = completedGross - discountVnd;
    }
  }

  const orderedAt = isoDate(month, day, hour, randInt(0, 25));
  const completedAt = status === 'HOANTHANH' ? isoDate(month, day, Math.min(20, hour + randInt(1, 3)), randInt(30, 55)) : null;
  const orderDay = orderedAt.slice(0, 10);
  const exactAge = 2026 - Number(patient.patient_dob.slice(0, 4)) - (orderDay.slice(5) < patient.patient_dob.slice(5) ? 1 : 0);

  rows.push({
    order_id: orderId,
    patient_id: patient.patient_id,
    patient_name: patient.patient_name,
    patient_dob: patient.patient_dob,
    patient_age: exactAge,
    visit_id: visitId,
    service_code: service.code,
    service_name: service.name,
    group: service.group,
    ordering_dept: orderingDept,
    performing_dept: performingDept || service.dept,
    performing_room: `P-${(performingDept || service.dept).slice(0, 4)}-${pad(randInt(1, 8), 2)}`,
    ordering_doctor_name: getDoctor(orderingDept),
    performing_doctor_name: getDoctor(performingDept || service.dept),
    ordered_at: orderedAt,
    completed_at: completedAt,
    status,
    quantity,
    completed_qty: completedQty,
    unit_price_vnd: unitPrice,
    gross_order_vnd: grossOrder,
    net_order_vnd: completedNet,
    completed_gross_vnd: completedGross,
    completed_net_vnd: completedNet,
    discount_known: actualDiscountKnown,
    discount_vnd: discountVnd,
    price_mode: priceMode,
    package_id: packageId,
    package_name: packageName,
    package_allocation_vnd: allocationVnd,
    encounter_type: pick(['NGOAITRU', 'NOITRU', 'TRONG GIO', 'NGOAI GIO']),
    birads: service.group.includes('Siêu âm') || service.group.includes('X-quang') || service.group.includes('MRI') ? pick(['BI-RADS 1', 'BI-RADS 2', 'BI-RADS 3', 'BI-RADS 4A', 'BI-RADS 4B', null]) : null,
    in_snapshot: status === 'HOANTHANH' ? 1 : 0,
    is_synthetic: 1,
    source_batch: 'multi-specialty-indications-20261130',
    source_system: 'MULTI_SPECIALTY_TEST_GENERATOR'
  });
}

// ---------------------------------------------------------------------------
// PART 1: DIVERSE CLINICAL JOURNEYS & SPECIALTY INDICATIONS (~92% of dataset)
// Cover all 23 clinical groups + 8 V2 groups with realistic clinical journeys:
// - Diagnostic & Interventional Breast Procedures (MRI, FNA, CNB, VABB, VAE, Marker, Abscess/Cyst)
// - Pathology & Immunohistochemistry (Cytology, Histopathology, ER, PR, HER2, Ki-67)
// - Genetics (Genetic counseling, BRCA1/BRCA2)
// - Breast Surgery & Plastic/Reconstructive Surgery + Anesthesia & Pain Management
// - Medical Oncology (Chemotherapy, Targeted therapy, Hormone therapy, Radiotherapy, Nuclear Medicine PET/CT, Bone scan)
// - Supporting Labs (CBC, Coagulation, Creatinine, AST, ALT, Electrolytes, Glucose, Culture)
// - Supportive Care (Palliative, Nutrition, Rehab, Mental Health, Fertility Preservation, Multidisciplinary Tumor Board)
// ---------------------------------------------------------------------------

for (let sIdx = 0; sIdx < catalog.length; sIdx++) {
  const service = catalog[sIdx];
  const isV2Code = service.code.startsWith('RND-');
  // Higher volume for diverse non-combo clinical services (15 to 22 orders per service)
  const countForService = isV2Code ? randInt(10, 14) : randInt(16, 22);

  for (let k = 0; k < countForService; k++) {
    const patient = patients[(sIdx * 11 + k * 17) % patients.length];
    const visitId = `LK-CK26-${pad(visitSeq++, 5)}`;
    const day = 1 + ((sIdx * 2 + k * 3) % 28);
    const hour = randInt(7, 16);

    let orderingDept;
    if (isV2Code) {
      orderingDept = pick(['VU', 'CDHA', 'UNGBUOU', 'NGOAI']);
    } else if (service.dept === 'VU') {
      orderingDept = k % 4 === 0 ? pick(['UNGBUOU', 'NGOAI', 'KSKTQ', 'NOI']) : 'VU';
    } else {
      // 70% ordered by Khoa Vu (outbound to CDHA, GPB, DITRUYEN, XETNGHIEM, NGOAI, TAOHINH, GAYME...), 30% ordered by other clinical departments
      orderingDept = k % 10 < 7 ? 'VU' : pick(orderingDepts.filter(d => d !== 'VU'));
    }

    let status = 'HOANTHANH';
    if (k === countForService - 1 && sIdx % 2 === 0) status = pick(['CHODUYET', 'CHOTHUCHIEN', 'HUY']);

    const quantity = status === 'HOANTHANH' && rand() < 0.22 ? randInt(2, 3) : 1;
    // 85% direct retail indication (MUALE), 15% extra indication outside package (THEMNGOAIGOI)
    const priceMode = rand() < 0.85 ? 'MUALE' : 'THEMNGOAIGOI';
    const discountKnown = status === 'HOANTHANH' ? (rand() < 0.94 ? 1 : 0) : 0;
    const discountFraction = discountKnown && rand() < 0.4 ? randInt(4, 15) / 100 : 0;

    addOrder({
      patient,
      visitId,
      service,
      orderingDept,
      performingDept: service.dept,
      month: 11,
      day,
      hour,
      status,
      quantity,
      priceMode,
      discountKnown,
      discountFraction
    });
  }
}

// ---------------------------------------------------------------------------
// PART 2: SMALL PROPORTION OF PACKAGE & COMBO VISITS (~8% of dataset)
// Include a modest number of SKTQ (8 visits), SLUT 1 (8 visits), SLUT 2 (10 visits),
// and a Surgical/Interventional Package (PKG-CANTHIEP-VU: 8 visits)
// so package decomposition can still be tested without dominating the dataset.
// ---------------------------------------------------------------------------
const examSvc = catalogMap.get('SYN-DV001');
const us2dSvc = catalogMap.get('SYN-DV008');
const usDopplerSvc = catalogMap.get('SYN-DV010');
const xr2dSvc = catalogMap.get('SYN-DV005');
const xr3dSvc = catalogMap.get('SYN-DV006');
const cnbSvc = catalogMap.get('SYN-DV020');
const pathBiopsySvc = catalogMap.get('SYN-DV031');

// 8 SKTQ visits
for (let i = 0; i < 8; i++) {
  const patient = patients[i];
  const visitId = `LK-CK26-${pad(visitSeq++, 5)}`;
  const day = 2 + i * 3;
  addOrder({
    patient, visitId, service: examSvc, orderingDept: 'KSKTQ', performingDept: 'VU',
    day, hour: 8, priceMode: 'TRONGGOI', packageId: 'PKG-SKTQ-2026', packageName: 'Gói Sức khỏe tổng quát', packageAllocation: 360000
  });
  addOrder({
    patient, visitId, service: us2dSvc, orderingDept: 'KSKTQ', performingDept: 'VU',
    day, hour: 9, priceMode: 'TRONGGOI', packageId: 'PKG-SKTQ-2026', packageName: 'Gói Sức khỏe tổng quát', packageAllocation: 380000
  });
}

// 8 SLUT 1 visits
for (let i = 0; i < 8; i++) {
  const patient = patients[i + 20];
  const visitId = `LK-CK26-${pad(visitSeq++, 5)}`;
  const day = 3 + i * 3;
  addOrder({
    patient, visitId, service: examSvc, orderingDept: 'VU', performingDept: 'VU',
    day, hour: 8, priceMode: 'TRONGGOI', packageId: 'PKG-SLUT1-2026', packageName: 'Combo Sàng lọc Vú 1', packageAllocation: 400000
  });
  addOrder({
    patient, visitId, service: usDopplerSvc, orderingDept: 'VU', performingDept: 'VU',
    day, hour: 9, priceMode: 'TRONGGOI', packageId: 'PKG-SLUT1-2026', packageName: 'Combo Sàng lọc Vú 1', packageAllocation: 490000
  });
}

// 10 SLUT 2 visits
for (let i = 0; i < 10; i++) {
  const patient = patients[i + 40];
  const visitId = `LK-CK26-${pad(visitSeq++, 5)}`;
  const day = 1 + i * 2;
  const xrSvc = i % 2 === 0 ? xr2dSvc : xr3dSvc;
  addOrder({
    patient, visitId, service: examSvc, orderingDept: 'VU', performingDept: 'VU',
    day, hour: 8, priceMode: 'TRONGGOI', packageId: 'PKG-SLUT2-2026', packageName: 'Combo Sàng lọc Vú 2', packageAllocation: 390000
  });
  addOrder({
    patient, visitId, service: us2dSvc, orderingDept: 'VU', performingDept: 'VU',
    day, hour: 9, priceMode: 'TRONGGOI', packageId: 'PKG-SLUT2-2026', packageName: 'Combo Sàng lọc Vú 2', packageAllocation: 410000
  });
  addOrder({
    patient, visitId, service: xrSvc, orderingDept: 'VU', performingDept: 'VU',
    day, hour: 10, priceMode: 'TRONGGOI', packageId: 'PKG-SLUT2-2026', packageName: 'Combo Sàng lọc Vú 2', packageAllocation: xrSvc.code === 'SYN-DV005' ? 620000 : 980000
  });
}

// 8 Interventional Biopsy Package visits (OTHER package: Sinh thiết CNB + Mô bệnh học)
for (let i = 0; i < 8; i++) {
  const patient = patients[i + 60];
  const visitId = `LK-CK26-${pad(visitSeq++, 5)}`;
  const day = 4 + i * 3;
  addOrder({
    patient, visitId, service: cnbSvc, orderingDept: 'VU', performingDept: 'CDHA',
    day, hour: 10, priceMode: 'TRONGGOI', packageId: 'PKG-SINHTHIET-VU', packageName: 'Gói Sinh thiết & Giải phẫu bệnh tuyến vú', packageAllocation: 2350000
  });
  addOrder({
    patient, visitId, service: pathBiopsySvc, orderingDept: 'VU', performingDept: 'GPB',
    day, hour: 14, priceMode: 'TRONGGOI', packageId: 'PKG-SINHTHIET-VU', packageName: 'Gói Sinh thiết & Giải phẫu bệnh tuyến vú', packageAllocation: 1100000
  });
}

// Build summary sheets
const serviceSummary = catalog.map(c => {
  const allSvcRows = rows.filter(r => r.service_code === c.code);
  const completedRows = allSvcRows.filter(r => r.status === 'HOANTHANH' && r.in_snapshot === 1);
  const retailRows = completedRows.filter(r => r.price_mode !== 'TRONGGOI');
  const pkgRows = completedRows.filter(r => r.price_mode === 'TRONGGOI');
  const totalQty = completedRows.reduce((s, r) => s + r.completed_qty, 0);
  const totalGross = completedRows.reduce((s, r) => s + r.completed_gross_vnd, 0);
  const totalNet = completedRows.filter(r => r.completed_net_vnd != null).reduce((s, r) => s + r.completed_net_vnd, 0);
  return {
    'Mã dịch vụ': c.code,
    'Tên dịch vụ / Chỉ định': c.name,
    'Nhóm chuyên khoa': c.group,
    'Khoa thực hiện': c.dept,
    'Đơn giá chuẩn (VND)': c.price,
    'Tổng số chỉ định': allSvcRows.length,
    'Lượt hoàn thành': completedRows.length,
    'Chỉ định lẻ / ngoài gói': retailRows.length,
    'Chỉ định trong gói': pkgRows.length,
    'Sản lượng hoàn thành': totalQty,
    'Doanh thu trước giảm (VND)': totalGross,
    'Doanh thu sau giảm đã biết (VND)': totalNet
  };
});

const groupSummaryMap = new Map();
for (const s of serviceSummary) {
  const g = s['Nhóm chuyên khoa'];
  if (!groupSummaryMap.has(g)) {
    groupSummaryMap.set(g, {
      'Nhóm chuyên khoa / Chỉ định': g,
      'Số mã dịch vụ': 0,
      'Tổng số chỉ định': 0,
      'Chỉ định lẻ / ngoài gói': 0,
      'Chỉ định trong gói': 0,
      'Sản lượng hoàn thành': 0,
      'Doanh thu trước giảm (VND)': 0,
      'Doanh thu sau giảm đã biết (VND)': 0
    });
  }
  const item = groupSummaryMap.get(g);
  item['Số mã dịch vụ'] += 1;
  item['Tổng số chỉ định'] += s['Tổng số chỉ định'];
  item['Chỉ định lẻ / ngoài gói'] += s['Chỉ định lẻ / ngoài gói'];
  item['Chỉ định trong gói'] += s['Chỉ định trong gói'];
  item['Sản lượng hoàn thành'] += s['Sản lượng hoàn thành'];
  item['Doanh thu trước giảm (VND)'] += s['Doanh thu trước giảm (VND)'];
  item['Doanh thu sau giảm đã biết (VND)'] += s['Doanh thu sau giảm đã biết (VND)'];
}
const groupSummary = [...groupSummaryMap.values()].sort((a, b) => b['Doanh thu trước giảm (VND)'] - a['Doanh thu trước giảm (VND)']);

const packageSummary = [
  { 'Mã gói': 'PKG-SKTQ-2026', 'Tên gói': 'Gói Sức khỏe tổng quát', 'Phân loại cấu hình': 'SKTQ', 'Số lượt': 8, 'Ghi chú': 'Tỷ trọng nhỏ để kiểm thử tách gói SKTQ' },
  { 'Mã gói': 'PKG-SLUT1-2026', 'Tên gói': 'Combo Sàng lọc Vú 1', 'Phân loại cấu hình': 'SLUT1', 'Số lượt': 8, 'Ghi chú': 'Tỷ trọng nhỏ để kiểm thử combo SLUT 1' },
  { 'Mã gói': 'PKG-SLUT2-2026', 'Tên gói': 'Combo Sàng lọc Vú 2', 'Phân loại cấu hình': 'SLUT2', 'Số lượt': 10, 'Ghi chú': 'Tỷ trọng nhỏ để kiểm thử combo SLUT 2' },
  { 'Mã gói': 'PKG-SINHTHIET-VU', 'Tên gói': 'Gói Sinh thiết & Giải phẫu bệnh tuyến vú', 'Phân loại cấu hình': 'OTHER', 'Số lượt': 8, 'Ghi chú': 'Gói can thiệp chuyên khoa khác (CNB + Mô bệnh học)' }
];

const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'CANONICAL');
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(groupSummary), 'TONG_HOP_NHOM_CHUYEN_KHOA');
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(serviceSummary), 'TONG_HOP_111_DICH_VU');
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(catalogRows), 'DANH_MUC_DV');
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(packageSummary), 'NHOM_GOI');

workbook.Props = {
  Title: 'Bộ dữ liệu kiểm thử đa chuyên khoa & toàn bộ 111 chỉ định dịch vụ',
  Subject: 'Dữ liệu giả lập độc lập tập trung vào các chỉ định chuyên khoa, cận lâm sàng, can thiệp, phẫu thuật, xét nghiệm',
  Author: 'VinMec Local Test Generator'
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer', compression: true });
fs.writeFileSync(outFile, bytes);

// Remove the previous file so data_gialap stays clean with the latest multi-specialty test file
const oldFile = path.join(root, 'data_gialap', 'BO_TEST_TOAN_BO_DICH_VU_20261130.xlsx');
if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);

const retailCount = rows.filter(r => r.price_mode !== 'TRONGGOI').length;
const pkgCount = rows.filter(r => r.price_mode === 'TRONGGOI').length;

console.log(JSON.stringify({
  outFile,
  specialtyGroupsCovered: groupSummary.length,
  totalServicesCovered: serviceSummary.filter(s => s['Lượt hoàn thành'] > 0).length,
  totalRows: rows.length,
  retailIndicationRows: retailCount,
  packageRows: pkgCount,
  retailSharePercent: Number(((retailCount / rows.length) * 100).toFixed(1)),
  totalGrossVnd: serviceSummary.reduce((s, r) => s + r['Doanh thu trước giảm (VND)'], 0),
  totalNetVnd: serviceSummary.reduce((s, r) => s + r['Doanh thu sau giảm đã biết (VND)'], 0)
}, null, 2));
